Lab.register({
  id: "pareto",
  group: "Statistical analysis",
  title: "Pareto analysis and the 80/20 rule",
  blurb: "Rank the causes of a problem, see how few of them make up most of it, and check whether fixing the top few is worth it. Edit the numbers or paste your own list.",
  lede: "Late deliveries, stockouts and forecast errors each have many causes, but usually a few causes do most of the damage. Pareto analysis finds them: add up the damage per cause, sort from largest to smallest, and read off the running total. The 80/20 rule is the well-known shorthand, but it's a rule of thumb, not a law. This page shows how to do the ranking, how close your own data is to 80/20, and two things that often go wrong: counting events when you should count cost, and ranking causes that differ only by luck.",
  quiz: [
    ["A Pareto chart of late deliveries by count puts \"missed pickup\" first. By cost it is fourth. Which one do you fix first?", "Usually the one that costs most, because that is the damage you are trying to remove. Count is the right measure only if every event hurts about the same. Then check how hard each fix is: a cheap fix to the second-largest cause can beat an expensive fix to the largest."],
    ["Your top 20% of causes make 55% of the problem. Has the analysis failed?", "No. 80/20 is a rule of thumb. 55% from a fifth of the causes is still concentrated, since equal causes would give 20%. Say \"these 2 of 10 causes make 55%\" and use your own numbers."],
    ["You halve the largest cause, which makes 40% of the total. How much does the total fall?", "20%: half of 40%. The most you could ever gain from that cause is 40%, even with a perfect fix."],
    ["Ten causes have 6, 5, 5, 4, 4, 3, 3, 3, 2 and 1 events. Should you act on the ranking?", "Not yet. With 36 events over ten causes, equal causes would often give a spread like this by luck alone. Collect more data, or group the causes in a more useful way."],
    ["The tallest bar on your chart is \"Other\". What went wrong?", "The categories are too coarse or the reasons weren't recorded properly. Split \"Other\" into real causes. By convention it goes last on the chart, whatever its size, and it should be small."],
  ],
  diy: {
    intro: "One row per cause: name in A2:A11, number of events in B2:B11, cost per event in C2:C11. SORTBY and SEQUENCE need Excel 2021 or Microsoft 365.",
    steps: [
      ["If you start from a raw log with one row per event and the reason in Log!B, count the events per cause first.", "B2: =COUNTIF(Log!$B:$B,A2)"],
      ["Total damage per cause: events × cost per event. To rank by count, use =B2.", "D2: =B2*C2"],
      ["Sort from largest to smallest. The result fills F2:I11.", "F2: =SORTBY(A2:D11,D2:D11,-1)"],
      ["Share of the total.", "J2: =I2/SUM($I$2:$I$11)"],
      ["Running share, the line on the chart.", "K2: =SUM($I$2:I2)/SUM($I$2:$I$11)"],
      ["Mark the vital few: every cause needed to reach 80%, including the one that crosses the line.", "L2: =IF(K2-J2<0.8,\"Vital few\",\"Useful many\")"],
      ["How many causes that is.", "=COUNTIF(L2:L11,\"Vital few\")"],
      ["How close to 80/20 you are: the share made by the top 20% of causes.", "=SUM(TAKE(I2:I11,MAX(1,ROUND(0.2*ROWS(I2:I11),0))))/SUM(I2:I11)\nwithout TAKE: =SUMPRODUCT(LARGE(I2:I11,SEQUENCE(MAX(1,ROUND(0.2*ROWS(I2:I11),0)))))/SUM(I2:I11)"],
      ["What fixing the top 2 causes by 50% would save.", "=0.5*SUM(I2:I3)"],
      ["Luck check on the counts: the chance of a spread at least this wide if all causes were equally common. Below 0.05, the differences are unlikely to be luck.", "=CHISQ.DIST.RT(DEVSQ(B2:B11)/AVERAGE(B2:B11),COUNT(B2:B11)-1)"],
      ["Draw it: select the names in A and the damage in D, then Insert > Statistic chart > Pareto. Excel sorts the bars and adds the running line for you."],
    ],
  },
  deeper: [
    ["Pareto chart — American Society for Quality", "https://asq.org/quality-resources/pareto", "when to use one, and the steps by hand"],
    ["Example of a weighted Pareto chart — Minitab", "https://support.minitab.com/en-us/minitab/help-and-how-to/quality-and-process-improvement/quality-tools/how-to/pareto-chart/before-you-start/example-of-a-weighted-pareto-chart", "clothing defects ranked by count × cost"],
    ["Juran (1974), The non-Pareto principle; mea culpa", "https://www.juran.com/wp-content/uploads/2021/03/The-Non-Pareto-Principle-1974.pdf", "how the rule got its name, by the person who named it"],
    ["Wilkinson (2006), Revising the Pareto chart, The American Statistician 60(4)", "https://ideas.repec.org/a/bes/amstat/v60y2006mnovemberp332-334.html", "the luck check on this page"],
    ["Newman (2005), Power laws, Pareto distributions and Zipf's law, Contemporary Physics 46", "https://arxiv.org/abs/cond-mat/0412004", "where 80/20 patterns come from"],
    ["Kim, Singh & Winer (2017), The Pareto rule for frequently purchased packaged goods, Marketing Letters 28", "https://doi.org/10.1007/s11002-017-9442-5", "is it really 80/20? Grocery brands"],
    ["McCarthy & Winer (2019), The Pareto rule in marketing revisited: is it 80/20 or 70/20?, Marketing Letters 30", "https://doi.org/10.1007/s11002-019-09490-y", "the same question for 339 listed companies"],
    ["Pareto principle — Wikipedia", "https://en.wikipedia.org/wiki/Pareto_principle", "history and more examples"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor" stroke="none"><rect x="8" y="24" width="12" height="34" opacity=".9"/><rect x="24" y="38" width="12" height="20" opacity=".7"/><rect x="40" y="49" width="12" height="9" opacity=".35"/><rect x="56" y="53" width="12" height="5" opacity=".35"/><rect x="72" y="55" width="12" height="3" opacity=".35"/></g><path d="M14 24 L30 14 L46 9 L62 6 L78 5"/><path d="M8 58h80" opacity=".5"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, css, pchisqUpper, pnorm } = Lab;
    const MAX = 30;
    // unit: what is counted; events: true when each count is a separate event, so luck can be judged
    const SETS = {
      late: { name: "Late deliveries", unit: "late deliveries", head: "Late deliveries", events: true, rows: [
        ["Carrier missed pickup", 118, 45], ["Picked late in warehouse", 92, 60], ["Wrong address", 47, 35], ["Item out of stock", 39, 140], ["Held at customs", 14, 1900],
        ["Truck breakdown", 12, 420], ["Bad weather", 11, 180], ["Missing paperwork", 9, 260], ["Dock congestion", 8, 95], ["Customer not ready", 6, 80]] },
      stock: { name: "Stockouts", unit: "stockouts", head: "Stockouts", events: true, rows: [
        ["Supplier delivered late", 64, 220], ["Forecast too low", 51, 310], ["Safety stock too low", 33, 150], ["Stock record wrong", 29, 90], ["Order placed late", 21, 130],
        ["Promotion not planned", 18, 1400], ["Below minimum order", 9, 70], ["Quality hold", 7, 480], ["Sent to another site", 5, 110]] },
      error: { name: "Forecast error", unit: "units of error", head: "Units of error", events: false, rows: [
        ["Sparkling water", 8200, 0.9], ["Cola", 6900, 0.8], ["Iced tea", 3100, 1.6], ["Energy drink", 2400, 3.9], ["Orange juice", 1900, 2.2], ["Protein shake", 1500, 5.5],
        ["Cold brew", 900, 6.2], ["Kombucha", 650, 4.8], ["Coconut water", 480, 2.6], ["Tonic water", 300, 1.1], ["Ginger beer", 260, 1.4], ["Lemonade", 240, 1.2]] },
    };
    let key = "late", measure = "count", unit = SETS.late.unit, head = SETS.late.head, D = SETS.late.rows.map((r) => r.slice());

    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    const num = (v) => (Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(v) : +v.toFixed(2)).toLocaleString("en-US");
    const val = (v) => (measure === "cost" ? "$" + num(v) : num(v));
    const pct = (v) => (v * 100).toFixed(v < 0.0995 ? 1 : 0) + "%";
    const short = (v) => (measure === "cost" ? "$" : "") + (v >= 1e6 ? +(v / 1e6).toFixed(1) + "M" : v >= 1e4 ? +(v / 1e3).toFixed(1) + "k" : num(v));

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot pa-main">
          <canvas id="chart" aria-label="Pareto chart: causes sorted from largest to smallest, with the running share of the total"></canvas>
          <div class="legend"><span><i style="background:var(--accent);height:10px"></i>Vital few</span><span><i style="background:var(--muted);height:10px;opacity:.55"></i>The rest</span><span><i style="background:var(--warm)"></i>Running share</span><span id="lgLuck"><i style="background:var(--violet);height:10px;opacity:.45"></i>Range if all causes were equal</span></div>
          <figcaption id="cap"></figcaption>
        </figure>
        <div class="plot pa-box">
          <h4 class="pa-h">The causes (edit any name or number)</h4>
          <div style="overflow-x:auto"><table id="ed" class="pa-t"></table></div>
          <div class="btns" style="margin-top:10px"><button class="btn" id="add" type="button">Add a cause</button><button class="btn" id="reset" type="button">Reset the example</button></div>
          <details class="pa-paste"><summary>Paste your own from Excel</summary>
            <p class="hint">Either two or three columns (cause, count and, if you have it, cost per event), or a single column of reasons with one row per event, which is counted for you. Nothing leaves your browser.</p>
            <textarea id="paste" spellcheck="false" aria-label="Your causes" placeholder="Carrier missed pickup&#9;118&#9;45&#10;Held at customs&#9;14&#9;1900"></textarea>
            <div class="btns"><button class="btn primary" id="use" type="button">Use this list</button></div>
            <p class="hint" id="pmsg" role="status"></p>
          </details>
        </div>
        <div class="plot pa-box">
          <h4 class="pa-h">Worked out with these numbers</h4>
          <div id="work" class="pa-work"></div>
        </div>
        <figure class="plot pa-sq">
          <h4 class="pa-h" style="padding:8px 6px 0">How close to 80/20 is it?</h4>
          <canvas id="conc" aria-label="Share of the total made by the top share of causes, for your data and for a textbook Pareto pattern"></canvas>
          <div class="legend"><span><i style="background:var(--accent)"></i>These causes</span><span><i style="background:var(--warm)"></i>Textbook pattern</span><span><i style="background:var(--muted)"></i>All causes equal</span></div>
          <div class="ctrl" style="padding:8px 6px"><label for="top">Textbook pattern: the top 20% make <output id="topV"></output></label><input type="range" id="top" min="20" max="95" step="1" value="80"></div>
          <figcaption id="ccap"></figcaption>
        </figure>
        <style>
        .plot.pa-main canvas{aspect-ratio:auto;height:430px;touch-action:auto}.plot.pa-sq canvas{aspect-ratio:auto;height:340px;touch-action:auto}
        .pa-box{padding:14px}.pa-h{margin:0 0 10px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
        .pa-t{width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums}
        .pa-t th{text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500;vertical-align:bottom}
        .pa-t td{text-align:right;padding:4px 6px;border-bottom:1px solid var(--line);font-family:var(--font-mono);white-space:nowrap}
        .pa-t th:first-child,.pa-t td:first-child{text-align:left;font-family:var(--font-body)}
        .pa-t input{width:72px;font:inherit;padding:4px 5px;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--ink);text-align:right}
        .pa-t td:first-child input{width:100%;min-width:150px;text-align:left}
        .pa-t .vf{color:var(--accent);font-weight:700}.pa-t .rm{border:0;background:none;color:var(--muted);font-size:1.1rem;line-height:1;padding:4px 6px;cursor:pointer}
        .pa-paste{margin-top:12px;font-size:.88rem}.pa-paste summary{cursor:pointer}.pa-paste .hint{margin:8px 0}
        .pa-paste textarea{width:100%;min-height:110px;font:400 .82rem/1.5 var(--font-mono);padding:8px;margin-bottom:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);box-sizing:border-box}
        .pa-work{font-family:var(--font-mono);font-size:.82rem;line-height:1.8}.pa-work div{padding-left:2ch;text-indent:-2ch}.pa-work b{color:var(--ink)}
        </style>`,
      panel: `
        <div class="ctrl"><label for="set">Example</label><select id="set">${Object.entries(SETS).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join("")}<option value="own" hidden>Your own list</option></select></div>
        <div class="ctrl"><span style="font-size:.9rem">Rank by</span><div class="seg" id="meas"><button type="button" data-v="count" aria-pressed="true">How many</button><button type="button" data-v="cost" aria-pressed="false">What it costs</button></div></div>
        <div class="ctrl"><label for="cut">Vital few reach <output id="cutV"></output></label><input type="range" id="cut" min="50" max="95" step="1" value="80"></div>
        <label class="check"><input type="checkbox" id="luck" checked> Show what luck alone could do</label>
        <div class="readouts" id="ro"></div>
        <div><h4>What if you fix the top few?</h4>
          <div class="ctrl"><label for="fixN">Causes you work on <output id="fixNV"></output></label><input type="range" id="fixN" min="0" max="10" step="1" value="0"></div>
          <div class="ctrl" style="margin-top:10px"><label for="fixR">How much of each you remove <output id="fixRV"></output></label><input type="range" id="fixR" min="10" max="100" step="5" value="50"></div>
          <div class="readouts" id="fro" style="margin-top:10px"></div></div>`,
      notes: `
        <section>
          <h2>The method in five steps</h2>
          <ol>
            <li><b>Say what hurts.</b> Pick one problem and one period, such as late deliveries last quarter.</li>
            <li><b>Pick the measure.</b> Cost, lost margin or hours is usually better than a count.</li>
            <li><b>Add up the damage per cause</b> and sort from largest to smallest.</li>
            <li><b>Read the running share.</b> The causes needed to reach about 80% are the "vital few".</li>
            <li><b>Break down the biggest bar and repeat.</b> "Carrier missed pickup" isn't something you can fix. Split it by carrier, site or weekday until you reach something you can.</li>
          </ol>
          <div class="eq">running share = (damage of this cause + all larger ones) / total damage</div>
        </section>
        <section>
          <h2>Where to use it</h2>
          <ul>
            <li><b>Late deliveries and stockouts:</b> by reason, then by carrier, supplier or site.</li>
            <li><b>Forecast error:</b> by product, using units of error × margin. A big seller with a small percentage error can matter more than a tiny item that is 200% off. See <a href="#forecast-accuracy">accuracy measures</a>.</li>
            <li><b>Products:</b> the same curve sets the A, B and C classes in <a href="#abc-xyz">ABC/XYZ segmentation</a>.</li>
            <li><b>Customers:</b> by profit rather than sales. Losses can push the curve above 100%, as in the <a href="#cost-to-serve">whale curve</a>.</li>
            <li><b>Data errors, returns, machine stops, complaints:</b> anything where each case can be given a reason.</li>
          </ul>
        </section>
        <section>
          <h2>Is 80/20 true?</h2>
          <p>It's a memorable round number. Kim, Singh and Winer (2017) looked at grocery brands and found that the top 20% of a brand's buyers made about 73% of its sales on average. McCarthy and Winer (2019) found about 67% across 339 listed companies. The two numbers don't need to add to 100 either: one is a share of causes, the other a share of damage. "10% of causes make 60%" is a perfectly good result.</p>
          <p>The name is a historical accident. Pareto studied how wealth was spread. Joseph Juran applied the idea to quality problems, named it after Pareto, and later wrote that it was the wrong name.</p>
        </section>
        <section>
          <h2>What goes wrong</h2>
          <ul>
            <li><b>Counting instead of costing.</b> Switch "Rank by" in the late-delivery example. Customs holds are only 4% of the events and almost half of the cost.</li>
            <li><b>Ranking noise.</b> With few events, some causes come out on top by luck. The shaded ranges show how tall each ranked bar would be if every cause were equally common. If your bars sit inside them, the order means little.</li>
            <li><b>Categories that decide the answer.</b> Merge two causes and they jump up the ranking. Split one and it drops. Use categories of a similar level of detail, and keep "Other" small.</li>
            <li><b>Forgetting effort.</b> The chart shows the size of the prize, not the price. Divide the saving by the cost of the fix before you choose. See <a href="#roi">ROI and payback</a>.</li>
            <li><b>Ignoring the rare disaster.</b> Something that hasn't happened yet has no bar at all. Use a <a href="#risk-matrix">risk matrix</a> for those.</li>
            <li><b>Doing it once.</b> After a fix, draw it again over the same length of time. A <a href="#spc-control-charts">control chart</a> tells you whether the drop is real.</li>
          </ul>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>In late deliveries, set "Causes you work on" to 2 and rank by count. Note the saving in dollars. Then rank by cost and compare.</li>
            <li>Divide the counts by ten or so (12, 9, 5, 4, 1, 1, 1, 1, 1, 1). The shape is the same, but more bars now fall inside the luck range.</li>
            <li>Make all the counts equal. The running share becomes a straight line, and there are no vital few.</li>
            <li>Move the textbook pattern to 67% and compare it with your curve.</li>
          </ol>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pC = new Plot($("#chart"), { pad: { l: 50, r: 46, t: 18, b: 110 } });
    const pL = new Plot($("#conc"), { x: [0, 100], y: [0, 100], pad: { l: 50 } });

    // 95% range of each ranked bar when n events fall on k equally likely causes (simulated, cached)
    let luckKey = "", luckBand = null;
    function luck(n, k) {
      const id = n + "/" + k;
      if (id === luckKey) return luckBand;
      const r = rng(11), S = 1000, by = Array.from({ length: k }, () => new Float64Array(S)), m = n / k;
      for (let s = 0; s < S; s++) {
        let c = new Array(k).fill(0);
        if (n <= 2000) for (let i = 0; i < n; i++) c[Math.floor(r() * k)]++;
        else { const z = c.map(() => r.normal()), zb = z.reduce((a, b) => a + b, 0) / k; c = z.map((v) => m + Math.sqrt(m) * (v - zb)); }
        c.sort((a, b) => b - a).forEach((v, j) => (by[j][s] = v));
      }
      luckKey = id;
      return (luckBand = by.map((a) => { a.sort(); return [a[Math.floor(0.025 * S)], a[Math.ceil(0.975 * S) - 1]]; }));
    }

    function buildEd() {
      $("#ed").innerHTML = `<tr><th>Cause</th><th>${esc(head)}</th><th>Cost each ($)</th><th>Total cost</th><th>Rank by count</th><th>Rank by cost</th><th></th></tr>` + D.map((r, i) => `<tr>
        <td><input type="text" value="${esc(r[0])}" data-i="${i}" data-j="0" aria-label="Name of cause ${i + 1}"></td>
        <td><input type="number" min="0" step="any" value="${r[1]}" data-i="${i}" data-j="1" aria-label="Count for cause ${i + 1}"></td>
        <td><input type="number" min="0" step="any" value="${r[2]}" data-i="${i}" data-j="2" aria-label="Cost each for cause ${i + 1}"></td>
        <td data-c="tot"></td><td data-c="rn"></td><td data-c="rc"></td>
        <td><button class="rm" type="button" data-rm="${i}" aria-label="Remove cause ${i + 1}" title="Remove">×</button></td></tr>`).join("");
      $("#add").disabled = D.length >= MAX;
      const f = $("#fixN"); f.max = D.length; if (+f.value > D.length) f.value = D.length;
    }

    const sorted = (f) => D.map((r, i) => ({ i, name: r[0] || `Cause ${i + 1}`, n: r[1], cost: r[1] * r[2], v: f(r) })).sort((a, b) => b.v - a.v || a.i - b.i);

    function draw() {
      const cut = +$("#cut").value / 100, N = Math.min(+$("#fixN").value, D.length), R = +$("#fixR").value / 100, k = D.length;
      const byN = sorted((r) => r[1]), byC = sorted((r) => r[1] * r[2]), S = measure === "cost" ? byC : byN;
      const tot = S.reduce((s, x) => s + x.v, 0), totN = byN.reduce((s, x) => s + x.v, 0), totC = byC.reduce((s, x) => s + x.v, 0);
      let run = 0;
      S.forEach((x) => { x.vital = tot > 0 && x.v > 0 && run / tot < cut - 1e-9; run += x.v; x.cum = tot > 0 ? run / tot : 0; });
      const vital = S.filter((x) => x.vital).length, whole = D.every((r) => Number.isInteger(r[1]));
      const canLuck = measure === "count" && whole && k > 1 && totN > 0, showLuck = canLuck && $("#luck").checked;
      $("#luck").disabled = !canLuck; $("#luck").parentElement.style.opacity = canLuck ? 1 : 0.5; $("#lgLuck").hidden = !showLuck;
      $("#lgLuck").style.display = showLuck ? "" : "none";
      $("#cutV").textContent = Math.round(cut * 100) + "%"; $("#fixNV").textContent = N ? `top ${N}` : "none"; $("#fixRV").textContent = Math.round(R * 100) + "%";

      // Pareto chart. The left axis runs to the total, so both axes share one scale.
      const g = pC.ctx, T = tot || 1;
      g.font = `12px ${css("--font-body")}`;
      const lab = S.map((x) => (x.name.length > 24 ? x.name.slice(0, 23) + "…" : x.name)), lw = lab.map((t) => g.measureText(t).width);
      pC.pad.l = Math.max(44, g.measureText(short(T)).width + 18);
      pC.x = [0, k]; pC.y = [0, T];
      // slant the labels just enough that the leftmost ones stay on the canvas
      const cos = Math.max(0.05, Math.min(0.74, ...lw.map((w, j) => (pC.sx(j + 0.5) - 2) / w))), ang = Math.acos(cos);
      pC.pad.b = Math.max(50, Math.max(...lw) * Math.sin(ang) + 24);
      pC.clear();
      pC.axes({ xTicks: [], yFormat: short, yTicks: Lab.niceTicks(0, T, 5) });
      const base = pC.sy(0), bw = pC.iw / k;
      const band = showLuck ? luck(Math.round(totN), k) : null;
      S.forEach((x, j) => {
        const L = pC.sx(j) + bw * 0.12, w = bw * 0.76, y = pC.sy(x.v), left = j < N ? x.v * (1 - R) : x.v;
        g.fillStyle = css(x.vital ? "--accent" : "--muted");
        if (left < x.v) { g.globalAlpha = 0.18; g.fillRect(L, y, w, base - y); g.globalAlpha = 1; g.strokeStyle = css("--accent"); g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeRect(L + 0.5, y + 0.5, w - 1, base - y); g.setLineDash([]); }
        g.globalAlpha = x.vital ? 0.9 : 0.5; g.fillRect(L, pC.sy(left), w, base - pC.sy(left)); g.globalAlpha = 1;
        if (band) { const a = pC.sy(band[j][1]), b = pC.sy(band[j][0]); g.fillStyle = css("--violet"); g.globalAlpha = 0.4; g.fillRect(pC.sx(j) + bw * 0.03, a, bw * 0.94, Math.max(3, b - a)); g.globalAlpha = 1; }
        g.save(); g.translate(pC.sx(j + 0.5) + 4, base + 10); g.rotate(-ang); g.textAlign = "right"; g.textBaseline = "middle"; g.font = `12px ${css("--font-body")}`; g.fillStyle = css(x.vital ? "--ink" : "--muted"); g.fillText(lab[j], 0, 0); g.restore();
      });
      g.font = `11px ${css("--font-mono")}`; g.fillStyle = css("--warm"); g.textAlign = "left"; g.textBaseline = "middle";
      [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((p) => g.fillText(Math.round(p * 100) + "%", pC.w - pC.pad.r + 6, pC.sy(p * T)));
      if (tot > 0) {
        pC.path([0, k], [cut * T, cut * T], css("--warm"), 1, [4, 4]);
        pC.path(S.map((_, j) => j + 0.5), S.map((x) => x.cum * T), css("--warm"), 2.2);
        S.forEach((x, j) => pC.dot(j + 0.5, x.cum * T, 3.5, css("--warm"), css("--surface")));
      }
      $("#cap").textContent = tot > 0
        ? `${measure === "cost" ? "Cost" : unit[0].toUpperCase() + unit.slice(1)} by cause, largest first. ${vital} of ${k} causes reach ${Math.round(cut * 100)}% of the total (dashed line).${N ? " Pale bars show what the fix removes." : ""}${showLuck ? " A bar outside its shaded range is hard to explain by luck." : ""}`
        : "Every value is zero, so there is nothing to rank. Enter some counts above zero.";

      // table: computed cells only, so typing keeps its focus
      const rn = {}, rc = {}; byN.forEach((x, j) => (rn[x.i] = j)); byC.forEach((x, j) => (rc[x.i] = j));
      const vit = new Set(S.filter((x) => x.vital).map((x) => x.i));
      [...$("#ed").rows].slice(1).forEach((tr, i) => {
        const set = (c, t, on) => { const e = tr.querySelector(`[data-c=${c}]`); e.textContent = t; e.className = on ? "vf" : ""; };
        set("tot", "$" + num(D[i][1] * D[i][2])); set("rn", rn[i] + 1, measure === "count" && vit.has(i)); set("rc", rc[i] + 1, measure === "cost" && vit.has(i));
      });

      // readouts
      const t20 = Math.max(1, Math.round(0.2 * k)), s20 = tot > 0 ? S.slice(0, t20).reduce((s, x) => s + x.v, 0) / tot : 0;
      let luckRo = "";
      if (canLuck) {
        const m = totN / k, p = pchisqUpper(D.reduce((s, r) => s + (r[1] - m) ** 2, 0) / m, k - 1), a = S[0].v, b = S[1].v, p2 = 2 * (1 - pnorm((a - b) / Math.sqrt(a + b)));
        if ($("#luck").checked) luckRo = `<div class="ro"><b>Could the spread be luck?</b><span class="pill ${p < 0.05 ? "ok" : "warn"}">${p < 0.05 ? "unlikely" : "yes, it could"}</span></div>
          <div class="ro"><b>Is no. 1 clearly the largest?</b><span style="white-space:nowrap" class="pill ${p2 < 0.05 ? "ok" : "warn"}">${p2 < 0.05 ? "yes" : "too close"}</span></div>
          ${key === "error" ? `<p class="hint">Units of error aren't separate events: one bad week can add thousands. So this check makes the ranking look surer than it is.</p>` : m < 5 ? `<p class="hint">Fewer than 5 per cause on average, so treat this as a rough guide.</p>` : ""}`;
      } else luckRo = `<p class="hint">The luck check needs whole-number counts, so it is off${measure === "cost" ? " when ranking by cost" : ""}.</p>`;
      $("#ro").innerHTML = `
        <div class="ro"><b>Total</b><span class="num">${val(tot)}</span></div>
        <div class="ro"><b>Vital few</b><span class="num">${vital} of ${k} causes</span></div>
        <div class="ro"><b>Top 20% of causes (${t20}) make</b><span class="num">${pct(s20)}</span></div>${luckRo}`;

      const save = (arr) => arr.slice(0, N).reduce((s, x) => s + x.cost, 0) * R, sv = S.slice(0, N).reduce((s, x) => s + x.v, 0) * R;
      const rest = S.slice(N).reduce((s, x) => s + x.v, 0) * R, sN = save(byN), sC = save(byC);
      $("#fro").innerHTML = N && tot > 0 ? `
        <div class="ro"><b>Total falls to</b><span class="num">${val(tot - sv)} (−${pct(sv / tot)})</span></div>
        <div class="ro"><b>Same effort on the other ${k - N}</b><span class="num">−${pct(rest / tot)}</span></div>
        <div class="ro"><b>Saved, top ${N} by count</b><span class="num">$${num(sN)}</span></div>
        <div class="ro"><b>Saved, top ${N} by cost</b><span class="num">$${num(sC)}</span></div>` : `<p class="hint">Move the first slider to see how much the total falls.</p>`;

      // worked numbers
      const top = S.slice(0, 3), B = (t) => `<b>${t}</b>`;
      $("#work").innerHTML = tot > 0 ? [
        ...(measure === "cost" ? [`${esc(S[0].name)}: ${num(S[0].n)} × $${num(D[S[0].i][2])} = ${B(val(S[0].v))}`] : []),
        `total = ${S.slice(0, 4).map((x) => val(x.v)).join(" + ")}${k > 4 ? " + …" : ""} = ${B(val(tot))}`,
        ...top.map((x, j) => `${j + 1}. ${esc(x.name)}: ${val(x.v)} ÷ ${val(tot)} = ${pct(x.v / tot)}, running share ${j ? `${pct(S[j - 1].cum)} + ${pct(x.v / tot)} = ` : ""}${B(pct(x.cum))}`),
        `${Math.round(cut * 100)}% is reached at cause ${B(vital)} (${esc(S[vital - 1].name)}), where the running share is ${pct(S[vital - 1].cum)}`,
        ...(N ? [`fix the top ${N} by ${Math.round(R * 100)}%: ${pct(S[N - 1].cum)} × ${Math.round(R * 100)}% = ${B(pct(sv / tot))} off the total`] : []),
      ].map((l) => `<div>${l}</div>`).join("") : "<div>Nothing to work out yet: the total is zero.</div>";

      // concentration curve
      const s = +$("#top").value / 100, h = Math.log(s) / Math.log(0.2);
      $("#topV").textContent = Math.round(s * 100) + "%";
      pL.clear(); pL.axes({ xLabel: "% of causes, largest first", yLabel: "% of the total", xFormat: (v) => v + "%", yFormat: (v) => v + "%" });
      pL.path([0, 100], [0, 100], css("--muted"), 1.5, [4, 4]);
      pL.path([20, 20], [0, 100], css("--muted"), 1, [2, 4]);
      const xs = Array.from({ length: 201 }, (_, i) => (i / 200) ** 3 * 100);
      pL.path(xs, xs.map((x) => (x / 100) ** h * 100), css("--warm"), 2.2);
      if (tot > 0) { const cx = [0, ...S.map((_, j) => ((j + 1) / k) * 100)], cy = [0, ...S.map((x) => x.cum * 100)]; pL.path(cx, cy, css("--accent"), 2.4); cx.forEach((x, j) => j && pL.dot(x, cy[j], 3.5, css("--accent"), css("--surface"))); }
      pL.dot(20, s * 100, 6, css("--warm"), css("--surface"));
      $("#ccap").textContent = s <= 0.2 ? "At 20% every cause is the same size, so the textbook line is straight." : `The pattern repeats inside itself. If the top 20% make ${Math.round(s * 100)}%, then the top 4% (20% of 20%) make ${Math.round(s * s * 100)}%, and the top 0.8% make ${Math.round(s ** 3 * 100)}%. A short list of causes can only follow it roughly.`;
    }

    function load(k) {
      key = k; const s = SETS[k];
      unit = s.unit; head = s.head; D = s.rows.map((r) => r.slice()); $("#luck").checked = s.events; $("#set").value = k; buildEd(); draw();
    }

    // Pasted text: "cause, count[, cost]" rows, or one reason per row to be tallied
    function parse(text) {
      const toNum = (t) => { const c = t.replace(/[$€£\s]/g, "").replace(/,(?=\d{3}(\D|$))/g, ""); return /^\d*\.?\d+(e[+-]?\d+)?$/i.test(c) ? +c : NaN; };
      const cells = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => {
        if (/\t|;/.test(l)) return l.split(/\t|;/).map((t) => t.trim());
        // comma-separated: take up to two plain numbers off the end, so commas inside a name survive
        const m = l.match(/^(.*?)\s*,\s*([$€£]?\d*\.?\d+)\s*(?:,\s*([$€£]?\d*\.?\d+)\s*)?$/);
        return m ? [m[1].trim(), m[2], ...(m[3] ? [m[3]] : [])] : [l.trim()];
      });
      const num2 = cells.filter((c) => c.length > 1 && !isNaN(toNum(c[1])));
      const out = new Map(), put = (name, n, cost) => { const id = name.toLowerCase(), o = out.get(id) || [name, 0, 0]; o[1] += n; o[2] += n * cost; out.set(id, o); };
      let skipped = 0;
      if (num2.length) cells.forEach((c) => { const n = toNum(c[1] || ""), cost = c[2] ? toNum(c[2]) : 1; if (isNaN(n) || isNaN(cost) || !c[0]) skipped++; else put(c[0], n, cost); });
      else cells.forEach((c) => c[0] && put(c[0], 1, 1));
      const rows = [...out.values()].map(([a, n, t]) => [a, n, n ? +(t / n).toFixed(4) : 0]).sort((a, b) => b[1] * b[2] - a[1] * a[2] || b[1] - a[1]);
      return { rows, skipped, tallied: !num2.length };
    }

    $("#ed").addEventListener("input", (e) => {
      const t = e.target; if (t.dataset.j === undefined) return;
      const i = +t.dataset.i, j = +t.dataset.j;
      if (j === 0) D[i][0] = t.value; else { const v = +t.value; D[i][j] = t.value !== "" && isFinite(v) ? Math.max(0, v) : 0; }
      draw();
    });
    $("#ed").addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (!b || D.length <= 2) return; D.splice(+b.dataset.rm, 1); buildEd(); draw(); });
    $("#add").addEventListener("click", () => { if (D.length >= MAX) return; D.push(["New cause", 10, D.length ? D[D.length - 1][2] : 1]); buildEd(); draw(); const q = root.querySelectorAll('#ed input[data-j="0"]'); q[q.length - 1].select(); });
    $("#reset").addEventListener("click", () => load(SETS[key] ? key : "late"));
    $("#set").addEventListener("change", (e) => { if (SETS[e.target.value]) load(e.target.value); });
    $("#use").addEventListener("click", () => {
      const { rows, skipped, tallied } = parse($("#paste").value);
      if (rows.length < 2) { $("#pmsg").textContent = "Paste at least two different causes, one per row."; return; }
      key = "own"; unit = "events"; head = "Count"; D = rows.slice(0, MAX);
      $("#set").querySelector("[value=own]").hidden = false; $("#set").value = "own"; $("#luck").checked = true;
      $("#pmsg").textContent = `${tallied ? "Counted how often each reason appears: " : "Loaded "}${D.length} causes.${rows.length > MAX ? ` Only the largest ${MAX} of ${rows.length} are used, so the shares leave the rest out.` : ""}${skipped ? ` Skipped ${skipped} row${skipped > 1 ? "s" : ""} without a usable name and number (a header row is fine to skip).` : ""}`;
      buildEd(); draw();
    });
    $("#meas").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; measure = b.dataset.v; $("#meas").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); });
    ["#cut", "#fixN", "#fixR", "#top", "#luck"].forEach((s) => $(s).addEventListener("input", draw));
    buildEd(); draw();
    return watch([pC.c, pL.c], (resized) => { if (resized) { pC.resize(); pL.resize(); } draw(); });
  },
});
