"""Convert a published Chronos checkpoint into the compact file js/tsfm-engine.js reads.

    pip install torch safetensors
    python convert.py <checkpoint folder> <bolt|t5|c2|c3> <output.bin> [--float32]

Matrices become int8 with one scale per 32 numbers, about 28% of the float32 size. The layers that read patches in and
write the forecast out, where rounding matters most, become int16 with one scale per row. Vectors stay float32.
"""
import json
import math
import struct
import sys
from pathlib import Path

import torch
from safetensors.torch import load_file

KEEP = {
    "bolt": "d_model d_kv num_heads num_layers num_decoder_layers decoder_start_token_id relative_attention_num_buckets relative_attention_max_distance",
    "t5": "d_model d_kv num_heads num_layers num_decoder_layers decoder_start_token_id relative_attention_num_buckets relative_attention_max_distance",
    "c2": "d_model d_kv num_heads num_layers rope_theta dense_act_fn",
    "c3": "d_model d_kv num_heads num_layers rope_theta logn_ref_time",
}
T5_DEFAULTS = {"relative_attention_max_distance": 128, "relative_attention_num_buckets": 32}


def convert(folder: str, kind: str, out: str, float32: bool = False) -> None:
    config = json.loads((Path(folder) / "config.json").read_text())
    state = load_file(Path(folder) / "model.safetensors")
    slim = {"kind": kind, "chronos_config": config["chronos_config"]}
    for key in KEEP[kind].split():
        slim[key] = config.get(key, T5_DEFAULTS.get(key))
        assert slim[key] is not None, key
    if kind in ("bolt", "t5"):
        assert config.get("feed_forward_proj", "relu") == "relu", "only plain ReLU feed-forward layers are supported"
    if kind == "t5":  # T5 shrinks its output scores only when the config leaves the word embeddings tied
        slim["scale_logits"] = config.get("scale_decoder_outputs", config.get("tie_word_embeddings", True) is not False)
    if kind == "c3":
        slim["text_config"] = bool(config.get("text_config"))
        q = slim["chronos_config"]["quantiles"]
        gaps = (torch.special.ndtri(torch.tensor(q, dtype=torch.float64)).diff() / math.log(2)).tolist()
        m = q.index(0.5)
        slim["quantile_increment_scale"] = gaps[:m] + [0] + gaps[m:]

    tensors, blobs, at = {}, [], 0
    for name, x in state.items():
        if name.endswith("embed_tokens.weight") or name.startswith("aggregation_head") or name.startswith("text.projector") or name.startswith("text.tags") or ".series_rope." in name:
            continue  # copies of shared.weight, and parts one series without text never uses
        if kind in ("c2", "c3") and ".layer.1.self_attention." in name and name.split(".")[-2] not in ("v", "o"):
            continue  # attention across series, for a single series, needs only its value and output maps
        if name == "lm_head.weight" and (kind == "bolt" or torch.equal(x, state["shared.weight"])):
            continue
        x = x.float()
        if x.ndim == 1 or float32 or x.shape[1] < 32:
            blob, kind_ = x.numpy().tobytes(), "f32"
        else:
            wide = "patch_embedding" in name or name.startswith(("frame.", "shared.", "lm_head."))
            group, top, dtype, kind_ = (x.shape[1], 32767, torch.int16, "i16") if wide else (32, 127, torch.int8, "i8")
            assert x.shape[1] % group == 0, name
            blocks = x.view(x.shape[0], -1, group)
            scale = blocks.abs().amax(-1, keepdim=True).clamp_min(1e-12) / top
            blob = scale.numpy().tobytes() + torch.round(blocks / scale).to(dtype).numpy().tobytes()
        blob += b"\0" * (-len(blob) % 4)
        tensors[name] = {"shape": list(x.shape), "type": kind_, "at": at} | ({"group": group} if kind_ != "f32" else {})
        blobs.append(blob)
        at += len(blob)
    head = json.dumps({"config": slim, "tensors": tensors}, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    with open(out, "wb") as f:
        f.write(struct.pack("<I", len(head)) + head + b"".join(blobs))
    print(out, f"{(at + len(head)) / 1e6:.1f} MB")


if __name__ == "__main__":
    convert(*sys.argv[1:4], float32="--float32" in sys.argv)
