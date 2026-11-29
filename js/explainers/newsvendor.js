Lab.register({
  id: "newsvendor",
  group: "Supply chain",
  title: "The newsvendor: how much to buy once",
  blurb: "One chance to buy a seasonal or perishable item. Too many and you mark down, too few and you miss sales. The critical ratio tells you exactly where to aim.",
  lede: "Some items are bought once for a season, a promotion or a day: Christmas stock, fresh bread, a fashion range, the morning papers. Demand is uncertain, and every unit you guess wrong costs something. Unsold units get marked down or thrown away. Missing units cost the margin you would have made. The best order isn't the forecast. It's the forecast pushed up or down depending on which mistake costs more.",
  quiz: [
    ["Price $10, cost $4, leftovers are worthless. What is the critical ratio, and do you order above or below the mean?", "Underage cost Cu = 10 − 4 = 6, overage cost Co = 4 − 0 = 4. Critical ratio = 6 / (6 + 4) = 0.6, so order at the 60th percentile of demand, a bit above the mean."],
    ["Same item, but leftovers can be sold off at $3. What changes?", "Co = 4 − 3 = 1, so the ratio is 6 / 7 = 0.857. Cheap leftovers make over-buying less painful, so you order more."],
    ["The forecast is unbiased but you order exactly the forecast. When is that right?", "Only when Cu = Co, so the critical ratio is 0.5. Otherwise the best quantity is above the forecast (high margin) or below it (high write-off cost)."],
    ["In experiments, what do people order for a high-margin product (critical ratio 0.75) and a low-margin one (0.25), compared with the formula?", "Too little for the high-margin item and too much for the low-margin one: both pulled towards average demand ('pull-to-centre', Schweitzer and Cachon 2000). Computing the critical ratio and ordering to it removes the bias."],
    ["Why does a more accurate forecast raise expected profit even if the average stays the same?", "A smaller σ means the order needs less buffer above or below the mean, and fewer units end up leftover or short. The value of accuracy is the profit gap between σ and a smaller σ."],
  ],
  diy: {
    intro: "Price p in H1, cost c in H2, salvage v in H3, demand mean μ in H4 and SD σ in H5.",
    steps: [
      ["Underage and overage costs and the critical ratio.", "H6: =H1-H2\nH7: =H2-H3\nH8: =H6/(H6+H7)"],
      ["Best order quantity.", "H9: =H4+NORM.S.INV(H8)*H5"],
      ["Expected sales using the loss function.", "z: =(H9-H4)/H5\nG: =NORM.S.DIST(z,FALSE)-z*(1-NORM.S.DIST(z,TRUE))\nH10: =H4-H5*G"],
      ["Expected leftovers and profit.", "H11: =H9-H10\n=H1*H10+H3*H11-H2*H9"],
      ["Uniform demand from a to b (as in the game): best order = a + critical ratio × (b − a). Pull to centre for your orders in a column:", "best: =a+H8*(b-a)\npull: =(best-AVERAGE(your_orders))/(best-(a+b)/2)"],
      ["Check by simulation: 1,000 demands and average profit for a given Q.", "=NORM.INV(RAND(),$H$4,$H$5)\n=AVERAGE($H$1*MIN(Q,D)+$H$3*MAX(0,Q-D)-$H$2*Q)"],
    ],
  },
  deeper: [
    ["Newsvendor model — Wikipedia", "https://en.wikipedia.org/wiki/Newsvendor_model", "derivation and variants"],
    ["MIT OCW 15.762 Supply Chain Planning", "https://ocw.mit.edu/courses/15-762j-supply-chain-planning-spring-2011/", "lecture notes covering the newsvendor"],
    ["Schweitzer & Cachon (2000), Decision bias in the newsvendor problem with a known demand distribution, Management Science 46(3)", "https://doi.org/10.1287/mnsc.46.3.404.12070", "the pull-to-centre experiments"],
    ["Fisher & Raman (1996), Reducing the cost of demand uncertainty", "https://doi.org/10.1287/opre.44.1.87", "fashion buying with early sales signals"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 56 C 26 56, 34 10, 48 10 C 62 10, 70 56, 90 56"/><path d="M58 6 v52" stroke-dasharray="3 3"/><path d="M58 24 C 64 34, 70 50, 90 56 L 58 56 Z" fill="currentColor" fill-opacity=".2" stroke="none"/></svg>`,

  mount(root) {
    const { Plot, watch, css, qnorm, dnorm, pnorm, gloss } = Lab;
    const money = (v) => (v < 0 ? "−" : "") + "$" + Math.round(Math.abs(v)).toLocaleString("en-US");

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot short">
          <canvas id="nvd" aria-label="Demand distribution with the order quantity marked"></canvas>
          <div class="legend"><span><i style="background:var(--warm)"></i>Demand above Q: missed sales</span><span><i style="background:var(--violet)"></i>Demand below Q: leftovers</span><span><i style="background:var(--ink)"></i>Your order Q</span></div>
          <figcaption>Demand for the season. The area to the right of Q is the chance you sell out.</figcaption>
        </figure>
        <figure class="plot wide">
          <canvas id="nvp" aria-label="Expected profit against order quantity"></canvas>
          <div class="legend"><span><i style="background:var(--accent)"></i>Expected profit</span><span><i style="background:var(--muted)"></i>With a perfect forecast</span><span><i style="background:var(--good)"></i>Best Q</span></div>
          <figcaption>Expected profit for every order quantity. The peak sits where the chance of selling out equals 1 − critical ratio.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Worked out</h4>
          <div id="work" style="font-family:var(--font-mono);font-size:.82rem;line-height:1.9;overflow-x:auto"></div>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">You vs the formula: 10 buying rounds</h4>
          <p class="hint" style="margin:0 0 8px">The classic experiment (Schweitzer and Cachon 2000). Each round you buy stock for one season of a product. Demand is equally likely to be anything from 1 to 300 (average 150), and you know this. Every product sells for $12 and leftovers are worth nothing; only the cost changes. After each order the season's demand is revealed.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px 22px;align-items:end">
            <div id="gcard" style="font-size:.95rem;min-width:220px"></div>
            <div class="ctrl" style="margin:0;min-width:240px;flex:1"><label for="gq">Your order <output id="gqV"></output></label><input type="range" id="gq" min="0" max="300" step="5" value="150"></div>
            <div class="btns"><button class="btn primary" id="glock" type="button">Order</button><button class="btn" id="gauto" type="button">Fill the rest like a typical person</button><button class="btn" id="greset" type="button">Start again</button></div>
          </div>
          <div class="readouts" id="gro" style="margin:10px 0"></div>
          <div style="overflow-x:auto"><table id="gtab" style="width:100%;min-width:560px;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums"></table></div>
        </div>`,
      panel: `
        <div class="ctrl"><label for="p">Selling price <output id="pV"></output></label><input type="range" id="p" min="1" max="100" step="0.5" value="40"></div>
        <div class="ctrl"><label for="c">Unit cost <output id="cV"></output></label><input type="range" id="c" min="0.5" max="100" step="0.5" value="18"></div>
        <div class="ctrl"><label for="s">Markdown / salvage value <output id="sV"></output></label><input type="range" id="s" min="0" max="100" step="0.5" value="8"></div>
        <div class="ctrl"><label for="mu">Forecast (mean demand) <output id="muV"></output></label><input type="range" id="mu" min="50" max="2000" step="10" value="1000"></div>
        <div class="ctrl"><label for="sd">Forecast uncertainty (SD) <output id="sdV"></output></label><input type="range" id="sd" min="10" max="800" step="10" value="300"></div>
        <div class="ctrl"><label for="Q">Your order Q <output id="QV"></output></label><input type="range" id="Q" min="0" max="4000" step="10" value="1000"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="best" type="button">Order the best Q</button></div>`,
      notes: `
        <section>
          <h2>The critical ratio</h2>
          <div class="eq">underage cost Cu = price − cost<br>overage cost Co = cost − salvage<br>critical ratio = Cu ÷ (Cu + Co)<br>best Q = μ + z × σ, with z = Φ⁻¹(critical ratio)</div>
          <p>Ordering one more unit pays Cu if it sells (chance P(D &gt; Q)) and costs Co if it doesn't. Keep adding units until those balance: P(D ≤ Q) = Cu / (Cu + Co).</p>
        </section>
        <section>
          <h2>Expected profit</h2>
          <div class="eq">expected sales = μ − σ × G(z)<br>expected leftovers = Q − expected sales<br>profit = price × sales + salvage × leftovers − cost × Q</div>
          <p>G is the normal loss function, the same one used for expected shortfalls in <a href="#forecast-value">the value of a better forecast</a>.</p>
        </section>
        <section>
          <h2>People order too close to the average</h2>
          <p>Schweitzer and Cachon (2000) gave people this exact problem, with the demand distribution spelled out. For high-margin products (critical ratio 0.75) they ordered too little; for low-margin products (critical ratio 0.25) they ordered too much. In both cases orders were pulled towards average demand. This "pull-to-centre" effect has been repeated many times since, including with experienced managers, and it doesn't go away with practice.</p>
          <p>Two explanations fit the data: people dislike leftovers and missed sales as events, not just as costs (so they hedge towards the middle), and they chase last round's demand. The practical cure is simple: compute the critical ratio and order to it, and review buying decisions against the formula rather than against last season.</p>
          <p>The 10-round game above lets you test yourself. "Pull to centre" is how far your average order moved from the best order towards 150: 0% means you followed the formula, 100% means you just ordered the average.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Set the salvage value to $0. The best Q drops: leftovers now cost the full $18.</li>
            <li>Raise the price to $80. The critical ratio rises above 0.8 and the best Q moves well above the forecast.</li>
            <li>Order exactly the forecast (Q = 1000) and compare the profit with the best Q.</li>
            <li>Halve the SD. The gap to the perfect-forecast line roughly halves: that gap is the cost of uncertainty.</li>
          </ol>
          <p>Related: <a href="#cost-margin">landed cost and margin</a>, <a href="#service-level-cost">service level vs cost</a>, <a href="#censored-demand">censored demand</a> (sold-out days hide true demand).</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pD = new Plot($("#nvd"), { x: [0, 4000], pad: { l: 30 } });
    const pP = new Plot($("#nvp"), { x: [0, 4000], pad: { l: 70 } });

    function profit(Q, p, c, s, mu, sd) {
      const z = (Q - mu) / sd, sales = mu - sd * gloss(z) - Math.max(0, 0); // E[min(Q, D)] for normal D
      return { sales, left: Q - sales, short: mu - sales, P: p * sales + s * (Q - sales) - c * Q, sellout: 1 - pnorm(z) };
    }

    function draw() {
      let p = +$("#p").value, c = +$("#c").value, s = +$("#s").value;
      if (c > p) { c = p; $("#c").value = c; } if (s > c) { s = c; $("#s").value = s; }
      const mu = +$("#mu").value, sd = +$("#sd").value, Q = +$("#Q").value;
      $("#pV").textContent = "$" + p.toFixed(2); $("#cV").textContent = "$" + c.toFixed(2); $("#sV").textContent = "$" + s.toFixed(2);
      $("#muV").textContent = mu; $("#sdV").textContent = sd + ` (CV ${(sd / mu).toFixed(2)})`; $("#QV").textContent = Q;
      const Cu = p - c, Co = c - s, cr = Cu + Co > 0 ? Cu / (Cu + Co) : 0.5;
      const z = qnorm(Math.min(0.9995, Math.max(0.0005, cr))), Qs = Math.max(0, mu + z * sd);
      const best = profit(Qs, p, c, s, mu, sd), mine = profit(Q, p, c, s, mu, sd), perfect = Cu * mu;

      const xmax = Math.max(4000, mu + 4 * sd);
      pD.x = [0, xmax]; pP.x = [0, xmax];
      const xs = Array.from({ length: 201 }, (_, i) => (i / 200) * xmax), dens = xs.map((x) => dnorm((x - mu) / sd) / sd);
      pD.y = [0, Math.max(...dens) * 1.15];
      pD.clear(); pD.axes({ xLabel: "demand", yTicks: [], yFormat: () => "" });
      const ctx = pD.ctx;
      const fill = (cond, col) => { ctx.beginPath(); ctx.moveTo(pD.sx(xs[0]), pD.sy(0)); xs.forEach((x, i) => ctx.lineTo(pD.sx(x), pD.sy(cond(x) ? dens[i] : 0))); ctx.lineTo(pD.sx(xmax), pD.sy(0)); ctx.closePath(); ctx.globalAlpha = 0.28; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; };
      fill((x) => x <= Q, css("--violet")); fill((x) => x > Q, css("--warm"));
      pD.path(xs, dens, css("--ink"), 1.6);
      pD.path([Q, Q], [0, pD.y[1]], css("--ink"), 2);
      pD.path([Qs, Qs], [0, pD.y[1]], css("--good"), 2, [5, 4]);

      const ps = xs.map((x) => profit(x, p, c, s, mu, sd).P);
      const lo = Math.min(0, ...ps.slice(0, 1)), hi = Math.max(perfect, ...ps);
      pP.y = [Math.max(Math.min(...ps), -hi * 0.6), hi * 1.1];
      pP.clear(); pP.axes({ xLabel: "order quantity Q", yLabel: "expected profit", yFormat: (v) => (v < 0 ? "−$" : "$") + (Math.abs(v) >= 1000 ? Math.round(Math.abs(v) / 1000) + "k" : Math.abs(v)), yCount: 4 });
      pP.path([0, xmax], [perfect, perfect], css("--muted"), 1.5, [5, 4]);
      pP.path(xs, ps, css("--accent"), 2.6);
      pP.dot(Qs, best.P, 6, css("--good"), css("--surface"));
      pP.dot(Q, mine.P, 6, css("--ink"), css("--surface"));

      $("#ro").innerHTML = `
        <div class="ro"><b>Critical ratio</b><span class="num">${cr.toFixed(3)}</span></div>
        <div class="ro"><b>Best Q</b><span class="pill ok">${Math.round(Qs)}</span></div>
        <div class="ro"><b>Profit at best Q</b><span class="num">${money(best.P)}</span></div>
        <div class="ro"><b>Profit at your Q</b><span class="num">${money(mine.P)}</span></div>
        <div class="ro"><b>Chance of selling out</b><span class="num">${(mine.sellout * 100).toFixed(0)}%</span></div>
        <div class="ro"><b>Cost of uncertainty</b><span class="num">${money(perfect - best.P)}</span></div>`;

      const B = (t) => `<b style="color:var(--ink)">${t}</b>`, M = (t) => `<span style="color:var(--muted)">${t}</span>`;
      const zq = (Q - mu) / sd;
      $("#work").innerHTML = [
        `Cu = ${p} − ${c} = ${Cu.toFixed(2)}, Co = ${c} − ${s} = ${Co.toFixed(2)} → ratio = ${Cu.toFixed(2)} ÷ ${(Cu + Co).toFixed(2)} = ${B(cr.toFixed(3))}`,
        `z = Φ⁻¹(${cr.toFixed(3)}) = ${z.toFixed(3)} → best Q = ${mu} + ${z.toFixed(3)} × ${sd} = ${B(Math.round(Qs))}`,
        `your Q = ${Q}: z = (${Q} − ${mu}) ÷ ${sd} = ${zq.toFixed(3)}, G(z) = ${gloss(zq).toFixed(4)}`,
        `expected sales = ${mu} − ${sd} × ${gloss(zq).toFixed(4)} = ${B(Math.round(mine.sales))}, leftovers = ${B(Math.round(mine.left))}, missed = ${Math.round(mine.short)}`,
        `profit = ${p} × ${Math.round(mine.sales)} + ${s} × ${Math.round(mine.left)} − ${c} × ${Q} = ${B(money(mine.P))} ${M(`(best Q: ${money(best.P)}, perfect forecast: ${money(perfect)})`)}`,
      ].map((l) => `<div style="padding-left:2ch;text-indent:-2ch">${l}</div>`).join("");
    }

    ["#p", "#c", "#s", "#mu", "#sd", "#Q"].forEach((k) => $(k).addEventListener("input", draw));
    $("#best").addEventListener("click", () => {
      const p = +$("#p").value, c = +$("#c").value, s = +$("#s").value, cr = (p - c) / Math.max(1e-9, p - s);
      $("#Q").value = Math.round(Math.max(0, +$("#mu").value + qnorm(Math.min(0.9995, Math.max(0.0005, cr))) * +$("#sd").value) / 10) * 10; draw();
    });
    // ----- You vs the formula (uniform demand 1-300, price $12, salvage $0)
    const GP = 12, ROUNDS = 10, COSTS = [3, 9, 9, 3, 3, 9, 3, 9, 9, 3]; // high (CR 0.75) and low (CR 0.25) margin, mixed
    let gSeed = 1, gDem = [], gOrd = [];
    const gNew = () => { const r = Lab.rng(500 + gSeed); gDem = COSTS.map(() => 1 + Math.floor(r() * 300)); gOrd = []; $("#gq").value = 150; };
    const best = (c) => 1 + ((GP - c) / GP) * 299;
    const prof = (q, d, c) => GP * Math.min(q, d) - c * q;
    function gDraw() {
      const n = gOrd.length, done = n >= ROUNDS;
      $("#gqV").textContent = $("#gq").value + " units";
      ["#gq", "#glock", "#gauto"].forEach((k) => ($(k).disabled = done));
      $("#gcard").innerHTML = done ? `<b>All 10 rounds done.</b>` : `<b>Round ${n + 1} of ${ROUNDS}</b><br>Price $${GP} · cost <b>$${COSTS[n]}</b> · leftovers $0<br><span class="hint">${COSTS[n] === 3 ? "high margin" : "low margin"}</span>`;
      const th_ = (t) => `<th style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)">${t}</th>`;
      const td = (t, st = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--grid);${st}">${t}</td>`;
      let you = 0, form = 0;
      const rows = gOrd.map((q, i) => {
        const c = COSTS[i], d = gDem[i], b = Math.round(best(c)), py = prof(q, d, c), pf = prof(b, d, c); you += py; form += pf;
        return `<tr>${td(i + 1)}${td("$" + c)}${td(q)}${td(b)}${td(d)}${td(money(py), `color:var(${py >= pf ? "--good" : "--bad"})`)}${td(money(pf))}</tr>`;
      }).join("");
      $("#gtab").innerHTML = `<tr>${th_("Round")}${th_("Cost")}${th_("You ordered")}${th_("Formula orders")}${th_("Demand")}${th_("Your profit")}${th_("Formula's profit")}</tr>` + rows;
      const grp = (c) => { const q = gOrd.filter((_, i) => COSTS[i] === c); return q.length ? q.reduce((a, b) => a + b, 0) / q.length : NaN; };
      const hi = grp(3), lo = grp(9), bh = best(3), bl = best(9);
      const pull = [[hi, bh], [lo, bl]].filter(([a]) => isFinite(a)).map(([a, b]) => (b - a) / (b - 150.5));
      const pc = pull.length ? pull.reduce((a, b) => a + b, 0) / pull.length : NaN;
      $("#gro").innerHTML = `
        <div class="ro"><b>Average order, high margin (best ${Math.round(bh)})</b><span class="num">${isFinite(hi) ? Math.round(hi) : "–"}</span></div>
        <div class="ro"><b>Average order, low margin (best ${Math.round(bl)})</b><span class="num">${isFinite(lo) ? Math.round(lo) : "–"}</span></div>
        <div class="ro"><b>Pull to centre</b><span class="pill ${!isFinite(pc) ? "idle" : pc < 0.2 ? "ok" : pc < 0.5 ? "warn" : "bad"}">${isFinite(pc) ? Math.round(pc * 100) + "%" : "–"}</span></div>
        <div class="ro"><b>Your profit vs the formula's</b><span class="num">${n ? money(you) + " vs " + money(form) : "–"}</span></div>`;
    }
    $("#gq").addEventListener("input", gDraw);
    $("#glock").addEventListener("click", () => { if (gOrd.length < ROUNDS) { gOrd.push(+$("#gq").value); gDraw(); } });
    $("#gauto").addEventListener("click", () => {
      // lab-typical: between the best order and the mean, nudged towards last round's demand
      while (gOrd.length < ROUNDS) { const i = gOrd.length, b = best(COSTS[i]), prev = i ? gDem[i - 1] : 150; gOrd.push(Math.round((0.45 * b + 0.4 * 150 + 0.15 * prev) / 5) * 5); }
      gDraw();
    });
    $("#greset").addEventListener("click", () => { gSeed++; gNew(); gDraw(); });
    gNew(); gDraw();

    draw();
    return watch([pD.c, pP.c], (resized) => { if (resized) { pD.resize(); pP.resize(); } draw(); });
  },
});
