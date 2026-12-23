Lab.register({
  id: "cycle-counting",
  group: "Supply chain",
  title: "Stock record accuracy and cycle counting",
  blurb: "The system says 40 in stock, the shelf is empty, and so nothing gets ordered. See how a tiny unseen loss can stop replenishment altogether, and what counting a little every day does about it.",
  lede: "Every planning system starts from stock on hand, and that number is often wrong: theft, breakage, mis-scans, goods in the wrong place. Small errors add up in one direction, until the record shows stock that isn't there. This is called phantom stock. Cycle counting checks a few items every day, important ones more often, so errors are found before they do damage.",
  quiz: [
    ["Only 1% of stock goes missing unseen. Why can that lose far more than 1% of sales?", "The record drifts above the real stock. In the end the shelf is empty while the record still sits above the reorder point. No order is triggered and no sales are recorded, so the record never changes. The item stays out of stock until somebody counts."],
    ["A count finds +50 on one item and −50 on another. The total value matches the books. Is accuracy fine?", "No. Finance sees a zero difference, but both records are wrong: one item will be ordered too late, the other too early. Measure the share of records that are right, not the net difference."],
    ["Why count A items more often than C items?", "They move more, so errors build up faster, and each error costs more. But a cheap C part can still stop a production line, so no group should be skipped completely."],
    ["What is the cheapest moment to count an item?", "When there is little of it: just before a delivery, or when the shelf looks empty. Counting zero takes seconds and catches phantom stock directly."],
    ["Could you just hold more safety stock instead?", "It delays the problem and costs money every day. The gap keeps growing, so any fixed buffer is used up in the end. Counting, or fixing the cause, resets it."],
  ],
  diy: {
    intro: "A count sheet: one row per item from row 2. A = item, B = quantity in the system, C = quantity counted, D = allowed difference (for example 0 for expensive items, 2% for screws), E = unit cost.",
    steps: [
      ["Is this record right?", "F2: =IF(ABS(C2-B2)<=D2*B2, 1, 0)"],
      ["Record accuracy: the share of records that are right.", "=AVERAGE(F2:F200)"],
      ["Net difference in money. It can look perfect while many records are wrong.", "=SUMPRODUCT(C2:C200-B2:B200, E2:E200)"],
      ["Absolute difference in money: errors don't cancel out.", "=SUMPRODUCT(ABS(C2:C200-B2:B200), E2:E200)"],
      ["Counting plan: counts needed per working day.", "=(A_items*A_times + B_items*B_times + C_items*C_times)/250"],
      ["Phantom stock suspects: record above zero, but no sales for much longer than normal. G = days since last sale, H = average sales per day.", "=IF(AND(B2>0, G2*H2>5), \"count me\", \"\")   (5 or more sales were expected and none came)"],
    ],
  },
  deeper: [
    ["Cycle count — Wikipedia", "https://en.wikipedia.org/wiki/Cycle_count", "ways to choose what to count and when"],
    ["DeHoratius & Raman (2008), Inventory record inaccuracy: an empirical analysis, Management Science 54(4)", "https://doi.org/10.1287/mnsc.1070.0789", "how many records are wrong in a real retailer"],
    ["Kang & Gershwin (2005), Information inaccuracy in inventory systems: stock loss and stockout, IIE Transactions 37(9)", "https://doi.org/10.1080/07408170590969861", "the study behind the simulation on this page"],
    ["Free version of Kang & Gershwin — MIT OpenCourseWare", "https://dspace.mit.edu/bitstream/handle/1721.1/74618/2-854-fall-2004/contents/lecture-notes/kang_gershwin_04.pdf", "2004 draft, with all charts"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 10 L22 26 L22 14 L38 30 L38 18 L54 34 L90 34" stroke-dasharray="4 3"/><path d="M6 16 L22 36 L22 24 L38 44 L38 32 L54 54 L90 54"/><path d="M72 38 V50 M68 42 L72 37 L76 42 M68 46 L72 51 L76 46"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab, $ = (s) => root.querySelector(s), n0 = (v) => fmt(v, 0);
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const key = (c, t) => `<span><i style="background:var(--${c})"></i>${t}</span>`;
    const inpS = "width:100%;min-width:52px;text-align:center;font:.82rem var(--font-mono);padding:5px 2px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)";
    const DAYS = 365, MU = 10, LT = 5, Q = 100, RUNS = 60;
    const FREQ = [[0, "Never"], [365, "Once a year"], [180, "Every 6 months"], [90, "Every 3 months"], [30, "Every month"], [7, "Every week"]];
    const items0 = () => [["Soap bar", 420, 380, 2], ["Label roll", 60, 60, 5], ["Cream base", 85, 125, 2], ["Carton", 900, 904, 1], ["Empty tube", 310, 310, 2], ["Gift pack", 48, 45, 12], ["Ribbon", 200, 215, 1], ["Tissue", 150, 150, 1]];
    let items = items0(), groups = [["A", 200, 12], ["B", 500, 4], ["C", 1800, 1]], demo, many;
    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot"><div style="padding:4px 6px 0">${h4("One item for a year: what the system believes, and what is there")}</div><canvas id="c" style="height:280px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="System record and real stock over a year"></canvas><div class="legend">${key("violet", "System record")}${key("good", "Really on the shelf")}${key("muted", "Reorder point")}<span><i style="background:var(--bad);height:10px;opacity:.3"></i>Shelf empty, system says stock</span></div><figcaption id="cC"></figcaption></figure>
        <figure class="plot"><div style="padding:4px 6px 0">${h4("Which fix works? (average of 60 years)")}</div><canvas id="f" style="height:236px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="Demand served under different counting habits"></canvas><figcaption id="fC"></figcaption></figure>
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("A count sheet: eight items checked today (edit)")}<table id="sheet" style="border-collapse:collapse;font:.82rem var(--font-mono);min-width:440px;width:100%"></table><div id="acc" aria-live="polite" style="margin-top:10px"></div></div>
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("How many counts a day? (edit)")}<table id="plan" style="border-collapse:collapse;font:.82rem var(--font-mono);min-width:360px;width:100%"></table><div id="planR" aria-live="polite" style="margin-top:10px"></div></div>`,
      panel: `
        <div class="ctrl"><label for="loss">Stock lost unseen, % of sales <output id="lossV"></output></label><input type="range" id="loss" min="0" max="5" step="0.25" value="4"></div>
        <div class="ctrl"><label for="cnt">Someone counts this item <output id="cntV"></output></label><input type="range" id="cnt" min="0" max="${FREQ.length - 1}" step="1" value="0"></div>
        <label class="check"><input type="checkbox" id="zero"> Check at once when the shelf is empty</label>
        <div class="ctrl"><label for="ss">Safety stock <output id="ssV"></output></label><input type="range" id="ss" min="0" max="120" step="5" value="25"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="new" type="button">Another year</button><button class="btn" id="reset" type="button">Reset</button></div>`,
      notes: `
        <section>
          <h2>How phantom stock forms</h2>
          <ol>
            <li>A unit disappears without a scan. The shelf drops by one, the record doesn't.</li>
            <li>Every loss widens the gap in the same direction.</li>
            <li>Once the gap is bigger than the reorder point, the shelf runs empty while the record is still above it.</li>
            <li>No order goes out. Nothing sells, so the record stays where it is. The system sees an item with plenty of stock that nobody wants.</li>
          </ol>
          <p>The model: about ${MU} sales a day, orders of ${Q}, ${LT} days of lead time, and an order whenever the <b>record</b> plus stock on order falls to the reorder point (${MU * LT} + safety stock). A count sets the record to the truth.</p>
        </section>
        <section>
          <h2>What the studies found</h2>
          <ul>
            <li>In 37 stores of one retailer, 65% of nearly 370,000 stock records were wrong (DeHoratius & Raman).</li>
            <li>In simulations by Kang & Gershwin, losing 1% of demand unseen left 17% of demand unserved when nobody corrected the record. Leaner systems suffered more.</li>
          </ul>
          <p>The size of the effect depends on the set-up, so expect different numbers here. That paper also quotes an estimate of about 1% of sales lost unseen in shops. This page starts at 4% so the whole story fits in one year. At lower rates it takes longer.</p>
        </section>
        <section>
          <h2>Counting everything once, or a little every day?</h2>
          <ul>
            <li><b>Full yearly count:</b> simple, and often wanted by auditors. The site stops, people rush, and errors live for up to a year.</li>
            <li><b>Cycle counting:</b> no shutdown, trained counters, and causes can be traced while they're fresh. It needs discipline, and nobody moving the goods during the count.</li>
          </ul>
          <p>Ways to choose what to count: by value and movement (<a href="#abc-xyz">ABC</a>), when stock is low or zero, or when something looks odd, such as a good seller with no sales this week.</p>
        </section>
        <section>
          <h2>Counting finds errors. It doesn't stop them.</h2>
          <p>Write down a cause for every difference, then rank them (<a href="#pareto">Pareto analysis</a>). A few usually explain most: receiving mistakes, unrecorded scrap, wrong units, mislabelled locations.</p>
          <p>Wrong records hit <a href="#drp">DRP</a> and <a href="#mrp-bom">MRP</a> hardest, since every later week builds on the first number. They also turn into broken promises through <a href="#available-to-promise">ATP</a>.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Leave the counting on Never and move the loss from 1% to 4%. The red bands widen until the purple line goes flat: the item is frozen.</li>
            <li>Raise safety stock to 120. The freeze moves back or out of this year, but you now hold that stock every day.</li>
            <li>Tick the empty-shelf check. One quick look per stockout rescues most of the sales.</li>
            <li>In the count sheet, soap is 40 short and cream base is 40 over. Compare the net difference with the accuracy.</li>
          </ul>
        </section>`,
    });
    let seed = 11;
    const pois = (r, l) => { const e = Math.exp(-l); let k = 0, p = 1; do { k++; p *= r(); } while (p > e); return k - 1; };
    function year(sd, o, keep) {
      const r = rng(sd), pipe = new Array(DAYS + LT + 1).fill(0), R = MU * LT + o.ss, off = o.every ? 1 + Math.floor(o.every / 2) : 0; let real = Q + o.ss, rec = real, oo = 0, sold = 0, dem = 0, lost = 0, stk = 0, ghost = 0, counts = 0; const tr = [];
      for (let t = 0; t < DAYS; t++) {
        real += pipe[t]; rec += pipe[t]; oo -= pipe[t];
        const d = pois(r, MU), gone = pois(r, (MU * o.loss) / 100), s = Math.min(real, d); real -= s; rec -= s; dem += d; sold += s;
        const g = Math.min(real, gone); real -= g; lost += g;
        let c = 0; if (o.every && t % o.every === (off % o.every)) c = 1; if (o.zero && real === 0 && rec > 0) c = 1; if (c) { rec = real; counts++; }
        if (real === 0 && rec > 0) ghost++;
        if (rec + oo <= R) { const q = Q * Math.ceil((R - rec - oo + 1) / Q); pipe[t + LT] += q; oo += q; }
        stk += real; if (keep) tr.push([rec, real, c]);
      }
      return { fill: sold / dem, miss: dem - sold, lost, stk: stk / DAYS, ghost, counts, tr };
    }
    const avg = (o) => { let f = 0, s = 0, c = 0; for (let i = 0; i < RUNS; i++) { const y = year(100 + i, o); f += y.fill; s += y.stk; c += y.counts; } return { fill: f / RUNS, stk: s / RUNS, counts: c / RUNS }; };
    const opt = () => ({ loss: +$("#loss").value, every: FREQ[+$("#cnt").value][0], zero: $("#zero").checked, ss: +$("#ss").value });
    const C = new Plot($("#c"), { pad: { l: 42, b: 36 } }), F = new Plot($("#f"), { pad: { l: 116, r: 52, t: 6, b: 34 } });
    function compute() {
      const o = opt(); demo = year(seed, o, true);
      many = [["Never count", 0, false], ["Once a year", 365, false], ["Every 3 months", 90, false], ["Every month", 30, false], ["Empty-shelf check", 0, true], ["Your settings", o.every, o.zero]].map(([n, every, zero]) => [n, avg({ ...o, every, zero })]);
    }
    function draw() {
      const o = opt(), R = MU * LT + o.ss, tr = demo.tr, xs = tr.map((_, i) => i), g = C.ctx;
      $("#lossV").textContent = `${o.loss}%`; $("#cntV").textContent = FREQ[+$("#cnt").value][1].toLowerCase(); $("#ssV").textContent = o.ss;
      C.resize(); C.x = [0, DAYS]; C.y = [0, Math.max(...tr.map((v) => Math.max(v[0], v[1]))) * 1.08]; C.clear(); C.axes({ xLabel: "day" });
      g.fillStyle = css("--bad"); g.globalAlpha = 0.22; tr.forEach((v, i) => { if (v[1] === 0 && v[0] > 0) g.fillRect(C.sx(i), C.pad.t, C.iw / DAYS + 0.6, C.ih); }); g.globalAlpha = 1;
      C.path([0, DAYS], [R, R], css("--muted"), 1.4, [5, 4]); C.path(xs, tr.map((v) => v[1]), css("--good"), 1.6); C.path(xs, tr.map((v) => v[0]), css("--violet"), 1.8); tr.forEach((v, i) => { if (v[2]) C.dot(i, v[0], 3.6, css("--warm")); });
      const fr = tr.findIndex((v, i) => i > 20 && tr.slice(i, i + 15).length === 15 && tr.slice(i, i + 15).every((x) => x[1] === 0 && x[0] > 0));
      $("#cC").innerHTML = `${fr >= 0 ? `<b style="color:var(--bad)">Frozen from about day ${fr}:</b> the system shows ${n0(tr[fr][0])} units, above the reorder point of ${R}, so it never orders. ` : demo.ghost ? `The shelf was empty on ${demo.ghost} days while the system showed stock. ` : "The shelf never ran empty while the system showed stock. "}${demo.lost} units went missing unseen${demo.miss > 0 ? `, and ${n0(demo.miss)} sales were missed` : ""}.${demo.counts ? ` Orange dots: ${demo.counts} count${demo.counts > 1 ? "s" : ""}.` : ""}`;
      $("#ro").innerHTML = [["Demand served", `<span class="pill ${demo.fill > 0.97 ? "ok" : demo.fill > 0.9 ? "warn" : "bad"}">${fmt(demo.fill * 100, 1)}%</span>`], ["Units missing", n0(demo.lost)], ["Sales missed", n0(demo.miss)], ["Average real stock", n0(demo.stk)], ["Counts this year", demo.counts]].map(([k, v]) => `<div class="ro"><b>${k}</b><span class="num">${v}</span></div>`).join("");
      const G = F.ctx; F.resize(); F.x = [0, 100]; F.y = [0, many.length]; F.clear(); F.axes({ yTicks: [], xLabel: "% of demand served", xCount: 5 });
      many.forEach(([n, v], i) => { const h = F.ih / many.length, y = F.pad.t + i * h, me = i === many.length - 1; G.fillStyle = css(me ? "--warm" : "--accent"); G.globalAlpha = 0.8; G.fillRect(F.sx(0), y + h * 0.17, F.sx(v.fill * 100) - F.sx(0), h * 0.66); G.globalAlpha = 1; G.fillStyle = css("--ink"); G.textBaseline = "middle"; G.textAlign = "right"; G.font = `${me ? "600 " : ""}12px ${css("--font-body")}`; G.fillText(n, F.pad.l - 7, y + h / 2); G.textAlign = "left"; G.font = `600 11px ${css("--font-mono")}`; G.fillText(`${fmt(v.fill * 100, 1)}%`, F.sx(v.fill * 100) + 4, y + h / 2); });
      const z = many[4][1];
      $("#fC").textContent = o.loss === 0 ? "Without unseen losses the record is always right, and counting adds nothing." : `With ${o.loss}% lost unseen. The empty-shelf check takes about ${fmt(z.counts, 1)} looks a year, only when needed. A year here starts with a correct record, so 'never' would get worse in year two.`;
    }
    function sheet() {
      const th = (t) => `<th style="padding:3px 4px;font-weight:500">${t}</th>`;
      $("#sheet").innerHTML = `<thead><tr style="color:var(--muted)"><th style="text-align:left;font-weight:500">Item</th>${th("System")}${th("Counted")}${th("Cost $")}${th("Right?")}</tr></thead><tbody>${items.map(([n, a, b, c], i) => `<tr><th scope="row" style="text-align:left;padding:2px 6px 2px 0;font:500 .84rem var(--font-body)">${n}</th>${[a, b, c].map((v, j) => `<td style="padding:2px"><input type="number" min="0" value="${v}" data-i="${i}" data-j="${j + 1}" aria-label="${n} ${["system", "counted", "cost"][j]}" style="${inpS}"></td>`).join("")}<td id="r${i}" style="text-align:center"></td></tr>`).join("")}</tbody>`;
      $("#plan").innerHTML = `<thead><tr style="color:var(--muted)"><th style="text-align:left;font-weight:500">Group</th>${th("Items")}${th("Times a year")}${th("Counts a year")}</tr></thead><tbody>${groups.map(([n, a, b], i) => `<tr><th scope="row" style="text-align:left;font:500 .84rem var(--font-body)">${n}</th>${[a, b].map((v, j) => `<td style="padding:2px"><input type="number" min="0" value="${v}" data-g="${i}" data-j="${j + 1}" aria-label="${n} ${["items", "times a year"][j]}" style="${inpS}"></td>`).join("")}<td id="g${i}" style="text-align:center"></td></tr>`).join("")}</tbody>`;
    }
    function acc() {
      let ok = 0, net = 0, abs = 0; items.forEach(([, a, b, c], i) => { const r = Math.abs(b - a) <= 0.01 * a; ok += r; net += (b - a) * c; abs += Math.abs(b - a) * c; $(`#r${i}`).innerHTML = r ? `<span style="color:var(--good)">✓</span>` : `<span style="color:var(--bad)">✗ ${b > a ? "+" : "−"}${n0(Math.abs(b - a))}</span>`; });
      $("#acc").innerHTML = `<div class="readouts"><div class="ro"><b>Records right (within 1%)</b><span class="num">${ok} of ${items.length} = ${n0((ok / items.length) * 100)}%</span></div><div class="ro"><b>Net difference</b><span class="num">${net < 0 ? "−" : ""}$${n0(Math.abs(net))}</span></div><div class="ro"><b>Difference without cancelling out</b><span class="num">$${n0(abs)}</span></div></div>`;
      const c = groups.map(([, a, b]) => a * b), t = c.reduce((x, y) => x + y, 0); c.forEach((v, i) => ($(`#g${i}`).textContent = n0(v)));
      $("#planR").innerHTML = `<div class="readouts"><div class="ro"><b>Counts per working day (250 a year)</b><span class="num">${fmt(t / 250, 1)}</span></div><div class="ro"><b>Hours a day at 4 minutes each</b><span class="num">${fmt((t / 250) * 4 / 60, 1)}</span></div></div>`;
    }
    const redo = () => { compute(); draw(); };
    ["loss", "cnt", "zero", "ss"].forEach((id) => $("#" + id).addEventListener("input", redo));
    $("#new").addEventListener("click", () => { seed++; redo(); });
    $("#sheet").addEventListener("input", (e) => { const { i, j } = e.target.dataset; if (i) { items[+i][+j] = Math.max(0, +e.target.value || 0); acc(); } });
    $("#plan").addEventListener("input", (e) => { const { g, j } = e.target.dataset; if (g) { groups[+g][+j] = Math.max(0, +e.target.value || 0); acc(); } });
    $("#reset").addEventListener("click", () => { $("#loss").value = 4; $("#cnt").value = 0; $("#zero").checked = false; $("#ss").value = 25; seed = 11; items = items0(); groups = [["A", 200, 12], ["B", 500, 4], ["C", 1800, 1]]; sheet(); acc(); redo(); });
    sheet(); acc(); redo();
    return watch([$("#c"), $("#f")], draw);
  },
});
