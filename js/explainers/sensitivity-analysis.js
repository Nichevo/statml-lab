Lab.register({
  id: "sensitivity-analysis",
  group: "Risk",
  title: "Sensitivity analysis",
  blurb: "Which guess matters most? Move each input across its range and see how far the answer swings, where it flips from profit to loss, and what a one-at-a-time test misses when inputs act together. Tornado, spider plot, break-even values, two-way table and Sobol shares.",
  lede: "Any plan or model turns a handful of guesses into one answer. Sensitivity analysis asks how much that answer depends on each guess. It tells you which numbers are worth checking twice, which can stay rough, and how wrong a guess has to be before you would change your decision.",
  quiz: [
    ["Two inputs both change profit by $5,000 per 1% move. Are they equally important?", "Not necessarily. Importance is the effect per unit of change times how far the input can really move. If one is fixed by contract and the other could swing 30%, the second matters far more. That is why the ranges need as much care as the model."],
    ["An input shows no bar at all in the tornado. Can you ignore it?", "Not yet. The tornado holds everything else at its base value. The overtime premium has no bar here because at base demand no overtime is worked. When demand is high it costs real money. Check a two-way table or the total share before dropping an input."],
    ["What does a break-even value tell you that a swing doesn't?", "Whether the decision changes. A big swing that never crosses zero leaves the decision alone. A smaller one that crosses zero inside the likely range can flip it."],
    ["An input's 'alone' share is 2% and its 'in total' share is 15%. What does that mean?", "It hardly matters by itself but matters a lot in combination with other inputs. The 13-point gap is its part in interactions."],
    ["How is this different from Monte Carlo simulation?", "Monte Carlo asks how uncertain the answer is: the chance of a loss, the P10 and P90. Sensitivity analysis asks where that uncertainty comes from. The Sobol shares on this page use Monte Carlo runs to answer the second question."],
  ],
  diy: {
    intro: "On a sheet named Inputs, put the six inputs in rows 2 to 7 in this order: demand, price, unit cost, freight, overtime premium, fixed cost. Column A holds the names, B the low values, C the base, D the high. Put normal capacity in B9.",
    steps: [
      ["Base profit.", "B11: =C2*(C3-C4-C5)-C6*MAX(0,C2-B9)-C7"],
      ["Low cases, one per row: every input at base except one at its low. Enter in F2 and fill across to K7.", "F2: =IF(ROWS(F$2:F2)=COLUMNS($F2:F2),INDEX($B$2:$B$7,COLUMNS($F2:F2)),INDEX($C$2:$C$7,COLUMNS($F2:F2)))"],
      ["High cases, the same way. Enter in F10 and fill across to K15.", "F10: =IF(ROWS(F$10:F10)=COLUMNS($F10:F10),INDEX($D$2:$D$7,COLUMNS($F10:F10)),INDEX($C$2:$C$7,COLUMNS($F10:F10)))"],
      ["Profit for each case. Fill L2 down to L7, then copy it to L10:L15.", "L2: =F2*(G2-H2-I2)-J2*MAX(0,F2-$B$9)-K2"],
      ["Swing for each input. Fill down to M7. Sort by it and chart it as stacked bars for a tornado.", "M2: =ABS(L10-L2)"],
      ["Break-even price: the price at which profit is zero. For any other input use Data > What-If Analysis > Goal Seek: set B11 to 0 by changing that input's base cell.", "=(C7+C6*MAX(0,C2-B9))/C2+C4+C5"],
      ["Two-way table: put =B11 in a corner cell, overtime premiums across the top and demands down the side. Select the block, then Data > What-If Analysis > Data Table, with row input C6 and column input C2.", ""],
      ["For the total share, start a second sheet with 5,000 random runs. This draws demand; put the other five inputs in B to F by changing the row number.", "A2: =LET(u,RAND(),a,Inputs!$B$2,m,Inputs!$C$2,b,Inputs!$D$2,IF(u<(m-a)/(b-a),a+SQRT(u*(b-a)*(m-a)),b-SQRT((1-u)*(b-a)*(b-m))))"],
      ["Profit for each run in G. Put a second, fresh draw of demand in H (same formula as A2), and the profit with only demand redrawn in I.", "G2: =A2*(B2-C2-D2)-E2*MAX(0,A2-Inputs!$B$9)-F2\nI2: =H2*(B2-C2-D2)-E2*MAX(0,H2-Inputs!$B$9)-F2"],
      ["Demand's total share of the variation in profit. Repeat with a redraw of each other input.", "=SUMXMY2(G2:G5001,I2:I5001)/(2*5000)/VAR.S(G2:G5001)"],
    ],
  },
  deeper: [
    ["Eschenbach (1992), Spiderplots versus tornado diagrams for sensitivity analysis, Interfaces 22(6)", "https://doi.org/10.1287/inte.22.6.40", "when to use which chart"],
    ["Saltelli & Annoni (2010), How to avoid a perfunctory sensitivity analysis, Environmental Modelling & Software 25(12)", "https://doi.org/10.1016/j.envsoft.2010.04.012", "why one-at-a-time tests fall short"],
    ["Saltelli et al. (2019), Why so many published sensitivity analyses are false, Environmental Modelling & Software 114", "https://doi.org/10.1016/j.envsoft.2019.01.012", "a review of common practice"],
    ["The same review, free on arXiv", "https://arxiv.org/abs/1711.11359", "open-access version"],
    ["Morris (1991), Factorial sampling plans for preliminary computational experiments, Technometrics 33(2)", "https://doi.org/10.1080/00401706.1991.10484804", "a cheap first screen for models with many inputs"],
    ["Sobol′ (2001), Global sensitivity indices for nonlinear mathematical models and their Monte Carlo estimates, Mathematics and Computers in Simulation 55", "https://doi.org/10.1016/S0378-4754(00)00270-6", "the shares used on this page"],
    ["Jansen (1999), Analysis of variance designs for model output, Computer Physics Communications 117", "https://doi.org/10.1016/S0010-4655(98)00154-4", "the redraw-one-input estimator used on this page"],
    ["Borgonovo & Plischke (2016), Sensitivity analysis: a review of recent advances, European Journal of Operational Research 248(3)", "https://doi.org/10.1016/j.ejor.2015.06.032", "a survey of the methods"],
    ["Herman & Usher (2017), SALib: an open-source Python library for sensitivity analysis, JOSS 2(9)", "https://doi.org/10.21105/joss.00097", "Sobol, Morris and more, ready to use"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="10" y="8" width="76" height="9" fill="currentColor" opacity=".75" stroke="none"/><rect x="22" y="21" width="54" height="9" fill="currentColor" opacity=".55" stroke="none"/><rect x="33" y="34" width="31" height="9" fill="currentColor" opacity=".4" stroke="none"/><rect x="42" y="47" width="14" height="9" fill="currentColor" opacity=".3" stroke="none"/><line x1="48" y1="3" x2="48" y2="61"/></svg>`,

  mount(root) {
    const PY = `# pip install SALib
import numpy as np
from SALib.sample import sobol as sobol_sample
from SALib.analyze import sobol

# Same model and ranges as this page
capacity = 10_000
names = ["demand", "price", "unit cost", "freight", "overtime", "fixed"]
low   = [ 8_000, 44, 28, 2,  4, 100_000]
base  = [10_000, 50, 30, 3, 10, 120_000]
high  = [14_000, 53, 33, 6, 30, 130_000]

def profit(x):
    demand, price, cost, freight, overtime, fixed = x.T
    return (demand * (price - cost - freight)
            - overtime * np.maximum(0, demand - capacity) - fixed)

problem = {
    "num_vars": 6,
    "names": names,
    # triangular: low, high, and where the peak sits between them (0 to 1)
    "bounds": [[l, h, (b - l) / (h - l)] for l, b, h in zip(low, base, high)],
    "dists": ["triang"] * 6,
}
X = sobol_sample.sample(problem, 4096, calc_second_order=False)
Y = profit(X)
S = sobol.analyze(problem, Y, calc_second_order=False)

print(f"average profit {Y.mean():,.0f}, chance of a loss {np.mean(Y < 0):.1%}")
for n, s1, st in zip(names, S["S1"], S["ST"]):
    print(f"{n:10s} alone {s1:6.1%}   in total {st:6.1%}")`;
    const { Plot, fmt, css, watch, rng } = Lab;
    const $ = (s) => root.querySelector(s);
    const comma = (v) => Math.round(v).toLocaleString("en-US");
    const dollars = (v) => "$" + v.toFixed(2);
    // key, name, [low, base, high], step, display, colour, dash (spider plot)
    const INPUTS = [
      ["demand", "Demand", [8000, 10000, 14000], 100, comma, "--accent", null],
      ["price", "Selling price", [44, 50, 53], 0.5, dollars, "--good", null],
      ["cost", "Unit cost", [28, 30, 33], 0.5, dollars, "--bad", null],
      ["freight", "Freight per unit", [2, 3, 6], 0.25, dollars, "--warm", [7, 4]],
      ["overtime", "Overtime premium", [4, 10, 30], 1, dollars, "--violet", [2, 3]],
      ["fixed", "Fixed cost", [100000, 120000, 130000], 1000, (v) => "$" + comma(v), "--muted", [7, 4]],
    ].map(([key, name, range, step, show, color, dash]) => ({ key, name, start: range, step, show, color, dash }));
    const K = INPUTS.length;

    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const fig = (id, t, h, al, st = "") => `<figure class="plot" style="margin:0;${st}"><div style="padding:4px 6px 0">${h4(t)}</div><canvas id="${id}" style="height:${h}px" aria-label="${al}"></canvas><figcaption id="${id}Cap"></figcaption></figure>`;
    const num = (i, j, label) => `<input type="number" inputmode="decimal" min="0" step="${INPUTS[i].step}" data-i="${i}" data-j="${j}" aria-label="${INPUTS[i].name}, ${label}" style="width:100%;min-width:0;padding:5px 4px;font:.78rem var(--font-mono);text-align:right;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px">`;
    const select = (id, chosen) => `<select id="${id}" style="width:100%;padding:6px;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px">${INPUTS.map((d) => `<option value="${d.key}"${d.key === chosen ? " selected" : ""}>${d.name}</option>`).join("")}</select>`;

    root.innerHTML = Lab.page(this, {
      figure: `
        ${fig("c1", "Tornado: one input at a time", 300, "Tornado chart of profit as each input moves from its low to its high value", "margin-bottom:14px")}
        <div class="plot wide" style="padding:14px;margin-bottom:14px;overflow-x:auto">${h4("What each input does on its own")}<div id="tbl"></div></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px">
          ${fig("c2", "Spider plot: same % change", 280, "Profit against percentage change in each input")}
          ${fig("c3", "All inputs moving together", 280, "Share of the variation in profit from each input alone and in total")}
        </div>
        <div class="plot wide" style="padding:14px;margin-top:14px;overflow-x:auto">${h4("Two at once")}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:420px;margin-bottom:10px;font-size:.8rem"><label>Down${select("pa", "demand")}</label><label>Across${select("pb", "overtime")}</label></div><div id="two"></div></div>`,
      panel: `
        <p class="hint" style="margin:0">Should you launch this product? Profit = demand × (price − unit cost − freight) − overtime premium × units above normal capacity − fixed cost. Launch if it makes money.</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px 6px;align-items:center;font-size:.8rem">
          <span style="color:var(--muted)">Low</span><span style="color:var(--muted)">Base</span><span style="color:var(--muted)">High</span>
          ${INPUTS.map((d, i) => `<span style="grid-column:1/-1;font-weight:600;margin-top:4px">${d.name}</span>${["low", "base", "high"].map((l, j) => num(i, j, l)).join("")}`).join("")}
        </div>
        <p class="hint" id="msg" role="status" style="margin:0"></p>
        <div class="ctrl"><label for="cap">Normal capacity (overtime above this) <output id="capV"></output></label><input type="range" id="cap" min="7000" max="15000" step="250" value="10000"></div>
        <div class="btns"><button class="btn" id="ten" type="button">±10% on every input</button><button class="btn primary" id="reset" type="button">Realistic ranges (reset)</button></div>
        <div class="readouts" id="ro"></div>`,
      notes: `
        <section>
          <h2>Four questions, four tools</h2>
          <ol>
            <li><b>Which input swings the answer most?</b> The tornado moves one input from its low to its high and holds the rest at base. Sort by swing and the shape explains the name.</li>
            <li><b>How steep is the effect?</b> The spider plot puts every input on the same scale, percent change. A steep line means a small slip hurts. A bend means the effect isn't constant.</li>
            <li><b>When would I change my mind?</b> The break-even value (also called a switching value) is where profit reaches zero. If it falls inside the range you believe in, the decision is not safe yet.</li>
            <li><b>What happens when things move together?</b> The two-way table changes a pair. The Sobol shares change everything at once.</li>
          </ol>
        </section>
        <section>
          <h2>The ranges decide the ranking</h2>
          <p>Press “±10% on every input” and watch the tornado reorder. Unit cost overtakes demand, and freight, which could realistically double, shrinks to almost nothing. ±10% on everything treats a signed contract and a wild guess as equally uncertain. Use ranges you would bet on, such as “9 times out of 10 it lands in here”, taken from past errors, quotes or contracts. Set them all with the same confidence, or the bars are not comparable.</p>
        </section>
        <section>
          <h2>What one-at-a-time misses</h2>
          <p>With the starting numbers the overtime premium has no bar in the tornado. At base demand nobody works overtime, so its price is irrelevant. When demand is high, every extra unit pays it. The effect of one input depends on the value of another: that is an <b>interaction</b>. The worked sum under the two-way table shows its size: what both changes do together, minus what they do separately.</p>
          <p>The more inputs you have, the worse this gets. Moving one at a time only ever visits a thin cross through the middle of all the possible combinations.</p>
        </section>
        <section>
          <h2>Reading the “all together” chart</h2>
          <p>Here all six inputs are drawn at random, ${comma(20000)} times, from a triangle-shaped distribution that peaks at the base value. The spread in profit is then shared out:</p>
          <ul>
            <li><b>Alone</b> (first-order Sobol index): how much of the variance in profit you would remove, on average, by learning this input's true value.</li>
            <li><b>In total</b> (total-order index): how much variance would be left if you knew every input except this one. It includes the interactions.</li>
          </ul>
          <p>A total near zero means the input can safely be fixed at one number. A gap between the two bars means interactions. Totals can add up to more than 100%, since a shared effect is counted for each input involved. The simulation makes each share uncertain by about a percentage point.</p>
        </section>
        <section>
          <h2>From sensitivity to action</h2>
          <ul>
            <li><b>Big swing, crosses break-even:</b> get better information (see <a href="#value-of-information">value of information</a>), or lock it down with a contract or hedge.</li>
            <li><b>Big swing, never crosses:</b> the decision is safe, but budget for the spread.</li>
            <li><b>Small total share:</b> stop refining it. A rough number is fine.</li>
          </ul>
          <p>These inputs are drawn independently. If yours move together, for example price and demand, the shares above no longer split cleanly. Model the link itself, such as demand as a function of price, or simulate correlated draws as in <a href="#monte-carlo-risk">Monte Carlo risk simulation</a>.</p>
        </section>
        <section>
          <h2>Where else it appears</h2>
          <p>In <a href="#linear-programming">linear programming</a>, shadow prices are a sensitivity analysis of the constraints. In <a href="#investment-appraisal">investment appraisal</a>, the tornado tests an NPV. For machine-learning models, <a href="#shap">SHAP</a> shares out a prediction among features in a similar spirit. A <a href="#stress-test">stress test</a> asks about one severe, named scenario instead of a range. Note that <a href="#logistic-regression">sensitivity in classification</a> is something else: another name for recall.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Lower normal capacity to 8,000. Overtime now happens at base demand, so its bar appears in the tornado, and higher demand adds much less profit.</li>
            <li>Raise capacity to 14,000 or more. Overtime never happens and both its shares drop to zero.</li>
            <li>Set freight's low, base and high all to 3, as if you had signed a fixed rate. Its bar vanishes and the chance of a loss falls.</li>
            <li>Choose selling price and unit cost in the two-way table. The interaction is zero: their effects simply add.</li>
          </ul>
        </section>
        <section>
          <h2>In Python</h2>
          <p>The SALib library does the sampling and the shares for any model you can write as a function. This uses the starting numbers on this page.</p>
          ${Lab.code.block({ py: PY })}
        </section>`,
    });

    let ranges, pair = ["demand", "overtime"];
    const keys = INPUTS.map((d) => d.key);
    const cap = () => +$("#cap").value;
    const profit = (d, p, c, f, o, x, C) => d * (p - c - f) - o * Math.max(0, d - C) - x;
    const at = (v) => profit(v[0], v[1], v[2], v[3], v[4], v[5], cap());
    const base = () => ranges.map((r) => r[1]);
    const withInput = (i, x) => { const v = base(); v[i] = x; return at(v); };
    const money = (v) => { const a = Math.abs(v) / 1000, t = a.toFixed(a < 9.95 ? 1 : 0); return +t ? (v < 0 ? "−$" : "$") + t + "k" : "$0"; };
    const signed = (v) => (Math.abs(v) < 50 ? "$0" : (v > 0 ? "+" : "") + money(v));
    const short = (d, v) => d.show(v).replace(/\.00$/, "").replace(/,000$/, "k");
    const pct = (v) => fmt(v * 100, v < 0.1 ? 1 : 0) + "%";

    // The same uniform draws are reused, so bars move because an input changed and not because of new luck.
    const N = 20000, u = rng(7), UA = new Float64Array(N * K), UB = new Float64Array(N * K);
    for (let i = 0; i < N * K; i++) { UA[i] = u(); UB[i] = u(); }
    const tri = (q, a, m, b) => (b <= a ? a : q < (m - a) / (b - a) ? a + Math.sqrt(q * (b - a) * (m - a)) : b - Math.sqrt((1 - q) * (b - a) * (b - m)));

    function sobol() {
      const C = cap(), A = new Float64Array(N * K), B = new Float64Array(N * K), fA = new Float64Array(N), fB = new Float64Array(N), v = new Array(K);
      const run = () => profit(v[0], v[1], v[2], v[3], v[4], v[5], C);
      for (let n = 0; n < N; n++) for (let k = 0; k < K; k++) { const r = ranges[k], j = n * K + k; A[j] = tri(UA[j], r[0], r[1], r[2]); B[j] = tri(UB[j], r[0], r[1], r[2]); }
      let sum = 0, loss = 0;
      for (let n = 0; n < N; n++) {
        for (let k = 0; k < K; k++) v[k] = A[n * K + k];
        fA[n] = run(); sum += fA[n]; if (fA[n] < 0) loss++;
        for (let k = 0; k < K; k++) v[k] = B[n * K + k];
        fB[n] = run();
      }
      const mean = sum / N;
      let ss = 0; for (let n = 0; n < N; n++) ss += (fA[n] - mean) ** 2;
      const V = ss / (N - 1), alone = [], total = [];
      for (let k = 0; k < K; k++) {
        let dA = 0, dB = 0;
        for (let n = 0; n < N; n++) { // run A with only input k taken from B
          for (let j = 0; j < K; j++) v[j] = A[n * K + j];
          v[k] = B[n * K + k];
          const f = run(); dA += (fA[n] - f) ** 2; dB += (fB[n] - f) ** 2;
        }
        const T = V > 1e-6 ? dA / (2 * N) / V : 0, S = V > 1e-6 ? 1 - dB / (2 * N) / V : 0;
        total.push(T); alone.push(Math.max(0, Math.min(S, T))); // sampling noise can push S just past its limits
      }
      return { mean, loss: loss / N, sd: Math.sqrt(V), alone, total };
    }

    // Nearest value of input i at which profit crosses zero, others at base. null if it never does.
    function breakEven(i) {
      const b = ranges[i][1], f0 = withInput(i, b), top = Math.max(3 * b, 1.5 * ranges[i][2], 1), M = 600;
      if (Math.abs(f0) < 1e-9) return b;
      let best = null;
      for (const end of [0, top]) {
        let prev = b;
        for (let s = 1; s <= M; s++) {
          const x = b + ((end - b) * s) / M;
          if (withInput(i, x) * f0 <= 0) {
            let good = prev, bad = x;
            for (let t = 0; t < 50; t++) { const m = (good + bad) / 2; if (withInput(i, m) * f0 > 0) good = m; else bad = m; }
            if (best === null || Math.abs(bad - b) < Math.abs(best - b)) best = bad;
            break;
          }
          prev = x;
        }
      }
      return best;
    }

    function analyse() {
      const mid = at(base());
      const rows = INPUTS.map((d, i) => {
        const [lo, b, hi] = ranges[i], pl = withInput(i, lo), ph = withInput(i, hi), be = breakEven(i);
        return { ...d, i, lo, b, hi, pl, ph, swing: Math.max(pl, ph, mid) - Math.min(pl, ph, mid), one: withInput(i, b * 1.01) - mid, be, inside: be !== null && be >= lo - 1e-9 && be <= hi + 1e-9 };
      });
      return { mid, rows, sorted: [...rows].sort((a, b) => b.swing - a.swing), G: sobol() };
    }

    const C1 = new Plot($("#c1"), { pad: { l: 112, r: 14, t: 10, b: 38 } });
    const C2 = new Plot($("#c2"), { pad: { l: 56, r: 12, b: 38 } });
    const C3 = new Plot($("#c3"), { pad: { l: 112, r: 14, t: 10, b: 38 } });
    const text = (g, t, x, y, align, color, font = `12px ${css("--font-body")}`) => { g.font = font; g.fillStyle = css(color); g.textAlign = align; g.textBaseline = "middle"; g.fillText(t, x, y); };

    function tornado({ mid, sorted }) {
      const ends = sorted.flatMap((r) => [r.pl, r.ph]).concat(mid, 0), lo = Math.min(...ends), hi = Math.max(...ends), pad = (hi - lo || 1) * 0.17;
      C1.resize(); C1.x = [lo - pad, hi + pad]; C1.y = [0, K]; C1.clear();
      C1.axes({ xLabel: "profit with only this input changed", xFormat: money, yTicks: [], xCount: C1.w < 480 ? 3 : 6 });
      const g = C1.ctx, bh = C1.ih / K, small = `11px ${css("--font-mono")}`;
      sorted.forEach((r, k) => {
        const y = C1.pad.t + k * bh, x0 = C1.sx(mid);
        text(g, r.name, C1.pad.l - 8, y + bh / 2, "right", "--ink");
        [[r.pl, r.lo], [r.ph, r.hi]].forEach(([p]) => { const x = C1.sx(p); g.globalAlpha = 0.7; g.fillStyle = css(p < mid ? "--bad" : "--good"); g.fillRect(Math.min(x, x0), y + bh * 0.2, Math.abs(x - x0), bh * 0.6); g.globalAlpha = 1; });
        if (r.swing < 1) { text(g, C1.w < 480 ? "no effect" : "no effect at base", x0 + 8, y + bh / 2, "left", "--muted", small); return; }
        if ((r.pl - mid) * (r.ph - mid) > 0) return; // both ends on one side: labels would collide, the table has the numbers
        [[r.pl, r.lo, r.ph], [r.ph, r.hi, r.pl]].forEach(([p, v, other]) => { if (p === mid) return; const left = p < other; text(g, short(r, v), C1.sx(p) + (left ? -5 : 5), y + bh / 2, left ? "right" : "left", "--ink", small); });
      });
      C1.path([mid, mid], [0, K], css("--ink"), 1.5);
      C1.path([0, 0], [0, K], css("--bad"), 1.5, [4, 4]);
      const t = sorted[0];
      $("#c1Cap").innerHTML = t.swing < 1 ? "No input has a range, so nothing moves." : `Solid line: base profit, <b>${money(mid)}</b>. Dashed: break-even. Labels show the input's value at each end. <b>${t.name}</b> swings profit most, by ${money(t.swing)}.`;
    }

    function table({ rows, mid }) {
      const pill = (r) => (r.be === null ? `<span class="pill idle">never</span>` : `${r.show(r.be)} <span class="pill ${r.inside ? "bad" : "ok"}">${r.inside ? "in range" : "outside"}</span>`);
      $("#tbl").innerHTML = `<table class="ia-table"><thead><tr><th>Input</th><th>Swing</th><th>Break-even value</th><th>Profit at low</th><th>Profit at high</th><th>+1% changes profit by</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.name}</td><td><b>${money(r.swing)}</b></td><td>${pill(r)}</td><td>${money(r.pl)}</td><td>${money(r.ph)}</td><td>${signedFine(r.one)}</td></tr>`).join("")}</tbody></table>
        <p class="hint" style="margin:10px 0 0">Worked example, selling price at its low: ${comma(rows[0].b)} × (${rows[1].show(rows[1].lo)} − ${rows[2].show(rows[2].b)} − ${rows[3].show(rows[3].b)}) − ${rows[4].show(rows[4].b)} × ${comma(Math.max(0, rows[0].b - cap()))} − ${rows[5].show(rows[5].b)} = <b>${money(rows[1].pl)}</b>, against ${money(mid)} at base.</p>`;
    }
    const signedFine = (v) => (Math.abs(v) < 0.5 ? "$0" : (v > 0 ? "+$" : "−$") + comma(Math.abs(v)));

    function spider({ mid, rows }) {
      const live = rows.filter((r) => r.b > 0), rel = live.map((r) => [r.lo / r.b - 1, r.hi / r.b - 1]);
      const X = Math.min(0.6, Math.max(0.05, ...rel.flat().map(Math.abs)));
      const lines = live.map((r, k) => { const a = Math.max(-X, rel[k][0]), b = Math.min(X, rel[k][1]), xs = Array.from({ length: 41 }, (_, j) => a + ((b - a) * j) / 40); return { r, xs, ys: xs.map((x) => withInput(r.i, r.b * (1 + x))) }; });
      const all = lines.flatMap((l) => l.ys).concat(mid, 0), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo || 1) * 0.08;
      C2.resize(); C2.x = [-X * 1.04, X * 1.04]; C2.y = [lo - pad, hi + pad]; C2.clear();
      C2.axes({ xLabel: "change in the input", yLabel: "profit", xFormat: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v) * 100, 0) + "%", yFormat: money, xCount: 5 });
      C2.path(C2.x, [0, 0], css("--bad"), 1.5, [4, 4]);
      lines.forEach(({ r, xs, ys }) => C2.path(xs, ys, css(r.color), 2.4, r.dash));
      C2.dot(0, mid, 4, css("--ink"));
      const key = INPUTS.map((d) => `<span style="white-space:nowrap;margin-right:10px"><svg width="22" height="8" aria-hidden="true"><line x1="0" y1="4" x2="22" y2="4" stroke="var(${d.color})" stroke-width="2.6"${d.dash ? ` stroke-dasharray="${d.dash.join(" ")}"` : ""}/></svg> ${d.name}</span>`).join(" ");
      $("#c2Cap").innerHTML = `${key}<br>Each line covers that input's own range${rel.flat().some((v) => Math.abs(v) > X + 1e-9) ? `, cut off at ±${fmt(X * 100, 0)}%` : ""}. Where a line meets the dashed red line, profit is zero.`;
    }

    function shares({ G }) {
      const order = INPUTS.map((d, i) => i).sort((a, b) => G.total[b] - G.total[a]), top = Math.max(0.1, ...G.total);
      C3.resize(); C3.x = [0, top * 1.22]; C3.y = [0, K]; C3.clear();
      C3.axes({ xLabel: "share of the variance in profit", xFormat: (v) => fmt(v * 100, 0) + "%", yTicks: [], xCount: 4 });
      const g = C3.ctx, bh = C3.ih / K, x0 = C3.sx(0);
      order.forEach((i, k) => {
        const y = C3.pad.t + k * bh, w = (v) => C3.sx(v) - x0;
        text(g, INPUTS[i].name, C3.pad.l - 8, y + bh / 2, "right", "--ink");
        g.fillStyle = css("--accent"); g.fillRect(x0, y + bh * 0.16, w(G.alone[i]), bh * 0.3);
        g.fillStyle = css("--warm"); g.fillRect(x0, y + bh * 0.52, w(G.total[i]), bh * 0.3);
        text(g, pct(G.total[i]), C3.sx(G.total[i]) + 5, y + bh * 0.67, "left", "--ink", `11px ${css("--font-mono")}`);
      });
      const gap = INPUTS.map((d, i) => [d.name, G.alone[i], G.total[i]]).sort((a, b) => b[2] - b[1] - (a[2] - a[1]))[0], sq = (c) => `<span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(${c})"></span>`;
      $("#c3Cap").innerHTML = `${sq("--accent")} alone &nbsp; ${sq("--warm")} in total, with interactions. ${G.sd < 1 ? "No input has a range, so nothing varies." : gap[2] - gap[1] > 0.01 ? `Largest gap: <b>${gap[0]}</b>, ${pct(gap[1])} alone but ${pct(gap[2])} in total.` : "The two bars nearly match, so the inputs hardly interact."}`;
    }

    function twoWay({ mid }) {
      const [a, b] = pair.map((k) => keys.indexOf(k)), A = INPUTS[a], B = INPUTS[b];
      const steps = ([l, m, h]) => [l, (l + m) / 2, m, (m + h) / 2, h];
      const f = (x, y) => { const v = base(); v[a] = x; v[b] = y; return at(v); };
      const xs = steps(ranges[a]), ys = steps(ranges[b]), grid = xs.map((x) => ys.map((y) => f(x, y))), big = Math.max(1, ...grid.flat().map(Math.abs));
      const cell = (v, i, j) => `<td${i === 2 && j === 2 ? ` class="cur"` : ""} style="background:color-mix(in srgb, var(${v < 0 ? "--bad" : "--good"}) ${Math.round(8 + (42 * Math.abs(v)) / big)}%, transparent)">${money(v)}</td>`;
      const hiA = ranges[a][2], hiB = ranges[b][2], dA = f(hiA, ranges[b][1]) - mid, dB = f(ranges[a][1], hiB) - mid, both = f(hiA, hiB) - mid, extra = both - dA - dB;
      $("#two").innerHTML = `<p class="hint" style="margin:0 0 8px">The outlined cell is the base case, green makes money, red loses it.</p>
        <table class="fw-table" style="min-width:300px"><thead><tr><th></th>${ys.map((y) => `<th>${short(B, y)}</th>`).join("")}</tr></thead><tbody>${xs.map((x, i) => `<tr><td>${short(A, x)}</td>${grid[i].map((v, j) => cell(v, i, j)).join("")}</tr>`).join("")}</tbody></table>
        <p style="margin:12px 0 0;font-size:.9rem">Both at their high values: ${A.name.toLowerCase()} alone changes profit by <b>${signed(dA)}</b>, ${B.name.toLowerCase()} alone by <b>${signed(dB)}</b>. Added up, that is ${signed(dA + dB)}. Together they really change it by <b>${signed(both)}</b>. The interaction is <b>${signed(extra)}</b>${Math.abs(extra) < 50 ? ": the two effects simply add." : "."}</p>`;
    }

    function readouts({ mid, rows, sorted, G }) {
      const flips = rows.filter((r) => r.inside).map((r) => r.name.toLowerCase()), p = G.loss;
      $("#ro").innerHTML = [
        ["Base profit", `<span class="num">${money(mid)}</span>`],
        ["Biggest swing", `<span class="num">${sorted[0].swing < 1 ? "none" : `${sorted[0].name}, ${money(sorted[0].swing)}`}</span>`],
        ["Can flip the decision alone", `<span class="num">${flips.length ? flips.join(", ") : "none"}</span>`],
        ["Average profit, all varying", `<span class="num">${money(G.mean)}</span>`],
        ["Chance of a loss, all varying", `<span class="pill ${p > 0.2 ? "bad" : p > 0.05 ? "warn" : "ok"}">${fmt(p * 100, 1)}%</span>`],
      ].map(([n, v]) => `<div class="ro"><b>${n}</b>${v}</div>`).join("");
    }

    let last;
    function draw() { tornado(last); table(last); spider(last); shares(last); twoWay(last); readouts(last); }
    function update() { $("#capV").textContent = comma(cap()) + " units"; last = analyse(); draw(); }
    const boxes = [...root.querySelectorAll("input[type=number]")];
    const fill = () => { boxes.forEach((e) => { e.value = +ranges[+e.dataset.i][+e.dataset.j].toFixed(4); }); $("#msg").textContent = ""; };
    function reset() {
      ranges = INPUTS.map((d) => [...d.start]); $("#cap").value = $("#cap").defaultValue;
      pair = ["demand", "overtime"]; $("#pa").value = pair[0]; $("#pb").value = pair[1];
      fill(); update();
    }
    // Only use a row once its three numbers make sense, so half-typed values don't break the charts.
    function readBoxes() {
      const bad = [];
      INPUTS.forEach((d, i) => {
        const v = boxes.filter((e) => +e.dataset.i === i).map((e) => (e.value.trim() === "" ? NaN : +e.value));
        if (v.every((x) => isFinite(x) && x >= 0) && v[0] <= v[1] && v[1] <= v[2]) ranges[i] = v; else bad.push(d.name.toLowerCase());
      });
      $("#msg").textContent = bad.length ? `Check ${bad.join(", ")}: low ≤ base ≤ high, none below 0. Until then the charts use the last valid numbers.` : "";
      update();
    }
    boxes.forEach((e) => e.addEventListener("input", readBoxes));
    $("#cap").addEventListener("input", update);
    $("#ten").addEventListener("click", () => { ranges = ranges.map(([, b]) => [b * 0.9, b, b * 1.1]); fill(); update(); });
    $("#reset").addEventListener("click", reset);
    [["#pa", 0], ["#pb", 1]].forEach(([s, k]) => $(s).addEventListener("change", (e) => {
      if (e.target.value === pair[1 - k]) { pair[1 - k] = pair[k]; $(k ? "#pa" : "#pb").value = pair[1 - k]; } // same input twice: swap them
      pair[k] = e.target.value; twoWay(last);
    }));
    reset();
    return watch([$("#c1"), $("#c2"), $("#c3")], draw);
  },
});
