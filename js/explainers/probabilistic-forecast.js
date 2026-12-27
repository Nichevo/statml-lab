Lab.register({
  id: "probabilistic-forecast",
  group: "Forecasting",
  title: "Probabilistic forecasts: make one, read it, check it",
  blurb: "Instead of \"we'll sell 120\", say how likely every amount is. Build one from your own sales in four ways, read it in plain words, test whether it is honest, and turn it into an order.",
  lede: "\"We'll sell 120\" is almost always wrong. A probabilistic forecast gives a chance to every outcome: 90 is unlikely, 120 is likely, 160 is possible. It works like a rain forecast. A 30% chance of rain helps you decide about the umbrella, even though it doesn't say whether it will rain. This page builds one from past sales, puts it into words, checks it against what happened, and uses it to choose how much to stock.",
  quiz: [
    ["The forecast's 90% level is 150. What does that mean?", "There is a 90% chance that you sell 150 or fewer, so a 10% chance that you sell more. It is not 90% of the forecast, and it is not the most you could sell."],
    ["You gave a 70% chance of selling under 100, and you sold 130. Was the forecast wrong?", "You can't tell from one week. If things you call 70% likely happen about 70% of the time over many weeks, the forecast is honest, and the other 30% has to happen sometimes too."],
    ["You check two years of forecasts. Too many actuals land in the lowest and the highest tenth. What is wrong?", "The forecast is too narrow: extremes happen more often than it says. The check chart has a U shape. Your safety stock will be too small."],
    ["Item: 0, 1, 0, 5, 0, 0, 2 a week. Why not use average ± a number of standard deviations?", "The bell curve is symmetric and goes below zero, so it gives a real chance to negative sales and misreads the high side. Use a count method such as Poisson or negative binomial, or replay past weeks."],
    ["Two honest forecasts for the same item: one says 60 to 180, the other 95 to 140, both for 8 weeks in 10. Which do you want?", "The narrower one. First a forecast must be honest, then it should be as narrow as it can be. Narrow and honest needs less stock for the same service."],
  ],
  diy: {
    intro: "52 past weeks of sales in A2:A53. For an item with growth or seasons, use the past errors of your forecast instead (see the last step). C1 holds an amount you might stock.",
    steps: [
      ["The two numbers everything starts from: average and variance.", "F1: =AVERAGE(A2:A53)\nF2: =VAR.S(A2:A53)"],
      ["Replay past weeks: a level such as 90%, and the chance of selling more than C1.", "=PERCENTILE.INC(A2:A53,0.9)\n=COUNTIF(A2:A53,\">\"&C1)/COUNT(A2:A53)"],
      ["Bell curve, for steady items that sell plenty.", "90% level: =NORM.INV(0.9,F1,SQRT(F2))\nchance of more than C1: =1-NORM.DIST(C1+0.5,F1,SQRT(F2),TRUE)"],
      ["Poisson, for counts whose variance is about the same as the average.", "chance of exactly k: =POISSON.DIST(k,F1,FALSE)\nchance of more than C1: =1-POISSON.DIST(C1,F1,TRUE)"],
      ["Negative binomial, for counts that jump around more than that (F2 above F1). Excel's own function wants a whole number for r, so use the Gamma form for the chance of exactly k.", "r in F3: =F1^2/(F2-F1)\np in F4: =F1/F2\n=EXP(GAMMALN(k+F3)-GAMMALN(F3)-GAMMALN(k+1)+F3*LN(F4)+k*LN(1-F4))"],
      ["Make the full forecast: k = 0, 1, 2, … in H2:H202, the chance of each in I, the running total in J.", "J2: =SUM(I$2:I2)"],
      ["Read any level from it: the smallest amount whose running total reaches 90%.", "=INDEX(H2:H202,MATCH(TRUE,INDEX(J2:J202>=0.9,0),0))"],
      ["The best amount to stock when a missed sale costs cu and a leftover costs co: read the level cu/(cu+co).", "=INDEX(H2:H202,MATCH(TRUE,INDEX(J2:J202>=cu/(cu+co),0),0))"],
      ["Check honesty: for past weeks, how often did sales stay at or under the 90% level you would have given? Actuals in M, that level in N, 104 weeks.", "=SUMPRODUCT(--(M2:M105<=N2:N105))/COUNT(M2:M105)"],
      ["With growth or seasons: put past errors (actual − forecast) in E2:E53 and add their levels to your new forecast in G1.", "=MAX(0,G1+PERCENTILE.INC(E2:E53,0.9))"],
    ],
  },
  deeper: [
    ["Gneiting & Katzfuss (2014), Probabilistic forecasting, Annual Review of Statistics 1", "https://doi.org/10.1146/annurev-statistics-062713-085831", "a readable overview"],
    ["Gneiting, Balabdaoui & Raftery (2007), Probabilistic forecasts, calibration and sharpness, JRSS B 69(2)", "https://doi.org/10.1111/j.1467-9868.2007.00587.x", "honest first, then narrow"],
    ["Kolassa (2016), Evaluating predictive count data distributions in retail sales forecasting, IJF 32(3)", "https://doi.org/10.1016/j.ijforecast.2015.12.004", "why slow sellers need count forecasts and other scores"],
    ["Czado, Gneiting & Held (2009), Predictive model assessment for count data, Biometrics 65(4)", "https://doi.org/10.1111/j.1541-0420.2009.01191.x", "the honesty chart on this page, for counts"],
    ["Makridakis et al. (2022), The M5 uncertainty competition, IJF 38(4)", "https://doi.org/10.1016/j.ijforecast.2021.10.009", "probabilistic forecasts for Walmart sales"],
    ["Vermorel (2026), Building a probabilistic forecast in Excel, Lokad", "https://www.lokad.com/blog/2026/12/14/two-ways-to-learn-from-sales-in-excel/", "a workbook to download"],
    ["Hyndman & Athanasopoulos, FPP3 §5.5: Distributional forecasts and prediction intervals", "https://otexts.com/fpp3/prediction-intervals.html", "free textbook"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor" stroke="none"><rect x="8" y="50" width="8" height="8" opacity=".4"/><rect x="19" y="38" width="8" height="20" opacity=".6"/><rect x="30" y="18" width="8" height="40"/><rect x="41" y="10" width="8" height="48"/><rect x="52" y="24" width="8" height="34"/><rect x="63" y="38" width="8" height="20" opacity=".6"/><rect x="74" y="48" width="8" height="10" opacity=".4"/></g><path d="M4 58 H92"/><path d="M67 6 V58" stroke-dasharray="4 3"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, css, pnorm, pgamma, ibeta } = Lab;
    const h4 = (t) => `<h4 class="pf-h">${t}</h4>`;
    const usd = (v) => "$" + (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v).toLocaleString("en-US"));
    const n0 = (v) => Math.round(v).toLocaleString("en-US"), n1 = (v) => (Math.abs(v) >= 100 ? n0(v) : (Math.round(v * 10) / 10).toLocaleString("en-US"));
    const pc = (v) => (v > 0 && v < 0.01 ? "under 1%" : v < 1 && v > 0.99 ? "over 99%" : Math.round(v * 100) + "%");
    const WAYS = { replay: "Replay past weeks", bell: "Bell curve", pois: "Poisson", nb: "Negative binomial" };

    // Three made-up items, 156 weeks each
    const pois = (r, m) => { if (m > 60) return Math.max(0, Math.round(m + Math.sqrt(m) * r.normal())); const L = Math.exp(-m); let k = 0, p = r(); while (p > L) { k++; p *= r(); } return k; };
    const MAKE = {
      steady: ["Steady seller", (r) => Math.max(0, Math.round(120 + 18 * r.normal()))],
      // a Poisson count whose average itself varies (gamma with shape 1.5) is negative binomial
      slow: ["Slow, jumpy seller", (r) => { let g = -Math.log(1 - r()); const z = r.normal(); g += (z * z) / 2; return pois(r, (1.8 * g) / 1.5); }],
      promo: ["Seller with promotions", (r) => (r() < 0.15 ? pois(r, 110) : pois(r, 42))],
    };
    const make = (k, seed) => { const r = rng(seed); return Array.from({ length: 156 }, () => MAKE[k][1](r)); };

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot pf-a">
          ${h4("Next week: how likely is each amount?")}
          <canvas id="pmf" aria-label="Chance of each amount of sales next week, with the stock level marked"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px"></i>Covered by your stock</span><span><i style="background:var(--warm);height:10px"></i>You run out</span><span><i style="background:var(--ink)"></i>Your stock</span></div>
          <figcaption id="say"></figcaption>
        </figure>
        <div class="plot pf-box">${h4("Read it: one forecast, many answers")}<div style="overflow-x:auto"><table id="lev" class="pf-t"></table></div></div>
        <figure class="plot pf-a">
          ${h4("What each stock level costs you on average")}
          <canvas id="cost" aria-label="Expected cost against stock level"></canvas>
          <figcaption id="ccap"></figcaption>
        </figure>
        <figure class="plot pf-a">
          ${h4("The last year: what it said, and what happened")}
          <canvas id="fan" aria-label="Weekly forecast bands and actual sales"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px;opacity:.6"></i>Middle half</span><span><i style="background:var(--accent);height:10px;opacity:.25"></i>8 in 10</span><span><i style="background:var(--ink);height:8px"></i>Actual</span><span><i style="background:var(--warm);height:8px"></i>Actual outside 8 in 10</span></div>
          <figcaption id="fcap"></figcaption>
        </figure>
        <figure class="plot pf-a">
          ${h4("Is it honest?")}
          <canvas id="pit" aria-label="Share of actuals landing in each tenth of the forecast"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px;opacity:.6"></i>Share of actuals in each tenth</span><span><i style="background:var(--ink)"></i>Perfectly honest</span><span><i style="background:var(--muted);height:10px;opacity:.35"></i>Normal luck</span></div>
          <figcaption id="pcap"></figcaption>
        </figure>
        <div class="plot pf-box">${h4("The four ways, tested on the same weeks")}<div style="overflow-x:auto"><table id="cmp" class="pf-t"></table></div><p class="hint" id="cmpCap"></p></div>
        <div class="plot pf-box">${h4("Worked out with these numbers")}<div id="work" class="pf-work"></div></div>
        <style>
        .plot.pf-a canvas{aspect-ratio:auto;height:270px;touch-action:auto}.pf-a .pf-h{padding:8px 6px 0}
        .pf-box{padding:14px}.pf-h{margin:0 0 10px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
        .pf-t{width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums}
        .pf-t th{text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500;vertical-align:bottom}
        .pf-t td{text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);font-family:var(--font-mono);white-space:nowrap}
        .pf-t th:first-child,.pf-t td:first-child{text-align:left;font-family:var(--font-body);white-space:normal}.pf-t tr.on td{font-weight:700}
        .pf-work{font-family:var(--font-mono);font-size:.82rem;line-height:1.8}.pf-work div{padding-left:2ch;text-indent:-2ch}
        .pf-own{width:100%;min-height:96px;font:400 .82rem/1.5 var(--font-mono);padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);box-sizing:border-box}
        .pf-ways{display:grid;gap:6px}.pf-ways label{display:flex;gap:8px;align-items:center;font-size:.9rem}
        </style>`,
      panel: `
        <div class="ctrl"><label for="item">Item</label><select id="item">${Object.entries(MAKE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}<option value="own" hidden>Your own sales</option></select></div>
        <details><summary style="cursor:pointer;font-size:.9rem">See or change the sales</summary><p class="hint" style="margin:8px 0">Past weekly sales, oldest first. Type or paste your own from Excel, at least 30 weeks. They stay in your browser.</p><textarea id="own" class="pf-own" spellcheck="false" aria-label="Past weekly sales"></textarea><p class="hint" id="omsg" role="status"></p></details>
        <div><h4>How to make it</h4><div class="pf-ways" role="radiogroup" aria-label="How to make the forecast">${Object.entries(WAYS).map(([k, v]) => `<label><input type="radio" name="pfw" value="${k}"${k === "replay" ? " checked" : ""}> ${v}</label>`).join("")}</div></div>
        <div class="ctrl"><label for="win">Learn from the last <output id="winV"></output></label><input type="range" id="win" min="13" max="104" step="1" value="52"></div>
        <div class="ctrl"><label for="S">Your stock <output id="SV"></output></label><input type="range" id="S" min="0" max="200" step="1" value="0"></div>
        <div class="readouts" id="ro"></div>
        <div><h4>What a miss costs</h4>
          <div class="ctrl"><label for="cu">Each sale you miss <output id="cuV"></output></label><input type="range" id="cu" min="1" max="20" step="1" value="9"></div>
          <div class="ctrl" style="margin-top:10px"><label for="co">Each unit left over <output id="coV"></output></label><input type="range" id="co" min="1" max="20" step="1" value="1"></div></div>
        <div class="btns"><button class="btn" id="best" type="button">Set stock to the cheapest</button><button class="btn" id="newd" type="button">New random sales</button></div>`,
      notes: `
        <section>
          <h2>How to read one</h2>
          <ul>
            <li><b>A level (percentile, or P90):</b> the amount that sales stay at or under with that chance. P50 is the middle: half the weeks above, half below.</li>
            <li><b>A range:</b> from P10 to P90 holds 8 weeks in 10. Two weeks in 10 fall outside, and that is the forecast working, not failing.</li>
            <li><b>A chance:</b> "there is a 12% chance we sell more than 140" answers a question that a single number can't.</li>
            <li><b>The width:</b> how much you don't know. A wide forecast is a reason to hold stock, order later or learn more.</li>
          </ul>
        </section>
        <section>
          <h2>Common misreadings</h2>
          <ul>
            <li><b>"P90 is the maximum."</b> No, one week in ten goes over it.</li>
            <li><b>"It was outside the range, so the model is bad."</b> Judge many weeks together, never one.</li>
            <li><b>"The average is the most likely amount."</b> Not for skewed sales. A slow seller can average 1.8 a week and most often sell 0 or 1.</li>
            <li><b>"Add the P90 of every store to get the P90 of the total."</b> That gives too much. See <a href="#joint-futures">futures that add up</a>.</li>
            <li><b>"It is the range for the average."</b> That is a <a href="#confidence-intervals">confidence interval</a>, which is much narrower. One week varies far more than an average does.</li>
          </ul>
        </section>
        <section>
          <h2>How to make one</h2>
          <ul>
            <li><b>Replay past weeks or past errors.</b> No assumption about the shape, and easy in Excel. It can't go past the worst week you have seen, so it needs a long history for high levels.</li>
            <li><b>Bell curve.</b> Two numbers, average and spread. Good for steady items that sell plenty. Wrong for slow or lopsided ones, where it even allows negative sales.</li>
            <li><b>Poisson.</b> For small counts. It has one number, the average, and assumes the variance is the same. Real sales often jump more, and then it is too narrow.</li>
            <li><b>Negative binomial.</b> Poisson with an extra number for the jumps. The usual choice for slow and jumpy items. When the variance isn't above the average, this page falls back to Poisson.</li>
            <li><b>Quantile models.</b> LightGBM and others can be trained to predict P10, P50 and P90 directly from price, season and promotions, using <a href="#pinball-crps">pinball loss</a>.</li>
            <li><b>Simulation.</b> Play the future many times, as in <a href="#monte-carlo-risk">Monte Carlo</a>. Needed for lead times and totals.</li>
            <li><b>Pre-trained models.</b> <a href="#chronos-inside">Chronos</a> and similar give levels straight away. Check them the same way.</li>
          </ul>
          <p>If a range turns out too narrow or too wide, <a href="#conformal-prediction">conformal prediction</a> adjusts it with past misses.</p>
        </section>
        <section>
          <h2>Trend, seasons and promotions</h2>
          <p>The items here have no trend or season, so past sales can stand in for next week. Yours probably do. Then make the single-number forecast first, collect its past errors, and build the spread around the new forecast from those. Use errors made as far ahead as you need: next month is less certain than next week.</p>
          <p>If you know when a promotion comes, tell the forecast. In the promotion item the two humps are ordinary weeks and promotion weeks. Knowing which one is next would leave one narrow hump.</p>
        </section>
        <section>
          <h2>How to check it</h2>
          <ol>
            <li>Go back in time. For each past week, make the forecast using only earlier weeks.</li>
            <li>Note where the actual landed: in the lowest tenth of the forecast, the second tenth, and so on.</li>
            <li>An honest forecast fills every tenth equally. <b>U shape:</b> too narrow. <b>Hump in the middle:</b> too wide. <b>Leaning to the right:</b> sales are higher than you say. <b>Uneven bars all over:</b> the shape is wrong.</li>
            <li>Among honest forecasts, take the narrowest. The range score (CRPS) in the table rewards both, in units of sales, and lower is better.</li>
          </ol>
          <p>With whole numbers one amount can span several tenths, so it is shared out over them (Czado, Gneiting and Held 2009). For the same reason the 8-in-10 range of a slow item promises more than 80%. The table shows what was promised next to what happened.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Pick the slow, jumpy seller and choose the bell curve. Part of it lies below zero. Then try negative binomial.</li>
            <li>With the same item choose Poisson and look at "Is it honest?". The ends fill up: it is too narrow.</li>
            <li>Pick the seller with promotions. Only the replay sees two humps.</li>
            <li>Learn from only 13 weeks. The levels jump around, because 13 weeks can't tell you much about rare weeks.</li>
            <li>Make a missed sale 9 times as costly as a leftover. The cheapest stock is the 90% level, since 9 / (9 + 1) = 90%. More on the <a href="#newsvendor">newsvendor</a> page.</li>
          </ol>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pP = new Plot($("#pmf"), { pad: { l: 50 } }), pC = new Plot($("#cost"), { pad: { l: 50 } }), pF = new Plot($("#fan"), { pad: { l: 50 } }), pI = new Plot($("#pit"), { pad: { l: 50 } });
    let key = "steady", seed = 3, Y = make(key, seed), keepS = false;

    // A forecast is a running total F on the amounts 0, w, 2w, ... (w is 1 unless sales are large)
    function build(past, way, w, K) {
      const n = past.length, m = past.reduce((a, b) => a + b, 0) / n, v = past.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1), sd = Math.sqrt(v);
      const F = new Float64Array(K);
      let used = way, neg = 0;
      if (way === "nb" && v <= m * 1.02) used = "pois";
      if (m === 0 || (way === "bell" && sd === 0)) { for (let k = 0; k < K; k++) F[k] = k * w >= m - 1e-9 ? 1 : 0; return { F, m, v, used, neg }; }
      if (used === "replay") { const c = new Float64Array(K); past.forEach((y) => c[Math.min(K - 1, Math.ceil(y / w))]++); let s = 0; for (let k = 0; k < K; k++) { s += c[k]; F[k] = s / n; } }
      else if (used === "bell") { neg = pnorm((-0.5 - m) / sd); for (let k = 0; k < K; k++) F[k] = pnorm((k * w + 0.5 - m) / sd); }
      else if (used === "pois") for (let k = 0; k < K; k++) F[k] = m > 400 ? pnorm((k * w + 0.5 - m) / Math.sqrt(m)) : 1 - pgamma(k * w + 1, m);
      else {
        const r = (m * m) / (v - m), p = m / v;
        // add up exact chances for ordinary counts, use the beta function when steps are wider than 1
        if (w === 1) { let q = Math.exp(r * Math.log(p)), s = q; if (q > 1e-300) { F[0] = s; for (let k = 1; k < K; k++) { q *= ((k - 1 + r) / k) * (1 - p); s += q; F[k] = Math.min(1, s); } } else for (let k = 0; k < K; k++) F[k] = ibeta(r, k + 1, p); }
        else for (let k = 0; k < K; k++) F[k] = ibeta(r, k * w + 1, p);
      }
      return { F, m, v, used, neg };
    }
    const at = (D, q) => { let a = 0, b = D.F.length - 1; while (a < b) { const c = (a + b) >> 1; if (D.F[c] >= q - 1e-9) b = c; else a = c + 1; } return a; }; // grid position of a level
    const upTo = (D, k) => (k < 0 ? 0 : D.F[Math.min(k, D.F.length - 1)]);

    function grid() {
      const mx = Math.max(...Y), m = Y.reduce((a, b) => a + b, 0) / Y.length, sd = Math.sqrt(Y.reduce((a, b) => a + (b - m) ** 2, 0) / Y.length);
      const top = Math.max(mx * 1.25, m + 5 * sd, 8), w = Math.max(1, Math.ceil(top / 400));
      return { w, K: Math.ceil(top / w) + 2 };
    }
    // Go through the past weeks, forecasting each one from earlier weeks only
    function test(way, win, w, K) {
      const n = Y.length, T = Math.min(104, n - Math.min(win, Math.floor(n / 2))), out = [], bins = new Float64Array(10);
      for (let t = n - T; t < n; t++) {
        const D = build(Y.slice(Math.max(0, t - win), t), way, w, K), y = Math.min(K - 1, Math.round(Y[t] / w)), a = upTo(D, y - 1), b = upTo(D, y);
        const lo = at(D, 0.1), hi = at(D, 0.9);
        let s = 0; for (let k = 0; k < K; k++) s += (D.F[k] - (k >= y ? 1 : 0)) ** 2;
        for (let j = 0; j < 10; j++) { const l = j / 10, h = l + 0.1; bins[j] += b - a > 1e-9 ? Math.max(0, Math.min(h, b) - Math.max(l, a)) / (b - a) : (a >= l && a < h) || (j === 9 && a >= 1) ? 1 : 0; }
        out.push({ t, y, lo, hi, q1: at(D, 0.25), q3: at(D, 0.75), inn: y >= lo && y <= hi, prom: upTo(D, hi) - upTo(D, lo - 1), crps: s * w, under: y <= at(D, 0.95), p95: upTo(D, at(D, 0.95)) });
      }
      const avg = (f) => out.reduce((a, o) => a + f(o), 0) / out.length;
      return { out, T, bins: Array.from(bins, (x) => x / T), inside: avg((o) => +o.inn), promised: avg((o) => o.prom), crps: avg((o) => o.crps), under: avg((o) => +o.under), p95: avg((o) => o.p95) };
    }

    let G = null, D = null, TT = null, COST = null;
    function compute() {
      const win = Math.min(+$("#win").value, Y.length), way = root.querySelector("[name=pfw]:checked").value;
      G = grid(); D = build(Y.slice(-win), way, G.w, G.K); D.way = way; D.win = win;
      TT = Object.fromEntries(Object.keys(WAYS).map((k) => [k, test(k, win, G.w, G.K)]));
      const s = $("#S"); s.max = (G.K - 1) * G.w; s.step = G.w;
      if (!keepS) { s.value = at(D, 0.9) * G.w; keepS = true; }
      draw();
    }

    function draw() {
      const { w, K } = G, S = Math.min(K - 1, Math.round(+$("#S").value / w)), cu = +$("#cu").value, co = +$("#co").value, win = D.win;
      const pmf = Array.from({ length: K }, (_, k) => upTo(D, k) - upTo(D, k - 1)); // k = 0 also holds anything below zero
      const mean = pmf.reduce((a, p, k) => a + p * k * w, 0) + (1 - upTo(D, K - 1)) * K * w, out = 1 - upTo(D, S);
      // expected units left over and missed for every stock level
      const left = new Float64Array(K), miss = new Float64Array(K);
      for (let k = 0; k < K; k++) { left[k] = k ? left[k - 1] + upTo(D, k - 1) * w : 0; miss[k] = Math.max(0, mean - k * w + left[k]); }
      COST = Array.from({ length: K }, (_, k) => cu * miss[k] + co * left[k]);
      const crit = cu / (cu + co), best = Math.min(K - 1, at(D, crit)), u = (k) => n0(k * w);
      $("#winV").textContent = win + " weeks"; $("#SV").textContent = u(S) + (S * w === 1 ? " unit" : " units"); $("#cuV").textContent = "$" + cu; $("#coV").textContent = "$" + co;

      // the forecast
      const hiK = Math.min(K - 1, Math.max(at(D, 0.999), S, 6) + 2), loK = at(D, 0.001) > hiK * 0.35 ? Math.max(0, Math.min(at(D, 0.001), S) - 2) : 0;
      const per = Math.max(1, Math.ceil((hiK - loK + 1) / 60)), bars = [];
      for (let k = loK; k <= hiK; k += per) { let c = 0, o = 0; for (let j = k; j < k + per && j < K; j++) j <= S ? (c += pmf[j]) : (o += pmf[j]); bars.push([k, c, o]); }
      pP.x = [loK - 0.5, bars[bars.length - 1][0] + per - 0.5]; pP.y = [0, Math.max(...bars.map((b) => b[1] + b[2])) * 112];
      pP.clear(); pP.axes({ xLabel: "units sold next week", yLabel: per * w > 1 ? `chance per ${per * w} units` : "chance", xFormat: (v) => (Number.isInteger(v) ? n0(v * w) : ""), yFormat: (v) => +v.toFixed(1) + "%", yCount: 4 });
      const g = pP.ctx, bw = pP.sx(loK + per) - pP.sx(loK);
      bars.forEach(([k, c, o]) => { const x = pP.sx(k - 0.5) + bw * 0.08, W = bw * 0.84, y1 = pP.sy(c * 100), y2 = pP.sy((c + o) * 100); g.globalAlpha = 0.85; g.fillStyle = css("--accent"); g.fillRect(x, y1, W, pP.sy(0) - y1); g.fillStyle = css("--warm"); g.fillRect(x, y2, W, y1 - y2); }); g.globalAlpha = 1;
      pP.path([S + 0.5, S + 0.5], [0, pP.y[1]], css("--ink"), 2, [5, 4]);
      const lo = at(D, 0.1), hi = at(D, 0.9), pr = upTo(D, hi) - upTo(D, lo - 1), wk = Math.round(pr * 10);
      $("#say").innerHTML = `<b>In plain words:</b> ${wk >= 10 ? "almost every week" : `about ${wk} weeks in 10`} you will sell ${lo === hi ? u(lo) : `between ${u(lo)} and ${u(hi)}`}. With ${u(S)} in stock, the chance of running out is <b>${pc(out)}</b>.${D.neg > 0.005 ? ` The bell curve also gives a ${pc(D.neg)} chance to selling less than nothing, which can't happen. Here it is counted as 0.` : ""}${D.used !== D.way ? " Sales vary no more than a Poisson count would, so Poisson is used." : ""}`;

      // levels
      const LV = [[0.1, "Low: 9 weeks in 10 sell more, or the same"], [0.5, "Middle: half above, half below"], [0.8, "Enough 8 weeks in 10"], [0.9, "Enough 9 weeks in 10"], [0.95, "Enough 19 weeks in 20"], [0.99, "Enough 99 weeks in 100"]];
      $("#lev").innerHTML = `<tr><th>Level</th><th>Stock this much</th><th>Chance of running out</th><th>Missed sales, average</th><th>Left over, average</th></tr>` + LV.map(([q, t]) => { const k = at(D, q); return `<tr title="${t}"><td><b>P${Math.round(q * 100)}</b> · ${t}</td><td>${u(k)}</td><td>${pc(1 - upTo(D, k))}</td><td>${n1(miss[k])}</td><td>${n1(left[k])}</td></tr>`; }).join("");

      // cost
      const cHi = Math.min(K - 1, Math.max(at(D, 0.999), S) + 2);
      pC.x = [loK * w, cHi * w]; const cs = COST.slice(loK, cHi + 1); pC.y = [0, Math.min(Math.max(...cs), Math.min(...cs) * 8 + 1) * 1.08];
      pC.clear(); pC.axes({ xLabel: "units in stock", yLabel: "average cost per week", xFormat: n0, yFormat: (v) => "$" + n0(v), yCount: 4 });
      pC.path(cs.map((_, i) => (loK + i) * w), cs, css("--accent"), 2.4);
      pC.dot(best * w, COST[best], 6, css("--good"), css("--surface")); pC.path([S * w, S * w], [0, pC.y[1]], css("--ink"), 1.6, [5, 4]);
      $("#ccap").innerHTML = `The cheapest stock is <b>${u(best)}</b> (green dot), the ${Math.round(crit * 100)}% level: ${cu} / (${cu} + ${co}) = ${crit.toFixed(2)}. It costs ${usd(COST[best])} a week on average. Your ${u(S)} costs ${usd(COST[S])}.`;

      // the last year
      const R = TT[D.way], last = R.out.slice(-52), t0 = last[0].t, top = Math.max(...last.map((o) => Math.max(o.y, o.hi))) * w;
      const f = pF.ctx; pF.x = [0.5, last.length + 0.5]; pF.y = [0, top * 1.12 || 1]; pF.clear(); pF.axes({ xLabel: `last ${last.length} weeks`, yLabel: "units", yFormat: n0, yCount: 4 });
      const cw = pF.sx(2) - pF.sx(1), band = (a, b, al) => last.forEach((o, i) => { const y1 = pF.sy((o[b] + 0.4) * w), y2 = pF.sy(Math.max(0, (o[a] - 0.4) * w)); f.globalAlpha = al; f.fillStyle = css("--accent"); f.fillRect(pF.sx(i + 0.5), y1, cw + 0.4, y2 - y1); });
      band("lo", "hi", 0.22); band("q1", "q3", 0.3); f.globalAlpha = 1;
      last.forEach((o, i) => pF.dot(i + 1, o.y * w, 3.2, css(o.inn ? "--ink" : "--warm")));
      const inL = last.filter((o) => o.inn).length, prL = last.reduce((a, o) => a + o.prom, 0) / last.length;
      $("#fcap").textContent = `${inL} of ${last.length} weeks (${pc(inL / last.length)}) landed inside the 8-in-10 band, which promised ${pc(prL)}. Every week was forecast from earlier weeks only.`;

      // honesty
      const luck = 1.645 * Math.sqrt((0.1 * 0.9) / R.T), b = R.bins, p = pI.ctx;
      pI.x = [0, 10]; pI.y = [0, Math.max(0.25, ...b) * 112]; pI.clear();
      p.fillStyle = css("--muted"); p.globalAlpha = 0.2; p.fillRect(pI.sx(0), pI.sy((0.1 + luck) * 100), pI.iw, pI.sy(Math.max(0, 0.1 - luck) * 100) - pI.sy((0.1 + luck) * 100)); p.globalAlpha = 1;
      pI.axes({ xLabel: "tenth of the forecast where the actual landed (1 = lowest)", yFormat: (v) => v + "%", yCount: 5, xTicks: [], yLabel: "" });
      p.fillStyle = css("--muted"); p.font = `11px ${css("--font-mono")}`; p.textAlign = "center"; p.textBaseline = "top";
      b.forEach((v, i) => { p.fillStyle = css("--accent"); p.globalAlpha = 0.6; const x = pI.sx(i) + 3, y = pI.sy(v * 100); p.fillRect(x, y, pI.sx(i + 1) - pI.sx(i) - 6, pI.sy(0) - y); p.globalAlpha = 1; p.fillStyle = css("--muted"); p.fillText(i + 1, pI.sx(i + 0.5), pI.sy(0) + 6); });
      pI.path([0, 10], [10, 10], css("--ink"), 1.6, [5, 4]);
      const ends = b[0] + b[9], mid = b[3] + b[4] + b[5] + b[6], tol = 1.96 * Math.sqrt((0.2 * 0.8) / R.T), tolM = 1.96 * Math.sqrt((0.4 * 0.6) / R.T), low = b.slice(0, 5).reduce((a, c) => a + c, 0), tolL = 1.96 * Math.sqrt(0.25 / R.T), off = b.filter((v) => Math.abs(v - 0.1) > luck).length;
      $("#pcap").innerHTML = (ends > 0.2 + tol ? `<b>Too narrow.</b> The lowest and highest tenths hold ${pc(ends)} of the weeks, where 20% was promised. Extremes happen more often than this forecast says.` : off >= 5 ? `<b>Wrong shape.</b> ${off} of the 10 bars fall outside the luck band, so the forecast puts its chances in the wrong places.` : low < 0.5 - tolL ? `<b>Too low.</b> Only ${pc(low)} of the weeks fell in the lower half.` : low > 0.5 + tolL ? `<b>Too high.</b> ${pc(low)} of the weeks fell in the lower half.` : mid > 0.4 + tolM && ends < 0.2 ? `<b>Too wide.</b> The middle four tenths hold ${pc(mid)} of the weeks, where 40% was promised.` : `<b>No clear sign of dishonesty.</b> The bars are about level, give or take luck.`) + ` Based on ${R.T} weeks. For an honest forecast, about 9 bars in 10 end inside the grey band.`;

      // comparison
      const bestC = Math.min(...Object.values(TT).map((t) => t.crps));
      $("#cmp").innerHTML = `<tr><th>Way</th><th>8-in-10 range promised</th><th>Happened</th><th>P95 promised</th><th>Happened</th><th>Range score (CRPS)</th></tr>` + Object.entries(TT).map(([k, t]) => `<tr class="${k === D.way ? "on" : ""}"><td>${WAYS[k]}</td><td>${pc(t.promised)}</td><td>${pc(t.inside)}</td><td>${pc(t.p95)}</td><td>${pc(t.under)}</td><td${t.crps <= bestC * 1.0001 ? ' style="color:var(--good)"' : ""}>${t.crps < 10 ? t.crps.toFixed(3) : t.crps.toFixed(2)}</td></tr>`).join("");
      const rank = Object.entries(TT).sort((a, c) => a[1].crps - c[1].crps), gap = rank[0][1].crps > 0 ? (rank[1][1].crps / rank[0][1].crps - 1) * 100 : 0;
      $("#cmpCap").textContent = `Lower scores are better. ${WAYS[rank[0][0]]} scores best on these ${R.T} weeks${gap < 1 ? `, but ${WAYS[rank[1][0]]} is within 1%, so either will do` : `, ${gap.toFixed(0)}% ahead of ${WAYS[rank[1][0]]}`}. Look at promised against happened as well: a good score can hide a P95 that fails.`;

      $("#ro").innerHTML = `<div class="ro"><b>Average forecast</b><span class="num">${n1(mean)}</span></div><div class="ro"><b>8-in-10 range</b><span class="num">${u(lo)}–${u(hi)}</span></div><div class="ro"><b>Chance of running out</b><span class="num">${pc(out)}</span></div><div class="ro"><b>Missed sales, average</b><span class="num">${n1(miss[S])}</span></div><div class="ro"><b>Left over, average</b><span class="num">${n1(left[S])}</span></div>`;

      const B = (t) => `<b>${t}</b>`, sd = Math.sqrt(D.v), past = Y.slice(-win), over = past.filter((y) => y > S * w).length;
      const how = D.used === "replay" ? [`weeks that sold more than ${u(S)}: ${over} of ${win}`, `chance of running out = ${over} ÷ ${win} = ${B((over / win * 100).toFixed(1) + "%")}`]
        : D.used === "bell" ? [`spread (SD) = √${D.v.toFixed(1)} = ${sd.toFixed(2)}`, `z = (${u(S)} + 0.5 − ${D.m.toFixed(2)}) ÷ ${sd.toFixed(2)} = ${sd > 0 ? ((S * w + 0.5 - D.m) / sd).toFixed(2) : "–"}`, `chance of running out = 1 − NORM.S.DIST(z) = ${B((out * 100).toFixed(1) + "%")}`]
        : D.used === "pois" ? [`chance of 0 = e^−${D.m.toFixed(2)} = ${(Math.exp(-D.m) * 100).toFixed(1)}%`, `chance of running out = 1 − POISSON.DIST(${u(S)}, ${D.m.toFixed(2)}, TRUE) = ${B((out * 100).toFixed(1) + "%")}`]
        : [`r = ${D.m.toFixed(2)}² ÷ (${D.v.toFixed(2)} − ${D.m.toFixed(2)}) = ${((D.m * D.m) / (D.v - D.m)).toFixed(2)}, p = ${D.m.toFixed(2)} ÷ ${D.v.toFixed(2)} = ${(D.m / D.v).toFixed(3)}`, `chance of 0 = p^r = ${(Math.pow(D.m / D.v, (D.m * D.m) / (D.v - D.m)) * 100).toFixed(1)}%`, `chance of running out = 1 − chances of 0 to ${u(S)} = ${B((out * 100).toFixed(1) + "%")}`];
      $("#work").innerHTML = [`last ${win} weeks: average = ${B(D.m.toFixed(2))}, variance = ${B(D.v.toFixed(2))}${D.m > 0 ? `, so variance is ${(D.v / D.m).toFixed(1)} × the average` : ""}`, ...how, `cheapest level = ${cu} ÷ (${cu} + ${co}) = ${(crit * 100).toFixed(0)}% → ${B(u(best) + " units")}`, `cost at ${u(S)} = $${cu} × ${n1(miss[S])} missed + $${co} × ${n1(left[S])} left over = ${B(usd(COST[S]))}`].map((l) => `<div>${l}</div>`).join("");
      $("#best").onclick = () => { $("#S").value = best * w; draw(); };
    }

    const show = () => { $("#own").value = Y.join("\n"); $("#omsg").textContent = ""; };
    const load = (k) => { key = k; Y = make(k, seed); $("#item").value = k; keepS = false; show(); compute(); };
    $("#item").addEventListener("change", (e) => { if (MAKE[e.target.value]) load(e.target.value); });
    $("#newd").addEventListener("click", () => { seed++; load(MAKE[key] ? key : "steady"); });
    $("#own").addEventListener("input", (e) => {
      const parts = e.target.value.replace(/(\d),(?=\d{3}(?:\D|$))/g, "$1").split(/[\s,;]+/).filter(Boolean), v = parts.map(Number);
      if (v.some((x) => !isFinite(x) || x < 0)) { $("#omsg").textContent = "Only numbers of 0 or more, please. The charts still show the last list that worked."; return; }
      if (v.length < 30) { $("#omsg").textContent = `${v.length} weeks so far. At least 30 are needed.`; return; }
      const r = v.map(Math.round), rounded = r.some((x, i) => x !== v[i]);
      Y = r; key = "own"; const o = $("#item").querySelector("[value=own]"); o.hidden = false; $("#item").value = "own"; keepS = false;
      $("#omsg").textContent = `Using your ${v.length} weeks.${rounded ? " Part units were rounded." : ""}`; compute();
    });
    root.querySelectorAll("[name=pfw]").forEach((x) => x.addEventListener("change", compute));
    $("#win").addEventListener("input", compute);
    ["#S", "#cu", "#co"].forEach((s) => $(s).addEventListener("input", draw));
    show(); compute();
    return watch([pP.c, pC.c, pF.c, pI.c], (resized) => { if (resized) [pP, pC, pF, pI].forEach((p) => p.resize()); draw(); });
  },
});
