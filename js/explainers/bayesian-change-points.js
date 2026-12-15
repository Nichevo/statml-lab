Lab.register({
  id: "bayesian-change-points",
  group: "Data quality",
  title: "Bayesian change point detection: how long has this regime lasted?",
  blurb: "Instead of one alarm, keep a probability for every possible 'time since the last change'. Each new week either extends the current run or starts a new one, and Bayes' rule keeps score.",
  lede: "CUSUM asks one yes/no question against a fixed target. Bayesian online change point detection (Adams &amp; MacKay, 2007) asks a richer one: <em>how many weeks ago did the current regime start?</em> It keeps a probability for every possible answer, the <b>run length</b>. Each week, every run either grows by one (no change) or drops to zero (a change), and the new value decides which story is more believable: does it fit the mean learned from the last r weeks, or does it look like the start of something new? The result is a picture of the whole history of beliefs, with honest uncertainty about when, and whether, things changed.",
  quiz: [
    ["What is the run length?", "The number of points since the most recent change point, i.e. how long the current regime has lasted. The method keeps a full probability distribution over it, not just one best guess."],
    ["What does the hazard rate H = 1/λ mean in plain words?", "The prior chance that any given week starts a new regime. λ is the expected run length: H = 1/50 says 'I expect a change roughly once a year in weekly data'. Raising H makes the method quicker to believe in a change, at the cost of more false changes."],
    ["Why is P(run length = 0) always exactly H, even right after an obvious shift?", "A point that has just arrived is always predicted by the old segment, so the evidence for a change at week t only arrives with weeks t+1, t+2, ... When those later points fit a short run far better than the long run, the probability mass jumps to small run lengths. That's why we look at P(run length < w), the chance of a change in the last w weeks, not P(r = 0)."],
    ["Why doesn't the method need a target mean, as CUSUM does?", "Each possible run length learns its own segment mean from the last r points (a Bayesian update from the prior). The prior mean only matters for a brand-new segment, and a wide prior lets the data take over after one or two points."],
    ["Your series has a spread change (same mean, much noisier). Which setting helps?", "'Learn the noise level too'. With a known, fixed σ the model can only explain surprises by a mean change; with the variance learned per segment (a Student-t predictive) it can detect that the noise itself changed."],
    ["Why can a LightGBM forecaster on lag features miss a big upward level shift?", "Each tree leaf predicts an average of training targets, so the forecast can't exceed the highest values in the training data. Most training rows also come from the old regime. Predicting the gap from the current regime level (found by BOCPD) removes the ceiling."],
    ["Name two ways to feed BOCPD's output into a LightGBM model.", "As features (weeks since the last change, P(change in last w weeks), the current segment mean) and as a target transform (predict value ÷ or − segment level). It can also choose the training window or trigger a retrain."],
    ["How is this different from finding change points afterwards (offline), e.g. with PELT?", "BOCPD is online: at each week it uses only data up to that week, so it can run as a live monitor. Offline methods look at the whole series at once and pick the best segmentation; they usually place change points more precisely but can't alert you in real time."],
  ],
  deeper: [
    ["Adams & MacKay (2007), Bayesian online changepoint detection", "https://arxiv.org/abs/0710.3742", "the original BOCPD paper, with the run-length recursion"],
    ["Fearnhead & Liu (2007), On-line inference for multiple changepoint problems", "https://doi.org/10.1111/j.1467-9868.2007.00601.x", "the same idea developed independently, with particle-filter pruning (JRSS B)"],
    ["Fearnhead (2006), Exact and efficient Bayesian inference for multiple changepoint problems", "https://doi.org/10.1007/s11222-006-8450-8", "offline Bayesian segmentation: exact posteriors over where the changes are"],
    ["Knoblauch & Damoulas (2018), Spatio-temporal Bayesian on-line changepoint detection with model selection", "https://arxiv.org/abs/1805.05383", "BOCPD with several candidate models per segment (ICML)"],
    ["van den Burg & Williams (2020), An evaluation of change point detection algorithms", "https://arxiv.org/abs/2003.06222", "14 methods, BOCPD included, scored against human-annotated changes in 37 real series"],
    ["Truong, Oudre & Vayatis (2020), Selective review of offline change point detection", "https://arxiv.org/abs/1801.00718", "PELT, binary segmentation and cost functions, for comparison"],
    ["Turner, Saatçi & Rasmussen (2009), Adaptive sequential Bayesian change point detection", "https://mlg.eng.cam.ac.uk/pub/pdf/TurSaaRas09.pdf", "learning the hazard and noise settings from data instead of guessing them"],
    ["Agudelo-España et al. (2020), Bayesian online prediction of change points", "https://arxiv.org/abs/1902.04524", "predicts when the next change will come, not just whether one happened (UAI)"],
    ["Altamirano, Briol & Knoblauch (2023), Robust and scalable Bayesian online changepoint detection", "https://arxiv.org/abs/2302.04759", "BOCPD that isn't fooled by outliers, and over 10 times faster"],
    ["Pesaran, Pettenuzzo & Timmermann (2006), Forecasting time series subject to multiple structural breaks", "https://doi.org/10.1111/j.1467-937X.2006.00408.x", "Bayesian change points used directly for forecasting, including breaks still to come (Review of Economic Studies)"],
    ["Pesaran & Timmermann (2007), Selection of estimation window in the presence of breaks", "https://doi.org/10.1016/j.jeconom.2006.03.010", "how much pre-break history to keep when training a forecast model"],
    ["Ke et al. (2017), LightGBM: a highly efficient gradient boosting decision tree", "https://papers.nips.cc/paper/6907-lightgbm-a-highly-efficient-gradient-boosting-decision-tree", "the LightGBM paper (NeurIPS)"],
    ["Makridakis, Spiliotis & Assimakopoulos (2022), M5 accuracy competition: results, findings and conclusions", "https://doi.org/10.1016/j.ijforecast.2021.11.013", "LightGBM's big forecasting win (International Journal of Forecasting)"],
    ["Januschowski et al. (2022), Forecasting with trees", "https://doi.org/10.1016/j.ijforecast.2021.10.004", "why tree ensembles win forecasting competitions, and where they struggle"],
    ["Adegboye et al. (2026), Excursion depth and the limits of boosted trees on a drifting target", "https://doi.org/10.3390/economies14110544", "measures how boosted trees fail once the target leaves its training range (Economies)"],
    ["Nasiadka, Nitka & Weron (2022), Calibration window selection based on change-point detection", "https://arxiv.org/abs/2204.00872", "train only on past stretches that resemble now; better electricity price forecasts"],
    ["Rombouts & Wilms (2024), Monitoring machine learning forecasts for platform data streams", "https://arxiv.org/abs/2401.09144", "retrain random forest and XGBoost forecasters when a monitor sees their errors change"],
    ["Gama et al. (2014), A survey on concept drift adaptation", "https://doi.org/10.1145/2523813", "detect-and-retrain strategies for ML models when the world changes (ACM Computing Surveys)"],
    ["Murphy (2007), Conjugate Bayesian analysis of the Gaussian distribution", "https://www.cs.ubc.ca/~murphyk/Papers/bayesGauss.pdf", "free notes with the Normal and Normal-Gamma updates used here"],
  ],
  diy: {
    intro: "Known-noise version (the default setting on this page). Sheet <b>Data</b>: weeks in A2 down, values in B2 down. Name four cells: <code>mu0</code> (prior mean, e.g. the median), <code>s0</code> (prior SD of a segment mean, e.g. 3 × noise SD), <code>sig</code> (noise SD) and <code>Hz</code> (hazard, e.g. =1/50). Three more sheets use run lengths 0, 1, 2, ... across B1, C1, D1 ... (as many columns as weeks) and weeks down column A. Pred and Grow have week 1 in row 2; Post has week 0 in row 2.",
    steps: [
      ["Sheet <b>Pred</b>: row 1 holds run lengths r = 0, 1, 2, ...; A2 down holds weeks t = 1, 2, .... Each cell is the predictive density of week t's value assuming the current segment is the last r values. The segment mean is a precision-weighted blend of the prior and the sum of those r values.", "B2: =IF(B$1>$A2-1, 0, NORM.DIST(INDEX(Data!$B:$B,$A2+1),\n  (mu0/s0^2 + IF(B$1=0,0,SUM(OFFSET(INDEX(Data!$B:$B,$A2+1),-B$1,0,B$1,1)))/sig^2) / (1/s0^2 + B$1/sig^2),\n  SQRT(1/(1/s0^2 + B$1/sig^2) + sig^2), FALSE))   (fill right and down)"],
      ["Sheet <b>Post</b> (the run-length posterior) starts with week 0 in row 2: certain that a segment has just begun.", "B2: 1     C2 onwards: 0"],
      ["Sheet <b>Grow</b>, week t in row t+1. Column B (r = 0, a change): every previous run length could end here, weighted by how well it predicted x(t), times the hazard.", "B2: =Hz*SUMPRODUCT(Post!$B2:$ZZ2, Pred!$B2:$ZZ2)   (fill down)"],
      ["Grow, columns C onwards (no change): run length r−1 grows to r, weighted by how well it predicted x(t) and by 1 − hazard.", "C2: =(1-Hz)*Post!B2*Pred!B2   (fill right and down)"],
      ["Post, from row 3: normalise each Grow row so it sums to 1. This is Bayes' rule.", "B3: =Grow!B2/SUM(Grow!$B2:$ZZ2)   (fill right and down)"],
      ["Most likely run length after each week, and the week the current regime most likely began.", "MAP r:  =MATCH(MAX(Post!B3:ZZ3),Post!B3:ZZ3,0)-1\nStart week:  =A3-(MAP r)+1  (Post row 3 = week 1)"],
      ["Chance that a change happened in the last w = 10 weeks (the curve in the bottom chart). Alert when it passes 50%.", "=SUM(Post!B3:K3)"],
      ["A conditional-format colour scale on Post gives you the run-length heat map. A drop in MAP r is a detected change.", ""],
      ["Feeding a LightGBM model: in your training table (one row per week), add three change point features from Post and the start week. Use only information available that week, so no look-ahead.", "Weeks since change:  =A3-(start week)+1\nP(change in last 10 wk):  =SUM(Post!B3:K3)\nSegment level:  =AVERAGE(INDEX(Data!B:B,(start week)+1):INDEX(Data!B:B,A3+1))"],
      ["Make the target relative to the level, and scale the lag features the same way. Add the level back after predicting.", "Target:  =(next week's value)-(segment level)\nLag k feature:  =(value k weeks ago)-(segment level)\nForecast:  =(segment level)+(LightGBM prediction)"],
    ],
  },
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 58 L46 18" /><path d="M46 58 L90 14" /><path d="M46 18 v40" stroke-dasharray="3 3" opacity=".5"/><path d="M6 22 h30 M54 40 h34" opacity=".45"/></svg>`,

  mount(root) {
    const { Plot, watch, css, rng, lgamma } = Lab;
    const N = 80, MU = 200, SD = 20;
    let seed = 22;

    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="bx" aria-label="Weekly values, true change points and detected segments"></canvas>
          <div class="legend"><span><i style="background:var(--ink)"></i>Weekly value</span><span><i style="background:var(--violet)"></i>True change</span><span><i style="background:var(--accent)"></i>Detected segment mean</span><span><i style="background:var(--warm)"></i>Inspected week</span></div>
          <figcaption>Each alert (bottom chart above 50%) starts a new segment, dated from the most likely short run length. Click a week to inspect it.</figcaption>
        </figure>
        <figure class="plot wide">
          <canvas id="bh" aria-label="Heat map of the run-length posterior over time"></canvas>
          <div class="legend"><span><i style="background:var(--accent)"></i>P(run length = r), darker is more likely</span><span><i style="background:var(--warm)"></i>Most likely run length</span></div>
          <figcaption>Each column is one week's belief about how long the current regime has lasted. Diagonals climb while nothing changes; a change makes the mass fall back to the bottom.</figcaption>
        </figure>
        <figure class="plot short">
          <canvas id="bp" aria-label="Probability that a change happened in the last five weeks"></canvas>
          <div class="legend"><span><i style="background:var(--bad)"></i>P(run length &lt; w): a change in the last w weeks</span><span><i style="background:var(--muted)"></i>Alert at 50%</span></div>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Worked out: one Bayes step, week <span id="wk"></span></h4>
          <p id="wkLead" style="margin:0 0 10px;font-size:.88rem"></p>
          <div style="overflow-x:auto"><table id="tbl" style="width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums"></table></div>
          <p id="wkSum" style="margin:10px 0 0;font-size:.88rem"></p>
        </div>
        <figure class="plot wide">
          <canvas id="bc" aria-label="One-week-ahead forecasts from BOCPD, boosted trees on lags, and boosted trees with change point features"></canvas>
          <div class="legend"><span><i style="background:var(--ink)"></i>Actual</span><span><i style="background:var(--accent)"></i>BOCPD forecast</span><span><i style="background:var(--warm)"></i>Boosted trees on lags (LightGBM-style)</span><span><i style="background:var(--good)"></i>Boosted trees + change point features</span><span><i style="background:var(--violet)"></i>True change</span></div>
          <figcaption>One week ahead, each model refitted every few weeks on everything seen so far (from the dotted line). Make the shift 3σ: the plain trees sit in flat steps at levels they have already seen for weeks, while the change-point version jumps with BOCPD to the new level.</figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          <h4 style="margin:0 0 10px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">Head to head: mean absolute error, one week ahead</h4>
          <div style="overflow-x:auto"><table id="cmp" style="width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums"></table></div>
          <p style="margin:10px 0 0;font-size:.82rem;color:var(--muted)">The trees are this site's small gradient-boosting model (the same idea as LightGBM: shallow trees on binned features, each fitting the last one's errors), with lags 1–4 and a 4-week average as features. The change-point version predicts the gap from BOCPD's current level and adds "weeks since the change" and P(change in last w weeks) as features. Be fair to LightGBM here: this data is just noise around a level, so there's nothing for trees to learn beyond the level, and BOCPD alone is hard to beat. With real drivers (price, promotions, seasonality, many related series), LightGBM adds what BOCPD can't. The change point features then stop it from falling behind after a shift.</p>
        </div>`,
      panel: `
        <style>#bpaste{width:100%;min-height:110px;font:400 .82rem/1.5 var(--font-mono);padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);box-sizing:border-box}</style>
        <div class="ctrl"><label for="sc">Data</label><select id="sc">
          <option value="one">One level shift</option><option value="two">Up, then down</option><option value="spread">Noise gets bigger</option><option value="none">No change at all</option><option value="paste">Paste your own</option></select></div>
        <div id="simCtl">
          <div class="ctrl"><label for="sh">Size of shift <output id="shV"></output></label><input type="range" id="sh" min="0.5" max="3" step="0.25" value="1.5"></div>
        </div>
        <div id="pasteCtl" hidden><textarea id="bpaste" spellcheck="false" aria-label="Your numbers">120 118 125 121 117 123 119 124 122 120 118 121 135 138 133 140 136 139 134 137 141 136 138 135 139 137 120 122 118 121 119 123 120 117 122 121</textarea><p style="font-size:.8rem;color:var(--muted);margin:4px 0 10px">One value per line, or separated by commas or spaces. Up to 400 values.</p></div>
        <div class="ctrl"><label for="lam">Expected run length λ <output id="lamV"></output></label><input type="range" id="lam" min="5" max="250" step="5" value="50"></div>
        <div class="ctrl"><label for="sg">Noise SD σ <output id="sgV"></output></label><input type="range" id="sg" min="0.25" max="3" step="0.05" value="1"></div>
        <div class="ctrl"><label for="s0">Prior SD of a new segment's mean <output id="s0V"></output></label><input type="range" id="s0" min="0.5" max="10" step="0.5" value="3"></div>
        <div class="ctrl"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="lv"> Learn the noise level too (Student-t)</label></div>
        <div class="ctrl"><label for="win">Alert window w <output id="winV"></output></label><input type="range" id="win" min="3" max="20" step="1" value="10"></div>
        <div class="ctrl"><label for="tk">Inspect week <output id="tkV"></output></label><input type="range" id="tk" min="1" max="80" step="1" value="43"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="newd" type="button">New noise</button></div>`,
      notes: `
        <section>
          <h2>The recipe, one week at a time</h2>
          <p>Keep a probability for each run length r = 0, 1, 2, ... (weeks since the last change). When week t's value x arrives:</p>
          <div class="eq">predict: π(r) = p(x | the last r values)   (a normal centred on that segment's mean)<br>grow: P(r+1) ∝ P<sub>old</sub>(r) · π(r) · (1 − H)<br>change: P(0) ∝ Σ<sub>r</sub> P<sub>old</sub>(r) · π(r) · H<br>normalise so the new P sums to 1</div>
          <p>That's all. A run whose segment mean predicts x well gains weight; one that predicts it badly loses weight. After a real shift the long run keeps predicting the old level and keeps being surprised, while the short runs that started at the shift predict the new level well, so within a few weeks the belief moves to them.</p>
        </section>
        <section>
          <h2>What the settings mean</h2>
          <ul>
            <li><b>Expected run length λ</b> sets the hazard H = 1/λ: your prior belief about how often regimes change. Smaller λ reacts faster but also starts "changes" from noise.</li>
            <li><b>Noise SD σ</b> (shown in units of the data's typical week-to-week noise) is how much single weeks wobble within a regime. Set it too small and every wobble looks like a change; too big and real shifts are explained away as noise.</li>
            <li><b>Prior SD of a new segment's mean</b> (in units of σ) says how far a new regime's level might be from the series' median. Wide is safe: the data take over after a point or two.</li>
            <li><b>Alert window w</b>: the alert is P(run length &lt; w), the chance that the current regime began within the last w weeks. Small w alerts sooner but lets a slow-to-confirm shift slip through; 10 is a good start for weekly data.</li>
            <li><b>Learn the noise level too</b> lets each segment learn its own σ (a Normal-Gamma prior, Student-t predictions). Needed when the spread can change, and more robust to a wrong σ guess.</li>
          </ul>
        </section>
        <section>
          <h2>How it compares to LightGBM</h2>
          <p>They do different jobs, so the useful question is how to combine them rather than which one wins.</p>
          <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.86rem">
            <tr><th style="text-align:left;padding:5px 8px;border-bottom:1px solid var(--line)"></th><th style="text-align:left;padding:5px 8px;border-bottom:1px solid var(--line)">BOCPD</th><th style="text-align:left;padding:5px 8px;border-bottom:1px solid var(--line)">LightGBM forecaster</th></tr>
            <tr><td style="padding:5px 8px;border-bottom:1px solid var(--line)"><b>Question it answers</b></td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Has the series changed regime, and when?</td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">What will the next value be, given these features?</td></tr>
            <tr><td style="padding:5px 8px;border-bottom:1px solid var(--line)"><b>Learns from</b></td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">One series, no labels, a few assumptions (hazard, noise model)</td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Many rows of features and targets, often across thousands of series</td></tr>
            <tr><td style="padding:5px 8px;border-bottom:1px solid var(--line)"><b>Drivers (price, promo, weather)</b></td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Not in the basic model</td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Its main strength</td></tr>
            <tr><td style="padding:5px 8px;border-bottom:1px solid var(--line)"><b>After a level shift</b></td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Resets its level within a few points</td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Trees predict averages of training targets, so they can't go above the highest level seen, and old-regime rows keep pulling forecasts back</td></tr>
            <tr><td style="padding:5px 8px;border-bottom:1px solid var(--line)"><b>Uncertainty</b></td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Built in: probabilities for every run length</td><td style="padding:5px 8px;border-bottom:1px solid var(--line)">Point forecasts unless you add quantile loss or conformal intervals</td></tr>
            <tr><td style="padding:5px 8px"><b>Typical role</b></td><td style="padding:5px 8px">Monitor, segmenter, feature maker</td><td style="padding:5px 8px">The forecasting engine (it dominated the M5 competition)</td></tr>
          </table></div>
          <h3 style="margin-top:16px">Four ways to use them together</h3>
          <ol>
            <li><b>Change point features.</b> Give LightGBM "weeks since the last change", "P(change in last w weeks)" and the current segment mean. The trees can then learn that behaviour right after a change differs.</li>
            <li><b>Predict relative to the regime level.</b> Make the target x ÷ (segment level) or x − (segment level), and scale the lag features the same way. The trees then only learn the shape around the level, so a jump to a level they've never seen is no longer out of range. This is the green line in the chart above.</li>
            <li><b>Choose the training window.</b> Drop or down-weight rows from before a confirmed change (Pesaran &amp; Timmermann, 2007), or train only on past periods that look like the current one (Nasiadka, Nitka &amp; Weron, 2022).</li>
            <li><b>Trigger retraining and review.</b> Run BOCPD on LightGBM's forecast errors. A regime change in the errors means the model is stale, which is a cheaper and more targeted signal than retraining on a fixed calendar (Rombouts &amp; Wilms, 2024).</li>
          </ol>
          <p>The site's <a href="#global-forecasting">global ML forecasting</a> and <a href="#gradient-boosting">gradient boosting</a> pages show the LightGBM side in detail, and <a href="#model-drift">model drift</a> covers monitoring.</p>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>One level shift of 1.5σ: set "Inspect week" to 41, the first week of the new level. The long run (r = 40) still holds most of the belief, because one odd week is not proof. Step to 42, 43, 44 and watch the table: the long run keeps predicting the old level, keeps being surprised, and its belief collapses into the short runs.</li>
            <li>Set λ to 15 and press "New noise" a few times. False alerts appear, because you told the model changes are common. Push λ back to 100 and real shifts take a week or two longer to confirm.</li>
            <li>Choose "Noise gets bigger" with the known-σ model: it invents a string of level changes after week 46, because a fixed σ can only explain big swings as jumps in the mean. Tick "Learn the noise level too" and it usually finds a single change near week 46.</li>
            <li>Scroll to the head-to-head and make the shift 3σ. The plain trees can't forecast above the highest value they've been trained on, so they lag badly. The change-point version follows the new level as soon as BOCPD does.</li>
            <li>Paste your own weekly sales and look for regimes you didn't know about. Compare with the <a href="#change-points">CUSUM page</a>, which needs a target mean up front.</li>
          </ol>
          <p>Related: <a href="#change-points">CUSUM</a> (a fixed target and a threshold), <a href="#bayesian-updating">Bayesian updating</a> (the same Bayes step for one quantity), <a href="#kalman-filter">Kalman filter</a> (a level that drifts smoothly instead of jumping), <a href="#model-drift">model drift</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const pxp = new Plot($("#bx"), { x: [0.5, N + 0.5], pad: { l: 50 } });
    const php = new Plot($("#bh"), { x: [0.5, N + 0.5], pad: { l: 50 } });
    const ppp = new Plot($("#bp"), { x: [0.5, N + 0.5], y: [0, 1], pad: { l: 50 } });
    const pcp = new Plot($("#bc"), { x: [0.5, N + 0.5], pad: { l: 50 } });
    const off = document.createElement("canvas");

    const parse = () => ($("#bpaste").value.match(/-?\d[\d,]*\.?\d*(e-?\d+)?/gi) || []).map((t) => +t.replace(/,(?=\d{3}\b)/g, "")).filter(isFinite).slice(0, 400);
    const median = (a) => { const s = [...a].sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    const f = (v, d = 1) => (Math.abs(v) >= 1000 ? v.toFixed(0) : v.toFixed(d));

    function data() {
      const sc = $("#sc").value, sh = +$("#sh").value;
      if (sc === "paste") return { x: parse(), truth: [] };
      const r = rng(seed);
      const x = [], truth = sc === "one" ? [41] : sc === "two" ? [31, 56] : sc === "spread" ? [46] : [];
      for (let t = 1; t <= N; t++) {
        let m = MU, s = SD;
        if (sc === "one" && t >= 41) m += sh * SD;
        if (sc === "two" && t >= 31 && t < 56) m += sh * SD;
        if (sc === "spread" && t >= 46) s = SD * (1 + sh);
        x.push(m + s * r.normal());
      }
      return { x, truth };
    }

    // Robust noise scale: MAD of first differences / sqrt 2 (ignores level shifts).
    function noiseScale(x) {
      const d = x.slice(1).map((v, i) => v - x[i]);
      const md = median(d.map(Math.abs));
      return Math.max(1e-6, 1.4826 * md / Math.SQRT2) || 1;
    }

    // Run BOCPD. Returns posterior rows R[t] (t = 0..n), plus per-week detail of the predictive step.
    function bocpd(x, H, sig, s0, mu0, learn) {
      const n = x.length, R = [[1]], steps = [], fc = [];
      // parameters per run length (index r): known variance -> mean m, precision tau; learned -> m, kappa, alpha, beta
      let P = learn ? { m: [mu0], k: [1 / (s0 * s0)], a: [2], b: [sig * sig] } : { m: [mu0], tau: [1 / (s0 * sig) ** 2] };
      const sig2 = sig * sig;
      for (let t = 0; t < n; t++) {
        const v = x[t], prev = R[t], L = prev.length;
        const pred = new Array(L), pm = new Array(L), ps = new Array(L);
        for (let r = 0; r < L; r++) {
          if (learn) {
            const nu = 2 * P.a[r], sc2 = (P.b[r] * (P.k[r] + 1)) / (P.a[r] * P.k[r]), z = (v - P.m[r]) / Math.sqrt(sc2);
            pred[r] = Math.exp(lgamma((nu + 1) / 2) - lgamma(nu / 2) - 0.5 * Math.log(nu * Math.PI * sc2) - ((nu + 1) / 2) * Math.log(1 + (z * z) / nu));
            pm[r] = P.m[r]; ps[r] = Math.sqrt(sc2 * (nu > 2 ? nu / (nu - 2) : 3));
          } else {
            const vr = 1 / P.tau[r] + sig2, z = (v - P.m[r]) / Math.sqrt(vr);
            pred[r] = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI * vr);
            pm[r] = P.m[r]; ps[r] = Math.sqrt(vr);
          }
        }
        const g = new Array(L + 1);
        let cp = 0;
        for (let r = 0; r < L; r++) { const w = prev[r] * pred[r]; g[r + 1] = w * (1 - H); cp += w * H; }
        g[0] = cp;
        let Z = 0; for (const w of g) Z += w;
        if (!(Z > 0)) { g.fill(0); g[0] = 1; Z = 1; }
        const row = g.map((w) => w / Z);
        R.push(row);
        steps.push({ pred, pm, ps, Z, cp });
        // update parameters: r -> r+1 with x; r = 0 restarts from the prior
        if (learn) {
          const m = [mu0], k = [1 / (s0 * s0)], a = [2], b = [sig2];
          for (let r = 0; r < L; r++) { const kk = P.k[r] + 1; m.push((P.k[r] * P.m[r] + v) / kk); k.push(kk); a.push(P.a[r] + 0.5); b.push(P.b[r] + (P.k[r] * (v - P.m[r]) ** 2) / (2 * kk)); }
          P = { m, k, a, b };
          fc.push(row.reduce((acc, w, i) => acc + w * m[i], 0));
        } else {
          const m = [mu0], tau = [1 / (s0 * sig) ** 2];
          for (let r = 0; r < L; r++) { const tt = P.tau[r] + 1 / sig2; m.push((P.tau[r] * P.m[r] + v / sig2) / tt); tau.push(tt); }
          P = { m, tau };
          fc.push(row.reduce((acc, w, i) => acc + w * m[i], 0));
        }
      }
      return { R, steps, fc };
    }

    // One-week-ahead forecasts: BOCPD, boosted trees on lags, boosted trees with change point features.
    function headToHead(c) {
      const { x, n, fc, map, near } = c, warm = Math.min(20, Math.floor(n / 3)), every = Math.max(4, Math.ceil(n / 25));
      const L = 4, opt = { trees: 40, depth: 2, lr: 0.1, minLeaf: 8, bins: 16 };
      const lagRow = (t) => { const l = []; for (let k = 0; k < L; k++) l.push(x[t - k]); return l; };
      const plain = new Array(n).fill(NaN), aware = new Array(n).fill(NaN), bo = new Array(n).fill(NaN);
      let gp = null, ga = null;
      for (let t = warm; t < n; t++) {           // forecast x[t] using data up to t-1
        bo[t] = fc[t - 1];
        if ((t - warm) % every === 0) {
          const Xp = [], Yp = [], Xa = [], Ya = [];
          for (let s = L - 1; s < t - 1; s++) {
            const lv = fc[s], lr = lagRow(s), avg = lr.reduce((a, b) => a + b, 0) / L;
            Xp.push([...lr, avg]); Yp.push(x[s + 1]);
            Xa.push([...lr.map((v) => v - lv), avg - lv, map[s + 1], near[s + 1]]); Ya.push(x[s + 1] - lv);
          }
          if (Xp.length >= 8) { gp = Lab.gbm.fit(Xp, Yp, opt); ga = Lab.gbm.fit(Xa, Ya, opt); }
        }
        if (gp && t - 1 >= L - 1) {
          const s = t - 1, lv = fc[s], lr = lagRow(s), avg = lr.reduce((a, b) => a + b, 0) / L;
          plain[t] = gp.predict([...lr, avg]);
          aware[t] = lv + ga.predict([...lr.map((v) => v - lv), avg - lv, map[s + 1], near[s + 1]]);
        }
      }
      return { warm, plain, aware, bo };
    }

    let last = null;
    function compute() {
      const { x, truth } = data();
      const n = x.length;
      if (n < 12) return { x, truth, n };
      const lam = +$("#lam").value, H = 1 / lam, base = noiseScale(x), sig = base * +$("#sg").value, s0 = +$("#s0").value, learn = $("#lv").checked;
      const mu0 = median(x);
      const { R, steps, fc } = bocpd(x, H, sig, s0, mu0, learn);
      const map = R.map((row) => row.indexOf(Math.max(...row)));
      const W = +$("#win").value, near = R.map((row) => row.slice(0, W).reduce((s, v) => s + v, 0));
      // Detected changes: each spell where P(r < 5) > 50% is one alert. At the end of the spell, the most likely
      // short run length says when the new regime began: start = t - r + 1. (The first w weeks are skipped: r < w is certain there.)
      const starts = [], detAt = [];
      for (let t = W + 1; t <= n; t++) {
        if (!(near[t] > 0.5) || near[t - 1] > 0.5 && t > W + 1) continue;
        let e = t; while (e < n && near[e + 1] > 0.5) e++;
        // Date it with the most likely of the short run lengths (r < w) at the end of the spell.
        const short = R[e].slice(0, W), rr = short.indexOf(Math.max(...short));
        const s = e - rr + 1;
        if (s > 1 && s <= n && !starts.some((q) => Math.abs(q - s) <= 3)) { starts.push(s); detAt.push(t); }
      }
      const order = starts.map((s, i) => [s, detAt[i]]).sort((a, b) => a[0] - b[0]);
      const bounds = [1, ...order.map((o) => o[0]), n + 1];
      const segs = [];
      for (let i = 0; i + 1 < bounds.length; i++) { const a = bounds[i], b = bounds[i + 1] - 1; if (b >= a) { const sl = x.slice(a - 1, b); segs.push({ a, b, m: sl.reduce((s, v) => s + v, 0) / sl.length }); } }
      return { x, truth, n, W, H, lam, sig, base, s0, learn, mu0, R, steps, fc, map, near, order, segs };
    }

    function draw() {
      const sc = $("#sc").value;
      $("#simCtl").hidden = sc === "paste"; $("#pasteCtl").hidden = sc !== "paste"; $("#newd").hidden = sc === "paste";
      const sh = +$("#sh").value;
      $("#shV").textContent = sc === "spread" ? `SD × ${(1 + sh).toFixed(2)}` : `${sh} σ`;
      $("#lamV").textContent = `${$("#lam").value} wk (H = ${(1 / +$("#lam").value).toFixed(3)})`;
      $("#sgV").textContent = `${(+$("#sg").value).toFixed(2)} ×`;
      $("#winV").textContent = `${$("#win").value} wk`;
      $("#s0V").textContent = `${(+$("#s0").value).toFixed(1)} σ`;

      const c = last = compute();
      const { x, n } = c;
      if (n < 12) { [pxp, php, ppp, pcp].forEach((p) => p.clear()); $("#ro").innerHTML = `<div class="ro"><b>Need at least 12 values</b></div>`; $("#tbl").innerHTML = ""; $("#cmp").innerHTML = ""; return; }
      const tk = $("#tk"); tk.max = n; if (+tk.value > n) tk.value = n;
      const T = +tk.value; $("#tkV").textContent = T;
      $("#sgV").textContent = `${(+$("#sg").value).toFixed(2)} × ${f(c.base)} = ${f(c.sig)}`;
      const ticks = Lab.niceTicks(1, n, 8).filter((v) => v >= 1);
      [pxp, php, ppp].forEach((p) => { p.x = [0.5, n + 0.5]; });

      // 1. data
      const lo = Math.min(...x), hi = Math.max(...x), padY = (hi - lo) * 0.08 || 1;
      pxp.y = [lo - padY, hi + padY];
      pxp.clear(); pxp.axes({ xLabel: "week", xTicks: ticks, yCount: 5 });
      c.truth.forEach((w) => pxp.path([w - 0.5, w - 0.5], pxp.y, css("--violet"), 2));
      pxp.path([T, T], pxp.y, css("--warm"), 1.4, [3, 3]);
      c.segs.forEach((s) => pxp.path([s.a - 0.5, s.b + 0.5], [s.m, s.m], css("--accent"), 2.6));
      const ts = x.map((_, i) => i + 1);
      pxp.path(ts, x, css("--ink"), 1.3, null, 0.7);
      x.forEach((v, i) => pxp.dot(i + 1, v, i + 1 === T ? 5 : 2.2, i + 1 === T ? css("--warm") : css("--ink")));

      // 2. heat map of the run-length posterior (log scale)
      const maxR = n;
      php.y = [-0.5, maxR + 0.5];
      php.clear(); php.axes({ xLabel: "week", yLabel: "run length r", xTicks: ticks, yCount: 5 });
      off.width = n; off.height = maxR + 1;
      const og = off.getContext("2d");
      og.fillStyle = css("--accent"); og.fillRect(0, 0, 1, 1);
      const [cr, cg, cb] = og.getImageData(0, 0, 1, 1).data;
      const img = og.createImageData(n, maxR + 1);
      for (let t = 1; t <= n; t++) {
        const row = c.R[t];
        for (let r = 0; r < row.length && r <= maxR; r++) {
          const p = row[r]; if (!(p > 1e-4)) continue;
          const a = Math.max(0, Math.min(1, (Math.log10(p) + 4) / 4));
          const k = ((maxR - r) * n + (t - 1)) * 4;
          img.data[k] = cr; img.data[k + 1] = cg; img.data[k + 2] = cb; img.data[k + 3] = Math.round(255 * a);
        }
      }
      og.putImageData(img, 0, 0);
      php.clip((g) => { g.imageSmoothingEnabled = false; g.drawImage(off, php.sx(0.5), php.sy(maxR + 0.5), php.sx(n + 0.5) - php.sx(0.5), php.sy(-0.5) - php.sy(maxR + 0.5)); });
      php.path(ts, c.map.slice(1), css("--warm"), 1.6);
      php.path([T, T], php.y, css("--warm"), 1.2, [3, 3]);
      c.truth.forEach((w) => php.path([w - 0.5, w - 0.5], php.y, css("--violet"), 1.2, [2, 4]));

      // 3. P(r < 5)
      ppp.clear(); ppp.axes({ xLabel: "week", xTicks: ticks, yTicks: [0, 0.5, 1], yFormat: (v) => Math.round(v * 100) + "%" });
      ppp.path([0.5, n + 0.5], [0.5, 0.5], css("--muted"), 1.2, [5, 4]);
      c.truth.forEach((w) => ppp.path([w - 0.5, w - 0.5], ppp.y, css("--violet"), 1.4));
      ppp.path(ts, c.near.slice(1), css("--bad"), 2.2);
      ppp.path([T, T], ppp.y, css("--warm"), 1.2, [3, 3]);

      // Readouts
      const firstAlert = (from) => { for (let t = from; t <= n; t++) if (c.near[t] > 0.5) return t; return -1; };
      const tr = c.truth[0];
      const fa = tr ? firstAlert(tr) : -1;
      const falseBefore = (() => { const lim = tr ? tr - 1 : n; let k = 0, on = false; for (let t = c.W + 1; t <= lim; t++) { const a = c.near[t] > 0.5; if (a && !on) k++; on = a; } return k; })();
      $("#ro").innerHTML = `
        <div class="ro"><b>Changes found (start week)</b><span class="num">${c.order.length ? c.order.map((o) => `wk ${o[0]}`).join(", ") : "none"}</span></div>
        ${tr ? `<div class="ro"><b>True change</b><span class="num">${c.truth.map((w) => "wk " + w).join(", ")}</span></div>
        <div class="ro"><b>First alert after wk ${tr}</b><span class="pill ${fa > 0 ? "ok" : "bad"}">${fa > 0 ? `wk ${fa} (${fa - tr} wk later)` : "none"}</span></div>` : ""}
        <div class="ro"><b>${tr ? `False alerts before wk ${tr}` : c.truth.length || $("#sc").value === "none" ? "False alerts" : "Alerts"}</b><span class="num">${falseBefore}</span></div>
        <div class="ro"><b>Week ${T}: likeliest run</b><span class="num">${c.map[T]} wk (${Math.round(100 * Math.max(...c.R[T]))}%)</span></div>`;

      // Worked table for week T
      const st = c.steps[T - 1], prev = c.R[T - 1], H = c.H;
      const idx = prev.map((p, r) => r).sort((a, b) => prev[b] * st.pred[b] - prev[a] * st.pred[a]);
      const show = idx.filter((r) => prev[r] > 1e-4).slice(0, 7);
      if (!show.includes(c.map[T - 1]) && c.map[T - 1] < prev.length) show.push(c.map[T - 1]);
      show.sort((a, b) => a - b);
      $("#wk").textContent = T;
      $("#wkLead").innerHTML = `Week ${T}'s value is <b>${f(x[T - 1])}</b>. Each row is one story about how long the current regime had lasted before it. Rows shown are the ones that matter (the rest carry under 0.01%).`;
      const th = (t) => `<th style="text-align:right;padding:5px 8px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500">${t}</th>`;
      const td = (v, s = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line);font-family:var(--font-mono);${s}">${v}</td>`;
      const pc = (v) => (v >= 0.001 ? (100 * v).toFixed(1) + "%" : v > 0 ? (100 * v).toExponential(1) + "%" : "0%");
      const e = (v) => (v >= 0.001 ? v.toFixed(4) : v.toExponential(2));
      $("#tbl").innerHTML = `<tr>${th("Run before, r")}${th("Belief before P(r)")}${th("Segment mean so far")}${th("Predictive SD")}${th("π(r) = density of " + f(x[T - 1]))}${th("Grow: P·π·(1−H)")}${th("Change: P·π·H")}${th("New belief in r+1")}</tr>` +
        show.map((r) => {
          const w = prev[r] * st.pred[r], hl = r === c.map[T - 1];
          return `<tr style="${hl ? "background:var(--warm-soft)" : ""}">${td(r)}${td(pc(prev[r]))}${td(f(st.pm[r]))}${td(f(st.ps[r]))}${td(e(st.pred[r]))}${td(e(w * (1 - H)))}${td(e(w * H))}${td("<b>" + pc(c.R[T][r + 1]) + "</b>")}</tr>`;
        }).join("");
      const near = c.near[T];
      drawCompare(c);
      $("#wkSum").innerHTML = `Change total (r → 0) = Σ P·π·H = ${e(st.cp)}. Everything is divided by the sum of all the grow and change cells, ${e(st.Z)}, so the beliefs add to 1. Note P(r = 0) = H = ${pc(H)} exactly: a brand-new point can't yet tell old from new. The evidence shows up in later weeks as mass on small run lengths: P(r &lt; ${c.W}) = <b>${pc(near)}</b>. Above 50% counts as an alert.`;
    }

    let hhKey = "", hh = null;
    function drawCompare(c) {
      const key = [c.x.length, c.x.reduce((a, b) => a + b, 0), $("#sc").value, c.H, c.sig, c.s0, c.learn, c.W, seed].join("|");
      if (key !== hhKey) { hh = headToHead(c); hhKey = key; }
      const { x, n } = c, pc2 = pcp;
      pc2.x = [0.5, n + 0.5];
      const all = [...x, ...hh.plain, ...hh.aware, ...hh.bo].filter(isFinite), lo = Math.min(...all), hi = Math.max(...all), py = (hi - lo) * 0.06 || 1;
      pc2.y = [lo - py, hi + py];
      pc2.clear(); pc2.axes({ xLabel: "week", xTicks: Lab.niceTicks(1, n, 8).filter((v) => v >= 1), yCount: 5 });
      c.truth.forEach((w) => pc2.path([w - 0.5, w - 0.5], pc2.y, css("--violet"), 1.6));
      pc2.path([hh.warm + 0.5, hh.warm + 0.5], pc2.y, css("--muted"), 1, [2, 4]);
      const ts = x.map((_, i) => i + 1);
      pc2.path(ts, x, css("--ink"), 1.2, null, 0.55);
      x.forEach((v, i) => pc2.dot(i + 1, v, 1.8, css("--ink")));
      pc2.path(ts, hh.plain, css("--warm"), 2);
      pc2.path(ts, hh.bo, css("--accent"), 2);
      pc2.path(ts, hh.aware, css("--good"), 2, [6, 3]);
      const tr = c.truth[0];
      const mae = (f, a, b) => { let s = 0, k = 0; for (let t = a; t < b; t++) if (isFinite(f[t])) { s += Math.abs(f[t] - x[t]); k++; } return k ? s / k : NaN; };
      const cols = [["All weeks after warm-up", hh.warm, n]];
      if (tr) { cols.push(["Before the change", hh.warm, tr - 1], ["First 10 weeks after it", tr - 1, Math.min(n, tr + 9)], ["Rest of the series", Math.min(n, tr + 9), n]); }
      const rows = [["BOCPD (level only)", hh.bo, "--accent"], ["Boosted trees on lags", hh.plain, "--warm"], ["Boosted trees + change point features", hh.aware, "--good"]];
      const vals = rows.map(([, f]) => cols.map(([, a, b]) => mae(f, a, b)));
      const best = cols.map((_, j) => Math.min(...vals.map((v) => (isFinite(v[j]) ? v[j] : Infinity))));
      const th = (t, l) => `<th style="text-align:${l ? "left" : "right"};padding:5px 8px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500">${t}</th>`;
      const td = (v, st = "", l) => `<td style="text-align:${l ? "left" : "right"};padding:4px 8px;border-bottom:1px solid var(--line);${l ? "" : "font-family:var(--font-mono);"}${st}">${v}</td>`;
      $("#cmp").innerHTML = `<tr>${th("Model", 1)}${cols.map(([h]) => th(h)).join("")}</tr>` + rows.map(([name, , col], i) =>
        `<tr>${td(`<i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:var(${col});margin-right:6px"></i>${name}`, "", 1)}${vals[i].map((v, j) => td(isFinite(v) ? f(v) : "—", v === best[j] ? "font-weight:700" : "")).join("")}</tr>`).join("");
    }

    ["#sh", "#lam", "#sg", "#s0", "#win", "#tk"].forEach((s) => $(s).addEventListener("input", draw));
    ["#sc", "#lv"].forEach((s) => $(s).addEventListener("change", draw));
    $("#bpaste").addEventListener("input", draw);
    $("#newd").addEventListener("click", () => { seed++; draw(); });
    $("#bx").addEventListener("click", (ev) => {
      if (!last || last.n < 12) return;
      const r = $("#bx").getBoundingClientRect();
      const w = Math.round(pxp.ix(ev.clientX - r.left));
      if (w >= 1 && w <= last.n) { $("#tk").value = w; draw(); }
    });
    draw();
    return watch([pxp.c, php.c, ppp.c, pcp.c], (resized) => { if (resized) { pxp.resize(); php.resize(); ppp.resize(); pcp.resize(); } draw(); });
  },
});
