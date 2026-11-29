// "Prompt for an AI" section on every explainer.
// Builds a detailed, copyable prompt that asks an AI assistant to build a strong model (or analysis) of the method on the page.
// The prompt combines: the page's own brief (Lab.aiPrompts.pages[id], in js/ai-prompts-pages.js), the general good practice
// for that kind of work (KINDS below), the page's "Go deeper" papers with their summaries (js/papers.js), and the
// Research-tab studies linked to the page (js/research.js).
(function () {
  const KINDS = {
    forecast: {
      role: "forecasting scientist who also understands demand planning",
      thing: "forecasting model",
      ask: [
        "What exactly is being forecast (orders, shipments, sales, consumption), in what units, at what level (SKU, SKU-location, family) and in what time bucket?",
        "How much history is there per series, and how many series?",
        "What horizon do you need, what is the lead time, and how often will the forecast be re-run?",
        "Which decision does the forecast feed (ordering, production, budget, capacity), and is over- or under-forecasting more costly?",
        "Which known events affect demand (promotions, price changes, holidays, stockouts, new or discontinued items), and are they recorded?",
        "How is accuracy measured today, and what accuracy do you get now (the baseline to beat)?",
      ],
      tools: { py: "Python (pandas, statsmodels, statsforecast or sktime, matplotlib)", r: "R (tidyverse, fable / fabletools, feasts)", xl: "Excel (formulas only, no macros; FORECAST.ETS is allowed only as a cross-check)" },
      data: [
        "Profile the series first: frequency, date range, gaps, duplicate dates, zeros versus missing values. Show a plot and a summary before any modelling.",
        "Separate true demand from recorded sales: flag stockouts, promotions, price changes, holidays and one-off events so they don't silently distort the model.",
        "Detect outliers robustly (for example with MAD on residuals from a robust decomposition), decide case by case, and keep a log of every adjustment.",
        "Make calendar effects explicit (trading days, holidays, week or month of year) instead of hoping the model infers them.",
      ],
      validate: [
        "Use rolling-origin evaluation (time-series cross-validation): several forecast origins, refit or update at each one, and forecast the horizon the business actually needs. Never shuffle time.",
        "Always compare against simple benchmarks: naive, seasonal naive, and simple exponential smoothing or a moving average. A model that can't beat them is not worth its complexity.",
        "Report accuracy by horizon (one step ahead versus lead-time ahead) and by segment (fast, slow, intermittent items).",
        "Check the residuals: no remaining autocorrelation (ACF plot, Ljung–Box test), no bias, roughly constant spread.",
      ],
      measures: [
        "MAE and RMSE in units",
        "MASE (scaled by the in-sample seasonal naive error) so different items can be compared",
        "Bias: mean error and a tracking signal",
        "WMAPE; plain MAPE only where actuals are never near zero, and say why",
        "If you give intervals or quantiles: empirical coverage, and pinball loss or CRPS",
      ],
      tune: ["Choose parameters by minimising error on the rolling-origin validation windows, not by in-sample fit; show how the error changes as each key parameter changes."],
      deliver: ["Forecasts for the full horizon with prediction intervals", "An accuracy table against the benchmarks, by horizon", "A plot of history, fitted values, forecasts and intervals"],
      pitfalls: [
        "Leakage: features or adjustments that use information not known at forecast time",
        "Choosing the model on the same windows used to report its accuracy",
        "Over-reacting to noise: smoothing parameters that are too high, or too many terms",
      ],
    },
    ml: {
      role: "senior machine-learning engineer",
      thing: "machine-learning model",
      ask: [
        "What is the prediction target, exactly, and when is the prediction made relative to when the outcome is known?",
        "Which action will be taken on the prediction, and what does a false positive and a false negative each cost?",
        "How many rows and features are there, what types are they, and how much is missing?",
        "Is the data ordered in time, or grouped by customer, product or site (which changes how it must be split)?",
        "For classification: how rare is the positive class?",
        "Must the model be explainable to someone (a manager, a regulator, a customer)? Are there fairness or privacy limits on the features?",
        "Where will the model run, and how often will it be retrained?",
      ],
      tools: { py: "Python (pandas, scikit-learn, and LightGBM, XGBoost or PyTorch where needed)", r: "R (tidymodels)", xl: "Excel (formulas only, no macros) for a small worked version, plus the equivalent Python code for real-sized data" },
      data: [
        "Define the target and the moment of prediction exactly, and use only features that would be known at that moment.",
        "Split the data before any preprocessing. Fit scalers, imputers and encoders on the training part only, inside a pipeline.",
        "Handle missing values, categorical encoding and scaling the way this algorithm needs, and report the class balance or target distribution.",
        "Remove exact duplicates and make sure rows from the same entity (customer, product, store) don't sit on both sides of a split.",
      ],
      validate: [
        "Keep a final test set that is used once, at the end. Tune with k-fold cross-validation: stratified for classification, grouped when rows share an entity, time-ordered when the data is a time series.",
        "Compare against a simple baseline (majority class or mean, then a regularised linear or logistic regression).",
        "Report the mean and the spread across folds, not one lucky split.",
      ],
      measures: [
        "Classification: confusion matrix at the chosen threshold, precision, recall, F1, ROC AUC, PR AUC (for rare classes), log loss and a calibration plot",
        "Regression: MAE, RMSE and R² on held-out data",
        "The business cost of the errors at the chosen threshold",
      ],
      tune: [
        "Tune the few hyperparameters that matter most with random or Bayesian search inside cross-validation, and show a validation curve for the most important one",
        "For classifiers, pick the decision threshold from the costs of false positives and false negatives, not 0.5 by default",
      ],
      deliver: [
        "Clean, commented code built as a pipeline so it can be re-run on new data",
        "Feature importance (permutation importance or SHAP) with a sanity check that it makes business sense",
        "A short model card: data, intended use, metrics, known limits",
      ],
      pitfalls: [
        "Data leakage: target-derived features, preprocessing before the split, duplicates across splits",
        "Reporting training-set accuracy",
        "Plain accuracy on imbalanced data",
      ],
    },
    stats: {
      role: "applied statistician",
      thing: "statistical analysis",
      ask: [
        "What decision will this analysis inform, and what size of effect would matter in practice?",
        "How was the data collected (experiment, random sample, observational records), and what is one unit of analysis?",
        "Are observations independent, paired, repeated over time, or clustered?",
        "How many observations are there in each group, and what type is the outcome (continuous, count, yes/no, time-to-event)?",
        "Were the hypotheses and the analysis plan fixed before seeing the data?",
        "How many comparisons or tests will be run in total?",
      ],
      tools: { py: "Python (pandas, scipy.stats, statsmodels)", r: "R (base stats, tidyverse, broom)", xl: "Excel (formulas such as T.TEST, CHISQ.TEST, NORM.S.INV; no macros)" },
      data: [
        "Write down the question, the population, the unit of analysis and the hypotheses before looking at the outcome.",
        "Check for independence, duplicates, missing values and outliers, and plot the raw data by group before testing.",
      ],
      validate: [
        "Check assumptions (independence, normality of residuals, equal variances, expected counts) with plots as well as tests, and switch to a robust or non-parametric method when they fail.",
        "Confirm the main result with a second approach, such as a bootstrap or permutation test.",
      ],
      measures: [
        "Effect size with a confidence interval, not only a p-value",
        "Test statistic, degrees of freedom and p-value",
        "Power, or the minimum detectable effect, where relevant",
      ],
      tune: [],
      deliver: ["A plain-English conclusion a manager could act on, with the uncertainty stated", "The worked calculation with the numbers plugged in, so I can reproduce it"],
      pitfalls: [
        "p-hacking: trying many analyses and reporting the one that worked",
        "Confusing statistical significance with practical importance",
        "Reading 'not significant' as 'no effect'",
        "Presenting correlation as causation",
      ],
    },
    regression: {
      role: "applied statistician and econometrician",
      thing: "regression model",
      ask: [
        "Is the goal to predict, or to explain the effect of each driver (which changes how the model should be built)?",
        "What is the target, in what units, and which candidate drivers are available?",
        "How many observations are there, and are they over time, across items, or both?",
        "Which drivers are under the business's control, and which are not?",
        "Are there known groups, seasons or events that should be modelled explicitly?",
      ],
      tools: { py: "Python (pandas, statsmodels, scikit-learn)", r: "R (lm/glm, tidyverse, broom, car)", xl: "Excel (LINEST and worked formulas; no macros)" },
      data: [
        "Plot each predictor against the target and look for curves, outliers and hidden groups.",
        "Encode categories as dummy variables with a clear base level; centre or scale predictors where it helps interpretation.",
      ],
      validate: [
        "Run residual diagnostics: residuals versus fitted, Q-Q plot, scale-location, leverage and Cook's distance.",
        "Check multicollinearity with variance inflation factors (VIF).",
        "Measure out-of-sample error with cross-validation or a hold-out set, not only in-sample R².",
      ],
      measures: ["Coefficients with standard errors and confidence intervals, interpreted in business units", "R² and adjusted R², plus RMSE or MAE on held-out data"],
      tune: [],
      deliver: ["The fitted equation with each coefficient explained in plain English", "Diagnostic plots and what each one shows"],
      pitfalls: ["Extrapolating beyond the range of the data", "Leaving out an important driver (omitted-variable bias)", "Reading coefficients as causal without a design that supports it"],
    },
    supply: {
      role: "supply chain analyst and inventory planner",
      thing: "planning model",
      ask: [
        "Which items and locations are in scope, and how many?",
        "What service target do you work to (cycle service level, fill rate, or something else), and does it differ by segment?",
        "What are the lead times, how variable are they, and how often can you review and order?",
        "What does it cost to order, to hold a unit for a year, and to run short (lost sale, backorder, expedite)?",
        "Are there constraints such as minimum order quantities, pack sizes, shelf life, capacity or budget?",
        "Is demand history true demand, or does it include stockout periods that hide lost sales?",
      ],
      tools: { py: "Python (pandas, numpy, scipy; simulation where useful)", r: "R (tidyverse)", xl: "Excel (input cells kept separate from formula cells; no macros)" },
      data: [
        "Gather demand history at the level decisions are made (for example SKU by location by week), actual lead times with their variability (not quoted ones), unit, ordering, holding and shortage costs, and the service target.",
        "Clean the demand: stockouts hide true demand (censoring), and returns, one-off orders and data errors should be flagged. Be clear whether the data is orders, shipments or sales.",
      ],
      validate: [
        "Test the model on history: simulate the policy on past demand and compare the service, stock and cost it actually achieves with what the formula promised.",
        "Run a sensitivity analysis on the uncertain inputs (lead time, demand variability, costs) and show which ones move the answer most.",
      ],
      measures: ["Cycle service level and fill rate (they are different)", "Average inventory in units and money, and its carrying cost", "Orders placed, stockouts and backorders", "Total relevant cost"],
      tune: [],
      deliver: ["A calculation table that works in a spreadsheet, with inputs separated from formulas", "A short explanation of the trade-offs and what the business has to decide"],
      pitfalls: [
        "Assuming normal demand for slow or lumpy items",
        "Mixing time buckets (monthly standard deviation with a weekly lead time) without scaling",
        "Using demand variability where forecast error is what drives safety stock",
        "Quoted rather than actual lead times",
      ],
    },
    finance: {
      role: "financial analyst who works with supply chain teams",
      thing: "business-case model",
      ask: [
        "What decision is being made, what are the alternatives (including doing nothing), and over what time horizon?",
        "What cost of capital or hurdle rate should be used, and should the analysis be before or after tax?",
        "Which figures are firm (quotes, contracts) and which are estimates, and how uncertain are the estimates?",
        "Who will read the result, and what measure do they expect to see (NPV, payback, margin per unit)?",
        "Are there currency, inflation or tax effects to include?",
      ],
      tools: { py: "Python (pandas, numpy, numpy-financial)", r: "R (tidyverse)", xl: "Excel (NPV, XNPV, IRR, MIRR and worked formulas; inputs separate from calculations; no macros)" },
      data: [
        "List every cash flow or cost with its timing, source and how confident we are in it. Separate one-off from recurring, and use only incremental amounts.",
        "Agree the discount rate (cost of capital), tax, inflation and currency treatment before calculating.",
      ],
      validate: ["Reconcile totals to known figures (accounts, invoices, budgets).", "Run scenarios (base, downside, upside), a tornado sensitivity, and break-even values for the key inputs."],
      measures: ["The headline measure(s) for this page, with their break-even points", "Results per unit (per SKU, order or customer) where that helps decisions"],
      tune: [],
      deliver: ["A spreadsheet-style model with inputs separated and every formula visible", "A one-paragraph recommendation with the key risks"],
      pitfalls: ["Counting sunk costs", "Double counting the same benefit", "Averages hiding mix effects", "Mixing nominal and real rates"],
    },
    risk: {
      role: "risk analyst",
      thing: "risk model",
      ask: [
        "What loss or outcome are we measuring, in what units, and over what time horizon?",
        "Which risks or events are in scope, and what history or data exists for each?",
        "How do the risks move together (shared suppliers, regions, seasons)?",
        "What threshold or risk appetite matters (for example 'we can absorb a loss up to X')?",
        "Which mitigations are being considered, and what do they cost?",
      ],
      tools: { py: "Python (numpy, pandas, scipy; Monte Carlo simulation)", r: "R (tidyverse)", xl: "Excel (RAND-based simulation with a data table, no macros)" },
      data: [
        "Define the loss or exposure variable, its units and the time horizon.",
        "Gather historical events and distributions, and how risks move together. Keep expert judgements separate from measured data and label them.",
      ],
      validate: [
        "Backtest against history where possible (for VaR, count how often losses exceeded it).",
        "Stress and scenario tests that go beyond anything in the history.",
        "For simulations, check convergence: show the result for increasing run counts and with different seeds.",
      ],
      measures: ["Expected loss, percentiles (VaR) and tail averages (CVaR / expected shortfall)", "Probability of breaching the thresholds that matter to the business"],
      tune: [],
      deliver: ["The model with every assumption listed", "A chart of the loss distribution with the key percentiles marked", "Which mitigations reduce the tail the most per unit of cost"],
      pitfalls: ["Assuming risks are independent when they are correlated", "Thin tails from a normal assumption", "False precision from subjective scores"],
    },
    optimization: {
      role: "operations research analyst",
      thing: "optimization model",
      ask: [
        "What exactly is being decided (quantities, assignments, routes, locations), and over what time period?",
        "What is the objective: lowest cost, highest profit, best service, or a trade-off between them?",
        "Which constraints are hard (capacity, demand must be met, budgets) and which are soft preferences?",
        "How big is the problem (number of products, sites, vehicles, periods)?",
        "How fast must it solve, and how often will it be re-run?",
        "How is this decided today, so the result can be compared with the current plan?",
      ],
      tools: { py: "Python (PuLP or OR-Tools; scipy.optimize where it fits)", r: "R (ompr with a solver such as HiGHS or GLPK)", xl: "Excel Solver (Simplex LP for linear models, Evolutionary for the rest)" },
      data: [
        "Write the decision variables, the objective and every constraint in words first, then as maths. Ask me about any rule planners apply informally.",
        "Use real costs, capacities and demands, with units stated for every number.",
      ],
      validate: [
        "Check feasibility, and that the constraints that should bind do bind.",
        "Compare with the current plan and with a simple heuristic; solve a tiny instance by hand or brute force to confirm the model is right.",
        "Run a sensitivity analysis: shadow prices, reduced costs, and what-ifs on the key parameters.",
      ],
      measures: ["Objective value, the optimality gap (or a lower bound) and the run time", "Slack on each constraint", "Savings against the current plan"],
      tune: [],
      deliver: ["The model written in maths and in code", "The solution in a table a planner can read", "What changes the answer, from the sensitivity analysis"],
      pitfalls: ["Leaving out constraints planners apply informally", "Optimizing a proxy that is not the real business objective", "Trusting a heuristic without comparing it to a bound"],
    },
    data: {
      role: "data quality analyst",
      thing: "data-checking procedure",
      ask: [
        "Where does the data come from, and what does one row represent?",
        "What will the cleaned data be used for next (forecasting, reporting, a model)?",
        "Which values are known to be valid or invalid (ranges, codes, business rules)?",
        "Should flagged values be corrected, removed, or only marked for review, and who reviews them?",
        "How much data is there, and how often will the check be run?",
      ],
      tools: { py: "Python (pandas, numpy, scipy, scikit-learn where needed)", r: "R (tidyverse)", xl: "Excel (formulas and conditional formatting; no macros)" },
      data: ["Profile every column first: type, range, missing values, distinct counts and duplicates."],
      validate: [
        "Review a random sample of flagged and unflagged rows by hand and estimate how many flags are false alarms.",
        "Inject a few known errors or anomalies and check the procedure finds them.",
      ],
      measures: ["The number and share of rows flagged, by reason", "Precision of the flags on the reviewed sample"],
      tune: ["Show how the number of flags changes with the threshold, so a sensible threshold can be chosen and justified."],
      deliver: ["A repeatable script, and a table of flagged rows with the reason for each flag", "A short note of what to fix at the source"],
      pitfalls: ["Deleting rows instead of flagging them", "Thresholds computed from contaminated data (outliers inflate the mean and standard deviation)"],
    },
    llm: {
      role: "machine-learning engineer who builds language-model applications",
      thing: "language-model system",
      ask: [
        "What task should the system do, for whom, and what does a good answer look like?",
        "What documents or data can it draw on, how many, and how often do they change?",
        "Which model or API can be used, and what are the cost and speed limits?",
        "What must it never do (make up facts, reveal private data, give advice outside its scope)?",
        "How will answers be checked, by people or automatically?",
      ],
      tools: { py: "Python (PyTorch or numpy for the maths; an LLM API or open model for the application)", r: "R (torch for R) or Python", xl: "Excel for a tiny worked version of the maths, plus Python for the real thing" },
      data: ["Collect a small, representative set of real inputs, and the correct outputs for them, before building anything."],
      validate: [
        "Build an evaluation set first (at least 50 real examples with expected answers) and score every change against it.",
        "Compare against a simple baseline (keyword search, a smaller model, or no retrieval).",
      ],
      measures: ["Task accuracy on the evaluation set", "Cost and latency per request", "Failure cases grouped by type"],
      tune: [],
      deliver: ["Working code", "The evaluation set and scores", "A list of known failure modes"],
      pitfalls: ["Judging quality from a handful of hand-picked examples", "Changing several things at once so you can't tell what helped"],
    },
  };

  const TOOLS = [["py", "Python"], ["r", "R"], ["xl", "Excel"], ["any", "Let the AI choose"]];
  const PAGE_URL = "https://nichevo.github.io/statml-lab/#";

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const list = (arr) => arr.filter(Boolean).map((s) => `- ${s}`).join("\n");

  function brief(ex) {
    const pages = (Lab.aiPrompts && Lab.aiPrompts.pages) || {};
    return pages[ex.id] || { k: "stats", t: `Build a careful, well-tested version of the method on this page: ${strip(ex.title)}.` };
  }

  function research(id) {
    const items = (Lab.research && Lab.research.items) || [];
    const avg = (r) => (r.score || [0]).reduce((a, b) => a + b, 0) / (r.score || [0]).length;
    return items.filter((r) => (r.related || []).includes(id)).sort((a, b) => avg(b) - avg(a) || (b.date > a.date ? 1 : -1)).slice(0, 6);
  }

  // Build the prompt text. opts: { tool: "py" | "r" | "xl" | "any", context: string }
  Lab.buildPrompt = (ex, opts = {}) => {
    const b = brief(ex), k = KINDS[b.k] || KINDS.stats;
    const tool = opts.tool || "py", ctx = (opts.context || "").trim();
    const thing = b.thing || k.thing, role = b.role || k.role;
    const out = [];
    out.push(`You are a ${role}. Help me build a really good ${thing} using the method below. Work step by step, explain each step in plain English, and show the key numbers at every step so I can check them. Where you make a judgement call, say what you chose and why.`);

    out.push(`## Goal\n${b.t}`);
    const qs = [...(b.q || []), ...(k.ask || [])];
    if (ctx) out.push(`## My data and situation\n${ctx}`);
    out.push(`## Questions to ask me first\nBefore you build anything, ask me the clarifying questions below${ctx ? " that my description above does not already answer" : ""}, in one numbered list, and wait for my answers. Add any other question you need for this use case. If I don't know an answer, suggest a sensible default and say how it would change the result.\n${qs.map((s, i) => `${i + 1}. ${s}`).join("\n")}\nIf I say "just go", build it on a realistic simulated dataset, say exactly how you simulated it and which defaults you assumed, and keep the code ready for my real data.`);

    const toolLine = tool === "any" ? "Choose the tool that suits this best, tell me why, and keep it reproducible." : `Use ${k.tools[tool]}.` + (tool === "xl" ? " Lay the workbook out so inputs, calculations and results are in separate, labelled blocks, and give every formula exactly as I should type it." : " Make the code runnable from top to bottom, with comments, a fixed random seed, and no hidden steps.");
    out.push(`## Tool\n${toolLine}`);

    if (b.m && b.m.length) out.push(`## What makes this ${thing} good: get these right\n${list(b.m)}`);
    out.push(`## Prepare the data\n${list([...(b.d || []), ...k.data])}`);
    out.push(`## Test it honestly\n${list([...(b.v || []), ...k.validate])}`);
    out.push(`## Measures to report\n${list([...(b.x || []), ...k.measures])}`);
    const tune = [...(b.u || []), ...k.tune];
    if (tune.length) out.push(`## Tuning and sensitivity\n${list(tune)}`);
    out.push(`## Pitfalls to avoid\n${list([...(b.p || []), ...k.pitfalls])}`);

    const deliver = [...(b.o || []), ...k.deliver, "A short plain-English summary: what the result says, how sure we can be, what could make it wrong, and what to do next"];
    out.push(`## What to give me\n${deliver.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);

    const refs = (ex.deeper || []).map(([t, u, d]) => {
      const s = Lab.paperSummaries && Lab.paperSummaries[u];
      return `- ${strip(t)} (${u})${s ? `: ${strip(s)}` : d ? `: ${strip(d)}` : ""}`;
    });
    const rs = research(ex.id).map((r) => `- ${strip(r.title)}, ${strip(r.authors)} (${r.date.slice(0, 4)}, ${r.url}): ${strip(r.summary)}${r.why ? ` Why it matters: ${strip(r.why)}` : ""}`);
    if (refs.length || rs.length) {
      out.push(`## Research to draw on\nUse these sources. Follow their evidence where it differs from habit, and tell me when you do. If you can't open a link, rely on the summary given here and say so.${refs.length ? `\n\nKey papers and texts:\n${refs.join("\n")}` : ""}${rs.length ? `\n\nRecent studies:\n${rs.join("\n")}` : ""}`);
    }
    out.push(`## Background\nThis brief comes from the interactive explainer "${strip(ex.title)}" (${PAGE_URL}${ex.id}), which introduces the method like this: ${strip(ex.lede)}`);
    return out.join("\n\n");
  };

  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

  Lab.aiPromptSection = (ex) => {
    const b = brief(ex), k = KINDS[b.k] || KINDS.stats, thing = b.thing || k.thing;
    const tool = store.get("lab.aiTool") || "py";
    return `<section class="aip" data-ex="${esc(ex.id)}">
      <h2>Prompt for an AI</h2>
      <p>Copy this into Claude, ChatGPT or another assistant to have it build a strong ${esc(thing)} of your own. It spells out what makes the method work, how to test it honestly, the measures to report, the usual pitfalls, and the research linked on this page. Describe your data below and the prompt includes it.</p>
      <div class="aip-opts">
        <div class="ctrl"><label>Build it in</label><div class="seg" role="group" aria-label="Tool">${TOOLS.map(([v, l]) => `<button type="button" data-tool="${v}" aria-pressed="${v === tool}">${l}</button>`).join("")}</div></div>
        <div class="ctrl aip-ctx"><label for="aipctx-${esc(ex.id)}">Your data and goal (optional)</label><textarea id="aipctx-${esc(ex.id)}" rows="2" placeholder="e.g. 3 years of weekly sales for 400 SKUs in a CSV; forecasts drive orders with a 6-week lead time"></textarea></div>
      </div>
      <div class="aip-bar"><button type="button" class="aip-copy">Copy prompt</button><span class="aip-n"></span></div>
      <details class="aip-show"><summary>Read the full prompt</summary><pre class="aip-text" tabindex="0"></pre></details>
    </section>`;
  };

  function refresh(sec) {
    const ex = Lab.explainers.find((e) => e.id === sec.dataset.ex); if (!ex) return;
    const tool = (sec.querySelector("[data-tool][aria-pressed=true]") || {}).dataset?.tool || "py";
    const txt = Lab.buildPrompt(ex, { tool, context: sec.querySelector("textarea").value });
    sec.querySelector(".aip-text").textContent = txt;
    sec.querySelector(".aip-n").textContent = `about ${Math.round(txt.split(/\s+/).length / 10) * 10} words`;
  }
  Lab.aiPromptRefresh = (root) => (root || document).querySelectorAll(".aip").forEach(refresh);

  // The page HTML is inserted by the router; fill the prompt once it appears.
  new MutationObserver(() => document.querySelectorAll(".aip:not([data-ready])").forEach((s) => { s.dataset.ready = "1"; refresh(s); }))
    .observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("click", (e) => {
    const t = e.target.closest(".aip [data-tool]");
    if (t) {
      const sec = t.closest(".aip");
      sec.querySelectorAll("[data-tool]").forEach((x) => x.setAttribute("aria-pressed", x === t));
      store.set("lab.aiTool", t.dataset.tool);
      refresh(sec);
      return;
    }
    const c = e.target.closest(".aip-copy"); if (!c) return;
    const sec = c.closest(".aip"); refresh(sec);
    const pre = sec.querySelector(".aip-text"), txt = pre.textContent;
    const done = () => { c.textContent = "Copied"; setTimeout(() => (c.textContent = "Copy prompt"), 1500); };
    const sel = () => { sec.querySelector(".aip-show").open = true; const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); c.textContent = "Selected: press Ctrl+C"; setTimeout(() => (c.textContent = "Copy prompt"), 2500); };
    try { navigator.clipboard.writeText(txt).then(done, sel); } catch (err) { sel(); }
  });
  let tmr = null;
  document.addEventListener("input", (e) => {
    const sec = e.target.closest && e.target.closest(".aip"); if (!sec) return;
    clearTimeout(tmr); tmr = setTimeout(() => refresh(sec), 150);
  });

  Lab.aiPrompts = Lab.aiPrompts || {};
  Lab.aiPrompts.kinds = KINDS;
})();
