Lab.register({
  id: "joint-futures",
  group: "Forecasting",
  title: "Futures that add up: ranges for every level",
  blurb: "Add up each store's high and you get too much stock. Replay whole weeks of past forecast errors instead, and get ranges for stores, regions and the total that agree.",
  lede: "A forecast range for each store doesn't tell you the range for the warehouse that serves them all. The stores rarely have their worst week together, so adding up their highs asks for too much stock. Pretending they have nothing to do with each other asks for too little. The way out is to build whole futures: each one has a number for every store, and the total is simply their sum. This page does it with past forecast errors, which works in Excel, and then shows what newer AI methods such as flow matching add.",
  quiz: [
    ["Two stores each have a 95% high that is 40 above their forecast. Is 80 above the total forecast the 95% high for the total?", "Only if their misses always move together. If they are unrelated and roughly bell-shaped, it is about √(40² + 40²) = 57. Reality is usually in between, and whole-week futures measure where."],
    ["Why must you replay a whole row of past errors, and not pick a separate week for each store?", "The row holds what happened together. If heat raised sales everywhere in week 31, all stores were too low in that row. Picking a different week per store breaks that link, and the range for the total comes out too narrow."],
    ["Your lead time is 4 weeks. Why replay 4 weeks in a row instead of 4 separate weeks?", "Misses often last: if you were too low this week, you are often too low next week. A run of weeks keeps that. Four separate weeks let the misses cancel too easily, so the high comes out too low."],
    ["You have 30 weeks of errors and want a 99% high. What is the problem?", "The worst 1% of 30 weeks is less than one week, so the answer is just your worst week, and something worse is quite likely. Collect more weeks, pool errors from similar items, or fit a distribution and say that you did."],
    ["Do the 95% highs of the stores add up to the 95% high of the total when the futures add up?", "No, and they shouldn't. Each single future adds up exactly. The highs come from different futures, so their sum is larger than the total's high."],
  ],
  diy: {
    intro: "On a sheet called Err: one row per past week (104 weeks in rows 2 to 105) and one column per store (B to E), each holding actual − forecast. On this sheet: weekly forecasts in B1:E1 and the lead time in weeks in H1.",
    steps: [
      ["Fill Err with past errors, using the forecast as it was at the time.", "Err!B2: =Actual!B2-Forecast!B2"],
      ["Column A: the first week of each run. List every run once. With 104 weeks and a lead time of 4 there are 101, in rows 4 to 104.", "A4: =ROW()-3"],
      ["Demand over the lead time for the first store in this future: forecast × weeks + that run of errors. Copy across to E and down.", "B4: =MAX(0,B$1*$H$1+SUM(INDEX(Err!B$2:B$105,$A4):INDEX(Err!B$2:B$105,$A4+$H$1-1)))"],
      ["Add up inside the row. Regions work the same way.", "F4: =SUM(B4:E4)"],
      ["The 95% high for the total, and for one store.", "=PERCENTILE.INC(F4:F104,0.95)\n=PERCENTILE.INC(B4:B104,0.95)"],
      ["What you save compared with adding up the highs.", "=PERCENTILE.INC(B4:B104,0.95)+PERCENTILE.INC(C4:C104,0.95)+PERCENTILE.INC(D4:D104,0.95)+PERCENTILE.INC(E4:E104,0.95)-PERCENTILE.INC(F4:F104,0.95)"],
      ["The chance that the total goes over a limit, such as warehouse space in H2.", "=COUNTIF(F4:F104,\">\"&H2)/COUNT(F4:F104)"],
      ["Check for a lean first. If the average error is far from zero, every future is shifted by it: fix the forecast, or decide to keep the shift.", "=AVERAGE(Err!B2:B105)"],
    ],
  },
  deeper: [
    ["Panagiotelis, Gamakumara, Athanasopoulos & Hyndman (2023), Probabilistic forecast reconciliation: Properties, evaluation and score optimisation, EJOR 306(2)", "https://doi.org/10.1016/j.ejor.2022.07.040", "the theory of ranges that add up"],
    ["Ben Taieb, Taylor & Hyndman (2017), Coherent probabilistic forecasts for hierarchical time series, ICML", "https://proceedings.mlr.press/v70/taieb17a.html", "full ranges for every level, tested on smart meters"],
    ["Künsch (1989), The jackknife and the bootstrap for general stationary observations, Annals of Statistics 17(3)", "https://doi.org/10.1214/aos/1176347265", "why to resample runs of neighbouring values"],
    ["della Maggiora et al. (2026), Probabilistic end-to-end hierarchical forecasting with conditional flow matching", "https://arxiv.org/abs/2612.35874", "HCFM, the neural network version"],
    ["Olivares et al. (2023), CLOVER: probabilistic forecasting with coherent learning objective reparameterization", "https://arxiv.org/abs/2307.09797", "the method HCFM is compared with"],
    ["Lipman et al. (2023), Flow matching for generative modeling, ICLR", "https://arxiv.org/abs/2210.02747", "the paper that introduced flow matching"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor" stroke="none"><rect x="8" y="34" width="12" height="24" opacity=".9"/><rect x="8" y="20" width="12" height="13" opacity=".4"/><rect x="26" y="40" width="12" height="18" opacity=".9"/><rect x="26" y="22" width="12" height="17" opacity=".4"/><rect x="44" y="28" width="12" height="30" opacity=".9"/><rect x="44" y="10" width="12" height="17" opacity=".4"/><rect x="62" y="38" width="12" height="20" opacity=".9"/><rect x="62" y="28" width="12" height="9" opacity=".4"/></g><path d="M4 16 H92" stroke-dasharray="4 4"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, css, qnorm, pnorm } = Lab;
    const START = [["Store A", 120, 25], ["Store B", 80, 30], ["Store C", 150, 20], ["Store D", 60, 40]];
    const ITEMS = START.map((r) => r.slice());
    const n0 = (v) => Math.round(v).toLocaleString("en-US");
    const h4 = (t) => `<h4 class="jf-h">${t}</h4>`;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot jf-a">
          <canvas id="bars" aria-label="Sixteen possible futures as stacked bars, one part per store, with the total forecast and the high"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px"></i>Store A</span><span><i style="background:var(--accent);height:10px;opacity:.5"></i>Store B</span><span><i style="background:var(--violet);height:10px"></i>Store C</span><span><i style="background:var(--violet);height:10px;opacity:.5"></i>Store D</span><span><i style="background:var(--ink)"></i>Forecast</span><span><i style="background:var(--warm)"></i>High of the total</span></div>
          <figcaption>Sixteen possible futures for demand over the lead time. Each bar is one replay of the past, and its parts add up to its total.</figcaption>
        </figure>
        <div class="plot jf-box">${h4("The first five futures, in numbers")}<div style="overflow-x:auto"><table id="five" class="jf-t"></table></div></div>
        <figure class="plot jf-a">
          <canvas id="hist" aria-label="Histogram of the total over all futures with three candidate stock levels"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px;opacity:.55"></i>Futures</span><span><i style="background:var(--accent)"></i>High from the futures</span><span><i style="background:var(--warm)"></i>All store highs added up</span><span><i style="background:var(--good)"></i>Right answer (known here)</span></div>
          <figcaption id="hcap"></figcaption>
        </figure>
        <div class="plot jf-box">${h4("The range at every level")}<div style="overflow-x:auto"><table id="lev" class="jf-t"></table></div><p class="hint" id="levCap"></p></div>
        <div class="plot jf-box">${h4("Is it just luck? 200 other pasts")}<div style="overflow-x:auto"><table id="many" class="jf-t"></table></div><p class="hint" id="manyCap"></p></div>
        <div class="plot jf-box">${h4("Worked out with these numbers")}<div id="work" class="jf-work"></div></div>
        <figure class="plot jf-f">
          ${h4("What flow matching does")}
          <canvas id="flow" aria-label="Random points moving into the pattern of past weeks for two stores"></canvas>
          <div class="legend"><span><i style="background:var(--muted);height:8px;opacity:.6"></i>Past weeks</span><span><i style="background:var(--accent);height:8px"></i>Made-up weeks</span><span><i style="background:var(--warm);height:8px"></i>One week to follow</span></div>
          <div style="display:flex;gap:12px;align-items:end;padding:8px 6px"><div class="ctrl" style="flex:1"><label for="ft">From noise to a likely week <output id="ftV"></output></label><input type="range" id="ft" min="0" max="60" step="1" value="0"></div><button class="btn primary" id="play" type="button">Play</button></div>
          <figcaption id="fcap"></figcaption>
        </figure>
        <style>
        .plot.jf-a canvas{aspect-ratio:auto;height:300px;touch-action:auto}.plot.jf-f canvas{aspect-ratio:auto;height:360px;touch-action:auto}
        .jf-box{padding:14px}.jf-h{margin:0 0 10px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}.jf-f .jf-h{padding:8px 6px 0}
        .jf-t{width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums}
        .jf-t th{text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500;vertical-align:bottom}
        .jf-t td{text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);font-family:var(--font-mono);white-space:nowrap}
        .jf-t th:first-child,.jf-t td:first-child{text-align:left;font-family:var(--font-body)}.jf-t tr.b td{font-weight:700}
        .jf-t input{width:62px;font:inherit;padding:4px 5px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--ink);text-align:right}
        .jf-work{font-family:var(--font-mono);font-size:.82rem;line-height:1.8}.jf-work div{padding-left:2ch;text-indent:-2ch}
        </style>`,
      panel: `
        <div><h4>Weekly forecasts</h4><table class="jf-t" id="ed"><tr><th>Store</th><th>Forecast</th><th>Typical miss %</th></tr>${ITEMS.map((r, i) => `<tr><td>${r[0]}</td><td><input type="number" min="0" step="any" data-i="${i}" data-j="1" value="${r[1]}" aria-label="Weekly forecast for ${r[0]}"></td><td><input type="number" min="0" max="100" step="any" data-i="${i}" data-j="2" value="${r[2]}" aria-label="Typical miss in percent for ${r[0]}"></td></tr>`).join("")}</table><p class="hint">A and B are the North region, C and D the South.</p></div>
        <div class="ctrl"><label for="rho">Stores miss together <output id="rhoV"></output></label><input type="range" id="rho" min="0" max="1" step="0.05" value="0.3"></div>
        <div class="ctrl"><label for="phi">Misses last from week to week <output id="phiV"></output></label><input type="range" id="phi" min="0" max="0.8" step="0.05" value="0.3"></div>
        <div class="ctrl"><label for="L">Lead time <output id="LV"></output></label><input type="range" id="L" min="1" max="8" step="1" value="4"></div>
        <div class="ctrl"><label for="W">Weeks of past errors <output id="WV"></output></label><input type="range" id="W" min="26" max="260" step="13" value="104"></div>
        <div class="ctrl"><label for="p">High = enough stock in <output id="pV"></output></label><input type="range" id="p" min="80" max="99" step="1" value="95"></div>
        <div class="ctrl"><span style="font-size:.9rem">Across stores, replay</span><div class="seg" id="row"><button type="button" data-v="whole" aria-pressed="true">Whole weeks</button><button type="button" data-v="own" aria-pressed="false">Each on its own</button></div></div>
        <div class="ctrl"><span style="font-size:.9rem">Over the lead time, replay</span><div class="seg" id="run"><button type="button" data-v="run" aria-pressed="true">Weeks in a row</button><button type="button" data-v="single" aria-pressed="false">Single weeks</button></div></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="newd" type="button">New random past</button><button class="btn" id="reset" type="button">Reset</button></div>`,
      notes: `
        <section>
          <h2>The idea</h2>
          <ol>
            <li>Forecast each store as you do now.</li>
            <li>Keep the past errors (actual − forecast): one row per week, one column per store.</li>
            <li>Take a run of past weeks as long as the lead time, and add its errors to the forecasts, for all stores at once.</li>
            <li>Add up to regions and the total. That is one future.</li>
            <li>Do this for every run you have, then read any percentile at any level.</li>
          </ol>
          <div class="eq">future = forecast over the lead time + one run of past errors</div>
          <p>Each future adds up because the total is never forecast separately: it is the sum of the parts.</p>
        </section>
        <section>
          <h2>Do you need thousands of random draws?</h2>
          <p>Not if you replay weeks in a row. With 104 weeks and a lead time of 4 there are only 101 runs, so listing each once is exact and drawing 1,000 of them adds nothing. Random draws are needed when you mix pieces, such as single weeks, different weeks per store, or several short runs glued together to cover a long horizon. This page uses 2,000 draws in those cases.</p>
        </section>
        <section>
          <h2>Where it helps</h2>
          <ul>
            <li><b>Central warehouse stock:</b> the high of the total, not the sum of the stores' highs. The formula version is on the <a href="#risk-pooling">risk pooling</a> page. Futures need no formula and no bell curve.</li>
            <li><b>Shared production and raw materials:</b> turn each future into material needs with the recipe, then read the percentile per material. See <a href="#mrp-bom">MRP</a>.</li>
            <li><b>Containers and space:</b> count the futures that go over the limit.</li>
            <li><b>Money:</b> put a price on each future to get the range of revenue or cost, as in <a href="#monte-carlo-risk">Monte Carlo risk</a>.</li>
          </ul>
        </section>
        <section>
          <h2>What goes wrong</h2>
          <ul>
            <li><b>Too little history.</b> A high is set by your few worst weeks. In the table of 200 other pasts, a short history gives enough stock less often than promised. Move "Weeks of past errors" to 26 to see it.</li>
            <li><b>Errors from the wrong distance.</b> A forecast made 8 weeks ahead misses by more than one made last week. Replay errors of forecasts made as far ahead as yours. This page keeps the miss the same size for every week.</li>
            <li><b>Things that never happened.</b> Replays can't show a promotion or a disruption that isn't in the past. Add those by hand with a <a href="#stress-test">stress test</a>.</li>
            <li><b>Items that have grown.</b> Errors from when a store sold half as much are too small. Store them as a percentage of the forecast instead.</li>
            <li><b>Sales capped by stockouts.</b> The error looks small because nothing was left to sell. See <a href="#censored-demand">hidden demand</a>.</li>
          </ul>
        </section>
        <section>
          <h2>Flow matching and HCFM</h2>
          <p>Replaying can only repeat what happened. A <b>generative model</b> learns the pattern and makes new weeks that look like it. <b>Flow matching</b> (Lipman et al. 2023) does this by learning which way to push each point: start with pure noise, take many small steps, and end at a likely week. The same idea is used to generate images.</p>
          <p>In the last chart, each point is a week, with one store's sales across and the other's up. The past has ordinary weeks and promotion weeks. The noise splits and settles into both groups. With only two stores the right push can be worked out directly, so no neural network is trained here.</p>
          <p><b>Hierarchical conditional flow matching</b> (HCFM, December 2026) uses a neural network for the push, steers it with each series' past ("conditional"), and keeps the levels adding up ("hierarchical"). On six public benchmarks the authors report the lowest range error on four, and 13.4% lower error on average than an earlier method, CLOVER. It is a new preprint, so wait for independent tests.</p>
          <p><b>When is it worth it?</b> Perhaps with hundreds of related series, long histories, and patterns that depend on things you know ahead, such as season or promotions. Test it on past weeks against the replay on this page. If it can't beat that, you don't need it.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Set "Stores miss together" to 0, then to 1. At 1, adding up the highs is right and there is nothing to save.</li>
            <li>Set it to 0.6 and switch to "Each on its own". The high of the total drops below the right answer, because the replay has forgotten that bad weeks are shared.</li>
            <li>Set "Misses last" to 0.8 and switch to "Single weeks". The high is again too low.</li>
            <li>Set the history to 26 weeks and press "New random past" a few times. The high jumps around. Then try 260.</li>
          </ol>
          <p>To make separate forecasts for each level agree first, see <a href="#reconciliation">reconciliation</a>. To score a range, see <a href="#pinball-crps">pinball loss and CRPS</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pB = new Plot($("#bars"), { pad: { l: 54 } }), pH = new Plot($("#hist"), { pad: { l: 46 } }), pF = new Plot($("#flow"), { pad: { l: 50 } });
    let seed = 26, row = "whole", run = "run", timer = 0, anim = 0;

    // same as Excel's PERCENTILE.INC
    const quant = (a, p) => { const s = Float64Array.from(a).sort(), k = p * (s.length - 1), i = Math.floor(k); return i + 1 < s.length ? s[i] + (k - i) * (s[i + 1] - s[i]) : s[i]; };
    const read = () => ({ rho: +$("#rho").value, phi: +$("#phi").value, L: +$("#L").value, W: +$("#W").value, p: +$("#p").value / 100, f: ITEMS.map((r) => r[1]), sd: ITEMS.map((r) => (r[1] * r[2]) / 100) });

    // past errors: a shared part and an own part, both carrying over from week to week
    function past(r, o) {
      const k = o.sd.length, keep = Math.sqrt(1 - o.phi ** 2), a = Math.sqrt(o.rho), b = Math.sqrt(1 - o.rho);
      const E = o.sd.map(() => new Float64Array(o.W)), u = o.sd.map(() => r.normal());
      let s = r.normal();
      for (let t = 0; t < o.W; t++) {
        if (t) { s = o.phi * s + keep * r.normal(); for (let i = 0; i < k; i++) u[i] = o.phi * u[i] + keep * r.normal(); }
        for (let i = 0; i < k; i++) E[i][t] = o.sd[i] * (a * s + b * u[i]);
      }
      return E;
    }
    // futures: demand over the lead time, stores x futures. `from` holds the past weeks used by the first store
    function futures(E, o, r, rowWay, runWay, N) {
      const starts = o.W - o.L + 1, k = E.length, exact = rowWay === "whole" && runWay === "run", n = exact ? starts : N;
      const D = E.map(() => new Float64Array(n)), from = [];
      for (let j = 0; j < n; j++) {
        let w = null;
        for (let i = 0; i < k; i++) {
          if (!w || rowWay === "own") w = runWay === "run" ? ((q) => Array.from({ length: o.L }, (_, h) => q + h))(exact ? j : Math.floor(r() * starts)) : Array.from({ length: o.L }, () => Math.floor(r() * o.W));
          if (!i) from.push(w);
          let e = 0; for (const t of w) e += E[i][t];
          D[i][j] = Math.max(0, o.f[i] * o.L + e);
        }
      }
      return { D, from, n };
    }
    const add = (D, ids) => Float64Array.from(D[0], (_, j) => ids.reduce((s, i) => s + D[i][j], 0));
    // standard deviation of the total miss over the lead time, from the settings
    function trueSd(o) {
      let v = 0; o.sd.forEach((a, i) => o.sd.forEach((b, j) => (v += a * b * (i === j ? 1 : o.rho))));
      let g = o.L; for (let h = 1; h < o.L; h++) g += 2 * (o.L - h) * o.phi ** h;
      return Math.sqrt(v * g);
    }

    function draw() {
      const o = read(), r = rng(seed), E = past(r, o), F = futures(E, o, rng(seed + 1000), row, run, 2000);
      const all = [0, 1, 2, 3], tot = add(F.D, all), fc = o.f.reduce((a, b) => a + b, 0) * o.L, sdT = trueSd(o);
      const hi = quant(tot, o.p), highs = F.D.map((d) => quant(d, o.p)), sum = highs.reduce((a, b) => a + b, 0), right = fc + qnorm(o.p) * sdT;
      const pc = Math.round(o.p * 100) + "%", weeks = (w) => (run === "run" ? (o.L === 1 ? `${w[0] + 1}` : `${w[0] + 1}–${w[o.L - 1] + 1}`) : w.map((t) => t + 1).join(", "));
      $("#rhoV").textContent = o.rho.toFixed(2); $("#phiV").textContent = o.phi.toFixed(2); $("#LV").textContent = o.L + (o.L === 1 ? " week" : " weeks"); $("#WV").textContent = o.W; $("#pV").textContent = pc + " of cases";

      // sixteen futures, spread evenly over the list
      const pick = Array.from({ length: 16 }, (_, j) => Math.floor((j * F.n) / 16)), g = pB.ctx, top = Math.max(hi, sum, fc, ...pick.map((j) => tot[j])) * 1.06 || 1;
      pB.x = [0, 16]; pB.y = [0, top]; pB.clear(); pB.axes({ xTicks: [], xLabel: "one bar = one future", yFormat: n0 });
      pick.forEach((j, b) => { let y = 0; all.forEach((i) => { const v = F.D[i][j], x = pB.sx(b + 0.14), w = pB.sx(b + 0.86) - x; g.fillStyle = css(i < 2 ? "--accent" : "--violet"); g.globalAlpha = i % 2 ? 0.45 : 0.9; g.fillRect(x, pB.sy(y + v), w, pB.sy(y) - pB.sy(y + v)); y += v; }); });
      g.globalAlpha = 1;
      pB.path([0, 16], [fc, fc], css("--ink"), 1.6, [5, 4]); pB.path([0, 16], [hi, hi], css("--warm"), 2.2);

      // whole numbers are rounded per store first, so the printed parts add up to the printed totals
      $("#five").innerHTML = `<tr><th>Past weeks replayed${row === "own" ? " (Store A)" : ""}</th>${ITEMS.map((x) => `<th>${x[0]}</th>`).join("")}<th>North</th><th>South</th><th>Total</th></tr>` + pick.slice(0, 5).map((j) => { const v = all.map((i) => Math.round(F.D[i][j])); return `<tr><td>${weeks(F.from[j])}</td>${v.map((x) => `<td>${n0(x)}</td>`).join("")}<td>${n0(v[0] + v[1])}</td><td>${n0(v[2] + v[3])}</td><td><b>${n0(v[0] + v[1] + v[2] + v[3])}</b></td></tr>`; }).join("");

      // histogram of the total
      const lo = Math.min(...tot, fc), up = Math.max(...tot, sum, right), pad = (up - lo) * 0.04 || 1, B = 26, bins = new Array(B).fill(0);
      pH.x = [lo - pad, up + pad]; const bw = (pH.x[1] - pH.x[0]) / B;
      tot.forEach((v) => bins[Math.min(B - 1, Math.floor((v - pH.x[0]) / bw))]++);
      pH.y = [0, (Math.max(...bins) / F.n) * 108]; pH.clear(); pH.axes({ xFormat: n0, xLabel: "total demand over the lead time", yFormat: (v) => v + "%", yCount: 4, xCount: 5 });
      const q = pH.ctx; q.fillStyle = css("--accent"); q.globalAlpha = 0.45;
      bins.forEach((c, i) => { const x = pH.sx(pH.x[0] + i * bw), y = pH.sy((c / F.n) * 100); q.fillRect(x + 0.5, y, pH.sx(pH.x[0] + (i + 1) * bw) - x - 1, pH.sy(0) - y); }); q.globalAlpha = 1;
      const line = (v, c, d) => pH.path([v, v], [0, pH.y[1]], css(c), 2.4, d);
      line(sum, "--warm"); line(right, "--good", [6, 4]); line(hi, "--accent");
      $("#hcap").textContent = `${F.n.toLocaleString("en-US")} futures. The high of the total is ${n0(hi)}. Adding up the four store highs gives ${n0(sum)}. The right answer is ${n0(right)}, which we only know because this past is made up.`;

      const LV = [["Total", all, 1], ["North", [0, 1], 1], ["South", [2, 3], 1], ...ITEMS.map((x, i) => [x[0], [i], 0])];
      $("#lev").innerHTML = `<tr><th>Level</th><th>Forecast</th><th>Low (${Math.round(100 - o.p * 100)}%)</th><th>High (${pc})</th><th>Store highs added</th></tr>` + LV.map(([n, ids, b]) => { const d = add(F.D, ids); return `<tr class="${b ? "b" : ""}"><td>${n}</td><td>${n0(ids.reduce((s, i) => s + o.f[i], 0) * o.L)}</td><td>${n0(quant(d, 1 - o.p))}</td><td>${n0(quant(d, o.p))}</td><td>${b ? n0(ids.reduce((s, i) => s + highs[i], 0)) : ""}</td></tr>`; }).join("");
      $("#levCap").textContent = "All levels come from the same futures, so they tell one story. The highs themselves don't add up, because each comes from a different future.";

      const save = sum - hi, buf = sum - fc;
      $("#ro").innerHTML = `
        <div class="ro"><b>Total forecast</b><span class="num">${n0(fc)}</span></div>
        <div class="ro"><b>High of the total</b><span class="num">${n0(hi)}</span></div>
        <div class="ro"><b>Store highs added up</b><span class="num">${n0(sum)}</span></div>
        <div class="ro"><b>Safety stock saved by pooling</b><span class="num">${n0(save)}${buf > 0 ? ` (${Math.round((save / buf) * 100)}%)` : ""}</span></div>
        <div class="ro"><b>Different futures possible</b><span class="num">${F.n < 2000 ? F.n : "thousands"}</span></div>`;

      const w = F.from[pick[1]], e0 = w.map((t) => E[0][t]), eSum = e0.reduce((a, b) => a + b, 0), v = all.map((i) => Math.round(F.D[i][pick[1]])), B_ = (t) => `<b>${t}</b>`, sg = (x) => (x < 0 ? "− " : "+ ") + Math.abs(x).toFixed(1), raw = o.f[0] * o.L + eSum;
      $("#work").innerHTML = [
        `second future, Store A: replay past week${o.L > 1 ? "s" : ""} ${weeks(w)}`,
        `errors: ${e0.map((x, i) => (i ? sg(x) : x.toFixed(1))).join(" ")} = ${B_(eSum.toFixed(1))}`,
        `demand = ${o.f[0]} × ${o.L} ${sg(eSum)} = ${B_(n0(Math.max(0, raw)))}${raw < 0 ? " (never below 0)" : ""}`,
        `total of this future = ${v.map(n0).join(" + ")} = ${B_(n0(v.reduce((a, b) => a + b, 0)))}`,
        `safety stock from the futures = ${n0(hi)} − ${n0(fc)} = ${B_(n0(hi - fc))}`,
        `safety stock from adding highs = ${n0(sum)} − ${n0(fc)} = ${B_(n0(sum - fc))}`,
        `right answer = ${n0(fc)} + ${qnorm(o.p).toFixed(3)} × ${sdT.toFixed(1)} = ${B_(n0(right))}`,
      ].map((l) => `<div>${l}</div>`).join("");

      clearTimeout(timer); $("#many").style.opacity = 0.4; timer = setTimeout(() => many(o, fc, sdT, right), 120);
    }

    // The same three methods on 200 other pasts. The chance of enough stock is exact, since the settings are known.
    function many(o, fc, sdT, right) {
      const r = rng(4242), M = 200, WAY = [["Add up the store highs", []], ["Each store on its own", []], ["Whole weeks", []]];
      for (let m = 0; m < M; m++) {
        const E = past(r, o), A = futures(E, o, r, "whole", run, 400), own = futures(E, o, r, "own", run, 400);
        WAY[0][1].push(A.D.reduce((s, d) => s + quant(d, o.p), 0)); WAY[1][1].push(quant(add(own.D, [0, 1, 2, 3]), o.p)); WAY[2][1].push(quant(add(A.D, [0, 1, 2, 3]), o.p));
      }
      const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, ok = (x) => (sdT > 0 ? pnorm((x - fc) / sdT) : 1);
      const per = WAY.map(([n, a]) => [n, mean(a) - fc, mean(a.map(ok)) * 100]);
      $("#many").innerHTML = `<tr><th>How the high is made</th><th>Safety stock, average</th><th>Enough stock in</th></tr>` + per.map(([n, s, c]) => `<tr><td>${n}</td><td>${n0(s)}</td><td>${c.toFixed(1)}%</td></tr>`).join("") + `<tr class="b"><td>Right answer</td><td>${n0(right - fc)}</td><td>${(o.p * 100).toFixed(1)}%</td></tr>`;
      const gap = o.p * 100 - per[2][2];
      $("#manyCap").textContent = `Each method was given ${M} different pasts of ${o.W} weeks with the same settings${run === "single" ? ", replaying single weeks" : ""}. You want the last column to match the promise with as little stock as possible. ${gap > 1.5 ? `Whole weeks fall ${gap.toFixed(1)} points short here, because ${run === "single" && o.phi > 0 && o.L > 1 ? "single weeks forget that misses last, and " : ""}a limited past holds few really bad stretches. Allow a margin, or collect more weeks.` : "Whole weeks come close to the promise here."}`;
      $("#many").style.opacity = 1;
    }

    // ----- Flow matching with the push worked out exactly from the past weeks.
    // A noise point z travels to a past week m along x = (1 - t) z + t m, with a little blur h. The push at x is the average of those directions, weighted by how likely each is there.
    const STEPS = 60, NP = 220, H = 0.16;
    const FL = (() => {
      const r = rng(21), raw = Array.from({ length: 140 }, (_, i) => { const promo = i % 4 === 0, s = r.normal(); return [(promo ? 190 : 110) + 13 * s + 8 * r.normal(), (promo ? 130 : 75) + 9 * s + 6 * r.normal()]; });
      const mu = [0, 1].map((d) => raw.reduce((s, x) => s + x[d], 0) / raw.length), sd = [0, 1].map((d) => Math.sqrt(raw.reduce((s, x) => s + (x[d] - mu[d]) ** 2, 0) / raw.length));
      const m = raw.map((x) => [(x[0] - mu[0]) / sd[0], (x[1] - mu[1]) / sd[1]]);
      let x = Array.from({ length: NP }, () => [r.normal(), r.normal()]);
      const path = [x];
      for (let k = 0; k < STEPS; k++) {
        const t = k / STEPS, s2 = (1 - t) ** 2 + (t * H) ** 2, c = (t * H * H - (1 - t)) / s2;
        x = x.map(([a, b]) => {
          let W = 0, va = 0, vb = 0;
          const dd = m.map((q) => (a - t * q[0]) ** 2 + (b - t * q[1]) ** 2), dm = Math.min(...dd);
          m.forEach((q, i) => { const w = Math.exp((dm - dd[i]) / (2 * s2)); W += w; va += w * (q[0] + c * (a - t * q[0])); vb += w * (q[1] + c * (b - t * q[1])); });
          return [a + va / W / STEPS, b + vb / W / STEPS];
        });
        path.push(x);
      }
      return { raw, path: path.map((p) => p.map((v) => [v[0] * sd[0] + mu[0], v[1] * sd[1] + mu[1]])) };
    })();
    function flow() {
      const k = +$("#ft").value, P = FL.path[k], me = 3;
      pF.x = [0, 270]; pF.y = [0, 190]; pF.clear(); pF.axes({ xLabel: "Store A, units a week", yLabel: "Store B, units a week" });
      pF.clip((g) => {
        FL.raw.forEach(([a, b]) => { g.globalAlpha = 0.35; pF.dot(a, b, 3, css("--muted")); });
        g.globalAlpha = 0.75; P.forEach(([a, b], i) => i !== me && pF.dot(a, b, 3, css("--accent"))); g.globalAlpha = 1;
      });
      pF.path(FL.path.slice(0, k + 1).map((q) => q[me][0]), FL.path.slice(0, k + 1).map((q) => q[me][1]), css("--warm"), 2);
      pF.dot(P[me][0], P[me][1], 6, css("--warm"), css("--surface"));
      const a = Math.round(P[me][0]), b = Math.round(P[me][1]);
      $("#ftV").textContent = k === 0 ? "pure noise" : k === STEPS ? "done" : `step ${k} of ${STEPS}`;
      $("#fcap").textContent = `The orange week is now ${a} for Store A and ${b} for Store B, a total of ${a + b}. ${k === STEPS ? "The points have settled into ordinary weeks (lower left) and promotion weeks (upper right). They are new weeks that follow the same pattern." : "Move the slider or press Play to push the noise towards the pattern of the past."}`;
    }
    const stop = () => { cancelAnimationFrame(anim); anim = 0; $("#play").textContent = "Play"; };
    $("#play").addEventListener("click", () => {
      if (anim) return stop();
      const s = $("#ft"), t0 = performance.now(), from = +s.value >= STEPS ? 0 : +s.value; $("#play").textContent = "Pause";
      const tick = (now) => { s.value = Math.min(STEPS, from + Math.floor((now - t0) / 50)); flow(); if (+s.value < STEPS) anim = requestAnimationFrame(tick); else stop(); };
      anim = requestAnimationFrame(tick);
    });
    $("#ft").addEventListener("input", () => { stop(); flow(); });

    $("#ed").addEventListener("input", (e) => { const t = e.target, v = +t.value; ITEMS[+t.dataset.i][+t.dataset.j] = t.value !== "" && isFinite(v) ? Math.max(0, t.dataset.j === "2" ? Math.min(100, v) : v) : 0; draw(); });
    ["#rho", "#phi", "#L", "#W", "#p"].forEach((s) => $(s).addEventListener("input", draw));
    const press = (id, v) => root.querySelectorAll(id + " button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
    $("#row").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { row = b.dataset.v; press("#row", row); draw(); } });
    $("#run").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { run = b.dataset.v; press("#run", run); draw(); } });
    $("#newd").addEventListener("click", () => { seed++; draw(); });
    $("#reset").addEventListener("click", () => {
      seed = 26; row = "whole"; run = "run"; press("#row", row); press("#run", run);
      root.querySelectorAll("#ed input").forEach((x) => { const v = START[+x.dataset.i][+x.dataset.j]; ITEMS[+x.dataset.i][+x.dataset.j] = v; x.value = v; });
      ["#rho", "#phi", "#L", "#W", "#p"].forEach((s) => ($(s).value = $(s).defaultValue)); draw();
    });
    draw(); flow();
    const off = watch([pB.c, pH.c, pF.c], (resized) => { if (resized) [pB, pH, pF].forEach((p) => p.resize()); draw(); flow(); });
    return () => { stop(); clearTimeout(timer); if (off) off(); };
  },
});
