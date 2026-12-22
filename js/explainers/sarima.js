Lab.register({
  id: "sarima",
  group: "Forecasting",
  title: "SARIMA: seasonal ARIMA",
  blurb: "ARIMA with a memory of this time last year. Difference away the season, add seasonal terms, and see exactly which past months and surprises build each forecast.",
  lede: "Plain ARIMA looks at the last few periods, so it can't know that December is always busy. SARIMA adds a second set of the same three pieces that work one season apart: it compares this December with last December, and learns from how wrong it was a year ago. This page fits it to the airline data that made the method famous, or to your own numbers.",
  quiz: [
    ["What do the seven numbers in SARIMA(0,1,1)(0,1,1)₁₂ mean?", "First bracket (p,d,q): no AR terms, one ordinary difference, one MA term. Second bracket (P,D,Q): the same three things one season apart, so no seasonal AR, one seasonal difference, one seasonal MA term. 12 is the season length: monthly data with a yearly pattern."],
    ["What does a seasonal difference (D = 1) do to monthly sales?", "It replaces each month by its change from the same month last year: yₜ − yₜ₋₁₂. A pattern that repeats every year cancels out, and a steady trend becomes a constant."],
    ["After both differences, the ACF has one clear negative bar at lag 1 and one at lag 12. Which model does that suggest?", "SARIMA(0,1,1)(0,1,1)₁₂. A single bar at lag 1 points to one MA term (q = 1), and a single bar at lag 12 points to one seasonal MA term (Q = 1). It's the usual first model to try for monthly data."],
    ["The fitted seasonal MA coefficient Θ₁ is close to −1. What is it telling you?", "The seasonal pattern hardly changes from year to year, so the model averages all the past years equally. Closer to 0 means the pattern drifts and the forecast leans mostly on last year."],
    ["Can you use AICc to choose between D = 0 and D = 1?", "No. Differencing changes the data (and drops the first season), so the likelihoods are measured on different things. Choose d and D first, from the charts or a test, then use AICc for p, q, P and Q. To compare across differencing, use a backtest."],
    ["When is SARIMA the wrong tool?", "With less than about three full seasons of history, with very long seasons such as 52 weeks or 365 days, with two seasons at once (day of week and time of year), or with many zeros. Holt-Winters, regression with Fourier terms, or Croston fit those better."],
  ],
  diy: {
    intro: "Monthly actuals in B2:B133 (11 years). This builds SARIMA(0,1,1)(0,1,1)₁₂ on the log of sales, with θ in H1 and Θ in H2 (start both at -0.4).",
    steps: [
      ["Take logs, so a seasonal swing that grows with sales becomes a steady one. Skip this if the swing stays the same size, and use =B2 instead.", "C2: =LN(B2)   (fill down to C133)"],
      ["Difference twice: this month's change minus the same month's change a year earlier.", "D15: =(C15-C14)-(C3-C2)   (fill down)"],
      ["Surprises. Put 0 in E2:E14 to get started, then subtract what the model expected.", "E15: =D15-($H$1*E14+$H$2*E3+$H$1*$H$2*E2)   (fill down)"],
      ["Let Solver find θ and Θ: minimise H3 by changing H1:H2, keeping both between -0.99 and 0.99 (untick \"Make unconstrained variables non-negative\").", "H3: =SUMSQ(E15:E133)"],
      ["Forecast the next month: last month, plus last year's change into this month, plus a share of three past surprises. Put 0 in E134 onwards, because future surprises are unknown, then fill down for later months.", "C134: =C133+C122-C121+$H$1*E133+$H$2*E122+$H$1*$H$2*E121"],
      ["Undo the log.", "B134: =EXP(C134)"],
      ["95% interval for the first forecast month. It widens for later months.", "=EXP(C134-1.96*SQRT($H$3/COUNT(E15:E133)))\n=EXP(C134+1.96*SQRT($H$3/COUNT(E15:E133)))"],
      ["Check what's left: the surprises should not echo at lag 1 or lag 12. Both should be within ±1.96/√n of zero.", "=CORREL(E16:E133,E15:E132)\n=CORREL(E27:E133,E15:E121)\n=1.96/SQRT(COUNT(E15:E133))"],
    ],
  },
  deeper: [
    ["Hyndman & Athanasopoulos, FPP3 §9.9: Seasonal ARIMA models", "https://otexts.com/fpp3/seasonal-arima.html", "free textbook: worked examples in R, from the ACF to the forecast"],
    ["Robert Nau (Duke), General seasonal ARIMA models: (0,1,1)x(0,1,1) etc.", "https://people.duke.edu/~rnau/seasarim.htm", "free notes: auto sales step by step, and the link to seasonal exponential smoothing"],
    ["Penn State STAT 510: Applied Time Series Analysis", "https://online.stat.psu.edu/stat510/", "free course notes; lesson 4 covers seasonal models"],
    ["Box & Jenkins, Time Series Analysis: Forecasting and Control (5th ed., Wiley 2015)", "https://doi.org/10.1002/9781118619193", "where the seasonal model and the airline example come from"],
    ["Hyndman & Khandakar (2008), Automatic time series forecasting: the forecast package for R, J. Statistical Software 27(3)", "https://doi.org/10.18637/jss.v027.i03", "how auto.arima picks all seven numbers"],
    ["Hurvich & Tsai (1989), Regression and time series model selection in small samples, Biometrika 76(2)", "https://doi.org/10.1093/biomet/76.2.297", "the AICc used in the table on this page"],
    ["Makridakis & Hibon (1997), ARMA models and the Box-Jenkins methodology, J. Forecasting 16(3)", "https://pure.unic.ac.cy/en/publications/arma-models-and-the-box-jenkins-methodology/", "a sceptical look: how you remove trend and season matters more than the ARMA terms"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 48 L12 40 L20 18 L28 44 L36 38 L44 14 L52 40"/><path d="M52 40 L60 34 L68 10 L76 36 L84 30 L92 6" stroke-dasharray="4 3"/><path d="M20 12 C28 2 36 2 43 8" opacity=".7"/><path d="M45 8 C53 -1 60 -1 67 5" opacity=".7"/><line x1="4" y1="58" x2="92" y2="58" opacity=".4"/></svg>`,

  mount(root) {
    const { Plot, watch, rng, fmt, css } = Lab, S = Lab.sarima;
    const AIR = [112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140, 145, 150, 178, 163, 172, 178, 199, 199, 184, 162, 146, 166, 171, 180, 193, 181, 183, 218, 230, 242, 209, 191, 172, 194, 196, 196, 236, 235, 229, 243, 264, 272, 237, 211, 180, 201, 204, 188, 235, 227, 234, 264, 302, 293, 259, 229, 203, 229, 242, 233, 267, 269, 270, 315, 364, 347, 312, 274, 237, 278, 284, 277, 317, 313, 318, 374, 413, 405, 355, 306, 271, 306, 315, 301, 356, 348, 355, 422, 465, 467, 404, 347, 305, 336, 340, 318, 362, 348, 363, 435, 491, 505, 404, 359, 310, 337, 360, 342, 406, 396, 420, 472, 548, 559, 463, 407, 362, 405, 417, 391, 419, 461, 472, 535, 622, 606, 508, 461, 390, 432];
    const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DAY = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const h4 = (t) => `<h4 style="margin:0 0 8px;font:600 .72rem/1.3 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const sel = (id, lab, opts, v) => `<div class="ctrl"><label for="${id}">${lab}</label><select id="${id}">${opts.map((o) => `<option${o === v ? " selected" : ""}>${o}</option>`).join("")}</select></div>`;
    root.innerHTML = Lab.page(this, {
      figure: `
        <figure class="plot wide">
          <canvas id="main" aria-label="Series with SARIMA forecast, interval and comparison forecasts"></canvas>
          <div class="legend">
            <span><i style="background:var(--ink)"></i>Actual</span>
            <span><i style="background:var(--accent)"></i>SARIMA</span>
            <span><i style="background:var(--accent);opacity:.3"></i>95% interval</span>
            <span><i style="background:var(--warm)"></i>ARIMA with no seasonal part</span>
            <span><i style="background:var(--violet)"></i>Seasonal naive (copy last season)</span>
          </div>
          <figcaption id="mainCap"></figcaption>
        </figure>
        <div class="plot" style="padding:14px">
          ${h4("Step 1: take the season out")}
          <div class="seg" id="view" role="group" aria-label="Which series to look at" style="grid-auto-flow:row;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));margin-bottom:10px"></div>
          <canvas id="dser" style="aspect-ratio:auto;height:130px" aria-label="The chosen differenced series"></canvas>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px;margin-top:8px">
            <canvas id="acf" style="aspect-ratio:auto;height:170px" aria-label="Autocorrelation function"></canvas>
            <canvas id="pacf" style="aspect-ratio:auto;height:170px" aria-label="Partial autocorrelation function"></canvas>
          </div>
          <p class="hint" id="viewCap" style="margin-top:8px"></p>
        </div>
        <div class="plot" style="padding:14px">
          ${h4("Step 2: where one forecast comes from")}
          <div class="ctrl" style="margin-bottom:10px"><label for="step">Explain the forecast for <output id="stepV"></output></label><input type="range" id="step" min="1" max="24" step="1" value="1"></div>
          <div style="overflow-x:auto"><table id="cal" style="border-collapse:separate;border-spacing:3px;width:100%;font-variant-numeric:tabular-nums"></table></div>
          <div class="legend" style="margin:6px 0 10px">
            <span><i style="background:var(--accent)"></i>Past value added</span>
            <span><i style="background:var(--warm)"></i>Past value subtracted</span>
            <span><i style="background:var(--violet)"></i>Past surprise used</span>
          </div>
          <div style="overflow-x:auto"><table id="work" style="width:100%;border-collapse:collapse;font-size:.85rem;font-variant-numeric:tabular-nums"></table></div>
          <p class="hint" id="workCap" style="margin-top:8px"></p>
        </div>
        <div class="plot" style="padding:14px">
          ${h4("Step 3: choose the orders by AICc")}
          <p class="hint" style="margin:0 0 8px" id="aicCap"></p>
          <div style="overflow-x:auto"><table id="aict" style="width:100%;min-width:440px;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums"></table></div>
        </div>`,
      panel: `
        <div class="ctrl"><label for="data">Data</label><select id="data">
          <option value="air">Airline passengers, 1949–1960</option>
          <option value="drift">Simulated: season that drifts</option>
          <option value="fixed">Simulated: fixed season, no trend</option>
          <option value="none">Simulated: no season at all</option>
          <option value="own">My own data</option></select></div>
        <div>
          <h4>Ordinary part (p, d, q)</h4>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${sel("p", "p", [0, 1, 2], 0)}${sel("d", "d", [0, 1], 1)}${sel("q", "q", [0, 1, 2], 1)}</div>
        </div>
        <div>
          <h4>Seasonal part (P, D, Q) and m</h4>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${sel("P", "P", [0, 1], 0)}${sel("D", "D", [0, 1], 1)}${sel("Q", "Q", [0, 1], 1)}${sel("m", "m", [4, 7, 12], 12)}</div>
        </div>
        <label class="check"><input type="checkbox" id="log" checked> Model the log (season grows with the level)</label>
        <div class="ctrl"><label for="h">Periods held out <output id="hV"></output></label><input type="range" id="h" min="6" max="36" step="1" value="24"></div>
        <div class="btns"><button class="btn primary" id="auto" type="button">Pick best by AICc</button><button class="btn" id="newd" type="button">New random draw</button></div>
        <div class="readouts">
          <div class="ro"><b>AICc (lower is better)</b><span class="num" id="aicc"></span></div>
          <div class="ro"><b>Held-out error (WAPE)</b><span></span></div>
          <div class="ro"><span>SARIMA</span><span class="num" id="w1"></span></div>
          <div class="ro"><span>ARIMA, no seasonal part</span><span class="num" id="w2"></span></div>
          <div class="ro"><span>Seasonal naive</span><span class="num" id="w3"></span></div>
          <div class="ro"><b>Actuals inside the 95% band</b><span class="num" id="cov"></span></div>
          <div class="ro"><b>What's left over</b><span id="lb"></span></div>
        </div>
        <div>
          <h4>Compare on the chart</h4>
          <label class="check"><input type="checkbox" id="shA" checked> ARIMA, no seasonal part</label>
          <label class="check"><input type="checkbox" id="shN"> Seasonal naive</label>
        </div>
        <details id="ownBox"><summary style="cursor:pointer;font-size:.9rem">See or edit the numbers</summary>
          <textarea id="own" rows="5" spellcheck="false" aria-label="Series values" style="width:100%;margin-top:8px;font:12px/1.5 var(--font-mono);padding:8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)"></textarea>
          <div class="btns" style="margin-top:6px"><button class="btn" id="useOwn" type="button">Use these numbers</button></div>
          <p class="hint" id="ownMsg" style="margin-top:6px">Paste a column from Excel, oldest first. At least four full seasons works best.</p>
        </details>`,
      notes: `
        <section>
          <h2>The same three pieces, twice</h2>
          <p>A SARIMA model is written (p, d, q)(P, D, Q)<sub>m</sub>. The small letters are the ordinary <a href="#arima">ARIMA</a> pieces and look back one period at a time. The capitals do the same job one season at a time, where m is the season length (12 for months in a year, 4 for quarters, 7 for days in a week).</p>
          <ul>
            <li><b>D, seasonal difference</b>: work with the change from the same month last year, y<sub>t</sub> − y<sub>t−m</sub>.</li>
            <li><b>P, seasonal AR</b>: this December partly copies last December.</li>
            <li><b>Q, seasonal MA</b>: this December is adjusted by how wrong the model was last December.</li>
          </ul>
          <p>The two parts multiply together. That's why a model with one MA term and one seasonal MA term also uses the surprise from 13 months ago: it is last year's version of last month.</p>
        </section>
        <section>
          <h2>The airline model</h2>
          <p>SARIMA(0,1,1)(0,1,1)<sub>12</sub> is called the airline model, after the passenger series Box and Jenkins used to show it. It has only two coefficients:</p>
          <div class="eq">ŷ<sub>t</sub> = y<sub>t−1</sub> + (y<sub>t−12</sub> − y<sub>t−13</sub>) + θ₁e<sub>t−1</sub> + Θ₁e<sub>t−12</sub> + θ₁Θ₁e<sub>t−13</sub></div>
          <p>In words: start from last month, add the step the series took at this point last year, then correct for recent surprises. The nearer θ₁ is to −1, the slower the level reacts. The nearer Θ₁ is to −1, the more steadily it holds the seasonal pattern. That is close to what α and γ do in <a href="#exponential-smoothing">Holt-Winters</a>, and the two methods often give similar forecasts.</p>
        </section>
        <section>
          <h2>A recipe for choosing the orders</h2>
          <ol>
            <li><b>Plot it.</b> If the seasonal swing grows with the level, take logs.</li>
            <li><b>Choose D, then d.</b> A clear season needs D = 1. If the result still wanders, add d = 1. Going past two differences in total is rarely useful.</li>
            <li><b>Read the <a href="#acf-pacf">ACF and PACF</a>.</b> Bars at lags 1 and 2 suggest p and q. Bars at m, 2m and 3m suggest P and Q. A single negative bar at lag m suggests Q = 1.</li>
            <li><b>Compare a few small models by AICc</b>, with d and D fixed.</li>
            <li><b>Check the leftovers.</b> They should show no pattern. The Ljung–Box test in the panel checks two seasons of lags at once.</li>
            <li><b>Test on held-out periods</b> against seasonal naive, ideally from <a href="#backtesting">several starting points</a>.</li>
          </ol>
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>In step 1, click through the views. As is, the ACF stays high for a dozen lags because the series trends. After both differences, the two tallest bars are at lags 1 and 12.</li>
            <li>Set P, D and Q to 0. The SARIMA line falls onto the plain ARIMA line and misses every summer peak.</li>
            <li>Untick the log on the airline data. The swings stop growing with the level: the held-out error rises from 8.7% to 14.7%, and only 12 of the 24 actuals land inside the band.</li>
            <li>In step 2, move the slider past 12. The forecast starts leaning on its own earlier forecasts, and the surprises drop out one by one.</li>
            <li>Choose "no season at all" and press "Pick best by AICc" with D = 1, then again with D = 0. Differencing a season that isn't there forces the model to undo it, with a Θ₁ near −1.</li>
          </ol>
        </section>
        <section>
          <h2>When to use something else</h2>
          <ul>
            <li><b>Short history.</b> A seasonal difference uses up the first season, and you need to see a pattern repeat to trust it. Below about three seasons, use seasonal naive or borrow the pattern from similar items.</li>
            <li><b>Weekly data with a yearly season (m = 52).</b> SARIMA is slow and fragile there. Use <a href="#dynamic-regression">regression with ARIMA errors</a> and Fourier terms instead.</li>
            <li><b>Promotions, price or weather drive sales.</b> SARIMA only knows the past of the series itself. SARIMAX adds drivers; see <a href="#dynamic-regression">dynamic regression</a>.</li>
            <li><b>Not sure.</b> Run it beside the others in the <a href="#forecast-lab">Forecast lab</a>.</li>
          </ul>
        </section>
        <section style="grid-column:1/-1">
          <h2>In code</h2>
          <p>Both fit the airline model on logs, hold out the last 24 months and forecast them. Put your data in a file with columns month and sales.</p>
          ${Lab.code.block({
            py: `import numpy as np
import pandas as pd
from statsmodels.tsa.statespace.sarimax import SARIMAX

y = pd.read_csv("sales.csv", parse_dates=["month"], index_col="month")["sales"].asfreq("MS")
train, test = y[:-24], y[-24:]

fit = SARIMAX(np.log(train), order=(0, 1, 1), seasonal_order=(0, 1, 1, 12)).fit(disp=False)
print(fit.summary())          # coefficients, AICc, Ljung-Box

fc = np.exp(fit.get_forecast(24).summary_frame(alpha=0.05)[["mean", "mean_ci_lower", "mean_ci_upper"]])
wape = (test - fc["mean"]).abs().sum() / test.abs().sum()
print(fc.round(0), f"WAPE {wape:.1%}")`,
            r: `library(forecast)

sales <- read.csv("sales.csv")$sales
y     <- ts(sales, frequency = 12, start = c(2015, 1))
train <- subset(y, end = length(y) - 24); test <- tail(sales, 24)

# lambda = 0 means model the log and undo it afterwards
fit <- Arima(train, order = c(0,1,1), seasonal = c(0,1,1), lambda = 0)
# or let it choose the orders: fit <- auto.arima(train, lambda = 0)
summary(fit)
checkresiduals(fit)           # ACF of the leftovers and Ljung-Box

fc <- forecast(fit, h = 24, level = 95)
sum(abs(test - fc$mean)) / sum(abs(test))   # WAPE`,
          })}
        </section>`,
    });

    const $ = (s) => root.querySelector(s);
    const P0 = { l: 44, b: 26, t: 10, r: 10 };
    const main = new Plot($("#main"), { pad: { l: 50 } }), pD = new Plot($("#dser"), { pad: P0 });
    const pA = new Plot($("#acf"), { pad: P0 }), pP = new Plot($("#pacf"), { pad: P0 });
    const plots = [main, pD, pA, pP];
    let y = AIR.slice(), src = "air", seed = 3, view = "both", R = null;

    function simulate() {
      const r = rng(seed), n = 132, m = 12;
      if (src === "drift") { // airline model run forward
        const e = Array.from({ length: n + 13 }, () => 5 * r.normal()), z = Array.from({ length: 13 }, (_, t) => 200 + 1.5 * t + 45 * Math.sin((2 * Math.PI * (t - 3)) / m) + 18 * Math.cos((4 * Math.PI * t) / m));
        for (let t = 13; t < n + 13; t++) z.push(z[t - 1] + z[t - 12] - z[t - 13] + e[t] - 0.6 * e[t - 1] - 0.4 * e[t - 12] + 0.24 * e[t - 13]);
        y = z.slice(13);
      } else {
        let a = 0;
        y = Array.from({ length: n }, (_, t) => { a = 0.6 * a + 8 * r.normal(); return 200 + (src === "fixed" ? 40 * Math.sin((2 * Math.PI * (t - 3)) / m) + 15 * Math.cos((4 * Math.PI * t) / m) : 0) + a; });
      }
      y = y.map((v) => +v.toFixed(1));
    }
    const setOwn = () => { $("#own").value = y.join(", "); };

    function acf(v, K) {
      const n = v.length, mu = v.reduce((a, b) => a + b, 0) / n, den = v.reduce((a, b) => a + (b - mu) ** 2, 0) || 1;
      return Array.from({ length: K }, (_, k) => { let s = 0; for (let t = k + 1; t < n; t++) s += (v[t] - mu) * (v[t - k - 1] - mu); return s / den; });
    }
    function pacf(r) {
      let phi = []; const out = [];
      for (let k = 1; k <= r.length; k++) {
        let num = r[k - 1], den = 1;
        for (let j = 1; j < k; j++) { num -= phi[j - 1] * r[k - j - 1]; den -= phi[j - 1] * r[j - 1]; }
        const a = num / den; phi = phi.map((v, j) => v - a * phi[k - 2 - j]); phi.push(a); out.push(a);
      }
      return out;
    }

    const order = () => Object.fromEntries(["p", "d", "q", "P", "D", "Q", "m"].map((k) => [k, +$("#" + k).value]));
    const name = (o) => `SARIMA${S.label(o)}<sub>${o.m}</sub>`;
    const unit = (o) => (o.m === 12 ? "month" : o.m === 4 ? "quarter" : "day");
    const cyc = (o) => (o.m === 7 ? "week" : "year");
    const isLog = () => $("#log").checked;
    const back = (v) => (isLog() ? Math.exp(v) : v);
    const slot = (t, o) => (o.m === 12 ? MON[t % 12] : o.m === 4 ? "Q" + ((t % 4) + 1) : DAY[t % 7]);
    const cycle = (t, o) => (src === "air" && o.m === 12 ? String(1949 + Math.floor(t / 12)) : `${cyc(o)[0].toUpperCase() + cyc(o).slice(1)} ${Math.floor(t / o.m) + 1}`);
    const wape = (te, f) => (100 * te.reduce((s, v, i) => s + Math.abs(v - f[i]), 0)) / te.reduce((s, v) => s + Math.abs(v), 0);

    function refit() {
      if (y.some((v) => v <= 0)) { $("#log").checked = false; $("#log").disabled = true; } else $("#log").disabled = false;
      const o = order(), hMax = Math.min(36, Math.max(3, y.length - Math.max(S.minLength({ ...o, d: 1, D: 1 }), 2 * o.m + 6)));
      $("#h").min = Math.min(6, hMax); $("#h").max = hMax;
      const h = Math.min(+$("#h").value, hMax), n = y.length - h, tr = y.slice(0, n), te = y.slice(n);
      const z = isLog() ? tr.map(Math.log) : tr;
      const f = S.fit(z, o), fc = f.forecast(h), g = S.fit(z, { ...o, P: 0, D: 0, Q: 0 }), gc = g.forecast(h);
      R = { o, h, n, z, te, f, fc, mean: fc.mean.map(back), lo: fc.mean.map((v, i) => back(v - 1.96 * fc.se[i])), hi: fc.mean.map((v, i) => back(v + 1.96 * fc.se[i])), plain: gc.mean.map(back), sn: te.map((_, i) => tr[n - o.m + (i % o.m)]) };
      $("#step").max = h; if (+$("#step").value > h) $("#step").value = h;
    }

    function drawMain() {
      const { h, n, mean, lo, hi, plain, sn, f, o, te } = R, N = y.length, shA = $("#shA").checked, shN = $("#shN").checked;
      const vals = [...y, ...mean, ...(shA ? plain : [])], a = Math.min(...vals), b = Math.max(...vals), sp = b - a || 1;
      const cap = [Math.max(a - sp * 0.35, Math.min(a, ...lo)), Math.min(b + sp * 0.35, Math.max(b, ...hi))];
      main.x = [-0.5, N - 0.5]; main.y = [cap[0] - sp * 0.04, cap[1] + sp * 0.04];
      main.clear();
      main.ctx.fillStyle = css("--grid"); main.ctx.fillRect(main.sx(n - 0.5), main.pad.t, main.sx(N - 0.5) - main.sx(n - 0.5), main.ih);
      const every = o.m * Math.max(1, Math.ceil(N / o.m / 8));
      main.axes({ xTicks: Array.from({ length: Math.ceil(N / every) }, (_, i) => i * every), xFormat: (v) => (src === "air" && o.m === 12 ? String(1949 + v / 12) : String(v + 1)), xLabel: src === "air" ? "" : unit(o), yLabel: src === "air" ? "thousand passengers a month" : "value" });
      const xs = [n - 1, ...mean.map((_, i) => n + i)];
      main.clip((c) => {
        c.fillStyle = css("--accent-soft"); c.beginPath();
        xs.forEach((x, i) => { const p = main.sy(i ? hi[i - 1] : y[n - 1]); i ? c.lineTo(main.sx(x), p) : c.moveTo(main.sx(x), p); });
        for (let i = xs.length - 1; i >= 0; i--) c.lineTo(main.sx(xs[i]), main.sy(i ? lo[i - 1] : y[n - 1]));
        c.fill();
      });
      main.path(f.fitted.map((_, t) => t), f.fitted.map(back), css("--accent"), 1.4, null, 0.55);
      main.path(y.map((_, t) => t), y, css("--ink"), 1.5);
      if (shA) main.path(xs, [y[n - 1], ...plain], css("--warm"), 2, [3, 3]);
      if (shN) main.path(xs, [y[n - 1], ...sn], css("--violet"), 1.8, [7, 3]);
      main.path(xs, [y[n - 1], ...mean], css("--accent"), 2.6);
      $("#mainCap").innerHTML = `${name(o)} fitted to the first ${n} ${unit(o)}s, then asked for the shaded ${h}, which it hasn't seen. The thin line is its one-step-ahead fit.`;

      const we = [wape(te, mean), wape(te, plain), wape(te, sn)], bestW = Math.min(...we);
      ["w1", "w2", "w3"].forEach((k, i) => { $("#" + k).textContent = we[i].toFixed(1) + "%"; $("#" + k).style.color = we[i] === bestW ? "var(--good)" : ""; });
      $("#aicc").textContent = f.aicc.toFixed(1);
      $("#cov").textContent = `${te.filter((v, i) => v >= lo[i] && v <= hi[i]).length} of ${h}`;
      const L = Math.min(2 * o.m, Math.floor(f.n / 3)), ra = acf(f.resid, L), nr = f.n, df = Math.max(1, L - o.p - o.q - o.P - o.Q);
      const pv = Lab.pchisqUpper(nr * (nr + 2) * ra.reduce((s, r, i) => s + (r * r) / (nr - i - 1), 0), df);
      $("#lb").innerHTML = pv > 0.05 ? `<span class="pill ok">No clear pattern (p = ${pv.toFixed(2)})</span>` : `<span class="pill warn">Pattern left (p ${pv < 0.001 ? "&lt; 0.001" : "= " + pv.toFixed(3)})</span>`;
    }

    const VIEWS = [["raw", "As is"], ["d", "Change on last period"], ["D", "Change on last season"], ["both", "Both changes"], ["res", "Leftovers"]];
    $("#view").innerHTML = VIEWS.map(([k, t]) => `<button type="button" data-v="${k}">${t}</button>`).join("");
    function drawDiff() {
      const { o, z, f } = R, m = o.m;
      const off = view === "res" ? f.lag : view === "raw" ? 0 : (view === "D" ? 0 : 1) + (view === "d" ? 0 : m);
      const v = view === "raw" ? z : view === "d" ? S.difference(z, 1, 0, m) : view === "D" ? S.difference(z, 0, 1, m) : view === "both" ? S.difference(z, 1, 1, m) : f.resid;
      root.querySelectorAll("#view button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === view)));
      const lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1;
      pD.x = [-0.5, z.length - 0.5]; pD.y = [lo - sp * 0.08, hi + sp * 0.08]; pD.clear();
      pD.axes({ yCount: 3, xTicks: Array.from({ length: Math.ceil(z.length / (2 * m)) }, (_, i) => i * 2 * m), xFormat: (x) => (src === "air" && m === 12 ? String(1949 + x / 12) : String(x + 1)) });
      if (lo < 0 && hi > 0) pD.path([0, z.length], [0, 0], css("--muted"), 1, [3, 3]);
      pD.path(v.map((_, i) => i + off), v, css("--ink"), 1.4);
      const K = Math.min(3 * m, v.length - 3), a = acf(v, K), pa = pacf(a), band = 1.96 / Math.sqrt(v.length);
      const bars = (p, vals, title) => {
        p.x = [0.3, K + 0.7]; p.y = [-1, 1]; p.clear();
        p.axes({ xTicks: [1, 2, 3].map((k) => k * m).filter((k) => k <= K), yTicks: [-1, 0, 1], xLabel: "" });
        p.clip((g) => {
          g.fillStyle = css("--violet-soft"); g.fillRect(p.pad.l, p.sy(band), p.iw, p.sy(-band) - p.sy(band));
          const bw = Math.max(2, Math.min(9, (p.iw / K) * 0.62));
          vals.forEach((r, i) => { g.fillStyle = (i + 1) % m === 0 ? css("--warm") : Math.abs(r) > band ? css("--accent") : css("--muted"); g.fillRect(p.sx(i + 1) - bw / 2, Math.min(p.sy(0), p.sy(r)), bw, Math.max(1, Math.abs(p.sy(r) - p.sy(0)))); });
        });
        const g = p.ctx; g.fillStyle = css("--ink"); g.font = `600 12px ${css("--font-body")}`; g.textAlign = "right"; g.textBaseline = "top"; g.fillText(title, p.w - p.pad.r - 4, p.pad.t + 4);
      };
      bars(pA, a, "ACF"); bars(pP, pa, "PACF");
      const big = a.map((r, i) => [i + 1, r]).filter(([, r]) => Math.abs(r) > band), lags = big.slice().sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])).slice(0, 4).map((p) => p[0]).sort((p, q) => p - q);
      const what = { raw: `The ${isLog() ? "log of the " : ""}series before any differencing.`, d: `Each ${unit(o)} minus the ${unit(o)} before. This removes a trend but leaves the season.`, D: `Each ${unit(o)} minus the same ${unit(o)} one ${cyc(o)} earlier. This removes a repeating season.`, both: "Both differences, one after the other. This is what the model works on when d = 1 and D = 1.", res: `What ${name(o)} could not explain. Ideally every bar sits inside the band.` }[view];
      $("#viewCap").innerHTML = `${what} Orange bars are whole seasons (lags ${m}, ${2 * m}, ${3 * m}); the band is what chance alone would give. ${big.length ? `${big.length} of ${K} ACF bars ${big.length === 1 ? "is" : "are"} outside it, the largest at lag${lags.length > 1 ? "s" : ""} ${lags.join(", ")}.` : `No ACF bars are outside it.`}`;
    }

    const sg = (v, dp) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(dp);
    function drawStep() {
      const { o, h, n, z, f, fc } = R, i = Math.min(+$("#step").value, h), T = n + i - 1, dp = isLog() ? 4 : 2, all = [...z, ...fc.mean];
      const full = (t) => `${slot(t, o)}, ${cycle(t, o)[0].toLowerCase() + cycle(t, o).slice(1)}`, when = (t) => (src === "air" && o.m === 12 ? `${slot(t, o)} ${cycle(t, o)}` : full(t));
      $("#stepV").textContent = `${when(T)} (${i} ahead)`;
      const yT = [], eT = [];
      f.yWeights.forEach((w, k) => { if (k && Math.abs(w) > 1e-9) yT.push({ k, t: T - k, w, v: all[T - k], fut: T - k >= n }); });
      f.eWeights.forEach((w, k) => { if (k && Math.abs(w) > 1e-9) eT.push({ k, t: T - k, w, v: f.surprise(T - k), fut: T - k >= n }); });
      const yAt = new Map(yT.map((x) => [x.t, x])), eAt = new Map(eT.map((x) => [x.t, x]));
      const c1 = Math.floor(T / o.m), c0 = Math.max(0, Math.min(c1 - 2, Math.floor(Math.min(...yT.map((x) => x.t), ...eT.map((x) => x.t), T) / o.m)));
      const cols = Array.from({ length: c1 - c0 + 1 }, (_, j) => c0 + j);
      const vf = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1));
      $("#cal").innerHTML = `<thead><tr><th></th>${cols.map((c) => `<th style="font:500 .78rem/1.2 var(--font-body);color:var(--muted);padding:2px">${cycle(c * o.m, o)}</th>`).join("")}</tr></thead><tbody>` +
        Array.from({ length: o.m }, (_, s) => `<tr><th style="text-align:left;font:500 .78rem/1 var(--font-body);color:var(--muted);padding-right:4px">${slot(s, o)}</th>${cols.map((c) => {
          const t = c * o.m + s, a = yAt.get(t), b = eAt.get(t);
          if (t > T) return `<td></td>`;
          const tgt = t === T, col = tgt ? "--ink" : a ? (a.w > 0 ? "--accent" : "--warm") : b ? "--violet" : null;
          const st = `padding:4px 5px;border-radius:6px;text-align:center;font-size:.8rem;line-height:1.25;border:${tgt ? "2px solid var(--ink)" : col ? `2px ${t >= n ? "dashed" : "solid"} var(${col})` : "2px solid transparent"};background:${tgt ? "transparent" : col ? `color-mix(in srgb, var(${col}) 14%, transparent)` : "var(--bg)"};color:${col ? "var(--ink)" : "var(--muted)"}`;
          const tags = [a ? `<span style="color:var(${a.w > 0 ? "--accent" : "--warm"});font-weight:600">${sg(a.w, 2)}×</span>` : "", b ? `<span style="color:var(--violet);font-weight:600">${sg(b.w, 2)}e</span>` : ""].filter(Boolean).join(" ");
          return `<td style="${st}">${tgt ? "<b>" : ""}${vf(back(all[t]))}${tgt ? "</b>" : ""}${tags ? `<br><span style="font:.72rem/1.2 var(--font-mono)">${tags}</span>` : ""}</td>`;
        }).join("")}</tr>`).join("") + "</tbody>";

      const th = (t, l) => `<th style="text-align:${l ? "left" : "right"};padding:4px 6px;border-bottom:1px solid var(--line);font-weight:500;color:var(--muted)">${t}</th>`;
      const td = (t, l, st = "") => `<td style="text-align:${l ? "left" : "right"};padding:4px 6px;border-bottom:1px solid var(--grid);${l ? "" : "font-family:var(--font-mono);"}${st}">${t}</td>`;
      let sum = 0; const row = (nm, w, v, st) => { sum += w * v; return `<tr>${td(nm, 1, st)}${td(sg(w, 3))}${td(sg(v, dp))}${td(sg(w * v, dp))}</tr>`; };
      let rows = yT.map((x) => row(`${isLog() ? "log of " : ""}${when(x.t)}${x.fut ? " (forecast)" : ""}`, x.w, x.v)).join("");
      rows += eT.map((x) => row(`surprise in ${when(x.t)}${x.fut ? " (unknown, so 0)" : ""}`, x.w, x.v, "color:var(--violet)")).join("");
      if (Math.abs(f.c) > 1e-12) rows += row("constant", 1, f.c);
      const ink = "font-weight:700;color:var(--ink)";
      $("#work").innerHTML = `<tr>${th("Ingredient", 1)}${th("weight")}${th("× value")}${th("= adds")}</tr>${rows || `<tr>${td("Nothing: this model has no terms", 1)}${td("")}${td("")}${td("")}</tr>`}
        <tr>${td(isLog() ? "Total (log scale)" : `Forecast for ${when(T)}`, 1, ink)}${td("")}${td("")}${td(sg(sum, dp), 0, ink)}</tr>` +
        (isLog() ? `<tr>${td(`Forecast for ${when(T)} = e^${sum.toFixed(4)}`, 1, ink)}${td("")}${td("")}${td(fmt(Math.exp(sum), 1), 0, ink)}</tr>` : "") +
        `<tr>${td("What actually happened", 1, "color:var(--muted)")}${td("")}${td("")}${td(fmt(y[T], 1), 0, "color:var(--muted)")}</tr>`;
      const cf = f.coef, parts = [["φ", cf.phi], ["Φ", cf.Phi], ["θ", cf.theta], ["Θ", cf.Theta]].flatMap(([s, a]) => a.map((v, j) => `${s}${"₁₂"[j]} = ${sg(v, 3)}`));
      $("#workCap").innerHTML = `${parts.length ? `Fitted coefficients: ${parts.join(", ")}. ` : ""}A surprise is actual minus expected${isLog() ? ", here on the log scale, so 0.05 means about 5% above" : ""}. Dashed cells are forecasts feeding later forecasts.`;
    }

    let table = null, timer = 0;
    const keyOf = () => [R.o.d, R.o.D, R.o.m, isLog(), R.n, y.join()].join("|");
    function candidates() {
      const key = keyOf();
      if (!table || table.key !== key) {
        const rows = [];
        for (const P of [0, 1]) for (const Q of [0, 1]) for (const p of [0, 1]) for (const q of [0, 1]) {
          const o = { ...R.o, p, q, P, Q }, f = S.fit(R.z, o);
          rows.push({ o, aicc: f.aicc, k: f.k, w: wape(R.te, f.forecast(R.h).mean.map(back)) });
        }
        table = { key, rows: rows.sort((a, b) => a.aicc - b.aicc) };
      }
      return table.rows;
    }
    function drawTable() {
      const { o, f, te, mean } = R, base = candidates(), same = (r) => ["p", "q", "P", "Q"].every((k) => r.o[k] === o[k]);
      const rows = base.some(same) ? base : [...base, { o, aicc: f.aicc, k: f.k, w: wape(te, mean) }].sort((a, b) => a.aicc - b.aicc);
      const best = rows[0].aicc, bw = Math.min(...rows.map((r) => r.w));
      const th = (t) => `<th style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--line)">${t}</th>`, td = (t, st = "") => `<td style="text-align:right;padding:4px 8px;border-bottom:1px solid var(--grid);${st}">${t}</td>`;
      $("#aicCap").innerHTML = `Every mix of p, q, P and Q at 0 or 1, with your d = ${o.d} and D = ${o.D}, ranked by AICc on the training data. Tap a row to use that model. AICc can't compare different d or D.`;
      $("#aict").innerHTML = `<tr>${th("Model")}${th("Parameters")}${th("AICc")}${th("Behind best")}${th("Held-out WAPE")}</tr>` + rows.map((r) => {
        const da = r.aicc - best;
        return `<tr data-o="${[r.o.p, r.o.q, r.o.P, r.o.Q]}" style="cursor:pointer;${same(r) ? "background:var(--accent-soft)" : ""}">${td(`${S.label(r.o)}<sub>${o.m}</sub>${same(r) ? " ◂ yours" : ""}`, "white-space:nowrap")}${td(r.k)}${td(r.aicc.toFixed(1))}${td(da < 0.05 ? "best" : "+" + da.toFixed(1), da <= 2 ? "color:var(--good);font-weight:600" : "")}${td(r.w.toFixed(1) + "%", r.w === bw ? "color:var(--good);font-weight:600" : "")}</tr>`;
      }).join("");
    }
    // The table fits 16 models, so let the charts redraw first.
    const laterTable = () => { clearTimeout(timer); timer = setTimeout(drawTable, 120); };

    function draw(fit = true) {
      if (fit) refit();
      $("#hV").textContent = R.h; $("#newd").disabled = src === "air" || src === "own";
      drawMain(); drawDiff(); drawStep();
      if (fit) laterTable();
    }
    const put = (o) => Object.entries(o).forEach(([k, v]) => { $("#" + k).value = v; });

    ["p", "d", "q", "P", "D", "Q", "m", "log"].forEach((k) => $("#" + k).addEventListener("change", () => draw()));
    $("#h").addEventListener("input", () => draw());
    ["shA", "shN"].forEach((k) => $("#" + k).addEventListener("change", () => draw(false)));
    $("#step").addEventListener("input", drawStep);
    $("#view").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { view = b.dataset.v; drawDiff(); } });
    $("#auto").addEventListener("click", () => { const { p, q, P, Q } = candidates()[0].o; put({ p, q, P, Q }); draw(); });
    $("#aict").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-o]"); if (!tr) return; const [p, q, P, Q] = tr.dataset.o.split(","); put({ p, q, P, Q }); draw(); });
    $("#newd").addEventListener("click", () => { seed++; simulate(); setOwn(); draw(); });
    $("#data").addEventListener("change", () => {
      src = $("#data").value;
      if (src === "own") { $("#ownBox").open = true; $("#ownMsg").textContent = "Edit or paste your numbers, then press the button."; draw(false); return; }
      if (src === "air") y = AIR.slice(); else simulate();
      $("#log").disabled = false; $("#log").checked = src === "air"; put({ m: 12 });
      setOwn(); draw();
    });
    $("#useOwn").addEventListener("click", () => {
      const v = $("#own").value.split(/[\s,;]+/).filter(Boolean).map(Number), m = +$("#m").value, need = Math.max(24, 3 * m + 6);
      if (v.some((x) => !isFinite(x))) { $("#ownMsg").textContent = "Some entries aren't plain numbers. Remove currency signs and thousands separators."; return; }
      if (v.length < need) { $("#ownMsg").textContent = `Only ${v.length} values; with a season of ${m} paste at least ${need}.`; return; }
      if (new Set(v).size < 3) { $("#ownMsg").textContent = "These values hardly change, so there is nothing to model."; return; }
      y = v.slice(-240); src = "own"; $("#data").value = "own";
      $("#ownMsg").textContent = v.length > 240 ? "Using your last 240 values." : `Using your ${v.length} values. The first is treated as the start of a season.`;
      draw();
    });

    setOwn(); draw();
    const stop = watch(plots.map((p) => p.c), (resized) => { if (resized) plots.forEach((p) => p.resize()); draw(false); });
    return () => { clearTimeout(timer); stop(); };
  },
});
