// Registry + hash router. Each explainer file calls Lab.register({...}).
(function () {
  const explainers = [];
  Lab.explainers = explainers;
  const groups = ["Case studies", "Regression", "Machine learning", "Probability", "Statistical analysis", "Forecasting", "Supply chain", "Risk", "Optimization", "Data quality", "Data cleaning"];
  Lab.register = (ex) => explainers.push(ex);
  Lab.titleOf = (id) => (explainers.find((e) => e.id === id) || { title: id }).title;

  // Standard page layout for an explainer.
  Lab.page = (ex, { figure, panel, notes }) => `
    <div class="wrap">
      <header class="ex-head">
        <div class="eyebrow">${ex.group}<a class="cm-see" href="#map/${ex.id}">See it on the map</a></div>
        <h1>${ex.title}</h1>
        <p>${ex.lede}</p>
      </header>
      <div class="bench">
        <div class="figure">${figure}</div>
        <aside class="panel" aria-label="Controls">${panel}</aside>
      </div>
      <article class="notes">${notes}${Lab.extras(ex)}</article>
    </div>`;

  // "Check yourself" questions and "Go deeper" links, declared on the explainer as quiz / deeper.
  Lab.maths = Lab.maths || {};
  Lab.extras = (ex) => {
    let h = "";
    if (Lab.maths[ex.id]) h += `<details class="maths"><summary><span class="mt">Show the maths</span><span class="ms">formulas, derivations and assumptions</span></summary><div class="mbody">${Lab.maths[ex.id]}</div></details>`;
    if (ex.diy) {
      const d = Array.isArray(ex.diy) ? { steps: ex.diy } : ex.diy;
      h += `<section class="diy"><h2>Do it yourself</h2>${d.intro ? `<p>${d.intro}</p>` : ""}<ol>${d.steps.map(([s, f]) => `<li>${s}${f ? `<div class="xl"><code>${f.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</code><button class="cp" type="button">Copy</button></div>` : ""}</li>`).join("")}</ol></section>`;
    }
    if (ex.quiz && ex.quiz.length) h += `<section class="quiz"><h2>Check yourself</h2><div class="qgrid">${ex.quiz.map(([q, a], i) => `
      <details><summary><span class="qn">Q${i + 1}</span>${q}</summary><div>${a}</div></details>`).join("")}</div></section>`;
    if (ex.deeper && ex.deeper.length) h += `<section class="deeper"><h2>Go deeper</h2><ul>${ex.deeper.map(([t, u, d]) => `
      <li><a href="${u}" target="_blank" rel="noopener">${t}</a>${d ? ` <span>${d}</span>` : ""}${Lab.paperSummaries && Lab.paperSummaries[u] ? `<div class="psum">${Lab.paperSummaries[u]}</div>` : ""}</li>`).join("")}</ul></section>`;
    if (Lab.aiPromptSection) h += Lab.aiPromptSection(ex);
    return h;
  };

  let cleanup = null;
  const main = () => document.getElementById("main");

  // Suggested reading orders. Ids that don't exist yet are skipped, so paths can list pages before they're built.
  const PATHS = [
    ["Start-to-finish case studies", "Real planning chains methods together. Follow one product through every step, with the numbers carried along.",
      ["case-cold-brew", "outliers", "exponential-smoothing", "forecast-accuracy", "lead-time-error", "inventory-policies", "service-level-cost", "monte-carlo-risk"]],
    ["A machine-learning project, start to finish", "One prediction problem taken from the business question to a model that is watched after launch, with each step's own explainer.",
      ["case-ml-project", "feature-engineering", "cross-validation", "logistic-regression", "gradient-boosting", "boosting-libraries", "hyperparameter-tuning", "shap", "imbalanced-calibration", "model-drift"]],
    ["Forecasting from zero", "From a moving average to choosing between methods and measuring them honestly.",
      ["exponential-smoothing", "seasonal-decomposition", "theta", "forecast-accuracy", "acf-pacf", "arima", "sarima", "intermittent-demand", "ensemble-forecasts", "probabilistic-forecast", "prediction-intervals", "conformal-prediction", "pinball-crps", "joint-futures", "kalman-filter", "dynamic-regression", "new-product", "global-forecasting", "explain-forecast", "foundation-models", "chronos-inside", "forecast-lab", "forecast-value-added"]],
    ["Inventory and supply chain", "How forecasts become stock levels, and why supply chains amplify small changes.",
      ["probabilistic-forecast", "prediction-intervals", "reorder-point", "inventory-policies", "inventory-simulation", "service-level-cost", "lead-time-error", "risk-pooling", "joint-futures", "supply-network", "pareto", "abc-xyz", "cycle-counting", "fifo-lifo", "censored-demand", "monthly-to-weekly", "demand-sensing", "planning-systems", "drp", "frozen-zones", "level-vs-chase", "mrp-bom", "available-to-promise", "lot-sizing", "shortage-allocation", "queues-littles-law", "bullwhip-effect", "plant-shutdown", "rl-ordering"]],
    ["Supply chain money", "Landed cost, margins and how to put a dollar value on supply chain improvements.",
      ["cost-margin", "rollup", "tariffs", "carrying-cost", "fifo-lifo", "forecast-value", "newsvendor", "cost-to-serve", "freight", "moq", "cash-to-cash", "roi", "investment-appraisal", "sensitivity-analysis"]],
    ["Supply chain risk", "Measuring how bad things could get, finding where the exposure is, and deciding what's worth fixing.",
      ["var-cvar", "monte-carlo-risk", "sensitivity-analysis", "supplier-disruption", "risk-matrix", "stress-test", "value-of-information"]],
    ["Optimization and network design", "From a two-product LP to routing heuristics and choosing DC locations.",
      ["linear-programming", "integer-programming", "tsp", "simulated-annealing", "genetic-algorithm", "network-design", "supply-network"]],
    ["Data quality", "Check your data before you trust it: outliers, gaps, shifts, shapes and misleading correlations.",
      ["outliers", "distributions", "missing-data", "ts-anomalies", "isolation-forest", "change-points", "bayesian-change-points", "correlation-traps", "benford", "pca-clustering"]],
    ["Data cleaning", "Turn a messy extract into a table you can trust, with code to copy in Python, R, SQL or Excel.",
      ["data-cleaning", "cleaning-cookbook", "fuzzy-matching", "missing-data", "outliers", "case-cold-brew"]],
    ["Statistics for decisions", "What a sample can and can't tell you.",
      ["central-limit", "confidence-intervals", "hypothesis-test", "nonparametric-tests", "anova-chi-square", "pareto", "ab-power", "multiple-testing", "diff-in-diff", "bayesian-updating", "bayesian-change-points", "rollup", "r-squared", "least-squares", "dummies-interactions", "regression-pitfalls", "survival-analysis", "spc-control-charts"]],
    ["Machine learning foundations", "How models learn, and why they overfit.",
      ["least-squares", "logistic-regression", "bias-variance", "cross-validation", "regularisation", "gradient-descent", "decision-tree", "random-forest", "gradient-boosting", "boosting-libraries", "shap", "explain-forecast", "neural-net", "cnn"]],
    ["More machine-learning models", "Other classic models, how to compare them, and the practical traps around them.",
      ["knn", "naive-bayes", "svm", "decision-tree", "model-trees", "model-zoo", "imbalanced-calibration", "feature-engineering", "hyperparameter-tuning", "model-drift", "market-basket", "rl-ordering"]],
    ["How LLMs work", "The ideas behind transformers, one piece at a time.",
      ["neural-net", "gradient-descent", "rnn-lstm", "attention", "transformer", "llm-sampling-rag"]],
  ];
  function paths() {
    const known = new Set(explainers.map((e) => e.id));
    return `<section class="paths"><h2>Learning paths</h2><div class="path-grid">${PATHS.map(([t, d, ids]) => {
      const steps = ids.filter((id) => known.has(id));
      return `<div class="path"><h3>${t}</h3><p>${d}</p><ol>${steps.map((id) => `<li><a href="#${id}">${Lab.titleOf(id)}</a></li>`).join("")}</ol></div>`;
    }).join("")}</div></section>`;
  }

  function home() {
    document.title = "StatML Lab";
    const shelves = groups.map((g) => {
      const items = explainers.filter((e) => e.group === g);
      if (!items.length) return "";
      return `<section><h2>${g}</h2><div class="cards">${items.map((e) => `
        <a class="card" href="#${e.id}">
          <div class="glyph" aria-hidden="true">${e.glyph}</div>
          <h3>${e.title}</h3>
          <p>${e.blurb}</p>
          <span class="go">Open explainer →</span>
        </a>`).join("")}</div></section>`;
    }).join("");
    main().innerHTML = `
      <div class="wrap">
        <header class="home-hero">
          <h1>Statistics and machine learning you can <em>poke at</em></h1>
          <p>Each page is one idea with a live picture. Drag the points, move the sliders, and watch the numbers respond. Then read the short notes underneath for the math that explains what you just saw.</p>
          <a class="btn primary cm-hero" href="#map">Find a topic on the map</a>
        </header>
        ${paths()}
        <div class="shelf">${shelves}
          <section><h2>Reference</h2><div class="cards"><a class="card" href="#glossary">
            <div class="glyph" aria-hidden="true"><svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="18" y="6" width="44" height="54" rx="3"/><line x1="26" y1="18" x2="54" y2="18"/><line x1="26" y1="28" x2="50" y2="28" opacity=".5"/><line x1="26" y1="38" x2="54" y2="38" opacity=".5"/><line x1="26" y1="48" x2="44" y2="48" opacity=".5"/><circle cx="70" cy="40" r="9"/><line x1="76" y1="47" x2="86" y2="57"/></svg></div>
            <h3>Glossary</h3><p>${Lab.terms.length} terms in plain language, each linked to the explainer that shows it.</p><span class="go">Browse terms →</span></a><a class="card" href="#which-method">
            <div class="glyph" aria-hidden="true"><svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="24" width="22" height="16" rx="3"/><path d="M28 32 H40 V12 H52 M40 32 V52 H52"/><rect x="52" y="4" width="22" height="16" rx="3"/><rect x="52" y="44" width="22" height="16" rx="3" opacity=".5"/><path d="M74 12 H88" opacity=".5"/></svg></div>
            <h3>Which method when?</h3><p>Flowcharts for choosing a forecasting method, accuracy measure, statistical test, ML model or supply chain tool.</p><span class="go">Open the flowcharts →</span></a><a class="card" href="#research">
            <div class="glyph" aria-hidden="true"><svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="14" y="10" width="40" height="48" rx="3"/><rect x="22" y="4" width="40" height="48" rx="3" opacity=".5"/><line x1="20" y1="22" x2="46" y2="22"/><line x1="20" y1="31" x2="46" y2="31" opacity=".5"/><line x1="20" y1="40" x2="40" y2="40" opacity=".5"/><path d="M66 46 L74 30 L80 38 L88 18" stroke="var(--accent)"/></svg></div>
            <h3>Research</h3><p>${(Lab.research && Lab.research.items.filter((x) => !x.landmark).length) || 0} recent studies and ${(Lab.research && Lab.research.items.filter((x) => x.landmark).length) || 0} landmark papers, summarised in plain English and filterable by topic and date.</p><span class="go">See what's new →</span></a></div></section>
        </div>
      </div>`;
  }

  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    const id = location.hash.replace(/^#/, "");
    if (id === "glossary") { Lab.glossaryPage(main()); window.scrollTo(0, 0); return; }
    if (id === "which-method") { Lab.choosePage(main()); window.scrollTo(0, 0); return; }
    if (id === "map" || id.startsWith("map/")) {
      const moving = !!main().querySelector(".cm"); // already on the map: keep the reader's place
      cleanup = Lab.mapPage(main(), id.slice(4)) || null;
      if (!moving) window.scrollTo(0, 0);
      return;
    }
    if (id === "research") { Lab.researchPage(main()); window.scrollTo(0, 0); return; }
    const ex = explainers.find((e) => e.id === id);
    if (!ex) { home(); window.scrollTo(0, 0); return; }
    document.title = `${ex.title} · StatML Lab`;
    main().innerHTML = "";
    cleanup = ex.mount(main()) || null;
    window.scrollTo(0, 0);
  }

  // ---------- settings: theme and colour palette, remembered per browser
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const PALETTES = [["calm", "Calm", "The original blended tones"], ["contrast", "High contrast", "Strong blue vs red"], ["cvd", "Colour-blind safe", "Okabe–Ito colours"]];
  function applySettings() {
    const th = store.get("lab-theme") || "system", pa = store.get("lab-palette") || "calm", r = document.documentElement;
    if (th === "system") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", th);
    if (pa === "calm") r.removeAttribute("data-palette"); else r.setAttribute("data-palette", pa);
    return { th, pa };
  }
  applySettings();
  function settingsUI() {
    const wrap = document.querySelector(".topbar .wrap"), nav = wrap && wrap.querySelector("nav");
    if (!nav || document.getElementById("settingsBtn")) return;
    const btn = document.createElement("button");
    btn.id = "settingsBtn"; btn.className = "settings-btn"; btn.type = "button"; btn.setAttribute("aria-expanded", "false"); btn.setAttribute("aria-controls", "settingsPop");
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="2.4"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg><span class="lbl">Settings</span>`; btn.setAttribute("aria-label", "Settings");
    wrap.insertBefore(btn, nav.nextSibling);
    const pop = document.createElement("div");
    pop.id = "settingsPop"; pop.className = "settings-pop"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Display settings");
    const chips = (k) => ({ calm: ["#0a6c88", "#cf5f22", "#6a4cc0", "#2c8549"], contrast: ["#1f5fd1", "#d62828", "#222b33", "#1a7f37"], cvd: ["#0072b2", "#d55e00", "#cc79a7", "#009e73"] })[k];
    const render = () => {
      const { th, pa } = applySettings();
      pop.innerHTML = `<div><h3>Theme</h3><div class="seg" id="setTheme">${[["system", "System"], ["light", "Light"], ["dark", "Dark"]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === th}">${l}</button>`).join("")}</div></div>
        <div><h3>Chart colours</h3><div class="swatches" id="setPal">${PALETTES.map(([v, l, d]) => `<button class="swatch" type="button" data-v="${v}" aria-pressed="${v === pa}"><span>${l}<small>${d}</small></span><span class="chips">${chips(v).map((c) => `<i style="background:${c}"></i>`).join("")}</span></button>`).join("")}</div></div>`;
    };
    render();
    wrap.appendChild(pop);
    btn.addEventListener("click", () => { pop.hidden = !pop.hidden; btn.setAttribute("aria-expanded", String(!pop.hidden)); });
    pop.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-v]"); if (!b) return;
      store.set(b.closest("#setTheme") ? "lab-theme" : "lab-palette", b.dataset.v); render();
    });
    document.addEventListener("click", (e) => { if (!pop.hidden && e.target.isConnected && !pop.contains(e.target) && !btn.contains(e.target)) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); btn.focus(); } });
  }
  // "Show the maths": load MathJax on first open, then typeset that panel
  let mjLoading = null;
  function loadMathJax() {
    if (window.MathJax && window.MathJax.typesetPromise) return Promise.resolve();
    if (mjLoading) return mjLoading;
    window.MathJax = { tex: { inlineMath: [["\\(", "\\)"]], displayMath: [["\\[", "\\]"]] }, svg: { fontCache: "global" }, startup: { typeset: false } };
    mjLoading = new Promise((res, rej) => {
      const sc = document.createElement("script");
      sc.src = "https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg.js"; sc.async = true;
      sc.onload = () => window.MathJax.startup.promise.then(res, rej); sc.onerror = rej;
      document.head.appendChild(sc);
    });
    return mjLoading;
  }
  document.addEventListener("toggle", (e) => {
    const d = e.target; if (!(d instanceof HTMLElement) || !d.classList.contains("maths") || !d.open || d.dataset.typeset) return;
    d.dataset.typeset = "1";
    loadMathJax().then(() => window.MathJax.typesetPromise([d.querySelector(".mbody")])).catch(() => { d.querySelector(".mbody").insertAdjacentHTML("afterbegin", '<p class="hint">The formula renderer could not load, so formulas are shown as plain TeX.</p>'); });
  }, true);

  // copy buttons on DIY formulas
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".diy .cp"); if (!b) return;
    const code = b.previousElementSibling, txt = code.textContent;
    const done = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1200); };
    const sel = () => { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = "Selected"; setTimeout(() => (b.textContent = "Copy"), 1200); };
    try { navigator.clipboard.writeText(txt).then(done, sel); } catch (err) { sel(); }
  });
  window.addEventListener("DOMContentLoaded", settingsUI);

  window.addEventListener("hashchange", route);
  window.addEventListener("DOMContentLoaded", route);
})();
