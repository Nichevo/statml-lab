Lab.register({
  id: "fifo-lifo",
  group: "Supply chain",
  title: "FIFO and LIFO: which stock goes first?",
  blurb: "Sell the oldest first or the newest first? On the shelf it decides what expires. In the books it decides cost, profit and tax. See both side by side, with FEFO and average cost.",
  lede: "First in, first out (FIFO) uses the oldest stock first. Last in, first out (LIFO) uses the newest first. The words are used for two separate things: how goods physically leave the shelf, and how accountants decide what the sold goods cost. The two don't have to match. A company can ship its oldest boxes first and still value them at average cost.",
  quiz: [
    ["You buy 100 units at $10, then 100 at $12, and sell 100. What is the cost of goods sold under FIFO and LIFO?", "FIFO: the $10 units go first, so $1,000, leaving stock worth $1,200. LIFO: the $12 units go first, so $1,200, leaving stock worth $1,000. The total, $2,200, is the same. Only the split between 'sold' and 'still here' changes."],
    ["Prices are rising. Which method shows the higher profit, and which pays less tax now?", "FIFO shows more profit, because it charges the older, cheaper costs. LIFO charges the newest, higher costs, so profit and tax are lower. When prices fall, it's the other way round."],
    ["Does LIFO's lower tax mean the company really earned less?", "No. The cash from customers and the cash paid to suppliers are the same. Only the tax payment differs, and it is mostly postponed: the old, cheap layers are still in stock and get taxed when they are finally sold."],
    ["Deliveries sometimes arrive with less shelf life left than stock you already have. Is FIFO still right?", "Not for goods with a date. FIFO would keep the short-dated delivery back until it expires. FEFO (first expired, first out) looks at the date instead of the arrival, and wastes less."],
    ["Shoppers reach to the back of the shelf for the freshest milk. What are they doing to the shop?", "They turn the shop's FIFO shelf into LIFO. Each shopper gets fresher milk, but the older cartons sit until they expire. Shops fight it with smaller deliveries, rear-loaded shelves and discounts on short dates."],
  ],
  diy: {
    intro: "Purchases in date order in rows 2 to 7: A = month, B = units bought, C = unit cost. Total units sold in F1. This is the year-end (periodic) version: all purchases first, then all sales. The page goes month by month, so its LIFO result can differ a little. FIFO gives the same answer both ways.",
    steps: [
      ["FIFO: units used from this batch. Older batches (above) are emptied first.", "D2: =MAX(0, MIN(B2, $F$1-SUM(B$1:B1)))      (leave B1 as a text heading)"],
      ["LIFO: units used from this batch. Newer batches (below) are emptied first.", "E2: =MAX(0, MIN(B2, $F$1-SUM(B3:B$8)))      (leave B8 empty)"],
      ["Cost of goods sold under each.", "FIFO: =SUMPRODUCT(D2:D7,C2:C7)\nLIFO: =SUMPRODUCT(E2:E7,C2:C7)"],
      ["Average cost: one price for everything.", "=F1*SUMPRODUCT(B2:B7,C2:C7)/SUM(B2:B7)"],
      ["Closing stock value: what wasn't used.", "FIFO: =SUMPRODUCT(B2:B7-D2:D7,C2:C7)\nLIFO: =SUMPRODUCT(B2:B7-E2:E7,C2:C7)"],
      ["LIFO reserve: the gap between the two stock values. It is the profit LIFO has postponed so far.", "=FIFO_stock - LIFO_stock"],
    ],
  },
  deeper: [
    ["FIFO and LIFO accounting — Wikipedia", "https://en.wikipedia.org/wiki/FIFO_and_LIFO_accounting", "definitions, the LIFO reserve and a worked example"],
    ["Inventory accounting: IFRS vs US GAAP — KPMG", "https://kpmg.com/us/en/articles/2026/inventory-accounting-ifrs-accounting-standards-vs-us-gaap.html", "why LIFO is allowed in the US and banned under IFRS"],
    ["LIFO tax treatment — Tax Foundation", "https://taxfoundation.org/research/all/federal/lifo-tax-treatment/", "who uses LIFO in the US and what it is worth in tax; a think tank that argues for keeping it"],
    ["Biddle & Lindahl (1982), Stock price reactions to LIFO adoptions, Journal of Accounting Research 20(2)", "https://doi.org/10.2307/2490886", "how share prices moved when companies switched to LIFO"],
    ["Nahmias (1982), Perishable inventory theory: a review, Operations Research 30(4)", "https://doi.org/10.1287/opre.30.4.680", "the classic overview of ordering stock that expires"],
    ["Iancu, Park & Plambeck, Boosting sales and customer welfare from premade foods (Let the freshest chicken fly off the shelf first), Management Science", "https://doi.org/10.1287/mnsc.2022.01246", "a case where LIFO on the shelf can win"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="36" width="26" height="10" fill="currentColor" fill-opacity=".45"/><rect x="8" y="24" width="26" height="10" fill="currentColor" fill-opacity=".2"/><rect x="8" y="12" width="26" height="10"/><path d="M34 41 H44 M40 37 L45 41 L40 45"/><rect x="54" y="36" width="26" height="10" fill="currentColor" fill-opacity=".45"/><rect x="54" y="24" width="26" height="10" fill="currentColor" fill-opacity=".2"/><rect x="54" y="12" width="26" height="10"/><path d="M80 17 H90 M86 13 L91 17 L86 21"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab, $ = (s) => root.querySelector(s), n0 = (v) => fmt(v, 0);
    const money = (v) => `${v < -0.5 ? "−" : ""}$${Math.round(Math.abs(v)).toLocaleString("en-US")}`;
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const fig = (id, t, h, al, leg = "") => `<figure class="plot"><div style="padding:4px 6px 0">${h4(t)}</div><canvas id="${id}" style="height:${h}px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="${al}"></canvas>${leg ? `<div class="legend">${leg}</div>` : ""}<figcaption id="${id}C"></figcaption></figure>`;
    const key = (c, t, o = 1) => `<span><i style="background:var(--${c});height:10px;opacity:${o}"></i>${t}</span>`;
    const M = 6, NAMES = ["Opening", "Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    let buy, sell, cost, upto = M;
    const start = () => { buy = [120, 100, 100, 100, 100, 100, 100]; sell = [0, 90, 100, 110, 100, 90, 100]; };
    const setCosts = () => { const g = +$("#g").value / 100; cost = buy.map((_, i) => +(10 * Math.pow(1 + g, i)).toFixed(2)); };
    start();
    root.innerHTML = Lab.page(this, {
      figure: `
        <h2 style="font:700 1.3rem/1.2 var(--font-display);margin:4px 0 0">1. In the books: what did the sold goods cost?</h2>
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("Purchases and sales (edit)")}<table id="in" style="border-collapse:collapse;font:.82rem var(--font-mono);min-width:500px;width:100%"></table></div>
        ${fig("lay", "Which batches are still in stock?", 300, "Batches bought, split into sold and still in stock, under FIFO and LIFO", key("accent", "Still in stock") + key("muted", "Sold", 0.3))}
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("Same goods, same cash, three sets of books")}<div id="tb" aria-live="polite"></div></div>
        ${fig("mc", "Cost of goods sold, profit before tax and closing stock", 230, "Bars comparing FIFO, average and LIFO", key("accent", "FIFO") + key("muted", "Average") + key("warm", "LIFO"))}
        <h2 style="font:700 1.3rem/1.2 var(--font-display);margin:14px 0 0">2. On the shelf: what expires?</h2>
        ${fig("wa", "Share of deliveries thrown away", 170, "Waste share under FIFO, LIFO and FEFO")}
        ${fig("ag", "How old are goods when they are sold?", 220, "Distribution of age at sale", key("accent", "FIFO") + key("warm", "LIFO") + key("good", "FEFO (first expired, first out)"))}`,
      panel: `
        <h4 style="margin:0">The books</h4>
        <div class="ctrl"><label for="g">Purchase price change per month <output id="gV"></output></label><input type="range" id="g" min="-5" max="8" step="0.5" value="3"></div>
        <div class="ctrl"><label for="p">Selling price <output id="pV"></output></label><input type="range" id="p" min="10" max="30" step="0.5" value="18"></div>
        <div class="ctrl"><label for="tx">Tax rate <output id="txV"></output></label><input type="range" id="tx" min="0" max="40" step="1" value="25"></div>
        <div class="ctrl"><label for="mo">Show the books at the end of <output id="moV"></output></label><input type="range" id="mo" min="1" max="${M}" step="1" value="${M}"></div>
        <div class="btns"><button class="btn" id="liq" type="button">Stop buying in June</button><button class="btn" id="reset" type="button">Reset</button></div>
        <h4 style="margin:6px 0 0">The shelf</h4>
        <div class="ctrl"><label for="life">Shelf life (days) <output id="lifeV"></output></label><input type="range" id="life" min="2" max="14" step="1" value="5"></div>
        <div class="ctrl"><label for="cov">Shelf filled up to, days of sales <output id="covV"></output></label><input type="range" id="cov" min="1" max="8" step="0.25" value="3"></div>
        <div class="ctrl"><label for="mix">Deliveries that arrive short-dated <output id="mixV"></output></label><input type="range" id="mix" min="0" max="60" step="5" value="20"></div>
        <div id="ro"></div>`,
      notes: `
        <section>
          <h2>Benefits and downsides in the books</h2>
          <div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:.88rem">${[["", "Benefits", "Downsides"], ["FIFO", "Stock value is close to today's prices. Easy to explain. Accepted everywhere.", "When prices rise, profit looks better than it will stay, and tax comes sooner."], ["LIFO", "Matches today's costs with today's sales. Lower tax while prices rise.", "Stock value can be years out of date. Banned under IFRS, so not usable in most countries. Needs layer records. Running stock down releases old cheap costs and a sudden tax bill."], ["Average", "Smooth and simple. No layers to track. Accepted everywhere.", "Hides price changes, and matches neither old nor new costs exactly."]].map((r, i) => `<tr style="${i ? "border-top:1px solid var(--line);" : "color:var(--muted);"}vertical-align:top;text-align:left">${r.map((c, j) => `<${i && j ? "td" : "th"} style="padding:6px 8px 6px ${j ? 8 : 0}px;font-weight:${j && i ? 400 : 600}">${c}</${i && j ? "td" : "th"}>`).join("")}</tr>`).join("")}</table></div>
          <p style="margin-top:10px">IFRS, the rulebook in most countries, bans LIFO. US GAAP allows it, and a US company that uses LIFO for tax must also use it in its reports to shareholders. This page explains the arithmetic and is not tax advice.</p>
        </section>
        <section>
          <h2>Benefits and downsides on the shelf</h2>
          <ul>
            <li><b>FIFO</b> keeps stock moving, so little gets old. It needs access to the back of the stack: flow racks, or lanes loaded from behind.</li>
            <li><b>LIFO</b> suits goods that don't age and are piled up, such as sand, bricks or block-stacked pallets. It saves handling and space. For anything with a date, the bottom of the pile expires.</li>
            <li><b>FEFO</b> is what food and medicine need, because the date matters more than the arrival. It costs more: every batch's date has to be recorded and checked.</li>
          </ul>
          <p>LIFO on the shelf isn't always wrong. A study of premade food found that selling the freshest first can raise sales and even cut waste, because better quality draws more buyers. The simulation here keeps demand fixed, so it can't show that effect.</p>
        </section>
        <section>
          <h2>How LIFO postpones profit</h2>
          <div class="eq">opening stock + purchases = cost of goods sold + closing stock</div>
          <p>The left side is fixed. Any method that puts more into cost of goods sold leaves less in closing stock. The difference in stock value between FIFO and LIFO is the <b>LIFO reserve</b>: profit not yet shown.</p>
          <p>If purchases stop and sales eat into the old layers, those cheap costs come out all at once. That is a <b>LIFO liquidation</b>. Press <b>Stop buying in June</b> and watch the LIFO reserve shrink: profit that was postponed is now taxed.</p>
        </section>
        <section>
          <h2>How the shelf simulation works</h2>
          <p>Each morning the shelf is filled up to the target. About 20 units a day are sold, with random ups and downs. Whatever reaches the end of its life is thrown away. All three rules face the same customers and the same deliveries for 3,000 days. A short-dated delivery has half the normal life left.</p>
          <p>Related: <a href="#newsvendor">newsvendor</a> for one-day goods, <a href="#carrying-cost">carrying cost</a> for what stock costs, <a href="#cost-margin">landed cost and margin</a> for what goes into a unit cost.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Set the price change to 0%. All three books agree, so the choice only matters when prices move.</li>
            <li>Set it to −4%. Now LIFO shows the higher profit.</li>
            <li>Move the month slider from June back to January and watch which batches empty first.</li>
            <li>Set short-dated deliveries to 0%: FIFO and FEFO become the same. Raise it, and FEFO pulls ahead.</li>
            <li>Lower the shelf target. Waste falls for every rule, but at some point customers find empty shelves.</li>
          </ul>
        </section>`,
    });
    function books(kind, months) {
      let layers = [{ q: buy[0], c: cost[0], b: 0 }], cogs = 0, rev = 0, short = 0; const left = buy.map(() => 0), P = +$("#p").value;
      for (let m = 1; m <= months; m++) {
        layers.push({ q: buy[m], c: cost[m], b: m });
        if (kind === "avg") { const q = layers.reduce((a, l) => a + l.q, 0), v = layers.reduce((a, l) => a + l.q * l.c, 0); layers = [{ q, c: q ? v / q : 0, b: m }]; }
        let n = sell[m]; const seq = kind === "lifo" ? [...layers].reverse() : layers;
        for (const l of seq) { const x = Math.min(n, l.q); l.q -= x; n -= x; cogs += x * l.c; rev += x * P; }
        short += n; layers = layers.filter((l) => l.q > 0);
      }
      layers.forEach((l) => (left[l.b] = l.q));
      const profit = rev - cogs; return { cogs, rev, profit, tax: Math.max(0, profit) * (+$("#tx").value / 100), stock: layers.reduce((a, l) => a + l.q * l.c, 0), units: layers.reduce((a, l) => a + l.q, 0), left, short };
    }
    const LY = new Plot($("#lay"), { pad: { l: 6, r: 6, t: 24, b: 6 } }), MC = new Plot($("#mc"), { pad: { l: 52, b: 26 } }), WA = new Plot($("#wa"), { pad: { l: 52, r: 48, t: 6, b: 32 } }), AG = new Plot($("#ag"), { pad: { l: 44, b: 36 } });
    function drawBooks() {
      const F = books("fifo", upto), L = books("lifo", upto), A = books("avg", upto), g = LY.ctx;
      LY.resize(); LY.clear(); const w = LY.w, rows = upto + 1, rh = Math.min(44, (LY.h - 32) / rows), half = w / 2, mx = Math.max(1, ...buy), lab = w < 460 ? 62 : 96;
      [["FIFO: oldest leaves first", F, 0], ["LIFO: newest leaves first", L, half]].forEach(([t, R, x0]) => {
        g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = css("--ink"); g.font = `600 ${w < 460 ? 11 : 13}px ${css("--font-body")}`; g.fillText(t, x0 + 8, 11);
        for (let i = 0; i < rows; i++) { const y = 26 + (rows - 1 - i) * rh, bw = half - lab - 14, full = (buy[i] / mx) * bw, l = (R.left[i] / mx) * bw;
          g.font = `10px ${css("--font-mono")}`; g.fillStyle = css("--muted"); g.textAlign = "left"; g.fillText(w < 460 ? NAMES[i].slice(0, 4) : `${NAMES[i]}`, x0 + 8, y + rh / 2 - (w < 460 ? 6 : 0)); if (w < 460) g.fillText(`$${cost[i].toFixed(2)}`, x0 + 8, y + rh / 2 + 6); else g.fillText(`$${cost[i].toFixed(2)}`, x0 + 58, y + rh / 2);
          g.fillStyle = css("--muted"); g.globalAlpha = 0.22; g.fillRect(x0 + lab + 4, y + 3, full, rh - 6); g.globalAlpha = 0.85; g.fillStyle = css("--accent"); g.fillRect(x0 + lab + 4, y + 3, l, rh - 6); g.globalAlpha = 1;
          if (R.left[i] > 0) { g.font = `600 11px ${css("--font-mono")}`; const tx = n0(R.left[i]), inside = l > g.measureText(tx).width + 10; g.fillStyle = css(inside ? "--surface" : "--ink"); g.fillText(tx, x0 + lab + 4 + (inside ? 6 : l + 4), y + rh / 2); } }
      });
      g.strokeStyle = css("--line"); g.beginPath(); g.moveTo(half, 4); g.lineTo(half, LY.h - 4); g.stroke();
      const old = L.left[0] < buy[0] ? buy[0] - L.left[0] : 0;
      $("#layC").innerHTML = `Newest batch on top, end of ${NAMES[upto]}. Both hold ${n0(F.units)} units, but FIFO is left with recent batches and LIFO with old ones. ${old ? `LIFO has dug ${n0(old)} units into the opening stock at $${cost[0].toFixed(2)}.` : ""}${F.short ? ` <b style="color:var(--bad)">${n0(F.short)} units could not be sold: out of stock.</b>` : ""}`;
      const row = (n, f, st = "") => `<tr style="border-top:1px solid var(--line);text-align:right;${st}"><th scope="row" style="text-align:left;padding:5px 6px 5px 0;font:500 .86rem var(--font-body)">${n}</th>${[F, A, L].map((r) => `<td style="padding:5px 6px">${money(f(r))}</td>`).join("")}</tr>`;
      $("#tb").innerHTML = `<table style="width:100%;min-width:330px;border-collapse:collapse;font:.84rem var(--font-mono)"><thead><tr style="color:var(--muted);text-align:right"><th></th>${["FIFO", "Average", "LIFO"].map((n) => `<th style="padding:4px 6px">${n}</th>`).join("")}</tr></thead><tbody>${row("Sales", (r) => r.rev)}${row("Cost of goods sold", (r) => r.cogs)}${row("<b>Profit before tax</b>", (r) => r.profit, "font-weight:600")}${row("Tax", (r) => r.tax)}${row("Closing stock value", (r) => r.stock)}${row("Check: cost + stock", (r) => r.cogs + r.stock, "color:var(--muted)")}</tbody></table>`;
      const d = L.tax - F.tax, res = F.stock - L.stock;
      $("#tb").innerHTML += `<p class="hint" style="margin-top:8px">${Math.abs(d) < 0.5 ? "FIFO and LIFO give the same tax here." : `LIFO pays ${money(Math.abs(d))} ${d < 0 ? "less" : "more"} tax so far.`} LIFO reserve (FIFO stock − LIFO stock): ${money(res)}. The money received from customers and paid to suppliers is identical in all three.</p>`;
      const G = [["Cost of goods sold", "cogs"], ["Profit", "profit"], ["Closing stock", "stock"]], top = Math.max(1, ...G.flatMap(([, k]) => [F[k], A[k], L[k]])), lo = Math.min(0, F.profit, A.profit, L.profit), c = MC.ctx;
      MC.resize(); MC.x = [0, 3]; MC.y = [lo * 1.1, top * 1.14]; MC.clear(); MC.axes({ xTicks: [], yFormat: (v) => (Math.abs(v) >= 1000 ? `$${+(v / 1000).toFixed(1)}k` : `$${v}`) });
      G.forEach(([n, k], i) => { [[F, "--accent"], [A, "--muted"], [L, "--warm"]].forEach(([r, col], j) => { const x = MC.sx(i + 0.14 + j * 0.25), bw = MC.iw / 3 * 0.22, y0 = MC.sy(0), y1 = MC.sy(r[k]); c.fillStyle = css(col); c.globalAlpha = 0.85; c.fillRect(x, Math.min(y0, y1), bw, Math.abs(y0 - y1)); c.globalAlpha = 1; if (MC.w > 520) { c.fillStyle = css("--ink"); c.font = `10px ${css("--font-mono")}`; c.textAlign = "center"; c.textBaseline = "bottom"; c.fillText(money(r[k]), x + bw / 2, Math.min(y0, y1) - 2); } }); c.fillStyle = css("--ink"); c.font = `12px ${css("--font-body")}`; c.textAlign = "center"; c.textBaseline = "top"; c.fillText(n, MC.sx(i + 0.5), MC.h - 20); });
      $("#mcC").textContent = Math.abs(F.profit - L.profit) < 0.5 ? "Prices don't move, or not enough to matter: the method makes no difference." : `${F.profit > L.profit ? "FIFO" : "LIFO"} shows ${money(Math.abs(F.profit - L.profit))} more profit, and exactly that much more in closing stock.`;
    }
    let SH;
    function shelf(rule) {
      const r = rng(3), life0 = +$("#life").value, S = Math.round(20 * +$("#cov").value), mix = +$("#mix").value / 100, ages = Array(15).fill(0), DAYS = 3000; let bs = [], waste = 0, sold = 0, dem = 0, age = 0, inn = 0;
      for (let t = 0; t < DAYS; t++) {
        const life = r() < mix ? Math.max(1, Math.round(life0 / 2)) : life0, q = Math.max(0, S - bs.reduce((a, b) => a + b.q, 0)); inn += q; if (q) bs.push({ q, t, exp: t + life });
        let k = 0, p = 1; const lim = Math.exp(-20); do { k++; p *= r(); } while (p > lim); let n = k - 1; dem += n;
        const seq = rule === "lifo" ? [...bs].reverse() : rule === "fefo" ? [...bs].sort((a, b) => a.exp - b.exp || a.t - b.t) : bs;
        for (const b of seq) { const x = Math.min(n, b.q); b.q -= x; n -= x; sold += x; age += x * (t - b.t); ages[t - b.t] += x; }
        bs = bs.filter((b) => { if (b.exp <= t + 1) { waste += b.q; return false; } return b.q > 0; });
      }
      return { waste: waste / inn, fill: sold / dem, age: age / sold, ages: ages.map((a) => a / sold), units: waste / DAYS };
    }
    const RU = [["fifo", "FIFO", "--accent"], ["lifo", "LIFO", "--warm"], ["fefo", "FEFO", "--good"]];
    function drawShelf() {
      const g = WA.ctx, mx = Math.max(0.05, ...RU.map(([k]) => SH[k].waste)); WA.resize(); WA.x = [0, mx * 1.1]; WA.y = [0, 3]; WA.clear(); WA.axes({ yTicks: [], xCount: 4, xFormat: (v) => `${+(v * 100).toFixed(1)}%` });
      RU.forEach(([k, n, c], i) => { const h = WA.ih / 3, y = WA.pad.t + i * h, x = WA.sx(SH[k].waste); g.fillStyle = css(c); g.globalAlpha = 0.85; g.fillRect(WA.sx(0), y + h * 0.18, x - WA.sx(0), h * 0.64); g.globalAlpha = 1; g.fillStyle = css("--ink"); g.textBaseline = "middle"; g.textAlign = "right"; g.font = `600 12px ${css("--font-body")}`; g.fillText(n, WA.pad.l - 7, y + h / 2); g.textAlign = "left"; g.font = `600 12px ${css("--font-mono")}`; g.fillText(`${fmt(SH[k].waste * 100, 1)}%`, x + 5, y + h / 2); });
      $("#waC").textContent = `Per day, FIFO throws away ${fmt(SH.fifo.units, 1)} units, LIFO ${fmt(SH.lifo.units, 1)} and FEFO ${fmt(SH.fefo.units, 1)}, with about 20 asked for.`;
      const life = +$("#life").value, xs = Array.from({ length: life }, (_, i) => i); AG.resize(); AG.x = [-0.3, Math.max(1, life - 1) + 0.3]; AG.y = [0, Math.max(...RU.flatMap(([k]) => SH[k].ages)) * 1.1]; AG.clear(); AG.axes({ xLabel: "days on the shelf when sold", xTicks: xs, yFormat: (v) => `${Math.round(v * 100)}%` });
      RU.forEach(([k, , c]) => { AG.path(xs, xs.map((i) => SH[k].ages[i]), css(c), k === "fefo" ? 2 : 2.8, k === "fefo" ? [6, 4] : null); xs.forEach((i) => AG.dot(i, SH[k].ages[i], 3, css(c))); });
      $("#agC").textContent = `Average age at sale: FIFO ${fmt(SH.fifo.age, 1)} days, LIFO ${fmt(SH.lifo.age, 1)}, FEFO ${fmt(SH.fefo.age, 1)}. LIFO customers get fresher goods, and the shop pays for it in waste.`;
      $("#ro").innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:.82rem"><thead><tr style="color:var(--muted);text-align:right"><th></th>${RU.map(([, n]) => `<th style="padding:3px 4px">${n}</th>`).join("")}</tr></thead><tbody>${[["Thrown away", (r) => `${fmt(r.waste * 100, 1)}%`], ["Age at sale, days", (r) => fmt(r.age, 1)], ["Demand served", (r) => `${fmt(r.fill * 100, 1)}%`]].map(([n, f]) => `<tr style="border-top:1px solid var(--line);text-align:right"><td style="text-align:left;padding:4px 0">${n}</td>${RU.map(([k]) => `<td class="num" style="padding:4px 4px">${f(SH[k])}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    }
    function table() {
      const inp = (k, i, v, st) => `<td style="padding:2px"><input type="number" min="0" step="${st}" value="${v}" data-k="${k}" data-i="${i}" aria-label="${k} ${NAMES[i]}" style="width:100%;min-width:50px;text-align:center;font:.8rem var(--font-mono);padding:5px 1px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)"></td>`;
      const th = (t) => `<th scope="row" style="text-align:left;padding:2px 6px 2px 0;font:500 .82rem var(--font-body);white-space:nowrap">${t}</th>`;
      $("#in").innerHTML = `<thead><tr style="color:var(--muted)"><th></th>${NAMES.map((n) => `<th style="padding:2px;font-weight:500">${n}</th>`).join("")}</tr></thead><tbody><tr>${th("Bought")}${buy.map((v, i) => inp("bought", i, v, 10)).join("")}</tr><tr>${th("Unit cost $")}${cost.map((v, i) => inp("cost", i, v, 0.1)).join("")}</tr><tr>${th("Sold")}<td style="text-align:center;color:var(--muted)">–</td>${sell.slice(1).map((v, i) => inp("sold", i + 1, v, 10)).join("")}</tr></tbody>`;
    }
    function labels() { const g = +$("#g").value; $("#gV").textContent = `${g > 0 ? "+" : g < 0 ? "−" : ""}${Math.abs(g)}%`; $("#pV").textContent = `$${(+$("#p").value).toFixed(2)}`; $("#txV").textContent = `${$("#tx").value}%`; $("#moV").textContent = NAMES[upto]; $("#lifeV").textContent = $("#life").value; $("#covV").textContent = $("#cov").value; $("#mixV").textContent = `${$("#mix").value}%`; }
    const a = () => { labels(); drawBooks(); }, b = () => { labels(); SH = Object.fromEntries(RU.map(([k]) => [k, shelf(k)])); drawShelf(); };
    setCosts(); table(); a(); b();
    $("#in").addEventListener("input", (e) => { const { k, i } = e.target.dataset; if (!k) return; ({ bought: buy, cost, sold: sell })[k][+i] = Math.max(0, +e.target.value || 0); a(); });
    $("#g").addEventListener("input", () => { setCosts(); table(); a(); });
    ["p", "tx"].forEach((id) => $("#" + id).addEventListener("input", a));
    $("#mo").addEventListener("input", () => { upto = +$("#mo").value; a(); });
    $("#liq").addEventListener("click", () => { buy[M] = 0; upto = M; $("#mo").value = M; table(); a(); });
    $("#reset").addEventListener("click", () => { start(); $("#g").value = 3; $("#p").value = 18; $("#tx").value = 25; $("#mo").value = M; upto = M; setCosts(); table(); a(); });
    ["life", "cov", "mix"].forEach((id) => $("#" + id).addEventListener("input", b));
    return watch(["#lay", "#mc", "#wa", "#ag"].map($), () => { drawBooks(); drawShelf(); });
  },
});
