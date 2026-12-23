Lab.register({
  id: "available-to-promise",
  group: "Supply chain",
  title: "Available-to-promise: what date can you give the customer?",
  blurb: "A customer wants 60 packs in week 3. Stock says yes, but some of it is already promised. Work out what is truly free, week by week, give a date you can keep, and see what a careless promise breaks.",
  lede: "Available-to-promise (ATP) is the part of current stock and planned supply that no customer has claimed yet. It is what sales should look at before promising a date. Stock on the shelf isn't the same thing: some of it is needed for orders already booked for later weeks, before the next batch arrives.",
  quiz: [
    ["You have 80 in stock. Orders are booked for 30 this week and 40 next week. The next batch arrives in week 3. How many can you promise for this week?", "80 − 30 − 40 = 10. The 40 for next week has to come out of today's stock too, because nothing arrives before then."],
    ["Does the forecast count in ATP?", "Not in the basic version. ATP uses only firm supply and booked orders. The forecast decides what gets made. ATP then tracks how much of that is still unsold."],
    ["Why can an order for next month use up what looks free this week?", "If the supply arriving before next month isn't enough for that order, the rest must be saved from earlier supply. ATP looks ahead and keeps it back."],
    ["What is capable-to-promise (CTP)?", "It goes one step further. If ATP says no, CTP checks whether there is capacity and material to make more in time, and promises from that."],
    ["Orders are taken first come, first served, and a small customer has booked most of the free stock. What could you have done?", "Allocated ATP: reserve part of the supply for key customers or channels before orders arrive, and release what they don't use."],
  ],
  diy: {
    intro: "Weeks 1–8 across C to J. B2 = stock on hand. Row 3 = planned supply (from the master schedule), row 4 = booked orders. Leave column K empty.",
    steps: [
      ["Supply so far, minus orders so far.", "C5: =$B$2+SUM($C3:C3)-SUM($C4:C4)"],
      ["What is free up to each week: the lowest value of row 5 from this week onward. Looking ahead protects orders already booked for later.", "C6: =MAX(0, MIN(C5:$J5))"],
      ["What becomes newly free in each week (the usual 'ATP' row).", "C7: =C6      D7: =D6-C6"],
      ["First week in which an order fits. B11 = units wanted, B12 = week wanted. It works because row 6 never goes down.", "=IF(MAX(C6:J6)<B11, \"not in 8 weeks\", MAX(B12, COUNTIF(C6:J6,\"<\"&B11)+1))"],
      ["Expected stock for the planner, who does count the forecast (row 8): use the larger of forecast and orders.", "C9: =B9+C3-MAX(C8,C4)      (B9 = B2)"],
    ],
  },
  deeper: [
    ["Available-to-promise — Wikipedia", "https://en.wikipedia.org/wiki/Available-to-promise", "push-based and pull-based versions"],
    ["Delivery dates with ATP calculations — Microsoft Learn", "https://learn.microsoft.com/en-us/dynamics365/supply-chain/sales-marketing/delivery-dates-available-promise-calculations", "the exact rule in a real system, with the look-ahead"],
    ["Pibernik (2005), Advanced available-to-promise: classification, selected methods and requirements, International Journal of Production Economics", "https://doi.org/10.1016/j.ijpe.2004.06.023", "an overview of the smarter versions"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="12" width="44" height="42" rx="4"/><path d="M8 24 H52 M20 6 V16 M40 6 V16"/><path d="M20 38 L28 46 L42 31"/><path d="M62 54 V34 M74 54 V22 M86 54 V12" stroke-width="7" stroke-opacity=".5"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch } = Lab, $ = (s) => root.querySelector(s), n0 = (v) => fmt(v, 0), W = 8, wk = Array.from({ length: W }, (_, i) => i + 1);
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const start = () => ({ oh: 90, mps: [0, 0, 120, 0, 0, 120, 0, 120], ord: [40, 25, 45, 30, 20, 35, 10, 0], fc: [40, 40, 40, 40, 45, 45, 45, 45], log: [] });
    let s = start(), q = 60, w0 = 2;
    root.innerHTML = Lab.page(this, {
      figure: `
        <div class="plot" id="ans" style="padding:16px" aria-live="polite"></div>
        <figure class="plot"><div style="padding:4px 6px 0">${h4("How much can still be promised, up to each week")}</div><canvas id="c" style="height:260px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="Units free to promise by week, compared with stock left on the shelf"></canvas><div class="legend"><span><i style="background:var(--accent);height:10px"></i>Free to promise (ATP)</span><span><i style="background:var(--muted)"></i>Stock after booked orders</span><span><i style="background:var(--warm)"></i>This request</span></div><figcaption id="cC"></figcaption></figure>
        <div class="plot" style="padding:14px;overflow-x:auto">${h4("The plan (edit the boxes)")}<table id="tb" style="border-collapse:collapse;font:.82rem var(--font-mono);min-width:560px;width:100%"></table></div>
        <figure class="plot"><div style="padding:4px 6px 0">${h4("What if sales just said yes?")}</div><canvas id="n" style="height:210px;aspect-ratio:auto;touch-action:pan-y" role="img" aria-label="Stock by week if the request is accepted on the wanted date"></canvas><div class="legend"><span><i style="background:var(--good)"></i>Promise from ATP</span><span><i style="background:var(--bad)"></i>Yes to the wanted week</span></div><figcaption id="nC"></figcaption></figure>`,
      panel: `
        <h4 style="margin:0">A customer calls</h4>
        <div class="ctrl"><label for="q">Wants <output id="qV"></output></label><input type="range" id="q" min="5" max="300" step="5" value="60"></div>
        <div class="ctrl"><label for="w">In week <output id="wV"></output></label><input type="range" id="w" min="1" max="${W}" step="1" value="2"></div>
        <div class="ctrl"><label for="oh">Stock on hand <output id="ohV"></output></label><input type="range" id="oh" min="0" max="300" step="5" value="90"></div>
        <div class="btns"><button class="btn primary" id="book" type="button">Book it on the ATP date</button><button class="btn" id="split" type="button">Book it in two parts</button><button class="btn" id="reset" type="button">Reset</button></div>
        <div class="readouts" id="ro"></div>
        <div id="log" class="hint"></div>`,
      notes: `
        <section>
          <h2>The calculation</h2>
          <ol>
            <li>Add up supply so far: stock on hand plus every planned batch up to that week.</li>
            <li>Take off all orders booked up to that week. That is the stock left over.</li>
            <li>Look ahead. If the leftover gets smaller in a later week, that smaller number is all you can give away now.</li>
          </ol>
          <div class="eq">free(t) = max(0, lowest of [supply up to s − orders up to s], for every week s from t onward)</div>
          <p>A request for Q units in week t fits if free(t) ≥ Q. If not, move to the first later week where it does.</p>
        </section>
        <section>
          <h2>Three ways to answer a customer</h2>
          <ul>
            <li><b>From stock on the shelf.</b> Fast, and wrong as soon as part of the stock is spoken for.</li>
            <li><b>ATP.</b> From stock and planned supply that is still free.</li>
            <li><b>CTP (capable-to-promise).</b> If ATP says no, check parts and machine time for an extra batch. It needs <a href="#mrp-bom">MRP</a> and capacity data that can be trusted.</li>
          </ul>
        </section>
        <section>
          <h2>Where the numbers come from</h2>
          <p>Supply is the master schedule, driven by the forecast through <a href="#drp">DRP</a>. As orders arrive they use up the forecast. The planner counts the larger of the two each week, so an order isn't added on top of the forecast that expected it.</p>
          <p>When ATP is short for everyone, somebody must choose who gets what: <a href="#shortage-allocation">shortage allocation</a>. The bigger picture is in <a href="#planning-systems">how planning systems fit together</a>.</p>
        </section>
        <section>
          <h2>Good to know</h2>
          <ul>
            <li><b>Inside the frozen zone</b> supply can't change, so ATP is all there is. Beyond it you can also change the plan.</li>
            <li><b>A late batch breaks promises.</b> ATP trusts the schedule. If batches often slip, add some days before promising.</li>
            <li><b>Stock records must be right.</b> Phantom stock gets promised like real stock: see <a href="#cycle-counting">stock record accuracy</a>.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ul>
            <li>Ask for 25 in week 1, then for 30. The shelf holds 90 and only 40 are due out this week. Why is the limit 25?</li>
            <li>Book the order, then ask for the same again. The date moves out as supply is claimed.</li>
            <li>Change the week 3 batch from 120 to 60. See which weeks lose, and which don't.</li>
            <li>Put a large order in week 8 and watch free stock disappear in earlier weeks.</li>
          </ul>
        </section>`,
    });
    const C = new Plot($("#c"), { pad: { l: 42, b: 36 } }), N = new Plot($("#n"), { pad: { l: 42, b: 36 } });
    const left = (ord) => { let x = s.oh; return wk.map((_, i) => (x += s.mps[i] - ord[i])); };
    const free = (l) => l.map((_, i) => Math.max(0, Math.min(...l.slice(i))));
    const calc = () => { const l = left(s.ord), a = free(l), hit = a.findIndex((v, i) => i >= w0 - 1 && v >= q), now = Math.min(q, a[w0 - 1]); return { l, a, hit, now }; };
    const pile = (i) => s.oh + s.mps.slice(0, i + 1).reduce((a, b) => a + b, 0) - s.ord.slice(0, i + 1).reduce((a, b) => a + b, 0);
    let R;
    function draw() {
      R = calc(); const { l, a, hit, now } = R;
      $("#qV").textContent = `${q} packs`; $("#wV").textContent = w0; $("#ohV").textContent = n0(s.oh);
      const ok = hit === w0 - 1, never = hit < 0;
      $("#ans").innerHTML = `${h4(`Can we ship ${q} packs in week ${w0}?`)}<p style="margin:0;font:700 1.5rem/1.2 var(--font-display);color:var(--${ok ? "good" : never ? "bad" : "warm"})">${ok ? `Yes, all ${q} in week ${w0}.` : never ? `Not within ${W} weeks.` : `Not all of it. All ${q} from week ${hit + 1}.`}</p><p style="margin:6px 0 0">${ok ? `${n0(a[w0 - 1])} are free by then, so ${n0(a[w0 - 1] - q)} remain to promise.` : `Only ${n0(a[w0 - 1])} are free by week ${w0}.${now > 0 && !never ? ` Or in two parts: ${n0(now)} in week ${w0} and ${n0(q - now)} in week ${hit + 1}.` : ""}`}</p>`;
      const mx = Math.max(10, ...l, ...a, q) * 1.12, g = C.ctx; C.resize(); C.x = [0.4, W + 0.6]; C.y = [Math.min(0, ...l) * 1.1, mx]; C.clear(); C.axes({ xTicks: wk, xLabel: "week", xFormat: n0 });
      const bw = (C.sx(2) - C.sx(1)) * 0.6; wk.forEach((t, i) => { g.fillStyle = css(i === hit ? "--good" : "--accent"); g.globalAlpha = 0.7; g.fillRect(C.sx(t) - bw / 2, C.sy(a[i]), bw, C.sy(0) - C.sy(a[i])); g.globalAlpha = 1; g.fillStyle = css("--ink"); g.font = `600 11px ${css("--font-mono")}`; g.textAlign = "center"; g.textBaseline = "bottom"; g.fillText(n0(a[i]), C.sx(t), C.sy(0) - 3); });
      C.path(wk, l, css("--muted"), 2, [5, 4]); wk.forEach((t, i) => C.dot(t, l[i], 2.6, css("--muted"))); C.path([w0 - 0.4, W + 0.6], [q, q], css("--warm"), 2.4);
      const gap = wk.findIndex((_, i) => l[i] - a[i] > 0.5);
      $("#cC").innerHTML = `The orange line is the request: it fits where a bar reaches it${hit >= 0 ? " (green)" : ""}. ${gap >= 0 ? `In week ${gap + 1} there are ${n0(l[gap])} left after that week's orders, but only ${n0(a[gap])} are free. The rest is needed for later orders before the next batch.` : "Right now nothing needs to be saved for later orders."}${Math.min(...l) < 0 ? ` <b style="color:var(--bad)">Existing orders are already short by ${n0(-Math.min(...l))}.</b>` : ""}`;
      const bad = left(s.ord.map((v, i) => v + (i === w0 - 1 ? q : 0))), good = never ? l : left(s.ord.map((v, i) => v + (i === hit ? q : 0)));
      const lo = Math.min(...bad); N.resize(); N.x = [0.4, W + 0.6]; N.y = [Math.min(0, lo, ...good) * 1.15 - 5, Math.max(10, ...bad, ...good) * 1.12]; N.clear(); N.axes({ xTicks: wk, xLabel: "week", xFormat: n0, yLabel: "stock left" });
      if (N.y[0] < 0) { const G = N.ctx; G.fillStyle = css("--bad"); G.globalAlpha = 0.08; G.fillRect(N.pad.l, N.sy(0), N.iw, N.h - N.pad.b - N.sy(0)); G.globalAlpha = 1; N.path(N.x, [0, 0], css("--ink"), 1); }
      N.path(wk, good, css("--good"), 4); N.path(wk, bad, css("--bad"), 2, [6, 4]); wk.forEach((t, i) => N.dot(t, bad[i], 3, css("--bad")));
      const f = bad.findIndex((v) => v < -0.5);
      $("#nC").textContent = ok ? "Both are the same here: the wanted week is safe." : f >= 0 ? `Saying yes to week ${w0} leaves you ${n0(-bad[f])} short in week ${f + 1}. Someone's order won't ship in full${f + 1 > w0 ? ", and it will be a customer who booked earlier" : ""}.` : "";
      $("#ro").innerHTML = [["On the shelf now", n0(s.oh)], ["Free this week", n0(a[0])], [`Free over ${W} weeks`, n0(a[W - 1])], ["Booked orders", n0(s.ord.reduce((x, y) => x + y, 0))]].map(([k, v]) => `<div class="ro"><b>${k}</b><span class="num">${v}</span></div>`).join("");
      $("#book").disabled = never; $("#split").disabled = never || ok || now <= 0; ["book", "split"].forEach((i) => ($("#" + i).style.opacity = $("#" + i).disabled ? 0.45 : 1));
      $("#log").innerHTML = s.log.length ? `<b>Booked:</b> ${s.log.join("; ")}` : "";
      wk.forEach((_, i) => { $(`#a${i}`).textContent = n0(a[i]); $(`#d${i}`).textContent = n0(i ? a[i] - a[i - 1] : a[0]); });
      let p = s.oh; wk.forEach((_, i) => { p += s.mps[i] - Math.max(s.fc[i], s.ord[i]); const e = $(`#p${i}`); e.textContent = n0(p); e.style.color = p < 0 ? "var(--bad)" : ""; });
    }
    function table() {
      const th = (t) => `<th scope="row" style="text-align:left;padding:3px 8px 3px 0;font:500 .82rem var(--font-body);white-space:nowrap">${t}</th>`;
      const inp = (k, t) => `<tr>${th(t)}${s[k].map((v, i) => `<td style="padding:2px"><input type="number" min="0" step="5" value="${v}" data-k="${k}" data-i="${i}" aria-label="${t} week ${i + 1}" style="width:100%;min-width:42px;text-align:center;font:.8rem var(--font-mono);padding:5px 1px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)"></td>`).join("")}</tr>`;
      const out = (id, t, st = "") => `<tr style="text-align:center;${st}">${th(t)}${wk.map((_, i) => `<td id="${id}${i}" style="padding:5px 2px"></td>`).join("")}</tr>`;
      $("#tb").innerHTML = `<thead><tr style="color:var(--muted)">${th("week").replace("scope=\"row\"", "")}${wk.map((t) => `<th style="padding:2px">${t}</th>`).join("")}</tr></thead><tbody>${inp("mps", "Planned supply")}${inp("ord", "Booked orders")}${out("d", "ATP: newly free", "border-top:1px solid var(--line)")}${out("a", "<b>ATP: free so far</b>", "color:var(--accent);font-weight:600")}${inp("fc", "Sales forecast")}${out("p", "Planner's expected stock", "color:var(--muted)")}</tbody>`;
    }
    const add = (i, n) => { s.ord[i] += n; s.log.push(`${n0(n)} in week ${i + 1}`); };
    table(); draw();
    $("#tb").addEventListener("input", (e) => { const { k, i } = e.target.dataset; if (k) { s[k][+i] = Math.max(0, +e.target.value || 0); draw(); } });
    $("#q").addEventListener("input", () => { q = +$("#q").value; draw(); }); $("#w").addEventListener("input", () => { w0 = +$("#w").value; draw(); }); $("#oh").addEventListener("input", () => { s.oh = +$("#oh").value; draw(); });
    $("#book").addEventListener("click", () => { if (R.hit >= 0) { add(R.hit, q); table(); draw(); } });
    $("#split").addEventListener("click", () => { if (R.hit >= 0 && R.now > 0) { const { hit, now } = R; add(w0 - 1, now); if (q > now) add(hit, q - now); table(); draw(); } });
    $("#reset").addEventListener("click", () => { s = start(); q = 60; w0 = 2; $("#q").value = 60; $("#w").value = 2; $("#oh").value = 90; table(); draw(); });
    return watch([$("#c"), $("#n")], draw);
  },
});
