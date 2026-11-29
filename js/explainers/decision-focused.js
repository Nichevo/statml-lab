Lab.register({
  id: "decision-focused",
  group: "Supply chain",
  title: "Train on the decision, not the forecast: the data-driven newsvendor",
  blurb: "Instead of forecasting demand and then adding safety stock, let a model learn the order quantity directly by minimising the cost of being over or under. See when it wins.",
  lede: "The usual recipe is two steps: forecast average demand, then add a buffer based on a normal error. That works when errors are steady and symmetric. When demand is lopsided, or more uncertain on some days than others, the buffer is wrong in a predictable way. Ban and Rudin (2019) showed the alternative: train the model on the business cost itself, so it learns the order quantity in one step.",
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor" opacity=".45"><circle cx="12" cy="48" r="2"/><circle cx="22" cy="42" r="2"/><circle cx="30" cy="46" r="2"/><circle cx="40" cy="36" r="2"/><circle cx="50" cy="40" r="2"/><circle cx="60" cy="26" r="2"/><circle cx="70" cy="30" r="2"/><circle cx="80" cy="16" r="2"/></g><path d="M6 50 L90 22" stroke-dasharray="4 3"/><path d="M6 44 L90 8"/></svg>`,
  quiz: [
    ["What is the difference between 'forecast then optimise' and 'learn the decision'?", "Forecast-then-optimise fits a model to average demand (minimising squared error), then sets the order as forecast + z × a single error SD. Learn-the-decision fits the order quantity directly by minimising the newsvendor cost (the pinball loss at the critical ratio), so the buffer can differ by day and follow the real shape of the errors."],
    ["Why is the pinball loss at τ the same thing as the newsvendor cost?", "Pinball loss charges τ per unit when demand is above the order and (1 − τ) per unit when it is below. Set τ = Cu / (Cu + Co) and that is the newsvendor cost, scaled. Minimising it finds the τ-quantile, which is the best order."],
    ["When does learning the decision directly gain little?", "When errors are roughly normal with the same spread every day. Then forecast + z × σ is already the right quantile, and both methods agree. The gain comes from uneven spread (heteroscedasticity) and skewed demand."],
    ["What is the risk of learning the decision directly?", "You need enough data in each situation to estimate a high quantile, and the model is tied to one cost ratio. If prices change, you must retrain, while a forecast-plus-distribution can be reused for any ratio."],
  ],
  diy: {
    intro: "Daily demand in B2:B201 with features temperature C and weekend flag D (1/0). Underage cost Cu and overage cost Co in H1:H2.",
    steps: [
      ["Critical ratio τ.", "H3: =H1/(H1+H2)"],
      ["Forecast then optimise: ordinary regression for the mean, then add z × residual SD.", "coefficients: =LINEST(B2:B201,C2:D201)\nresidual SD: =STEYX(B2:B201,C2:D201)\norder: =forecast+NORM.S.INV($H$3)*SD"],
      ["Learn the decision: quantile regression at τ. Put coefficients a, b, c in K1:K3; order = a + b × temp + c × weekend.", "E2: =$K$1+$K$2*C2+$K$3*D2"],
      ["Newsvendor (pinball) cost for each day.", "F2: =IF(B2>E2,$H$1*(B2-E2),$H$2*(E2-B2))"],
      ["Use Solver: minimise =SUM(F2:F201) by changing K1:K3 (Simplex LP after rewriting, or GRG Nonlinear works for small data).", "Solver → Set objective =SUM(F2:F201) → Min → By changing K1:K3"],
      ["Compare both methods on a hold-out period: average cost per day and share of days with no stockout (should be near τ).", "=AVERAGE(cost_range)\n=AVERAGE(--(B_test<=order_test))"],
    ],
  },
  deeper: [
    ["Ban & Rudin (2019), The big data newsvendor: practical insights from machine learning, Operations Research 67(1)", "https://doi.org/10.1287/opre.2018.1757", "learning order quantities directly from features"],
    ["Bertsimas & Kallus (2020), From predictive to prescriptive analytics, Management Science 66(3)", "https://doi.org/10.1287/mnsc.2018.3253", "using ML similarity weights to make decisions"],
    ["Koenker & Bassett (1978), Regression quantiles, Econometrica 46(1)", "https://doi.org/10.2307/1913643", "quantile regression, the method used here"],
    ["Hunter & Lange (2000), Quantile regression via an MM algorithm, Journal of Computational and Graphical Statistics 9(1)", "https://doi.org/10.1080/10618600.2000.10474866", "the simple fitting method this page uses"],
  ],

  mount(root) {
    const { Plot, watch, rng, fmt, css, qnorm } = Lab;
    const NT = 300;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="dfc" aria-label="Daily demand against temperature with both order rules"></canvas>
          <div class="legend">
            <span><i style="background:var(--muted)"></i>Weekday demand (test days)</span>
            <span><i style="background:var(--warm)"></i>Weekend demand (test days)</span>
            <span><i style="background:var(--bad)"></i>Forecast + z × σ</span>
            <span><i style="background:var(--good)"></i>Learned order (quantile regression)</span>
          </div>
          <figcaption>A café's daily sales of a fresh product. Solid lines are weekend orders, dashed lines weekday orders. Both rules were trained on ${NT} earlier days and are scored on ${NT} new ones.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Worked out on the test days</h4>
          <div style="overflow-x:auto"><table id="dft" style="width:100%;min-width:560px;border-collapse:collapse;font-size:.86rem;font-variant-numeric:tabular-nums"></table></div>
          <div id="dfw" style="font-family:var(--font-mono);font-size:.84rem;line-height:1.9;overflow-x:auto;margin-top:8px"></div>
        </div>`,
      panel: `
        <div>
          <h4>Costs</h4>
          <div class="ctrl"><label for="cu">Margin lost per unit short (Cu) <output id="cuV"></output></label><input type="range" id="cu" min="0.5" max="9" step="0.5" value="4"></div>
          <div class="ctrl"><label for="co">Cost per unit left over (Co) <output id="coV"></output></label><input type="range" id="co" min="0.5" max="9" step="0.5" value="1"></div>
        </div>
        <div>
          <h4>How demand behaves</h4>
          <div class="ctrl"><label for="het">Weekend and hot days are less predictable <output id="hetV"></output></label><input type="range" id="het" min="0" max="2" step="0.1" value="1.2"></div>
          <div class="ctrl"><label for="skw">Skew (occasional very busy days) <output id="skwV"></output></label><input type="range" id="skw" min="0" max="1" step="0.1" value="0.6"></div>
        </div>
        <div class="readouts" id="dfro"></div>
        <div class="btns"><button class="btn" id="newd" type="button">New random days</button></div>`,
      notes: `
        <section>
          <h2>Two ways to set an order</h2>
          <ol>
            <li><b>Forecast, then optimise.</b> Fit a regression for average demand (minimising squared error). Then order forecast + z × σ, where z comes from the critical ratio τ = Cu / (Cu + Co) and σ is the spread of past errors, the same every day.</li>
            <li><b>Learn the decision.</b> Fit a regression whose output is the order itself, choosing coefficients that minimise the newsvendor cost on past days. That cost is the pinball loss at τ, so this is <a href="#prediction-intervals">quantile regression</a>.</li>
          </ol>
          <div class="eq">cost(order, demand) = Cu × max(demand − order, 0) + Co × max(order − demand, 0)</div>
          <p>Both use the same inputs (temperature and weekend). The difference is the target. The first targets the average and assumes the buffer is the same normal spread everywhere. The second goes straight for the percentile that the costs call for, separately for every situation the inputs describe.</p>
        </section>
        <section>
          <h2>What the research found</h2>
          <p>Ban and Rudin (2019) set out this "big data newsvendor" and tested it on nurse staffing in a hospital emergency department, using features such as day of week and time of day. The authors report lower costs than the usual forecast-then-optimise approach. Bertsimas and Kallus (2020) generalised the idea: use a machine learning model (nearest neighbours, trees or random forests) to find past days similar to today, and choose the decision that would have done best on those days.</p>
          <p>The gain depends on the data. Move "less predictable" to 0 and skew to 0: errors become normal with the same spread every day, and the two rules agree. Raise both: the single σ is too big on calm weekdays (too much stock) and too small on busy weekends (too many stockouts), and the learned order wins. Press "New random days" a few times: with these settings the learned order wins most samples by a few percent, but not every one, because a high percentile estimated from 300 days is noisy.</p>
        </section>
        <section>
          <h2>When to use which</h2>
          <ul>
            <li>Learn the decision when you have plenty of history, the cost ratio is stable, and the uncertainty clearly varies with the inputs.</li>
            <li>Keep forecast-then-optimise when you need one forecast for many uses (production, finance, several cost ratios), or when data is thin. Improve it by modelling the spread too, for example with <a href="#prediction-intervals">quantile forecasts</a> or <a href="#conformal-prediction">conformal prediction</a>.</li>
          </ul>
          <p>Related: <a href="#newsvendor">the newsvendor</a>, <a href="#pinball-crps">pinball loss</a>, <a href="#global-forecasting">global ML forecasting</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const plot = new Plot($("#dfc"), { x: [0, 35], pad: { l: 48 } });
    let seed = 6;

    function gen(r, n, het, skw) {
      const out = [];
      for (let i = 0; i < n; i++) {
        const temp = 5 + 28 * r(), we = r() < 2 / 7 ? 1 : 0;
        const mean = 40 + 1.6 * temp + 25 * we;
        const sd = 8 * (1 + het * (0.6 * we + (temp - 5) / 28));
        const e = skw ? (Math.exp(skw * r.normal()) - Math.exp((skw * skw) / 2)) / Math.sqrt((Math.exp(skw * skw) - 1) * Math.exp(skw * skw)) : r.normal();
        out.push({ temp, we, y: Math.max(0, mean + sd * e) });
      }
      return out;
    }
    const X = (d) => [1, d.temp, d.we, d.temp * d.we];
    function ols(data) {
      const A = Array.from({ length: 4 }, () => Array(4).fill(0)), b = Array(4).fill(0);
      for (const d of data) { const x = X(d); for (let i = 0; i < 4; i++) { b[i] += x[i] * d.y; for (let j = 0; j < 4; j++) A[i][j] += x[i] * x[j]; } }
      return Lab.solve(A, b);
    }
    // Quantile regression by the MM algorithm (Hunter & Lange 2000)
    function qreg(data, tau) {
      let beta = ols(data);
      for (let it = 0; it < 80; it++) {
        const A = Array.from({ length: 4 }, () => Array(4).fill(0)), b = Array(4).fill(0);
        for (const d of data) {
          const x = X(d), r = d.y - x.reduce((s, v, i) => s + v * beta[i], 0), w = 1 / (0.01 + Math.abs(r));
          for (let i = 0; i < 4; i++) { b[i] += w * x[i] * d.y + (2 * tau - 1) * x[i]; for (let j = 0; j < 4; j++) A[i][j] += w * x[i] * x[j]; }
        }
        beta = Lab.solve(A, b);
      }
      return beta;
    }

    function draw() {
      const cu = +$("#cu").value, co = +$("#co").value, het = +$("#het").value, skw = +$("#skw").value, tau = cu / (cu + co), z = qnorm(tau);
      $("#cuV").textContent = "$" + cu.toFixed(2); $("#coV").textContent = "$" + co.toFixed(2);
      $("#hetV").textContent = het === 0 ? "no" : het.toFixed(1) + "×"; $("#skwV").textContent = skw === 0 ? "none" : skw.toFixed(1);
      const r = rng(seed), train = gen(r, NT, het, skw), test = gen(r, NT, het, skw);
      const bo = ols(train), pred = (b, d) => X(d).reduce((s, v, i) => s + v * b[i], 0);
      const sig = Math.sqrt(train.reduce((s, d) => s + (d.y - pred(bo, d)) ** 2, 0) / (NT - 4));
      const bq = qreg(train, tau);
      const qA = (d) => Math.max(0, pred(bo, d) + z * sig), qB = (d) => Math.max(0, pred(bq, d));
      const score = (f, sub) => { let c = 0, ok = 0, st = 0; for (const d of sub) { const q = f(d); c += d.y > q ? cu * (d.y - q) : co * (q - d.y); if (d.y <= q) ok++; st += q; } return { c: c / sub.length, svc: ok / sub.length, stock: st / sub.length }; };
      const groups = [["All test days", test], ["Weekdays", test.filter((d) => !d.we)], ["Weekends", test.filter((d) => d.we)]];

      plot.y = [0, Math.max(...test.map((d) => d.y)) * 1.08]; plot.clear();
      plot.axes({ xLabel: "temperature °C", yLabel: "units sold", yCount: 5 });
      test.forEach((d) => plot.dot(d.temp, d.y, 2.6, css(d.we ? "--warm" : "--muted")));
      for (const we of [0, 1]) {
        const dash = we ? null : [6, 4];
        plot.fn((t) => qA({ temp: t, we }), css("--bad"), 2.2, dash);
        plot.fn((t) => qB({ temp: t, we }), css("--good"), 2.2, dash);
      }

      const A = score(qA, test), B = score(qB, test), save = 1 - B.c / A.c;
      $("#dfro").innerHTML = `
        <div class="ro"><b>Critical ratio τ</b><span class="num">${(tau * 100).toFixed(0)}%</span></div>
        <div class="ro"><b>Cost per day: forecast + z × σ</b><span class="num">$${fmt(A.c, 2)}</span></div>
        <div class="ro"><b>Cost per day: learned order</b><span class="num">$${fmt(B.c, 2)}</span></div>
        <div class="ro"><b>Saving</b><span class="pill ${save >= 0 ? "ok" : "bad"}">${(save * 100).toFixed(1)}%</span></div>`;
      const th_ = (t) => `<th style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)">${t}</th>`;
      const td = (t, st = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--grid);${st}">${t}</td>`;
      const svcCol = (v) => `color:var(${Math.abs(v - tau) < 0.04 ? "--good" : "--bad"})`;
      $("#dft").innerHTML = `<tr><th style="text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)"></th>${th_("Days")}${th_("No stockout: z × σ")}${th_("No stockout: learned")}${th_("Cost/day: z × σ")}${th_("Cost/day: learned")}</tr>` +
        groups.map(([nm, g]) => { const a = score(qA, g), b = score(qB, g); return `<tr><td style="padding:4px 8px;border-bottom:1px solid var(--grid)">${nm}</td>${td(g.length)}${td((a.svc * 100).toFixed(0) + "%", svcCol(a.svc))}${td((b.svc * 100).toFixed(0) + "%", svcCol(b.svc))}${td("$" + fmt(a.c, 2))}${td("$" + fmt(b.c, 2))}</tr>`; }).join("");
      const b = (t) => `<b style="color:var(--ink)">${t}</b>`, mu = (t) => `<span style="color:var(--muted)">${t}</span>`;
      const c4 = (v) => v.map((x) => fmt(x, 2)).join(", ");
      const wkGap = () => {
        const sd = score(qA, groups[1][1]).svc, se = score(qA, groups[2][1]).svc, all = score(qA, test).svc, msg = [];
        if (sd - se > 0.03) msg.push("one σ is too wide for calm weekdays and too narrow for busy weekends");
        if (all - tau > 0.03) msg.push("the normal z over-covers because skewed demand has a lower " + (tau * 100).toFixed(0) + "th percentile than a normal one");
        else if (tau - all > 0.03) msg.push("the normal z under-covers here");
        return msg.length ? "(" + msg.join("; ") + ")" : "(close to target: little for the learned order to fix)";
      };
      $("#dfw").innerHTML = [
        `τ = Cu ÷ (Cu + Co) = ${cu} ÷ ${cu + co} = ${b(tau.toFixed(3))} → z = ${b(z.toFixed(3))} ${mu(`target: no stockout on ${(tau * 100).toFixed(0)}% of days`)}`,
        `forecast + z × σ: mean model [1, temp, weekend, temp × weekend] = [${c4(bo)}], σ = ${b(fmt(sig, 1))} on every day`,
        `learned order (quantile regression at τ): [${c4(bq)}] ${mu("— its own slope and weekend uplift, set for the τ percentile")}`,
        `on the test days the single σ gives ${b((groups[1][1].length ? score(qA, groups[1][1]).svc * 100 : 0).toFixed(0) + "%")} no-stockout on weekdays and ${b((groups[2][1].length ? score(qA, groups[2][1]).svc * 100 : 0).toFixed(0) + "%")} at weekends, against a target of ${(tau * 100).toFixed(0)}% ${mu(wkGap())}`,
      ].map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
    }

    ["#cu", "#co", "#het", "#skw"].forEach((s) => $(s).addEventListener("input", draw));
    $("#newd").addEventListener("click", () => { seed++; draw(); });
    draw();
    return watch([plot.c], (resized) => { if (resized) plot.resize(); draw(); });
  },
});
