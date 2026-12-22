Lab.register({
  id: "foundation-models",
  group: "Forecasting",
  title: "Foundation models for forecasting: what they are and where they fit",
  blurb: "Chronos-2, TimesFM, TiRex, Moirai and TabPFN-TS forecast a series they have never seen, with no training on your data. See how “zero-shot” works with a pattern-matching stand-in, then push a planned price outside its history and watch every model, old or new, lose its footing.",
  lede: "A time-series foundation model is trained once, on millions of unrelated series (electricity, traffic, sales, weather and a lot of made-up data), and then forecasts your series straight away. You pass in the history, and it returns a forecast with quantiles. You don't fit anything. That is a real advantage for new items, short histories and teams without a data scientist per product line. It doesn't remove two old rules. First, a model can only reflect patterns like ones it has seen. Second, a forecast that depends on a planned driver (price, promotion, weather) is only evidence inside the range of drivers the history covers. Below, the first figure forecasts by borrowing patterns from a library of other series, the core idea behind zero-shot forecasting. The second puts a planned price outside the past range.",
  quiz: [
    ["What does “zero-shot” mean for a forecasting model?", "The model forecasts your series without being trained or tuned on it. It was pre-trained on other series, and at forecast time it only reads your history as context. Fine-tuning means a little extra training on your own data first."],
    ["Why do foundation models scale each series (for example, divide by the mean absolute value of the context) before reading it?", "So a 5-a-week item and a 5,000-a-week item look the same to the model, and patterns learned on one can be used for the other. The forecast is multiplied back by the scale afterwards. The same idea is used in global ML models."],
    ["A 2026 break-even study suggests a rule for when a zero-shot foundation model is the right low-data choice. What is it?", "Fewer than about 700 training points and noticeable seasonality. In that case classical methods either lose to the zero-shot model or can't be fitted. Above that, run a short pilot and back-test, because no single method won on all datasets."],
    ["Your plan cuts the price to $2.10. Past prices ran from $2.60 to $3.20. A boosted-tree model and a foundation model both say “about +30%”. Should you trust them more because two different models agree?", "No. Both are outside their evidence. Trees predict as if the price were at the edge of the range ($2.60), and CovNovBench found that point error rose for pre-trained models in 52 of 54 such comparisons. Agreement between two guesses is not evidence. Use a small test, past deep-promo results or a judgement-based ceiling."],
    ["Your plan adds an end-cap display, which the item has never had. What will a model trained on this item's history predict for the display effect?", "Nothing useful. With no past display weeks, the display column is all zeros, so the model learns no effect (or an arbitrary one). This is “policy onset” in CovNovBench terms. Borrow the effect from other items that have had displays (a global model or a retrieval approach) or from a test."],
    ["On intermittent spare-parts demand, the most accurate forecaster (lowest MASE) gave a worse fill rate than less accurate ones. How can that happen?", "Fill rate depends on the direction of the bias, not just its size. A forecast that sits slightly low (for example, close to zero in zero-demand periods) can score well on accuracy and still under-stock. Judge intermittent-demand forecasts on the decision they drive, not on accuracy alone."],
  ],
  diy: {
    intro: "Two checks you can run in Excel before trusting any forecast that uses planned drivers, plus a hand-made version of the pattern-matching idea. History in rows 2–105: week in A, sales in B, price in C, promotion type in D (blank, \"price cut\", ...). The plan is in rows 110–117.",
    steps: [
      ["Range check for a numeric driver: is each planned price inside the past minimum and maximum?", "=IF(OR(C110>MAX($C$2:$C$105),C110<MIN($C$2:$C$105)),\"outside past range\",\"inside\")"],
      ["How far outside, as a share of the past range (0 = inside).", "=MAX(0,C110-MAX($C$2:$C$105),MIN($C$2:$C$105)-C110)/(MAX($C$2:$C$105)-MIN($C$2:$C$105))"],
      ["Range check for a category: has this promotion type ever appeared in the history?", "=IF(D110=\"\",\"none\",IF(COUNTIF($D$2:$D$105,D110)=0,\"NEW: never seen\",\"seen before\"))"],
      ["Scale the last 24 weeks of a series (the context) by its mean absolute value.", "=B82/AVERAGE(ABS($B$82:$B$105))   (enter as an array formula in older Excel, or use =B82/SUMPRODUCT(ABS($B$82:$B$105))/24)"],
      ["Do the same for a 24-week window from another item's history (or an earlier stretch of this one), then measure how alike the two shapes are.", "=SUMXMY2(scaled_context, scaled_window)/24"],
      ["Keep the windows with the smallest distance. The next 12 weeks after each one, times the context scale, are candidate futures. Their median is the forecast and their 10th and 90th percentiles give the range.", "=PERCENTILE.INC(candidate_futures_week1, 0.5)   =PERCENTILE.INC(candidate_futures_week1, 0.1)"],
      ["Back-test before you switch: compare the foundation model with seasonal naive and ETS on several past origins using MASE (see backtesting).", "=AVERAGE(ABS(actual-forecast))/AVERAGE(ABS(B14:B105-B2:B93))"],
    ],
  },
  deeper: [
    ["Ansari et al. (2024), Chronos: learning the language of time series, Transactions on Machine Learning Research, arXiv 2403.07815", "https://arxiv.org/abs/2403.07815", "scale, round to tokens, train a language model"],
    ["Ansari, Shchur et al. (2025), Chronos-2: from univariate to universal forecasting, arXiv 2510.15821", "https://arxiv.org/abs/2510.15821", "one pre-trained model for single series, groups of series and covariates"],
    ["Das, Kong, Sen & Zhou (2024), A decoder-only foundation model for time-series forecasting (TimesFM), ICML 2024, arXiv 2310.10688", "https://arxiv.org/abs/2310.10688", "Google's patch-based model"],
    ["Woo et al. (2024), Unified training of universal time series forecasting transformers (Moirai), ICML 2024, arXiv 2402.02592", "https://arxiv.org/abs/2402.02592", "Salesforce's any-variate model and the LOTSA training archive"],
    ["Auer et al. (2025), TiRex: zero-shot forecasting across long and short horizons with enhanced in-context learning, NeurIPS 2025, arXiv 2505.23719", "https://arxiv.org/abs/2505.23719", "a small recurrent (xLSTM) foundation model"],
    ["Hoo, Müller, Salinas & Hutter (2025), From tables to time: extending TabPFN-v2 to time series forecasting, arXiv 2501.02945", "https://arxiv.org/abs/2501.02945", "a tabular foundation model plus calendar features"],
    ["Pan, Selvam, Mahoney et al. (2026), CovNovBench: a benchmark for evaluating time series foundation models under covariate novelty, arXiv 2611.33732", "https://arxiv.org/abs/2611.33732", "error rose in 52 of 54 comparisons when planned drivers left their past range"],
    ["Tan Jerome & Simon (2026), When do foundation models pay off? A break-even analysis of pretrained time series forecasters, arXiv 2607.04919", "https://arxiv.org/abs/2607.04919", "the “under 700 points and seasonal” rule"],
    ["Chin, Cheng & Gunawan (2026), Accuracy is not service: a decision-aware benchmark for intermittent-demand forecasting, arXiv 2609.13840", "https://arxiv.org/abs/2609.13840", "accuracy rank and service rank pointed in opposite directions"],
    ["Iyer & Dabbeeru (2026), Forecasting retail sales at every grain: trees, foundation models, transformers and world models compared on four public data sets, arXiv 2610.25170", "https://arxiv.org/abs/2610.25170", "trained models fed the price and promotion plan, against pre-trained ones"],
    ["Hyndman (2026), Evaluating time series foundation model claims, Hyndsight blog", "https://robjhyndman.com/hyndsight/foundation_models.html", "how to read the benchmark claims"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22 L12 16 L20 20 L28 12" stroke-opacity=".35"/><path d="M4 34 L12 30 L20 34 L28 26" stroke-opacity=".35"/><path d="M4 46 L12 42 L20 46 L28 38" stroke-opacity=".35"/><rect x="34" y="14" width="22" height="34" rx="4"/><path d="M40 24 H50 M40 31 H50 M40 38 H50" stroke-opacity=".6"/><path d="M56 31 H62"/><path d="M62 36 C70 30 76 24 92 18" /><path d="M62 36 C70 34 78 34 92 34" stroke-opacity=".45" stroke-dasharray="3 3"/><path d="M62 36 C70 38 78 44 92 50" stroke-opacity=".45" stroke-dasharray="3 3"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab;
    const $ = (s) => root.querySelector(s);
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const two = (a, b) => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px">${a}${b}</div>`;
    const fig = (id, t, h, al, cls = "") => `<figure class="plot ${cls}" style="margin:0"><div style="padding:4px 6px 0">${h4(t)}</div><canvas id="${id}" style="height:${h}px" aria-label="${al}"></canvas><figcaption id="${id}Cap"></figcaption></figure>`;
    const key = (c, t, dash, dot) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:12px">${dot ? `<svg width="10" height="10"><circle cx="5" cy="5" r="3.5" fill="${c}"/></svg>` : `<svg width="20" height="8"><path d="M1 4 H19" stroke="${c}" stroke-width="2.5" ${dash ? 'stroke-dasharray="4 3"' : ""}/></svg>`}${t}</span>`;
    const band = (c, t) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:12px"><i style="display:inline-block;width:16px;height:10px;background:${c}"></i>${t}</span>`;

    const SER = [["seasonal", "Seasonal"], ["trend", "Trend + season"], ["short", "Short history"], ["intermittent", "Intermittent"], ["shift", "Level shift"]];
    const SHAPES = [["linear", "Straight line"], ["flat", "Levels off"], ["steep", "Gets steeper"]];
    const MECH = [["cut", "Price cut only"], ["display", "Add an end-cap display (never done before)"]];
    let ser = "seasonal", shape = "steep", mech = "cut", seed = 4;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide" style="margin:0 0 6px"><div style="padding:4px 6px 0">${h4("1 · Zero-shot: forecast by borrowing patterns from other series")}</div>
          <canvas id="f1" style="height:290px" aria-label="Monthly history, the context window, and forecasts from the pattern-matching stand-in, Holt-Winters and seasonal naive"></canvas>
          <div class="legend" style="padding:0 8px;font-size:.82rem;color:var(--muted)">${key("var(--ink)", "History")}${key("var(--ink)", "What actually happened", false, true)}${band("var(--accent-soft)", "Pattern-matcher 10–90% range")}${key("var(--accent)", "Pattern-matcher median")}${key("var(--warm)", "Holt-Winters (fitted to this series)")}${key("var(--violet)", "Seasonal naive", true)}</div>
          <figcaption id="f1Cap"></figcaption></figure>
        ${two(fig("f2", "Where the forecast came from: the three closest windows", 220, "The scaled context and the three most similar windows from the library, with what followed each"),
          `<div class="plot" style="padding:12px 14px;min-width:0">${h4("Score on the 12 months that followed")}<div id="sc1"></div></div>`)}
        <figure class="plot wide" style="margin:18px 0 6px"><div style="padding:4px 6px 0">${h4("2 · A planned price outside the history")}</div>
          <canvas id="f3" style="height:290px" aria-label="Weekly sales against price: past weeks, the true response, and what three models predict across prices"></canvas>
          <div class="legend" style="padding:0 8px;font-size:.82rem;color:var(--muted)">${key("var(--muted)", "Past weeks (season taken out)", false, true)}${key("var(--ink)", "True response (hidden from the models)", true)}${key("var(--violet)", "Linear regression")}${key("var(--warm)", "Boosted trees")}${key("var(--accent)", "Nearest past weeks (k-NN)")}${band("var(--good)", "Past price range")}</div>
          <figcaption id="f3Cap"></figcaption></figure>
        ${two(fig("f4", "Forecast error at each planned price", 230, "Absolute percentage error of each model across planned prices, with the past price range shaded"),
          `<div class="plot" style="padding:12px 14px;min-width:0">${h4("Range check for the plan")}<div id="rc"></div><div id="sc2" style="margin-top:10px"></div></div>`)}`,
      panel: `
        <h4 style="margin:0">1 · Zero-shot forecast</h4>
        <p class="hint" style="margin:0">A library of 400 simulated monthly series stands in for the pre-training data. The pattern-matcher never fits anything to your series.</p>
        <div class="ctrl"><label>Your series</label><div class="seg" id="ss" style="flex-wrap:wrap;grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(96px,1fr))">${SER.map(([k, n]) => `<button type="button" data-s="${k}" aria-pressed="${k === ser}">${n}</button>`).join("")}</div></div>
        <div class="ctrl"><label for="ctx">Context it reads (months) <output id="ctxV"></output></label><input type="range" id="ctx" min="6" max="48" step="6" value="24"></div>
        <div class="ctrl"><label for="kk">Windows it borrows from <output id="kkV"></output></label><input type="range" id="kk" min="5" max="80" step="5" value="40"></div>
        <div class="readouts" id="ro1"></div>
        <h4 style="margin:12px 0 0">2 · Planned price</h4>
        <p class="hint" style="margin:0">Two years of weekly sales of one item. Past prices ran from about $2.60 to $3.20. The shapes below describe deep cuts; for the two curved ones, a price above $3.20 also loses customers faster than a straight line says.</p>
        <div class="ctrl"><label for="pp">Planned price <output id="ppV"></output></label><input type="range" id="pp" min="1.8" max="3.8" step="0.05" value="2.1"></div>
        <div class="ctrl"><label>How sales really respond outside $2.60–$3.20</label><div class="seg" id="sh">${SHAPES.map(([k, n]) => `<button type="button" data-h="${k}" aria-pressed="${k === shape}">${n}</button>`).join("")}</div></div>
        <div class="ctrl"><label>Promotion type in the plan</label><div class="seg" id="mc" style="grid-auto-flow:row">${MECH.map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${k === mech}">${n}</button>`).join("")}</div></div>
        <div class="readouts" id="ro2"></div>
        <div class="btns"><button class="btn" id="resim" type="button">New data</button><button class="btn" id="reset" type="button">Reset</button></div>`,
      notes: `
        <section>
          <h2>What a foundation model does</h2>
          <ol>
            <li><b>Scale.</b> Divide the recent history (the <i>context</i>) by its average size, so every series looks alike in scale.</li>
            <li><b>Cut into pieces.</b> Most models chop the context into short patches (for example 16 or 32 points) and turn each into a token, much as a language model turns words into tokens. Chronos goes further and rounds each value into one of a few thousand bins.</li>
            <li><b>Read with a big network.</b> A transformer (TimesFM, Chronos, Moirai) or a recurrent xLSTM (TiRex) reads the tokens. It was trained on billions of points to predict what comes next, so it has seen a huge variety of shapes: seasons, trends, spikes, regime changes.</li>
            <li><b>Return quantiles.</b> The output is usually a set of quantiles (10%, 50%, 90% and so on) for each future step, multiplied back by the scale.</li>
          </ol>
          <p>The pattern-matcher in figure 1 does a crude version of steps 1 and 3. It scales your context, finds the most similar windows in a library of other series, and uses what came after them as the forecast. A real model learns far richer patterns than a nearest-window search. The idea is the same, though: <b>the forecast comes from patterns seen in other data, not from a model fitted to yours.</b> That's why it works on a short history, and why it can't know about something unlike anything it has seen. For each step worked through on Chronos (tokens, sampling, patches, quantiles, text steering), see <a href="#chronos-inside">inside Chronos</a>. For the network itself, see <a href="#attention">attention</a>, <a href="#transformer">the transformer block</a> and <a href="#rnn-lstm">RNNs and LSTMs</a>. For deep models trained on your own data (N-BEATS, TFT, PatchTST), see <a href="#deep-learning-forecasting">do you need deep learning for forecasting?</a> To try real ones on your own numbers, load the Chronos models in the <a href="#forecast-lab">forecast lab</a>.</p>
        </section>
        <section>
          <h2>The main models (late 2026)</h2>
          <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.86rem">
            <tr>${["Model", "From", "Takes drivers?", "Good at", "Watch out for"].map((t) => `<th style="text-align:left;padding:6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`).join("")}</tr>
            ${[
              ["Chronos-3", "Amazon, Dec 2026", "Yes, like Chronos-2, plus written notes about future events (text steering)", "Amazon reports even its smallest size beats Chronos-2; can forecast totals over the horizon directly", "All results so far are Amazon's own; text steering needs an LLM on Bedrock; fine-tuning not released yet (see <a href=\"#chronos-inside\">inside Chronos</a>)"],
              ["Chronos-2", "Amazon, Oct 2025", "Yes: past-only and known-future, numeric and categorical; also groups of related series", "A strong all-round default; led the fev-bench covariate benchmark at launch (90.7% win rate)", "Its multivariate and covariate skills were learned from synthetic data; check the size of the gain on your own data"],
              ["TimesFM-2.5", "Google", "Yes, through an added regression step on the covariates", "Long contexts, univariate accuracy", "Slower than Chronos-2 and TiRex in the Chronos-2 paper's run-time table"],
              ["TiRex / TiRex-2", "NXAI, Linz (xLSTM)", "TiRex-2: yes", "Small and fast, strong on short and long horizons; can update as new points stream in", "Newer, with fewer independent checks so far"],
              ["Moirai", "Salesforce", "Yes, any number of variables", "Multivariate series of mixed frequency", "The 1.x versions now trail the newer models on public leaderboards"],
              ["TimeH2O", "H2O.ai, Dec 2026", "Yes, through an add-on for known future inputs", "Reported first on fev-bench (50.8% skill) as of October 2026", "The authors' own leaderboard claim; few independent checks yet"],
              ["TabPFN-TS", "Prior Labs", "Yes: known-future drivers become columns", "Drivers known in advance (holidays, prices); small and cheap", "Its own paper notes it cannot extend a trend beyond the range of past values, like tree models"],
            ].map((r) => `<tr>${r.map((c, i) => `<td style="padding:6px;border-bottom:1px solid var(--grid);vertical-align:top">${i ? c : `<b>${c}</b>`}</td>`).join("")}</tr>`).join("")}
          </table></div>
          <p>Leaderboards move every month, and the gaps between the top models are often within the noise (see the <a href="#research">Research</a> tab). Pick two or three, and back-test them on your own data against seasonal naive and ETS (see <a href="#backtesting">backtesting</a>).</p>
        </section>
        <section>
          <h2>Where they fit alongside the classic methods</h2>
          <ul>
            <li><b>Short histories and new items</b> are where they earn their keep. A 2026 break-even study across 30 datasets found the zero-shot model was the right low-data choice when there were fewer than about 700 points and clear seasonality. Fine-tuning rarely helped and could hurt short series. In figure 1, choose “Short history”: Holt-Winters can't estimate a season from 15 months, while the pattern-matcher still finds one.</li>
            <li><b>Many series, few people.</b> One model with no per-series fitting is cheap to run across thousands of items. It's a good baseline to beat, or a good member of an <a href="#ensemble-forecasts">ensemble</a>.</li>
            <li><b>Long, stable histories</b> are where classic methods are usually just as good, cheaper and easier to explain. Classical methods were the best choice on 14 of the 30 datasets in the break-even study for at least some history lengths.</li>
            <li><b>Intermittent demand</b> is not settled. In a spare-parts benchmark of 38 methods, the ranking by accuracy and the ranking by order fill rate were negatively correlated (−0.555). Service tracked the direction of the bias more than its size. A simple correction to Chronos-2's scaling lifted the fill proxy from 77.5% to 92.0%. Judge these forecasts on the stock decision (see <a href="#intermittent-demand">Croston</a> and <a href="#censored-demand">censored demand</a>).</li>
            <li><b>Price and promotion plans.</b> In a 2026 retail study on four public datasets (M5, Dominick's, Breakfast at the Frat and Favorita), models trained on the retailer's own data with the price and promotion plan (LightGBM and a “world model”) were the ones to beat. The average of the two had the lowest error in 22 of 27 grain-and-dataset cases. Pre-trained models were in the comparison but didn't lead. Your own promo history is information a pre-trained model doesn't have (see <a href="#global-forecasting">global ML forecasting</a> and <a href="#promo-regression">promotion models</a>).</li>
          </ul>
        </section>
        <section>
          <h2>The range check: CovNovBench</h2>
          <p>Models that accept drivers are tempting for “what if” questions: what if we cut the price further than ever? CovNovBench (Amazon Science, November 2026) tested six such models zero-shot: TabPFN-TS, TabICL-v2, ApolloPFN, Chronos-2, TimesFM-2.5 and Moirai-1.1. It used 88,476 series from medical, river-flow and simulated data. It defines two kinds of <b>covariate novelty</b>:</p>
          <ul>
            <li><b>Out of support:</b> a numeric driver goes above its past maximum or below its past minimum (a price lower than ever).</li>
            <li><b>A new policy:</b> a category that never appeared in that series' history, either the first-ever use of a lever (policy onset) or a switch to a new one (policy switch). The end-cap display in figure 2 is an example.</li>
          </ul>
          <p>Scaled error was higher than in the matched in-range case in <b>52 of 54</b> comparisons. On simulated cancer-treatment data, a never-seen treatment raised error 24 to 57 times. Directional accuracy, meaning whether the model even called up or down correctly, was often close to a coin toss. The best model changed from dataset to dataset. The study had no classic baselines, but figure 2 shows the same problem for regression, trees and nearest neighbours.</p>
          <ul>
            <li><b>Trees and nearest neighbours go flat</b> outside the range. They predict as if the price were at the edge of what they've seen.</li>
            <li><b>Linear regression keeps the straight line.</b> That is right only if the response really stays straight. In figure 2 it fails when the response levels off or gets steeper.</li>
            <li><b>A new category gets no effect at all</b>, because the column was always zero in the history.</li>
          </ul>
          <p><b>The rule: before trusting any model, check that every planned driver sits inside its training range, and that every planned category has been seen before.</b> If one doesn't, treat the forecast as a guess. Compare it with past deep promotions, borrow the effect from items that have done it (a global model, or the retrieval idea the CovNovBench authors suggest), or run a small test (see <a href="#ab-power">A/B tests</a>). The same check now appears on the <a href="#promo-regression">promotion</a>, <a href="#dynamic-regression">dynamic regression</a> and <a href="#global-forecasting">global forecasting</a> pages.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Choose “Short history”. Holt-Winters falls back to simple smoothing (no season), and the pattern-matcher usually wins.</li>
            <li>Choose “Seasonal” with a 24-month context. With six years of clean history, Holt-Winters usually matches or beats the pattern-matcher.</li>
            <li>Choose “Level shift”, then cut the context to 6 months. A short context sees only the new level, so the forecast adjusts quickly, but the season is harder to recognise.</li>
            <li>In figure 2, slide the planned price from $3.00 down to $1.80. The error chart stays low inside the green band, then climbs for the trees and k-NN. Switch to “Straight line”: now linear regression is right, but only because the truth happened to be straight.</li>
            <li>Choose “Add an end-cap display”. The true sales jump by 25%, every model misses it, and the range check flags the new promotion type.</li>
          </ol>
        </section>`,
    });

    // ---------------- Part 1: zero-shot by pattern matching
    const PER = 12, LEN = 120, NLIB = 400, HZ = 12;
    let LIB = null;
    function makeSeries(r, kind, n) {
      const out = [];
      if (kind === "intermittent") {
        const p = 0.15 + 0.3 * r(), mu = 2 + 6 * r();
        for (let t = 0; t < n; t++) out.push(r() < p ? Math.max(1, Math.round(mu * Math.exp(0.4 * r.normal()))) : 0);
        return out;
      }
      const L = 20 + 200 * r(), amp = kind === "flat" ? 0.05 * r() : 0.5 * r(), ph = r() * PER, g = kind === "trend" ? 0.004 + 0.012 * r() : (r() - 0.45) * 0.008, nz = 0.04 + 0.18 * r();
      const shiftAt = kind === "shift" ? Math.floor(n * (0.3 + 0.5 * r())) : -1, shiftBy = 0.5 + r();
      for (let t = 0; t < n; t++) {
        const lvl = L * (1 + g * t) * (shiftAt >= 0 && t >= shiftAt ? shiftBy : 1);
        out.push(Math.max(0, lvl * (1 + amp * Math.sin((2 * Math.PI * (t + ph)) / PER)) * (1 + nz * r.normal())));
      }
      return out;
    }
    function buildLib() {
      const r = rng(101), kinds = ["seasonal", "seasonal", "seasonal", "trend", "flat", "shift", "intermittent"];
      LIB = [];
      for (let i = 0; i < NLIB; i++) LIB.push(makeSeries(r, kinds[Math.floor(r() * kinds.length)], LEN));
    }
    function target() {
      const r = rng(seed * 7 + 3), n = ser === "short" ? 15 : 72, all = [];
      if (ser === "intermittent") { for (let t = 0; t < n + HZ; t++) all.push(r() < 0.3 ? 1 + Math.round(4 * r()) : 0); }
      else {
        const L = 120, amp = ser === "trend" ? 0.18 : 0.35, g = ser === "trend" ? 0.012 : 0.003, nz = 0.08;
        for (let t = 0; t < n + HZ; t++) {
          const lvl = L * (1 + g * t) * (ser === "shift" && t >= n - 9 ? 0.6 : 1);
          all.push(Math.max(0, lvl * (1 + amp * Math.sin((2 * Math.PI * (t + 2)) / PER)) * (1 + nz * r.normal())));
        }
      }
      return { y: all.slice(0, n), fut: all.slice(n), n };
    }
    const mabs = (a) => a.reduce((s, v) => s + Math.abs(v), 0) / a.length || 1;
    function patternMatch(y, C, K) {
      C = Math.min(C, y.length);
      const ctx = y.slice(-C), s = mabs(ctx), z = ctx.map((v) => v / s), best = [];
      for (let j = 0; j < LIB.length; j++) {
        const S = LIB[j];
        for (let a = 0; a + C + HZ <= S.length; a++) {
          let m = 0; for (let k = 0; k < C; k++) m += Math.abs(S[a + k]);
          m = m / C || 1;
          let d = 0; for (let k = 0; k < C; k++) { const e = S[a + k] / m - z[k]; d += e * e; if (best.length === K && d >= best[K - 1].d * C) break; }
          d /= C;
          if (best.length < K || d < best[best.length - 1].d) {
            best.push({ d, j, a, m }); best.sort((u, v) => u.d - v.d); if (best.length > K) best.pop();
          }
        }
      }
      const paths = best.map((b) => LIB[b.j].slice(b.a + C, b.a + C + HZ).map((v) => (v / b.m) * s));
      const q = (h, p) => { const col = paths.map((pt) => pt[h]).sort((u, v) => u - v), i = p * (col.length - 1), lo = Math.floor(i); return col[lo] + (col[Math.min(lo + 1, col.length - 1)] - col[lo]) * (i - lo); };
      const Q = [0.1, 0.5, 0.9].map((p) => Array.from({ length: HZ }, (_, h) => q(h, p)));
      return { C, s, z, best, paths, q10: Q[0], q50: Q[1], q90: Q[2] };
    }
    function holtWinters(y) {
      const n = y.length;
      if (n < 2 * PER) { // too short for a season: simple exponential smoothing
        let best = null;
        for (const a of [0.1, 0.2, 0.3, 0.5, 0.7]) { let l = y[0], sse = 0; for (let t = 1; t < n; t++) { sse += (y[t] - l) ** 2; l = a * y[t] + (1 - a) * l; } if (!best || sse < best.sse) best = { sse, l, a }; }
        return { f: Array(HZ).fill(best.l), seasonal: false, a: best.a };
      }
      let best = null;
      for (const a of [0.1, 0.2, 0.4, 0.6]) for (const b of [0, 0.05, 0.15]) for (const g of [0.05, 0.2, 0.4]) {
        let l = y.slice(0, PER).reduce((s, v) => s + v, 0) / PER, tr = (y.slice(PER, 2 * PER).reduce((s, v) => s + v, 0) / PER - l) / PER;
        const S = y.slice(0, PER).map((v) => v - l); let sse = 0;
        for (let t = PER; t < n; t++) {
          const f = l + tr + S[t % PER], e = y[t] - f; sse += e * e;
          const lp = l; l = a * (y[t] - S[t % PER]) + (1 - a) * (l + tr); tr = b * (l - lp) + (1 - b) * tr; S[t % PER] = g * (y[t] - l) + (1 - g) * S[t % PER];
        }
        if (!best || sse < best.sse) best = { sse, l, tr, S: S.slice(), a, b, g };
      }
      return { f: Array.from({ length: HZ }, (_, h) => Math.max(0, best.l + (h + 1) * best.tr + best.S[(n + h) % PER])), seasonal: true, a: best.a, b: best.b, g: best.g };
    }
    const snaive = (y) => Array.from({ length: HZ }, (_, h) => (y.length >= PER ? y[y.length - PER + (h % PER)] : y[y.length - 1]));
    function mase(y, f, act) {
      const m = y.length > PER + 1 ? PER : 1; let d = 0, c = 0;
      for (let t = m; t < y.length; t++) { d += Math.abs(y[t] - y[t - m]); c++; }
      const sc = d / c || 1; return act.reduce((s, v, h) => s + Math.abs(v - f[h]), 0) / act.length / sc;
    }

    // ---------------- Part 2: a planned price outside the history
    const NW = 104, PLO = 2.6, PHI = 3.2, NOISE = 14;
    const seas = (t) => 1 + 0.2 * Math.sin((2 * Math.PI * t) / 52);
    function resp(p) {
      let v = 200 - 160 * (p - 3);
      if (shape === "flat" && p < PLO) v = 200 - 160 * (PLO - 3) + 25 * (PLO - p);
      if (shape === "steep" && p < PLO) v += 450 * (PLO - p) ** 2;
      if (shape !== "linear" && p > PHI) v -= 260 * (p - PHI) ** 2;
      return Math.max(0, v);
    }
    let W = null;
    function simWeeks() {
      const r = rng(seed * 13 + 1); W = [];
      for (let t = 0; t < NW; t++) {
        const promo = r() < 0.3, p = promo ? +(PLO + 0.3 * r()).toFixed(2) : +(3 + 0.2 * r()).toFixed(2);
        W.push({ t, p: t === 5 ? PLO : t === 9 ? PHI : p, promo: promo || t === 5, e: r.normal() });
      }
    }
    let M2 = null;
    function fit2() {
      const rows = W.map((w) => ({ x: [w.p, Math.sin((2 * Math.PI * w.t) / 52), Math.cos((2 * Math.PI * w.t) / 52)], y: seas(w.t) * resp(w.p) + NOISE * w.e }));
      // linear regression: y = b0 + b1 p + b2 sin + b3 cos
      const X = rows.map((r) => [1, ...r.x]), k = 4, A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => X.reduce((s, x) => s + x[i] * x[j], 0))), b = Array.from({ length: k }, (_, i) => X.reduce((s, x, n) => s + x[i] * rows[n].y, 0));
      const beta = Lab.solve(A, b);
      const gb = Lab.gbm.fit(rows.map((r) => r.x), rows.map((r) => r.y), { trees: 150, depth: 2, lr: 0.1, minLeaf: 5, bins: 24 });
      // k-NN: average the 8 past weeks with the closest price (sales with the season taken out)
      const ds = rows.map((r, i) => ({ p: r.x[0], y: r.y / seas(W[i].t) }));
      const knn = (p) => ds.map((q) => ({ d: Math.abs(q.p - p), y: q.y })).sort((u, v) => u.d - v.d).slice(0, 8).reduce((s, v) => s + v.y, 0) / 8;
      M2 = {
        rows, beta, knn,
        lin: (p) => beta[0] + beta[1] * p, // at average season (sin and cos average to 0)
        gbm: (p) => (gb.predict([p, 0, 1]) + gb.predict([p, 0, -1]) + gb.predict([p, 1, 0]) + gb.predict([p, -1, 0])) / 4, // averaged over the season
      };
    }
    const truth = (p) => resp(p) * (mech === "display" ? 1.25 : 1);

    // ---------------- Drawing
    let P1, P2, P3, P4, R1 = null, key1 = "";
    const P = () => ({ C: +$("#ctx").value, K: +$("#kk").value, pp: +$("#pp").value });
    function fill(plot, xs, lo, hi, color) {
      plot.clip((g) => { g.fillStyle = color; g.beginPath(); xs.forEach((x, i) => (i ? g.lineTo(plot.sx(x), plot.sy(hi[i])) : g.moveTo(plot.sx(x), plot.sy(hi[i])))); for (let i = xs.length - 1; i >= 0; i--) g.lineTo(plot.sx(xs[i]), plot.sy(lo[i])); g.closePath(); g.fill(); });
    }
    const vband = (plot, a, b, color) => plot.clip((g) => { g.fillStyle = color; g.fillRect(plot.sx(a), plot.pad.t, plot.sx(b) - plot.sx(a), plot.ih); });
    const vline = (plot, x, color, dash) => plot.clip((g) => { g.strokeStyle = color; g.lineWidth = 1.5; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(plot.sx(x), plot.pad.t); g.lineTo(plot.sx(x), plot.h - plot.pad.b); g.stroke(); });

    function compute1() {
      const p = P(), k = `${ser}|${seed}|${p.C}|${p.K}`;
      if (k === key1 && R1) return R1;
      const T = target(), pm = patternMatch(T.y, p.C, p.K), hw = holtWinters(T.y), sn = snaive(T.y);
      const cover = T.fut.filter((v, h) => v >= pm.q10[h] - 1e-9 && v <= pm.q90[h] + 1e-9).length;
      key1 = k;
      R1 = { T, pm, hw, sn, cover, m: { pm: mase(T.y, pm.q50, T.fut), hw: mase(T.y, hw.f, T.fut), sn: mase(T.y, sn, T.fut) } };
      return R1;
    }

    function draw(resize) {
      const p = P();
      $("#ctxV").textContent = p.C; $("#kkV").textContent = p.K; $("#ppV").textContent = `$${p.pp.toFixed(2)}`;
      const { T, pm, hw, sn, cover, m } = compute1(), n = T.n;
      // figure 1
      const xsH = T.y.map((_, i) => i + 1), xsF = Array.from({ length: HZ }, (_, h) => n + h + 1);
      const all = [...T.y, ...T.fut, ...pm.q90, ...hw.f, ...sn];
      const yhi = Math.max(...all) * 1.08 || 1;
      if (!P1 || resize) P1 = new Plot($("#f1"), { pad: { l: 46, r: 14, t: 14, b: 32 } });
      P1.x = [0.5, n + HZ + 0.5]; P1.y = [0, yhi]; P1.clear();
      vband(P1, n - pm.C + 0.5, n + 0.5, css("--accent-soft"));
      for (let k = n - pm.C + 0.5; k < n; k += 6) vline(P1, k, css("--line"), [2, 3]);
      P1.axes({ xLabel: "month", yFormat: (v) => fmt(v, 0) });
      vline(P1, n + 0.5, css("--muted"), [4, 4]);
      fill(P1, [n, ...xsF], [T.y[n - 1], ...pm.q10], [T.y[n - 1], ...pm.q90], css("--accent-soft"));
      P1.path(xsH, T.y, css("--ink"), 1.6);
      P1.path([n, ...xsF], [T.y[n - 1], ...pm.q50], css("--accent"), 2.4);
      P1.path([n, ...xsF], [T.y[n - 1], ...hw.f], css("--warm"), 2);
      P1.path([n, ...xsF], [T.y[n - 1], ...sn], css("--violet"), 1.6, [5, 4]);
      T.fut.forEach((v, h) => P1.dot(xsF[h], v, 3, css("--ink")));
      $("#f1Cap").innerHTML = `The shaded block is the <b>context</b>: the last ${pm.C} months the pattern-matcher reads, cut into 6-month patches like the tokens of a real model. It searched ${NLIB} library series (${fmt(NLIB * (LEN - pm.C - HZ + 1), 0)} windows) and kept the ${p.K} closest shapes. ${hw.seasonal ? "Holt-Winters was fitted to this series alone." : `<b>Only ${n} months of history:</b> too short for Holt-Winters to estimate a season, so it falls back to simple smoothing.`}`;

      // figure 2: closest windows
      if (!P2 || resize) P2 = new Plot($("#f2"), { pad: { l: 40, r: 10, t: 10, b: 28 } });
      const top = pm.best.slice(0, 3), xs2 = Array.from({ length: pm.C + HZ }, (_, i) => i - pm.C + 1);
      const ys2 = top.map((b) => LIB[b.j].slice(b.a, b.a + pm.C + HZ).map((v) => v / b.m));
      const lo2 = Math.min(0, ...ys2.flat(), ...pm.z), hi2 = Math.max(...ys2.flat(), ...pm.z) * 1.08 || 1;
      P2.x = [xs2[0] - 0.5, HZ + 0.5]; P2.y = [lo2, hi2]; P2.clear();
      P2.axes({ xLabel: "months from now", yFormat: (v) => fmt(v, 1) });
      vline(P2, 0.5, css("--muted"), [4, 4]);
      ys2.forEach((y, i) => P2.path(xs2, y, css("--accent"), 1.6, null, 0.75 - 0.2 * i));
      P2.path(xs2.slice(0, pm.C), pm.z, css("--ink"), 2.4);
      $("#f2Cap").innerHTML = `Everything is divided by its own average size, so shapes can be compared. Black: your context. Blue: the three closest windows (distance ${top.map((b) => fmt(b.d, 3)).join(", ")}) and what followed them. Their futures, times your scale (${fmt(pm.s, 1)}), become candidate forecasts.`;

      const row = (lab, v, best) => `<div class="ro"><b>${lab}</b><span class="pill ${best ? "ok" : "idle"}">${fmt(v, 2)}</span></div>`;
      const mn = Math.min(m.pm, m.hw, m.sn);
      $("#sc1").innerHTML = `<div class="readouts">${row("Pattern-matcher (zero-shot)", m.pm, m.pm === mn)}${row(hw.seasonal ? "Holt-Winters" : "Simple smoothing", m.hw, m.hw === mn)}${row("Seasonal naive", m.sn, m.sn === mn)}
        <div class="ro"><b>Actuals inside the 10–90% range</b><span class="num">${cover} of ${HZ}</span></div></div>
        <p class="hint" style="margin:8px 0 0">MASE: average error divided by the in-sample error of a seasonal naive forecast. Below 1 beats that benchmark. Lower is better. One series and one origin is a noisy test: press “New data” a few times, as a back-test would.</p>`;
      $("#ro1").innerHTML = `<div class="ro"><b>History length</b><span class="num">${n} months</span></div><div class="ro"><b>Context scale (mean |y|)</b><span class="num">${fmt(pm.s, 1)}</span></div><div class="ro"><b>Best this time</b><span class="num">${m.pm === mn ? "pattern-matcher" : m.hw === mn ? (hw.seasonal ? "Holt-Winters" : "smoothing") : "seasonal naive"}</span></div>`;

      // figure 3: price response
      const xr = [1.8, 3.8], prices = Array.from({ length: 81 }, (_, i) => xr[0] + (i / 80) * (xr[1] - xr[0]));
      const lin = prices.map(M2.lin), gb = prices.map(M2.gbm), kn = prices.map(M2.knn), tr = prices.map(truth);
      const pts = W.map((w, i) => ({ x: w.p, y: M2.rows[i].y / seas(w.t) }));
      const yh3 = Math.max(...tr, ...lin, ...pts.map((q) => q.y)) * 1.06;
      if (!P3 || resize) P3 = new Plot($("#f3"), { pad: { l: 46, r: 14, t: 14, b: 32 } });
      P3.x = xr; P3.y = [0, yh3]; P3.clear();
      vband(P3, PLO, PHI, `color-mix(in srgb, ${css("--good")} 14%, transparent)`);
      P3.axes({ xLabel: "price ($)", yLabel: "weekly sales", xFormat: (v) => v.toFixed(2), yFormat: (v) => fmt(v, 0) });
      pts.forEach((q) => P3.dot(q.x, q.y, 2.6, css("--muted")));
      P3.path(prices, tr, css("--ink"), 2, [6, 4]);
      P3.path(prices, lin, css("--violet"), 2.2);
      P3.path(prices, gb, css("--warm"), 2.2);
      P3.path(prices, kn, css("--accent"), 2.2);
      vline(P3, p.pp, css("--ink"));
      const at = { t: truth(p.pp), lin: M2.lin(p.pp), gbm: M2.gbm(p.pp), knn: M2.knn(p.pp) };
      [["lin", "--violet"], ["gbm", "--warm"], ["knn", "--accent"]].forEach(([k2, c]) => P3.dot(p.pp, at[k2], 5, css(c), css("--surface")));
      P3.dot(p.pp, at.t, 5, css("--ink"), css("--surface"));
      const inR = p.pp >= PLO - 1e-9 && p.pp <= PHI + 1e-9;
      $("#f3Cap").innerHTML = `Each dot is a past week, with the season taken out. The models learned only from these dots. ${inR ? "The planned price is inside the past range, where all three models agree with the truth within noise." : `The planned price is <b>outside the past range</b>. The trees and k-NN predict as if it were $${(p.pp < PLO ? PLO : PHI).toFixed(2)}, and the straight line just keeps going.`}${mech === "display" ? " The dashed truth includes a 25% display lift that no model can see: the history has no display weeks." : ""}`;

      // figure 4: error by planned price
      const err = (f) => prices.map((q, i) => (100 * Math.abs(f[i] - tr[i])) / Math.max(40, tr[i]));
      const E = [err(lin), err(gb), err(kn)], eh = Math.min(100, Math.max(20, ...E.flat()) * 1.05);
      if (!P4 || resize) P4 = new Plot($("#f4"), { pad: { l: 42, r: 10, t: 10, b: 30 } });
      P4.x = xr; P4.y = [0, eh]; P4.clear();
      vband(P4, PLO, PHI, `color-mix(in srgb, ${css("--good")} 14%, transparent)`);
      P4.axes({ xLabel: "planned price ($)", xFormat: (v) => v.toFixed(2), yFormat: (v) => `${v.toFixed(0)}%` });
      [["--violet", E[0]], ["--warm", E[1]], ["--accent", E[2]]].forEach(([c, e]) => P4.path(prices, e, css(c), 2));
      vline(P4, p.pp, css("--ink"));
      $("#f4Cap").innerHTML = `Error of each model against the hidden truth, at average season. Inside the green band the error is mostly noise. Outside it, error depends on luck: whether the truth happens to match the shape the model assumes.`;

      // range check + scores
      const past = W.map((w) => w.p), pastType = W.map((w) => (w.promo ? "price cut" : 0)), planType = Array(8).fill(mech === "display" ? "end-cap display" : "price cut");
      $("#rc").innerHTML = Lab.rangeCheck.table([
        Lab.rangeCheck.num("Price", past, Array(8).fill(p.pp), (v) => `$${v.toFixed(2)}`),
        Lab.rangeCheck.cat("Promotion type", pastType, planType),
      ]);
      const pe = (v) => `${v >= at.t ? "+" : ""}${fmt((100 * (v - at.t)) / Math.max(1, at.t), 0)}%`;
      const r2 = (lab, v) => `<div class="ro"><b>${lab}</b><span class="num">${fmt(v, 0)} <span style="color:var(--muted)">(${pe(v)})</span></span></div>`;
      $("#sc2").innerHTML = `<div class="readouts"><div class="ro"><b>True weekly sales at $${p.pp.toFixed(2)}</b><span class="num">${fmt(at.t, 0)}</span></div>${r2("Linear regression", at.lin)}${r2("Boosted trees", at.gbm)}${r2("k-NN", at.knn)}</div>`;
      const worst = Math.max(...[at.lin, at.gbm, at.knn].map((v) => Math.abs(v - at.t) / Math.max(1, at.t)));
      $("#ro2").innerHTML = `<div class="ro"><b>Planned price</b><span class="pill ${inR ? "ok" : "warn"}">${inR ? "inside past range" : "outside past range"}</span></div><div class="ro"><b>Worst model error</b><span class="num">${fmt(100 * worst, 0)}%</span></div>`;
    }

    function full(resize) { draw(resize); }
    function renew() { key1 = ""; simWeeks(); fit2(); draw(false); }
    buildLib(); simWeeks(); fit2();

    const seg = (id, attr, set) => $(id).addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; set(b.dataset[attr]); $(id).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); });
    seg("#ss", "s", (v) => { ser = v; key1 = ""; draw(false); });
    seg("#sh", "h", (v) => { shape = v; fit2(); draw(false); });
    seg("#mc", "c", (v) => { mech = v; draw(false); });
    ["#ctx", "#kk", "#pp"].forEach((s) => $(s).addEventListener("input", () => draw(false)));
    $("#resim").addEventListener("click", () => { seed++; renew(); });
    $("#reset").addEventListener("click", () => {
      root.querySelectorAll("input[type=range]").forEach((e) => (e.value = e.defaultValue)); seed = 4; ser = "seasonal"; shape = "steep"; mech = "cut";
      [["#ss", "s", ser], ["#sh", "h", shape], ["#mc", "c", mech]].forEach(([id, a, v]) => $(id).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x.dataset[a] === v)));
      renew();
    });
    return watch([$("#f1"), $("#f2"), $("#f3"), $("#f4")], (resize) => full(resize));
  },
});
