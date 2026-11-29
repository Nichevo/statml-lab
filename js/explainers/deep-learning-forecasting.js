Lab.register({
  id: "deep-learning-forecasting",
  group: "Forecasting",
  title: "Do you need deep learning for forecasting?",
  blurb: "Transformers and other deep networks top many forecasting papers, yet a one-layer linear model beat several of them. Train that linear model yourself, see how much history it needs, and learn when bigger models really pay off.",
  lede: "Between 2019 and 2022 a stream of deep-learning forecasters (N-BEATS, the Temporal Fusion Transformer, Informer, Autoformer, FEDformer) reported big gains. Then Zeng and colleagues (2023) tried a single linear layer that maps the last few days straight to the next ones, and it beat the transformers on the same benchmarks. The lesson is not that deep learning is useless. It is that every fancy model must beat simple baselines on your data, and that the gains depend on how much data, and how many related series, you have.",
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 40 Q12 20 20 40 T36 40 T52 40" /><path d="M52 40 Q60 20 68 40 T84 40" stroke-dasharray="4 3"/><g fill="currentColor" opacity=".45"><circle cx="70" cy="12" r="3"/><circle cx="82" cy="12" r="3"/><circle cx="76" cy="22" r="3"/></g></svg>`,
  quiz: [
    ["What is 'DLinear' and why was it such a surprise?", "It splits the recent history into a smooth trend and the rest, and maps each straight to the forecast with one linear layer: no attention, no hidden layers. On the standard long-horizon benchmarks it beat the transformer models built for those benchmarks, which suggested much of their reported gain had not come from the complex parts."],
    ["Why does the linear model on this page, with a light penalty, lose to 'same hour last week' when there are only four weeks of history?", "It has 169 weights for every hour ahead, so with little history it fits the noise in the few examples it has. A stronger penalty helps by shrinking the weights. The seasonal naive method has nothing to estimate. Bigger models need even more data, which is why deep networks are usually trained across many related series at once."],
    ["When is deep learning most likely to help?", "When there are many related series to learn from together (thousands of products or stores), rich inputs that interact (price, promotions, weather, events), long histories, and enough effort to tune and maintain the model. In the M5 competition on Walmart data, the winners were tree-based models trained across all series, with neural networks close behind."],
    ["You are offered a transformer forecaster that is '20% better'. Better than what?", "Ask for the comparison against seasonal naive, exponential smoothing or ETS, and a linear or tree model, on your own data, with a rolling-origin backtest. Many published gains were against other complex models, not against strong simple baselines."],
  ],
  diy: {
    intro: "Hourly data in column B from B2 down. Forecast the next 24 hours from the last 168 (one week). These steps build the linear model on this page; a short version uses 24 inputs instead of 168.",
    steps: [
      ["Seasonal naive (same hour last week): for the forecast in row t.", "=B(t-168)"],
      ["Build a training table: each row is one past moment. Columns D:FO hold the 168 hours before it minus the last of those hours (normalising, as NLinear does); the target is the value h hours ahead minus that same last hour.", "D_row: =INDEX($B:$B, origin-168+COLUMN()-3) - INDEX($B:$B, origin-1)\ntarget: =INDEX($B:$B, origin+h-1) - INDEX($B:$B, origin-1)"],
      ["Fit one linear model per hour ahead with LINEST (Excel allows up to 64 inputs, so use the last 48 or 64 hours there, or use Python for all 168).", "=LINEST(target_range, inputs_range, TRUE, FALSE)"],
      ["Forecast = last observed value + intercept + Σ weight × (input − last value).", "=last + SUMPRODUCT(weights, inputs - last) + intercept"],
      ["Compare on a hold-out month with a rolling origin: MAE of each method and the ratio to seasonal naive (below 1 = better than the baseline).", "=AVERAGE(ABS(actual-forecast))\n=MAE_model/MAE_snaive"],
    ],
  },
  deeper: [
    ["Zeng, Chen, Zhang & Xu (2023), Are transformers effective for time series forecasting?, AAAI", "https://arxiv.org/abs/2205.13504", "the DLinear paper"],
    ["Oreshkin et al. (2020), N-BEATS: neural basis expansion analysis for interpretable time series forecasting, ICLR", "https://arxiv.org/abs/1905.10437", "a pure deep-learning model that won on M4"],
    ["Lim, Arık, Loeff & Pfister (2021), Temporal Fusion Transformers for interpretable multi-horizon time series forecasting, IJF 37(4)", "https://arxiv.org/abs/1912.09363", "a transformer built for many series with known future inputs"],
    ["Nie, Nguyen, Sinthong & Kalagnanam (2023), A time series is worth 64 words: long-term forecasting with transformers (PatchTST), ICLR", "https://arxiv.org/abs/2211.14730", "the transformer answer to DLinear"],
    ["Makridakis, Spiliotis & Assimakopoulos (2018), Statistical and machine learning forecasting methods: concerns and ways forward, PLOS ONE", "https://doi.org/10.1371/journal.pone.0194889", "ML methods vs simple statistics on M3 data"],
    ["Makridakis, Spiliotis & Assimakopoulos (2022), M5 accuracy competition: results, findings, and conclusions, IJF", "https://doi.org/10.1016/j.ijforecast.2021.11.013", "what won on Walmart data"],
  ],

  mount(root) {
    const { Plot, watch, rng, fmt, css } = Lab;
    const L = 168, H = 24, TESTW = 4, STEP = 2, WEEKS = [4, 6, 8, 16, 32, 64], PEN = [0.0001, 0.001, 0.01, 0.1, 1, 10];

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="dlc" aria-label="Last three days of hourly demand and three forecasts for the next day"></canvas>
          <div class="legend">
            <span><i style="background:var(--ink)"></i>Actual</span>
            <span><i style="background:var(--muted)"></i>Same hour yesterday</span>
            <span><i style="background:var(--warm)"></i>Same hour last week</span>
            <span><i style="background:var(--good)"></i>Linear model on the last 168 hours</span>
          </div>
          <figcaption>Hourly orders at a warehouse, with a daily and a weekly pattern. The shaded day is a test day the models never saw; the chart shows the last of ${TESTW * 7} test days.</figcaption>
        </figure>
        <figure class="plot">
          <canvas id="dll" style="width:100%;height:240px" aria-label="Test error against weeks of history"></canvas>
          <figcaption>How much history does the linear model need? Average error on the same ${TESTW} test weeks, by weeks of history used to train it. The flat lines need no training.</figcaption>
        </figure>`,
      panel: `
        <div>
          <h4>Data</h4>
          <div class="ctrl"><label for="dlw">Weeks of history to train on <output id="dlwV"></output></label><input type="range" id="dlw" min="0" max="5" step="1" value="3"></div>
          <div class="ctrl"><label for="dln">Noise <output id="dlnV"></output></label><input type="range" id="dln" min="1" max="15" step="1" value="5"></div>
          <div class="ctrl"><label for="dld">Weekly pattern changes over time <output id="dldV"></output></label><input type="range" id="dld" min="0" max="1" step="0.1" value="0.3"></div>
        </div>
        <div>
          <h4>Model</h4>
          <div class="ctrl"><label for="dlp">Ridge penalty (shrinks the weights) <output id="dlpV"></output></label><input type="range" id="dlp" min="0" max="5" step="1" value="1"></div>
        </div>
        <div class="readouts" id="dlro"></div>
        <div class="btns"><button class="btn" id="dlnw" type="button">New random series</button></div>`,
      notes: `
        <section>
          <h2>What the linear model is doing</h2>
          <p>The green model is the idea behind DLinear and NLinear (Zeng et al. 2023). Take the last 168 hours, subtract the last value so the model works on changes, and for each of the next 24 hours learn one weight per past hour. That is 168 weights plus an intercept for every hour ahead, about 4,000 in all, fitted by ridge regression (least squares with a small penalty). There is no attention, no hidden layer and no tuning beyond the penalty.</p>
          <p>It can learn the daily and weekly pattern and how quickly to react to a shift in level, so with enough history it beats both naive methods. With a light penalty and only four weeks of history it has too few examples for 4,000 weights: it fits the noise and loses to "same hour last week". Raise the penalty and it copes with less data, because shrinking the weights is how a flexible model survives a small sample (see <a href="#regularisation">regularisation</a>). Push the penalty too far and it can no longer learn the pattern at all. Deep networks have far more weights (often hundreds of thousands to millions), so they face the same trade-off on a bigger scale, which is why they are usually trained across many related series at once.</p>
        </section>
        <section>
          <h2>What the research says</h2>
          <ul>
            <li><b>M3 data, 2018.</b> Makridakis and colleagues compared ML methods (including neural networks) with simple statistical methods on M3's 1,045 monthly series; the authors report that the statistical methods were more accurate at every horizon, at far lower computing cost.</li>
            <li><b>N-BEATS, 2020.</b> A deep network with no time-series-specific parts. The authors report about 3% better accuracy than the M4 competition winner (itself a hybrid of exponential smoothing and a neural network), showing deep learning can win on a large, varied dataset.</li>
            <li><b>Temporal Fusion Transformer, 2021.</b> Built for retail-style problems: many series, known future inputs (prices, holidays) and static facts (store type). It also shows which inputs mattered. Gains are largest when those extra inputs carry real signal.</li>
            <li><b>DLinear, 2023.</b> One linear layer beat Informer, Autoformer and FEDformer on nine long-horizon benchmarks (electricity, traffic, weather and others). The authors argue attention loses the order of time points, which matters most in forecasting.</li>
            <li><b>PatchTST, 2023.</b> The reply: split each series into short patches (like words) and treat each series separately. The authors report it beat DLinear, but often by modest margins.</li>
            <li><b>M5, 2020 to 2022.</b> On 42,840 Walmart series, the winning entries used LightGBM (gradient-boosted trees) trained across all series, with neural networks among the top entries too. Cross-learning from many series, not deep learning as such, made the biggest difference.</li>
          </ul>
        </section>
        <section>
          <h2>A practical rule</h2>
          <p>Start with seasonal naive and exponential smoothing per series, then a <a href="#global-forecasting">global model</a> (gradient boosting or linear) trained across all series. Move to deep learning only when you have many related series, useful drivers, long histories, and the backtest shows it beats those baselines by more than the extra cost of running it. Pretrained <a href="#foundation-models">foundation forecasters</a> (TimeGPT, Chronos and others) change the data argument, because they come already trained, but the same rule applies: <a href="#backtesting">backtest</a> them against the simple baselines first.</p>
          <p>Related: <a href="#rnn-lstm">RNNs and LSTMs</a>, <a href="#attention">attention</a>, <a href="#forecast-accuracy">accuracy measures</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pF = new Plot($("#dlc"), { x: [-72, 24], pad: { l: 48 } });
    const pL = new Plot($("#dll"), { x: [-0.3, 5.3], pad: { l: 48 } });
    let seed = 1, cache = null;

    function gen(r, n, noise, drift) {
      const prof = (h) => 0.6 * Math.exp(-((h - 10) ** 2) / 8) + 1 * Math.exp(-((h - 15) ** 2) / 6) - 0.25 * Math.exp(-((h - 3) ** 2) / 10);
      const wk = [1, 1, 1, 1.05, 1.15, 0.55, 0.35];
      const y = new Float64Array(n); let lvl = 0, sat = 0;
      for (let t = 0; t < n; t++) {
        const h = t % 24, d = Math.floor(t / 24) % 7;
        if (h === 0) { lvl += 1.2 * r.normal(); sat = sat * 0.995 + drift * 0.05 * r.normal(); }
        const w = d === 5 ? wk[5] + sat * 4 : wk[d];
        y[t] = 60 + lvl + 40 * w * prof(h) + noise * r.normal();
      }
      return y;
    }
    // ridge least squares with many right-hand sides: (X'X + lam I) W = X'Y, via Cholesky
    function ridge(XtX, XtY, p, lam) {
      const A = XtX.map((row, i) => row.map((v, j) => v + (i === j && i < p - 1 ? lam : 0)));
      const Lc = Array.from({ length: p }, () => new Float64Array(p));
      for (let i = 0; i < p; i++) for (let j = 0; j <= i; j++) {
        let s = A[i][j]; for (let k = 0; k < j; k++) s -= Lc[i][k] * Lc[j][k];
        Lc[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-9)) : s / Lc[j][j];
      }
      return XtY.map((b) => {
        const z = new Float64Array(p), w = new Float64Array(p);
        for (let i = 0; i < p; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= Lc[i][k] * z[k]; z[i] = s / Lc[i][i]; }
        for (let i = p - 1; i >= 0; i--) { let s = z[i]; for (let k = i + 1; k < p; k++) s -= Lc[k][i] * w[k]; w[i] = s / Lc[i][i]; }
        return w;
      });
    }
    const feats = (y, o) => { const last = y[o - 1], x = new Float64Array(L + 1); for (let j = 0; j < L; j++) x[j] = y[o - L + j] - last; x[L] = 1; return x; };
    function fitLinear(y, start, end, pen) {
      const p = L + 1, XtX = Array.from({ length: p }, () => new Float64Array(p)), XtY = Array.from({ length: H }, () => new Float64Array(p));
      let n = 0;
      for (let o = start + L; o + H <= end; o += STEP) {
        const x = feats(y, o), last = y[o - 1]; n++;
        for (let i = 0; i < p; i++) { const xi = x[i]; if (!xi) continue; const row = XtX[i]; for (let j = 0; j <= i; j++) row[j] += xi * x[j]; }
        for (let h = 0; h < H; h++) { const t = y[o + h] - last, row = XtY[h]; for (let i = 0; i < p; i++) row[i] += x[i] * t; }
      }
      for (let i = 0; i < p; i++) for (let j = 0; j < i; j++) XtX[j][i] = XtX[i][j];
      let tr = 0; for (let i = 0; i < L; i++) tr += XtX[i][i];
      return { W: ridge(XtX, XtY, p, pen * tr / L), n };
    }
    const fcLin = (m, y, o) => { const x = feats(y, o), last = y[o - 1]; return m.W.map((w) => { let s = last; for (let i = 0; i <= L; i++) s += w[i] * x[i]; return s; }); };
    const fcD = (y, o) => Array.from({ length: H }, (_, h) => y[o - 24 + h]);
    const fcW = (y, o) => Array.from({ length: H }, (_, h) => y[o - 168 + h]);

    function compute() {
      const noise = +$("#dln").value, drift = +$("#dld").value, pen = PEN[+$("#dlp").value], maxW = WEEKS[WEEKS.length - 1];
      const n = (maxW + TESTW) * 168, y = gen(rng(900 + seed), n, noise, drift), testStart = maxW * 168;
      const origins = Array.from({ length: TESTW * 7 }, (_, i) => testStart + i * 24);
      const mae = (f) => { let s = 0; for (const o of origins) { const fc = f(o); for (let h = 0; h < H; h++) s += Math.abs(y[o + h] - fc[h]); } return s / (origins.length * H); };
      const models = WEEKS.map((w) => fitLinear(y, testStart - w * 168, testStart, pen));
      return { y, origins, testStart, models, maeD: mae((o) => fcD(y, o)), maeW: mae((o) => fcW(y, o)), maeL: models.map((m) => mae((o) => fcLin(m, y, o))) };
    }

    function draw() {
      const wi = +$("#dlw").value, noise = +$("#dln").value, drift = +$("#dld").value, key = [seed, noise, drift, $("#dlp").value].join("|");
      $("#dlwV").textContent = WEEKS[wi] + " weeks"; $("#dlnV").textContent = "±" + noise; $("#dldV").textContent = drift === 0 ? "fixed" : drift.toFixed(1); $("#dlpV").textContent = ["tiny", "very light", "light", "medium", "strong", "very strong"][+$("#dlp").value];
      if (!cache || cache.key !== key) cache = { key, ...compute() };
      const { y, origins, models, maeD, maeW, maeL } = cache, m = models[wi], o = origins[origins.length - 1];
      const fL = fcLin(m, y, o), fD = fcD(y, o), fW = fcW(y, o);

      const hist = Array.from({ length: 96 }, (_, i) => i - 72), vals = hist.map((t) => y[o + t]);
      pF.y = [Math.min(...vals, ...fL) - 5, Math.max(...vals, ...fL) + 5]; pF.clear();
      const { ctx } = pF; ctx.save(); ctx.fillStyle = css("--accent"); ctx.globalAlpha = 0.07; ctx.fillRect(pF.sx(0), pF.sy(pF.y[1]), pF.sx(24) - pF.sx(0), pF.sy(pF.y[0]) - pF.sy(pF.y[1])); ctx.restore();
      pF.axes({ xLabel: "hours from the forecast moment", yLabel: "orders per hour", yCount: 5, xFormat: (v) => (v > 0 ? "+" : "") + v });
      pF.path(hist, vals, css("--ink"), 1.6);
      const hx = Array.from({ length: H }, (_, h) => h);
      pF.path(hx, fD, css("--muted"), 1.8, [5, 4]);
      pF.path(hx, fW, css("--warm"), 2);
      pF.path(hx, fL, css("--good"), 2.4);

      const all = [maeD, maeW, ...maeL];
      pL.y = [0, Math.max(...all) * 1.15]; pL.clear();
      pL.axes({ xLabel: "weeks of history", yLabel: "test MAE", yCount: 4, xTicks: [0, 1, 2, 3, 4, 5], xFormat: (v) => String(WEEKS[Math.round(v)]) });
      pL.path([-0.3, 5.3], [maeD, maeD], css("--muted"), 1.6, [5, 4]);
      pL.path([-0.3, 5.3], [maeW, maeW], css("--warm"), 1.8);
      pL.path(WEEKS.map((_, i) => i), maeL, css("--good"), 2.2);
      maeL.forEach((v, i) => pL.dot(i, v, i === wi ? 5.5 : 3, css("--good"), i === wi ? css("--ink") : null));

      const rel = maeL[wi] / maeW, cross = WEEKS.find((_, i) => maeL[i] < maeW);
      $("#dlro").innerHTML = `
        <div class="ro"><b>MAE: same hour yesterday</b><span class="num">${fmt(maeD, 2)}</span></div>
        <div class="ro"><b>MAE: same hour last week</b><span class="num">${fmt(maeW, 2)}</span></div>
        <div class="ro"><b>MAE: linear model (${WEEKS[wi]} weeks, ${m.n} training examples)</b><span class="num">${fmt(maeL[wi], 2)}</span></div>
        <div class="ro"><b>Linear ÷ last-week baseline</b><span class="pill ${rel < 0.97 ? "ok" : rel < 1.03 ? "warn" : "bad"}">${fmt(rel, 2)}</span></div>
        <div class="ro"><b>History needed to beat the baseline</b><span class="num">${cross ? cross + " weeks" : "more than 64 weeks"}</span></div>`;
    }

    ["#dlw", "#dln", "#dld", "#dlp"].forEach((s) => $(s).addEventListener("input", draw));
    $("#dlnw").addEventListener("click", () => { seed++; draw(); });
    draw();
    return watch([pF.c, pL.c], (resized) => { if (resized) { pF.resize(); pL.resize(); } draw(); });
  },
});
