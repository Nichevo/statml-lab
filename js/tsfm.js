// Lab.tsfm: loads the published Chronos weights in models/ on request and forecasts with them in the background.
// The arithmetic is in js/tsfm-engine.js, which runs in a Web Worker so sliders stay smooth.
(function () {
  const MODELS = [
    { id: "c3", file: "models/chronos-3-tiny.bin", mb: 21, name: "Chronos-3 tiny", params: "25M", year: "Dec 2026", source: "https://huggingface.co/amazon/chronos-3-tiny" },
    { id: "c2", file: "models/chronos-2-small.bin", mb: 30, name: "Chronos-2 small", params: "28M", year: "2025", source: "https://huggingface.co/autogluon/chronos-2-small" },
    { id: "bolt", file: "models/chronos-bolt-tiny.bin", mb: 11, name: "Chronos-Bolt tiny", params: "9M", year: "2024", source: "https://huggingface.co/amazon/chronos-bolt-tiny" },
    { id: "t5", file: "models/chronos-t5-tiny.bin", mb: 10, name: "Chronos tiny (original)", params: "8M", year: "2024", source: "https://huggingface.co/amazon/chronos-t5-tiny" },
  ];
  const state = {}; // id -> { status: "loading" | "ready" | "error", pct, error, promise }
  let worker = null, seq = 0;
  const waiting = new Map(), local = {};

  function script(src) {
    return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("could not load " + src)); document.head.append(s); });
  }
  let starting = null;
  function start() {
    return (starting = starting || (async () => {
      try {
        const code = await fetch("js/tsfm-engine.js").then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); });
        worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
        worker.onmessage = (e) => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) e.data.ok ? w.ok(e.data) : w.no(new Error(e.data.error)); };
        await new Promise((ok, no) => { worker.onerror = no; send({ run: { key: "none", y: [], h: 1 } }).then(ok, ok); setTimeout(() => no(new Error("worker silent")), 4000); });
        worker.onerror = () => { waiting.forEach((w) => w.no(new Error("the model stopped"))); waiting.clear(); };
      } catch (e) { worker = null; await script("js/tsfm-engine.js"); } // workers blocked: run on the page itself
    })());
  }
  function send(msg, transfer) { return new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); worker.postMessage({ id, ...msg }, transfer || []); }); }

  // onProgress is called as the download advances
  function load(id, onProgress = () => {}) {
    const m = MODELS.find((x) => x.id === id), s = (state[id] = state[id] && state[id].status !== "error" ? state[id] : { status: "loading", pct: 0 });
    return (s.promise = s.promise || (async () => {
      try {
        await start();
        const r = await fetch(m.file); if (!r.ok) throw new Error(`download failed (${r.status})`);
        const size = +r.headers.get("content-length") || 0, parts = []; let got = 0;
        for (const rd = r.body.getReader(); ; ) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (size) { s.pct = Math.min(99, Math.round((100 * got) / size)); onProgress(); } }
        const buf = await new Blob(parts).arrayBuffer();
        if (worker) await send({ load: { key: id, buf } }, [buf]); else local[id] = TSFMEngine.parse(buf);
        s.status = "ready";
      } catch (e) { s.status = "error"; s.promise = null; s.error = location.protocol === "file:" ? "models need the site opened from a web address, not a file" : e.message; }
      onProgress();
    })());
  }
  // -> { levels, q, ms }
  async function forecast(id, y, h, opt) {
    if (worker) { const r = await send({ run: { key: id, y, h, opt } }); return { ...r.out, ms: r.ms }; }
    await new Promise((r) => setTimeout(r)); // let the page paint first
    const t = performance.now(), out = TSFMEngine.forecast(local[id], y, h, opt); return { ...out, ms: performance.now() - t };
  }
  Lab.tsfm = { MODELS, state, load, forecast };
})();
