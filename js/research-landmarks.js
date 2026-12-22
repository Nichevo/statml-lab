// Landmark papers for the "Research" tab: older (more than 12 months), much-cited work that the
// methods on this site come from. Same fields as js/research.js, plus:
//   landmark: true      puts the item in the "Landmarks" collection
//   cites: number       citation count from OpenAlex (api.openalex.org) on Lab.research.citesAsOf; omitted when
//                       OpenAlex splits the paper across records and the count would mislead
//   legacy: "..."       optional, what the paper changed in practice
// Dates may be "YYYY" or "YYYY-MM" when the exact day isn't meaningful (first public version).
// The weekly refresh task adds recent items to js/research.js; it does not need to touch this file.
(function () {
  const R = Lab.research;
  R.citesAsOf = "2026-11-29";
  const L = (x) => R.items.push(Object.assign({ type: "paper", landmark: true }, x));

  // ---------------------------------------------------------------- Forecasting: methods
  L({
    date: "1957", title: "Forecasting seasonals and trends by exponentially weighted moving averages",
    authors: "Holt", source: "ONR memorandum 1957; reprinted in International Journal of Forecasting 20(1), 2004", url: "https://doi.org/10.1016/j.ijforecast.2003.09.015",
    score: [5, 3, 5], cites: 2215, topics: ["Forecasting"],
    summary: "A US Navy research memo that took simple exponential smoothing (a weighted average where recent weeks count most) and added a second smoothed number for the trend, then a third for seasonality. Each is updated with one line of arithmetic every period.",
    why: "Holt's linear trend method, and its seasonal extension, are still the default baseline in most planning systems. If your system says 'exponential smoothing', it almost certainly descends from this memo.",
    related: ["exponential-smoothing", "forecast-lab", "kalman-filter"],
  });
  L({
    date: "1960-04", title: "Forecasting sales by exponentially weighted moving averages",
    authors: "Winters", source: "Management Science 6(3)", url: "https://doi.org/10.1287/mnsc.6.3.324",
    score: [5, 3, 5], cites: 2908, topics: ["Forecasting"],
    summary: "Added a seasonal index to Holt's trend method and tested it on real sales data. The result is the Holt-Winters method: level, trend and seasonal factors, each smoothed with its own weight.",
    why: "Holt-Winters is the method most planners meet first for seasonal products. Knowing it was designed for sales data in 1960 explains both its strengths (cheap, robust) and its limits (one seasonal pattern, no drivers).",
    related: ["exponential-smoothing", "seasonal-decomposition", "forecast-lab"],
  });
  L({
    date: "1970", title: "Time Series Analysis: Forecasting and Control",
    authors: "Box, Jenkins (later editions with Reinsel, Ljung)", source: "Book, Holden-Day 1970; 4th edition Wiley 2008", url: "https://doi.org/10.1002/9781118619193",
    score: [4, 4, 4], cites: 1649, topics: ["Forecasting", "Statistics"],
    summary: "Turned ARIMA models into a step-by-step recipe: make the series stationary by differencing, identify a model from the autocorrelation charts, fit it, check the leftover errors look like noise, and repeat.",
    why: "Every ARIMA tool, including auto.arima, follows this loop. The ACF/PACF charts on this site are the 'identify' step.",
    legacy: "Made statistical forecasting a discipline with a method, not a craft. The citation count shown is for the 2008 edition only; all editions together are cited far more.",
    related: ["arima", "sarima", "acf-pacf"],
  });
  L({
    date: "1969-12", title: "The combination of forecasts",
    authors: "Bates, Granger", source: "Operational Research Quarterly 20(4)", url: "https://doi.org/10.1057/jors.1969.103",
    score: [5, 3, 5], cites: 4160, topics: ["Forecasting"],
    summary: "Showed that a weighted average of two different forecasts, with weights based on how wrong each has been recently, is usually more accurate than either forecast alone. The worked example used airline passenger numbers.",
    why: "The founding paper for forecast combination. Averaging a statistical forecast with another method is one of the cheapest accuracy gains available, and this is where the idea comes from.",
    related: ["ensemble-forecasts", "forecast-lab"],
  });
  L({
    date: "1989", title: "Combining forecasts: A review and annotated bibliography",
    authors: "Clemen", source: "International Journal of Forecasting 5(4)", url: "https://doi.org/10.1016/0169-2070(89)90012-5",
    score: [5, 4, 5], cites: 2714, topics: ["Forecasting"],
    summary: "Reviewed more than 200 studies of combining forecasts. The overall finding: combining almost always helps, and a simple equal-weight average is very hard to beat with clever weighting schemes.",
    why: "This is the evidence behind 'just average them'. When someone proposes an elaborate weighting of forecasts, the simple average is the benchmark to beat.",
    related: ["ensemble-forecasts", "forecast-lab"],
  });
  L({
    date: "1985-10", title: "Forecasting trends in time series (damped trend)",
    authors: "Gardner, McKenzie", source: "Management Science 31(10)", url: "https://doi.org/10.1287/mnsc.31.10.1237",
    score: [5, 4, 5], cites: 543, topics: ["Forecasting"],
    summary: "Added a damping factor to Holt's trend so the forecast trend flattens out over the horizon instead of running on in a straight line forever. On competition data it was more accurate than both the plain trend and no-trend methods.",
    why: "Straight-line trends over-forecast growth and under-forecast decline at long horizons. Damped trend is the safer default for most product lines and is a standard benchmark in forecasting competitions.",
    related: ["exponential-smoothing", "forecast-lab", "theta"],
  });
  L({
    date: "2011-09", title: "Optimal combination forecasts for hierarchical time series",
    authors: "Hyndman, Ahmed, Athanasopoulos, Shang", source: "Computational Statistics & Data Analysis 55(9)", url: "https://doi.org/10.1016/j.csda.2011.03.006",
    score: [5, 4, 4], cites: 700, topics: ["Forecasting"],
    summary: "Instead of forecasting only the top (top-down) or only the bottom (bottom-up) of a product or location hierarchy, forecast every level and then adjust all of them together with a regression so they add up. This used information from every level and was usually more accurate than either top-down or bottom-up.",
    why: "Planning hierarchies (SKU, family, brand, total) must add up. This paper started the modern 'reconciliation' approach that tools like MinT build on.",
    related: ["reconciliation", "rollup"],
  });
  L({
    date: "2019", title: "Optimal forecast reconciliation for hierarchical and grouped time series through trace minimization (MinT)",
    authors: "Wickramasuriya, Athanasopoulos, Hyndman", source: "Journal of the American Statistical Association 114(526)", url: "https://doi.org/10.1080/01621459.2018.1448825",
    score: [5, 4, 4], cites: 504, topics: ["Forecasting"],
    summary: "Improved reconciliation by weighting each level's forecast by how reliable it has been, using the pattern of forecast errors across the hierarchy. The reconciled forecasts are as accurate as possible among methods of this kind.",
    why: "MinT is the reconciliation method most libraries now default to. If you reconcile a demand hierarchy today, this is probably what runs underneath.",
    related: ["reconciliation"],
  });
  L({
    date: "2017-08", title: "Forecasting with temporal hierarchies",
    authors: "Athanasopoulos, Hyndman, Kourentzes, Petropoulos", source: "European Journal of Operational Research 262(1)", url: "https://doi.org/10.1016/j.ejor.2017.02.046",
    score: [5, 4, 4], cites: 351, topics: ["Forecasting"],
    summary: "Forecast the same series at several time buckets (for example monthly, quarterly and yearly) and reconcile them so they agree. Yearly forecasts are good at trend, monthly ones at seasonality, and combining them gave more accurate forecasts than any single level.",
    why: "Directly relevant to splitting monthly plans into weeks or rolling them into quarters: the different buckets can help each other rather than just being summed.",
    related: ["reconciliation", "monthly-to-weekly"],
  });
  L({
    date: "2014-04", title: "Improving forecasting by estimating time series structural components across multiple frequencies (MAPA)",
    authors: "Kourentzes, Petropoulos, Trapero", source: "International Journal of Forecasting 30(2)", url: "https://doi.org/10.1016/j.ijforecast.2013.09.006",
    score: [4, 4, 4], cites: 241, topics: ["Forecasting"],
    summary: "Aggregate a series into longer buckets (2, 3, 4 ... periods), fit exponential smoothing at each, and combine the level, trend and seasonal parts. Looking at the data at several resolutions made the forecasts more robust than fitting at one resolution.",
    why: "A practical, cheap way to reduce the risk of picking the wrong model for a noisy series.",
    related: ["exponential-smoothing", "ensemble-forecasts"],
  });
  L({
    date: "2017-09", title: "Forecasting at scale (Prophet)",
    authors: "Taylor, Letham", source: "The American Statistician 72(1), 2018; preprint 2017", url: "https://doi.org/10.1080/00031305.2017.1380080",
    score: [4, 3, 4], cites: 4339, topics: ["Forecasting", "Bayesian"],
    summary: "Facebook's Prophet treats a series as a trend plus yearly and weekly seasonality plus holiday effects, fitted like a regression, with settings an analyst can understand and adjust.",
    why: "Very widely used because it is easy. Later independent comparisons have often found it no more accurate than simple exponential smoothing, so back-test it rather than trust it by default.",
    related: ["seasonal-decomposition", "dummies-interactions", "backtesting"],
  });
  L({
    date: "2002-01", title: "Forecasting for inventory control with exponential smoothing",
    authors: "Snyder, Koehler, Ord", source: "International Journal of Forecasting 18(1)", url: "https://doi.org/10.1016/S0169-2070(01)00109-1",
    score: [5, 4, 4], cites: 107, topics: ["Forecasting", "Inventory & supply chain", "Uncertainty"],
    summary: "Used the statistical model behind exponential smoothing to work out the whole distribution of demand over the lead time, rather than just its average, and set reorder levels from it.",
    why: "Safety stock depends on the spread of lead-time demand, not one-week error. This links the forecasting model directly to the stock decision.",
    related: ["lead-time-error", "reorder-point", "prediction-intervals"],
  });

  // ---------------------------------------------------------------- Forecasting: intermittent demand
  L({
    date: "1972-09", title: "Forecasting and stock control for intermittent demands",
    authors: "Croston", source: "Operational Research Quarterly 23(3)", url: "https://doi.org/10.1057/jors.1972.50",
    score: [5, 3, 5], cites: 1179, topics: ["Forecasting", "Inventory & supply chain"],
    summary: "Showed that ordinary exponential smoothing is biased just after a demand for items that sell only now and then. The fix: smooth the size of demands and the gap between them separately, and divide one by the other.",
    why: "Croston's method (and its corrected versions SBA and TSB) is still the standard for spare parts and slow movers in planning software.",
    related: ["intermittent-demand", "abc-xyz"],
  });
  L({
    date: "2004-07", title: "A new approach to forecasting intermittent demand for service parts inventories",
    authors: "Willemain, Smart, Schwarz", source: "International Journal of Forecasting 20(3)", url: "https://doi.org/10.1016/S0169-2070(03)00013-X",
    score: [5, 4, 4], cites: 529, topics: ["Forecasting", "Inventory & supply chain", "Uncertainty"],
    summary: "Instead of a single average, simulate many possible lead-time demand totals by resampling the item's own history, keeping the pattern of zeros and non-zeros and adding a little random variation. On service-parts data from several companies, the authors report more accurate lead-time demand distributions than exponential smoothing or Croston.",
    why: "For spare parts the stock decision needs the chance of 0, 1, 2 ... units over the lead time. Bootstrapping gives that directly; this paper made it practical (and it was later commercialised).",
    related: ["intermittent-demand", "inventory-simulation", "confidence-intervals"],
  });

  // ---------------------------------------------------------------- Forecasting: competitions and evidence
  L({
    date: "1982-04", title: "The accuracy of extrapolation (time series) methods: Results of a forecasting competition (M1)",
    authors: "Makridakis, Andersen, Carbone et al.", source: "Journal of Forecasting 1(2)", url: "https://doi.org/10.1002/for.3980010202",
    score: [5, 4, 4], cites: 1777, topics: ["Forecasting"],
    summary: "The first M competition: 1,001 real series forecast by a wide range of methods, all judged on data the forecasters had not seen. More complex or statistically sophisticated methods were not more accurate than simple ones, and averaging methods did well.",
    why: "Started the habit of testing forecasting methods on fresh data, which is the idea behind backtesting and Forecast Value Added.",
    related: ["backtesting", "forecast-accuracy", "forecast-value-added"],
  });
  L({
    date: "2000-10", title: "The M3-Competition: results, conclusions and implications",
    authors: "Makridakis, Hibon", source: "International Journal of Forecasting 16(4)", url: "https://doi.org/10.1016/S0169-2070(00)00057-1",
    score: [5, 4, 4], cites: 2196, topics: ["Forecasting"],
    summary: "3,003 series, 24 methods. Simple methods again held their own; the Theta method, a surprisingly simple approach, came out top overall, and combinations beat their parts.",
    why: "The M3 data became the standard test set for new forecasting methods for two decades, and it put Theta on this site's map.",
    related: ["theta", "forecast-lab", "backtesting"],
  });
  L({
    date: "2020-01", title: "The M4 Competition: 100,000 time series and 61 forecasting methods",
    authors: "Makridakis, Spiliotis, Assimakopoulos", source: "International Journal of Forecasting 36(1)", url: "https://doi.org/10.1016/j.ijforecast.2019.04.014",
    score: [5, 5, 4], cites: 1672, topics: ["Forecasting", "Uncertainty"],
    summary: "The largest open forecasting test at the time. Combinations and hybrids of statistical and machine learning methods won; most pure machine learning entries did worse than simple statistical benchmarks.",
    why: "A large-scale reality check against hype: the winning ideas (combining, hybrids, learning across many series) are the ones that later worked in practice.",
    related: ["ensemble-forecasts", "global-forecasting", "forecast-lab"],
  });
  L({
    date: "2022-10", title: "M5 accuracy competition: Results, findings, and conclusions",
    authors: "Makridakis, Spiliotis, Assimakopoulos", source: "International Journal of Forecasting 38(4)", url: "https://doi.org/10.1016/j.ijforecast.2021.11.013",
    score: [5, 5, 5], cites: 1141, topics: ["Forecasting", "Tabular ML", "Gradient boosting"],
    summary: "42,840 daily Walmart product-store series with prices, promotions and calendar events. This time machine learning won clearly: most top teams used gradient-boosted trees (LightGBM) trained across many series at once, with engineered features.",
    why: "The most relevant competition for retail and CPG demand planning. It is the evidence that 'one global model with good features' beats one model per SKU when you have drivers and many related series.",
    related: ["global-forecasting", "gradient-boosting", "feature-engineering", "promo-regression"],
  });
  L({
    date: "2019-07", title: "A brief history of forecasting competitions",
    authors: "Hyndman", source: "International Journal of Forecasting 36(1), 2020", url: "https://doi.org/10.1016/j.ijforecast.2019.03.015",
    score: [4, 3, 3], cites: 174, topics: ["Forecasting"],
    summary: "A short tour of the M competitions and others (tourism, energy, Kaggle), what each taught, and what makes a competition useful: real data, fair benchmarks and published code.",
    why: "A quick way to understand why forecasters trust competition results more than single-paper claims.",
    related: ["backtesting", "forecast-accuracy"],
  });
  L({
    date: "2019-03", title: "A hybrid method of exponential smoothing and recurrent neural networks for time series forecasting (ES-RNN)",
    authors: "Smyl", source: "International Journal of Forecasting 36(1), 2020", url: "https://doi.org/10.1016/j.ijforecast.2019.03.017",
    score: [4, 4, 2], cites: 1049, topics: ["Forecasting"],
    summary: "The M4 winner. Exponential smoothing handles each series' level and seasonality, and one neural network shared across all series learns the remaining patterns.",
    why: "Showed that the best results came from combining a classic method with machine learning, not replacing it.",
    related: ["exponential-smoothing", "rnn-lstm", "global-forecasting"],
  });
  L({
    date: "2019-03", title: "FFORMA: Feature-based forecast model averaging",
    authors: "Montero-Manso, Athanasopoulos, Hyndman, Talagala", source: "International Journal of Forecasting 36(1), 2020", url: "https://doi.org/10.1016/j.ijforecast.2019.02.011",
    score: [4, 4, 3], cites: 444, topics: ["Forecasting", "Tabular ML"],
    summary: "Second in M4. Describe each series with features (trend strength, seasonality, noise and so on), then train a gradient-boosted model to decide how much weight each of nine standard methods should get for a series like that.",
    why: "A practical idea for large portfolios: let the data's characteristics choose the method mix, instead of one method for everything.",
    related: ["ensemble-forecasts", "gradient-boosting", "abc-xyz"],
  });
  L({
    date: "2022-07", title: "Forecasting: theory and practice",
    authors: "Petropoulos, Apiletti, Assimakopoulos et al. (about 80 authors)", source: "International Journal of Forecasting 38(3)", url: "https://doi.org/10.1016/j.ijforecast.2021.11.001",
    score: [5, 4, 4], cites: 1507, topics: ["Forecasting", "Inventory & supply chain", "Uncertainty"],
    summary: "An encyclopedia of forecasting written by about 80 specialists: short, referenced sections on methods (from smoothing to deep learning), evaluation, judgment, and applications including supply chain, retail, energy and economics.",
    why: "The best single place to look up any forecasting topic on this site and follow the references deeper. A free preprint is on arXiv (2012.03854).",
    related: ["forecast-lab", "forecast-accuracy", "forecast-value-added"],
  });
  L({
    date: "2018-07", title: "Considerations of a retail forecasting practitioner",
    authors: "Seaman", source: "International Journal of Forecasting 34(4)", url: "https://doi.org/10.1016/j.ijforecast.2018.03.001",
    score: [5, 2, 4], cites: 80, topics: ["Forecasting", "Inventory & supply chain"],
    summary: "A short paper from a large retailer's forecasting team on what matters at scale: millions of item-store series, promotions and holidays, intermittent demand, and choosing error measures that match the business decision.",
    why: "Written from the planner's side of the table. Low on numbers but a good checklist of real-world issues the competitions leave out.",
    related: ["global-forecasting", "promo-regression", "forecast-accuracy"],
  });

  // ---------------------------------------------------------------- Forecasting: deep learning (older than 12 months)
  L({
    date: "2017-04", title: "DeepAR: Probabilistic forecasting with autoregressive recurrent networks",
    authors: "Salinas, Flunkert, Gasthaus, Januschowski", source: "International Journal of Forecasting 36(3), 2020; arXiv 2017", url: "https://doi.org/10.1016/j.ijforecast.2019.07.001",
    score: [5, 4, 3], cites: 4096, topics: ["Forecasting", "Uncertainty"],
    summary: "Amazon's approach: one recurrent neural network trained on thousands of related products, which outputs a full probability distribution for each future period rather than one number. The authors report about 15% better accuracy than the previous methods on their datasets.",
    why: "The first widely used 'global' deep learning forecaster with ranges built in, and the ancestor of today's pre-trained forecasting models.",
    related: ["global-forecasting", "rnn-lstm", "prediction-intervals"],
  });
  L({
    date: "2019-05", title: "N-BEATS: Neural basis expansion analysis for interpretable time series forecasting",
    authors: "Oreshkin, Carpov, Chapados, Bengio", source: "ICLR 2020; arXiv 1905.10437", url: "https://arxiv.org/abs/1905.10437",
    score: [3, 4, 2], cites: 2436, topics: ["Forecasting"],
    summary: "A pure deep learning forecaster made of stacked fully connected blocks, one version of which splits its output into trend and seasonality. The authors report it beat the M4 winner on the M3, M4 and tourism datasets.",
    why: "The first deep model to beat strong statistical methods on the standard competition data without any hand-made statistical parts.",
    related: ["neural-net", "seasonal-decomposition"],
  });
  L({
    date: "2019-12", title: "Temporal Fusion Transformers for interpretable multi-horizon time series forecasting",
    authors: "Lim, Arik, Loeff, Pfister", source: "International Journal of Forecasting 37(4), 2021; arXiv 1912.09363", url: "https://doi.org/10.1016/j.ijforecast.2021.03.012",
    score: [4, 4, 3], cites: 5314, topics: ["Forecasting", "Explainability"],
    summary: "A transformer-based forecaster from Google designed for business data: it takes fixed facts about an item, past values, and inputs known in advance (prices, promotions, holidays), and gives quantile forecasts for several weeks ahead. It also reports which inputs it relied on.",
    why: "One of the most-used deep learning forecasters for demand with drivers, and an example of attention used to show which inputs mattered.",
    related: ["transformer", "attention", "dynamic-regression", "pinball-crps"],
  });
  L({
    date: "2022-05", title: "Are transformers effective for time series forecasting?",
    authors: "Zeng, Chen, Zhang, Xu", source: "AAAI 2023; arXiv 2205.13504", url: "https://arxiv.org/abs/2205.13504",
    score: [4, 4, 4], cites: 6289, topics: ["Forecasting", "Foundation models"],
    summary: "A one-layer linear model (called DLinear) beat a series of complex transformer forecasters on the standard long-horizon benchmarks. The authors argue attention throws away the order of time points, which matters most in forecasting.",
    why: "An important reality check: always include a simple baseline. Much of the later work on time-series transformers was a response to this paper.",
    related: ["transformer", "least-squares", "backtesting"],
  });
  L({
    date: "2022-11", title: "A time series is worth 64 words: Long-term forecasting with transformers (PatchTST)",
    authors: "Nie, Nguyen, Sinthong, Kalagnanam", source: "ICLR 2023; arXiv 2211.14730", url: "https://arxiv.org/abs/2211.14730",
    score: [3, 4, 2], cites: 6853, topics: ["Forecasting", "Foundation models"],
    summary: "Answered the previous paper: cut each series into short patches (like words) and model each series on its own. With that change, a transformer beat the linear baselines again.",
    why: "Patching became the standard design in today's pre-trained forecasting models, several of which appear in the recent Research list.",
    related: ["transformer", "attention", "cnn"],
  });
  L({
    date: "2021-05", title: "Monash Time Series Forecasting Archive",
    authors: "Godahewa, Bergmeir, Webb, Hyndman, Montero-Manso", source: "NeurIPS Datasets and Benchmarks 2021; arXiv 2105.06643", url: "https://arxiv.org/abs/2105.06643",
    score: [3, 4, 4], cites: 497, topics: ["Forecasting", "Data quality"],
    summary: "A free collection of public forecasting datasets (sales, tourism, energy, traffic and more) in one format, with results for standard methods on each.",
    why: "A ready-made test bench. If you want to see how a method behaves on data like yours before trying it at work, start here.",
    related: ["backtesting", "forecast-lab"],
  });
  L({
    date: "2024-10", title: "GIFT-Eval: A benchmark for general time series forecasting model evaluation",
    authors: "Aksu, Woo, Liu et al.", source: "arXiv 2410.10393", url: "https://arxiv.org/abs/2410.10393",
    score: [3, 3, 3], cites: 340, topics: ["Forecasting", "Foundation models"],
    summary: "A public benchmark of many datasets across domains and frequencies, built to compare pre-trained forecasting models fairly, with a leaderboard that is kept up to date.",
    why: "Several recent items in this list quote their GIFT-Eval rank. This is the paper that explains what that rank does and doesn't measure.",
    related: ["backtesting", "forecast-accuracy", "pinball-crps"],
  });

  // ---------------------------------------------------------------- Forecast accuracy and evaluation
  L({
    date: "2006-10", title: "Another look at measures of forecast accuracy",
    authors: "Hyndman, Koehler", source: "International Journal of Forecasting 22(4)", url: "https://doi.org/10.1016/j.ijforecast.2006.03.001",
    score: [5, 4, 5], cites: 7993, topics: ["Forecasting"],
    summary: "Showed how MAPE, sMAPE and other common measures break down (zeros, small numbers, asymmetry) and proposed MASE: the forecast's error divided by the error of a naive forecast on the history.",
    why: "MASE is now the standard scale-free accuracy measure in research and many tools. It works for intermittent items where MAPE fails.",
    related: ["forecast-accuracy", "intermittent-demand"],
  });
  L({
    date: "1999-12", title: "On the asymmetry of the symmetric MAPE",
    authors: "Goodwin, Lawton", source: "International Journal of Forecasting 15(4)", url: "https://doi.org/10.1016/S0169-2070(99)00007-2",
    score: [4, 4, 4], cites: 426, topics: ["Forecasting"],
    summary: "The 'symmetric' MAPE is not symmetric: for the same size of miss, it penalises under-forecasts and over-forecasts differently, so it quietly rewards one direction of bias.",
    why: "sMAPE is still common in dashboards. This explains why a bias can look like an improvement.",
    related: ["forecast-accuracy"],
  });
  L({
    date: "2013-07", title: "Measuring forecasting accuracy: The case of judgmental adjustments to SKU-level demand forecasts",
    authors: "Davydenko, Fildes", source: "International Journal of Forecasting 29(3)", url: "https://doi.org/10.1016/j.ijforecast.2012.09.002",
    score: [5, 5, 4], cites: 264, topics: ["Forecasting"],
    summary: "Using real company data on planners' adjustments, showed that MAPE and several other popular measures can give the wrong answer about whether adjustments helped. Recommends comparing errors as ratios to a benchmark and averaging them with a geometric mean (AvgRelMAE).",
    why: "If you measure Forecast Value Added, the choice of error measure can flip the verdict. This is the paper to read before choosing one.",
    related: ["forecast-value-added", "forecast-accuracy"],
  });
  L({
    date: "2019-03", title: "Why the 'best' point forecast depends on the error or accuracy measure",
    authors: "Kolassa", source: "International Journal of Forecasting 36(1), 2020", url: "https://doi.org/10.1016/j.ijforecast.2019.02.017",
    score: [5, 4, 5], cites: 130, topics: ["Forecasting", "Uncertainty"],
    summary: "Each error measure rewards a different number: squared error rewards the mean, absolute error the median, MAPE something lower than the median. For an intermittent item, MAE can be minimised by forecasting zero every week.",
    why: "Pick the error measure that matches the decision, or your 'most accurate' forecast will steer stock in the wrong direction.",
    related: ["forecast-accuracy", "intermittent-demand", "pinball-crps"],
  });
  L({
    date: "1995-07", title: "Comparing predictive accuracy",
    authors: "Diebold, Mariano", source: "Journal of Business & Economic Statistics 13(3)", url: "https://doi.org/10.1080/07350015.1995.10524599",
    score: [4, 4, 4], cites: 7755, topics: ["Forecasting", "Statistics"],
    summary: "A simple test of whether one forecast is really more accurate than another or just got lucky on this sample, allowing for the fact that forecast errors are correlated over time.",
    why: "Before switching method because it scored 2% better in a backtest, check the gap is bigger than noise.",
    related: ["backtesting", "hypothesis-test", "forecast-accuracy"],
  });
  L({
    date: "2007-04", title: "Probabilistic forecasts, calibration and sharpness",
    authors: "Gneiting, Balabdaoui, Raftery", source: "Journal of the Royal Statistical Society B 69(2)", url: "https://doi.org/10.1111/j.1467-9868.2007.00587.x",
    score: [4, 4, 4], cites: 2458, topics: ["Uncertainty", "Forecasting"],
    summary: "Set the goal for range forecasts: make them as narrow as possible while staying calibrated (an 80% range should contain the actual about 80% of the time). Introduced practical checks such as PIT histograms.",
    why: "The principle behind judging prediction intervals and quantile forecasts on this site: coverage first, then width.",
    related: ["prediction-intervals", "pinball-crps", "conformal-prediction"],
  });
  L({
    date: "2007-03", title: "Strictly proper scoring rules, prediction, and estimation",
    authors: "Gneiting, Raftery", source: "Journal of the American Statistical Association 102(477)", url: "https://doi.org/10.1198/016214506000001437",
    score: [3, 4, 3], cites: 9189, topics: ["Uncertainty", "Statistics"],
    summary: "The reference on scores that can't be gamed: a forecaster gets the best expected score only by reporting what they truly believe. Covers CRPS, the pinball (quantile) loss and the log score.",
    why: "Explains why pinball loss and CRPS are the right way to compare range forecasts, and why some intuitive scores are not.",
    related: ["pinball-crps", "prediction-intervals"],
  });
  L({
    date: "2022-03", title: "Forecast evaluation for data scientists: common pitfalls and best practices",
    authors: "Hewamalage, Ackermann, Bergmeir", source: "Data Mining and Knowledge Discovery 37, 2023", url: "https://doi.org/10.1007/s10618-022-00894-5",
    score: [5, 4, 5], cites: 575, topics: ["Forecasting", "Data quality"],
    summary: "A practical list of how forecast evaluations go wrong: leaking future information, weak or missing benchmarks, error measures that break on zeros, testing on too few series or one lucky period, and ignoring whether differences are significant.",
    why: "A checklist to run against any vendor claim or internal model comparison.",
    related: ["backtesting", "feature-engineering", "forecast-accuracy"],
  });

  // ---------------------------------------------------------------- Judgment and behaviour
  L({
    date: "1974-09", title: "Judgment under uncertainty: Heuristics and biases",
    authors: "Tversky, Kahneman", source: "Science 185(4157)", url: "https://doi.org/10.1126/science.185.4157.1124",
    score: [4, 4, 3], cites: 41934, topics: ["Judgment & behaviour"],
    summary: "Described three mental shortcuts people use to judge probabilities (representativeness, availability, and anchoring on a starting number) and the predictable errors each causes.",
    why: "Anchoring on last month's number or the statistical forecast is exactly what happens in forecast review meetings. This paper names the biases FVA is designed to catch.",
    related: ["forecast-value-added", "bayesian-updating"],
  });
  L({
    date: "2006-10", title: "Judgmental forecasting: A review of progress over the last 25 years",
    authors: "Lawrence, Goodwin, O'Connor, Önkal", source: "International Journal of Forecasting 22(3)", url: "https://doi.org/10.1016/j.ijforecast.2006.03.007",
    score: [5, 4, 4], cites: 674, topics: ["Forecasting", "Judgment & behaviour"],
    summary: "Reviews what is known about people making or adjusting forecasts: judgment helps when people know something the model doesn't (a promotion, a lost customer), and hurts through optimism, anchoring and seeing patterns in noise.",
    why: "The research background for when to allow manual overrides and how to structure them.",
    related: ["forecast-value-added", "demand-sensing"],
  });
  L({
    date: "2009-01", title: "Effective forecasting and judgmental adjustments: an empirical evaluation and strategies for improvement in supply-chain planning",
    authors: "Fildes, Goodwin, Lawrence, Nikolopoulos", source: "International Journal of Forecasting 25(1)", url: "https://doi.org/10.1016/j.ijforecast.2008.11.010",
    score: [5, 5, 5], cites: 684, topics: ["Forecasting", "Judgment & behaviour", "Inventory & supply chain"],
    summary: "Studied over 60,000 forecasts at four supply chain companies. Large adjustments, especially downward ones, tended to improve accuracy; small adjustments and upward (optimistic) ones often made it worse.",
    why: "The strongest real-company evidence for Forecast Value Added: it tells you which overrides to keep and which to stop.",
    related: ["forecast-value-added", "forecast-accuracy"],
  });
  L({
    date: "2011-11", title: "Demand forecasting behavior: System neglect and change detection",
    authors: "Kremer, Moritz, Siemsen", source: "Management Science 57(10)", url: "https://doi.org/10.1287/mnsc.1110.1382",
    score: [4, 3, 3], cites: 174, topics: ["Judgment & behaviour", "Forecasting"],
    summary: "In lab experiments, people forecasting a series overreacted to random noise in stable series and underreacted to real changes in unstable ones. They behaved like exponential smoothing with the wrong smoothing weight.",
    why: "Explains why human-adjusted forecasts chase last week's blip, and why a model with a tuned smoothing weight often wins.",
    related: ["exponential-smoothing", "change-points", "forecast-value-added"],
  });
  L({
    date: "2014-11", title: "Algorithm aversion: People erroneously avoid algorithms after seeing them err",
    authors: "Dietvorst, Simmons, Massey", source: "Journal of Experimental Psychology: General 144(1), 2015", url: "https://doi.org/10.1037/xge0000033",
    score: [4, 3, 3], cites: 4890, topics: ["Judgment & behaviour", "AI agents & LLMs"],
    summary: "In experiments, people who saw a forecasting algorithm make mistakes stopped trusting it and chose a human forecaster instead, even when the algorithm was clearly more accurate overall.",
    why: "Useful when rolling out a statistical or ML forecast: one visible miss can undo adoption. Follow-up work found letting people adjust the output a little restores trust.",
    related: ["forecast-value-added", "case-ml-project"],
  });
  L({
    date: "2015-08", title: "Golden rule of forecasting: Be conservative",
    authors: "Armstrong, Green, Graefe", source: "Journal of Business Research 68(8)", url: "https://doi.org/10.1016/j.jbusres.2015.03.031",
    score: [4, 3, 5], cites: 207, topics: ["Forecasting", "Judgment & behaviour"],
    summary: "Turns decades of evidence into a checklist: use all knowledge about the situation, damp trends, be cautious when uncertain, combine forecasts and methods, and avoid complex models unless they have proved themselves.",
    why: "A practical review checklist for any forecast before it goes into the plan.",
    related: ["exponential-smoothing", "ensemble-forecasts", "forecast-value-added"],
  });

  // ---------------------------------------------------------------- Inventory and supply chain
  L({
    date: "1913", title: "How many parts to make at once (the EOQ)",
    authors: "Harris", source: "Factory, The Magazine of Management, 1913; reprinted in Operations Research 38(6), 1990", url: "https://doi.org/10.1287/opre.38.6.947",
    score: [5, 2, 5], cites: 633, topics: ["Inventory & supply chain"],
    summary: "The original economic order quantity: balance the setup cost of each batch against the cost of holding stock, and the best batch size grows with the square root of demand.",
    why: "EOQ and its square-root logic sit inside every lot-sizing and reorder calculation on this site, more than a century later.",
    related: ["reorder-point", "lot-sizing", "carrying-cost"],
  });
  L({
    date: "1960-07", title: "Optimal policies for a multi-echelon inventory problem",
    authors: "Clark, Scarf", source: "Management Science 6(4)", url: "https://doi.org/10.1287/mnsc.6.4.475",
    score: [5, 4, 3], cites: 1622, topics: ["Inventory & supply chain"],
    summary: "For a chain of stocking points in series (plant, DC, store), showed the best policy is a simple base-stock rule at each stage, as long as each stage counts all stock downstream of it ('echelon stock').",
    why: "The foundation of multi-echelon inventory optimisation: where to hold safety stock in a network is a solvable problem, not guesswork.",
    related: ["supply-network", "risk-pooling", "inventory-policies"],
  });
  L({
    date: "1979-05", title: "Effects of centralization on expected costs in a multi-location newsboy problem",
    authors: "Eppen", source: "Management Science 25(5)", url: "https://doi.org/10.1287/mnsc.25.5.498",
    score: [5, 4, 4], cites: 763, topics: ["Inventory & supply chain"],
    summary: "Holding stock centrally instead of at many separate locations cuts safety stock because highs and lows cancel. For independent, equal locations the saving grows with the square root of the number of locations, and it shrinks as demand at the locations becomes more correlated.",
    why: "The maths behind risk pooling and the square-root law, used in every 'how many DCs?' and 'where to hold stock?' decision.",
    related: ["risk-pooling", "network-design", "newsvendor"],
  });
  L({
    date: "1989-03", title: "Modeling managerial behavior: Misperceptions of feedback in a dynamic decision making experiment (the Beer Game)",
    authors: "Sterman", source: "Management Science 35(3)", url: "https://doi.org/10.1287/mnsc.35.3.321",
    score: [5, 4, 3], cites: 2939, topics: ["Inventory & supply chain", "Judgment & behaviour"],
    summary: "Ran the Beer Distribution Game with managers and students. Orders swung wildly up the chain even though customer demand changed only once. The main cause: players ignored stock already ordered but not yet received.",
    why: "Shows the bullwhip effect is partly behavioural. 'Count your pipeline' is a rule every planner can apply.",
    related: ["bullwhip-effect", "inventory-policies"],
  });
  L({
    date: "1997-04", title: "Information distortion in a supply chain: The bullwhip effect",
    authors: "Lee, Padmanabhan, Whang", source: "Management Science 43(4)", url: "https://doi.org/10.1287/mnsc.43.4.546",
    score: [5, 4, 4], cites: 5532, topics: ["Inventory & supply chain"],
    summary: "Named the bullwhip effect and showed that even perfectly rational players amplify demand swings, for four reasons: updating forecasts from orders, ordering in batches, price promotions, and rationing games when supply is short.",
    why: "Each of the four causes has a practical fix (share sell-through data, smaller batches, everyday low prices, allocation by past sales), which is why this is required reading in supply chain.",
    related: ["bullwhip-effect", "shortage-allocation", "demand-sensing"],
  });
  L({
    date: "2000-03", title: "Quantifying the bullwhip effect in a simple supply chain: The impact of forecasting, lead times, and information",
    authors: "Chen, Drezner, Ryan, Simchi-Levi", source: "Management Science 46(3)", url: "https://doi.org/10.1287/mnsc.46.3.436.12069",
    score: [5, 4, 4], cites: 2157, topics: ["Inventory & supply chain", "Forecasting"],
    summary: "Gave a formula for how much order variability grows when a retailer forecasts with a moving average: it gets worse with longer lead times and with fewer weeks in the average. Sharing customer demand with upstream stages reduces the effect but does not remove it.",
    why: "Links forecasting settings directly to upstream volatility: a very reactive forecast with a long lead time is a bullwhip generator.",
    related: ["bullwhip-effect", "exponential-smoothing", "lead-time-error"],
  });
  L({
    date: "2000-08", title: "Supply chain inventory management and the value of shared information",
    authors: "Cachon, Fisher", source: "Management Science 46(8)", url: "https://doi.org/10.1287/mnsc.46.8.1032.12029",
    score: [5, 4, 4], cites: 2158, topics: ["Inventory & supply chain"],
    summary: "Measured, in simulations of a supplier serving several retailers, how much sharing retailers' inventory data saves. The authors found an average saving of about 2%, while cutting lead times or batch sizes saved far more (around 20%).",
    why: "A useful counterweight to 'more data' projects: fixing physical flow (lead time, batch size) can be worth much more than sharing information.",
    related: ["bullwhip-effect", "demand-sensing", "value-of-information"],
  });
  L({
    date: "2000-03", title: "Decision bias in the newsvendor problem with a known demand distribution: Experimental evidence",
    authors: "Schweitzer, Cachon", source: "Management Science 46(3)", url: "https://doi.org/10.1287/mnsc.46.3.404.12070",
    score: [5, 4, 3], cites: 1209, topics: ["Inventory & supply chain", "Judgment & behaviour"],
    summary: "Even when told the demand distribution, people ordered too little of high-margin products and too much of low-margin ones: they were pulled towards average demand instead of the profit-maximising quantity.",
    why: "The 'pull-to-centre' bias shows up in real buying decisions. Computing the critical ratio explicitly is the antidote.",
    related: ["newsvendor", "service-level-cost"],
  });
  L({
    date: "1997-03", type: "post", title: "What is the right supply chain for your product?",
    authors: "Fisher", source: "Harvard Business Review, March-April 1997", url: "https://hbr.org/1997/03/what-is-the-right-supply-chain-for-your-product",
    score: [5, 2, 5], topics: ["Inventory & supply chain"],
    summary: "Split products into functional (steady demand, long life, low margin) and innovative (unpredictable, short life, high margin). Functional products need an efficient, low-cost chain; innovative ones need a responsive chain with buffers and speed. Mismatches cause most of the problems.",
    why: "A simple lens for segmenting supply strategy, often combined with ABC/XYZ in planning.",
    related: ["abc-xyz", "level-vs-chase", "service-level-cost"],
  });
  L({
    date: "2009-08", title: "Forecasting for inventory planning: a 50-year review",
    authors: "Syntetos, Boylan, Disney", source: "Journal of the Operational Research Society 60(sup1)", url: "https://doi.org/10.1057/jors.2008.173",
    score: [5, 4, 3], cites: 209, topics: ["Forecasting", "Inventory & supply chain"],
    summary: "Reviews half a century of work linking forecasts to stock decisions: intermittent demand, how forecasting choices drive bullwhip, and judging forecasts by their stock and service results rather than by error alone.",
    why: "A guided tour of the research connecting this site's forecasting and inventory sections.",
    related: ["intermittent-demand", "bullwhip-effect", "forecast-value"],
  });
  L({
    date: "2016-06", title: "Supply chain forecasting: Theory, practice, their gap and the future",
    authors: "Syntetos, Babai, Boylan, Kolassa, Nikolopoulos", source: "European Journal of Operational Research 252(1)", url: "https://doi.org/10.1016/j.ejor.2015.11.010",
    score: [5, 4, 3], cites: 482, topics: ["Forecasting", "Inventory & supply chain"],
    summary: "Compares what research recommends with what companies do: hierarchies, promotions, intermittent items, judgment and information sharing. Finds a sizeable gap, with companies often using simpler or older methods than the evidence supports.",
    why: "Good for deciding where your own process could catch up with the evidence first.",
    related: ["forecast-value-added", "reconciliation", "promo-regression"],
  });
  L({
    date: "2017-01", title: "On the calculation of safety stocks when demand is forecasted",
    authors: "Prak, Teunter, Syntetos", source: "European Journal of Operational Research 256(2)", url: "https://doi.org/10.1016/j.ejor.2016.06.035",
    score: [5, 4, 5], cites: 136, topics: ["Inventory & supply chain", "Uncertainty"],
    summary: "The textbook safety stock formula assumes you know average demand. When the average is itself a forecast, the formula underestimates lead-time uncertainty, and the achieved service level falls short of the target. The paper gives corrected formulas.",
    why: "If your actual fill rate keeps landing below target, this is one likely reason, and the fix is a formula change, not more stock across the board.",
    related: ["reorder-point", "lead-time-error", "inventory-simulation"],
  });
  L({
    date: "2021-07", title: "Inventory-forecasting: Mind the gap",
    authors: "Goltsos, Syntetos, Glock, Ioannou", source: "European Journal of Operational Research 299(2), 2022", url: "https://doi.org/10.1016/j.ejor.2021.07.040",
    score: [5, 4, 3], cites: 189, topics: ["Forecasting", "Inventory & supply chain"],
    summary: "Proposes four levels of joining forecasting and inventory control, from fully separate to fully integrated, and sorts the research by level. Higher integration is more realistic but harder to implement.",
    why: "A map for asking 'how joined-up are our forecast and stock settings?', and what the next step up would take.",
    related: ["lead-time-error", "forecast-value", "reorder-point"],
  });
  L({
    date: "2014-02", title: "From predictive to prescriptive analytics",
    authors: "Bertsimas, Kallus", source: "Management Science 66(3), 2020; arXiv 2014", url: "https://doi.org/10.1287/mnsc.2018.3253",
    score: [4, 4, 3], cites: 1339, topics: ["Inventory & supply chain", "Tabular ML"],
    summary: "Instead of forecasting demand and then optimising, use a machine learning model (nearest neighbours, trees, forests) to find past situations similar to today and choose the decision that would have worked best across them. Demonstrated on a media distributor's inventory data.",
    why: "A bridge between ML forecasting and stock decisions: the model's similar-past-cases become the demand scenarios.",
    related: ["random-forest", "knn", "newsvendor"],
  });
  L({
    date: "2019-01", title: "The big data newsvendor: Practical insights from machine learning",
    authors: "Ban, Rudin", source: "Operations Research 67(1)", url: "https://doi.org/10.1287/opre.2018.1757",
    score: [4, 4, 3], cites: 734, topics: ["Inventory & supply chain", "Tabular ML"],
    summary: "Learn the order quantity directly from features (day of week, weather, events) with the newsvendor cost as the training loss, instead of forecasting first. On a hospital staffing case the authors report lower costs than the forecast-then-optimise approach.",
    why: "Shows how to train a model on the business cost of being over or under, not on forecast error.",
    related: ["newsvendor", "pinball-crps", "feature-engineering"],
  });

  // ---------------------------------------------------------------- Optimization and network design
  L({
    date: "1964-08", title: "Scheduling of vehicles from a central depot to a number of delivery points (savings algorithm)",
    authors: "Clarke, Wright", source: "Operations Research 12(4)", url: "https://doi.org/10.1287/opre.12.4.568",
    score: [4, 3, 5], cites: 5173, topics: ["Optimization", "Inventory & supply chain"],
    summary: "Start with one truck per customer, then repeatedly merge the two routes that save the most distance, as long as the truck still fits. Simple, fast and close to optimal on many problems.",
    why: "The Clarke-Wright savings heuristic is still built into routing software and is a good mental model for how route planners work.",
    related: ["tsp", "freight"],
  });
  L({
    date: "1974-01", title: "Multicommodity distribution system design by Benders decomposition",
    authors: "Geoffrion, Graves", source: "Management Science 20(5)", url: "https://doi.org/10.1287/mnsc.20.5.822",
    score: [4, 4, 3], cites: 1255, topics: ["Optimization", "Inventory & supply chain"],
    summary: "Formulated 'which DCs to open and which customers each serves' as a mixed-integer program and solved it for a large food company by splitting it into a location problem and a transport problem.",
    why: "The template behind commercial network design tools.",
    related: ["network-design", "integer-programming", "linear-programming"],
  });

  // ---------------------------------------------------------------- Statistics and inference
  L({
    date: "1908-03", title: "The probable error of a mean (Student's t)",
    authors: "'Student' (Gosset)", source: "Biometrika 6(1)", url: "https://doi.org/10.1093/biomet/6.1.1",
    score: [3, 3, 4], cites: 6115, topics: ["Statistics"],
    summary: "Written by a Guinness brewery chemist, under a pen name, for small-sample experiments. Worked out the t-distribution, which says how far a mean from a few observations can wander from the truth.",
    why: "Every t-test and most confidence intervals on this site use it. A reminder that the method was born in industry, on small samples.",
    related: ["hypothesis-test", "confidence-intervals"],
  });
  L({
    date: "1933", title: "On the problem of the most efficient tests of statistical hypotheses",
    authors: "Neyman, Pearson", source: "Philosophical Transactions of the Royal Society A 231", url: "https://doi.org/10.1098/rsta.1933.0009",
    score: [3, 4, 3], cites: 4198, topics: ["Statistics", "Experiments"],
    summary: "Framed testing as a choice between two hypotheses with two kinds of mistake: a false alarm (Type I) and a missed effect (Type II). Showed how to get the most power for a given false-alarm rate.",
    why: "The origin of significance levels and statistical power, which decide how big an A/B test or trial must be.",
    related: ["hypothesis-test", "ab-power", "multiple-testing"],
  });
  L({
    date: "1974-12", title: "A new look at the statistical model identification (AIC)",
    authors: "Akaike", source: "IEEE Transactions on Automatic Control 19(6)", url: "https://doi.org/10.1109/TAC.1974.1100705",
    score: [4, 4, 4], cites: 61757, topics: ["Statistics", "Forecasting"],
    summary: "Introduced AIC, a score that rewards a model for fitting the data and penalises it for each extra parameter, as an estimate of how well it will predict new data.",
    why: "auto.arima and automatic exponential smoothing pick their model by AIC. It is a quick stand-in for cross-validation.",
    related: ["arima", "cross-validation", "regularisation"],
  });
  L({
    date: "1972", title: "Generalized linear models",
    authors: "Nelder, Wedderburn", source: "Journal of the Royal Statistical Society A 135(3)", url: "https://doi.org/10.2307/2344614",
    score: [4, 4, 4], cites: 10210, topics: ["Statistics"],
    summary: "Unified ordinary regression, logistic regression for yes/no outcomes and Poisson regression for counts into one framework with one fitting algorithm.",
    why: "Demand counts and stockout yes/no outcomes don't fit ordinary regression well. GLMs are the standard next step.",
    related: ["logistic-regression", "promo-regression", "least-squares"],
  });
  L({
    date: "2001-08", title: "Statistical modeling: The two cultures",
    authors: "Breiman", source: "Statistical Science 16(3)", url: "https://doi.org/10.1214/ss/1009213726",
    score: [4, 3, 3], cites: 6237, topics: ["Statistics", "Tabular ML"],
    summary: "Argued that statisticians focused too much on assuming a data-generating model and too little on predictive accuracy, and that algorithmic methods such as random forests should be judged by how well they predict new data.",
    why: "Explains the split between 'explain' (regression with coefficients) and 'predict' (ML) that runs through this site's regression and ML sections.",
    related: ["random-forest", "regression-pitfalls", "cross-validation"],
  });
  L({
    date: "2011-12", title: "mice: Multivariate imputation by chained equations in R",
    authors: "van Buuren, Groothuis-Oudshoorn", source: "Journal of Statistical Software 45(3)", url: "https://doi.org/10.18637/jss.v045.i03",
    score: [3, 4, 5], cites: 18206, topics: ["Data quality", "Statistics"],
    summary: "Describes the mice package: fill each column with gaps using a model of the other columns, cycle round until stable, and repeat several times so the uncertainty about the filled values is carried into the results.",
    why: "The standard tool for filling gaps in tabular data without pretending the filled values are known.",
    related: ["missing-data"],
  });
  L({
    date: "2009-07", title: "Anomaly detection: A survey",
    authors: "Chandola, Banerjee, Kumar", source: "ACM Computing Surveys 41(3)", url: "https://doi.org/10.1145/1541880.1541882",
    score: [3, 3, 3], cites: 16031, topics: ["Data quality"],
    summary: "Sorts anomaly detection methods into families (statistical, distance, density, clustering, classification) and explains which fits which kind of data and kind of anomaly.",
    why: "A map for choosing between z-scores, isolation forest and forecast-band methods for your own data.",
    related: ["outliers", "isolation-forest", "ts-anomalies"],
  });

  // ---------------------------------------------------------------- Experiments and causal inference
  L({
    date: "1974-10", title: "Estimating causal effects of treatments in randomized and nonrandomized studies",
    authors: "Rubin", source: "Journal of Educational Psychology 66(5)", url: "https://doi.org/10.1037/h0037350",
    score: [3, 4, 3], cites: 12489, topics: ["Experiments", "Statistics"],
    summary: "Defined a causal effect as the difference between what happened and what would have happened without the treatment (the 'potential outcomes'), and explained when observational data can estimate it.",
    why: "The thinking behind every 'did the promotion work?' or 'did the new process help?' analysis.",
    related: ["diff-in-diff", "ab-power"],
  });
  L({
    date: "1993-10", title: "Minimum wages and employment: A case study of the fast-food industry in New Jersey and Pennsylvania",
    authors: "Card, Krueger", source: "NBER Working Paper 4509; American Economic Review 1994", url: "https://www.nber.org/papers/w4509",
    score: [3, 5, 4], topics: ["Experiments"],
    summary: "New Jersey raised its minimum wage and neighbouring Pennsylvania did not. Comparing fast-food employment before and after in both states, the authors found no fall in New Jersey jobs relative to Pennsylvania.",
    why: "The best-known difference-in-differences study: the same before/after-with-a-control logic you can use for a store trial or a process change.",
    legacy: "Part of the work for which Card shared the 2021 Nobel prize in economics.",
    related: ["diff-in-diff"],
  });
  L({
    date: "2004-02", title: "How much should we trust differences-in-differences estimates?",
    authors: "Bertrand, Duflo, Mullainathan", source: "Quarterly Journal of Economics 119(1)", url: "https://doi.org/10.1162/003355304772839588",
    score: [4, 4, 4], cites: 13314, topics: ["Experiments", "Statistics"],
    summary: "Tested fake 'laws' assigned at random to US states. Because outcomes are correlated over time, standard diff-in-diff found a 'significant' effect of these fake laws in up to 45% of cases at the 5% level. Fixes include clustering standard errors by group.",
    why: "If you run diff-in-diff on weekly sales, ordinary standard errors will make effects look far more certain than they are.",
    related: ["diff-in-diff", "multiple-testing", "regression-pitfalls"],
  });
  L({
    date: "2008-07", title: "Controlled experiments on the web: survey and practical guide",
    authors: "Kohavi, Longbotham, Sommerfield, Henne", source: "Data Mining and Knowledge Discovery 18(1), 2009", url: "https://doi.org/10.1007/s10618-008-0114-1",
    score: [3, 4, 5], cites: 1051, topics: ["Experiments"],
    summary: "A practical guide from Microsoft's experimentation team: how to size, randomise and analyse A/B tests, and the pitfalls (peeking, too many metrics, mismatched sample sizes) that cause wrong conclusions.",
    why: "The groundwork for the practical A/B testing book already linked on this site.",
    related: ["ab-power", "hypothesis-test", "multiple-testing"],
  });
  L({
    date: "2011-10", title: "False-positive psychology: Undisclosed flexibility in data collection and analysis allows presenting anything as significant",
    authors: "Simmons, Nelson, Simonsohn", source: "Psychological Science 22(11)", url: "https://doi.org/10.1177/0956797611417632",
    score: [3, 4, 4], cites: 7923, topics: ["Statistics", "Experiments"],
    summary: "Showed by simulation that small, common choices (when to stop collecting, which measure to report, whether to drop outliers) combined push the false-positive rate from 5% to about 61%.",
    why: "Applies equally to business analyses: decide the metric and stopping rule before you look.",
    related: ["multiple-testing", "hypothesis-test", "ab-power"],
  });

  // ---------------------------------------------------------------- Machine learning (tabular)
  L({
    date: "1992", title: "Stacked generalization",
    authors: "Wolpert", source: "Neural Networks 5(2)", url: "https://doi.org/10.1016/S0893-6080(05)80023-1",
    score: [3, 3, 3], cites: 10661, topics: ["Tabular ML"],
    summary: "Train several different models, then train one more model to combine their predictions, using predictions made on data each model did not see.",
    why: "Stacking is how many competition-winning ensembles, including forecasting ones, are built.",
    related: ["ensemble-forecasts", "cross-validation"],
  });
  L({
    date: "1997-08", title: "A decision-theoretic generalization of on-line learning and an application to boosting (AdaBoost)",
    authors: "Freund, Schapire", source: "Journal of Computer and System Sciences 55(1)", url: "https://doi.org/10.1006/jcss.1997.1504",
    score: [3, 4, 2], cites: 22016, topics: ["Tabular ML"],
    summary: "AdaBoost: train simple models one after another, each focusing more on the cases the previous ones got wrong, and add them up. Proved this turns weak rules into a strong classifier.",
    why: "The idea that led to gradient boosting and so to XGBoost and LightGBM.",
    related: ["gradient-boosting", "decision-tree"],
  });
  L({
    date: "2001-10", title: "Random forests",
    authors: "Breiman", source: "Machine Learning 45(1)", url: "https://doi.org/10.1023/A:1010933404324",
    score: [4, 4, 5], cites: 171569, topics: ["Tabular ML"],
    summary: "Grow many decision trees, each on a bootstrap sample of the rows and choosing among a random subset of inputs at each split, then average them. Accurate, hard to overfit, and gives variable importance.",
    why: "One of the most-cited papers in all of science, and still a strong first model for tabular data.",
    related: ["random-forest", "decision-tree", "isolation-forest"],
  });
  L({
    date: "2001-10", title: "Greedy function approximation: A gradient boosting machine",
    authors: "Friedman", source: "Annals of Statistics 29(5)", url: "https://doi.org/10.1214/aos/1013203451",
    score: [4, 4, 4], cites: 40283, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Introduced gradient boosting: build a model step by step, each new small tree fitted to the errors of the model so far. Works with any loss, including absolute and quantile loss.",
    why: "The method behind most winning entries on tabular data and in the M5 forecasting competition.",
    related: ["gradient-boosting", "global-forecasting", "gradient-descent"],
  });
  L({
    date: "2016-08", title: "XGBoost: A scalable tree boosting system",
    authors: "Chen, Guestrin", source: "KDD 2016", url: "https://doi.org/10.1145/2939672.2939785",
    score: [4, 4, 5], cites: 77477, topics: ["Tabular ML", "Gradient boosting"],
    summary: "A fast, regularised implementation of gradient boosting that handles missing values and large data, and runs in parallel.",
    why: "Made gradient boosting the everyday default for tabular prediction.",
    related: ["gradient-boosting", "hyperparameter-tuning", "shap"],
  });
  L({
    date: "2017-12", title: "LightGBM: A highly efficient gradient boosting decision tree",
    authors: "Ke, Meng, Finley et al.", source: "NeurIPS 2017", url: "https://papers.nips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html",
    score: [4, 4, 5], topics: ["Tabular ML", "Forecasting", "Gradient boosting"],
    summary: "Speeds up gradient boosting by bucketing values into histograms, sampling the rows with the largest errors, and bundling sparse columns. The authors report training up to about 20 times faster than earlier implementations at similar accuracy.",
    why: "The library most top teams used in the M5 Walmart forecasting competition, and the usual engine for global ML demand forecasts.",
    related: ["gradient-boosting", "global-forecasting"],
  });
  L({
    date: "2002-06", title: "SMOTE: Synthetic minority over-sampling technique",
    authors: "Chawla, Bowyer, Hall, Kegelmeyer", source: "Journal of Artificial Intelligence Research 16", url: "https://doi.org/10.1613/jair.953",
    score: [3, 3, 4], cites: 41664, topics: ["Tabular ML"],
    summary: "When one class is rare (fraud, failures), create extra synthetic examples of it by interpolating between nearby real examples, rather than just copying them.",
    why: "The most common fix for imbalanced data. Note it changes the model's probabilities, which then need recalibrating.",
    related: ["imbalanced-calibration", "knn"],
  });
  L({
    date: "2021-06", title: "Tabular data: Deep learning is not all you need",
    authors: "Shwartz-Ziv, Armon", source: "Information Fusion 81, 2022; arXiv 2106.03253", url: "https://doi.org/10.1016/j.inffus.2021.11.011",
    score: [4, 4, 4], cites: 3408, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Tested recent deep learning models for tables on datasets they were not tuned on. XGBoost usually did better and needed far less tuning; an ensemble of both did best.",
    why: "Support for starting with gradient-boosted trees on business tables.",
    related: ["gradient-boosting", "neural-net", "model-zoo"],
  });
  L({
    date: "2025-01", title: "Accurate predictions on small data with a tabular foundation model (TabPFN)",
    authors: "Hollmann, Müller, Purucker et al.", source: "Nature 637", url: "https://doi.org/10.1038/s41586-024-08328-6",
    score: [3, 4, 4], cites: 2395, topics: ["Tabular ML", "Foundation models"],
    summary: "A transformer pre-trained on millions of synthetic datasets that predicts on a new small table (up to about 10,000 rows) in one pass, with no training. The authors report it beat tuned gradient-boosting ensembles on their benchmark, in seconds rather than hours.",
    why: "The first serious challenge to 'just use XGBoost' on small tables. Worth a back-test on small planning datasets.",
    related: ["gradient-boosting", "model-zoo", "transformer"],
  });

  // ---------------------------------------------------------------- Explainability, calibration, ML in production
  L({
    date: "2016-02", title: "\"Why should I trust you?\": Explaining the predictions of any classifier (LIME)",
    authors: "Ribeiro, Singh, Guestrin", source: "KDD 2016; arXiv 1602.04938", url: "https://arxiv.org/abs/1602.04938",
    score: [3, 3, 4], topics: ["Explainability"],
    summary: "Explain one prediction by nudging the inputs around it, seeing how the model's answer changes, and fitting a simple linear model to that small neighbourhood.",
    why: "One of the two most-used ways to explain a single prediction, alongside SHAP.",
    related: ["shap", "hyperparameter-tuning"],
  });
  L({
    date: "2017-05", title: "A unified approach to interpreting model predictions (SHAP)",
    authors: "Lundberg, Lee", source: "NeurIPS 2017; arXiv 1705.07874", url: "https://arxiv.org/abs/1705.07874",
    score: [4, 4, 5], cites: 57808, topics: ["Explainability"],
    summary: "Showed that several explanation methods are versions of one idea from game theory, Shapley values, which split a prediction fairly among the inputs, and gave efficient ways to compute it.",
    why: "SHAP is the standard way to answer 'why did the model forecast that?' for tree models.",
    related: ["shap", "gradient-boosting"],
  });
  L({
    date: "2017-06", title: "On calibration of modern neural networks",
    authors: "Guo, Pleiss, Sun, Weinberger", source: "ICML 2017; arXiv 1706.04599", url: "https://arxiv.org/abs/1706.04599",
    score: [3, 4, 4], cites: 14663, topics: ["Uncertainty", "Explainability"],
    summary: "Modern deep networks are overconfident: a '90% sure' prediction is right much less than 90% of the time. A one-number fix, temperature scaling, largely corrects it.",
    why: "If a model's probabilities feed decisions (stock, risk), check calibration, not just accuracy.",
    related: ["imbalanced-calibration", "conformal-prediction"],
  });
  L({
    date: "2015-12", title: "Hidden technical debt in machine learning systems",
    authors: "Sculley, Holt, Golovin et al.", source: "NeurIPS 2015", url: "https://papers.nips.cc/paper/2015/hash/86df7dcfd896fcaf2674f757a2463eba-Abstract.html",
    score: [4, 3, 4], topics: ["Monitoring & drift"],
    summary: "Google engineers on why ML systems are costly to keep running: the model is a small part of the system, and data dependencies, feedback loops, configuration and changes in the outside world create ongoing maintenance work.",
    why: "Read before promising that a forecasting model is a one-off build. Monitoring and retraining are most of the lifetime cost.",
    related: ["model-drift", "case-ml-project"],
  });
  L({
    date: "2018-10", title: "Failing loudly: An empirical study of methods for detecting dataset shift",
    authors: "Rabanser, Günnemann, Lipton", source: "NeurIPS 2019; arXiv 1810.11953", url: "https://arxiv.org/abs/1810.11953",
    score: [3, 4, 4], cites: 570, topics: ["Monitoring & drift"],
    summary: "Compared ways to detect that live data no longer looks like the training data. A simple approach worked well: run statistical tests on the model's own predicted outputs, or on a compressed version of the inputs.",
    why: "Practical guidance for the drift alarms on a live forecasting or classification model.",
    related: ["model-drift", "nonparametric-tests"],
  });

  // ---------------------------------------------------------------- Deep learning, transformers and LLMs
  L({
    date: "1997-11", title: "Long short-term memory",
    authors: "Hochreiter, Schmidhuber", source: "Neural Computation 9(8)", url: "https://doi.org/10.1162/neco.1997.9.8.1735",
    score: [3, 4, 3], cites: 136042, topics: ["Deep learning", "Forecasting"],
    summary: "Added a memory cell with gates to recurrent networks, so they can carry information across long gaps without the learning signal fading away.",
    why: "LSTMs powered DeepAR, the M4 winner and much sequence modelling until transformers arrived.",
    related: ["rnn-lstm"],
  });
  L({
    date: "2017-06", title: "Attention is all you need",
    authors: "Vaswani, Shazeer, Parmar et al.", source: "NeurIPS 2017; arXiv 1706.03762", url: "https://arxiv.org/abs/1706.03762",
    score: [3, 4, 2], cites: 128511, topics: ["Deep learning", "AI agents & LLMs"],
    summary: "Introduced the transformer: no recurrence, just attention layers that let every word look at every other word, which trains much faster in parallel. It beat previous translation systems.",
    why: "Every large language model and pre-trained forecasting model descends from this paper.",
    related: ["transformer", "attention"],
  });
  L({
    date: "2018-10", title: "BERT: Pre-training of deep bidirectional transformers for language understanding",
    authors: "Devlin, Chang, Lee, Toutanova", source: "NAACL 2019; arXiv 1810.04805", url: "https://arxiv.org/abs/1810.04805",
    score: [2, 4, 2], cites: 65159, topics: ["Deep learning", "AI agents & LLMs"],
    summary: "Pre-train a transformer on lots of text by hiding words and predicting them from both sides, then fine-tune it for a specific task with a little labelled data.",
    why: "Established 'pre-train once, adapt cheaply', the same pattern now used by forecasting foundation models. BERT-style models also power the search step in RAG.",
    related: ["transformer", "llm-sampling-rag"],
  });
  L({
    date: "2020-01", title: "Scaling laws for neural language models",
    authors: "Kaplan, McCandlish, Henighan et al.", source: "arXiv 2001.08361", url: "https://arxiv.org/abs/2001.08361",
    score: [2, 4, 1], cites: 12839, topics: ["Deep learning", "AI agents & LLMs", "Foundation models"],
    summary: "Language-model error falls smoothly and predictably (as a power law) as model size, data and compute grow, so the gain from a bigger model can be forecast before training it.",
    why: "Explains why AI labs and the forecasting-model builders in the Research list keep going bigger, and what to expect from it.",
    related: ["transformer", "gradient-descent"],
  });
  L({
    date: "2020-05", title: "Language models are few-shot learners (GPT-3)",
    authors: "Brown, Mann, Ryder et al.", source: "NeurIPS 2020; arXiv 2005.14165", url: "https://arxiv.org/abs/2005.14165",
    score: [2, 4, 2], cites: 62498, topics: ["AI agents & LLMs", "Deep learning"],
    summary: "A 175-billion-parameter language model could do new tasks from a few examples in the prompt, with no retraining.",
    why: "The start of prompting as a way to use AI, and the idea behind zero-shot forecasting with pre-trained models.",
    related: ["llm-sampling-rag", "transformer"],
  });
  L({
    date: "2022-01", title: "Chain-of-thought prompting elicits reasoning in large language models",
    authors: "Wei, Wang, Schuurmans et al.", source: "NeurIPS 2022; arXiv 2201.11903", url: "https://arxiv.org/abs/2201.11903",
    score: [2, 4, 4], cites: 40505, topics: ["AI agents & LLMs"],
    summary: "Showing a large model a few worked examples with the reasoning written out step by step made it much better at maths and logic problems.",
    why: "Why asking an AI to 'show its working' improves answers, as the 'Prompt for an AI' boxes on this site do.",
    related: ["llm-sampling-rag"],
  });
  L({
    date: "2022-03", title: "Training language models to follow instructions with human feedback (InstructGPT)",
    authors: "Ouyang, Wu, Jiang et al.", source: "NeurIPS 2022; arXiv 2203.02155", url: "https://arxiv.org/abs/2203.02155",
    score: [2, 4, 2], cites: 10040, topics: ["AI agents & LLMs"],
    summary: "Fine-tuned GPT-3 on human-written answers and human rankings of its outputs (reinforcement learning from human feedback). People preferred the answers of a 1.3-billion-parameter tuned model to those of the original 175-billion one.",
    why: "The recipe that turned raw language models into usable assistants.",
    related: ["llm-sampling-rag", "rl-ordering"],
  });
  L({
    date: "2022-10", title: "ReAct: Synergizing reasoning and acting in language models",
    authors: "Yao, Zhao, Yu et al.", source: "ICLR 2023; arXiv 2210.03629", url: "https://arxiv.org/abs/2210.03629",
    score: [2, 3, 3], cites: 14660, topics: ["AI agents & LLMs"],
    summary: "Let a language model alternate between thinking in words and taking actions (searching, looking things up), reading the results before its next step. It made fewer factual errors than reasoning alone.",
    why: "The basic loop behind today's AI agents, including the planning agents in the recent Research list.",
    related: ["llm-sampling-rag"],
  });
  // ---------------------------------------------------------------- Bayesian methods (added 2026-12-16)
  L({
    date: "1763-12", title: "An essay towards solving a problem in the doctrine of chances",
    authors: "Bayes (published by Price)", source: "Philosophical Transactions of the Royal Society 53", url: "https://doi.org/10.1098/rstl.1763.0053",
    score: [2, 4, 2], cites: 5762, topics: ["Statistics", "Bayesian"],
    summary: "Published after Thomas Bayes's death by Richard Price. It asks how to infer an unknown probability from a count of successes and failures, and answers by combining a prior belief with the evidence: the idea now called Bayes' theorem.",
    why: "Where every 'update your belief as the data comes in' method on this site starts.",
    related: ["bayesian-updating", "naive-bayes", "distributions"],
  });
  L({
    date: "1975-06", title: "Data analysis using Stein's estimator and its generalizations",
    authors: "Efron, Morris", source: "Journal of the American Statistical Association 70(350)", url: "https://doi.org/10.1080/01621459.1975.10479864",
    score: [4, 4, 4], cites: 1025, topics: ["Statistics", "Bayesian"],
    summary: "Showed with real data, including early-season batting averages of 18 baseball players, that pulling each individual estimate part of the way towards the group average predicts the rest of the season better than using each player's own record. The less data a player has, the further it should be pulled.",
    why: "This 'shrinkage' is exactly how to treat a new product's first few weeks or a store with little history: trust its own numbers in proportion to how much evidence it has.",
    legacy: "Made empirical Bayes and shrinkage mainstream; the same idea is inside hierarchical models, credibility pricing and many retail forecasting systems.",
    related: ["bayesian-updating", "new-product", "regularisation"],
  });
  L({
    date: "1976-07", title: "Bayesian forecasting",
    authors: "Harrison, Stevens", source: "Journal of the Royal Statistical Society B 38(3)", url: "https://doi.org/10.1111/j.2517-6161.1976.tb01586.x",
    score: [4, 4, 3], cites: 937, topics: ["Forecasting", "Bayesian"],
    summary: "Set out the dynamic linear model: level, trend and seasonality are uncertain quantities that drift over time, and each new observation updates the belief about them (the same arithmetic as the Kalman filter). It also allowed several models to run at once so the forecast can react quickly to a sudden step or outlier.",
    why: "Explains why exponential smoothing works and how to get proper forecast ranges from it. The basis of the West and Harrison book used in many commercial planning systems.",
    related: ["kalman-filter", "exponential-smoothing", "bayesian-updating", "bayesian-change-points"],
  });
  L({
    date: "1999-11", title: "Bayesian model averaging: A tutorial",
    authors: "Hoeting, Madigan, Raftery, Volinsky", source: "Statistical Science 14(4)", url: "https://doi.org/10.1214/ss/1009212519",
    score: [3, 4, 3], cites: 4667, topics: ["Statistics", "Bayesian"],
    summary: "Instead of picking one 'best' model and acting as if it were true, average the predictions of all plausible models, each weighted by how well the data supports it. The tutorial shows how to do it in practice and that it predicts better than any single chosen model.",
    why: "The principled version of 'combine forecasts': it also gives honest uncertainty, because doubt about which model is right is included.",
    related: ["ensemble-forecasts", "bayesian-updating", "regression-pitfalls"],
  });
  L({
    date: "2007-10", title: "Bayesian online changepoint detection",
    authors: "Adams, MacKay", source: "arXiv 0710.3742", url: "https://arxiv.org/abs/0710.3742",
    score: [4, 4, 4], cites: 1299, topics: ["Forecasting", "Monitoring & drift", "Bayesian"],
    summary: "Tracks, as each new point arrives, the probability of every possible 'time since the last change'. A sudden collapse of the long run lengths signals a new regime, and the forecast is automatically rebuilt from the data since the change.",
    why: "The method behind this site's Bayesian change points page: a live, probabilistic answer to 'has demand just shifted?'.",
    related: ["bayesian-change-points", "change-points", "model-drift"],
  });
  L({
    date: "2010-01", title: "Bayesian forecasting of parts demand",
    authors: "Yelland", source: "International Journal of Forecasting 26(2)", url: "https://doi.org/10.1016/j.ijforecast.2009.11.001",
    score: [5, 4, 3], cites: 74, topics: ["Forecasting", "Inventory & supply chain", "Bayesian"],
    summary: "From Sun Microsystems' supply chain: a Bayesian model with hierarchical priors for demand of computer parts, so each part's forecast borrows strength from related parts and comes with a full distribution for planning, not just one number.",
    why: "An early, real-company case of the hierarchical Bayesian approach to component demand. Less cited than the others here, but unusually close to day-to-day planning.",
    related: ["bayesian-updating", "intermittent-demand", "mrp-bom"],
  });
  L({
    date: "2010-03", title: "BART: Bayesian additive regression trees",
    authors: "Chipman, George, McCulloch", source: "Annals of Applied Statistics 4(1)", url: "https://doi.org/10.1214/09-AOAS285",
    score: [3, 4, 4], cites: 2706, topics: ["Tabular ML", "Bayesian"],
    summary: "A sum of many small trees, like boosting, but fitted in a Bayesian way with priors that keep each tree weak. It predicts about as well as boosting or random forests and gives uncertainty ranges for every prediction without extra work.",
    why: "The Bayesian cousin of gradient boosting. Popular for estimating the effect of a promotion or treatment because of its built-in uncertainty.",
    related: ["gradient-boosting", "random-forest", "decision-tree", "prediction-intervals"],
  });
  L({
    date: "2012-06", title: "Practical Bayesian optimization of machine learning algorithms",
    authors: "Snoek, Larochelle, Adams", source: "NeurIPS 2012; arXiv 1206.2944", url: "https://arxiv.org/abs/1206.2944",
    score: [3, 4, 5], cites: 9370, topics: ["Tabular ML", "Bayesian"],
    summary: "Chooses which hyperparameters to try next by fitting a Bayesian model (a Gaussian process) of how settings affect the score, then trying the setting with the best expected improvement. It found good settings in fewer runs than grid search or hand tuning.",
    why: "The idea behind Optuna-style tuners now routinely used to tune LightGBM and XGBoost.",
    related: ["hyperparameter-tuning", "gradient-boosting"],
  });
  L({
    date: "2013-05", title: "Bayesian estimation supersedes the t test",
    authors: "Kruschke", source: "Journal of Experimental Psychology: General 142(2)", url: "https://doi.org/10.1037/a0029146",
    score: [3, 4, 4], cites: 1760, topics: ["Experiments", "Statistics", "Bayesian"],
    summary: "Compares two groups the Bayesian way (the BEST method): instead of a p-value, you get a full distribution for the difference in means and the effect size, and can say how likely it is that the difference is practically meaningful.",
    why: "Answers the question managers actually ask after a test: 'how likely is it that B is better, and by how much?'",
    related: ["hypothesis-test", "ab-power", "bayesian-updating", "confidence-intervals"],
  });
  L({
    date: "2014-01", title: "Predicting the present with Bayesian structural time series",
    authors: "Scott, Varian", source: "International Journal of Mathematical Modelling and Numerical Optimisation 5(1–2)", url: "https://doi.org/10.1504/IJMMNO.2014.059942",
    score: [3, 4, 4], cites: 524, topics: ["Forecasting", "Bayesian"],
    summary: "A trend-and-seasonal state-space model plus a regression on many candidate drivers (here Google search terms), where a 'spike-and-slab' prior picks which few drivers matter and averages over the uncertainty. Used to nowcast economic series before official figures are out.",
    why: "A clean way to choose among many possible external drivers without overfitting, and the engine behind CausalImpact.",
    related: ["dynamic-regression", "kalman-filter", "feature-engineering", "regularisation"],
  });
  L({
    date: "2011-11", title: "The No-U-Turn sampler: Adaptively setting path lengths in Hamiltonian Monte Carlo",
    authors: "Hoffman, Gelman", source: "JMLR 15 (2014); arXiv 1111.4246", url: "https://arxiv.org/abs/1111.4246",
    score: [2, 4, 3], cites: 3676, topics: ["Statistics", "Bayesian"],
    summary: "Made Hamiltonian Monte Carlo, a fast way to sample from complicated posteriors, work without the user having to tune how far each step travels. The sampler decides for itself when to stop a trajectory.",
    why: "This is why Stan, PyMC and similar tools can fit Bayesian models 'out of the box'. You don't need to know the maths, but it is what's running underneath.",
    related: ["bayesian-updating", "monte-carlo-risk"],
  });
  L({
    date: "2015-03", title: "Inferring causal impact using Bayesian structural time-series models",
    authors: "Brodersen, Gallusser, Koehler, Remy, Scott", source: "Annals of Applied Statistics 9(1)", url: "https://doi.org/10.1214/14-AOAS788",
    score: [4, 4, 5], cites: 1244, topics: ["Experiments", "Forecasting", "Bayesian"],
    summary: "To measure the effect of a campaign or change, forecast what the metric would have done without it, using similar unaffected series as controls, and compare with what actually happened. The Bayesian model gives a range for the effect, and Google released it as the CausalImpact R package.",
    why: "The standard tool for 'did the promotion / price change / new DC actually work?' when you couldn't run a proper A/B test.",
    related: ["diff-in-diff", "promo-regression", "kalman-filter", "forecast-value"],
  });
  L({
    date: "2015-06", title: "Dropout as a Bayesian approximation: Representing model uncertainty in deep learning",
    authors: "Gal, Ghahramani", source: "ICML 2016; arXiv 1506.02142", url: "https://arxiv.org/abs/1506.02142",
    score: [2, 4, 4], cites: 10687, topics: ["Uncertainty", "Deep learning", "Bayesian"],
    summary: "Showed that leaving dropout switched on at prediction time and running the network many times gives an approximate Bayesian spread of predictions. The spread is wider where the network has seen little similar data.",
    why: "A cheap way to get 'how sure is the model?' out of an ordinary neural network, used widely in neural demand forecasting.",
    related: ["neural-net", "prediction-intervals", "deep-learning-forecasting"],
  });
  L({
    date: "2016-08", title: "Practical Bayesian model evaluation using leave-one-out cross-validation and WAIC",
    authors: "Vehtari, Gelman, Gabry", source: "Statistics and Computing 27(5)", url: "https://doi.org/10.1007/s11222-016-9696-4",
    score: [2, 4, 4], cites: 7082, topics: ["Statistics", "Bayesian"],
    summary: "A fast way to estimate how well a Bayesian model will predict new data, close to leave-one-out cross-validation but computed from a single fit, with a warning when the shortcut is unreliable. Implemented in the R and Python 'loo' tools.",
    why: "How you compare two Bayesian models fairly, the Bayesian counterpart of back-testing.",
    related: ["cross-validation", "backtesting", "bayesian-updating"],
  });
  L({
    date: "2016-12", title: "Bayesian intermittent demand forecasting for large inventories",
    authors: "Seeger, Salinas, Flunkert", source: "NeurIPS 2016", url: "https://papers.nips.cc/paper/2016/hash/03255088ed63354a54e0e5ed957e9008-Abstract.html",
    score: [5, 4, 3], topics: ["Forecasting", "Inventory & supply chain", "Bayesian"],
    summary: "Amazon's Bayesian model for sparse, bursty item sales, made fast enough to run on millions of items by reducing the maths to Kalman smoothing. On large real sales datasets it beat competing methods for fast- and medium-moving items.",
    why: "Proof that Bayesian demand models can run at retail scale. The same team went on to build DeepAR.",
    related: ["intermittent-demand", "kalman-filter", "count-regression", "bayesian-updating"],
  });
  L({
    date: "2017-01", title: "Stan: A probabilistic programming language",
    authors: "Carpenter, Gelman, Hoffman et al.", source: "Journal of Statistical Software 76(1)", url: "https://doi.org/10.18637/jss.v076.i01",
    score: [2, 4, 5], cites: 9401, topics: ["Statistics", "Bayesian"],
    summary: "Describes Stan: write down a model (priors and likelihood) in a short program and Stan fits it with the No-U-Turn sampler, with diagnostics that warn when the fit can't be trusted. It runs from R, Python and other languages.",
    why: "The tool that made custom Bayesian models practical for analysts. Prophet is built on it.",
    related: ["bayesian-updating", "monte-carlo-risk"],
  });
  L({
    date: "2020-11", title: "Bayesian workflow",
    authors: "Gelman, Vehtari, Simpson et al.", source: "arXiv 2011.01808", url: "https://arxiv.org/abs/2011.01808",
    score: [3, 3, 4], topics: ["Statistics", "Bayesian"],
    summary: "Applied Bayesian analysis is not one fit but a loop: build a simple model, check its predictions against the data, fix computation problems, expand the model, and compare versions. Worked examples show each step and the warning signs to look for.",
    why: "The most practical guide to doing Bayesian modelling well, and a good habit for any modelling: start simple and check before you trust.",
    related: ["bayesian-updating", "cross-validation", "case-ml-project"],
  });

  // ---------------------------------------------------------------- Gradient boosting and LightGBM (added 2026-12-16)
  L({
    date: "2002-02", title: "Stochastic gradient boosting",
    authors: "Friedman", source: "Computational Statistics & Data Analysis 38(4)", url: "https://doi.org/10.1016/S0167-9473(01)00065-2",
    score: [3, 4, 4], cites: 8433, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Fit each new tree on a random half (or so) of the rows instead of all of them. This both sped up boosting and made it more accurate, because the randomness stops the trees chasing noise.",
    why: "The origin of the bagging_fraction / subsample setting in LightGBM and XGBoost, one of the first knobs to tune.",
    related: ["gradient-boosting", "bias-variance", "hyperparameter-tuning", "boosting-libraries"],
  });
  L({
    date: "2013", title: "Gradient boosting machines, a tutorial",
    authors: "Natekin, Knoll", source: "Frontiers in Neurorobotics 7", url: "https://doi.org/10.3389/fnbot.2013.00021",
    score: [3, 3, 4], cites: 4947, topics: ["Tabular ML", "Gradient boosting"],
    summary: "A free, readable walk-through of gradient boosting: how each step fits the slope of the loss, the choice of loss (squared, absolute, quantile, classification), learning rate, tree size and subsampling, with examples of what each setting does.",
    why: "A good next step after this site's gradient boosting page if you want the reasoning behind the LightGBM settings.",
    related: ["gradient-boosting", "gradient-descent", "hyperparameter-tuning"],
  });
  L({
    date: "2017-06", title: "CatBoost: Unbiased boosting with categorical features",
    authors: "Prokhorenkova, Gusev, Vorobev et al.", source: "NeurIPS 2018; arXiv 1706.09516", url: "https://arxiv.org/abs/1706.09516",
    score: [3, 4, 5], cites: 10300, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Showed that the usual way of turning a category (store, product, supplier) into a number using the target's average leaks the answer into training. CatBoost fixes it by only using earlier rows for each row's encoding (ordered boosting), which gave better accuracy than LightGBM and XGBoost on their benchmarks.",
    why: "The main alternative to LightGBM when you have many category columns; the VN2 competition winner used it.",
    related: ["gradient-boosting", "dummies-interactions", "feature-engineering", "boosting-libraries"],
  });
  L({
    date: "2018-10", title: "CatBoost: gradient boosting with categorical features support",
    authors: "Dorogush, Ershov, Gulin", source: "arXiv 1810.11363", url: "https://arxiv.org/abs/1810.11363",
    score: [3, 3, 4], cites: 3538, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Describes how CatBoost is built: symmetric trees that ask one question per level, ordered statistics for category columns, automatic combinations of categories, and a GPU version. The authors report better accuracy than other boosting libraries on several datasets and much faster scoring.",
    why: "Explains why CatBoost needs little tuning and scores rows so quickly.",
    related: ["boosting-libraries", "gradient-boosting"],
  });
  L({
    date: "2021-03", title: "A comparative analysis of gradient boosting algorithms",
    authors: "Bentéjac, Csörgő, Martínez-Muñoz", source: "Artificial Intelligence Review 54", url: "https://doi.org/10.1007/s10462-020-09896-5",
    score: [3, 4, 4], cites: 4009, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Compared XGBoost, LightGBM and CatBoost with classic gradient boosting and random forests on many datasets, tuned and untuned. CatBoost was most accurate on average and LightGBM fastest, with XGBoost second on both, but the accuracy differences were small.",
    why: "The fairest broad answer to 'which boosting library?': pick on speed and data type, then tune, because accuracy is close.",
    related: ["boosting-libraries", "gradient-boosting", "hyperparameter-tuning"],
  });
  L({
    date: "2019-10", title: "NGBoost: Natural gradient boosting for probabilistic prediction",
    authors: "Duan, Avati, Ding et al.", source: "ICML 2020; arXiv 1910.03225", url: "https://arxiv.org/abs/1910.03225",
    score: [3, 4, 4], cites: 832, topics: ["Uncertainty", "Tabular ML", "Gradient boosting"],
    summary: "Boosts the parameters of a whole distribution (for example the mean and spread of a normal, or the rate of a Poisson) instead of a single number, using a 'natural gradient' so the learning is stable. Gives competitive accuracy plus a full forecast range from a tree model.",
    why: "One way to get prediction intervals from boosted trees without fitting a separate model for each quantile.",
    related: ["gradient-boosting", "prediction-intervals", "pinball-crps", "distributions"],
  });
  L({
    date: "2020-01", title: "From local explanations to global understanding with explainable AI for trees (TreeSHAP)",
    authors: "Lundberg, Erion, Chen et al.", source: "Nature Machine Intelligence 2", url: "https://doi.org/10.1038/s42256-019-0138-9",
    score: [3, 4, 5], cites: 14846, topics: ["Explainability", "Gradient boosting"],
    summary: "An exact, fast way to compute SHAP values for tree models, so every prediction of a LightGBM, XGBoost or random forest model can be split into the contribution of each input. Also shows how to combine these into summary plots and interaction effects.",
    why: "This is what you are running when you call shap.TreeExplainer on a LightGBM model to explain why a forecast went up.",
    related: ["shap", "gradient-boosting", "random-forest", "boosting-libraries"],
  });
  L({
    date: "2020-09", title: "Kaggle forecasting competitions: An overlooked learning opportunity",
    authors: "Bojer, Meldgaard", source: "International Journal of Forecasting 37(2)", url: "https://doi.org/10.1016/j.ijforecast.2020.07.007",
    score: [4, 4, 4], cites: 389, topics: ["Forecasting", "Gradient boosting"],
    summary: "Reviewed six Kaggle sales and traffic forecasting competitions (including Rossmann, Favorita and Walmart) and what the winners did. Gradient-boosted trees, especially LightGBM, with careful features and one model across many series, were the most common winning ingredient.",
    why: "Explains where LightGBM's reputation in demand forecasting came from, before the M5 competition confirmed it.",
    related: ["global-forecasting", "gradient-boosting", "feature-engineering"],
  });
  L({
    date: "2021-06", title: "Principles and algorithms for forecasting groups of time series: Locality and globality",
    authors: "Montero-Manso, Hyndman", source: "International Journal of Forecasting 37(4)", url: "https://doi.org/10.1016/j.ijforecast.2021.03.004",
    score: [4, 4, 4], cites: 354, topics: ["Forecasting"],
    summary: "Proved that one model trained across many series (a global model) can be as flexible as fitting each series separately, and showed on large datasets that fairly simple global models, given enough lags, beat per-series methods.",
    why: "The theory behind the 'one LightGBM model for all SKUs' approach and how much history (lags) to give it.",
    related: ["global-forecasting", "gradient-boosting", "feature-engineering"],
  });
  L({
    date: "2021-12", title: "Forecasting with trees",
    authors: "Januschowski, Wang, Torkkola et al.", source: "International Journal of Forecasting 38(4)", url: "https://doi.org/10.1016/j.ijforecast.2021.10.004",
    score: [5, 4, 4], cites: 200, topics: ["Forecasting", "Gradient boosting"],
    summary: "Asked why tree ensembles such as LightGBM did so well in M5 and Kaggle forecasting. They handle many series at once, mixed and missing inputs, and different loss functions, and need little tuning, but they can't extrapolate beyond the values seen in training.",
    why: "The best single paper on when to use LightGBM for demand forecasting and what to watch out for.",
    related: ["gradient-boosting", "global-forecasting", "random-forest", "model-trees"],
  });
  L({
    date: "2021-12", title: "The M5 uncertainty competition: Results, findings and conclusions",
    authors: "Makridakis, Spiliotis, Assimakopoulos et al.", source: "International Journal of Forecasting 38(4)", url: "https://doi.org/10.1016/j.ijforecast.2021.10.009",
    score: [5, 5, 4], cites: 185, topics: ["Forecasting", "Uncertainty", "Gradient boosting"],
    summary: "The probabilistic half of M5: forecast nine quantiles for 42,840 Walmart series. As in the accuracy track, the strongest entries relied on machine learning, often LightGBM trained with quantile (pinball) loss, and beat the statistical benchmarks, especially at the lowest levels of the hierarchy.",
    why: "The largest test of forecast ranges for retail demand, and the reference point for using LightGBM to produce quantiles for safety stock.",
    related: ["pinball-crps", "prediction-intervals", "gradient-boosting", "global-forecasting"],
  });
  L({
    date: "2022-04", title: "Distributional gradient boosting machines",
    authors: "März, Kneib", source: "arXiv 2204.00778", url: "https://arxiv.org/abs/2204.00778",
    score: [3, 3, 4], cites: 26, topics: ["Uncertainty", "Gradient boosting"],
    summary: "Extends XGBoost and LightGBM to predict a whole distribution (its mean, spread and shape, or a flexible mix) for each row, so you get any quantile you need from one model. Released as the LightGBMLSS and XGBoostLSS Python packages.",
    why: "A practical route to full demand distributions from the LightGBM setup you already have.",
    related: ["gradient-boosting", "prediction-intervals", "pinball-crps", "distributions", "boosting-libraries"],
  });
  L({
    date: "2022-07", title: "Why do tree-based models still outperform deep learning on typical tabular data?",
    authors: "Grinsztajn, Oyallon, Varoquaux", source: "NeurIPS 2022 (Datasets and Benchmarks); arXiv 2207.08815", url: "https://arxiv.org/abs/2207.08815",
    score: [3, 4, 4], cites: 1143, topics: ["Tabular ML", "Deep learning", "Gradient boosting"],
    summary: "On 45 medium-sized tabular datasets, tuned tree models (XGBoost, random forests, gradient boosting) beat deep learning. The reasons: trees cope with useless columns and irregular, step-like relationships, while neural networks prefer smooth patterns.",
    why: "Why boosted trees are still the sensible first model for business data with many mixed columns.",
    related: ["gradient-boosting", "neural-net", "random-forest"],
  });
  L({
    date: "2023-05", title: "When do neural nets outperform boosted trees on tabular data?",
    authors: "McElfresh, Khandagale, Valverde et al.", source: "NeurIPS 2023 (Datasets and Benchmarks); arXiv 2305.02997", url: "https://arxiv.org/abs/2305.02997",
    score: [3, 4, 4], cites: 686, topics: ["Tabular ML", "Gradient boosting"],
    summary: "Compared 19 methods on 176 datasets. For many datasets the gap between neural nets and boosted trees was negligible, and light tuning of the boosted tree mattered more than which family you chose. Boosted trees handled skewed or heavy-tailed inputs much better.",
    why: "Spend your time tuning LightGBM and cleaning features before switching model families.",
    related: ["gradient-boosting", "hyperparameter-tuning", "neural-net"],
  });
})();
