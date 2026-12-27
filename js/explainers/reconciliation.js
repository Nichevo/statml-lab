Lab.register({
  id: "reconciliation",
  group: "Forecasting",
  title: "Hierarchical forecast reconciliation",
  blurb: "Forecast stores, regions and the total separately and they won't add up. Compare bottom-up, top-down and optimal reconciliation, level by level.",
  lede: "Businesses need forecasts at several levels: each store, each region, the national total. Forecast each level on its own and the numbers won't add up, so plans at different levels disagree. Reconciliation adjusts them so they're coherent: the stores sum to their region, and the regions to the total. Done well, it also makes them more accurate.",
  quiz: [
    ["Stores forecast 40 and 70, their region forecasts 120. Bottom-up gives what for the region? What does top-down with a 40/60 split give the stores?", "Bottom-up: region = 40 + 70 = 110. Top-down: stores get 0.4 × 120 = 48 and 0.6 × 120 = 72."],
    ["Why is bottom-up often poor for the total?", "Store-level series are noisy, and their forecasts carry that noise. The total is smoother and easier to forecast directly, so adding up noisy store forecasts can be worse than forecasting the total itself."],
    ["Why is top-down often poor for the stores?", "It splits the total by fixed historical shares, so it can't see a store that's growing or shrinking relative to the others."],
    ["What is a temporal hierarchy, and why can it beat forecasting monthly data alone?", "Forecast the same series at several time buckets (months, quarters, year) and reconcile them so they add up. Yearly totals show the trend clearly, monthly data shows the seasonal shape; reconciliation gives months that carry both (Athanasopoulos et al. 2017)."],
    ["What does OLS reconciliation actually do?", "It finds the coherent set of forecasts closest (in least squares) to all the base forecasts at once. Every level gets a vote, so information from the smooth total and from the detailed stores is combined."],
  ],
  diy: {
    intro: "Base forecasts for Total (B1), North (B2), South (B3) and stores A–D (B4:B7). Summing matrix S (7 × 4) in D1:G7.",
    steps: [
      ["Bottom-up: forecast the stores and add up.", "Total: =SUM(B4:B7)\nNorth: =B4+B5"],
      ["Top-down: split the total by historical store shares in H4:H7.", "=$B$1*H4"],
      ["OLS reconciliation: ỹ = S (SᵀS)⁻¹ Sᵀ ŷ.", "=MMULT(MMULT(MMULT(D1:G7,MINVERSE(MMULT(TRANSPOSE(D1:G7),D1:G7))),TRANSPOSE(D1:G7)),B1:B7)"],
      ["Weighted (WLS) version: W is a diagonal matrix of 1 ÷ error variance per series.", "=MMULT(MMULT(MMULT(S,MINVERSE(MMULT(MMULT(TRANSPOSE(S),W),S))),MMULT(TRANSPOSE(S),W)),yhat)"],
      ["Temporal hierarchy: base forecasts for the year (1), quarters (4) and months (12) stacked in B1:B17; summing matrix S (17 × 12) in D1:O17; weights W = diag(1 ÷ past error variance of each level) in a 17 × 17 range.", "months: =MMULT(MINVERSE(MMULT(MMULT(TRANSPOSE(S),W),S)),MMULT(MMULT(TRANSPOSE(S),W),B1:B17))"],
      ["Check the result adds up.", "=reconciled_total-SUM(reconciled_stores)"],
    ],
  },
  deeper: [
    ["FPP3 chapter 11: Forecasting hierarchical and grouped time series", "https://otexts.com/fpp3/hierarchical.html", "bottom-up, top-down, middle-out and MinT, with R code"],
    ["Wickramasuriya, Athanasopoulos & Hyndman (2019), MinT", "https://doi.org/10.1080/01621459.2018.1448825", "the paper behind optimal reconciliation"],
    ["Hyndman, Ahmed, Athanasopoulos & Shang (2011), Optimal combination forecasts for hierarchical time series, CSDA 55(9)", "https://doi.org/10.1016/j.csda.2011.03.006", "the paper that started regression-based reconciliation"],
    ["Athanasopoulos, Hyndman, Kourentzes & Petropoulos (2017), Forecasting with temporal hierarchies, EJOR 262(1)", "https://doi.org/10.1016/j.ejor.2017.02.046", "reconciling months, quarters and years"],
    ["Kourentzes, Petropoulos & Trapero (2014), Improving forecasting by estimating time series structural components across multiple frequencies, IJF 30(2)", "https://doi.org/10.1016/j.ijforecast.2013.09.006", "MAPA: smoothing at several aggregation levels"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="38" y="4" width="20" height="12" rx="2"/><rect x="14" y="26" width="20" height="12" rx="2"/><rect x="62" y="26" width="20" height="12" rx="2"/><g fill="currentColor"><rect x="4" y="48" width="14" height="10" rx="2"/><rect x="28" y="48" width="14" height="10" rx="2"/><rect x="54" y="48" width="14" height="10" rx="2"/><rect x="78" y="48" width="14" height="10" rx="2"/></g><path d="M48 16 L24 26 M48 16 L72 26 M24 38 L11 48 M24 38 L35 48 M72 38 L61 48 M72 38 L85 48"/></svg>`,

  mount(root) {
    const { watch, rng, fmt, css, Plot } = Lab;
    const T = 160, TR = 60;
    const NODES = ["Total", "North", "South", "Store A", "Store B", "Store C", "Store D"];
    // summing matrix S: rows = all nodes, columns = bottom series
    const S = [[1, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 1], [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
    const METHODS = [
      { id: "base", name: "Base (not reconciled)" },
      { id: "bu", name: "Bottom-up" },
      { id: "td", name: "Top-down" },
      { id: "ols", name: "OLS reconciliation" },
      { id: "wls", name: "WLS (structural)" },
    ];
    const LEVELS = [["Total", [0]], ["Regions", [1, 2]], ["Stores", [3, 4, 5, 6]]];

    root.innerHTML = Lab.page(this, {
      figure: `
        <div class="plot" style="padding:14px">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
            <h4 style="margin:0;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Next period's forecasts</h4>
            <select id="show" aria-label="Method shown in the tree">${METHODS.map((m, i) => `<option value="${m.id}" ${i === 3 ? "selected" : ""}>${m.name}</option>`).join("")}</select>
          </div>
          <div style="overflow-x:auto"><svg id="tree" viewBox="0 0 720 300" style="width:100%;min-width:560px;display:block"></svg></div>
          <p class="hint" id="tcap"></p>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Accuracy by level (MAPE, ${T - TR} one-step forecasts)</h4>
          <div style="overflow-x:auto"><table id="acc" style="width:100%;border-collapse:collapse;font-size:.85rem;font-variant-numeric:tabular-nums"></table></div>
          <p class="hint" style="margin-top:8px">Green is the best method for each level. "Adds up?" checks whether stores sum to regions and regions to the total.</p>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Temporal hierarchies: months, quarters and the year help each other</h4>
          <p class="hint" style="margin:0 0 8px">The same reconciliation works across <i>time</i> buckets (Athanasopoulos, Hyndman, Kourentzes and Petropoulos 2017). Here one product has 10 years of monthly sales. Three simple base forecasts are made for the next year: <b>monthly</b> = same month last year (good at seasonality, blind to growth), <b>quarterly</b> = average of the same quarter in the last two years, <b>yearly</b> = the growth rate of the last four yearly totals, carried forward (good at growth, no seasonality). Reconciliation combines all 17 numbers into 12 months that add up to the quarters and the year. Scores are averaged over 5 rolling test years.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:4px 18px">
            <div class="ctrl"><label for="tg">Growth per year <output id="tgV"></output></label><input type="range" id="tg" min="0" max="20" step="1" value="8"></div>
            <div class="ctrl"><label for="ts">Seasonal swing <output id="tsV"></output></label><input type="range" id="ts" min="0" max="50" step="5" value="30"></div>
            <div class="ctrl"><label for="tn">Monthly noise <output id="tnV"></output></label><input type="range" id="tn" min="0" max="25" step="1" value="10"></div>
          </div>
          <canvas id="thc" aria-label="Last test year: actual and forecasts by month" style="width:100%;height:240px"></canvas>
          <div class="legend">
            <span><i style="background:var(--ink)"></i>Actual (last test year)</span>
            <span><i style="background:var(--warm)"></i>Monthly base: same month last year</span>
            <span><i style="background:var(--accent)"></i>Reconciled across months, quarters and year</span>
          </div>
          <div class="readouts" id="thro" style="margin-top:8px"></div>
          <div id="thwork" style="font-family:var(--font-mono);font-size:.84rem;line-height:1.9;overflow-x:auto;margin-top:6px"></div>
        </div>`,
      panel: `
        <div class="ctrl"><label for="nz">Store-level noise <output id="nzV"></output></label><input type="range" id="nz" min="0.02" max="0.25" step="0.01" value="0.15"></div>
        <div class="ctrl"><label for="dr">Stores drift apart <output id="drV"></output></label><input type="range" id="dr" min="0" max="1" step="0.05" value="0.5"></div>
        <div class="ctrl"><label for="cm">Shared ups and downs <output id="cmV"></output></label><input type="range" id="cm" min="0" max="1" step="0.05" value="0.4"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="newd" type="button">New random history</button></div>`,
      notes: `
        <section>
          <h2>The methods</h2>
          <ul>
            <li><b>Base:</b> forecast every node independently (here with <a href="#exponential-smoothing">exponential smoothing</a>, each node tuning its own α). Usually doesn't add up.</li>
            <li><b>Bottom-up:</b> forecast the stores, add them up. Coherent; keeps store detail; inherits store noise.</li>
            <li><b>Top-down:</b> forecast the total, split it by each store's historical share. Coherent; smooth; blind to shifting shares.</li>
            <li><b>OLS / WLS reconciliation:</b> take all base forecasts and find the closest set that adds up.</li>
          </ul>
          <div class="eq">ỹ = S (SᵀWS)⁻¹ SᵀW ŷ</div>
          <p>ŷ is the stack of all 7 base forecasts, S the summing matrix (which stores make up each node) and W a weighting. W = identity gives OLS. WLS (structural) weights each node by 1 / (number of stores under it), trusting the detailed nodes more. MinT, the state of the art, estimates W from the base forecasts' error covariance.</p>
        </section>
        <section>
          <h2>The summing matrix</h2>
          <div class="eq">Total &nbsp;&nbsp;[1 1 1 1]<br>North &nbsp;&nbsp;[1 1 0 0]<br>South &nbsp;&nbsp;[0 0 1 1]<br>Store A [1 0 0 0] … Store D [0 0 0 1]</div>
          <p>Every coherent forecast is S times some store-level vector. Reconciliation picks the store vector whose implied full set is nearest to the base forecasts, then multiplies by S, so everything adds up by construction.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Set "stores drift apart" to 1 and store noise to 5%. Store shares now change over time, and top-down's store forecasts fall far behind: fixed shares can't see a store growing or shrinking.</li>
            <li>Set drift to 0 and noise to 25%. Shares are stable and stores are noisy, so top-down's smooth split now wins at store level. Which method is best depends on the data.</li>
            <li>Look at the tree with "Base" selected: the red notes show by how much the numbers fail to add up.</li>
            <li>OLS is rarely the very best at any single level, but it is rarely bad at any level. That robustness is why it's popular.</li>
          </ol>
          <p>The same idea works for time levels, such as weeks adding up to months: see <a href="#monthly-to-weekly">splitting monthly forecasts</a>. For ranges instead of single numbers, see <a href="#joint-futures">futures that add up</a>.</p>
        </section>
        <section>
          <h2>Temporal hierarchies</h2>
          <p>Any series can be viewed at several time buckets: 12 months add up to 4 quarters, which add up to 1 year. Each view is good at something different. Yearly totals are smooth, so a trend is easy to see; monthly data shows the seasonal pattern but buries the trend in noise. Athanasopoulos, Hyndman, Kourentzes and Petropoulos (2017) proposed forecasting every bucket separately and reconciling them with the same summing-matrix method used above:</p>
          <div class="eq">Year [1 1 1 1 1 1 1 1 1 1 1 1]<br>Q1 [1 1 1 0 0 0 0 0 0 0 0 0] … Q4 [0 0 0 0 0 0 0 0 0 1 1 1]<br>Jan [1 0 0 0 0 0 0 0 0 0 0 0] … Dec [0 0 0 0 0 0 0 0 0 0 0 1]</div>
          <p>Here each level is weighted by 1 ÷ its own past error variance, measured on earlier years (the paper's "variance scaling"; a simpler "structural" option assumes a bucket of k months has k times a month's variance). The reconciled months inherit the trend from the yearly forecast and the shape from the monthly one. In the authors' tests across many datasets this was more accurate than forecasting at any single level, especially further ahead. Kourentzes, Petropoulos and Trapero (2014) reached a similar result by fitting exponential smoothing at several aggregation levels and combining the parts (MAPA).</p>
          <p>In the block above, set growth to 0: the monthly base is already right on trend and reconciliation adds little. Raise growth to 15%: same-month-last-year now lags badly, and the reconciled forecast fixes most of it.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    let seed = 9, R = null;

    // P = (S'WS)^-1 S'W  (4 x 7), for W diagonal
    function projector(w) {
      const A = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => S.reduce((s, r, k) => s + r[i] * w[k] * r[j], 0)));
      const inv = Array.from({ length: 4 }, (_, j) => { const e = [0, 0, 0, 0]; e[j] = 1; return Lab.solve(A.map((r) => r.slice()), e); }); // columns of inverse
      const Ainv = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => inv[j][i]));
      return Array.from({ length: 4 }, (_, i) => Array.from({ length: 7 }, (_, k) => Ainv[i].reduce((s, v, j) => s + v * S[k][j] * w[k], 0)));
    }
    const P_OLS = projector([1, 1, 1, 1, 1, 1, 1]), P_WLS = projector([1 / 4, 1 / 2, 1 / 2, 1, 1, 1, 1]);
    const up = (b) => S.map((r) => r.reduce((s, v, j) => s + v * b[j], 0));

    function compute() {
      const r = rng(seed), nz = +$("#nz").value, dr = +$("#dr").value, cm = +$("#cm").value;
      const base = [60, 90, 120, 50];
      const bot = base.map(() => []);
      const slope = base.map(() => dr * 0.5 * r.normal());
      let shared = 0;
      for (let t = 0; t < T; t++) {
        shared = 0.7 * shared + 0.08 * r.normal();
        base.forEach((b, i) => {
          const lvl = b * (1 + 0.15 * Math.sin((2 * Math.PI * t) / 52)) + slope[i] * t * 0.6;
          bot[i].push(Math.max(1, lvl * (1 + cm * shared) * (1 + nz * (Math.sqrt(1 - cm * 0.5) * r.normal()))));
        });
      }
      const all = Array.from({ length: T }, (_, t) => up(bot.map((b) => b[t])));
      // base forecasts: SES at every node, each with its own α tuned on the first TR periods
      // (with one shared α, SES forecasts would add up by themselves, since smoothing is linear)
      const GRID = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8];
      const alpha = NODES.map((_, k) => {
        let best = GRID[0], bs = Infinity;
        GRID.forEach((a) => { let s = all[0][k], e = 0; for (let t = 1; t < TR; t++) { e += (all[t][k] - s) ** 2; s = a * all[t][k] + (1 - a) * s; } if (e < bs) { bs = e; best = a; } });
        return best;
      });
      const sm = NODES.map((_, k) => all[0][k]), fc = {};
      METHODS.forEach((m) => (fc[m.id] = []));
      const shareHist = [0, 0, 0, 0];
      for (let t = 1; t < T; t++) {
        for (let k = 0; k < 7; k++) sm[k] = alpha[k] * all[t - 1][k] + (1 - alpha[k]) * sm[k];
        bot.forEach((b, i) => (shareHist[i] += b[t - 1] / all[t - 1][0]));
        const yhat = sm.slice();
        fc.base.push(yhat);
        fc.bu.push(up(yhat.slice(3)));
        fc.td.push(up(shareHist.map((s) => (s / t) * yhat[0])));
        fc.ols.push(up(P_OLS.map((row) => row.reduce((s, v, k) => s + v * yhat[k], 0))));
        fc.wls.push(up(P_WLS.map((row) => row.reduce((s, v, k) => s + v * yhat[k], 0))));
      }
      const score = {};
      METHODS.forEach((m) => {
        score[m.id] = LEVELS.map(([, idx]) => { let e = 0, c = 0; for (let t = TR; t < T; t++) idx.forEach((k) => { e += Math.abs(all[t][k] - fc[m.id][t - 1][k]) / all[t][k]; c++; }); return (e / c) * 100; });
      });
      R = { all, fc, score, alpha };
    }

    function draw() {
      $("#nzV").textContent = "±" + Math.round(+$("#nz").value * 100) + "%"; $("#drV").textContent = (+$("#dr").value).toFixed(2);
      $("#cmV").textContent = (+$("#cm").value).toFixed(2);
      const { all, fc, score } = R, id = $("#show").value, f = fc[id][T - 2], a = all[T - 1], b = fc.base[T - 2];
      const pos = [[360, 40], [180, 140], [540, 140], [90, 245], [270, 245], [450, 245], [630, 245]];
      const kids = [[1, 2], [3, 4], [5, 6]];
      const ink = css("--ink"), mut = css("--muted"), line = css("--line"), acc = css("--accent"), bad = css("--bad"), surf = css("--surface");
      let svg = "";
      kids.forEach((ks, p) => ks.forEach((k) => (svg += `<line x1="${pos[p][0]}" y1="${pos[p][1] + 30}" x2="${pos[k][0]}" y2="${pos[k][1] - 30}" stroke="${line}" stroke-width="1.5"/>`)));
      NODES.forEach((n, k) => {
        const [x, y] = pos[k], sumKids = k < 3 ? kids[k].reduce((s, c) => s + f[c], 0) : null, gap = sumKids !== null ? f[k] - sumKids : 0;
        svg += `<g><rect x="${x - 72}" y="${y - 30}" width="144" height="60" rx="8" fill="${surf}" stroke="${Math.abs(gap) > 0.5 ? bad : line}" stroke-width="${Math.abs(gap) > 0.5 ? 2 : 1}"/>
          <text x="${x}" y="${y - 12}" text-anchor="middle" font-family="${css("--font-body")}" font-size="12" font-weight="600" fill="${ink}">${n}</text>
          <text x="${x}" y="${y + 6}" text-anchor="middle" font-family="${css("--font-mono")}" font-size="13" font-weight="700" fill="${acc}">${fmt(f[k], 1)}</text>
          <text x="${x}" y="${y + 22}" text-anchor="middle" font-family="${css("--font-mono")}" font-size="10" fill="${mut}">base ${fmt(b[k], 1)} · actual ${fmt(a[k], 0)}</text>`;
        if (Math.abs(gap) > 0.5) svg += `<text x="${x + 78}" y="${y + 4}" font-family="${css("--font-mono")}" font-size="10.5" fill="${bad}">${gap > 0 ? "+" : ""}${fmt(gap, 1)} vs parts</text>`;
        svg += `</g>`;
      });
      $("#tree").innerHTML = svg;
      $("#tcap").innerHTML = `Big blue number: the ${METHODS.find((m) => m.id === id).name.toLowerCase()} forecast for next period. Below it: the independent base forecast and what actually happened. A red border means the node doesn't equal the sum of its children.`;

      const best = LEVELS.map((_, l) => Math.min(...METHODS.map((m) => score[m.id][l])));
      const coherent = (m) => fc[m][T - 2].every((v, k) => k > 2 || Math.abs(v - kids[k].reduce((s, c) => s + fc[m][T - 2][c], 0)) < 0.5);
      const th = (t, l) => `<th style="text-align:${l ? "left" : "right"};padding:6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`;
      $("#acc").innerHTML = `<tr>${th("Method", 1)}${LEVELS.map(([n]) => th(n)).join("")}${th("Adds up?")}</tr>` + METHODS.map((m) => `<tr${m.id === id ? ' style="background:var(--accent-soft)"' : ""}><td style="padding:6px;border-bottom:1px solid var(--grid)">${m.name}</td>${score[m.id].map((v, l) => `<td style="text-align:right;padding:6px;border-bottom:1px solid var(--grid);font-family:var(--font-mono);${v === best[l] ? "color:var(--good);font-weight:700" : ""}">${v.toFixed(2)}%</td>`).join("")}<td style="text-align:right;padding:6px;border-bottom:1px solid var(--grid)">${coherent(m.id) ? '<span class="pill ok">yes</span>' : '<span class="pill bad">no</span>'}</td></tr>`).join("");
      const gapTot = b[0] - (b[3] + b[4] + b[5] + b[6]);
      $("#ro").innerHTML = `<div class="ro"><b>Base: total − sum of stores</b><span class="num">${gapTot > 0 ? "+" : ""}${fmt(gapTot, 1)}</span></div>
        <div class="ro" style="display:block;font-size:.8rem;color:var(--muted)">Each node's base forecast tunes its own smoothing α: ${NODES.map((n, k) => `${n} ${R.alpha[k]}`).join(", ")}. Different α's are why the base forecasts don't add up.</div>`;
    }

    const rerun = () => { compute(); draw(); };
    ["#nz", "#dr", "#cm"].forEach((s) => $(s).addEventListener("input", rerun));
    $("#show").addEventListener("change", draw);
    $("#newd").addEventListener("click", () => { seed++; rerun(); });
    rerun();

    // ----- Temporal hierarchy (THieF-style, variance-scaled weights)
    const pT = new Plot($("#thc"), { x: [0.5, 12.5], pad: { l: 46 } });
    const MON = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
    // S: 17 × 12 (year, Q1–Q4, 12 months)
    const SM = [Array(12).fill(1), ...[0, 1, 2, 3].map((q) => Array.from({ length: 12 }, (_, m) => (Math.floor(m / 3) === q ? 1 : 0))), ...Array.from({ length: 12 }, (_, i) => Array.from({ length: 12 }, (_, m) => (m === i ? 1 : 0)))];
    function reconcile(yh, Wt) {
      const A = Array.from({ length: 12 }, () => Array(12).fill(0)), bv = Array(12).fill(0);
      for (let r = 0; r < 17; r++) for (let i = 0; i < 12; i++) { if (!SM[r][i]) continue; bv[i] += Wt[r] * yh[r]; for (let j = 0; j < 12; j++) if (SM[r][j]) A[i][j] += Wt[r]; }
      return Lab.solve(A, bv);
    }
    function thDraw() {
      const g = +$("#tg").value / 100, amp = +$("#ts").value / 100, nz = +$("#tn").value / 100;
      $("#tgV").textContent = Math.round(g * 100) + "%"; $("#tsV").textContent = "±" + Math.round(amp * 100) + "%"; $("#tnV").textContent = Math.round(nz * 100) + "%";
      const r = rng(31 + seed), Y = 10, y = [];
      for (let t = 0; t < Y * 12; t++) y.push(Math.max(0, 100 * Math.pow(1 + g, t / 12) * (1 + amp * Math.sin((2 * Math.PI * (t % 12)) / 12 - 1)) * (1 + nz * r.normal())));
      let eB = 0, eR = 0, eYB = 0, eYR = 0, last = null;
      // base forecasts for year `yr` from data before it: [year, Q1–Q4, Jan–Dec]
      const bases = (yr) => {
        const h = y.slice(0, yr * 12), tot = Array.from({ length: yr }, (_, k) => h.slice(k * 12, k * 12 + 12).reduce((a, b) => a + b, 0));
        // trend on log yearly totals (steady % growth), fitted to the last 4 years
        const lt = tot.slice(-4).map(Math.log), n4 = lt.length, mx = (n4 - 1) / 2, my = lt.reduce((a, b) => a + b, 0) / n4;
        const sl = lt.reduce((s, v, k) => s + (k - mx) * (v - my), 0) / lt.reduce((s, _, k) => s + (k - mx) ** 2, 0);
        const qs = [0, 1, 2, 3].map((q) => { const a = (k) => h.slice(k * 12 + q * 3, k * 12 + q * 3 + 3).reduce((s, v) => s + v, 0); return (a(yr - 1) + a(yr - 2)) / 2; });
        return [Math.exp(my + sl * (n4 - mx)), ...qs, ...h.slice((yr - 1) * 12, yr * 12)];
      };
      const actuals = (yr) => { const m = y.slice(yr * 12, yr * 12 + 12); return [m.reduce((a, b) => a + b, 0), ...[0, 1, 2, 3].map((q) => m[q * 3] + m[q * 3 + 1] + m[q * 3 + 2]), ...m]; };
      let lastW = null;
      for (let yr = 5; yr < Y; yr++) {
        // weights = 1 ÷ each level's past squared error (from origins 2 … yr−1), pooled within level
        const se = [0, 0, 0], cnt = [0, 0, 0], lvl = (r) => (r === 0 ? 0 : r < 5 ? 1 : 2);
        for (let o = 2; o < yr; o++) { const bo = bases(o), ao = actuals(o); bo.forEach((v, r) => { se[lvl(r)] += (ao[r] - v) ** 2; cnt[lvl(r)]++; }); }
        const varL = se.map((v, i) => Math.max(1e-6, v / cnt[i])), Wt = Array.from({ length: 17 }, (_, r) => 1 / varL[lvl(r)]);
        lastW = varL;
        const bs = bases(yr), fY = bs[0], qs = bs.slice(1, 5), ms = bs.slice(5);
        const rec = reconcile(bs, Wt), act = y.slice(yr * 12, yr * 12 + 12), aY = act.reduce((a, b) => a + b, 0);
        act.forEach((a, m) => { eB += Math.abs(a - ms[m]); eR += Math.abs(a - rec[m]); });
        eYB += Math.abs(aY - ms.reduce((a, b) => a + b, 0)); eYR += Math.abs(aY - rec.reduce((a, b) => a + b, 0));
        last = { act, ms, rec, fY, qs, sumMs: ms.reduce((a, b) => a + b, 0) };
      }
      const nT = (Y - 5) * 12, maeB = eB / nT, maeR = eR / nT;
      const all = [...last.act, ...last.ms, ...last.rec];
      pT.y = [0, Math.max(...all) * 1.12]; pT.clear();
      pT.axes({ xLabel: "month of the last test year", yLabel: "units", yCount: 4, xFormat: (v) => MON[v - 1] || "" });
      const xs = last.act.map((_, i) => i + 1);
      pT.path(xs, last.ms, css("--warm"), 2, [5, 4]);
      pT.path(xs, last.rec, css("--accent"), 2.4);
      pT.path(xs, last.act, css("--ink"), 2);
      last.act.forEach((v, i) => pT.dot(i + 1, v, 3, css("--ink")));
      const imp = 1 - maeR / maeB, tone = imp >= 0 ? "ok" : "bad";
      $("#thro").innerHTML = `
        <div class="ro"><b>Monthly MAE, base (same month last year)</b><span class="num">${fmt(maeB, 1)}</span></div>
        <div class="ro"><b>Monthly MAE, reconciled</b><span class="num">${fmt(maeR, 1)}</span></div>
        <div class="ro"><b>Improvement</b><span class="pill ${tone}">${(imp >= 0 ? "−" : "+") + Math.abs(imp * 100).toFixed(0)}% error</span></div>
        <div class="ro"><b>Yearly total error, base → reconciled</b><span class="num">${fmt(eYB / 5, 0)} → ${fmt(eYR / 5, 0)}</span></div>`;
      const b = (t) => `<b style="color:var(--ink)">${t}</b>`, mu = (t) => `<span style="color:var(--muted)">${t}</span>`;
      $("#thwork").innerHTML = [
        `last test year, base forecasts: year (growth trend) ${b(fmt(last.fY, 0))} · quarters ${last.qs.map((q) => b(fmt(q, 0))).join(", ")} · months add to ${b(fmt(last.sumMs, 0))} ${mu("— they disagree")}`,
        `weights = 1 ÷ past error variance of each level: year ${b(fmt(Math.sqrt(lastW[0]), 0))}, quarter ${b(fmt(Math.sqrt(lastW[1]), 0))}, month ${b(fmt(Math.sqrt(lastW[2]), 0))} ${mu("(typical past error, units)")}`,
        `reconciled months: ${last.rec.map((v) => fmt(v, 0)).join(", ")} → total ${b(fmt(last.rec.reduce((a, c) => a + c, 0), 0))} ${mu("(the levels with smaller past errors pull harder)")}`,
      ].map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
    }
    ["#tg", "#ts", "#tn"].forEach((s) => $(s).addEventListener("input", thDraw));
    $("#newd").addEventListener("click", thDraw);
    thDraw();

    const mo = new MutationObserver(() => { draw(); thDraw(); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const stop = watch([pT.c], (resized) => { if (resized) pT.resize(); draw(); thDraw(); });
    return () => { mo.disconnect(); stop(); };
  },
});
