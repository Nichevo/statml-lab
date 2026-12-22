# Pre-trained forecasting models used by the forecast lab

These files are Amazon's published Chronos checkpoints, repacked so `js/tsfm-engine.js` can run them in a browser.

| File | Source | Weights |
| --- | --- | --- |
| `chronos-3-tiny.bin` | [amazon/chronos-3-tiny](https://huggingface.co/amazon/chronos-3-tiny) | 25M |
| `chronos-2-small.bin` | [autogluon/chronos-2-small](https://huggingface.co/autogluon/chronos-2-small) | 28M |
| `chronos-bolt-tiny.bin` | [amazon/chronos-bolt-tiny](https://huggingface.co/amazon/chronos-bolt-tiny) | 9M |
| `chronos-t5-tiny.bin` | [amazon/chronos-t5-tiny](https://huggingface.co/amazon/chronos-t5-tiny) | 8M |

Copyright Amazon.com, Inc. or its affiliates. Licensed under Apache-2.0 (see `LICENSE`).

**Changes from the originals:** `convert.py` rounds the weight matrices to 8 bits (16 bits for the layers that read values in and write forecasts out). It also leaves out parts that a single series without text never uses: attention between series, text inputs and the aggregation head.

**How close they are.** The forecasts were compared with the official `chronos-forecasting` 3.0.0 package and the full weights on 60 simulated series. For the median forecast of Chronos-3, Chronos-2 and Chronos-Bolt, the average gap was 0.1% to 0.3% of the series' standard deviation and the largest was 3.6%. The original Chronos samples at random, so its token scores were compared instead: with full weights they match to five decimals, and with the rounded weights its forecasts differ from the official ones by about as much as two random seeds do.

**Rebuild a file:** download the checkpoint folder, then `python convert.py <folder> <bolt|t5|c2|c3> <output.bin>`.

`kernel.wat` is the source of the small WebAssembly routine embedded in the engine.
