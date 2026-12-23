// Distribution requirements planning. Lab.drp holds the calculation so the MRP page can take its demand from this plan.
(function () {
  const W = 12;
  const defaults = () => ({
    dcs: [
      { id: "N", name: "North", oh: 95, ss: 30, lt: 1, mult: 12, sr: {}, fc: [38, 40, 40, 42, 44, 44, 70, 72, 40, 38, 38, 40] },
      { id: "S", name: "South", oh: 60, ss: 25, lt: 2, mult: 12, sr: { 2: 24 }, fc: [24, 24, 26, 26, 26, 28, 28, 30, 30, 30, 32, 32] },
      { id: "W", name: "West", oh: 50, ss: 20, lt: 3, mult: 12, sr: { 2: 12, 3: 12 }, fc: [16, 16, 14, 16, 16, 18, 26, 26, 16, 14, 16, 16] },
    ],
    hub: { id: "C", name: "Central", oh: 190, ss: 40, lt: 2, mult: 60, sr: { 2: 60 } },
  });
  const lot = (need, m) => (need > 1e-9 ? Math.ceil(need / m - 1e-9) * m : 0);
  // One location. Shipments that should already have left are assumed to arrive on time and are reported as late.
  function node(n, gross, lateIn = 0) {
    const sr = Array.from({ length: W }, (_, t) => n.sr[t + 1] || 0), stock = [], net = [], arr = Array(W).fill(0), ship = Array(W).fill(0);
    let late = 0, oh = n.oh - lateIn;
    for (let t = 0; t < W; t++) {
      let x = oh + sr[t] - gross[t];
      const need = Math.max(0, n.ss - x);
      arr[t] = lot(need, n.mult); x += arr[t];
      if (t - n.lt >= 0) ship[t - n.lt] += arr[t]; else late += arr[t];
      net.push(need); stock.push(x); oh = x;
    }
    return { gross, sr, stock, net, arr, ship, late, lateIn };
  }
  function plan(s) {
    const R = {};
    s.dcs.forEach((d) => (R[d.id] = node(d, d.fc)));
    const need = Array.from({ length: W }, (_, t) => s.dcs.reduce((a, d) => a + R[d.id].ship[t], 0));
    R.C = node(s.hub, need, s.dcs.reduce((a, d) => a + R[d.id].late, 0));
    return R;
  }
  // What happens to one location when real sales are k times the forecast.
  function playOut(d, base, k, replan) {
    const pipe = Array.from({ length: W + 8 }, (_, t) => d.sr[t + 1] || 0), stock = []; let oh = d.oh, lost = 0, sent = 0;
    for (let t = 0; t < W; t++) {
      let q = 0;
      if (!replan) q = base.ship[t] + (t === 0 ? base.late : 0);
      else if (t + d.lt < W) { // project to the week this shipment would arrive; sales missed before then are gone, not owed
        let x = oh;
        for (let u = t; u <= t + d.lt; u++) { x += pipe[u] - d.fc[u]; if (u < t + d.lt) x = Math.max(0, x); }
        q = lot(d.ss - x, d.mult);
      }
      pipe[t + d.lt] += q; sent += q;
      oh += pipe[t];
      const want = Math.round(d.fc[t] * k), sold = Math.min(oh, want); lost += want - sold; oh -= sold; stock.push(oh);
    }
    return { stock, lost, sent };
  }
  Lab.drp = { W, defaults, plan, node, playOut, current: null };
})();

Lab.register({
  id: "drp",
  group: "Supply chain",
  title: "DRP: from a sales forecast to shipments and stock",
  blurb: "Put in a sales forecast and today's stock for three warehouses. DRP works out what to ship, when each truck must leave, how much stock each site will have, and what the plant needs to make.",
  lede: "Distribution requirements planning (DRP) is the calculation that turns a sales forecast into two more forecasts: what will be shipped, and what stock will be left. For every warehouse and every week it starts with the stock on hand, adds what is already on its way, takes off the sales forecast, and plans a shipment whenever stock would fall below the safety level. Those shipments then become the demand on the central warehouse, and its orders become the demand on the plant.",
  quiz: [
    ["A warehouse has 50 units and a delivery of 20 arriving this week. The forecast is 45 and safety stock is 30. Shipments go in cases of 12. What does DRP plan?", "Stock would end the week at 50 + 20 − 45 = 25, which is 5 below safety stock. 5 rounds up to one case of 12, so a shipment of 12 must arrive this week and stock ends at 37."],
    ["That shipment takes 2 weeks to arrive. When should it have left?", "Two weeks ago. DRP reports it as late, because the week it should have left is already past. You can rush it, bring other stock forward, or accept that stock dips below the safety level."],
    ["Why isn't the shipment forecast simply the sales forecast?", "Stock already in place covers the first weeks, each shipment leaves a lead time earlier than the sales it covers, and quantities are rounded to full cases or trucks. So shipments are earlier and lumpier than sales."],
    ["Why does the central warehouse not need its own sales forecast?", "Its demand is known from the plan: it is the sum of what the regional warehouses will ask it to ship. Forecasting it separately from past shipments would copy the lumps and feed the bullwhip effect. If it also sells directly to customers, that part does need a forecast."],
    ["Why are the last weeks of planned shipments empty?", "A shipment leaving in week 11 with a 3-week lead time covers sales in week 14, and the forecast stops at week 12. The forecast has to reach further ahead than all the lead times added together."],
  ],
  diy: {
    intro: "One sheet per warehouse, all laid out the same. B1 = stock on hand, B2 = safety stock, B3 = lead time in weeks, B4 = shipping multiple. Weeks 1–12 run across C to N. Row 7 = sales forecast, row 8 = already in transit (by arrival week), row 9 = planned arrivals, row 10 = projected stock, row 11 = planned shipments (by the week they leave). Put =B1 in B10.",
    steps: [
      ["Planned arrival: if stock would end the week below the safety level, bring in enough to get back to it, rounded up to full cases.", "C9: =IF(B10+C8-C7<$B$2, CEILING($B$2-(B10+C8-C7),$B$4), 0)"],
      ["Projected stock at the end of the week. This row is your stock forecast.", "C10: =B10+C8+C9-C7"],
      ["Planned shipment: the arrival that is one lead time further on. This row is your shipment forecast.", "C11: =IFERROR(INDEX($C$9:$N$9, COLUMNS($C:C)+$B$3), 0)"],
      ["Late: arrivals so soon that they should already have left.", "B11: =IF($B$3>0, SUM($C$9:INDEX($C$9:$N$9,$B$3)), 0)"],
      ["Copy C9:C11 across to column N. Then the central warehouse: same sheet, but row 7 is what the regions need shipped. In week 1 add their late shipments too.", "Central C7: =North!C11+South!C11+West!C11+North!B11+South!B11+West!B11\nCentral D7: =North!D11+South!D11+West!D11"],
      ["Check it: what comes in must match what goes out.", "=B1+SUM(C8:N8)+SUM(C9:N9)-SUM(C7:N7)-N10   (must be 0)"],
    ],
  },
  deeper: [
    ["Distribution resource planning — Wikipedia", "https://en.wikipedia.org/wiki/Distribution_resource_planning", "short definition, with the inputs and outputs"],
    ["Distribution requirements planning — TechTarget", "https://www.techtarget.com/enterprise-software/definition/distribution-requirements-planning-DRP", "plain-English overview, including push and pull"],
    ["Requirements planning concepts — Oracle JD Edwards guide", "https://docs.oracle.com/cd/E16582_01/doc.91/e15139/und_reqs_plng_concepts.htm", "how one real system separates DRP, MPS and MRP, and uses time fences"],
    ["Bookbinder & Heath (1988), Replenishment analysis in distribution requirements planning, Decision Sciences", "https://doi.org/10.1111/j.1540-5915.1988.tb00281.x", "tests ways to choose shipment sizes in DRP"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="24" width="20" height="16" rx="2"/><rect x="68" y="4" width="20" height="14" rx="2"/><rect x="68" y="25" width="20" height="14" rx="2"/><rect x="68" y="46" width="20" height="14" rx="2"/><path d="M26 32 H46 M46 11 V53 M46 11 H62 M46 32 H62 M46 53 H62"/><path d="M58 7 L63 11 L58 15 M58 28 L63 32 L58 36 M58 49 L63 53 L58 57"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch } = Lab, { W, plan, playOut } = Lab.drp;
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const fig = (id, t, h, al, leg = "") => `<figure class="plot" style="margin:0"><div style="padding:4px 6px 0">${h4(t)}</div><canvas id="${id}" style="height:${h}px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="${al}"></canvas>${leg ? `<div class="legend">${leg}</div>` : ""}<figcaption id="${id}Cap"></figcaption></figure>`;
    const $ = (s) => root.querySelector(s), sum = (a) => a.reduce((x, y) => x + y, 0), n0 = (v) => fmt(v, 0);
    const key = (c, t, box) => `<span><i style="background:var(--${c})${box ? ";height:10px" : ""}"></i>${t}</span>`;
    const COL = { N: "--accent", S: "--warm", W: "--violet" };
    let s = Lab.drp.defaults(), sel = "N", k = 1.2, R;
    root.innerHTML = Lab.page(this, {
      figure: `
        ${fig("net", "The network (tap a site)", 236, "Plant, central warehouse and three regional warehouses with planned shipment totals")}
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("Sales forecast, gift packs per week (edit, or paste a row from Excel)")}<table id="fc" style="border-collapse:collapse;font:.8rem var(--font-mono);min-width:660px;width:100%"></table></div>
        ${fig("c1", "What the plan says for this site", 270, "Forecast, planned arrivals and projected stock by week", key("ink", "Going out") + key("warm", "Coming in", 1) + key("good", "Projected stock") + key("bad", "Safety stock"))}
        <div class="plot" style="padding:14px;min-width:0;overflow-x:auto">${h4("The DRP record")}<div id="tbl"></div></div>
        ${fig("c2", "Shipment forecast: what leaves the central warehouse", 230, "Planned shipments per week stacked by destination", key("accent", "to North", 1) + key("warm", "to South", 1) + key("violet", "to West", 1))}
        ${fig("c3", "What if sales don't follow the forecast?", 250, "Stock at the selected site under the plan, without replanning and with weekly replanning", key("muted", "The plan") + key("bad", "Real sales, plan never updated") + key("good", "Real sales, DRP run again every week"))}`,
      panel: `
        <div class="ctrl"><label>Site</label><div class="seg" id="site">${[["N", "North"], ["S", "South"], ["W", "West"], ["C", "Central"]].map(([i, n]) => `<button type="button" data-i="${i}">${n}</button>`).join("")}</div></div>
        <div class="ctrl"><label for="oh">Stock on hand now <output id="ohV"></output></label><input type="range" id="oh" min="0" max="300" step="5"></div>
        <div class="ctrl"><label for="ss">Safety stock <output id="ssV"></output></label><input type="range" id="ss" min="0" max="120" step="5"></div>
        <div class="ctrl"><label for="lt">Lead time (weeks) <output id="ltV"></output></label><input type="range" id="lt" min="0" max="5" step="1"></div>
        <div class="ctrl"><label for="mu">Ships in multiples of <output id="muV"></output></label><input type="range" id="mu" min="1" max="120" step="1"></div>
        <div class="ctrl"><label for="k">Real sales vs forecast <output id="kV"></output></label><input type="range" id="k" min="-50" max="60" step="5" value="20"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="reset" type="button">Reset everything</button></div>`,
      notes: `
        <section>
          <h2>What goes in, what comes out</h2>
          <p><b>In:</b> the sales forecast per site and week, stock on hand, stock in transit, and four settings per site (safety stock, lead time, shipping multiple and which site supplies it).</p>
          <p><b>Out:</b></p>
          <ul>
            <li>a <b>shipment forecast</b>: how much leaves, from where, in which week. Transport and warehouse teams plan trucks and labour from it.</li>
            <li>a <b>stock forecast</b>: what each site will hold at the end of each week. Finance uses it for cash, warehouses for space.</li>
            <li>the <b>demand on the plant</b>, which feeds the master schedule and then <a href="#mrp-bom">MRP</a>.</li>
            <li>an <b>exception list</b>: shipments that should already have left.</li>
          </ul>
        </section>
        <section>
          <h2>The calculation for one week</h2>
          <ol>
            <li>Start with last week's stock and add what is already in transit for this week.</li>
            <li>Take off the forecast.</li>
            <li>Below safety stock? The gap is the <b>net requirement</b>.</li>
            <li>Round it up to the shipping multiple: a <b>planned arrival</b>.</li>
            <li>Move it back by the lead time: a <b>planned shipment</b>.</li>
          </ol>
          <div class="eq">stock(t) = stock(t−1) + in transit(t) + planned arrival(t) − forecast(t)</div>
          <div class="eq">planned shipment(t) = planned arrival(t + lead time)</div>
          <p>The regions are always worked out first. Their planned shipments, added up week by week, are the demand on the central warehouse.</p>
        </section>
        <section>
          <h2>DRP and MRP are the same arithmetic</h2>
          <p>MRP goes <b>down a bill of materials</b>: one gift pack needs two soaps. DRP goes <b>up a network</b>: one pack sold in North needs one pack shipped from Central. Both net off stock, round, and move back by a lead time. DRP adds the sites together, and MRP multiplies by the quantity per product.</p>
          <p>This page uses the same gift packs as the <a href="#mrp-bom">MRP page</a>. Open it and press <b>Use the DRP plan</b> to carry this plan through to tubes, soap and labels. For where both sit among S&OP, MPS and ERP, see <a href="#planning-systems">how planning systems fit together</a>.</p>
        </section>
        <section>
          <h2>Where DRP goes wrong</h2>
          <ul>
            <li><b>The forecast is taken as true.</b> DRP itself doesn't know how wrong it can be. Safety stock has to cover that: set it from forecast error over the lead time (<a href="#lead-time-error">lead-time error</a>).</li>
            <li><b>Wrong stock records.</b> If the system says 50 and the shelf has 20, the plan is wrong from week 1. See <a href="#cycle-counting">stock record accuracy</a>.</li>
            <li><b>No limits.</b> Basic DRP assumes the central warehouse and trucks can always deliver. When they can't, someone has to share out the shortage (<a href="#shortage-allocation">allocation</a>).</li>
            <li><b>Nervous plans.</b> A small forecast change can move a full truck by a week. <a href="#frozen-zones">Frozen zones</a> calm that down.</li>
            <li><b>Monthly forecasts.</b> DRP needs weeks, so the split matters: <a href="#monthly-to-weekly">monthly to weekly</a>.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Tap West and raise its lead time to 5. Its first shipments turn late, although nothing about sales changed.</li>
            <li>Tap North and set the multiple to 1, then to 120. The stock line goes from flat to saw-toothed: big shipments mean more average stock.</li>
            <li>Double North's week 9 forecast. Follow the extra packs to the central warehouse, then to the plant, each a lead time earlier.</li>
            <li>Move real sales to +40%. Without replanning the site runs dry. Run weekly, DRP catches up, but only after the lead time.</li>
          </ul>
        </section>`,
    });
    const N = new Plot($("#net"), { pad: { l: 4, r: 4, t: 4, b: 4 } }), C1 = new Plot($("#c1"), { pad: { l: 40, b: 36 } }), C2 = new Plot($("#c2"), { pad: { l: 40, b: 36 } }), C3 = new Plot($("#c3"), { pad: { l: 40, b: 36 } });
    let boxes = [];
    const site = () => (sel === "C" ? s.hub : s.dcs.find((d) => d.id === sel));
    function network() {
      N.resize(); N.clear(); const g = N.ctx, w = N.w, bw = Math.min(118, w * 0.27), bh = 58, x0 = bw / 2 + 4, x1 = w * 0.47, x2 = w - bw / 2 - 4;
      const P = { P: [x0, 118], C: [x1, 118], N: [x2, 32], S: [x2, 118], W: [x2, 204] };
      const link = (a, b, q, col) => { const xa = P[a][0] + bw / 2, xb = P[b][0] - bw / 2, m = (xa + xb) / 2; g.strokeStyle = css(col); g.fillStyle = css(col); g.lineWidth = Math.max(1.5, Math.min(7, q / 130)); g.beginPath(); g.moveTo(xa, P[a][1]); g.lineTo(m, P[a][1]); g.lineTo(m, P[b][1]); g.lineTo(xb - 6, P[b][1]); g.stroke(); g.beginPath(); g.moveTo(xb, P[b][1]); g.lineTo(xb - 8, P[b][1] - 5); g.lineTo(xb - 8, P[b][1] + 5); g.fill(); };
      const tot = (id) => sum(R[id].arr);
      s.dcs.forEach((d) => link("C", d.id, tot(d.id), COL[d.id])); link("P", "C", tot("C"), "--muted");
      boxes = [];
      Object.entries(P).forEach(([id, [x, y]]) => {
        const on = id === sel, late = R[id] && R[id].late > 0, nd = id === "C" ? s.hub : s.dcs.find((d) => d.id === id);
        g.fillStyle = css(on ? "--accent" : "--bg"); g.strokeStyle = css(late ? "--bad" : on ? "--accent" : "--line"); g.lineWidth = late ? 2.4 : 1.3; g.beginPath(); g.roundRect(x - bw / 2, y - bh / 2, bw, bh, 7); g.fill(); g.stroke();
        g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = on ? css("--surface") : css("--ink"); g.font = `600 12px ${css("--font-body")}`; g.fillText(nd ? nd.name : "Plant", x, y - 16);
        g.font = `10px ${css("--font-mono")}`; g.fillStyle = on ? css("--surface") : css("--muted"); g.fillText(nd ? `has ${n0(nd.oh)}` : "makes packs", x, y + 2); g.fillText(nd ? `needs +${n0(tot(id))}` : `sends ${n0(tot("C"))}`, x, y + 17);
        if (nd) boxes.push([id, x - bw / 2, y - bh / 2, bw, bh]);
      });
      const late = [...s.dcs, s.hub].filter((d) => R[d.id].late > 0);
      $("#netCap").innerHTML = `“Has” is stock today. “Needs” is what the plan brings in over ${W} weeks, on top of what is already in transit. Thicker lines carry more. ${late.length ? `<b style="color:var(--bad)">Late:</b> ${late.map((d) => `${n0(R[d.id].late)} packs for ${d.name} should already have left`).join("; ")} (red outline).` : "Nothing is late: every shipment can still leave on time."}`;
    }
    const wk = Array.from({ length: W }, (_, i) => i + 1);
    function bars(P, arrs, cols, maxW = 0.62) { const g = P.ctx, bw = (P.sx(2) - P.sx(1)) * maxW; wk.forEach((t, i) => { let y = 0; arrs.forEach((a, j) => { if (!a[i]) return; g.fillStyle = css(cols[j]); g.globalAlpha = 0.75; g.fillRect(P.sx(t) - bw / 2, P.sy(y + a[i]), bw, P.sy(y) - P.sy(y + a[i])); g.globalAlpha = 1; y += a[i]; }); }); }
    function beyond(P, from) { if (from >= W) return; const g = P.ctx, a = P.sx(from + 0.5); g.fillStyle = css("--muted"); g.globalAlpha = 0.12; g.fillRect(a, P.pad.t, P.w - P.pad.r - a, P.ih); g.globalAlpha = 1; }
    function siteChart() {
      const n = site(), r = R[sel], inn = r.arr.map((v, i) => v + r.sr[i]), mx = Math.max(10, ...r.stock, ...r.gross, ...inn, n.ss), mn = Math.min(0, ...r.stock);
      C1.resize(); C1.x = [0.4, W + 0.6]; C1.y = [mn * 1.1, mx * 1.12]; C1.clear(); C1.axes({ xLabel: "week", xTicks: wk, xFormat: n0 });
      bars(C1, [inn], ["--warm"]);
      C1.path([0.4, W + 0.6], [n.ss, n.ss], css("--bad"), 1.5, [5, 4]); C1.path(wk, r.gross, css("--ink"), 2, [2, 3]); C1.path(wk, r.stock, css("--good"), 2.6); wk.forEach((t, i) => C1.dot(t, r.stock[i], 3, css("--good")));
      const lo = Math.min(...r.stock), at = r.stock.indexOf(lo) + 1;
      $("#c1Cap").innerHTML = `<b>${n.name}.</b> ${sel === "C" ? "Going out is what the three regions need shipped that week." : "Going out is the sales forecast."} Coming in is stock in transit plus planned arrivals. Lowest stock: ${n0(lo)} in week ${at}. End of week ${W}: ${n0(r.stock[W - 1])}.${r.late ? ` The plan counts on ${n0(r.late)} late packs arriving in time. If they can't be rushed, stock will be lower.` : ""}`;
    }
    function hubChart() {
      const a = s.dcs.map((d) => R[d.id].ship.map((v, i) => v + (i === 0 ? R[d.id].late : 0))), tot = wk.map((_, i) => a[0][i] + a[1][i] + a[2][i]), last = W - Math.max(...s.dcs.map((d) => d.lt));
      C2.resize(); C2.x = [0.4, W + 0.6]; C2.y = [0, Math.max(10, ...tot) * 1.15]; C2.clear(); C2.axes({ xLabel: "week it leaves", xTicks: wk, xFormat: n0 }); beyond(C2, last); bars(C2, a, s.dcs.map((d) => COL[d.id]));
      const f = wk.map((_, i) => sum(s.dcs.map((d) => d.fc[i])));
      $("#c2Cap").innerHTML = `Total ${n0(sum(tot))} packs, against a sales forecast of ${n0(sum(f))} over the same weeks. The rest comes from stock and transit. Late shipments are shown in week 1.${last < W ? " In the grey weeks the plan is incomplete, because it would need a forecast beyond week 12." : ""}`;
    }
    function whatIf() {
      const d = sel === "C" ? s.dcs[0] : site(), base = R[d.id], a = playOut(d, base, k, false), b = playOut(d, base, k, true), mx = Math.max(10, ...base.stock, ...a.stock, ...b.stock);
      C3.resize(); C3.x = [0.4, W + 0.6]; C3.y = [Math.min(0, ...base.stock), mx * 1.12]; C3.clear(); C3.axes({ xLabel: "week", xTicks: wk, xFormat: n0, yLabel: `stock, ${d.name}` });
      C3.path(wk, base.stock, css("--muted"), 2, [5, 4]); C3.path(wk, a.stock, css("--bad"), 2.4); C3.path(wk, b.stock, css("--good"), 2.6);
      const p = Math.round((k - 1) * 100);
      $("#c3Cap").innerHTML = `${d.name}, with real sales ${p === 0 ? "exactly on forecast" : `${Math.abs(p)}% ${p > 0 ? "above" : "below"} forecast every week`}. Never updated: ${n0(a.lost)} lost sales, ${n0(a.stock[W - 1])} left at the end. Run again every week: ${n0(b.lost)} lost sales, ${n0(b.stock[W - 1])} left. The weekly run sees the true stock and reacts, but it keeps the old forecast, and late shipments arrive late here.`;
    }
    function table() {
      const n = site(), r = R[sel], c = (v, st = "") => `<td style="padding:3px 6px;${st}">${v}</td>`, f = (v) => (Math.abs(v) < 1e-9 ? "" : n0(v));
      const row = (name, a, first = "", st = () => "") => `<tr style="text-align:right;border-top:1px solid var(--line)"><th scope="row" style="padding:3px 6px;text-align:left;font:500 .8rem var(--font-body);white-space:nowrap">${name}</th>${c(first)}${a.map((v, i) => c(f(v), st(v, i))).join("")}</tr>`;
      const t = r.net.findIndex((v) => v > 0), prev = t > 0 ? r.stock[t - 1] : n.oh - r.lateIn;
      $("#tbl").innerHTML = `<table style="border-collapse:collapse;font:.8rem var(--font-mono);width:100%;min-width:680px"><thead><tr style="color:var(--muted);text-align:right"><th style="padding:3px 6px;text-align:left">${n.name}, week</th><th style="padding:3px 6px">now</th>${wk.map((i) => `<th style="padding:3px 6px">${i}</th>`).join("")}</tr></thead><tbody>
        ${row(sel === "C" ? "Regions need shipped" : "Sales forecast", r.gross, r.lateIn ? `<span style="color:var(--bad)">${n0(r.lateIn)} late</span>` : "")}${row("Already in transit", r.sr)}${row("Net requirement", r.net)}${row("Planned arrivals", r.arr, "", (v) => (v ? "color:var(--warm);font-weight:600" : ""))}
        ${row("<b>Projected stock</b>", r.stock, n0(n.oh), (v) => (v < n.ss - 1e-9 ? "color:var(--bad)" : "color:var(--good);font-weight:600"))}${row(sel === "C" ? "<b>Orders on the plant</b>" : "<b>Planned shipments</b>", r.ship, r.late ? `<b style="color:var(--bad)">${n0(r.late)} late</b>` : "", (v) => (v ? "color:var(--accent);font-weight:600" : ""))}</tbody></table>` +
        (t >= 0 ? `<p class="hint" style="margin:8px 0 0">Worked, week ${t + 1}: ${n0(prev)} in stock + ${n0(r.sr[t])} in transit − ${n0(r.gross[t])} going out = ${n0(prev + r.sr[t] - r.gross[t])}. That is ${n0(r.net[t])} short of the safety stock of ${n0(n.ss)}. Rounded up to a multiple of ${n0(n.mult)}: ${n0(r.arr[t])} must arrive in week ${t + 1}, so with a ${n.lt}-week lead time it leaves ${t - n.lt >= 0 ? `in week ${t + 1 - n.lt}` : "before week 1: <b style=\"color:var(--bad)\">late</b>"}.</p>` : `<p class="hint" style="margin:8px 0 0">No shipment needed: stock stays above the safety level for all ${W} weeks.</p>`);
    }
    function readouts() {
      const n = site(), r = R[sel], avg = sum(r.gross) / W, end = r.stock[W - 1];
      $("#ro").innerHTML = [[sel === "C" ? "Regions need" : "Sales forecast", n0(sum(r.gross) + r.lateIn)], ["Planned arrivals", n0(sum(r.arr))], ["Average stock", n0(sum(r.stock) / W)], ["Weeks of cover at the end", avg > 0 ? fmt(end / avg, 1) : "–"], ["Late", r.late ? `<span class="pill bad">${n0(r.late)}</span>` : `<span class="pill ok">none</span>`]].map(([a, b]) => `<div class="ro"><b>${a}</b><span class="num">${b}</span></div>`).join("");
      $("#ohV").textContent = n0(n.oh); $("#ssV").textContent = n0(n.ss); $("#ltV").textContent = n.lt; $("#muV").textContent = n0(n.mult); $("#kV").textContent = `${k >= 1 ? "+" : "−"}${Math.abs(Math.round((k - 1) * 100))}%`;
    }
    function controls() { const n = site(); $("#site").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.i === sel)); $("#oh").value = n.oh; $("#ss").value = n.ss; $("#lt").value = n.lt; $("#mu").value = n.mult; }
    function inputs() {
      $("#fc").innerHTML = `<thead><tr style="color:var(--muted)"><th style="text-align:left;padding:2px 6px">week</th>${wk.map((i) => `<th style="padding:2px">${i}</th>`).join("")}</tr></thead><tbody>${s.dcs.map((d, j) => `<tr><th scope="row" style="text-align:left;padding:2px 6px;white-space:nowrap;font:500 .82rem var(--font-body)"><span class="sw" style="background:var(${COL[d.id]})"></span>${d.name}</th>${d.fc.map((v, t) => `<td style="padding:2px"><input type="number" inputmode="numeric" min="0" max="9999" value="${v}" data-d="${j}" data-t="${t}" aria-label="${d.name} forecast week ${t + 1}" style="width:100%;min-width:42px;text-align:center;font:.8rem var(--font-mono);padding:5px 1px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)"></td>`).join("")}</tr>`).join("")}</tbody>`;
    }
    function draw() { R = plan(s); Lab.drp.current = R.C.ship.map((v, i) => v + (i === 0 ? R.C.late : 0)); network(); siteChart(); table(); hubChart(); whatIf(); readouts(); }
    const pick = (id) => { sel = id; controls(); draw(); };
    inputs(); controls();
    $("#fc").addEventListener("input", (e) => { const { d, t } = e.target.dataset; if (d === undefined) return; s.dcs[+d].fc[+t] = Math.max(0, +e.target.value || 0); draw(); });
    $("#fc").addEventListener("paste", (e) => {
      const { d, t } = e.target.dataset; if (d === undefined) return;
      const rows = (e.clipboardData || window.clipboardData).getData("text").replace(/\s+$/, "").split(/\r?\n/).map((l) => l.split("\t")); if (rows.length === 1 && rows[0].length === 1) return;
      e.preventDefault(); rows.forEach((l, i) => l.forEach((v, j) => { const D = s.dcs[+d + i], x = parseFloat(v.replace(/[,\s]/g, "")); if (D && +t + j < W && isFinite(x)) { D.fc[+t + j] = Math.max(0, x); $(`input[data-d="${+d + i}"][data-t="${+t + j}"]`).value = D.fc[+t + j]; } })); draw();
    });
    $("#site").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) pick(b.dataset.i); });
    $("#net").addEventListener("click", (e) => { const b = $("#net").getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, h = boxes.find(([, a, c, w, q]) => x >= a && x <= a + w && y >= c && y <= c + q); if (h) pick(h[0]); });
    [["oh", "oh"], ["ss", "ss"], ["lt", "lt"], ["mu", "mult"]].forEach(([id, f]) => $("#" + id).addEventListener("input", () => { site()[f] = +$("#" + id).value; draw(); }));
    $("#k").addEventListener("input", () => { k = 1 + +$("#k").value / 100; draw(); });
    $("#reset").addEventListener("click", () => { s = Lab.drp.defaults(); sel = "N"; k = 1.2; $("#k").value = 20; inputs(); controls(); draw(); });
    draw();
    return watch(["#net", "#c1", "#c2", "#c3"].map($), draw);
  },
});
