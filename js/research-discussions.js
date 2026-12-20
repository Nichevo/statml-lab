// Discussions for the "Research" tab: blog posts, essays, tutorials and forum threads that practitioners keep
// sending each other because they explain an idea unusually well. Same fields as js/research.js, plus:
//   discussion: true    puts the item in the "Discussions" collection
//   kind: "..."         Blog post | Interactive article | Essay | Tutorial | Reference page | Forum thread
//   read: "..."         what to read it for (shown as "Read it for:")
//   votes: number       optional, points on a forum thread on Lab.research.votesAsOf
// Every link was opened and checked on R.votesAsOf. Where a page shows no publication date, the date is the year only.
// Choose durable, widely respected posts; don't add news, product pages or posts behind a paywall.
(function () {
  const R = Lab.research;
  R.votesAsOf = "2026-11-29";
  const D = (x) => R.items.push(Object.assign({ type: "post", discussion: true }, x));

  // ---------------------------------------------------------------- Forecasting
  D({
    date: "2014-04-16", kind: "Blog post", title: "Errors on percentage errors",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/smape/",
    score: [5, 4, 5], topics: ["Forecasting"],
    summary: "MAPE punishes over-forecasts and under-forecasts differently, and the 'symmetric' MAPE (sMAPE) that was meant to fix this has several definitions in the literature, most with the wrong range quoted. Hyndman sorts out which version is which.",
    why: "Many planning reports quote MAPE or sMAPE without saying which formula they use. This short post explains why two teams can report different numbers for the same forecast, and why scaled errors such as MASE avoid the problem.",
    read: "A quick, authoritative check before you choose or explain an accuracy measure.",
    related: ["forecast-accuracy", "forecast-value"],
  });
  D({
    date: "2010-10-04", kind: "Blog post", title: "Why every statistician should know about cross-validation",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/crossvalidation/",
    score: [3, 4, 4], topics: ["Statistics", "Forecasting"],
    summary: "Cross-validation measures how well a model predicts data it has not seen, which makes it a natural way to choose between models. For linear regression, leave-one-out cross-validation can be computed from a single fit, and minimising AIC gives nearly the same choice in large samples.",
    why: "It ties together three ideas that are usually taught separately (cross-validation, AIC and the hat matrix) and explains why time series need a different version.",
    read: "The link between AIC and cross-validation, in two pages.",
    related: ["cross-validation", "backtesting", "least-squares"],
  });
  D({
    date: "2016-12-05", kind: "Blog post", title: "Cross-validation for time series",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/tscv/",
    score: [5, 4, 5], topics: ["Forecasting"],
    summary: "For time series, each test point must come after the data used to fit the model. The post shows rolling-origin evaluation (refit, forecast the next period, move forward, repeat), how to get errors for several steps ahead, and when ordinary k-fold is still valid (pure autoregressions).",
    why: "Random k-fold on time series leaks the future into training and makes models look better than they are. This is the standard reference for doing it properly.",
    read: "A picture and code for rolling-origin backtesting that you can copy.",
    related: ["backtesting", "cross-validation", "forecast-lab"],
  });
  D({
    date: "2013-03-13", kind: "Blog post", title: "The difference between prediction intervals and confidence intervals",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/intervals/",
    score: [5, 4, 4], topics: ["Uncertainty", "Statistics"],
    summary: "A confidence interval is about an unknown parameter, such as the true average. A prediction interval is about the next actual value, so it is much wider. Using one in place of the other gives intervals that are far too narrow: in the post's example, a supposed 95% interval caught only about 20% of the outcomes.",
    why: "Safety stock and service levels depend on prediction intervals. Mixing the two up is one of the most common and costly mistakes in forecasting software and spreadsheets.",
    read: "A short, concrete demonstration of how badly the mix-up goes wrong.",
    related: ["prediction-intervals", "confidence-intervals", "reorder-point"],
  });
  D({
    date: "2014-02-21", kind: "Blog post", title: "Forecasting within limits",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/forecasting-within-limits/",
    score: [4, 3, 5], topics: ["Forecasting"],
    summary: "How to stop a model forecasting negative sales, or a percentage above 100%: model a transformed series (logs for positive data, a scaled logit for a range) and transform the forecasts back. Prediction intervals carry over because the transform keeps the order of values.",
    why: "Negative demand forecasts are a common embarrassment in planning systems. This is the simple, principled fix.",
    read: "A two-line trick you can use in any forecasting tool.",
    related: ["exponential-smoothing", "arima", "prediction-intervals"],
  });
  D({
    date: "2018-06-24", kind: "Blog post", title: "A forecast ensemble benchmark",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/benchmark-combination/",
    score: [5, 3, 5], topics: ["Forecasting"],
    summary: "Proposes a simple average of ETS, ARIMA and Theta forecasts as the benchmark any new method should beat. On the M3 competition data this average was more accurate than each method on its own. The test covers only some of the data and is the author's own.",
    why: "Before buying or building a complex model, it is worth checking it against this cheap average. Many published 'improvements' do not beat it.",
    read: "A ready-made, hard-to-beat baseline for your own backtests.",
    related: ["ensemble-forecasts", "theta", "exponential-smoothing", "arima"],
  });
  D({
    date: "2010-09-29", kind: "Blog post", title: "Forecasting with long seasonal periods",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/longseasonality/",
    score: [4, 3, 4], topics: ["Forecasting"],
    summary: "Standard ETS and ARIMA can't handle very long seasons, such as 365 days or 52 weeks. The fix is to describe the season with a few smooth sine and cosine waves (Fourier terms) used as regressors, choosing how many by AIC; TBATS is an alternative that lets the season change slowly.",
    why: "Daily and weekly demand data are now normal in planning, and this is the standard way to model their yearly pattern.",
    read: "How to handle weekly or daily data with a yearly cycle.",
    related: ["dynamic-regression", "seasonal-decomposition", "monthly-to-weekly"],
  });
  D({
    date: "2013-07-04", kind: "Blog post", title: "Facts and fallacies of the AIC",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/aic/",
    score: [3, 4, 4], topics: ["Statistics", "Forecasting"],
    summary: "Ten short points on what AIC can and can't do. For example, you can't compare AIC across different data sets, or between ETS and ARIMA models fitted to differently transformed data, and AIC is not a measure of forecast accuracy, although choosing by AIC is close to choosing by one-step-ahead cross-validation.",
    why: "Automatic model selection in most forecasting tools uses AIC. Knowing its limits stops you comparing numbers that can't be compared.",
    read: "A checklist to keep beside any automatic model selection.",
    related: ["arima", "exponential-smoothing", "hyperparameter-tuning"],
  });
  D({
    date: "2014-03-04", kind: "Blog post", title: "Fitting models to short time series",
    authors: "Rob J Hyndman", source: "Hyndsight blog", url: "https://robjhyndman.com/hyndsight/short-time-series/",
    score: [5, 3, 5], topics: ["Forecasting"],
    summary: "Rules of thumb such as 'ARIMA needs at least 30 observations' have no real basis. What matters is having more data points than parameters and letting AIC keep the model simple. On short real series, automatic ARIMA mostly picked models with zero or one parameter.",
    why: "New products and short histories are everyday planning problems. This tells you what you can still fit, and why simple models win there.",
    read: "A sensible answer to 'how much history do I need?'.",
    related: ["new-product", "arima", "bias-variance"],
  });
  D({
    date: "2012-02", kind: "Reference page", title: "Pinball loss function",
    authors: "Joannès Vermorel", source: "Lokad", url: "https://www.lokad.com/pinball-loss-function-definition/",
    score: [5, 3, 5], topics: ["Uncertainty", "Inventory & supply chain"],
    summary: "Explains how to score a quantile forecast, such as 'the level demand will stay under 90% of the time'. The pinball loss charges under-forecasts and over-forecasts at different rates set by the quantile, and it is smallest when the forecast is the true quantile. Includes a downloadable Excel example.",
    why: "Stock levels are quantiles, not averages. If you forecast a quantile, you need this measure to know whether it is any good.",
    read: "The formula and a worked spreadsheet from a supply chain software company.",
    related: ["pinball-crps", "newsvendor", "reorder-point"],
  });
  D({
    date: "2020-11", kind: "Reference page", title: "Probabilistic forecasting (supply chain)",
    authors: "Joannès Vermorel", source: "Lokad", url: "https://www.lokad.com/probabilistic-forecasting-definition/",
    score: [5, 2, 3], topics: ["Uncertainty", "Inventory & supply chain"],
    summary: "Argues that supply chain forecasts should give a probability for every possible demand level, not one number. A single forecast can be read off the full distribution, but not the other way round, and judging accuracy needs measures such as pinball loss and CRPS.",
    why: "A clear statement of the case for probabilistic forecasting from a vendor that built its business on it. Read it as a strong, opinionated view rather than neutral evidence.",
    read: "Why many inventory decisions need the whole distribution of demand.",
    related: ["pinball-crps", "prediction-intervals", "inventory-simulation"],
  });
  D({
    date: "2021", kind: "Blog post", title: "What's the hidden cost of a forecast accuracy metric?",
    authors: "Johann Robette (Vekia)", source: "Towards Data Science", url: "https://towardsdatascience.com/whats-the-hidden-cost-of-a-forecast-accuracy-metric-64ee0b86ce25/",
    score: [5, 3, 4], topics: ["Forecasting", "Inventory & supply chain"],
    summary: "Took 74 forecasts of Walmart data from the M5 competition and asked which accuracy measure best picks the forecast that leads to the cheapest stock decisions. Classic measures such as MAPE were only loosely linked to the cost of the decisions; a cost-based measure tracked it much more closely. The numbers are the author's own.",
    why: "It makes concrete the point that the 'most accurate' forecast by MAPE is not always the one that costs least in stock and lost sales.",
    read: "A worked example of judging forecasts by the decisions they lead to.",
    related: ["forecast-value", "forecast-accuracy", "forecast-value-added"],
  });
  D({
    date: "2021-07-01", kind: "Forum thread", title: "Is Facebook's Prophet the time-series messiah or just a naughty boy?",
    authors: "Hacker News discussion of a microprediction.com article", source: "Hacker News", url: "https://news.ycombinator.com/item?id=27695574",
    score: [4, 2, 3], votes: 198, topics: ["Forecasting"],
    summary: "A discussion of an article that found Prophet often loses to simple methods. Commenters explain that Prophet is a curve-fitting model (trend plus seasonality plus holidays), which limits what it can capture, while practitioners defend it for being easy to use and explain. Others point out that many test series were too short to show any seasonality.",
    why: "A good snapshot of the gap between what is popular and what is accurate, and of why the test data matters as much as the method.",
    read: "Practitioners' views on when an easy tool is good enough.",
    related: ["model-zoo", "seasonal-decomposition", "backtesting"],
  });

  // ---------------------------------------------------------------- Statistics and experiments
  D({
    date: "2010-04-18", kind: "Essay", title: "How not to run an A/B test",
    authors: "Evan Miller", source: "evanmiller.org", url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html",
    score: [3, 4, 5], topics: ["Experiments", "Statistics"],
    summary: "If you check an A/B test every day and stop as soon as it looks significant, the real false-alarm rate is far above the 5% you think you have; in the essay's example it is about 26%. Fix the sample size in advance, or use a method designed for repeated looks.",
    why: "The most-cited warning about 'peeking'. It applies to any trial or pilot that is watched as it runs, including promotions and pricing tests.",
    read: "Why stopping early is dangerous, with a simulation you can follow.",
    related: ["ab-power", "multiple-testing", "hypothesis-test"],
  });
  D({
    date: "2013-11-14", kind: "Essay", title: "The garden of forking paths",
    authors: "Andrew Gelman, Eric Loken", source: "Columbia University (unpublished essay)", url: "https://sites.stat.columbia.edu/gelman/research/unpublished/p_hacking.pdf",
    score: [3, 4, 3], topics: ["Statistics", "Experiments"],
    summary: "You don't have to go fishing for results to get false positives. If the way you analyse the data depends on what you see (which subgroup, which measure, which cut-off), each choice looks reasonable, but the p-values are no longer trustworthy. The authors recommend stating the analysis in advance and replicating.",
    why: "It explains why so many 'significant' business findings disappear next quarter, without accusing anyone of cheating.",
    read: "A clear name for a problem every analyst has run into.",
    related: ["multiple-testing", "correlation-traps", "hypothesis-test"],
  });
  D({
    date: "2015", kind: "Blog post", title: "Understanding the beta distribution (using baseball statistics)",
    authors: "David Robinson", source: "Variance Explained", url: "http://varianceexplained.org/statistics/beta_distribution_and_baseball/",
    score: [3, 3, 4], topics: ["Statistics", "Bayesian"],
    summary: "The beta distribution describes what you believe about an unknown rate, such as a batting average or a conversion rate. Start from a sensible prior, add the hits and misses you observe, and the estimate moves from the average towards the player's own record as evidence builds up.",
    why: "The same idea stops you over-reacting to a new product's first few weeks of sales or a supplier's first few late deliveries.",
    read: "The friendliest introduction to Bayesian updating there is.",
    related: ["bayesian-updating", "distributions", "new-product"],
  });
  D({
    date: "2017-01-15", kind: "Blog post", title: "Classification vs. prediction",
    authors: "Frank Harrell", source: "Statistical Thinking blog", url: "https://www.fharrell.com/post/classification/",
    score: [3, 4, 4], topics: ["Tabular ML", "Statistics"],
    summary: "Forcing a model to say 'yes' or 'no' mixes up two jobs: estimating how likely something is, and deciding what to do about it, which depends on costs. Harrell argues models should give probabilities and leave the cut-off to the decision-maker.",
    why: "Stock-out risk, supplier failure and churn models are all more useful as probabilities that can be combined with costs.",
    read: "A senior statistician's case for probabilities over labels.",
    related: ["logistic-regression", "imbalanced-calibration", "value-of-information"],
  });
  D({
    date: "2017-03-01", kind: "Blog post", title: "Damage caused by classification accuracy and other discontinuous improper accuracy scoring rules",
    authors: "Frank Harrell", source: "Statistical Thinking blog", url: "https://www.fharrell.com/post/class-damage/",
    score: [3, 4, 4], topics: ["Tabular ML", "Statistics"],
    summary: "Percentage correct is a poor way to judge a model: it can prefer a model that ignores useful inputs, and it jumps around as cases cross the cut-off. Measures that score the probabilities themselves, such as the Brier score or log loss, reward the model that is actually better informed.",
    why: "With rare events (stock-outs, fraud, failures), a useless model can look 99% accurate. This post explains what to use instead.",
    read: "Why 'accuracy' misleads, with worked examples.",
    related: ["imbalanced-calibration", "logistic-regression", "cross-validation"],
  });
  D({
    date: "2015-08-11", kind: "Blog post", title: "How a Kalman filter works, in pictures",
    authors: "Tim Babb", source: "Bzarg", url: "https://www.bzarg.com/p/how-a-kalman-filter-works-in-pictures/",
    score: [3, 3, 4], topics: ["Forecasting", "Statistics"],
    summary: "Builds the Kalman filter from pictures of overlapping bell curves: one for where a model says the system should be, one for what a noisy sensor measures. Combining them gives a sharper estimate than either, and the post derives the predict and update equations step by step.",
    why: "Exponential smoothing is a special case of the Kalman filter, so this is the best route to understanding both.",
    read: "The clearest visual derivation of the Kalman filter.",
    related: ["kalman-filter", "exponential-smoothing", "demand-sensing"],
  });

  // ---------------------------------------------------------------- Machine learning (tabular)
  D({
    date: "2012-06", kind: "Essay", title: "Understanding the bias-variance tradeoff",
    authors: "Scott Fortmann-Roe", source: "Personal site", url: "http://scott.fortmann-roe.com/docs/BiasVariance.html",
    score: [3, 3, 4], topics: ["Tabular ML", "Statistics"],
    summary: "A model's error has three parts: bias (it is too simple to capture the pattern), variance (it changes a lot with the particular sample) and noise you can't remove. As models get more flexible, bias falls and variance rises, so the best model sits in between. Averaging many models, as in bagging and random forests, cuts variance.",
    why: "The single most useful idea for choosing how complex a forecast or ML model should be.",
    read: "A short, illustrated explanation of the idea.",
    related: ["bias-variance", "regularisation", "random-forest"],
  });
  D({
    date: "2018-06-18", kind: "Interactive article", title: "A visual introduction to machine learning, part II: model tuning and the bias-variance tradeoff",
    authors: "R2D3 (Stephanie Yee, Tony Chu)", source: "r2d3.us", url: "http://www.r2d3.us/visual-intro-to-machine-learning-part-2/",
    score: [3, 3, 3], topics: ["Tabular ML"],
    summary: "An animated story that grows decision trees on small samples and shows them overfitting. Raising the minimum leaf size trades variance for bias, and the best tree is somewhere between a single split and a fully grown tree.",
    why: "One of the most admired visual explanations in ML, and the same style as the explainers on this site.",
    read: "Watching overfitting happen as you scroll.",
    related: ["decision-tree", "bias-variance", "hyperparameter-tuning"],
  });
  D({
    date: "2018", kind: "Tutorial", title: "How to explain gradient boosting",
    authors: "Terence Parr, Jeremy Howard", source: "explained.ai", url: "https://explained.ai/gradient-boosting/",
    score: [3, 3, 4], topics: ["Tabular ML", "Gradient boosting"],
    summary: "A three-part series that builds gradient boosting from scratch with small worked examples: each new tree fits what the previous trees got wrong. It covers squared-error and absolute-error versions and then shows why the method is really gradient descent on the predictions.",
    why: "Gradient-boosted trees (XGBoost, LightGBM) win most tabular and retail forecasting competitions. This is the clearest explanation of how they work.",
    read: "Worked numbers you can redo in a spreadsheet.",
    related: ["gradient-boosting", "gradient-descent", "decision-tree", "boosting-libraries"],
  });
  D({
    date: "2016", kind: "Tutorial", title: "Introduction to boosted trees",
    authors: "XGBoost developers", source: "XGBoost documentation", url: "https://xgboost.readthedocs.io/en/stable/tutorials/model.html",
    score: [3, 3, 4], topics: ["Tabular ML"],
    summary: "The official explanation of what XGBoost optimises: training error plus a penalty for complex trees, added one tree at a time. A second-order approximation lets the same algorithm handle any smooth loss, which is how it supports quantile and custom losses.",
    why: "Short and precise; it explains the settings (such as the penalty and tree depth) you will meet when tuning XGBoost.",
    read: "The maths behind the most-used tree booster, without padding.",
    related: ["gradient-boosting", "regularisation", "hyperparameter-tuning"],
  });
  D({
    date: "2018-03-26", kind: "Blog post", title: "Beware default random forest importances",
    authors: "Terence Parr, Kerem Turgutlu, Christopher Csiszar, Jeremy Howard", source: "explained.ai", url: "https://explained.ai/rf-importance/",
    score: [3, 4, 5], topics: ["Explainability", "Tabular ML"],
    summary: "The default feature importances in scikit-learn and R random forests are biased: in the authors' tests a column of random numbers ranked above real features. Permutation importance (shuffle one column and see how much worse the model gets) gives more reliable rankings.",
    why: "Feature-importance charts are often shown to managers as 'what drives demand'. This tells you when to distrust them.",
    read: "A practical warning with code to fix it.",
    related: ["random-forest", "shap", "feature-engineering"],
  });
  D({
    date: "2022-08-03", kind: "Forum thread", title: "Why do tree-based models still outperform deep learning on tabular data?",
    authors: "Hacker News discussion of Grinsztajn, Oyallon and Varoquaux (2022)", source: "Hacker News", url: "https://news.ycombinator.com/item?id=32333565",
    score: [3, 2, 3], votes: 315, topics: ["Tabular ML", "Deep learning"],
    summary: "A discussion of the paper that found tree ensembles still beat neural networks on typical business tables. Practitioners point out that trees need little feature preparation and cope with categories and skewed data, while others argue the paper's neural networks were not tuned as carefully as the trees.",
    why: "Shows how experienced people weigh a benchmark result, including the questions to ask about how fair the comparison was.",
    read: "Practitioners' reasons for reaching for trees first.",
    related: ["gradient-boosting", "random-forest", "neural-net"],
  });

  // ---------------------------------------------------------------- Deep learning
  D({
    date: "2015-08-27", kind: "Blog post", title: "Understanding LSTM networks",
    authors: "Christopher Olah", source: "colah's blog", url: "https://colah.github.io/posts/2015-08-Understanding-LSTMs/",
    score: [3, 3, 3], topics: ["Deep learning"],
    summary: "Explains, with simple diagrams, why ordinary recurrent networks forget things from many steps back and how an LSTM's 'cell state' and its forget, input and output gates let it keep information for longer. Ends with common variants such as the GRU.",
    why: "The standard explanation of LSTMs; nearly every course links to it.",
    read: "The gate-by-gate diagrams.",
    related: ["rnn-lstm", "neural-net"],
  });
  D({
    date: "2015-08-31", kind: "Blog post", title: "Calculus on computational graphs: backpropagation",
    authors: "Christopher Olah", source: "colah's blog", url: "https://colah.github.io/posts/2015-08-Backprop/",
    score: [2, 3, 3], topics: ["Deep learning"],
    summary: "Backpropagation is just the chain rule applied backwards through a graph of simple calculations. Going backwards gives the effect of every input on the error in one pass, which is why training huge networks is affordable.",
    why: "Makes the core training algorithm of every neural network feel obvious.",
    read: "A short, picture-based derivation of backprop.",
    related: ["neural-net", "gradient-descent"],
  });
  D({
    date: "2016-12-19", kind: "Blog post", title: "Yes you should understand backprop",
    authors: "Andrej Karpathy", source: "Medium", url: "https://karpathy.medium.com/yes-you-should-understand-backprop-e2f06eab496b",
    score: [2, 3, 4], topics: ["Deep learning"],
    summary: "Frameworks compute gradients for you, but the abstraction leaks: saturated sigmoids stop learning, 'dead' ReLU units never recover, and gradients explode in recurrent nets. Each example shows a bug you can only find if you understand what backprop is doing.",
    why: "A practical list of the ways neural network training fails without an error message.",
    read: "Debugging intuition, with real examples of silent bugs.",
    related: ["neural-net", "rnn-lstm", "gradient-descent"],
  });
  D({
    date: "2019-04-25", kind: "Blog post", title: "A recipe for training neural networks",
    authors: "Andrej Karpathy", source: "Personal blog", url: "https://karpathy.github.io/2019/04/25/recipe/",
    score: [3, 3, 5], topics: ["Deep learning"],
    summary: "Neural network training fails silently, so work slowly: look hard at the data first, build a full pipeline with a dumb baseline, make sure the model can memorise one small batch, then add regularisation, tune with random search and only at the end squeeze out gains with ensembles.",
    why: "The steps apply to any ML model, including forecasting models. It is one of the most-shared practical guides in the field.",
    read: "A step-by-step checklist for any modelling project.",
    related: ["neural-net", "hyperparameter-tuning", "case-ml-project"],
  });
  D({
    date: "2015-05-21", kind: "Blog post", title: "The unreasonable effectiveness of recurrent neural networks",
    authors: "Andrej Karpathy", source: "Personal blog", url: "https://karpathy.github.io/2015/05/21/rnn-effectiveness/",
    score: [2, 3, 2], topics: ["Deep learning"],
    summary: "Trains small recurrent networks to predict text one character at a time and shows them producing passable Shakespeare, Wikipedia pages, maths papers and computer code. Looking inside, single units learn to track things like whether the text is inside a quote.",
    why: "A famous early demonstration of what sequence models can learn, years before today's language models.",
    read: "The examples, and the look inside the network's units.",
    related: ["rnn-lstm", "llm-sampling-rag"],
  });
  D({
    date: "2016-01-19", kind: "Blog post", title: "An overview of gradient descent optimization algorithms",
    authors: "Sebastian Ruder", source: "ruder.io", url: "https://www.ruder.io/optimizing-gradient-descent/",
    score: [2, 3, 4], topics: ["Deep learning", "Optimization"],
    summary: "Walks through the family of methods used to train neural networks, from plain and mini-batch gradient descent to momentum, Adagrad, RMSprop and Adam, explaining what problem each one fixes. Ends with practical advice such as shuffling data and early stopping.",
    why: "The standard map of optimisers; it explains the settings you meet in any deep learning library.",
    read: "One page that explains what Adam actually does.",
    related: ["gradient-descent", "neural-net"],
  });
  D({
    date: "2017-04-04", kind: "Interactive article", title: "Why momentum really works",
    authors: "Gabriel Goh", source: "Distill", url: "https://distill.pub/2017/momentum/",
    score: [2, 4, 3], topics: ["Optimization", "Deep learning"],
    summary: "Interactive plots show why plain gradient descent zig-zags slowly down long, narrow valleys and how adding momentum (keeping some of the last step's direction) can make it far faster. The 'heavy ball rolling downhill' picture turns out to miss much of what is going on.",
    why: "A landmark of interactive explanation, and a deep look at the method behind most model training.",
    read: "The sliders: change the step size and momentum and watch convergence change.",
    related: ["gradient-descent", "simulated-annealing"],
  });
  D({
    date: "2017-11-07", kind: "Interactive article", title: "Feature visualization",
    authors: "Chris Olah, Alexander Mordvintsev, Ludwig Schubert", source: "Distill", url: "https://distill.pub/2017/feature-visualization/",
    score: [1, 3, 2], topics: ["Deep learning", "Explainability"],
    summary: "Shows what individual parts of an image-recognition network respond to by generating the images that excite them most. Doing this well needs tricks to avoid meaningless noise, and the article warns that single neurons aren't always the right thing to look at.",
    why: "The best-known look inside a convolutional network, and a careful lesson on the limits of explaining models.",
    read: "The gallery of what each layer has learned.",
    related: ["cnn", "shap"],
  });
  D({
    date: "2016-09-08", kind: "Interactive article", title: "Attention and augmented recurrent neural networks",
    authors: "Chris Olah, Shan Carter", source: "Distill", url: "https://distill.pub/2016/augmented-rnns/",
    score: [2, 3, 2], topics: ["Deep learning"],
    summary: "Surveys four ways to extend recurrent networks (external memory, attention, adaptive computation time and neural programmers) and shows that they all rely on attention: a soft, trainable way of deciding where to look.",
    why: "Written a year before the transformer, it explains the idea that transformers are built on.",
    read: "The animated diagrams of attention.",
    related: ["attention", "rnn-lstm", "transformer"],
  });
  D({
    date: "2018-06-24", kind: "Blog post", title: "Attention? Attention!",
    authors: "Lilian Weng", source: "Lil'Log", url: "https://lilianweng.github.io/posts/2018-06-24-attention/",
    score: [2, 3, 3], topics: ["Deep learning"],
    summary: "Starts from the problem attention was invented to fix (squeezing a whole sentence into one fixed-length vector for translation) and then catalogues the main kinds of attention, including the scaled dot-product self-attention used in transformers, with the formulas for each.",
    why: "A well-organised reference that many researchers use to look up the differences between attention types.",
    read: "A one-page tour of every attention variant, with equations.",
    related: ["attention", "transformer"],
  });
  D({
    date: "2018-06-27", kind: "Blog post", title: "The illustrated transformer",
    authors: "Jay Alammar", source: "Personal blog", url: "https://jalammar.github.io/illustrated-transformer/",
    score: [3, 3, 3], topics: ["Deep learning", "AI agents & LLMs"],
    summary: "Walks through the transformer from 'Attention is all you need' one picture at a time: the encoder and decoder stacks, queries, keys and values, multi-head attention, position encodings and how the output word is chosen.",
    why: "Probably the most-read explanation of the transformer; many courses link to it.",
    read: "The step-by-step pictures of self-attention.",
    related: ["transformer", "attention", "llm-sampling-rag"],
  });
  D({
    date: "2022", kind: "Tutorial", title: "The annotated transformer",
    authors: "Sasha Rush; 2022 update by Austin Huang, Suraj Subramanian, Jonathan Sum, Khalid Almubarak, Stella Biderman", source: "Harvard NLP", url: "https://nlp.seas.harvard.edu/annotated-transformer/",
    score: [2, 3, 3], topics: ["Deep learning"],
    summary: "The original transformer paper, with working PyTorch code for each part placed right under the sentence that describes it, ending with a small translation model you can train.",
    why: "The bridge from the paper's equations to code; ideal if you learn by running things.",
    read: "Seeing exactly how each line of the paper becomes code.",
    related: ["transformer", "attention"],
  });
  D({
    date: "2023-01-27", kind: "Blog post", title: "The transformer family, version 2.0",
    authors: "Lilian Weng", source: "Lil'Log", url: "https://lilianweng.github.io/posts/2023-01-27-the-transformer-family-v2/",
    score: [2, 3, 2], topics: ["Deep learning", "Foundation models"],
    summary: "A long survey of how the transformer has been changed since 2017: better ways of encoding position, ways to handle much longer inputs, cheaper forms of attention and models that adapt how much computing they use.",
    why: "Useful background for the time-series foundation models in the Recent list, which borrow many of these changes.",
    read: "A reference to dip into when a paper mentions RoPE, ALiBi or sparse attention.",
    related: ["transformer", "global-forecasting"],
  });

  // ---------------------------------------------------------------- LLMs and agents
  D({
    date: "2023-04-11", kind: "Blog post", title: "Building LLM applications for production",
    authors: "Chip Huyen", source: "Personal blog", url: "https://huyenchip.com/2023/04/11/llm-engineering.html",
    score: [3, 2, 5], topics: ["AI agents & LLMs"],
    summary: "It is easy to build a demo with a language model and hard to make it reliable. The post covers the practical problems: answers that change format, testing and versioning prompts, cost and speed, choosing between prompting and fine-tuning, and chaining steps and tools together.",
    why: "A level-headed checklist for anyone planning to put an AI assistant into a planning or reporting process.",
    read: "The list of what goes wrong after the demo.",
    related: ["llm-sampling-rag"],
  });
  D({
    date: "2023-06-23", kind: "Blog post", title: "LLM powered autonomous agents",
    authors: "Lilian Weng", source: "Lil'Log", url: "https://lilianweng.github.io/posts/2023-06-23-agent/",
    score: [3, 3, 3], topics: ["AI agents & LLMs"],
    summary: "Describes an AI agent as a language model plus three parts: planning (breaking a task into steps and reflecting on mistakes), memory (short-term context plus a searchable store) and tools (calling calculators, search or other software). Ends with the main limits, such as weak long-range planning.",
    why: "The most-cited overview of how AI agents are put together, and the vocabulary used in the agent papers in the Recent list.",
    read: "A clear map of agent components and their weak points.",
    related: ["llm-sampling-rag", "rl-ordering"],
  });
})();
