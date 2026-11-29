Lab.register({
  id: "planner-judgment",
  group: "Forecasting",
  title: "Planner judgment and bias: when your gut helps and when it hurts",
  blurb: "Play forecaster for 12 weeks, then see how you react to noise, whether you lean optimistic, and how you compare with a simple model. Based on decades of research on judgmental forecasting.",
  lede: "Most forecasts are touched by a person before they are used. People add real value when they know something the model can't see, but research shows predictable habits that cost accuracy: chasing last week's number in a stable series, reacting too slowly when something real has changed, leaning optimistic, and losing faith in a model after one visible miss. Try it yourself first, then see the patterns.",
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 36 L16 30 L28 38 L40 28 L52 34 L64 30" opacity=".5"/><path d="M64 30 L76 18 L90 14" stroke-dasharray="4 3"/><circle cx="76" cy="18" r="3" fill="currentColor"/><circle cx="20" cy="52" r="6"/><path d="M14 64 Q20 56 26 64"/></svg>`,
  quiz: [
    ["Demand for an item is stable at about 100 with random noise. Last week it was 130. A planner raises next week's forecast from 100 to 125. What does the research say about this?", "It's 'chasing noise'. In a stable series last week's surprise is mostly noise, so the best reaction is small (a smoothing weight of perhaps 0.1–0.2, so about 103–106). Kremer, Moritz and Siemsen (2011) found people over-react like this in stable series."],
    ["And in a series that really does drift, how do people tend to react?", "Too little. In the same experiments people under-reacted to real, lasting changes. They behave like exponential smoothing with the wrong weight in both directions: too high when the series is stable, too low when it is changing."],
    ["A planner's adjustments are right in direction 70% of the time but are on average 40% too large when they go up. What is that called and what is the fix?", "Optimism bias. Upward overrides tend to overshoot. Fixes: report FVA separately for upward and downward overrides, ask for a reason, and consider damping upward changes (or setting a minimum size for overrides)."],
    ["After a model misses badly in one visible month, the team stops using it, even though it beat the planners over the year. What is the effect called, and what helps?", "Algorithm aversion (Dietvorst, Simmons and Massey 2015). Letting people make small, bounded adjustments to the model's output restores trust while keeping most of its accuracy, and showing the track record over many periods (not one) helps too."],
    ["What is anchoring, and where does it show up in a forecast review?", "Starting from a number (last year's figure, the statistical forecast, the budget) and adjusting too little away from it. In reviews, the first number on the screen often becomes the anchor, so the order you show numbers in matters."],
  ],
  diy: {
    intro: "Weekly actuals in B2:B40, your forecasts (made before each actual was known) in C2:C40.",
    steps: [
      ["Your error each week and your bias (positive = you forecast too high).", "D2: =C2-B2\nbias: =AVERAGE(D2:D40)\nbias %: =SUM(D2:D40)/SUM(B2:B40)"],
      ["Your implied reaction to surprises: how much you moved your forecast after each miss. Surprise = last actual − last forecast; change = this forecast − last forecast.", "E3: =B2-C2\nF3: =C3-C2\nyour α: =SUMPRODUCT(E3:E40,F3:F40)/SUMSQ(E3:E40)"],
      ["A simple-exponential-smoothing benchmark with weight α in H1.", "G2: =B2\nG3: =$H$1*B2+(1-$H$1)*G2"],
      ["Best α for this series: try values 0.05 to 0.95 in a column and keep the one with the lowest MAE.", "=AVERAGE(ABS(B3:B40-G3:G40))   (one column per α, or use a Data Table)"],
      ["Compare: your MAE vs the model's. If yours is higher and your α is far above the best α, you're chasing noise; far below, you're slow to see real change.", "=AVERAGE(ABS(D2:D40))"],
    ],
  },
  deeper: [
    ["Tversky & Kahneman (1974), Judgment under uncertainty: heuristics and biases, Science 185(4157)", "https://doi.org/10.1126/science.185.4157.1124", "anchoring, availability and representativeness"],
    ["Lawrence, Goodwin, O'Connor & Önkal (2006), Judgmental forecasting: a review of progress over the last 25 years, IJF 22(3)", "https://doi.org/10.1016/j.ijforecast.2006.03.007", "when judgment helps, when it hurts"],
    ["Kremer, Moritz & Siemsen (2011), Demand forecasting behavior: system neglect and change detection, Management Science 57(10)", "https://doi.org/10.1287/mnsc.1110.1382", "people over-react in stable series and under-react in changing ones"],
    ["Fildes, Goodwin, Lawrence & Nikolopoulos (2009), Effective forecasting and judgmental adjustments, IJF 25(1)", "https://doi.org/10.1016/j.ijforecast.2008.11.010", "60,000 real overrides: large and downward help, small and upward hurt"],
    ["Dietvorst, Simmons & Massey (2015), Algorithm aversion, Journal of Experimental Psychology: General 144(1)", "https://doi.org/10.1037/xge0000033", "people abandon a better model after seeing it err"],
    ["Armstrong, Green & Graefe (2015), Golden rule of forecasting: be conservative, Journal of Business Research 68(8)", "https://doi.org/10.1016/j.jbusres.2015.03.031", "a checklist for reviewing forecasts"],
  ],

  mount(root) {
    const { Plot, watch, rng, fmt, css } = Lab;
    const HIST = 30, ROUNDS = 12, T = HIST + ROUNDS;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="pjc" aria-label="Weekly demand history and your forecasts"></canvas>
          <div class="legend">
            <span><i style="background:var(--ink)"></i>Actual demand</span>
            <span><i style="background:var(--violet)"></i>Your forecasts</span>
            <span><i style="background:var(--accent)"></i>Model (best smoothing)</span>
          </div>
          <figcaption id="pjcap">Set your forecast for next week with the slider, then press "Lock in". The actual is revealed and the next week begins.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Your forecasting profile</h4>
          <div id="prof" style="font-family:var(--font-mono);font-size:.84rem;line-height:1.9;overflow-x:auto"></div>
        </div>
        <figure class="plot short">
          <canvas id="pja" aria-label="Error against reaction to surprises"></canvas>
          <div class="legend">
            <span><i style="background:var(--accent)"></i>Model error at each reaction level</span>
            <span><i style="background:var(--violet)"></i>You</span>
            <span><i style="background:var(--warm)"></i>Where people typically sit (lab studies)</span>
          </div>
          <figcaption>How much a forecaster moves after a surprise (the smoothing weight α, from 0 = never moves to 1 = copies last week) against the error it produces on this series.</figcaption>
        </figure>`,
      panel: `
        <div class="ctrl">
          <label>Kind of series</label>
          <div class="seg" id="kind"><button type="button" data-v="stable" aria-pressed="true">Stable with noise</button><button type="button" data-v="drift" aria-pressed="false">Drifting level</button></div>
        </div>
        <div>
          <h4>Week <span id="wk"></span> of ${ROUNDS}</h4>
          <div class="ctrl"><label for="you">Your forecast for next week <output id="youV"></output></label><input type="range" id="you" min="0" max="250" step="1" value="100"></div>
          <div class="btns"><button class="btn primary" id="lock" type="button">Lock in</button><button class="btn" id="auto" type="button">Fill the rest like a typical person</button></div>
        </div>
        <div class="readouts" id="pro"></div>
        <div class="btns"><button class="btn" id="again" type="button">New series</button></div>`,
      notes: `
        <section>
          <h2>Four habits the research keeps finding</h2>
          <ul>
            <li><b>Chasing noise.</b> In a stable series, most of last week's surprise is random. The best response is a small one. People move much more than that, so their forecasts wobble and their errors grow. Kremer, Moritz and Siemsen (2011) found this in controlled experiments: people behaved like exponential smoothing with too high a weight.</li>
            <li><b>Missing real change.</b> In the same experiments, when the level really was drifting, people moved <i>too little</i>. They treated real change as noise. The authors call the combination "system neglect": people react to the surprise in front of them, not to how noisy or changeable the series is.</li>
            <li><b>Optimism.</b> Upward adjustments are often right in direction but too large. In 60,000 real forecasts at four companies, Fildes and colleagues (2009) found large downward overrides helped, while upward ones often didn't. See the portfolio block on the <a href="#forecast-value-added">FVA page</a>.</li>
            <li><b>Anchoring.</b> Tversky and Kahneman (1974) showed people start from any number in front of them and adjust too little. In a review meeting the statistical forecast, last year's actual or the budget can all act as anchors.</li>
          </ul>
        </section>
        <section>
          <h2>Reading your profile</h2>
          <div class="eq">your α ≈ Σ(surprise × change in your forecast) ÷ Σ(surprise²)</div>
          <p>Surprise is last week's actual minus last week's forecast. If you always moved your forecast by the same share of the surprise, that share is your α, the same weight exponential smoothing uses. Compare it with the best α for the series (the bottom of the curve). Far above it on a stable series means you chased noise; far below on a drifting series means you were slow to accept change.</p>
          <p>Bias is the average of (forecast − actual). A positive bias means you leaned high, which in a business turns into excess stock.</p>
        </section>
        <section>
          <h2>When human judgment does add value</h2>
          <p>The review by Lawrence, Goodwin, O'Connor and Önkal (2006) is clear that judgment helps when people know something the model doesn't: a promotion, a lost customer, a competitor's stockout, a price change. It hurts when it is used to "tidy up" routine numbers. Practical rules that follow:</p>
          <ul>
            <li>Only override when there is a reason the model can't know, and record the reason.</li>
            <li>Make big changes or none. Small tweaks add work and noise.</li>
            <li>Track bias, and check upward and downward overrides separately.</li>
            <li>Judge the model over many periods, not on its most visible miss. Dietvorst, Simmons and Massey (2015) found people abandon a better algorithm after seeing it err once; allowing small, bounded adjustments brings trust back.</li>
            <li>Be conservative (Armstrong, Green and Graefe 2015): damp trends, combine forecasts, and prefer simple methods unless complex ones have proved themselves.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Play 12 weeks on the stable series, honestly. Then compare your α with the best α.</li>
            <li>Press "New series", switch to "Drifting level", and play again. Did you keep up with the drift?</li>
            <li>Press "Fill the rest like a typical person" to see how a forecaster with lab-typical habits does: α 0.5 on stable series, 0.25 on drifting ones, and a slight upward lean.</li>
          </ol>
          <p>Related: <a href="#exponential-smoothing">exponential smoothing</a> (what α means), <a href="#forecast-value-added">FVA</a> (measuring whether overrides help), <a href="#change-points">change points</a> (telling real change from noise).</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pC = new Plot($("#pjc"), { x: [-0.5, T - 0.5], pad: { l: 46 } });
    const pA = new Plot($("#pja"), { x: [0, 1], pad: { l: 46 } });
    let seed = 7, kind = "stable", y = [], you = [], round = 0;

    function makeSeries() {
      const r = rng(seed * 13 + (kind === "drift" ? 5 : 0));
      y = []; let lvl = 100;
      for (let t = 0; t < T; t++) {
        if (kind === "drift") lvl += 6 * r.normal();
        y.push(Math.max(0, Math.round(lvl + (kind === "drift" ? 8 : 18) * r.normal())));
      }
      you = []; round = 0;
      const last = y[HIST - 1];
      $("#you").value = Math.round(last);
    }
    const ses = (a, from, to) => { let f = y[0]; const out = []; for (let t = 1; t < to; t++) { out[t] = f; f = a * y[t] + (1 - a) * f; } return out.slice(from, to); };
    const maeAt = (a, from, to) => { const f = ses(a, from, to); let s = 0; for (let i = 0; i < f.length; i++) s += Math.abs(y[from + i] - f[i]); return s / f.length; };
    function bestAlpha() { let ba = 0.05, bm = Infinity; for (let a = 0.02; a <= 1.0001; a += 0.02) { const m = maeAt(a, 5, T); if (m < bm) { bm = m; ba = a; } } return ba; }

    function draw() {
      const n = you.length, ba = bestAlpha(), model = ses(ba, HIST, T);
      $("#wk").textContent = Math.min(n + 1, ROUNDS); $("#youV").textContent = $("#you").value;
      $("#lock").disabled = n >= ROUNDS; $("#auto").disabled = n >= ROUNDS; $("#you").disabled = n >= ROUNDS;
      const shown = y.slice(0, HIST + n), hi = Math.max(...y, ...you, +$("#you").value) * 1.1;
      pC.y = [0, Math.max(160, hi)]; pC.clear();
      pC.axes({ xLabel: "week", yLabel: "units", yCount: 5 });
      const g = pC.ctx; g.save(); g.fillStyle = css("--accent-soft"); g.fillRect(pC.sx(HIST - 0.5), pC.pad.t, pC.sx(T - 0.5) - pC.sx(HIST - 0.5), pC.ih); g.restore();
      pC.path(shown.map((_, i) => i), shown, css("--ink"), 2);
      shown.forEach((v, i) => pC.dot(i, v, 2.5, css("--ink")));
      if (n) { pC.path(you.map((_, i) => HIST + i), you, css("--violet"), 2); you.forEach((v, i) => pC.dot(HIST + i, v, 4, css("--violet"), css("--surface"))); }
      if (n < ROUNDS) pC.dot(HIST + n, +$("#you").value, 6, css("--surface"), css("--violet"));
      if (n) pC.path(model.slice(0, n).map((_, i) => HIST + i), model.slice(0, n), css("--accent"), 1.8, [5, 4]);
      $("#pjcap").textContent = n >= ROUNDS ? "Done. Your 12 forecasts (violet) against what happened, with the best simple smoothing model for comparison." : `Week ${n + 1}: set your forecast for the next week (open dot), then press "Lock in".`;

      // profile
      const act = y.slice(HIST, HIST + n);
      const yourMae = n ? act.reduce((s, a, i) => s + Math.abs(a - you[i]), 0) / n : NaN;
      const modMae = n ? act.reduce((s, a, i) => s + Math.abs(a - model[i]), 0) / n : NaN;
      const naiveMae = n ? act.reduce((s, a, i) => s + Math.abs(a - y[HIST + i - 1]), 0) / n : NaN;
      const bias = n ? act.reduce((s, a, i) => s + (you[i] - a), 0) / n : NaN;
      // implied alpha: regress change in forecast on previous surprise
      let sxy = 0, sxx = 0;
      for (let i = 1; i < n; i++) { const e = y[HIST + i - 1] - you[i - 1], d = you[i] - you[i - 1]; sxy += e * d; sxx += e * e; }
      const myA = n >= 4 && sxx > 0 ? sxy / sxx : NaN;
      const verdict = !isFinite(myA) ? "play at least 4 weeks to estimate it" : myA > ba + 0.25 ? "you moved much more than the series deserves: chasing noise" : myA < ba - 0.25 ? "you moved much less than the series deserves: slow to accept change" : "close to the best reaction for this series";
      const b = (t) => `<b style="color:var(--ink)">${t}</b>`, mu = (t) => `<span style="color:var(--muted)">${t}</span>`;
      $("#prof").innerHTML = (n ? [
        `your MAE over ${n} week${n > 1 ? "s" : ""} = ${b(fmt(yourMae, 1))}  ${mu(`model (α = ${ba.toFixed(2)}) ${fmt(modMae, 1)} · naive (copy last week) ${fmt(naiveMae, 1)}`)}`,
        `your bias = average(forecast − actual) = ${b((bias >= 0 ? "+" : "−") + fmt(Math.abs(bias), 1))} ${mu(bias > 3 ? "you leaned high" : bias < -3 ? "you leaned low" : "about neutral")}`,
        `your reaction α ≈ Σ(surprise × change) ÷ Σ(surprise²) = ${b(isFinite(myA) ? myA.toFixed(2) : "–")} ${mu(`best for this series ${ba.toFixed(2)}: ${verdict}`)}`,
      ] : [`${mu("Lock in your first forecast to start your profile.")}`]).map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
      $("#pro").innerHTML = `
        <div class="ro"><b>Your MAE</b><span class="num">${n ? fmt(yourMae, 1) : "–"}</span></div>
        <div class="ro"><b>Model MAE</b><span class="num">${n ? fmt(modMae, 1) : "–"}</span></div>
        <div class="ro"><b>Your bias</b><span class="num">${n ? (bias >= 0 ? "+" : "−") + fmt(Math.abs(bias), 1) : "–"}</span></div>
        <div class="ro"><b>Your α / best α</b><span class="num">${isFinite(myA) ? myA.toFixed(2) : "–"} / ${ba.toFixed(2)}</span></div>`;

      // alpha curve
      const as = [], ms = []; for (let a = 0.02; a <= 1.0001; a += 0.02) { as.push(a); ms.push(maeAt(a, 5, T)); }
      const lo = Math.min(...ms), hiM = Math.max(...ms);
      pA.y = [lo * 0.9, hiM * 1.05]; pA.clear();
      const typ = kind === "stable" ? [0.35, 0.65] : [0.1, 0.35];
      const g2 = pA.ctx; g2.save(); g2.globalAlpha = 0.18; g2.fillStyle = css("--warm"); g2.fillRect(pA.sx(typ[0]), pA.pad.t, pA.sx(typ[1]) - pA.sx(typ[0]), pA.ih); g2.restore();
      pA.axes({ xLabel: "reaction to surprises α", yLabel: "MAE", yCount: 4 });
      pA.path(as, ms, css("--accent"), 2.2);
      pA.dot(ba, maeAt(ba, 5, T), 5, css("--accent"), css("--surface"));
      if (isFinite(myA)) { const a = Math.min(1, Math.max(0.02, myA)); pA.dot(a, maeAt(a, 5, T), 6, css("--violet"), css("--surface")); }
    }

    function lock(v) { if (you.length >= ROUNDS) return; you.push(v); $("#you").value = Math.round(v); draw(); }
    $("#lock").addEventListener("click", () => lock(+$("#you").value));
    $("#auto").addEventListener("click", () => {
      const a = kind === "stable" ? 0.5 : 0.25;
      while (you.length < ROUNDS) { const n = you.length, prevF = n ? you[n - 1] : y[HIST - 1], prevA = y[HIST + n - 1]; you.push(Math.round((a * prevA + (1 - a) * prevF) * 1.03)); }
      draw();
    });
    $("#you").addEventListener("input", draw);
    $("#again").addEventListener("click", () => { seed++; makeSeries(); draw(); });
    $("#kind").querySelectorAll("button").forEach((bt) => bt.addEventListener("click", () => {
      kind = bt.dataset.v; $("#kind").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === bt))); makeSeries(); draw();
    }));

    makeSeries(); draw();
    return watch([pC.c, pA.c], (resized) => { if (resized) { pC.resize(); pA.resize(); } draw(); });
  },
});
