Lab.register({
  id: "abc-xyz",
  group: "Supply chain",
  title: "ABC/XYZ segmentation",
  blurb: "Sort a range of products by value (ABC) and by how predictable they are (XYZ), then give each of the nine groups the right planning approach.",
  lede: "Most ranges follow the Pareto pattern: a few items make most of the money. ABC sorts items by annual value, so attention goes where the money is. XYZ sorts them by how much demand varies, so you know which ones can be forecast well. Put the two together and you get a nine-box grid that tells you how to plan each item.",
  quiz: [
    ["An item sells $2M a year with a CV of 0.15. Which box, and how would you plan it?", "AX: high value, steady demand. Forecast it statistically, review often, hold lean safety stock and consider automating replenishment."],
    ["An item sells $5k a year with a CV of 1.4. Which box, and what policy fits?", "CZ: low value, erratic. Don't spend planner time on it. Use a simple rule (e.g. a generous reorder point or make-to-order), Croston-type forecasts, or consider delisting."],
    ["Why is CV, not standard deviation, used for XYZ?", "SD scales with volume: a big seller has a big SD even if it's very predictable. CV = SD / mean compares variability on the same relative scale across items of any size."],
    ["What is the difference between a functional and an innovative product, in Fisher's terms?", "Functional products (staples, spare parts, basic clothing) have steady demand, long lives and thin margins: forecast errors of around 10%. Innovative products (fashion, new tech) have short lives, fat margins and forecast errors of 40–100%. Fisher (1997) argued the first need an efficient (low-cost) supply chain and the second a responsive (fast, flexible) one."],
    ["Why can paying more for a responsive supply chain raise profit for an innovative product?", "Its big costs are not production but mismatch: lost sales of high-margin units and markdowns on leftovers. A faster chain that can reorder in-season cuts the forecast error it has to cover, and that saving outweighs a higher unit cost. For a thin-margin, predictable product the same premium just eats the margin."],
    ["Your AZ items are high value but erratic. What do you do with them?", "They need human attention: understand why they're erratic (promotions, a few big customers, projects), collaborate with sales, and consider make-to-order or agreed lead times rather than heavy safety stock."],
  ],
  diy: {
    intro: "One row per SKU: annual value (units × cost) in B2:B501, weekly demand for the last 52 weeks in D2:BC501.",
    steps: [
      ["Rank by annual value and take the running share of the total.", "C2: =SUMIF($B$2:$B$501,\">=\"&B2)/SUM($B$2:$B$501)"],
      ["ABC class: A up to 80% of value, B up to 95%, C the rest.", "BE2: =IF(C2<=0.8,\"A\",IF(C2<=0.95,\"B\",\"C\"))"],
      ["Coefficient of variation of weekly demand.", "BF2: =STDEV.S(D2:BC2)/AVERAGE(D2:BC2)"],
      ["XYZ class: X below 0.5, Y up to 1.0, Z above (pick cut-offs that suit your data).", "BG2: =IF(BF2<0.5,\"X\",IF(BF2<=1,\"Y\",\"Z\"))"],
      ["Combined class and a count for each of the 9 cells.", "BH2: =BE2&BG2\n=COUNTIF(BH2:BH501,\"AX\")"],
      ["Share of value in each cell.", "=SUMIF(BH2:BH501,\"AX\",B2:B501)/SUM(B2:B501)"],
      ["Efficient vs responsive (Fisher): expected profit of one product for a supply chain with unit cost c, salvage s, price p, mean demand μ and forecast SD σ, ordering the newsvendor quantity.", "z: =NORM.S.INV((p-c)/(p-s))\nG(z): =NORM.S.DIST(z,FALSE)-z*(1-NORM.S.DIST(z,TRUE))\nprofit: =(p-s)*(μ-σ*G)-(c-s)*(μ+z*σ)"],
    ],
  },
  deeper: [
    ["ABC analysis — Wikipedia", "https://en.wikipedia.org/wiki/ABC_analysis", "the method and its Pareto roots"],
    ["Pareto principle — Wikipedia", "https://en.wikipedia.org/wiki/Pareto_principle", "the 80/20 pattern"],
    ["Fisher (1997), What is the right supply chain for your product?, Harvard Business Review 75(2)", "https://hbr.org/1997/03/what-is-the-right-supply-chain-for-your-product", "functional vs innovative products, efficient vs responsive chains"],
    ["Coefficient of variation — Wikipedia", "https://en.wikipedia.org/wiki/Coefficient_of_variation", "the measure behind XYZ"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor"><rect x="24" y="4" width="20" height="16" opacity=".9"/><rect x="48" y="4" width="20" height="16" opacity=".6"/><rect x="72" y="4" width="20" height="16" opacity=".3"/><rect x="24" y="24" width="20" height="16" opacity=".6"/><rect x="48" y="24" width="20" height="16" opacity=".4"/><rect x="72" y="24" width="20" height="16" opacity=".2"/><rect x="24" y="44" width="20" height="16" opacity=".3"/><rect x="48" y="44" width="20" height="16" opacity=".2"/><rect x="72" y="44" width="20" height="16" opacity=".1"/></g><path d="M4 56 Q8 10 20 6"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, fmt, css, qnorm, gloss } = Lab;
    const N = 200;
    const POLICY = {
      AX: "Statistical forecast, automate, lean safety stock, review weekly.",
      AY: "Statistical forecast plus planner review; moderate safety stock.",
      AZ: "Planner attention: find the cause (promos, big customers). Collaborate with sales; consider make-to-order.",
      BX: "Automate replenishment with a standard reorder point.",
      BY: "Statistical forecast, periodic review, standard safety stock.",
      BZ: "Higher safety stock or make-to-order; check if demand can be smoothed.",
      CX: "Automate fully; larger, less frequent orders (EOQ).",
      CY: "Simple rules, generous reorder points; review rarely.",
      CZ: "Croston-type forecasts or make-to-order; candidates for delisting.",
    };
    const CLS_COL = { A: "--accent", B: "--violet", C: "--warm" };

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="abp" aria-label="Pareto curve of cumulative value against share of items"></canvas>
          <div class="legend"><span><i style="background:var(--accent)"></i>A items</span><span><i style="background:var(--violet)"></i>B items</span><span><i style="background:var(--warm)"></i>C items</span></div>
          <figcaption>Pareto curve: items sorted from highest to lowest annual value, with the running share of total value.</figcaption>
        </figure>
        <figure class="plot wide">
          <canvas id="abs" aria-label="Each item's annual value against its demand variability"></canvas>
          <figcaption>Each dot is one item: annual value (log scale) against coefficient of variation of weekly demand. Dashed lines are the XYZ cut-offs. Hover a dot to see it.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">The nine-box grid</h4>
          <div style="overflow-x:auto"><table id="grid" style="width:100%;border-collapse:separate;border-spacing:6px;font-size:.84rem"></table></div>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Functional or innovative? Matching the supply chain</h4>
          <p class="hint" style="margin:0 0 8px">One product, price $100, average demand 1,000 units, leftovers sold off at 30% of cost. The <b>efficient</b> chain makes it cheaply but you order once, before the season. The <b>responsive</b> chain costs more per unit but can reorder during the season, which cuts the forecast error it has to cover by 60%. Each orders the best newsvendor quantity.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:4px 18px">
            <div class="ctrl" style="margin:0"><label for="fm">Gross margin <output id="fmV"></output></label><input type="range" id="fm" min="5" max="60" step="1" value="15"></div>
            <div class="ctrl" style="margin:0"><label for="fe">Forecast error (SD ÷ mean) <output id="feV"></output></label><input type="range" id="fe" min="5" max="100" step="1" value="10"></div>
            <div class="ctrl" style="margin:0"><label for="fp">Extra unit cost of the responsive chain <output id="fpV"></output></label><input type="range" id="fp" min="0" max="20" step="1" value="8"></div>
          </div>
          <canvas id="fis" style="width:100%;height:280px;margin-top:8px" aria-label="Map of margin against forecast error showing where each supply chain earns more"></canvas>
          <div class="readouts" id="fro" style="margin:8px 0"></div>
          <div id="fwork" style="font-family:var(--font-mono);font-size:.82rem;line-height:1.9;overflow-x:auto"></div>
        </div>`,
      panel: `
        <div class="ctrl"><label for="a">A = top items making <output id="aV"></output> of value</label><input type="range" id="a" min="50" max="90" step="1" value="80"></div>
        <div class="ctrl"><label for="b">A + B make <output id="bV"></output></label><input type="range" id="b" min="80" max="99" step="1" value="95"></div>
        <div class="ctrl"><label for="x">X if CV below <output id="xV"></output></label><input type="range" id="x" min="0.1" max="0.8" step="0.05" value="0.5"></div>
        <div class="ctrl"><label for="y">Y if CV below <output id="yV"></output> (else Z)</label><input type="range" id="y" min="0.5" max="2" step="0.05" value="1"></div>
        <div class="ctrl"><label for="sk">How concentrated is value <output id="skV"></output></label><input type="range" id="sk" min="0.5" max="2" step="0.1" value="1.2"></div>
        <div class="readouts" id="ro"></div>
        <p class="hint" id="hov" style="min-height:3em"></p>
        <div class="btns"><button class="btn" id="newd" type="button">New random range</button></div>`,
      notes: `
        <section>
          <h2>How the classes are set</h2>
          <ol>
            <li><b>ABC:</b> work out each item's annual value (units × price). Sort high to low, and add up the running share of the total. Items until the running share reaches 80% are A, until 95% are B, the rest are C.</li>
            <li><b>XYZ:</b> work out each item's coefficient of variation from its weekly (or monthly) demand. X: steady (CV &lt; 0.5). Y: variable (0.5–1). Z: erratic (&gt; 1).</li>
          </ol>
          <div class="eq">CV = standard deviation of demand / mean demand</div>
          <p>The first step is a <a href="#pareto">Pareto analysis</a>, which also works for ranking the causes of a problem. The cut-offs are conventions, not laws. Adjust them to your business and look at how many items land in each box.</p>
        </section>
        <section>
          <h2>Functional vs innovative products</h2>
          <p>ABC/XYZ tells you how much attention an item deserves. Fisher (1997) asked a different question: what kind of supply chain does it need? He split products into two types:</p>
          <ul>
            <li><b>Functional</b>: staples people buy steadily, such as groceries, basic clothing or spare parts. Long life cycles, low margins, and forecast errors of around 10% in his examples. They need an <b>efficient</b> chain: full factories, low inventory, cheapest transport.</li>
            <li><b>Innovative</b>: fashion, new tech, seasonal ranges. Short lives, high margins, forecast errors of 40–100% and frequent stockouts and markdowns in his examples. They need a <b>responsive</b> chain: spare capacity, buffer stock of components, fast transport, decisions made late once demand is clearer.</li>
          </ul>
          <p>The costly mistake is the mismatch: an innovative product run through a lean, slow, cost-focused chain. The chart under the nine-box grid shows why with a <a href="#newsvendor">newsvendor</a> calculation. At thin margins and low error, the responsive chain's extra unit cost is pure loss. At high margins and high error, lost sales and markdowns dominate, and the chain that can react earns more despite costing more per unit. In ABC/XYZ terms, many Z items (and new items) behave like innovative products, and X items like functional ones.</p>
        </section>
        <section>
          <h2>Cautions</h2>
          <ul>
            <li>CV mixes up variation you can forecast (seasonality, trend, promotions) with true noise. A seasonal item can look like Z while being very predictable. Better: use the CV of forecast <i>errors</i>.</li>
            <li>Classes change over time. Re-run quarterly, and watch new items, which have little history.</li>
            <li>Value isn't everything. A cheap part that stops a production line may deserve A-level care.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Raise "how concentrated" to 2. A handful of items now make most of the value, and the A class shrinks.</li>
            <li>Move the A cut-off from 80% to 60%. Fewer items are A. The count in each box tells you where planner time goes.</li>
            <li>Notice that the biggest sellers tend to have lower CV. High volume means more pooling, as in <a href="#risk-pooling">risk pooling</a>. Erratic, low-volume items are often <a href="#intermittent-demand">intermittent</a>.</li>
          </ol>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pP = new Plot($("#abp"), { x: [0, 100], y: [0, 100], pad: { l: 50 } });
    const pS = new Plot($("#abs"), { pad: { l: 50 } });
    let seed = 6, items = [], hover = -1;
    const pF = new Plot($("#fis"), { x: [5, 60], y: [5, 100], pad: { l: 50 } });
    const PRICE = 100, MU = 1000, SALV = 0.3, CUT = 0.6;
    function chain(m, err, prem, responsive) {
      const c = PRICE * (1 - m) * (responsive ? 1 + prem : 1), s = SALV * c, sig = err * MU * (responsive ? 1 - CUT : 1);
      if (c >= PRICE) return { c, s, sig, cr: 0, z: -Infinity, Q: 0, sales: 0, profit: 0 };
      const cr = (PRICE - c) / (PRICE - s), z = qnorm(cr), Q = Math.max(0, MU + z * sig), sales = MU - sig * gloss(z);
      return { c, s, sig, cr, z, Q, sales, profit: (PRICE - s) * sales - (c - s) * Q };
    }
    function fisDraw() {
      const m = +$("#fm").value / 100, err = +$("#fe").value / 100, prem = +$("#fp").value / 100;
      $("#fmV").textContent = Math.round(m * 100) + "%"; $("#feV").textContent = Math.round(err * 100) + "%"; $("#fpV").textContent = "+" + Math.round(prem * 100) + "%";
      pF.clear();
      const g = pF.ctx, NX = 44, NY = 38;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
        const mx = 5 + (55 * (i + 0.5)) / NX, ey = 5 + (95 * (j + 0.5)) / NY;
        const win = chain(mx / 100, ey / 100, prem, true).profit > chain(mx / 100, ey / 100, prem, false).profit;
        g.fillStyle = css(win ? "--warm" : "--accent"); g.globalAlpha = 0.16;
        const x0 = Math.round(pF.sx(5 + (55 * i) / NX)), x1 = Math.round(pF.sx(5 + (55 * (i + 1)) / NX)), y0 = Math.round(pF.sy(5 + (95 * (j + 1)) / NY)), y1 = Math.round(pF.sy(5 + (95 * j) / NY));
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
      }
      g.globalAlpha = 1;
      pF.axes({ xLabel: "gross margin", yLabel: "forecast error", xFormat: (v) => v + "%", yFormat: (v) => v + "%" });
      g.font = `600 12px ${css("--font-mono")}`; g.textAlign = "left"; g.fillStyle = css("--accent");
      g.fillText("efficient chain earns more", pF.sx(24), pF.sy(8));
      g.textAlign = "right"; g.fillStyle = css("--warm"); g.fillText("responsive chain earns more", pF.sx(58), pF.sy(95));
      g.font = `11px ${css("--font-body")}`; g.fillStyle = css("--muted");
      g.textAlign = "left"; g.fillText("typical functional product", pF.sx(6), pF.sy(18)); pF.dot(12, 10, 3, css("--muted"));
      g.textAlign = "right"; g.fillText("typical innovative product", pF.sx(44), pF.sy(70) + 4); pF.dot(45, 70, 3, css("--muted"));
      pF.dot(m * 100, err * 100, 7, css("--ink"), css("--surface"));
      const E = chain(m, err, prem, false), R = chain(m, err, prem, true), best = R.profit > E.profit ? "responsive" : "efficient";
      const type = m >= 0.2 && err >= 0.4 ? "innovative" : m <= 0.2 && err <= 0.25 ? "functional" : "in between";
      const pct = (v) => fmt((v / (PRICE * MU)) * 100, 1) + "%";
      $("#fro").innerHTML = `
        <div class="ro"><b>Product looks</b><span class="num">${type}</span></div>
        <div class="ro"><b>Profit, efficient chain</b><span class="num">$${fmt(E.profit, 0)} (${pct(E.profit)} of sales)</span></div>
        <div class="ro"><b>Profit, responsive chain</b><span class="num">$${fmt(R.profit, 0)} (${pct(R.profit)} of sales)</span></div>
        <div class="ro"><b>Better match</b><span class="pill ${best === "responsive" ? "warn" : "ok"}">${best}, by $${fmt(Math.abs(R.profit - E.profit), 0)}</span></div>`;
      const b = (t) => `<b style="color:var(--ink)">${t}</b>`;
      const row = (nm, C) => `${nm}: cost $${fmt(C.c, 2)}, σ = ${fmt(C.sig, 0)}, critical ratio ${fmt(C.cr, 3)} → order ${fmt(C.Q, 0)}, expected sales ${fmt(C.sales, 0)}, leftovers ${fmt(Math.max(0, C.Q - C.sales), 0)}, lost sales ${fmt(MU - C.sales, 0)} → profit ${b("$" + fmt(C.profit, 0))}`;
      $("#fwork").innerHTML = [row("efficient", E), row("responsive", R), `profit = (price − salvage) × expected sales − (cost − salvage) × order; expected sales = μ − σ × G(z)`].map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
    }

    function makeItems() {
      const r = rng(seed), sk = +$("#sk").value;
      items = Array.from({ length: N }, (_, i) => {
        const value = Math.exp(11 + sk * 1.6 * r.normal());
        // bigger items tend to be steadier; plus some intermittent ones
        const base = 1.6 - 0.11 * Math.log(value) + 0.25 * r.normal(), cv = Math.max(0.08, base + (r() < 0.12 ? 0.9 : 0));
        return { id: "SKU-" + String(1000 + i), value, cv };
      }).sort((a, b) => b.value - a.value);
    }

    function classify() {
      const A = +$("#a").value / 100, B = Math.max(A + 0.01, +$("#b").value / 100), X = +$("#x").value, Y = Math.max(X + 0.05, +$("#y").value);
      const tot = items.reduce((s, it) => s + it.value, 0);
      let run = 0;
      items.forEach((it) => { const before = run / tot; run += it.value; it.cum = run / tot; it.abc = before < A ? "A" : before < B ? "B" : "C"; it.xyz = it.cv < X ? "X" : it.cv < Y ? "Y" : "Z"; });
      return { A, B, X, Y, tot };
    }

    function draw() {
      const { A, B, X, Y, tot } = classify();
      $("#aV").textContent = Math.round(A * 100) + "%"; $("#bV").textContent = Math.round(B * 100) + "%";
      $("#xV").textContent = X.toFixed(2); $("#yV").textContent = Y.toFixed(2); $("#skV").textContent = (+$("#sk").value).toFixed(1);

      pP.clear(); pP.axes({ xLabel: "% of items (sorted by value)", yLabel: "% of total value", xFormat: (v) => v + "%", yFormat: (v) => v + "%" });
      const g = pP.ctx;
      items.forEach((it, i) => { const x0 = pP.sx((i / N) * 100), x1 = pP.sx(((i + 1) / N) * 100); g.fillStyle = css(CLS_COL[it.abc]); g.globalAlpha = 0.25; g.fillRect(x0, pP.sy(it.cum * 100), x1 - x0, pP.sy(0) - pP.sy(it.cum * 100)); });
      g.globalAlpha = 1;
      pP.path([0, ...items.map((_, i) => ((i + 1) / N) * 100)], [0, ...items.map((it) => it.cum * 100)], css("--ink"), 2.2);
      [A, B].forEach((c) => pP.path([0, 100], [c * 100, c * 100], css("--muted"), 1, [4, 4]));
      const nA = items.filter((i) => i.abc === "A").length, nB = items.filter((i) => i.abc === "B").length;
      g.fillStyle = css("--ink"); g.font = `12px ${css("--font-mono")}`; g.textAlign = "left";
      g.fillText(`A: ${Math.round((nA / N) * 100)}% of items → ${Math.round(A * 100)}% of value`, pP.sx((nA / N) * 100) + 8, pP.sy(A * 100) + 16);

      const lv = items.map((it) => Math.log10(it.value)), cvMax = Math.max(...items.map((i) => i.cv), Y + 0.2);
      pS.x = [Math.floor(Math.min(...lv) * 2) / 2, Math.ceil(Math.max(...lv) * 2) / 2]; pS.y = [0, cvMax * 1.05];
      pS.clear();
      pS.axes({ xLabel: "annual value", yLabel: "CV of demand", xFormat: (v) => (Number.isInteger(v) ? "$" + (10 ** v >= 1e6 ? 10 ** v / 1e6 + "M" : 10 ** v >= 1e3 ? 10 ** v / 1e3 + "k" : 10 ** v) : ""), xTicks: Array.from({ length: Math.floor(pS.x[1]) - Math.ceil(pS.x[0]) + 1 }, (_, i) => Math.ceil(pS.x[0]) + i) });
      [X, Y].forEach((c) => pS.path(pS.x, [c, c], css("--muted"), 1, [4, 4]));
      g.globalAlpha = 1;
      const gs = pS.ctx; gs.fillStyle = css("--muted"); gs.font = `11px ${css("--font-mono")}`; gs.textAlign = "right";
      gs.fillText("X", pS.w - pS.pad.r - 6, pS.sy(X / 2) + 4); gs.fillText("Y", pS.w - pS.pad.r - 6, pS.sy((X + Y) / 2) + 4); gs.fillText("Z", pS.w - pS.pad.r - 6, pS.sy((Y + cvMax) / 2) + 4);
      items.forEach((it, i) => pS.dot(Math.log10(it.value), it.cv, i === hover ? 6 : 3.5, css(CLS_COL[it.abc]), i === hover ? css("--ink") : null));

      // grid
      const cell = (a, x) => {
        const its = items.filter((i) => i.abc === a && i.xyz === x), v = its.reduce((s, i) => s + i.value, 0);
        return `<td style="vertical-align:top;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:color-mix(in srgb, var(${CLS_COL[a]}) ${x === "X" ? 18 : x === "Y" ? 11 : 5}%, var(--surface));min-width:150px">
          <div style="display:flex;justify-content:space-between;gap:6px"><b style="font-family:var(--font-display);font-size:1.05rem">${a}${x}</b><span style="font:12px var(--font-mono);color:var(--muted)">${its.length} item${its.length === 1 ? "" : "s"} · ${((v / tot) * 100).toFixed(0)}% value</span></div>
          <div style="font-size:.8rem;margin-top:4px">${POLICY[a + x]}</div></td>`;
      };
      const th = (t) => `<th style="font:600 .75rem/1.2 var(--font-mono);color:var(--muted);text-align:left;padding:0 4px">${t}</th>`;
      $("#grid").innerHTML = `<tr><th></th>${th(`X · steady<br>CV &lt; ${X.toFixed(2)}`)}${th(`Y · variable<br>CV ${X.toFixed(2)}–${Y.toFixed(2)}`)}${th(`Z · erratic<br>CV &gt; ${Y.toFixed(2)}`)}</tr>` +
        ["A", "B", "C"].map((a) => `<tr>${th(a + `<br>${a === "A" ? "high value" : a === "B" ? "medium" : "low value"}`)}${["X", "Y", "Z"].map((x) => cell(a, x)).join("")}</tr>`).join("");

      const cnt = (c) => items.filter((i) => i.abc === c).length;
      $("#ro").innerHTML = ["A", "B", "C"].map((c) => `<div class="ro"><b><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(${CLS_COL[c]});margin-right:6px;vertical-align:-1px"></i>${c} items</b><span class="num">${cnt(c)} (${Math.round((cnt(c) / N) * 100)}%)</span></div>`).join("");
      const h = items[hover];
      $("#hov").innerHTML = h ? `<b>${h.id}</b>: annual value $${fmt(h.value, 0)}, CV ${h.cv.toFixed(2)} → <b>${h.abc}${h.xyz}</b>. ${POLICY[h.abc + h.xyz]}` : "Hover over a dot in the scatter to see an item.";
    }

    pS.c.addEventListener("pointermove", (e) => {
      const r = pS.c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      let best = -1, bd = 100;
      items.forEach((it, i) => { const d = (pS.sx(Math.log10(it.value)) - px) ** 2 + (pS.sy(it.cv) - py) ** 2; if (d < bd) { bd = d; best = i; } });
      if (best !== hover) { hover = best; draw(); }
    });
    ["#a", "#b", "#x", "#y"].forEach((s) => $(s).addEventListener("input", draw));
    ["#fm", "#fe", "#fp"].forEach((s) => $(s).addEventListener("input", fisDraw));
    $("#sk").addEventListener("input", () => { makeItems(); draw(); });
    $("#newd").addEventListener("click", () => { seed++; makeItems(); draw(); });
    makeItems(); draw(); fisDraw();
    return watch([pP.c, pS.c, pF.c], (resized) => { if (resized) { pP.resize(); pS.resize(); pF.resize(); } draw(); fisDraw(); });
  },
});
