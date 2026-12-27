# StatML Lab

Interactive visual explainers for statistics, machine learning, forecasting and supply chain. Each page lets you move the numbers yourself and watch the result change, then shows how to do the same calculation in Excel.

**Live site:** https://nichevo.github.io/statml-lab/

It is plain HTML, CSS and JavaScript. There is no build step, no framework and no server code.

## What every page has

- **A live figure** with sliders, buttons or editable tables. Every control moves the headline numbers.
- **Worked numbers** showing the formula with today's values plugged in.
- **Do it yourself**: step-by-step Excel formulas to rebuild the calculation in a spreadsheet.
- **Check yourself**: a short quiz with the answers hidden until you open them.
- **Go deeper**: textbooks, free course notes and the original research papers (DOI or arXiv links), each with a one-line summary of what the paper found.
- **Prompt for an AI** (at the bottom): a detailed, copyable prompt that asks an AI assistant to build a strong model of the method on your own data. It lists the clarifying questions the AI should ask first, what makes the method work, data preparation, honest testing, measures, pitfalls and deliverables, and pulls in the page's papers and related Research items. Choose Python, R or Excel, and optionally describe your data.
- **Glossary links**: plain-language definitions of 480+ terms, cross-linked to the pages that use them.

## Contents (137 explainers)

| Area | Pages |
|---|---|
| Case studies | One product from start to finish: cleaning the sales history, choosing a forecast on a fair test, safety stock from forecast error, a year of ordering, yearly cost by service target, and supplier-delay risk. A machine-learning project step by step: framing, a leakage audit, a time-based split, baselines, tuning, five ways to value a feature, a cost-based threshold and drift monitoring |
| Forecasting | Forecast lab, moving averages and exponential smoothing, seasonal decomposition, the Theta method, accuracy measures (MAE, MAPE, RMSE, MASE, bias), autocorrelation (ACF/PACF), ARIMA, seasonal ARIMA (SARIMA), intermittent demand and Croston, forecast value added, probabilistic forecasts (make one four ways, read it, check it, stock to it), prediction intervals, ensembles, hierarchical reconciliation, futures that add up (ranges for every level from replayed errors, flow matching and HCFM), rolling-origin backtesting, regression with promotions, pinball loss and CRPS, new-product forecasting (Bass model and analogues), global ML forecasting across many SKUs, a LightGBM forecast explained part by part (for one item, a store or the whole range), recurrent neural networks (RNN/LSTM), conformal prediction intervals, the Kalman filter, dynamic regression (drivers with AR errors), pre-trained foundation models (Chronos-3, Chronos-2, TimesFM, TiRex, Moirai, TabPFN-TS, TimeH2O) and the covariate range check, inside Chronos (scaling, 4,094-bin tokens, sampled paths, patches and direct quantiles, totals over the horizon, Chronos-3 text steering) |
| Supply chain | Bullwhip effect, reorder point / safety stock / EOQ, lead-time error, monthly-to-weekly splits, frozen zones, demand sensing, risk pooling, multi-echelon safety stock, ABC/XYZ, service level vs cost, censored demand, level vs chase S&OP, landed cost and margin, tariffs, value of a better forecast, carrying cost, newsvendor, cost to serve, freight, cash-to-cash, MOQs and price breaks, ROI/NPV/payback, comparing investments (IRR, MIRR, profitability index, equivalent annual cost, tax and depreciation, tornado), plant shutdowns, delivery routing, network design, Monte Carlo inventory simulation, (s, Q) / (s, S) / periodic review policies, how planning systems fit together (S&OP, DRP, MPS, MRP, ERP, and a race against reorder points, kanban and DDMRP), DRP (sales forecast to shipment and stock forecast), MRP and bills of materials, available-to-promise, stock record accuracy and cycle counting, FIFO / LIFO / FEFO, lot sizing (Wagner–Whitin, Silver–Meal), shortage allocation, queues and Little's law |
| Data quality | Outliers (z-score, IQR, MAD), time-series anomalies, change points (CUSUM), Bayesian online change point detection (run-length posterior, compared with and fed into LightGBM-style forecasts), missing data, distributions and Q-Q plots, correlation traps, Benford's law, isolation forest, k-means clustering and PCA |
| Data cleaning | Cleaning a messy table step by step (trim, map variants, parse numbers and dates, de-duplicate, fill from reference data, validation rules, with the pipeline as code), a cookbook of 20 cleaning recipes with code in Python, R, SQL and Excel, and fuzzy matching of near-duplicate names (edit distance, Jaro–Winkler, bigram Jaccard, grouping at a threshold) |
| Statistics | R², least squares, central limit theorem, confidence intervals and the bootstrap, hypothesis tests and p-values, ANOVA and chi-square, A/B tests and power, difference-in-differences and causal impact, Bayesian updating, ridge and lasso regularisation, regression pitfalls (curves, uneven noise, outliers, extrapolation, missing drivers, collinearity), rolling up numbers (bottom-up vs averages), non-parametric tests (Mann–Whitney, permutation), multiple testing (Bonferroni, Holm, Benjamini–Hochberg), control charts (SPC), Pareto analysis and the 80/20 rule (rank by count or cost, luck check, what fixing the top few saves) |
| Machine learning | Logistic regression and the confusion matrix, overfitting and cross-validation, bias–variance, gradient descent, attention in transformers, a whole transformer block with embeddings (a tiny model trains in the browser), decision trees and random forests, model trees (M5, a line in each leaf) and RuleFit, gradient-boosted trees step by step, LightGBM vs CatBoost vs XGBoost (tree growth, categories, missing values, speed), SHAP values, neural networks from scratch (perceptron to hidden layers), convolutional neural networks (draw a digit and watch a real CNN read it), decision trees, k-nearest neighbours, naive Bayes, support vector machines, an eight-model comparison, rare events and calibration, feature engineering and leakage, hyperparameter tuning with PDP/ICE plots, model drift, how chatbots sample words, embeddings search and RAG, market basket analysis (Apriori, lift), reinforcement learning for ordering (Q-learning) |
| Risk | Value at Risk and expected shortfall (VaR/CVaR), Monte Carlo risk simulation, sensitivity analysis (tornado, spider plot, break-even values, two-way table, Sobol indices), supplier disruption (time to recover / time to survive, HHI), risk matrix and FMEA, supply chain stress tests, value of information (EVPI/EVSI) |
| Optimization | Linear programming, integer programming and branch and bound, simulated annealing, genetic algorithms |

A **Which method when?** page has flowcharts for choosing a forecasting method, accuracy measure, statistical test, ML model, supply chain tool or risk measure, each ending at the relevant explainer.

A **Research** page lists recent studies and posts in these areas, each with a plain-English summary, why it matters, and links to the explainers that cover the idea. Filter by topic, type and date; sort newest or oldest first. The recent list lives in `js/research.js` and is refreshed weekly. A second collection of **landmark** papers (older, much-cited work the methods come from, with OpenAlex citation counts) lives in `js/research-landmarks.js`. A third collection of **discussions** (much-shared blog posts, essays, tutorials and forum threads, each with what to read it for) lives in `js/research-discussions.js`. Switch between them with Everything / Recent / Landmarks / Discussions.

A **Concept map** page (`#map`) shows how the topics connect: a round web of 20 themes that you zoom into to reach the topics, then one topic with what to learn first, where it leads, its alternatives and what it works with. Its search box also finds pages by glossary term. A **Research papers** switch adds the papers behind each topic, taken from the Research page and the "Go deeper" links, with summaries and links out. Every explainer links to its own place on the map.

The home page also groups pages into **learning paths**: Start-to-finish case studies, Forecasting from zero, Inventory and supply chain, Supply chain money, Supply chain risk, Optimization and network design, Data quality, Data cleaning, Statistics for decisions, Machine learning foundations, More machine-learning models, and How LLMs work.

The **[forecast explainer](tools/forecast-explainer/)** is a separate one-file tool: give it a CSV of your own model's forecasts and driver contributions, and it explains them offline.

## Run it locally

Open `index.html` in a browser. Or serve the folder:

```
python3 -m http.server
```

Then visit http://localhost:8000.

## Publish on GitHub Pages

In the repository's **Settings > Pages**, choose "Deploy from a branch", branch `main`, folder `/ (root)`. The site appears at `https://<user>.github.io/<repo>/` a minute or two later.

## Project layout

```
index.html              page shell; loads every script in order
css/style.css           all styles, light and dark themes
js/plot.js              Lab.Plot canvas helper (axes, lines, dots)
js/app.js               routing, home page, groups, learning paths, quiz / DIY / go-deeper rendering
js/papers.js            one-line summaries shown under research-paper links
js/glossary.js          glossary terms and their cross-links
js/choose.js            "Which method when?" decision flowcharts
js/map-data.js          concept map: themes, short names and the links between topics
js/map-page.js          concept map page: the zoomable web, the view of one topic, and search
js/research.js          Research list (one object per study or post)
js/research-landmarks.js  Landmark papers for the Research tab (landmark: true)
js/research-discussions.js  Standout posts and threads for the Research tab (discussion: true)
js/research-page.js     Research page: filters, sorting, cards
js/ai-prompts.js        "Prompt for an AI" section: builder, copy button, general good practice per kind of model
js/ai-prompts-pages.js  per-explainer prompt briefs (goal, clarifying questions, essentials, pitfalls)
js/cnn-data.js          weights of the small digit-reading CNN, plus sample MNIST digits
js/tsfm.js              Lab.tsfm: downloads the pre-trained Chronos models on request and forecasts with them
js/tsfm-engine.js       runs the Chronos models in plain JavaScript and WebAssembly (in a Web Worker)
models/                 the Chronos weights, their licence and how they were converted; explain-forecast.py, which trains the forecast explained on that page
js/explain-forecast-data.js  its output: simulated sales, forecast parts and LightGBM trees (loaded only when the page opens)
js/gbm.js               small gradient-boosting helper (used by global ML forecasting, the model zoo and tuning)
js/sarima.js            seasonal ARIMA by exact maximum likelihood (used by the SARIMA page and the Forecast lab)
js/code-tabs.js         Lab.code.block: code snippets with Python / R / SQL / Excel tabs; the chosen language is remembered
js/range-check.js       Lab.rangeCheck: flags planned drivers outside their past range, or categories never seen before
js/explainers/*.js      one file per explainer
tools/forecast-explainer/  standalone offline page that explains your own model's output CSV (see its README)
```

## Add an explainer

1. Copy a file in `js/explainers/` (for example `r-squared.js`) and change `id`, `group`, `title`, `blurb`, `lede` and `glyph`. The `group` must be one of the groups listed at the top of `js/app.js`.
2. Fill in the shared sections:
   - `quiz: [[question, answer], ...]`
   - `diy: { intro, steps: [[text, excelFormula], ...] }`
   - `deeper: [[title, url, note], ...]`
3. In `mount(root)`, build the page with `Lab.page(this, { figure, panel, notes })`, draw with `Lab.Plot`, and return the cleanup function from `Lab.watch(...)`.
4. Add a `<script>` tag for it near the bottom of `index.html`.
5. If a `deeper` link is a research paper, add a one-line summary for its URL in `js/papers.js`.
6. Add any new terms to `js/glossary.js`, with the explainer's `id`, so the glossary links to the page.
7. Add a brief for it in `js/ai-prompts-pages.js` (kind, goal, clarifying questions, essentials, pitfalls) so its "Prompt for an AI" is specific.
8. Add it to `topics` in `js/map-data.js` with a theme, a short name and its links (`first`, `vs`, `with`). Until then the map lists it under "New pages".
9. To include it in a learning path, add its `id` to `PATHS` in `js/app.js`.

## Credits

The visual style was inspired by [this R² explainer](https://mic-wypych.github.io/r2_explainer/). The references on each page point to the original authors.
