Lab.register({
  id: "count-regression",
  group: "Regression",
  title: "Regression for counts: Poisson and negative binomial",
  blurb: "Weekly units, orders, breakdowns and complaints are counts: whole numbers, never negative, often small. See why a straight line struggles, what Poisson regression fixes, and why real data usually needs the negative binomial.",
  lede: "Ordinary regression assumes the outcome can be any number and that the scatter around the line is the same everywhere. Counts break both: they can't go below zero, and their scatter grows with their size. Nelder and Wedderburn (1972) showed one framework, the generalised linear model, that handles counts, yes/no outcomes and more. For counts it gives Poisson regression, and its close cousin the negative binomial copes with the extra variation real data almost always has.",
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor" opacity=".45"><rect x="10" y="50" width="6" height="6"/><rect x="22" y="46" width="6" height="10"/><rect x="34" y="40" width="6" height="16"/><rect x="46" y="32" width="6" height="24"/><rect x="58" y="22" width="6" height="34"/><rect x="70" y="10" width="6" height="46"/></g><path d="M6 54 Q50 50 84 8"/></svg>`,
  quiz: [
    ["A Poisson regression says log(mean units) = 0.4 + 0.25 × store size + 0.26 × promo. What does the promo coefficient mean in plain words?", "A promotion multiplies expected units by e^0.26 ≈ 1.30, a 30% uplift, in every store. Effects in a log-link model are percentages, not fixed numbers of units."],
    ["Why can a straight-line (ordinary) regression give a negative forecast for a count?", "The line keeps falling at the same rate for small stores, so it can cross zero. Poisson regression models the log of the mean, and e to any power is positive, so its forecast never goes below zero."],
    ["What does 'overdispersion' mean, and how do you spot it?", "The counts vary more than a Poisson model allows (for Poisson the variance equals the mean). Check the Pearson statistic: sum of (y − μ)² / μ divided by (n − number of coefficients). Near 1 is fine; 2 or more means overdispersion."],
    ["If you ignore overdispersion, which numbers go wrong?", "The forecasts of the average are usually fine. The uncertainty is wrong: confidence intervals on effects are too narrow (so a weak promo looks 'significant'), and prediction intervals for stock are too narrow, so you hold too little safety stock."],
    ["How does the negative binomial allow extra variation?", "It lets each store or week have its own hidden rate, drawn from a gamma distribution around the regression mean. The variance becomes μ + α × μ², where α measures the extra variation. With α = 0 it is Poisson again."],
  ],
  diy: {
    intro: "Weekly units in B2:B201, store size in C2:C201, promo flag (1/0) in D2:D201. Coefficients b0, b1, b2 in H1:H3 (start at 0, 0, 0).",
    steps: [
      ["Expected units for each row from the log-link model.", "E2: =EXP($H$1+$H$2*C2+$H$3*D2)"],
      ["Poisson log-likelihood for each row (the part that depends on the coefficients).", "F2: =B2*LN(E2)-E2"],
      ["Fit with Solver: maximise the total by changing the coefficients.", "Solver → Set objective =SUM(F2:F201) → Max → By changing H1:H3 → GRG Nonlinear"],
      ["Check for overdispersion with the Pearson statistic (3 coefficients).", "=SUMPRODUCT((B2:B201-E2:E201)^2/E2:E201)/(COUNT(B2:B201)-3)"],
      ["Negative binomial: add α in H4 (start 0.1, keep it ≥ 0.0001) and use its log-likelihood instead, then re-run Solver changing H1:H4.", "G2: =GAMMALN(B2+1/$H$4)-GAMMALN(1/$H$4)-GAMMALN(B2+1)+B2*LN($H$4*E2/(1+$H$4*E2))-LN(1+$H$4*E2)/$H$4"],
      ["90% prediction interval for a row under the negative binomial (r = 1/α, success probability r / (r + μ)). Find the smallest k where the cumulative probability reaches 5% and 95%.", "=NEGBINOM.DIST(k, 1/$H$4, (1/$H$4)/(1/$H$4+E2), TRUE)\nPoisson: =POISSON.DIST(k, E2, TRUE)"],
      ["Promo uplift as a percentage.", "=EXP(H3)-1"],
    ],
  },
  deeper: [
    ["Nelder & Wedderburn (1972), Generalized linear models, Journal of the Royal Statistical Society A 135(3)", "https://doi.org/10.2307/2344614", "the paper that unified regression for counts, proportions and more"],
    ["Cameron & Trivedi (1990), Regression-based tests for overdispersion in the Poisson model, Journal of Econometrics 46(3)", "https://doi.org/10.1016/0304-4076(90)90014-K", "the simple overdispersion test used on this page"],
    ["Hilbe, Negative binomial regression (Cambridge University Press)", "https://doi.org/10.1017/CBO9780511973420", "a practical book on fitting and checking count models"],
    ["Wikipedia: Generalized linear model", "https://en.wikipedia.org/wiki/Generalized_linear_model", "overview with the link functions for each type of outcome"],
  ],

  mount(root) {
    const { Plot, watch, rng, fmt, css } = Lab;
    const N = 200;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="crc" aria-label="Weekly units against store size with fitted count models"></canvas>
          <div class="legend">
            <span><i style="background:var(--muted)"></i>Stores without promo</span>
            <span><i style="background:var(--warm)"></i>Stores with promo</span>
            <span><i style="background:var(--bad)"></i>Straight line (ordinary regression)</span>
            <span><i style="background:var(--accent)"></i>Poisson mean and 90% band</span>
            <span><i style="background:var(--good)"></i>Negative binomial 90% band</span>
          </div>
          <figcaption>Weekly units of one item in ${N} stores. Lines are for stores without a promotion; the dotted band is Poisson's 90% range and the shaded band is the negative binomial's. Both models are fitted on these stores and checked on ${N} new ones.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">The three models side by side</h4>
          <div style="overflow-x:auto"><table id="crt" style="width:100%;min-width:560px;border-collapse:collapse;font-size:.86rem;font-variant-numeric:tabular-nums"></table></div>
          <div id="crw" style="font-family:var(--font-mono);font-size:.84rem;line-height:1.9;overflow-x:auto;margin-top:8px"></div>
        </div>`,
      panel: `
        <div>
          <h4>The true demand</h4>
          <div class="ctrl"><label for="lvl">Average units, mid-size store <output id="lvlV"></output></label><input type="range" id="lvl" min="0.5" max="20" step="0.5" value="3"></div>
          <div class="ctrl"><label for="upl">True promo uplift <output id="uplV"></output></label><input type="range" id="upl" min="0" max="100" step="5" value="20"></div>
          <div class="ctrl"><label for="dis">Extra variation between stores (α) <output id="disV"></output></label><input type="range" id="dis" min="0" max="1.5" step="0.05" value="0.5"></div>
        </div>
        <div class="readouts" id="crro"></div>
        <div class="btns"><button class="btn" id="crn" type="button">New random stores</button></div>`,
      notes: `
        <section>
          <h2>Why counts need their own regression</h2>
          <p>Counts have three habits that a straight line ignores:</p>
          <ul>
            <li><b>They can't be negative.</b> A straight line fitted across small and large stores can predict −2 units for the smallest store.</li>
            <li><b>Effects are usually percentages.</b> A promotion adds more units in a big store than a small one. A straight line adds the same number of units everywhere.</li>
            <li><b>Scatter grows with the mean.</b> A store selling 2 a week might sell 0 to 5; one selling 40 might sell 28 to 52. Ordinary regression assumes one spread for all.</li>
          </ul>
          <p>Poisson regression fixes all three. It models the log of the expected count as a straight line, so the expected count is always positive and each input multiplies it by a fixed percentage. It assumes the variance equals the mean.</p>
          <div class="eq">log(μ) = b0 + b1 × size + b2 × promo &nbsp;&nbsp; units ~ Poisson(μ)</div>
        </section>
        <section>
          <h2>One framework for many outcomes</h2>
          <p>Nelder and Wedderburn (1972) noticed that ordinary regression, <a href="#logistic-regression">logistic regression</a> and Poisson regression are the same idea with two choices: a <b>distribution</b> for the outcome (normal, binomial, Poisson) and a <b>link</b> that turns the straight-line score into the mean (none, logistic, log). They called this the generalised linear model (GLM), and gave one fitting method for all of them: iteratively reweighted least squares, which repeats a weighted ordinary regression until the coefficients settle. This page fits the models that way.</p>
        </section>
        <section>
          <h2>Overdispersion and the negative binomial</h2>
          <p>Real counts nearly always vary more than Poisson allows, because stores (or weeks, or customers) differ in ways the inputs don't capture. The negative binomial gives each one its own hidden rate around the regression mean. Its variance is μ + α × μ²: α = 0 is Poisson, and larger α means more extra variation.</p>
          <p>Move α up and watch: the Poisson mean barely changes, but its 90% band (dotted) catches far fewer than 90% of new stores, and its confidence interval for the promo becomes too narrow. The negative binomial band (shaded) widens to match. For stock planning, the band is what sets <a href="#reorder-point">safety stock</a>, so this matters more than the average.</p>
          <p>For counts with many zeros (spare parts, slow movers), see <a href="#intermittent-demand">intermittent demand</a>. For yes/no outcomes, see <a href="#logistic-regression">logistic regression</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const plot = new Plot($("#crc"), { x: [0, 10.5], pad: { l: 48 } });
    let seed = 2;

    // Gamma(shape k, scale 1) by Marsaglia-Tsang; Poisson by multiplication (small means) or normal approximation
    function gamma(r, k) {
      if (k < 1) return gamma(r, k + 1) * Math.pow(r(), 1 / k);
      const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
      for (;;) { let x, v; do { x = r.normal(); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; }
    }
    function pois(r, m) {
      if (m > 60) return Math.max(0, Math.round(m + Math.sqrt(m) * r.normal()));
      const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= r(); } while (p > L); return k - 1;
    }
    function gen(r, n, lvl, upl, a) {
      const b1 = 0.25, b0 = Math.log(lvl) - b1 * 5, out = [];
      for (let i = 0; i < n; i++) {
        const size = 0.5 + 9.5 * r(), promo = r() < 0.35 ? 1 : 0, mu = Math.exp(b0 + b1 * size) * (1 + upl * promo);
        const lam = a > 0 ? mu * a * gamma(r, 1 / a) : mu;
        out.push({ size, promo, y: pois(r, lam) });
      }
      return out;
    }
    const X = (d) => [1, d.size, d.promo];
    const dot = (x, b) => x[0] * b[0] + x[1] * b[1] + x[2] * b[2];
    const inv3 = (A) => {
      const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      return [0, 1, 2].map((j) => Lab.solve(A.map((r) => r.slice()), I.map((r) => r[j]))).reduce((M, col, j) => { col.forEach((v, i) => (M[i][j] = v)); return M; }, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
    };
    function wls(data, w, z) {
      const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
      data.forEach((d, k) => { const x = X(d); for (let i = 0; i < 3; i++) { b[i] += w[k] * x[i] * z[k]; for (let j = 0; j < 3; j++) A[i][j] += w[k] * x[i] * x[j]; } });
      return { beta: Lab.solve(A.map((r) => r.slice()), b), A };
    }
    // IRLS for the log-link GLM; alpha = 0 is Poisson, alpha > 0 is negative binomial (NB2) with known alpha
    function glm(data, alpha, start) {
      const yb = data.reduce((s, d) => s + d.y, 0) / data.length;
      let beta = start || [Math.log(Math.max(yb, 0.1)), 0, 0], A, iters = 0, trace = [];
      for (let it = 0; it < 25; it++) {
        const mu = data.map((d) => Math.exp(dot(X(d), beta)));
        const w = mu.map((m) => m / (1 + alpha * m)), z = data.map((d, k) => dot(X(d), beta) + (d.y - mu[k]) / mu[k]);
        const f = wls(data, w, z), ch = Math.max(...f.beta.map((v, i) => Math.abs(v - beta[i])));
        beta = f.beta; A = f.A; iters = it + 1; trace.push(beta.slice());
        if (ch < 1e-7) break;
      }
      const mu = data.map((d) => Math.exp(dot(X(d), beta))), w = mu.map((m) => m / (1 + alpha * m));
      A = wls(data, w, mu).A;
      return { beta, cov: inv3(A), iters, trace };
    }
    // alpha by the Cameron-Trivedi auxiliary regression ((y-mu)^2 - y)/mu = alpha*mu, iterated with the NB fit
    function nbFit(data, pfit) {
      let alpha = 0, fit = pfit;
      for (let k = 0; k < 8; k++) {
        let num = 0, den = 0;
        data.forEach((d) => { const m = Math.exp(dot(X(d), fit.beta)); num += ((d.y - m) ** 2 - d.y); den += m * m; });
        alpha = Math.max(1e-4, num / den);
        fit = glm(data, alpha, fit.beta);
      }
      return { ...fit, alpha };
    }
    // quantiles of Poisson / NB by summing the pmf with its recurrence
    function quant(mu, alpha, ps) {
      const out = []; let k = 0, cdf, p;
      if (alpha <= 1e-4) { p = Math.exp(-mu); cdf = p; for (const q of ps) { while (cdf < q && k < 5000) { k++; p *= mu / k; cdf += p; } out.push(k); } }
      else { const r = 1 / alpha, pr = r / (r + mu); p = Math.pow(pr, r); cdf = p; for (const q of ps) { while (cdf < q && k < 5000) { k++; p *= ((k - 1 + r) / k) * (1 - pr); cdf += p; } out.push(k); } }
      return out;
    }
    const qMem = new Map();
    const band = (mu, a) => { const key = mu.toFixed(3) + "|" + a.toFixed(4); if (!qMem.has(key)) { if (qMem.size > 4000) qMem.clear(); qMem.set(key, quant(mu, a, [0.05, 0.95])); } return qMem.get(key); };

    function draw() {
      const lvl = +$("#lvl").value, upl = +$("#upl").value / 100, a = +$("#dis").value;
      $("#lvlV").textContent = lvl + " a week"; $("#uplV").textContent = Math.round(upl * 100) + "%"; $("#disV").textContent = a === 0 ? "0 (pure Poisson)" : a.toFixed(2);
      const r = rng(700 + seed), train = gen(r, N, lvl, upl, a), test = gen(r, N, lvl, upl, a);
      // ordinary least squares on the raw counts
      const ols = wls(train, train.map(() => 1), train.map((d) => d.y)).beta;
      const pf = glm(train, 0), nb = nbFit(train, pf);
      const muP = (d) => Math.exp(dot(X(d), pf.beta)), muN = (d) => Math.exp(dot(X(d), nb.beta));
      const pear = train.reduce((s, d) => s + (d.y - muP(d)) ** 2 / muP(d), 0) / (N - 3);
      const cover = (mf, al) => test.reduce((s, d) => { const [lo, hi] = band(mf(d), al); return s + (d.y >= lo && d.y <= hi ? 1 : 0); }, 0) / N;
      const covP = cover(muP, 0), covN = cover(muN, nb.alpha);
      const rmse = (f) => Math.sqrt(test.reduce((s, d) => s + (d.y - f(d)) ** 2, 0) / N);
      const fO = (d) => dot(X(d), ols), negO = test.filter((d) => fO(d) < 0).length;
      const ci = (fit) => { const b = fit.beta[2], se = Math.sqrt(fit.cov[2][2]); return [Math.exp(b) - 1, Math.exp(b - 1.96 * se) - 1, Math.exp(b + 1.96 * se) - 1]; };
      const cP = ci(pf), cN = ci(nb), pct = (v) => (v >= 0 ? "+" : "") + Math.round(v * 100) + "%";
      const inCI = (c) => upl >= c[1] && upl <= c[2];

      // plot
      const yMax = Math.max(...train.map((d) => d.y), ...[0.5, 10].map((s) => band(muN({ size: s, promo: 0 }), nb.alpha)[1])) * 1.08;
      plot.y = [Math.min(0, fO({ size: 0, promo: 0 }) - 1), Math.max(4, yMax)]; plot.clear();
      plot.axes({ xLabel: "store size (thousand m²)", yLabel: "weekly units", yCount: 5 });
      const { ctx } = plot, xs = Array.from({ length: 81 }, (_, i) => 0.5 + (9.5 * i) / 80);
      const bN = xs.map((s) => band(muN({ size: s, promo: 0 }), nb.alpha)), bP = xs.map((s) => band(muP({ size: s, promo: 0 }), 0));
      ctx.save(); ctx.fillStyle = css("--good"); ctx.globalAlpha = 0.16; ctx.beginPath();
      xs.forEach((s, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, plot.sx(s), plot.sy(bN[i][1])));
      for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(plot.sx(xs[i]), plot.sy(bN[i][0]));
      ctx.closePath(); ctx.fill(); ctx.restore();
      plot.path(xs, bN.map((q) => q[1]), css("--good"), 1.2);
      plot.path(xs, bN.map((q) => q[0]), css("--good"), 1.2);
      plot.path(xs, bP.map((q) => q[1]), css("--accent"), 1.4, [2, 3]);
      plot.path(xs, bP.map((q) => q[0]), css("--accent"), 1.4, [2, 3]);
      ctx.save(); ctx.strokeStyle = css("--line"); ctx.beginPath(); ctx.moveTo(plot.sx(0), plot.sy(0)); ctx.lineTo(plot.sx(10.5), plot.sy(0)); ctx.stroke(); ctx.restore();
      train.forEach((d) => plot.dot(d.size, d.y, 2.6, css(d.promo ? "--warm" : "--muted")));
      plot.fn((s) => fO({ size: s, promo: 0 }), css("--bad"), 2);
      plot.fn((s) => muP({ size: s, promo: 0 }), css("--accent"), 2.4);

      const pill = (ok, txt) => `<span class="pill ${ok ? "ok" : "bad"}">${txt}</span>`;
      $("#crro").innerHTML = `
        <div class="ro"><b>Overdispersion (Pearson ÷ df; Poisson ≈ 1)</b><span class="pill ${pear < 1.5 ? "ok" : pear < 3 ? "warn" : "bad"}">${fmt(pear, 2)}</span></div>
        <div class="ro"><b>Estimated α (negative binomial)</b><span class="num">${fmt(nb.alpha, 2)}</span></div>
        <div class="ro"><b>New stores inside Poisson's 90% band</b>${pill(covP >= 0.85, Math.round(covP * 100) + "%")}</div>
        <div class="ro"><b>New stores inside NB's 90% band</b>${pill(covN >= 0.85, Math.round(covN * 100) + "%")}</div>`;

      const th_ = (t) => `<th style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)">${t}</th>`;
      const td = (t, st = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--grid);${st}">${t}</td>`;
      const tl = (t) => `<td style="padding:4px 8px;border-bottom:1px solid var(--grid)">${t}</td>`;
      const ciTxt = (c) => `${pct(c[0])} <span style="color:var(--muted)">(${pct(c[1])} to ${pct(c[2])})</span>`;
      const good = "color:var(--good)", bad = "color:var(--bad)";
      $("#crt").innerHTML = `<tr><th style="text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)">Model</th>${th_("Promo effect (95% CI)")}${th_("CI holds the true " + pct(upl) + "?")}${th_("Error on new stores (RMSE)")}${th_("Negative forecasts")}${th_("90% band holds")}</tr>
        <tr>${tl("Straight line")}${td("+" + fmt(ols[2], 2) + " units in every store")}${td("–")}${td(fmt(rmse(fO), 2))}${td(negO, negO ? bad : good)}${td("–")}</tr>
        <tr>${tl("Poisson")}${td(ciTxt(cP))}${td(inCI(cP) ? "yes" : "no", inCI(cP) ? good : bad)}${td(fmt(rmse(muP), 2))}${td("0", good)}${td(Math.round(covP * 100) + "%", covP >= 0.85 ? good : bad)}</tr>
        <tr>${tl("Negative binomial")}${td(ciTxt(cN))}${td(inCI(cN) ? "yes" : "no", inCI(cN) ? good : bad)}${td(fmt(rmse(muN), 2))}${td("0", good)}${td(Math.round(covN * 100) + "%", covN >= 0.85 ? good : bad)}</tr>`;

      const b = (t) => `<b style="color:var(--ink)">${t}</b>`, mu_ = (t) => `<span style="color:var(--muted)">${t}</span>`;
      const c3 = (v) => v.map((x) => fmt(x, 3)).join(", ");
      const ex = { size: 2, promo: 1 }, mP = muP(ex), mN = muN(ex), [pl, ph] = band(mP, 0), [nl, nh] = band(mN, nb.alpha);
      const seP = Math.sqrt(pf.cov[2][2]), seN = Math.sqrt(nb.cov[2][2]);
      $("#crw").innerHTML = [
        `Poisson by reweighted least squares: start [${c3(pf.trace[0])}] → … → [${c3(pf.beta)}] in ${b(pf.iters)} rounds ${mu_("(weights = μ, so big stores count more)")}`,
        `promo coefficient ${b(fmt(pf.beta[2], 3))} → e^${fmt(pf.beta[2], 3)} = ${b(fmt(Math.exp(pf.beta[2]), 3))} → uplift ${b(pct(cP[0]))} in every store`,
        `overdispersion: Σ(y − μ)²/μ ÷ (${N} − 3) = ${b(fmt(pear, 2))} ${mu_(pear < 1.5 ? "(close to 1: Poisson is fine)" : "(well above 1: the counts vary more than Poisson allows)")}`,
        `α from Σ[(y − μ)² − y] ÷ Σμ² = ${b(fmt(nb.alpha, 3))}; promo standard error ${fmt(seP, 3)} (Poisson) vs ${b(fmt(seN, 3))} (NB) ${mu_(seN > seP * 1.1 ? "— Poisson is overconfident" : "")}`,
        `small store (2k m²) on promo: mean ${b(fmt(mP, 2))}; 90% range Poisson ${b(pl + "–" + ph)} units, NB ${b(nl + "–" + nh)} units ${mu_("(the NB upper end is what safety stock should cover)")}`,
      ].map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
    }

    ["#lvl", "#upl", "#dis"].forEach((s) => $(s).addEventListener("input", draw));
    $("#crn").addEventListener("click", () => { seed++; draw(); });
    draw();
    return watch([plot.c], (resized) => { if (resized) plot.resize(); draw(); });
  },
});
