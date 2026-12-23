Lab.register({
  id: "planning-systems",
  group: "Supply chain",
  title: "How planning systems fit together: S&OP, DRP, MPS, MRP, ERP",
  blurb: "A map of who plans what: from the yearly sales and operations plan down to today's purchase orders. Tap each system, then race four ways of ordering against each other on the same demand.",
  lede: "The names sound alike and the systems overlap, but each one answers a different question. S&OP sets the volumes, DRP plans what moves between warehouses, the master schedule (MPS) plans what the plant finishes, MRP plans the parts, and ERP is the shared database they all sit in. Some companies skip parts of this chain and let stock levels trigger orders instead: reorder points, kanban and demand-driven MRP.",
  quiz: [
    ["What does DRP hand over to the master schedule, and what does the master schedule hand to MRP?", "DRP hands over the central warehouse's orders: how many finished products are needed, by week. The master schedule turns those into a production plan the plant can really run. MRP multiplies that plan by the bill of materials to get parts."],
    ["What's the difference between MRP, MRP II and ERP?", "MRP plans materials only. MRP II adds capacity, shop-floor feedback and costs, so the plan can be checked against what the plant can do. ERP joins that with the rest of the business, such as finance, sales, purchasing and HR, in one system."],
    ["Your demand is steady, week after week. Do you need a forecast-driven system to order it?", "Usually not. A reorder point or kanban loop needs about the same stock, and nobody has to keep a forecast up to date. Forecast-driven planning earns its keep when demand moves in ways you can see coming, such as seasons and promotions."],
    ["When does forecast-driven planning lose its advantage?", "When the forecast is poor. It orders for demand that doesn't come and misses demand that does, so it needs a bigger buffer. Raise the forecast error in the race and watch its bar grow while the pull systems don't move."],
    ["Is a system that says 'push' always forecast-driven, and 'pull' always order-driven?", "Not strictly. In practice, push means work is released to a plan, and pull means it is released when stock is used up. Pull systems still use an average or a forecast to size the loop. Most companies mix them: a forecast for long-lead items, pull for the last steps."],
  ],
  diy: {
    intro: "Compare a reorder point with forecast-driven ordering on your own item. Weeks run down from row 6. A = week, B = real demand, C = forecast. B1 = average weekly demand, B2 = lead time in weeks, B3 = buffer, B4 = lot size. Put opening stock in E5 and leave D1:D5 and F1:F5 empty. This layout uses a lead time of 2.",
    steps: [
      ["Arriving this week: what was ordered two weeks ago.", "D6: =N(F4)"],
      ["Stock at the end of the week.", "E6: =MAX(0, E5+D6-B6)"],
      ["Reorder point version: order a lot when stock plus orders on the way falls to the trigger.", "F6: =IF(E5+D6+N(F5) <= $B$1*($B$2+1)+$B$3, $B$4, 0)"],
      ["Forecast-driven version: order up to the forecast for this week and the lead time, plus the buffer.", "F6: =MAX(0, CEILING(SUM(C6:C8)+$B$3-(E5+D6+N(F5)), $B$4))"],
      ["Share of demand served from stock. Missed sales are demand minus what you could sell.", "G6: =MIN(B6, E5+D6)      fill rate: =SUM(G6:G57)/SUM(B6:B57)"],
      ["Change the buffer in each version until both reach the same fill rate, then compare average stock.", "=AVERAGE(E6:E57)"],
    ],
  },
  deeper: [
    ["Manufacturing resource planning (MRP II) — Wikipedia", "https://en.wikipedia.org/wiki/Manufacturing_resource_planning", "how MRP, MRP II and ERP grew out of each other"],
    ["MRP II — University of Cambridge, Institute for Manufacturing", "https://www.ifm.eng.cam.ac.uk/research/dstools/mrp-ii/", "short summary, with the data accuracy it needs"],
    ["DDMRP buffer profile and levels — Microsoft Learn", "https://learn.microsoft.com/en-us/dynamics365/supply-chain/master-planning/planning-optimization/ddmrp-buffer-profile-and-levels", "the red, yellow and green zone formulas with a worked example"],
    ["Thürer, Fernandes & Stevenson (2022), Production planning and control in multi-stage assembly systems: Kanban, MRP, OPT (DBR) and DDMRP by simulation, International Journal of Production Research", "https://doi.org/10.1080/00207543.2020.1849847", "four systems on the same simulated plant"],
    ["Seiringer, Bokor & Altendorfer (2024), Evaluating production planning and control systems in different environments", "https://arxiv.org/abs/2405.02015", "MRP, reorder points and ConWIP in nine plant set-ups"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="90" height="58" rx="6" stroke-dasharray="4 3"/><rect x="30" y="8" width="36" height="10" rx="2"/><rect x="12" y="27" width="30" height="10" rx="2"/><rect x="54" y="27" width="30" height="10" rx="2"/><rect x="30" y="46" width="36" height="10" rx="2"/><path d="M40 18 L30 27 M42 32 H54 M66 37 L56 46"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab, $ = (s) => root.querySelector(s), n0 = (v) => fmt(v, 0);
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    // Numbers for the example come from the DRP page's starting plan.
    const D = Lab.drp.defaults(), P = Lab.drp.plan(D), tot = (a) => a.reduce((x, y) => x + y, 0), fcAll = tot(D.dcs.map((d) => tot(d.fc))), plant = tot(P.C.ship) + P.C.late;
    const S = {
      sop: ["S&OP", "Sales and operations planning", "Do we have the volume, people and money for the year?", "3 to 24 months, by month and product family", "Demand forecast, capacity, targets", "One agreed volume plan", "Too rough to order anything from. Fails when departments keep their own numbers.", "level-vs-chase", "Everyone agrees on a volume for the gift pack family. Capacity is booked to match."],
      fc: ["Forecast", "Demand planning", "What will customers buy, where and when?", "Weeks to 18 months, by item and site", "Sales history, promotions, market news", "Sales forecast per item, site and week", "Always wrong to some degree. The later systems treat it as true.", "forecast-lab", `Three regions together: ${n0(fcAll)} packs over 12 weeks.`],
      drp: ["DRP", "Distribution requirements planning", "What must we ship to each warehouse, and when?", "Weeks to months, by item and site", "Sales forecast, stock on hand and in transit, lead times", "Shipment forecast, stock forecast, demand on the plant", "Ignores truck and stock limits unless you add them.", "drp", `The regions' forecast becomes ${n0(plant)} packs the plant must send, each a lead time earlier. The rest comes from stock.`],
      mps: ["MPS", "Master production schedule", "Which finished products do we make in which week?", "Weeks to a few months, by finished item", "DRP or customer orders, capacity, stock", "A production plan the plant can run", "Keeps changing if nobody freezes the first weeks.", "frozen-zones", `The planner evens out ${n0(Math.max(...P.C.ship))}-pack peak weeks so the line can keep up.`],
      rccp: ["Capacity check", "Rough-cut capacity planning", "Can the bottleneck really do this?", "Same as the master schedule", "MPS, hours per product at key machines", "Yes, or which weeks are overloaded", "Average hours hide queues. Waiting explodes near full load.", "queues-littles-law", "If a pack takes 2 minutes on the packing line, 120 packs need 4 hours."],
      mrp: ["MRP", "Material requirements planning", "Which parts do we need, how many, and when do we order?", "Weeks to months, by part", "MPS, bill of materials, part stock, lead times", "Purchase orders and work orders", "One wrong stock record or bill makes every order below it wrong.", "mrp-bom", `Two soaps per pack: ${n0(plant)} packs need ${n0(plant * 2)} soap bars, minus what is in stock.`],
      atp: ["ATP", "Available-to-promise", "What date can we promise this customer?", "Days to weeks, by finished item", "MPS, stock, orders already booked", "A date and quantity sales can promise", "Promises are only as good as the schedule behind them.", "available-to-promise", "A customer asks for 50 packs. ATP finds the first week with 50 not yet promised to someone else."],
      exe: ["Execution", "Buying, making, shipping", "What do we do today?", "Hours to days", "Released orders", "Goods moved, stock records updated", "Stock records drift from reality unless someone counts.", "cycle-counting", "Buyers place the soap order, the line packs, trucks leave."],
      pull: ["Pull loops", "Reorder point, kanban, DDMRP", "Has enough been used up to refill?", "Now", "Stock levels and an average of use", "A refill order, without a plan", "Sees a promotion only when it empties the shelf.", "inventory-policies", "When 20 soap bars are used, the empty box itself is the order for a full one."],
      erp: ["ERP", "Enterprise resource planning", "Where is the one set of records everybody uses?", "Always on", "Every transaction: sales, stock, buying, finance", "Shared data, and often MRP and DRP as built-in modules", "It stores plans, but doesn't make them good. Many planners still plan in Excel.", null, "Stock on hand, bills and lead times all live here. MRP II is the step in between: MRP plus capacity and cost."],
    };
    const box = (id, area) => `<button type="button" class="psb" data-s="${id}" style="grid-area:${area}"><b>${S[id][0]}</b><small>${S[id][1]}</small></button>`;
    const ar = (area, t) => `<span aria-hidden="true" style="grid-area:${area};text-align:center;color:var(--muted);font:.78rem/1.2 var(--font-mono)">${t}</span>`;
    const SYS = [["rop", "Reorder point"], ["kan", "Kanban"], ["dd", "DDMRP"], ["mrp", "MRP / DRP"]];
    const PRE = { steady: ["Steady", 0, 0], season: ["Seasonal", 0.4, 0], promo: ["Promotions", 0.2, 1.5] };
    let on = "drp", pre = "promo", pick = "mrp", res;
    root.innerHTML = Lab.page(this, {
      figure: `
        <div class="plot" style="padding:14px">
          <style>
            .psg{display:grid;gap:6px 8px;grid-template-columns:1fr 1fr 1fr;grid-template-areas:"sop sop pull" "a1 a1 pull" "fc fc pull" "a2 a2 pull" "drp drp pull" "a3 a3 pull" "mps rccp pull" "a4 atp pull" "mrp atp pull" "a5 a5 pull" "exe exe exe";border:2px dashed var(--line);border-radius:12px;padding:10px}
            .psb{display:grid;gap:2px;align-content:center;text-align:center;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:8px;padding:8px 5px;cursor:pointer;font:inherit;min-width:0}
            .psb b{font:700 .95rem/1.15 var(--font-display)}.psb small{color:var(--muted);font-size:.74rem;line-height:1.2;overflow-wrap:anywhere}
            .psb[aria-pressed=true]{border-color:var(--accent);background:var(--accent-soft)}
          </style>
          ${h4("Who plans what (tap a box)")}
          <div class="psg">${box("sop", "sop")}${ar("a1", "↓ volumes")}${box("fc", "fc")}${ar("a2", "↓ sales forecast")}${box("drp", "drp")}${ar("a3", "↓ packs needed")}${box("mps", "mps")}${box("rccp", "rccp")}${ar("a4", "↓ schedule")}${box("mrp", "mrp")}${box("atp", "atp")}${ar("a5", "↓ orders")}${box("pull", "pull")}${box("exe", "exe")}</div>
          <div style="margin-top:6px;display:grid">${box("erp", "auto")}</div>
          <p class="hint" style="margin:6px 0 0">The dashed frame is the ERP system: the shared records under everything.</p>
          <div id="card" aria-live="polite" style="margin-top:12px"></div>
        </div>
        <figure class="plot"><div style="padding:4px 6px 0">${h4("The race: average stock each way needs for the same service")}</div><canvas id="b" style="height:200px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="Average stock needed by four ordering systems"></canvas><figcaption id="bC"></figcaption></figure>
        <figure class="plot"><div style="padding:4px 6px 0">${h4("One year of it")}<div class="seg" id="pick">${SYS.map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join("")}</div></div><canvas id="t" style="height:240px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="Weekly demand and stock for the chosen system"></canvas><div class="legend"><span><i style="background:var(--good)"></i>Stock at week end</span><span><i style="background:var(--muted);height:10px"></i>Demand</span><span><i style="background:var(--warm)"></i>Orders placed</span></div><figcaption id="tC"></figcaption></figure>`,
      panel: `
        <h4 style="margin:0">Set up the race</h4>
        <div class="ctrl"><label>Demand</label><div class="seg" id="pre">${Object.entries(PRE).map(([k, v]) => `<button type="button" data-k="${k}">${v[0]}</button>`).join("")}</div></div>
        <div class="ctrl"><label for="err">Forecast error <output id="errV"></output></label><input type="range" id="err" min="0" max="80" step="5" value="15"></div>
        <div class="ctrl"><label for="noi">Random swings in demand <output id="noiV"></output></label><input type="range" id="noi" min="0" max="50" step="5" value="15"></div>
        <div class="ctrl"><label for="lt">Lead time (weeks) <output id="ltV"></output></label><input type="range" id="lt" min="1" max="8" step="1" value="2"></div>
        <div class="ctrl"><label for="fr">Demand served from stock <output id="frV"></output></label><input type="range" id="fr" min="90" max="99.5" step="0.5" value="98"></div>
        <div id="ro" style="overflow-x:auto"></div>`,
      notes: `
        <section>
          <h2>When each one orders</h2>
          <ul>${[["Reorder point", "stock falls to a set level", "steady, cheap items; simple to run", "seasons and promotions it can't see coming"], ["Kanban", "a container is emptied", "steady flow, short lead times, visible on the floor", "lumpy demand, long lead times"], ["DDMRP", "stock minus known big orders falls into the yellow zone", "fewer, bigger orders; buffers that follow recent use", "long lead times with a season: the average lags behind"], ["MRP / DRP", "the plan says stock will run short", "demand you can see coming, shared parts, long lead times", "poor forecasts, wrong records, nervous plans"]].map(([n, w, g, k]) => `<li><b>${n}</b> orders when ${w}.<br><span style="color:var(--good)">Good at:</span> ${g}.<br><span style="color:var(--bad)">Weak at:</span> ${k}.</li>`).join("")}</ul>
        </section>
        <section>
          <h2>How the race works</h2>
          <p>All four face the same 19 years of made-up weekly demand, averaging 100 a week before promotions, with the same lead time. For each one the page searches for the buffer that just reaches your service target, then compares average stock. That makes it fair: nobody wins by running out more often.</p>
          <ul>
            <li><b>Reorder point</b> orders lots of 100 when stock plus orders under way falls to a fixed trigger.</li>
            <li><b>Kanban</b> refills used-up containers of 20, with a fixed number of cards.</li>
            <li><b>DDMRP</b> sizes its zones from the last 8 weeks of demand, and is told about promotions within the lead time as known orders.</li>
            <li><b>MRP / DRP</b> orders up to the forecast for the coming weeks. It knows season and promotions, blurred by the forecast error.</li>
          </ul>
          <p>It is one item with unlimited supply. Real plants have bottlenecks and many levels, which changes the ranking. The two studies under Go deeper test that, and they don't agree: MRP comes last in one, while in the other it beats reorder points in every set-up.</p>
        </section>
        <section>
          <h2>Which do you need?</h2>
          <ul>
            <li><b>You buy and resell from several warehouses:</b> forecast plus <a href="#drp">DRP</a>. No bill of materials means no MRP.</li>
            <li><b>You make products from parts:</b> a master schedule plus <a href="#mrp-bom">MRP</a>.</li>
            <li><b>One site, steady items:</b> <a href="#reorder-point">reorder points</a> are enough.</li>
            <li><b>A mix, which is most companies:</b> split items by value and steadiness (<a href="#abc-xyz">ABC/XYZ</a>) and pick per group.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Choose Steady. The fancy systems have nothing to offer over a simple reorder point.</li>
            <li>Choose Promotions with a low forecast error. MRP / DRP needs far less stock, because it orders before the peak.</li>
            <li>Now raise the forecast error to 60%. Its lead disappears. This is what a better forecast is worth.</li>
            <li>Choose Seasonal and a lead time of 8 weeks. Look at how late DDMRP's stock follows the season.</li>
          </ul>
        </section>`,
    });
    const T = 1040, WARM = 52, AVG = 100, C = 20, B = new Plot($("#b"), { pad: { l: 96, r: 48, t: 8, b: 34 } }), TR = new Plot($("#t"), { pad: { l: 42, b: 36 } });
    const COL = { rop: "--violet", kan: "--warm", dd: "--good", mrp: "--accent" };
    function world(o) {
      const r = rng(5), d = [], f = [], promo = [];
      for (let t = 0; t < T + 20; t++) { const p = t % 13 === 8 ? o.promo * AVG : 0, m = AVG * (1 + o.season * Math.sin((2 * Math.PI * t) / 52)) + p; promo.push(p); d.push(Math.max(0, Math.round(m * (1 + o.noise * r.normal())))); f.push(Math.max(0, m * (1 + o.err * r.normal()))); }
      return { d, f, promo };
    }
    function run(sys, w, L, b, keep) {
      const pipe = new Float64Array(T + 20), tr = []; let oh = AVG * (L + 2), oo = 0, sold = 0, dem = 0, stk = 0, n = 0, orders = 0, q1 = 0, q2 = 0;
      for (let t = 0; t < T; t++) {
        oh += pipe[t]; oo -= pipe[t]; const pos = oh + oo; let q = 0;
        if (sys === "rop") { const s = AVG * (L + 1) + b; if (pos <= s) q = 100 * Math.ceil((s - pos + 1e-6) / 100); }
        else if (sys === "kan") q = Math.floor((Math.ceil((AVG * (L + 1) + b) / C) * C - pos) / C) * C;
        else if (sys === "mrp") { let need = b; for (let u = t; u <= t + L; u++) need += w.f[u]; q = Math.ceil((need - pos) / C) * C; }
        else { let a = 0, m = 0, sp = 0; for (let u = Math.max(0, t - 8); u < t; u++) { a += w.d[u]; m++; } const adu = m ? a / m : AVG; for (let u = t; u <= t + L; u++) sp += w.promo[u]; const red = (adu * (L + 1) * b) / AVG, yel = adu * (L + 1), gr = adu * Math.max(1, 0.5 * L); if (pos - sp <= red + yel) q = Math.ceil((red + yel + gr - pos + sp) / C) * C; }
        q = Math.max(0, q); pipe[t + L] += q; oo += q; const s = Math.min(oh, w.d[t]); oh -= s;
        if (t >= WARM) { sold += s; dem += w.d[t]; stk += oh; n++; if (q) orders++; q1 += q; q2 += q * q; if (keep && tr.length < 52) tr.push([oh, w.d[t], q]); }
      }
      const m = q1 / n; return { fill: sold / dem, stk: stk / n, orders: (orders / n) * 52, cv: Math.sqrt(Math.max(0, q2 / n - m * m)) / m, tr };
    }
    function tune(sys, w, L, target) { let lo = sys === "dd" ? 0 : -AVG * (L + 1), hi = AVG * 20; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (run(sys, w, L, m).fill >= target) hi = m; else lo = m; } return run(sys, w, L, hi, true); }
    function card() {
      const [a, name, q, hor, inp, out, weak, link, ex] = S[on], ln = (x, y) => `<div style="display:grid;grid-template-columns:84px 1fr;gap:8px;padding:5px 0;border-top:1px solid var(--line)"><span style="color:var(--muted)">${x}</span><span>${y}</span></div>`;
      root.querySelectorAll(".psb").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === on));
      $("#card").innerHTML = `<div style="font-size:.9rem"><b style="font:700 1.1rem/1.3 var(--font-display)">${name}${a === name || on === "pull" || on === "exe" || on === "rccp" ? "" : ` (${a})`}</b><p style="margin:2px 0 8px;font-size:1rem">“${q}”</p>${ln("Looks at", hor)}${ln("Needs", inp)}${ln("Gives", out)}${ln("Example", ex)}${ln("Weak spot", weak)}${link ? `<p style="margin:8px 0 0"><a href="#${link}">Open: ${Lab.titleOf(link)}</a></p>` : ""}</div>`;
    }
    const L = () => +$("#lt").value;
    function compute() { const [, season, promo] = PRE[pre], w = world({ season, promo, err: +$("#err").value / 100, noise: +$("#noi").value / 100 }); res = Object.fromEntries(SYS.map(([k]) => [k, tune(k, w, L(), +$("#fr").value / 100)])); }
    function draw() {
      ["pre", "pick"].forEach((id) => $("#" + id).querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k === (id === "pre" ? pre : pick))));
      $("#errV").textContent = `±${$("#err").value}%`; $("#noiV").textContent = `±${$("#noi").value}%`; $("#ltV").textContent = L(); $("#frV").textContent = `${$("#fr").value}%`;
      const mx = Math.max(...SYS.map(([k]) => res[k].stk), 1), g = B.ctx; B.resize(); B.x = [0, mx * 1.08]; B.y = [0, 4]; B.clear(); B.axes({ yTicks: [], xLabel: "average stock, units", xCount: 4 });
      SYS.forEach(([k, n], i) => { const y = B.pad.t + (i * B.ih) / 4, h = B.ih / 4; g.fillStyle = css(COL[k]); g.globalAlpha = 0.8; g.fillRect(B.sx(0), y + h * 0.2, B.sx(res[k].stk) - B.sx(0), h * 0.6); g.globalAlpha = 1; g.fillStyle = css("--ink"); g.font = `${k === pick ? "600 " : ""}12px ${css("--font-body")}`; g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(n, B.pad.l - 7, y + h / 2); g.textAlign = "left"; g.font = `600 12px ${css("--font-mono")}`; g.fillText(n0(res[k].stk), B.sx(res[k].stk) + 5, y + h / 2); });
      const o = [...SYS].sort((a, b) => res[a[0]].stk - res[b[0]].stk), lo = o[0], hi = o[3], close = res[o[1][0]].stk < res[lo[0]].stk * 1.1;
      $("#bC").innerHTML = `${close ? `<b>${lo[1]}</b> and <b>${o[1][1]}</b> are about equal` : `<b>${lo[1]}</b> needs the least stock`} here: ${n0(res[lo[0]].stk)} units on average, against ${n0(res[hi[0]].stk)} for ${hi[1]}. Every system is given just enough buffer to serve ${$("#fr").value}% of demand (steps of a whole container can overshoot a little).`;
      const r = res[pick].tr, xs = r.map((_, i) => i + 1), G = TR.ctx; TR.resize(); TR.x = [0, 53]; TR.y = [0, Math.max(...r.flat()) * 1.1]; TR.clear(); TR.axes({ xLabel: "week" }); const bw = Math.max(2, (TR.iw / 53) * 0.6);
      r.forEach(([, d, q], i) => { G.fillStyle = css("--muted"); G.globalAlpha = 0.35; G.fillRect(TR.sx(i + 1) - bw / 2, TR.sy(d), bw, TR.sy(0) - TR.sy(d)); G.globalAlpha = 1; if (q) TR.dot(i + 1, q, 2.4, css("--warm")); });
      TR.path(xs, r.map((v) => v[0]), css("--good"), 2.4);
      $("#tC").textContent = `${SYS.find((x) => x[0] === pick)[1]}: about ${n0(res[pick].orders)} orders a year. Orders arrive ${L()} week${L() > 1 ? "s" : ""} after the dot.`;
      $("#ro").innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:.8rem"><thead><tr style="color:var(--muted);text-align:right"><th style="text-align:left;padding:3px 0">System</th><th style="padding:3px 4px">Stock</th><th style="padding:3px 4px">Orders / yr</th><th style="padding:3px 0">Swing</th></tr></thead><tbody>${SYS.map(([k, n]) => `<tr style="border-top:1px solid var(--line);text-align:right"><td style="text-align:left;padding:4px 0">${n}</td>${[n0(res[k].stk), n0(res[k].orders), fmt(res[k].cv, 2)].map((v) => `<td class="num" style="padding:4px 4px">${v}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="hint" style="margin-top:6px">Swing: how much order sizes vary from week to week (SD ÷ mean, weeks without an order count as 0). Lower is calmer for the supplier.</p>`;
    }
    const redo = () => { compute(); draw(); };
    root.querySelectorAll(".psb").forEach((b) => b.addEventListener("click", () => { on = b.dataset.s; card(); }));
    $("#pre").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pre = b.dataset.k; redo(); } });
    $("#pick").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { pick = b.dataset.k; draw(); } });
    ["err", "noi", "lt", "fr"].forEach((id) => $("#" + id).addEventListener("input", redo));
    card(); redo();
    return watch([$("#b"), $("#t")], draw);
  },
});
