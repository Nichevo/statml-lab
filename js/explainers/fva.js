Lab.register({
  id: "forecast-value-added",
  group: "Forecasting",
  title: "Forecast Value Added (FVA)",
  blurb: "Does each step of your forecasting process make the forecast better or worse? Compare naive, statistical, planner and consensus forecasts step by step.",
  lede: "A forecast usually passes through several hands: a statistical model, then a planner's override, then a sales or consensus review. Forecast Value Added measures whether each touch reduced the error compared with the step before it. A negative FVA means a step made the forecast worse.",
  quiz: [
    ["Statistical forecast WAPE 28%, after planner overrides 31%. What's the FVA of the override?", "28 − 31 = −3 points. The override made the forecast worse on average; it removed value."],
    ["What should the first step in an FVA analysis be compared with?", "A naive forecast (last period's actual, or same period last year). If the statistical model can't beat naive, the process is starting from negative value."],
    ["Overrides are positive FVA on average but negative on most items. How?", "A few large, well-informed overrides (a known promotion, a lost customer) add a lot, while many small tweaks add noise. Track FVA by override size and reason, and consider a threshold for small changes."],
    ["An automatic rule picks between the base forecast, a higher and lower value and a bias-corrected one, using whichever scored best over the last 6 months. Why add a 'peak guard'?", "In seasonal peaks, under-forecasting costs lost sales, and a recent quiet spell can make the low option look best just before the peak. The guard stops the rule picking the low option in peak months."],
    ["In a large study of real overrides, which kinds helped and which hurt?", "Large overrides, especially downward ones, tended to improve accuracy. Small overrides and upward (optimistic) ones often made it worse. So report FVA by size and direction, and consider a minimum override size."],
    ["Why use AvgRelMAE rather than MAPE to judge overrides across many items?", "MAPE is dominated by low-volume items and rewards under-forecasting. AvgRelMAE compares each item's override MAE with its own statistical MAE and averages the ratios geometrically, so every item counts equally and the scale doesn't matter."],
    ["Why look at bias as well as accuracy in FVA?", "Sales input often adds optimism: forecasts drift upwards. Accuracy may change little while bias grows, which drives excess stock."],
  ],
  diy: {
    intro: "Actuals in B2:B53. Forecasts from each step in columns C (naive), D (statistical), E (planner), F (consensus).",
    steps: [
      ["Naive forecast: last period's actual.", "C3: =B2"],
      ["Absolute error of each step, side by side.", "G3: =ABS($B3-C3)   (fill right to J for D, E, F)"],
      ["WAPE for each step.", "=SUM(G3:G53)/SUM($B$3:$B$53)   (fill right)"],
      ["FVA of each step = previous step's WAPE − this step's WAPE (positive = improvement). Put the WAPEs in G55:J55.", "H56: =G55-H55   (fill right)"],
      ["Bias of each step (positive = over-forecast).", "=SUM(D3:D53-$B$3:$B$53)/SUM($B$3:$B$53)"],
      ["Share of periods where a step improved on the one before.", "=SUMPRODUCT(--(H3:H53<G3:G53))/COUNT(H3:H53)"],
      ["Rule-based adjustment: candidates next to the base forecast D. Higher (P75) and lower (P25) values use the recent error spread in K1; bias-corrected scales by recent actual ÷ forecast.", "L9: =D9+0.674*$K$1   M9: =D9-0.674*$K$1   N9: =D9*SUM(B3:B8)/SUM(D3:D8)"],
      ["Score each candidate on the 6 months before this one (base shown; repeat for L, M, N in Q, R, S). Start from row 15 so every candidate has 6 months of history.", "P15: =SUMPRODUCT(ABS(B9:B14-D9:D14))/6"],
      ["Pick the candidate with the lowest recent score, and write down which one and why.", "T15: =CHOOSE(MATCH(MIN(P15:S15),P15:S15,0),\"base\",\"higher\",\"lower\",\"bias-corrected\")   U15: =CHOOSE(MATCH(MIN(P15:S15),P15:S15,0),D15,L15,M15,N15)"],
      ["Judge the rule like any other step: its WAPE against the base forecast's.", "=SUMPRODUCT(ABS(B15:B53-U15:U53))/SUM(B15:B53)"],
      ["Portfolio view: one row per item-month with statistical forecast S, final forecast F and actual A. Override size and direction.", "adj %: =(F2-S2)/S2\nbucket: =IF(ABS(H2)<0.15,\"small \",\"large \")&IF(H2>0,\"up\",\"down\")"],
      ["Per item: relative MAE of the override (only months where an override was made).", "=AVERAGEIFS(ABS_err_F,item,X2)/AVERAGEIFS(ABS_err_S,item,X2)"],
      ["AvgRelMAE across items: geometric mean of the ratios (ignore items where the statistical MAE is 0).", "=GEOMEAN(ratio_range)   (below 1 = overrides helped)"],
    ],
  },
  deeper: [
    ["Fildes, Goodwin, Lawrence & Nikolopoulos (2009), Effective forecasting and judgmental adjustments, IJF 25(1)", "https://doi.org/10.1016/j.ijforecast.2008.11.010", "evidence from 60,000 forecasts: large overrides help, small ones hurt"],
    ["Fildes & Goodwin (2007), Against your better judgment? How organizations can improve their use of management judgment in forecasting, Interfaces 37(6)", "https://doi.org/10.1287/inte.1070.0309", "practical guidance on overrides"],
    ["Davydenko & Fildes (2013), Measuring forecasting accuracy: the case of judgmental adjustments to SKU-level demand forecasts, IJF 29(3)", "https://doi.org/10.1016/j.ijforecast.2012.09.002", "why MAPE can mislead about overrides, and AvgRelMAE"],
    ["Lawrence, Goodwin, O'Connor & Önkal (2006), Judgmental forecasting: a review of progress over the last 25 years, IJF 22(3)", "https://doi.org/10.1016/j.ijforecast.2006.03.007", "when human judgment helps and when it hurts"],
    ["Verma (2026), Forecast value add: reward-based action selection over probabilistic demand forecasts, arXiv 2611.12116", "https://arxiv.org/abs/2611.12116", "picks among values the forecast already gives, based on what scored best in similar past periods"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><g fill="currentColor"><rect x="8" y="8" width="70" height="9" opacity=".35"/><rect x="8" y="22" width="48" height="9" opacity=".6"/><rect x="8" y="36" width="40" height="9"/><rect x="8" y="50" width="54" height="9" opacity=".6"/></g><path d="M78 12 L56 26 M56 26 L48 40 M48 40 L62 54"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, fmt, css } = Lab;
    const H = 24, E = 12, MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const PROMO = new Set([2, 7, 10]); // evaluation months with a promotion (planners know about these)
    const STEPS = [
      { id: "naive", name: "Naive", desc: "last month's actual", col: "--muted" },
      { id: "stat", name: "Statistical", desc: "seasonal smoothing model", col: "--accent" },
      { id: "plan", name: "Planner override", desc: "statistical + planner judgment", col: "--violet" },
      { id: "cons", name: "Consensus", desc: "after the sales review", col: "--warm" },
    ];

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="fvc" aria-label="Actuals and each step's forecast over the evaluation year"></canvas>
          <div class="legend" id="leg"></div>
          <figcaption>The evaluation year. Shaded months had a promotion that the planners knew about but the statistical model could not see. Drag the violet or orange dots to override a month yourself.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">FVA stairstep report</h4>
          <div style="overflow-x:auto"><table id="stair" style="width:100%;border-collapse:collapse;font-size:.88rem;font-variant-numeric:tabular-nums"></table></div>
          <p class="hint" style="margin-top:8px">FVA = error of the earlier step − error of this step. Positive (green) means the step helped. Negative (red) means it made the forecast worse.</p>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Month by month, worked out</h4>
          <div style="overflow-x:auto"><table id="mon" style="width:100%;border-collapse:collapse;font-size:.82rem;font-variant-numeric:tabular-nums;font-family:var(--font-mono)"></table></div>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Let history pick the adjustment</h4>
          <p class="hint" style="margin:0 0 8px">Same product with the promotions taken out, but here demand grows faster this year than before, so the statistical forecast lags behind. Each month a rule picks one of four values from the statistical forecast: the base, a higher value (P75), a lower value (P25) or a bias-corrected value. It picks whichever had the smallest error over the previous <output id="lbV"></output> months without a promotion, and logs why.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px 18px;align-items:end">
            <div class="ctrl" style="margin:0;min-width:200px"><label for="lb">Months looked back <output id="lbV2"></output></label><input type="range" id="lb" min="2" max="12" step="1" value="6"></div>
            <div class="ctrl" style="margin:0;min-width:200px"><label for="gr">Extra growth this year <output id="grV"></output></label><input type="range" id="gr" min="0" max="8" step="1" value="6"></div>
            <label style="display:flex;gap:8px;align-items:center;font-size:.9rem"><input type="checkbox" id="pg" checked> Peak guard: never pick the lower value in peak months</label>
          </div>
          <div class="readouts" id="rro" style="margin:10px 0"></div>
          <div style="overflow-x:auto"><table id="rule" style="width:100%;min-width:620px;border-collapse:collapse;font-size:.82rem;font-variant-numeric:tabular-nums"></table></div>
        </div>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Which overrides help? A portfolio of 300 items</h4>
          <p class="hint" style="margin:0 0 8px">A simulated year of planner overrides on 300 items (3,600 item-months), built to show the pattern Fildes, Goodwin, Lawrence and Nikolopoulos (2009) found in 60,000 real forecasts. Large overrides usually come from real news (a promotion, a lost customer); small ones are mostly tinkering; and upward ones carry optimism. Items range from 5 to 5,000 units a month.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px 18px;align-items:end">
            <div class="ctrl" style="margin:0;min-width:200px"><label for="po">Planner optimism on upward overrides <output id="poV"></output></label><input type="range" id="po" min="0" max="40" step="5" value="20"></div>
            <div class="ctrl" style="margin:0;min-width:200px"><label for="pi">Share of overrides based on real news <output id="piV"></output></label><input type="range" id="pi" min="10" max="90" step="5" value="40"></div>
            <div class="ctrl" style="margin:0;min-width:200px"><label for="th">"Small" means under <output id="thV"></output></label><input type="range" id="th" min="5" max="40" step="5" value="15"></div>
          </div>
          <div class="readouts" id="pro" style="margin:10px 0"></div>
          <div style="overflow-x:auto"><table id="ptab" style="width:100%;min-width:620px;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums"></table></div>
          <p class="hint" style="margin-top:8px"><b>Relative MAE</b> = the override's MAE ÷ the statistical forecast's MAE on the same item-months; below 1 means the override helped. <b>AvgRelMAE</b> averages these ratios across items with a geometric mean, so a big item doesn't drown out the rest and one zero-error month can't blow it up (Davydenko and Fildes 2013).</p>
        </div>`,
      panel: `
        <div class="ctrl">
          <label for="met">Error measure</label>
          <select id="met"><option value="mape">MAPE</option><option value="wape">WAPE</option><option value="mae">MAE</option></select>
        </div>
        <div>
          <h4>Planner behaviour</h4>
          <div class="ctrl"><label for="ins">Uses promo knowledge <output id="insV"></output></label><input type="range" id="ins" min="0" max="1" step="0.05" value="0.8"></div>
          <div class="ctrl"><label for="pb">Optimism bias <output id="pbV"></output></label><input type="range" id="pb" min="-15" max="25" step="1" value="0"></div>
          <div class="ctrl"><label for="tk">Tinkering (random tweaks) <output id="tkV"></output></label><input type="range" id="tk" min="0" max="20" step="1" value="4"></div>
        </div>
        <div>
          <h4>Sales review</h4>
          <div class="ctrl"><label for="sb">Sales optimism <output id="sbV"></output></label><input type="range" id="sb" min="-15" max="30" step="1" value="10"></div>
        </div>
        <div class="readouts">
          <div class="ro"><b>Best step</b><span id="best"></span></div>
          <div class="ro"><b>Consensus vs naive</b><span id="total"></span></div>
        </div>
        <div class="btns">
          <button class="btn primary" id="reset" type="button">Rebuild overrides from sliders</button>
          <button class="btn" id="newd" type="button">New year of data</button>
        </div>`,
      notes: `
        <section>
          <h2>What FVA is</h2>
          <p>Forecast Value Added asks a simple question of every step in a forecasting process: did this step make the forecast more accurate than the step before it?</p>
          <div class="eq">FVA(step) = error(previous step) − error(step)</div>
          <p>Every step is also compared with the <b>naive forecast</b>, the free forecast you'd get with no effort at all. If a step can't beat naive, it is costing time and adding nothing.</p>
          <p>The method was popularized by Michael Gilliland in supply-chain forecasting. Studies of real companies often find that many manual overrides add negative value, especially small tweaks and optimistic ones.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Default settings: the planner uses promo knowledge and helps (green). Then the sales review adds 10% optimism and gives some of that back (red).</li>
            <li>Set "Uses promo knowledge" to 0. The planner's override is now just noise, and its FVA turns negative.</li>
            <li>Raise tinkering to 20. Small random tweaks feel productive but add error.</li>
            <li>Set sales optimism to 0. The consensus step now adds nothing, so FVA is about zero. A step that adds nothing is still worth questioning, because it costs time.</li>
            <li>Drag a single promo month's planner forecast to match the actual. See how much one good call is worth.</li>
            <li>In "Let history pick the adjustment", press "New year of data" a few times. With demand growing faster than the model expects, the rule usually beats the base forecast, mostly by picking the higher or bias-corrected value. Now set extra growth to 0: the base forecast is already right on average, so the rule just chases noise and its FVA turns negative. That is exactly why every adjustment should be tested against history.</li>
          </ol>
        </section>
        <section>
          <h2>Letting history pick the adjustment</h2>
          <p>A forecasting system often produces more than one number: the forecast itself, upper and lower values, quantiles, a bias-corrected version. Instead of a person choosing which to use, a rule can choose. For each month it asks which of those values would have scored best over recent similar periods, picks that one, and records the reason. That is FVA turned into an automatic rule: an adjustment is only used if it has earned its place against history.</p>
          <ul>
            <li>The rule can only choose values the forecast already has, so it can't invent a wild number.</li>
            <li>A guard for seasonal peaks stops it choosing the low value just before a peak, where running short costs most.</li>
            <li>The log of what was picked and why makes every adjustment auditable, unlike most manual overrides.</li>
            <li>It only helps when the base forecast is off in a way that persists, such as lagging a trend or a steady bias. If the base forecast is already right on average, switching between values just adds noise.</li>
            <li>It doesn't know about promotions, launches or lost customers. Well-informed planner overrides for those still add value on top.</li>
          </ul>
          <p>A 2026 paper (Verma, "Forecast Value Add: Reward-Based Action Selection") describes a rule like this in more detail. The author reports that across five retail and consumer-goods deployments over nine months it cut average WMAPE by 6.3% compared with the ML forecast and by 18.7% compared with statistical forecasts. Those are the author's own figures and have not yet been checked independently. The rule on this page is a simplified version of the idea.</p>
        </section>
        <section>
          <h2>Which overrides help: size and direction</h2>
          <p>The largest study of real overrides (Fildes, Goodwin, Lawrence and Nikolopoulos 2009: over 60,000 forecasts at four supply chain companies) found a consistent pattern:</p>
          <ul>
            <li><b>Large overrides tend to help</b>, because they usually reflect real information the model can't see.</li>
            <li><b>Small overrides add little or make things worse.</b> They cost planner time and mostly add noise.</li>
            <li><b>Downward overrides help more than upward ones.</b> Upward overrides are often optimistic: right direction, too far.</li>
          </ul>
          <p>The portfolio block above reproduces this with simulated data. Move the optimism slider to zero and upward overrides start to look like downward ones; lower the share based on real news and large overrides lose their value too. Two practical rules follow: set a minimum size for overrides (or ask for a reason code), and report FVA separately for upward and downward changes.</p>
          <h3>Measure it fairly</h3>
          <p>MAPE across a portfolio is dominated by small items with tiny actuals, and it rewards forecasts that are too low. Davydenko and Fildes (2013) showed that, on real adjustment data, MAPE and several other popular measures can give the wrong verdict on whether adjustments helped. Their recommendation: for each item, divide the adjusted forecast's MAE by the statistical forecast's MAE, then take the <b>geometric mean</b> of those ratios across items (AvgRelMAE). Below 1 means the overrides helped. The block shows MAPE next to it so you can see when they disagree.</p>
        </section>
        <section>
          <h2>Using FVA well</h2>
          <ul>
            <li>Measure over many items and months. One product for one year is a small sample, and FVA can swing by luck.</li>
            <li>Track bias as well as error. Optimistic overrides often show up as consistent negative bias (forecast above actual).</li>
            <li>Look for where overrides help (promos, launches, known events) and where they don't (routine months), then focus effort on the first.</li>
            <li>See <a href="#forecast-accuracy">forecast accuracy measures</a> for how MAPE, WAPE and MAE differ.</li>
          </ul>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const plot = new Plot($("#fvc"), { x: [-0.5, E - 0.5], pad: { l: 50 } });
    let seed = 3, act = [], hist = [], F = {}, dragging = null;

    function makeData() {
      const r = rng(seed), all = [];
      for (let t = 0; t < H + E; t++) {
        const m = t % 12, promo = t >= H && PROMO.has(t - H);
        all.push(Math.round(200 + 1.2 * t + 35 * Math.sin((2 * Math.PI * (m - 3)) / 12) + r.normal() * 14 + (promo ? 70 : 0)));
      }
      hist = all.slice(0, H); act = all.slice(H);
    }

    function statForecast() {
      // seasonal indices from the 24 months of history, then simple smoothing on the deseasonalized level
      const mean = hist.reduce((a, b) => a + b, 0) / H, idx = [];
      for (let m = 0; m < 12; m++) idx.push((hist[m] + hist[m + 12]) / 2 / mean);
      let L = hist[0] / idx[0];
      const a = 0.3, series = hist.concat(act), out = [];
      for (let t = 1; t < H + E; t++) {
        const f = L * idx[t % 12];
        if (t >= H) out.push(f);
        L = a * (series[t] / idx[t % 12]) + (1 - a) * L;
      }
      return out;
    }

    // full one-step statistical forecast for every month after the first (history + evaluation)
    function statAll(series) {
      const mean = hist.reduce((a, b) => a + b, 0) / H, idx = [];
      for (let m = 0; m < 12; m++) idx.push((hist[m] + hist[m + 12]) / 2 / mean);
      let L = hist[0] / idx[0];
      const out = [NaN];
      for (let t = 1; t < H + E; t++) { out.push(L * idx[t % 12]); L = 0.3 * (series[t] / idx[t % 12]) + 0.7 * L; }
      return { f: out, idx };
    }

    function ruleDraw() {
      const lb = +$("#lb").value, guard = $("#pg").checked, gr = +$("#gr").value;
      const act2 = act.map((a, i) => Math.round(a - (PROMO.has(i) ? 70 : 0) + gr * (i + 1))), series = hist.concat(act2), { f, idx } = statAll(series);
      $("#grV").textContent = "+" + gr + " a month";
      $("#lbV").textContent = lb; $("#lbV2").textContent = lb;
      const C = ["Base", "Higher (P75)", "Lower (P25)", "Bias-corrected"];
      const cand = (t) => {
        const e = [], ok = (s) => !(s >= H && PROMO.has(s - H)); for (let s = Math.max(1, t - 12); s < t; s++) if (ok(s)) e.push(series[s] - f[s]);
        const sd = Math.sqrt(e.reduce((a, v) => a + v * v, 0) / e.length);
        let sa = 0, sf = 0; for (let s = Math.max(1, t - lb); s < t; s++) if (ok(s)) { sa += series[s]; sf += f[s]; }
        return [f[t], f[t] + 0.674 * sd, f[t] - 0.674 * sd, f[t] * (sa / sf)];
      };
      const C2 = []; for (let t = 1; t < H + E; t++) C2[t] = cand(t);
      let eB = 0, eR = 0, sA = 0; const counts = [0, 0, 0, 0], rows = [];
      for (let i = 0; i < E; i++) {
        const t = H + i, peak = idx[t % 12] > 1.1, sc = [0, 0, 0, 0];
        // similar past periods: the last lb months without a promotion (promo spikes are the planner's job)
        const sim = []; for (let s = t - 1; s >= 1 && sim.length < lb; s--) if (!(s >= H && PROMO.has(s - H))) sim.push(s);
        sim.forEach((s) => C2[s].forEach((v, k) => (sc[k] += Math.abs(series[s] - v) / sim.length)));
        const allowed = [0, 1, 2, 3].filter((k) => !(guard && peak && k === 2));
        const pick = allowed.reduce((b, k) => (sc[k] < sc[b] ? k : b), allowed[0]);
        counts[pick]++;
        const v = C2[t][pick], base = C2[t][0], a = act2[i];
        eB += Math.abs(a - base); eR += Math.abs(a - v); sA += a;
        const why = pick === 0 ? `base had the lowest recent error (${fmt(sc[0], 2)})` : `recent error ${fmt(sc[pick], 2)} vs ${fmt(sc[0], 2)} for base`;
        const better = Math.abs(a - v) < Math.abs(a - base) - 0.5, worse = Math.abs(a - v) > Math.abs(a - base) + 0.5;
        rows.push(`<tr><td style="padding:4px 6px;border-bottom:1px solid var(--grid)">${MON[i]}${peak ? ` <span class="pill idle">peak</span>` : ""}</td><td style="text-align:right;padding:4px 6px;border-bottom:1px solid var(--grid);font-family:var(--font-mono)">${a}</td><td style="text-align:right;padding:4px 6px;border-bottom:1px solid var(--grid);font-family:var(--font-mono)">${Math.round(base)}</td><td style="padding:4px 6px;border-bottom:1px solid var(--grid)"><b>${C[pick]}</b> <span style="font-family:var(--font-mono)">${Math.round(v)}</span></td><td style="padding:4px 6px;border-bottom:1px solid var(--grid);color:var(--muted)">${why}${guard && peak && sc[2] < sc[pick] ? "; guard blocked the lower value" : ""}</td><td style="padding:4px 6px;border-bottom:1px solid var(--grid)">${better ? `<span style="color:var(--good)">better</span>` : worse ? `<span style="color:var(--bad)">worse</span>` : `<span style="color:var(--muted)">same</span>`}</td></tr>`);
      }
      const hd = (t, r) => `<th style="text-align:${r ? "right" : "left"};padding:4px 6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`;
      $("#rule").innerHTML = `<tr>${hd("month")}${hd("actual", 1)}${hd("base", 1)}${hd("rule's pick")}${hd("logged reason")}${hd("vs base")}</tr>` + rows.join("");
      const wB = (eB / sA) * 100, wR = (eR / sA) * 100, fv = wB - wR;
      $("#rro").innerHTML = `<div class="ro"><b>Base WAPE</b><span class="num">${wB.toFixed(1)}%</span></div><div class="ro"><b>Rule WAPE</b><span class="num">${wR.toFixed(1)}%</span></div><div class="ro"><b>FVA of the rule</b><span class="pill ${fv > 0.05 ? "ok" : fv < -0.05 ? "bad" : "idle"}">${fv > 0 ? "+" : ""}${fv.toFixed(1)} pts</span></div><div class="ro"><b>Picks</b><span>${C.map((c, k) => `${c.split(" ")[0]} ${counts[k]}`).join(", ")}</span></div>`;
    }

    function rebuild() {
      const r = rng(seed * 101), ins = +$("#ins").value, pb = +$("#pb").value / 100, tk = +$("#tk").value / 100, sb = +$("#sb").value / 100;
      F.naive = act.map((_, i) => (i ? act[i - 1] : hist[H - 1]));
      F.stat = statForecast();
      F.plan = F.stat.map((s, i) => Math.round(s * (1 + pb) + (PROMO.has(i) ? 70 * ins : 0) + s * tk * r.normal()));
      F.cons = F.plan.map((p) => Math.round(p * (1 + sb)));
    }

    function err(f, kind) {
      const e = act.map((a, i) => a - f[i]);
      if (kind === "mae") return e.reduce((s, v) => s + Math.abs(v), 0) / E;
      if (kind === "wape") return (e.reduce((s, v) => s + Math.abs(v), 0) / act.reduce((s, v) => s + v, 0)) * 100;
      return (e.reduce((s, v, i) => s + Math.abs(v) / act[i], 0) / E) * 100;
    }
    const bias = (f) => (act.reduce((s, a, i) => s + (a - f[i]), 0) / E);

    function draw() {
      $("#insV").textContent = Math.round(+$("#ins").value * 100) + "%";
      $("#pbV").textContent = (+$("#pb").value > 0 ? "+" : "") + $("#pb").value + "%";
      $("#tkV").textContent = "±" + $("#tk").value + "%";
      $("#sbV").textContent = (+$("#sb").value > 0 ? "+" : "") + $("#sb").value + "%";
      const kind = $("#met").value, unit = kind === "mae" ? "" : "%";
      const show = (v) => (kind === "mae" ? fmt(v, 1) : v.toFixed(1) + "%");

      const all = act.concat(...STEPS.map((s) => F[s.id]));
      if (!dragging) plot.y = [Math.min(...all) - 20, Math.max(...all) + 20];
      plot.clear();
      const g = plot.ctx;
      g.fillStyle = css("--warm-soft");
      PROMO.forEach((m) => g.fillRect(plot.sx(m - 0.5), plot.pad.t, plot.sx(m + 0.5) - plot.sx(m - 0.5), plot.ih));
      plot.axes({ xTicks: act.map((_, i) => i), xFormat: (v) => MON[v], yLabel: "units" });
      const xs = act.map((_, i) => i);
      STEPS.forEach((s) => plot.path(xs, F[s.id], css(s.col), s.id === "naive" ? 1.5 : 2, s.id === "naive" ? [3, 3] : [6, 4]));
      plot.path(xs, act, css("--ink"), 2.5);
      act.forEach((a, i) => plot.dot(i, a, 4.5, css("--ink"), css("--surface")));
      ["plan", "cons"].forEach((k) => F[k].forEach((v, i) => plot.dot(i, v, 4.5, css(STEPS.find((s) => s.id === k).col), css("--surface"))));
      $("#leg").innerHTML = `<span><i style="background:var(--ink)"></i>Actual</span>` + STEPS.map((s) => `<span><i style="background:var(${s.col})"></i>${s.name}</span>`).join("");

      const errs = STEPS.map((s) => err(F[s.id], kind)), mx = Math.max(...errs);
      const fvaCell = (v) => {
        const good = v > 0.0001, bad = v < -0.0001;
        return `<span class="pill ${good ? "ok" : bad ? "bad" : "idle"}">${v > 0 ? "+" : ""}${kind === "mae" ? fmt(v, 1) : v.toFixed(1) + " pts"}</span>`;
      };
      const th = (t, l) => `<th style="text-align:${l ? "left" : "right"};padding:6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`;
      $("#stair").innerHTML = `<tr>${th("Process step", 1)}${th(kind.toUpperCase(), 1)}${th("Bias")}${th("FVA vs naive")}${th("FVA vs previous step")}</tr>` +
        STEPS.map((s, i) => `<tr>
          <td style="padding:6px;border-bottom:1px solid var(--grid)"><b>${s.name}</b><br><span style="font-size:.78rem;color:var(--muted)">${s.desc}</span></td>
          <td style="padding:6px;border-bottom:1px solid var(--grid);min-width:150px"><div style="display:flex;align-items:center;gap:8px"><div style="height:12px;border-radius:3px;background:var(${s.col});width:${(errs[i] / mx) * 100}px"></div><span style="font-family:var(--font-mono)">${show(errs[i])}</span></div></td>
          <td style="padding:6px;border-bottom:1px solid var(--grid);text-align:right;font-family:var(--font-mono)">${(bias(F[s.id]) > 0 ? "+" : "") + bias(F[s.id]).toFixed(1)}</td>
          <td style="padding:6px;border-bottom:1px solid var(--grid);text-align:right">${i ? fvaCell(errs[0] - errs[i]) : "–"}</td>
          <td style="padding:6px;border-bottom:1px solid var(--grid);text-align:right">${i ? fvaCell(errs[i - 1] - errs[i]) : "–"}</td></tr>`).join("");

      const bi = errs.indexOf(Math.min(...errs));
      $("#best").innerHTML = `<span class="pill ok">${STEPS[bi].name}</span>`;
      const tot = errs[0] - errs[3];
      $("#total").innerHTML = `<span class="pill ${tot > 0 ? "ok" : "bad"}">${tot > 0 ? "+" : ""}${kind === "mae" ? fmt(tot, 1) : tot.toFixed(1) + " pts"}</span>`;

      const td = (t, c, extra = "") => `<td style="text-align:right;padding:4px 6px;border-bottom:1px solid var(--grid);${c ? "color:var(" + c + ");" : ""}${extra}">${t}</td>`;
      const ape = (f, a) => ((Math.abs(a - f) / a) * 100).toFixed(0) + "%";
      const hd = (t) => `<th style="text-align:right;padding:4px 6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted);font-family:var(--font-body)">${t}</th>`;
      $("#mon").innerHTML = `<tr>${hd("month")}${hd("actual")}${STEPS.map((s) => hd(s.name)).join("")}${hd("plan vs stat")}${hd("cons vs plan")}</tr>` +
        act.map((a, i) => {
          const eS = Math.abs(a - F.stat[i]), eP = Math.abs(a - F.plan[i]), eC = Math.abs(a - F.cons[i]);
          const verdict = (prev, cur) => (cur < prev - 0.5 ? `<span style="color:var(--good)">better</span>` : cur > prev + 0.5 ? `<span style="color:var(--bad)">worse</span>` : `<span style="color:var(--muted)">same</span>`);
          return `<tr style="${PROMO.has(i) ? "background:var(--warm-soft)" : ""}">${td(MON[i] + (PROMO.has(i) ? " promo" : ""), null, "font-family:var(--font-body)")}${td(a, null, "font-weight:600")}${STEPS.map((s) => td(`${Math.round(F[s.id][i])} <span style="color:var(--muted)">(${ape(F[s.id][i], a)})</span>`)).join("")}${td(verdict(eS, eP))}${td(verdict(eP, eC))}</tr>`;
        }).join("") + `<tr><td colspan="8" style="padding:6px;color:var(--muted);font-family:var(--font-body)">Bracketed numbers are each month's absolute percentage error.</td></tr>`;
    }

    // drag planner / consensus points
    const pos = (e) => { const r = plot.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const near = (px, py) => {
      let best = null, bd = 144;
      ["cons", "plan"].forEach((k) => F[k].forEach((v, i) => { const d = (plot.sx(i) - px) ** 2 + (plot.sy(v) - py) ** 2; if (d < bd) { bd = d; best = [k, i]; } }));
      return best;
    };
    plot.c.addEventListener("pointerdown", (e) => { const h = near(...pos(e)); if (h) { dragging = h; plot.c.setPointerCapture(e.pointerId); e.preventDefault(); } });
    plot.c.addEventListener("pointermove", (e) => {
      const [px, py] = pos(e);
      if (!dragging) { plot.c.style.cursor = near(px, py) ? "ns-resize" : "default"; return; }
      F[dragging[0]][dragging[1]] = Math.round(plot.iy(py)); draw();
    });
    const end = () => { dragging = null; draw(); };
    plot.c.addEventListener("pointerup", end);
    plot.c.addEventListener("pointercancel", () => (dragging = null));

    ["#ins", "#pb", "#tk", "#sb"].forEach((s) => $(s).addEventListener("input", () => { rebuild(); draw(); }));
    $("#met").addEventListener("change", draw);
    $("#reset").addEventListener("click", () => { rebuild(); draw(); });
    $("#newd").addEventListener("click", () => { seed++; makeData(); rebuild(); draw(); ruleDraw(); });
    $("#lb").addEventListener("input", ruleDraw);
    $("#gr").addEventListener("input", ruleDraw);
    $("#pg").addEventListener("change", ruleDraw);

    // ----- Portfolio: which overrides help (size and direction)
    function portfolio() {
      const opt = +$("#po").value / 100, pInfo = +$("#pi").value / 100, th = +$("#th").value / 100;
      $("#poV").textContent = Math.round(opt * 100) + "%"; $("#piV").textContent = Math.round(pInfo * 100) + "%"; $("#thV").textContent = Math.round(th * 100) + "%";
      const r = rng(4242), rows = [];
      for (let it = 0; it < 300; it++) {
        const scale = Math.exp(Math.log(5) + r() * Math.log(1000)); // 5 to 5,000 units
        for (let m = 0; m < 12; m++) {
          const S = scale * Math.exp(0.05 * r.normal());               // statistical forecast
          let shock = 0, adj = 0;
          if (r() < pInfo) {                                             // real news: demand really moves, planner sees it
            shock = (r() < 0.55 ? 1 : -1) * (0.15 + 0.45 * r());
            adj = shock * (0.6 + 0.6 * r());                            // right direction, rough size
          } else {
            adj = (r() < 0.6 ? 1 : -1) * (0.02 + 0.13 * r());           // tinkering, more often up
          }
          if (adj > 0) adj *= 1 + opt * 2;                              // optimism: upward overrides go too far
          const A = Math.max(0, Math.round(S * (1 + shock) * Math.exp(0.25 * r.normal())));
          rows.push({ it, A, S, F: S * (1 + adj), adj });
        }
      }
      const bucket = (x) => (Math.abs(x.adj) < th ? "small" : "large") + (x.adj > 0 ? " up" : " down");
      const names = ["small up", "large up", "small down", "large down"];
      const stats = (list) => {
        const n = list.length; if (!n) return null;
        let eS = 0, eF = 0, better = 0, sumA = 0, apeS = 0, apeF = 0, nape = 0; const per = new Map();
        for (const x of list) {
          const es = Math.abs(x.A - x.S), ef = Math.abs(x.A - x.F);
          eS += es; eF += ef; sumA += x.A; if (ef < es) better++;
          if (x.A > 0) { apeS += es / x.A; apeF += ef / x.A; nape++; }
          const q = per.get(x.it) || [0, 0]; q[0] += es; q[1] += ef; per.set(x.it, q);
        }
        let lg = 0, k = 0; per.forEach(([a, b]) => { if (a > 0 && b > 0) { lg += Math.log(b / a); k++; } });
        return { n, better: better / n, fva: (eS - eF) / sumA, rel: k ? Math.exp(lg / k) : NaN, mapeS: apeS / nape, mapeF: apeF / nape };
      };
      const all = stats(rows), kept = rows.map((x) => (Math.abs(x.adj) < th ? { ...x, F: x.S, adj: 0 } : x)), rule = stats(kept);
      const pc = (v, d = 1) => (v * 100).toFixed(d) + "%", sg = (v) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1) + " pts";
      const tone = (good) => `class="pill ${good ? "ok" : "bad"}"`;
      $("#pro").innerHTML = `
        <div class="ro"><b>FVA of all overrides (WAPE)</b><span ${tone(all.fva >= 0)}>${sg(all.fva)}</span></div>
        <div class="ro"><b>AvgRelMAE, all overrides</b><span ${tone(all.rel < 1)}>${all.rel.toFixed(3)}</span></div>
        <div class="ro"><b>MAPE: statistical → final</b><span class="num">${pc(all.mapeS)} → ${pc(all.mapeF)}</span></div>
        <div class="ro"><b>FVA if small overrides are dropped</b><span ${tone(rule.fva >= all.fva)}>${sg(rule.fva)}</span></div>`;
      const th_ = (t) => `<th style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line);font-weight:600">${t}</th>`;
      const td = (t, st = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--grid);${st}">${t}</td>`;
      $("#ptab").innerHTML = `<tr><th style="text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)">Override</th>${th_("Count")}${th_("Share that improved")}${th_("FVA (WAPE pts)")}${th_("AvgRelMAE")}</tr>` +
        names.map((nm) => {
          const st = stats(rows.filter((x) => bucket(x) === nm));
          if (!st) return `<tr><td style="padding:4px 8px">${nm}</td>${td("0")}${td("–")}${td("–")}${td("–")}</tr>`;
          const col = (g) => `color:var(${g ? "--good" : "--bad"});font-weight:600`;
          return `<tr><td style="padding:4px 8px;border-bottom:1px solid var(--grid)">${nm.replace("small", "Small").replace("large", "Large")} (${nm.includes("small") ? "under" : "over"} ${Math.round(th * 100)}%)</td>${td(st.n)}${td(pc(st.better, 0))}${td(sg(st.fva), col(st.fva >= 0))}${td(st.rel.toFixed(2), col(st.rel < 1))}</tr>`;
        }).join("");
    }
    ["#po", "#pi", "#th"].forEach((s) => $(s).addEventListener("input", portfolio));

    makeData(); rebuild(); draw(); ruleDraw(); portfolio();
    return watch([plot.c], (resized) => { if (resized) plot.resize(); draw(); });
  },
});
