// Runs four published Chronos checkpoints (Amazon, Apache-2.0) in plain JavaScript: no libraries, no server.
// Loaded as a Web Worker by js/tsfm.js, or as an ordinary script where workers aren't available.
// Each forward pass follows the reference Python code in the chronos-forecasting package (3.0.0):
//   bolt: chronos/chronos_bolt.py · t5: chronos/chronos.py · c2: chronos/chronos2 · c3: chronos/chronos3
// Weight files (models/*.bin): uint32 header length, JSON header, then the tensors. Matrices are stored as int8 or
// int16 with a scale per block, vectors as float32. See models/README.md.
(function (G) {
  "use strict";

  // ---------- the matrix product, in SIMD WebAssembly when the browser has it (source: models/kernel.wat) ----------
  const WASM = "AGFzbQEAAAABCgFgBn9/f39/fwACCAEBZQFtAgABAwIBAAcHAQNtdWwAAArOAgHLAgMFfwF9BHsDQCAAIQcgBCEGA0AgASEIIAcgA0FwcUECdGohCSAHIANBAnRqIQr9DAAAAAAAAAAAAAAAAAAAAAAhDCAMIQ0gDCEOIAwhDwJAA0AgByAJTw0BIAwgB/0ABAAgCP0ABAD95gH95AEhDCANIAf9AAQQIAj9AAQQ/eYB/eQBIQ0gDiAH/QAEICAI/QAEIP3mAf3kASEOIA8gB/0ABDAgCP0ABDD95gH95AEhDyAHQcAAaiEHIAhBwABqIQgMAAsLIAwgDf3kASAOIA/95AH95AEhDCAM/R8AIAz9HwGSIAz9HwIgDP0fA5KSIQsCQANAIAcgCk8NASALIAcqAgAgCCoCAJSSIQsgB0EEaiEHIAhBBGohCAwACwsgAiALOAIAIAJBBGohAiAGQQFrIgYNAAsgASADQQJ0aiEBIAVBAWsiBQ0ACws=";
  const IO = 1 << 22; // numbers of scratch space for a product's input and output, after the weights
  function kernel(count) {
    try {
      const mem = new WebAssembly.Memory({ initial: Math.ceil(((count + IO) * 4) / 65536) }), bin = Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0));
      return { mem, io: count * 4, mul: new WebAssembly.Instance(new WebAssembly.Module(bin), { e: { m: mem } }).exports.mul };
    } catch (e) { return null; } // plain JavaScript below gives the same numbers, more slowly
  }

  // ---------- weights ----------
  function parse(buf) {
    const hl = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
    const W = {}, base = 4 + hl, sizes = Object.values(head.tensors).map((t) => t.shape.reduce((a, b) => a * b, 1));
    const fast = kernel(sizes.reduce((a, b) => a + b + 4, 0)); let free = 0;
    for (const [name, t] of Object.entries(head.tensors)) {
      const rows = t.shape.length > 1 ? t.shape[0] : 1, cols = t.shape[t.shape.length - 1];
      let d;
      const at0 = free; free += rows * cols * 4;
      if (t.type === "f32") d = new Float32Array(buf.slice(base + t.at, base + t.at + rows * cols * 4));
      else {
        const g = t.group, ns = (rows * cols) / g, at = base + t.at, end = at + ns * 4;
        const sc = new Float32Array(buf.slice(at, end)), q = t.type === "i8" ? new Int8Array(buf, end, rows * cols) : new Int16Array(buf.slice(end, end + rows * cols * 2));
        d = new Float32Array(rows * cols);
        for (let b = 0, i = 0; b < ns; b++) { const s = sc[b]; for (let c = 0; c < g; c++, i++) d[i] = q[i] * s; }
      }
      if (fast) { const v = new Float32Array(fast.mem.buffer, at0, rows * cols); v.set(d); d = v; }
      W[name] = { d, rows, cols, at: at0, fast };
    }
    return { config: head.config, W };
  }

  // ---------- building blocks; a "sequence" is a Float32Array of T rows of n numbers ----------
  function linear(x, T, w, b) {
    const n = w.cols, m = w.rows, W = w.d, f = w.fast;
    if (f && T * (n + m) <= IO) {
      new Float32Array(f.mem.buffer, f.io, T * n).set(x.length === T * n ? x : x.subarray(0, T * n));
      f.mul(w.at, f.io, f.io + T * n * 4, n, m, T);
      const out = new Float32Array(f.mem.buffer, f.io + T * n * 4, T * m).slice();
      if (b) for (let t = 0, i = 0; t < T; t++) for (let r = 0; r < m; r++, i++) out[i] += b.d[r];
      return out;
    }
    const out = new Float32Array(T * m), n4 = n - (n % 4);
    for (let t = 0; t < T; t++) for (let r = 0; r < m; r++) {
      let a0 = 0, a1 = 0, a2 = 0, a3 = 0, i = r * n, j = t * n;
      const e = i + n4;
      for (; i < e; i += 4, j += 4) { a0 += W[i] * x[j]; a1 += W[i + 1] * x[j + 1]; a2 += W[i + 2] * x[j + 2]; a3 += W[i + 3] * x[j + 3]; }
      for (const f = r * n + n; i < f; i++, j++) a0 += W[i] * x[j];
      out[t * m + r] = a0 + a1 + a2 + a3 + (b ? b.d[r] : 0);
    }
    return out;
  }
  // RMS norm: divide each row by its root mean square, times a learned gain
  function rms(x, g) {
    const n = g.cols, out = new Float32Array(x.length);
    for (let o = 0; o < x.length; o += n) {
      let s = 0; for (let i = 0; i < n; i++) s += x[o + i] * x[o + i];
      const k = 1 / Math.sqrt(s / n + 1e-6);
      for (let i = 0; i < n; i++) out[o + i] = x[o + i] * k * g.d[i];
    }
    return out;
  }
  const addTo = (x, y) => { for (let i = 0; i < x.length; i++) x[i] += y[i]; return x; };
  const relu = (x) => { for (let i = 0; i < x.length; i++) if (x[i] < 0) x[i] = 0; return x; };
  const silu = (x) => { for (let i = 0; i < x.length; i++) x[i] = x[i] / (1 + Math.exp(-x[i])); return x; };
  function softmax(s) {
    let mx = -Infinity, t = 0; for (const v of s) if (v > mx) mx = v;
    for (let i = 0; i < s.length; i++) t += s[i] = Math.exp(s[i] - mx);
    for (let i = 0; i < s.length; i++) s[i] /= t;
    return s;
  }
  // q: Tq rows, k and v: Tk rows, each row H heads of D numbers. bias(h, i, j) is added to the score. No 1/sqrt(D) scaling.
  function attend(q, k, v, Tq, Tk, H, D, bias) {
    const n = H * D, out = new Float32Array(Tq * n), s = new Float64Array(Tk);
    for (let h = 0; h < H; h++) for (let i = 0; i < Tq; i++) {
      const qi = i * n + h * D;
      for (let j = 0; j < Tk; j++) { const kj = j * n + h * D; let a = 0; for (let d = 0; d < D; d++) a += q[qi + d] * k[kj + d]; s[j] = a + (bias ? bias(h, i, j) : 0); }
      softmax(s);
      for (let j = 0; j < Tk; j++) { const p = s[j], vj = j * n + h * D; for (let d = 0; d < D; d++) out[qi + d] += p * v[vj + d]; }
    }
    return out;
  }
  // hidden layer + shortcut, used to embed patches and to read the forecast out
  function resBlock(W, name, x, T, act) {
    const g = (s) => W[`${name}.${s}`];
    return addTo(linear(act(linear(x, T, g("hidden_layer.weight"), g("hidden_layer.bias"))), T, g("output_layer.weight"), g("output_layer.bias")),
      linear(x, T, g("residual_layer.weight"), g("residual_layer.bias")));
  }
  const concat = (...a) => { const o = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
  function meanStd(x) {
    const loc = x.reduce((s, v) => s + v, 0) / x.length, sd = Math.sqrt(x.reduce((s, v) => s + (v - loc) ** 2, 0) / x.length);
    return { loc, scale: x.every((v) => v === x[0]) || !sd ? 1e-5 : sd };
  }
  // left-pad to whole patches; returns { val, mask } per patch
  function patches(z, P) {
    const pad = (P - (z.length % P)) % P, n = (z.length + pad) / P, val = new Float32Array(n * P), mask = new Float32Array(n * P);
    z.forEach((v, i) => { val[pad + i] = v; mask[pad + i] = 1; });
    return { val, mask, n };
  }

  // ---------- T5 (Chronos and Chronos-Bolt) ----------
  function bucket(rel, two, nb, maxD) { // T5 relative position bucket; rel = key position - query position
    let r = 0, n = -rel;
    if (two) { nb /= 2; if (n < 0) { r = nb; n = -n; } } else n = Math.max(n, 0);
    const ex = nb / 2;
    return r + (n < ex ? n : Math.min(nb - 1, ex + Math.floor((Math.log(n / ex) / Math.log(maxD / ex)) * (nb - ex))));
  }
  const relBias = (cfg, w, two) => (h, i, j) => w.d[bucket(j - i, two, cfg.relative_attention_num_buckets, cfg.relative_attention_max_distance) * w.cols + h];
  function t5Encode(M, x, T) {
    const { W, config: c } = M, H = c.num_heads, D = c.d_kv, bias = relBias(c, W["encoder.block.0.layer.0.SelfAttention.relative_attention_bias.weight"], true);
    for (let l = 0; l < c.num_layers; l++) {
      const p = `encoder.block.${l}.layer.`, a = `${p}0.SelfAttention.`, z = rms(x, W[`${p}0.layer_norm.weight`]);
      addTo(x, linear(attend(linear(z, T, W[`${a}q.weight`]), linear(z, T, W[`${a}k.weight`]), linear(z, T, W[`${a}v.weight`]), T, T, H, D, bias), T, W[`${a}o.weight`]));
      const f = `${p}1.DenseReluDense.`;
      addTo(x, linear(relu(linear(rms(x, W[`${p}1.layer_norm.weight`]), T, W[`${f}wi.weight`])), T, W[`${f}wo.weight`]));
    }
    return rms(x, W["encoder.final_layer_norm.weight"]);
  }
  function t5Cross(M, enc, T) { // keys and values of the encoded history, once per decoder layer
    const { W, config: c } = M;
    return Array.from({ length: c.num_decoder_layers }, (_, l) => { const a = `decoder.block.${l}.layer.1.EncDecAttention.`; return { k: linear(enc, T, W[`${a}k.weight`]), v: linear(enc, T, W[`${a}v.weight`]) }; });
  }
  // one decoder step for one path; past[l] = { k: [...], v: [...] } holds the earlier steps
  function t5Step(M, token, pos, cross, Tenc, past) {
    const { W, config: c } = M, H = c.num_heads, D = c.d_kv, n = H * D, E = W["shared.weight"];
    const rel = relBias(c, W["decoder.block.0.layer.0.SelfAttention.relative_attention_bias.weight"], false), bias = (h, i, j) => rel(h, pos, j);
    const x = E.d.slice(token * c.d_model, (token + 1) * c.d_model);
    for (let l = 0; l < c.num_decoder_layers; l++) {
      const p = `decoder.block.${l}.layer.`, a = `${p}0.SelfAttention.`, b = `${p}1.EncDecAttention.`, f = `${p}2.DenseReluDense.`;
      const z = rms(x, W[`${p}0.layer_norm.weight`]), P = past[l];
      P.k = concat(P.k, linear(z, 1, W[`${a}k.weight`])); P.v = concat(P.v, linear(z, 1, W[`${a}v.weight`]));
      addTo(x, linear(attend(linear(z, 1, W[`${a}q.weight`]), P.k, P.v, 1, P.k.length / n, H, D, bias), 1, W[`${a}o.weight`]));
      addTo(x, linear(attend(linear(rms(x, W[`${p}1.layer_norm.weight`]), 1, W[`${b}q.weight`]), cross[l].k, cross[l].v, 1, Tenc, H, D), 1, W[`${b}o.weight`]));
      addTo(x, linear(relu(linear(rms(x, W[`${p}2.layer_norm.weight`]), 1, W[`${f}wi.weight`])), 1, W[`${f}wo.weight`]));
    }
    return rms(x, W["decoder.final_layer_norm.weight"]);
  }
  const noPast = (M) => Array.from({ length: M.config.num_decoder_layers }, () => ({ k: new Float32Array(0), v: new Float32Array(0) }));

  // ---------- the four models: series (oldest first) + horizon -> { levels, q[level][step] } ----------
  function bolt(M, y, h) {
    const { W, config: c } = M, cc = c.chronos_config, P = cc.input_patch_size, x = y.slice(-cc.context_length);
    if (h > cc.prediction_length) throw new Error(`horizon above ${cc.prediction_length}`);
    const { loc, scale } = meanStd(x), { val, mask, n } = patches(x.map((v) => (v - loc) / scale), P), inp = new Float32Array(n * 2 * P);
    for (let i = 0; i < n; i++) { inp.set(val.subarray(i * P, (i + 1) * P), i * 2 * P); inp.set(mask.subarray(i * P, (i + 1) * P), (i * 2 + 1) * P); }
    let e = resBlock(W, "input_patch_embedding", inp, n, relu), T = n;
    if (cc.use_reg_token) { e = concat(e, W["shared.weight"].d.slice(c.d_model, 2 * c.d_model)); T++; }
    const s = t5Step(M, c.decoder_start_token_id, 0, t5Cross(M, t5Encode(M, e, T), T), T, noPast(M));
    const o = resBlock(W, "output_patch_embedding", s, 1, relu), L = cc.prediction_length;
    return { levels: cc.quantiles, q: cc.quantiles.map((_, k) => Array.from({ length: h }, (_, i) => o[k * L + i] * scale + loc)) };
  }

  function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function t5Tokens(M, y) {
    const cc = M.config.chronos_config, x = y.slice(-cc.context_length), S = cc.n_special_tokens, N = cc.n_tokens - S - 1;
    const { low_limit: lo, high_limit: hi } = cc.tokenizer_kwargs, w = (hi - lo) / (N - 1);
    const scale = x.reduce((s, v) => s + Math.abs(v), 0) / x.length || 1;
    // token = special tokens + 1 + index of the nearest bin centre (values beyond the ends go to the end bins)
    const ids = x.map((v) => S + 1 + Math.max(0, Math.min(N - 1, Math.floor((v / scale - lo) / w + 0.5))));
    if (cc.use_eos_token) ids.push(cc.eos_token_id);
    return { ids, scale, value: (id) => (lo + w * Math.max(0, Math.min(N - 1, id - S - 1))) * scale };
  }
  function t5Logits(M, s) {
    const c = M.config, k = c.scale_logits ? 1 / Math.sqrt(c.d_model) : 1;
    return linear(k === 1 ? s : s.map((v) => v * k), 1, M.W["lm_head.weight"] || M.W["shared.weight"]);
  }
  function t5(M, y, h, opt) {
    const { W, config: c } = M, cc = c.chronos_config, tk = t5Tokens(M, y), T = tk.ids.length, d = c.d_model, e = new Float32Array(T * d), r = mulberry((opt && opt.seed) || 1);
    tk.ids.forEach((id, i) => e.set(W["shared.weight"].d.subarray(id * d, (id + 1) * d), i * d));
    const cross = t5Cross(M, t5Encode(M, e, T), T), paths = [], nS = (opt && opt.samples) || cc.num_samples;
    const past0 = noPast(M), first = t5Logits(M, t5Step(M, c.decoder_start_token_id, 0, cross, T, past0)); // shared by all paths
    const draw = (lg) => { // top-k sampling, as in the reference settings (k = 50, temperature 1)
      lg[cc.eos_token_id] = -Infinity;
      const cut = lg.slice().sort()[lg.length - cc.top_k], ix = []; lg.forEach((v, i) => { if (v >= cut) ix.push(i); });
      const p = softmax(Float64Array.from(ix, (i) => lg[i] / cc.temperature));
      let u = r(); for (let i = 0; i < ix.length; i++) { u -= p[i]; if (u <= 0) return ix[i]; } return ix[ix.length - 1];
    };
    for (let s = 0; s < nS; s++) {
      const past = past0.map((p) => ({ ...p })), path = []; let id = draw(first);
      for (let i = 0; ; i++) { path.push(tk.value(id)); if (i === h - 1) break; id = draw(t5Logits(M, t5Step(M, id, i + 1, cross, T, past))); }
      paths.push(path);
    }
    const levels = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
    const cols = Array.from({ length: h }, (_, i) => paths.map((p) => p[i]).sort((a, b) => a - b));
    return { levels, q: levels.map((l) => cols.map((v) => { const p = l * (v.length - 1), a = Math.floor(p); return v[a] + (p - a) * ((v[a + 1] ?? v[a]) - v[a]); })) };
  }

  // rotary position embedding; `keep(pair)` picks which pairs of dimensions turn with time
  function rope(x, T, H, D, pos, theta, keep) {
    const h2 = D / 2;
    for (let k = 0; k < h2; k++) {
      if (!keep(k)) continue;
      const f = 1 / theta ** ((2 * k) / D);
      for (let t = 0; t < T; t++) {
        const cs = Math.cos(pos[t] * f), sn = Math.sin(pos[t] * f);
        for (let h = 0, o = t * H * D + k; h < H; h++, o += D) { const a = x[o], b = x[o + h2]; x[o] = a * cs - b * sn; x[o + h2] = b * cs + a * sn; }
      }
    }
    return x;
  }
  // [history patches, REG, future patches], shared by Chronos-2 and Chronos-3
  function patchTokens(M, y, h, act) {
    const { W, config: c } = M, cc = c.chronos_config, P = cc.input_patch_size, x = y.slice(-cc.context_length), { loc, scale } = meanStd(x);
    const { val, mask, n } = patches(x.map((v) => Math.asinh((v - loc) / scale)), P), nf = Math.ceil(h / P), ts = cc.time_encoding_scale || cc.context_length;
    if (nf > cc.max_output_patches) throw new Error("horizon too long");
    const inp = new Float32Array((n + nf) * 3 * P); // time, value, observed?
    for (let i = 0; i < n + nf; i++) for (let j = 0; j < P; j++) {
      inp[i * 3 * P + j] = ((i - n) * P + j) / ts;
      if (i < n) { inp[(i * 3 + 1) * P + j] = val[i * P + j]; inp[(i * 3 + 2) * P + j] = mask[i * P + j]; }
    }
    const e = resBlock(W, "input_patch_embedding", inp, n + nf, act), d = c.d_model;
    return { e: concat(e.subarray(0, n * d), W["shared.weight"].d.subarray(d, 2 * d), e.subarray(n * d)), T: n + 1 + nf, nf, loc, scale, x };
  }
  // one series on its own: attention across series only sees that series, so it reduces to its value and output maps
  const groupAlone = (W, p, x, T) => addTo(x, linear(linear(rms(x, W[`${p}layer_norm.weight`]), T, W[`${p}self_attention.v.weight`]), T, W[`${p}self_attention.o.weight`]));
  function readOut(cc, o, nf, h) { const P = cc.output_patch_size, Q = cc.quantiles.length; return (k, i) => o[Math.floor(i / P) * Q * P + k * P + (i % P)]; }

  function c2(M, y, h) {
    const { W, config: c } = M, cc = c.chronos_config, H = c.num_heads, D = c.d_kv, act = c.dense_act_fn === "silu" ? silu : relu, { e: x, T, nf, loc, scale } = patchTokens(M, y, h, act);
    const pos = Array.from({ length: T }, (_, i) => i), all = () => true;
    for (let l = 0; l < c.num_layers; l++) {
      const p = `encoder.block.${l}.layer.`, a = `${p}0.self_attention.`, z = rms(x, W[`${p}0.layer_norm.weight`]);
      const q = rope(linear(z, T, W[`${a}q.weight`]), T, H, D, pos, c.rope_theta, all), k = rope(linear(z, T, W[`${a}k.weight`]), T, H, D, pos, c.rope_theta, all);
      addTo(x, linear(attend(q, k, linear(z, T, W[`${a}v.weight`]), T, T, H, D), T, W[`${a}o.weight`]));
      groupAlone(W, `${p}1.`, x, T);
      addTo(x, linear(act(linear(rms(x, W[`${p}2.layer_norm.weight`]), T, W[`${p}2.mlp.wi.weight`])), T, W[`${p}2.mlp.wo.weight`]));
    }
    const out = rms(x, W["encoder.final_layer_norm.weight"]).slice((T - nf) * c.d_model), at = readOut(cc, resBlock(W, "output_patch_embedding", out, nf, act), nf, h);
    return { levels: cc.quantiles, q: cc.quantiles.map((_, k) => Array.from({ length: h }, (_, i) => Math.sinh(at(k, i)) * scale + loc)) };
  }

  // Chronos-3's frame token: the size of the series and the spread of its last whole, half, quarter and eighth
  function frame(x, loc, scale) {
    const s = Math.max(scale, 1e-3), f = [Math.asinh(loc / s), Math.sign(loc) * Math.log1p(Math.abs(loc)), Math.log(s), scale < 1e-3 ? 1 : 0];
    for (const fr of [1, 0.5, 0.25, 0.125]) {
      const k = Math.floor(x.length * fr), w = k ? x.slice(-k) : [], lg = (v) => Math.log(Math.max(v / s, 1e-3));
      let sd = 0, iqr = 0;
      if (w.length > 1) {
        const m = w.reduce((a, v) => a + v, 0) / w.length, o = w.slice().sort((a, b) => a - b), qt = (p) => { const u = p * (o.length - 1), a = Math.floor(u); return o[a] + (u - a) * ((o[a + 1] ?? o[a]) - o[a]); };
        sd = Math.sqrt(w.reduce((a, v) => a + (v - m) ** 2, 0) / w.length); iqr = qt(0.75) - qt(0.25);
      }
      if (fr < 1) f.push(lg(sd));
      f.push(lg(iqr));
    }
    return Float32Array.from(f);
  }
  function c3Pass(M, y, h) {
    const { W, config: c } = M, cc = c.chronos_config, H = c.num_heads, D = c.d_kv, pt = patchTokens(M, y, h, silu), { nf, loc, scale } = pt;
    let x = pt.e, T = pt.T, pre = 0;
    if (c.text_config) { // no text given: two "no text" tokens, then the frame token, all just before the first patch
      const none = W["text.sentinel.weight"].d; x = concat(none, none, resBlock(W, "frame.mlp", frame(pt.x, loc, scale), 1, silu), x); pre = 3; T += 3;
    }
    const pos = Array.from({ length: T }, (_, i) => (i < pre ? -1 : i - pre)), even = (k) => k % 2 === 0;
    const logn = 1 + Math.log((T - nf) / c.logn_ref_time) / Math.log(c.logn_ref_time);
    for (let l = 0; l < c.num_layers; l++) {
      const p = `encoder.block.${l}.layer.`, a = `${p}0.self_attention.`, z = rms(x, W[`${p}0.layer_norm.weight`]), gain = W[`${a}logn_gain`].d;
      const q = rope(rms(linear(z, T, W[`${a}q.weight`]), W[`${a}q_norm.weight`]), T, H, D, pos, c.rope_theta, even), k = rope(rms(linear(z, T, W[`${a}k.weight`]), W[`${a}k_norm.weight`]), T, H, D, pos, c.rope_theta, even);
      for (let i = 0; i < q.length; i++) q[i] *= logn * gain[Math.floor(i / D) % H];
      addTo(x, linear(attend(q, k, linear(z, T, W[`${a}v.weight`]), T, T, H, D), T, W[`${a}o.weight`]));
      groupAlone(W, `${p}1.`, x, T);
      addTo(x, linear(silu(linear(rms(x, W[`${p}2.layer_norm.weight`]), T, W[`${p}2.mlp.wi.weight`])), T, W[`${p}2.mlp.wo.weight`]));
    }
    const out = rms(x, W["encoder.final_layer_norm.weight"]).slice((T - nf) * c.d_model), at = readOut(cc, resBlock(W, "output_patch_embedding", out, nf, silu), nf, h);
    // the median, plus or minus running sums of positive steps, so quantiles can't cross
    const Q = cc.quantiles, m = Q.indexOf(0.5), step = c.quantile_increment_scale, sp = (v) => (v > 30 ? v : Math.log1p(Math.exp(v)));
    const q = Q.map(() => Array(h));
    for (let i = 0; i < h; i++) {
      const mid = at(m, i); let u = 0; q[m][i] = mid;
      for (let k = m + 1; k < Q.length; k++) q[k][i] = mid + (u += sp(at(k, i)) * step[k]);
      u = 0; for (let k = m - 1; k >= 0; k--) q[k][i] = mid - (u += sp(at(k, i)) * step[k]);
    }
    return { levels: Q, q: q.map((r) => r.map((v) => Math.sinh(v) * scale + loc)) };
  }

  // The official pipeline's default steps around the raw model: repeat every value 4 times when the history is short and
  // average the forecast back, average with the mirrored forecast of the negated series, then respect zero and integers.
  function c3(M, y, h) {
    const r = y.length <= 1024 && 4 * h <= 1024 ? 4 : 1;
    const once = (sign) => {
      const p = c3Pass(M, y.flatMap((v) => Array(r).fill(sign * v)), r * h), Q = p.q.length;
      return { levels: p.levels, q: p.q.map((_, k) => Array.from({ length: h }, (_, i) => { const row = p.q[sign > 0 ? k : Q - 1 - k]; let s = 0; for (let j = 0; j < r; j++) s += row[i * r + j]; return (sign * s) / r; })) };
    };
    const lo = Math.min(...y), whole = y.every(Number.isInteger), a = once(1), b = lo === 0 ? a : once(-1);
    return { levels: a.levels, q: a.q.map((row, k) => row.map((v, i) => { v = (v + b.q[k][i]) / 2; if (lo >= 0) v = Math.max(0, v); return whole ? Math.round(v) : v; })) };
  }

  const RUN = { bolt, t5, c2, c3 };
  const forecast = (M, y, h, opt) => RUN[M.config.kind](M, Array.from(y, Number), h, opt);
  // scores for every token after each token of a given path, to check against the reference code
  function t5Scores(M, y, path) {
    const tk = t5Tokens(M, y), T = tk.ids.length, d = M.config.d_model, e = new Float32Array(T * d), past = noPast(M);
    tk.ids.forEach((id, i) => e.set(M.W["shared.weight"].d.subarray(id * d, (id + 1) * d), i * d));
    const cross = t5Cross(M, t5Encode(M, e, T), T);
    return path.map((id, i) => t5Logits(M, t5Step(M, id, i, cross, T, past)));
  }
  const api = { parse, forecast, _t5: { tokens: t5Tokens, logits: t5Scores } };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  G.TSFMEngine = api;

  // ---------- worker messages: { id, load: { key, buf } } or { id, run: { key, y, h, opt } } ----------
  if (typeof document === "undefined" && typeof G.postMessage === "function") {
    const models = {};
    G.onmessage = (e) => {
      const { id, load, run } = e.data;
      try {
        if (load) { models[load.key] = parse(load.buf); G.postMessage({ id, ok: true }); }
        else { const t = performance.now(), out = forecast(models[run.key], run.y, run.h, run.opt); G.postMessage({ id, ok: true, out, ms: performance.now() - t }); }
      } catch (err) { G.postMessage({ id, ok: false, error: String((err && err.message) || err) }); }
    };
  }
})(typeof self !== "undefined" ? self : globalThis);
