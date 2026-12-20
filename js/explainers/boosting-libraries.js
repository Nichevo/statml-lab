// LightGBM vs CatBoost vs XGBoost: how each grows trees, handles categories and missing values, and when to pick which.
Lab.register({
  id: "boosting-libraries",
  group: "Machine learning",
  title: "LightGBM vs CatBoost vs XGBoost",
  blurb: "All three are gradient-boosted trees, but they grow each tree differently, turn categories into splits differently and send missing values different ways. Watch the three growth rules carve up the same data, and work through the category and missing-value maths by hand.",
  lede: "XGBoost, LightGBM and CatBoost all run the same loop you met on the <a href=\"#gradient-boosting\">gradient boosting page</a>: fit a small tree to what the model still gets wrong, add a shrunken copy, repeat. The differences are in how each one builds a single tree. XGBoost grows level by level, LightGBM always splits the one leaf that helps most, and CatBoost uses the same question across a whole level. They also differ in how they turn a column like store or supplier into splits, and where they send rows with a missing value. Below, the three rules carve up the same sales data, and the worked tables show the category and missing-value calculations with numbers you can edit.",
  quiz: [
    ["With the same budget of 8 leaves, which library's first tree usually fits the training data best, and why?", "LightGBM. It spends every split on the leaf where it reduces error most, so it can go deep where the pattern is (a corner of the data) and leave flat regions alone. XGBoost's level-by-level growth spends splits on every branch at each depth, and CatBoost forces one question per level. Fitting training data best is not the same as forecasting best: LightGBM's freedom is also why it overfits small data, which is why num_leaves and min_data_in_leaf matter."],
    ["A CatBoost tree of depth 6 has 64 leaves. How many comparisons does it take to score one row, and why is that fast?", "Six. Every node on a level asks the same question, so the six answers form a 6-bit number, and that number is the index of the leaf in a 64-value table. No pointer-chasing through a tree, which is why CatBoost is very fast at prediction."],
    ["Store F has one sale of 90 in the training data. Why is replacing 'store F' with the store's average sales a problem?", "The average for store F is that one row's own target, 90. A tree that splits on the encoded column sees a perfect predictor in training, which it won't be on new data. This is target leakage. CatBoost's ordered statistics only use earlier rows in a random order, so F's single row gets the prior instead."],
    ["How does LightGBM find a good split of 30 stores into two groups without trying all 2³⁰ groupings?", "It sorts the stores by their average gradient (sum of gradients ÷ (rows + cat_smooth)) and then only tries the 29 cuts along that order. Fisher (1958) showed that for squared error the best two-group split is always one of those cuts. XGBoost's native categorical mode (version 1.6 and later) does the same."],
    ["XGBoost and LightGBM learn a 'default direction' for missing values. What does that mean, and what does CatBoost do instead?", "At every split they try sending the rows with a missing value left, then right, and keep whichever gives the larger gain, so missingness can carry information. CatBoost's default (nan_mode = Min) treats a missing value as smaller than every real value, so missing rows always go to the low side, and a split can still separate 'missing' from everything else."],
    ["When would you start with CatBoost rather than LightGBM?", "When many of your columns are categories (stores, products, suppliers, customer segments), especially with many levels or few rows per level, and when you want good results with little tuning. Start with LightGBM when the data is large and mostly numeric and training speed matters. Either way, compare them on the same time-based validation split."],
  ],
  diy: {
    intro: "This rebuilds the split scoring all three libraries use, then CatBoost's ordered encoding. Discount in A2:A301, temperature in B2:B301, sales in C2:C301, λ (L2 penalty) in H1.",
    steps: [
      ["Starting prediction: the average sales.", "D2: =AVERAGE($C$2:$C$301)"],
      ["Gradient for squared error: prediction minus actual. The hessian is 1 for every row, so H for a group is just its row count.", "E2: =D2-C2"],
      ["Try a split 'discount ≤ s' (s in G2). Sum the gradients and count the rows on each side.", "GL: =SUMIF($A$2:$A$301,\"<=\"&G2,$E$2:$E$301)   HL: =COUNTIF($A$2:$A$301,\"<=\"&G2)   GR: =SUM($E$2:$E$301)-GL   HR: =COUNT($A$2:$A$301)-HL"],
      ["Gain of the split (the same formula in XGBoost, LightGBM and CatBoost). Try several s on both columns and keep the largest.", "=0.5*(GL^2/(HL+$H$1)+GR^2/(HR+$H$1)-(GL+GR)^2/(HL+HR+$H$1))"],
      ["Value of each new leaf (before the learning rate).", "left: =-GL/(HL+$H$1)   right: =-GR/(HR+$H$1)"],
      ["Leaf-wise (LightGBM): find the best split inside each existing leaf, then split only the leaf with the largest gain. Level-wise (XGBoost): split every leaf at this depth. Symmetric (CatBoost): add up each candidate's gain across all leaves of the level and use the single best one everywhere.", ""],
      ["CatBoost ordered encoding. Put a random number in a helper column and sort the rows by it. With the store in J, sales in C and prior p in H2, prior weight a in H3, each row's encoding uses only rows above it.", "K2: =(SUMIF(J$1:J1,J2,C$1:C1)+$H$3*$H$2)/(COUNTIF(J$1:J1,J2)+$H$3)"],
      ["Naive encoding for comparison (leaks the row's own target into its feature).", "L2: =AVERAGEIF($J$2:$J$301,J2,$C$2:$C$301)"],
    ],
  },
  deeper: [
    ["Chen & Guestrin (2016), XGBoost: a scalable tree boosting system, KDD", "https://doi.org/10.1145/2939672.2939785", "the regularised gain formula and sparsity-aware (missing value) splits"],
    ["Ke, Meng, Finley et al. (2017), LightGBM: a highly efficient gradient boosting decision tree, NeurIPS", "https://papers.nips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html", "histograms, GOSS sampling and exclusive feature bundling"],
    ["Prokhorenkova, Gusev, Vorobev et al. (2018), CatBoost: unbiased boosting with categorical features, NeurIPS", "https://arxiv.org/abs/1706.09516", "target leakage, ordered target statistics and ordered boosting"],
    ["Dorogush, Ershov & Gulin (2018), CatBoost: gradient boosting with categorical features support", "https://arxiv.org/abs/1810.11363", "the engineering paper: symmetric trees, feature combinations, GPU"],
    ["Bentéjac, Csörgő & Martínez-Muñoz (2021), A comparative analysis of gradient boosting algorithms, Artificial Intelligence Review 54", "https://doi.org/10.1007/s10462-020-09896-5", "the three libraries compared on many datasets, with tuning"],
    ["Grinsztajn, Oyallon & Varoquaux (2022), Why do tree-based models still outperform deep learning on tabular data?", "https://arxiv.org/abs/2207.08815", "why boosted trees remain the default for tables"],
    ["LightGBM documentation: Features (leaf-wise growth, histograms, categorical splits)", "https://lightgbm.readthedocs.io/en/latest/Features.html", ""],
    ["XGBoost documentation: Categorical data", "https://xgboost.readthedocs.io/en/stable/tutorials/categorical.html", "one-hot vs partition splits, enable_categorical"],
    ["CatBoost documentation: Transforming categorical features to numerical features", "https://catboost.ai/docs/en/concepts/algorithm-main-stages_cat-to-numberic", "the ordered target statistic formula with its prior"],
    ["CatBoost documentation: Missing values processing", "https://catboost.ai/docs/en/concepts/algorithm-missing-values-processing", "nan_mode Min / Max / Forbidden"],
  ],
  glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="8" width="26" height="48" rx="2" stroke-opacity=".5"/><path d="M17 8 V56 M4 32 H30" stroke-opacity=".8"/><rect x="35" y="8" width="26" height="48" rx="2" stroke-opacity=".5"/><path d="M44 8 V56 M44 24 H61 M53 24 V56" stroke-width="2.5"/><rect x="66" y="8" width="26" height="48" rx="2" stroke-opacity=".5"/><path d="M79 8 V56 M66 30 H92" stroke-opacity=".8"/></svg>`,

  mount(root) {
    const { Plot, fmt, css, watch, rng } = Lab;
    const X1 = [0, 40], X2 = [0, 35], NTEST = 1000, R = 200, BINS = 32;
    const truth = (a, t) => 40 + 0.6 * a + 8 * Math.sin(t / 4) + (a > 22 && t > 20 ? 25 : 0);
    const NAMES = ["XGBoost", "LightGBM", "CatBoost"], POL = ["depth", "leaf", "sym"];
    const RULE = ["level by level", "best leaf first", "same split per level"];
    const h4 = (t) => `<h4 style="margin:0 0 6px;font:600 .72rem/1 var(--font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--muted)">${t}</h4>`;
    const two = (a, b) => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:14px">${a}${b}</div>`;
    const key = (c, t, dash) => `<span style="display:inline-flex;align-items:center;gap:6px;margin-right:14px"><svg width="22" height="8"><path d="M1 4 H21" stroke="${c}" stroke-width="2.5" ${dash ? `stroke-dasharray="${dash}"` : ""}/></svg>${t}</span>`;
    const inp = 'style="width:4.6em;font:inherit;text-align:right;padding:2px 4px;border:1px solid var(--line);border-radius:5px;background:var(--surface);color:var(--ink)"';
    const code = Lab.code.block({
      py: `import pandas as pd
import xgboost as xgb
import lightgbm as lgb
from catboost import CatBoostRegressor
from sklearn.metrics import mean_absolute_error

df = pd.read_csv("sales.csv", parse_dates=["date"])
cats = ["store", "product", "promo_type"]
for c in cats:
    df[c] = df[c].astype("category")
features = cats + ["price", "discount", "temperature", "lag_7", "lag_28"]

# time-based split: train, validation (for early stopping), test (for the comparison)
tr = df[df.date < "2026-04-01"]
va = df[(df.date >= "2026-04-01") & (df.date < "2026-07-01")]
te = df[df.date >= "2026-07-01"]
Xtr, Xva, Xte = tr[features], va[features], te[features]

# XGBoost: level-by-level trees; native categoricals need enable_categorical
m_xgb = xgb.XGBRegressor(n_estimators=5000, learning_rate=0.05, max_depth=6,
                         tree_method="hist", enable_categorical=True, max_cat_to_onehot=4,
                         subsample=0.8, colsample_bytree=0.8, reg_lambda=1.0,
                         early_stopping_rounds=200)
m_xgb.fit(Xtr, tr.sales, eval_set=[(Xva, va.sales)], verbose=False)

# LightGBM: best-leaf-first trees; pandas 'category' columns are used as categoricals
m_lgb = lgb.LGBMRegressor(n_estimators=5000, learning_rate=0.05, num_leaves=63,
                          min_child_samples=20, subsample=0.8, subsample_freq=1,
                          colsample_bytree=0.8, reg_lambda=1.0, verbose=-1)
m_lgb.fit(Xtr, tr.sales, eval_set=[(Xva, va.sales)],
          callbacks=[lgb.early_stopping(200, verbose=False)])

# CatBoost: symmetric trees; ordered target statistics for the category columns
to_str = lambda X: X.astype({c: str for c in cats})
m_cat = CatBoostRegressor(iterations=5000, learning_rate=0.05, depth=6, l2_leaf_reg=3,
                          cat_features=cats, early_stopping_rounds=200, verbose=False)
m_cat.fit(to_str(Xtr), tr.sales, eval_set=(to_str(Xva), va.sales))

for name, pred in [("XGBoost", m_xgb.predict(Xte)),
                   ("LightGBM", m_lgb.predict(Xte)),
                   ("CatBoost", m_cat.predict(to_str(Xte)))]:
    print(f"{name:9s} test MAE {mean_absolute_error(te.sales, pred):.2f}")`,
      r: `library(xgboost)    # CRAN
library(lightgbm)   # CRAN
library(catboost)   # not on CRAN: install from the CatBoost GitHub releases

df <- read.csv("sales.csv", stringsAsFactors = TRUE)
df$date <- as.Date(df$date)
cats <- c("store", "product", "promo_type")
nums <- c("price", "discount", "temperature", "lag_7", "lag_28")
tr <- subset(df, date <  as.Date("2026-04-01"))
va <- subset(df, date >= as.Date("2026-04-01") & date < as.Date("2026-07-01"))
te <- subset(df, date >= as.Date("2026-07-01"))

# category codes as integers for xgboost / lightgbm matrices
codes <- function(d) { m <- d[, c(cats, nums)]; for (c in cats) m[[c]] <- as.integer(m[[c]]) - 1L; as.matrix(m) }

# XGBoost (level by level). Categories as codes here; one-hot with model.matrix also works.
dtr <- xgb.DMatrix(codes(tr), label = tr$sales); dva <- xgb.DMatrix(codes(va), label = va$sales)
m_xgb <- xgb.train(params = list(objective = "reg:squarederror", eta = 0.05, max_depth = 6,
                                 subsample = 0.8, colsample_bytree = 0.8, lambda = 1),
                   data = dtr, nrounds = 5000, evals = list(valid = dva),   # 'watchlist' in xgboost < 3.0
                   early_stopping_rounds = 200, verbose = 0)

# LightGBM (best leaf first), with native categorical splits
ltr <- lgb.Dataset(codes(tr), label = tr$sales, categorical_feature = cats)
lva <- lgb.Dataset.create.valid(ltr, codes(va), label = va$sales)
m_lgb <- lgb.train(params = list(objective = "regression", learning_rate = 0.05, num_leaves = 63,
                                 min_data_in_leaf = 20, bagging_fraction = 0.8, bagging_freq = 1,
                                 feature_fraction = 0.8, lambda_l2 = 1, verbose = -1),
                   data = ltr, nrounds = 5000, valids = list(valid = lva), early_stopping_rounds = 200)

# CatBoost (symmetric trees, ordered target statistics); factor columns are categorical
pool <- function(d) catboost.load_pool(d[, c(cats, nums)], label = d$sales)
m_cat <- catboost.train(pool(tr), pool(va),
                        params = list(loss_function = "RMSE", iterations = 5000, learning_rate = 0.05,
                                      depth = 6, l2_leaf_reg = 3, od_type = "Iter", od_wait = 200,
                                      logging_level = "Silent"))

mae <- function(p) mean(abs(te$sales - p))
c(XGBoost  = mae(predict(m_xgb, xgb.DMatrix(codes(te)))),
  LightGBM = mae(predict(m_lgb, codes(te))),
  CatBoost = mae(catboost.predict(m_cat, pool(te))))`,
      xl: `' Gradients (squared error): prediction minus actual, in E2:E301
E2:  =D2-C2
' Split "discount <= s" (s in G2), lambda in H1
GL:  =SUMIF($A$2:$A$301,"<="&G2,$E$2:$E$301)
HL:  =COUNTIF($A$2:$A$301,"<="&G2)
GR:  =SUM($E$2:$E$301)-GL
HR:  =COUNT($A$2:$A$301)-HL
Gain: =0.5*(GL^2/(HL+$H$1)+GR^2/(HR+$H$1)-(GL+GR)^2/(HL+HR+$H$1))
Leaf: =-GL/(HL+$H$1)
' CatBoost ordered encoding, rows sorted by a random helper column;
' store in J, prior in H2, prior weight in H3
K2:  =(SUMIF(J$1:J1,J2,C$1:C1)+$H$3*$H$2)/(COUNTIF(J$1:J1,J2)+$H$3)
' LightGBM category order: sort stores by this ratio (cat_smooth in H4)
=SUMIF($J$2:$J$301,"B",$E$2:$E$301)/(COUNTIF($J$2:$J$301,"B")+$H$4)`,
    }, { note: "The same sales table fitted with all three libraries on one time-based split, so the comparison is fair. Swap in your own columns." });

    root.innerHTML = Lab.page(this, {
      figure: `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:12px">
          ${NAMES.map((n, i) => `<figure class="plot" style="margin:0"><div style="padding:4px 6px 0">${h4(`${n}: ${RULE[i]}`)}</div><canvas id="t${i}" aria-label="${n} first tree partition"></canvas><figcaption id="t${i}Cap"></figcaption></figure>`).join("")}
        </div>
        <p class="hint" style="margin:6px 2px 12px">Each map is the first tree, fitted to the gap between actual sales and the average. Blue regions: the tree pushes sales up; orange: down; stronger colour, bigger push. Numbers on the lines give the order of the splits (for CatBoost, the level). The ring is the example day.</p>
        ${two(`<figure class="plot" style="margin:0"><div style="padding:4px 6px 0">${h4("Test error as trees are added")}</div><canvas id="ge" aria-label="Test error against number of trees for each library"></canvas><div id="geKey" style="padding:0 8px;font-size:.82rem;color:var(--muted)"></div><figcaption id="geCap"></figcaption></figure>`,
          `<div class="plot" style="padding:14px">${h4("Worked out: the first two steps")}<div id="work" style="font:.78rem/1.75 var(--font-mono);overflow-x:auto"></div></div>`)}
        <div class="plot" style="padding:14px;margin-top:14px">${h4("Worked out: scoring the example day with each first tree")}<div id="path" style="font:.78rem/1.75 var(--font-mono);overflow-x:auto"></div></div>`,
      panel: `
        <p class="hint" style="margin:0">Daily sales against discount and temperature. There is a jump when the discount is over 22% <i>and</i> it is warmer than 20°C, a corner of the data.</p>
        <div class="ctrl"><label for="lv">Leaves per tree <output id="lvV"></output></label><input type="range" id="lv" min="1" max="4" step="1" value="3"></div>
        <div class="ctrl"><label for="lam">L2 penalty λ <output id="lamV"></output></label><input type="range" id="lam" min="0" max="30" step="1" value="1"></div>
        <div class="ctrl"><label for="ml">Minimum rows per leaf <output id="mlV"></output></label><input type="range" id="ml" min="1" max="40" step="1" value="5"></div>
        <div class="ctrl"><label for="lr">Learning rate <output id="lrV"></output></label><input type="range" id="lr" min="0.05" max="0.5" step="0.05" value="0.1"></div>
        <div class="ctrl"><label for="n">Training days <output id="nV"></output></label><input type="range" id="n" min="60" max="800" step="20" value="300"></div>
        <div class="ctrl"><label for="noise">Noise <output id="noiseV"></output></label><input type="range" id="noise" min="1" max="12" step="1" value="5"></div>
        <div class="ctrl"><label for="qa">Example day: discount <output id="qaV"></output></label><input type="range" id="qa" min="0" max="40" step="1" value="30"></div>
        <div class="ctrl"><label for="qt">Example day: temperature <output id="qtV"></output></label><input type="range" id="qt" min="0" max="35" step="1" value="26"></div>
        <div class="readouts" id="ro"></div>
        <div class="btns"><button class="btn" id="resim" type="button">New data</button><button class="btn" id="reset" type="button">Reset</button></div>`,
      notes: `
        <section>
          <h2>What is the same in all three</h2>
          <p>All three fit trees to the gradient of the loss, as on the <a href="#gradient-boosting">gradient boosting page</a>. They also share one way of scoring a split. For each row, g is the gradient (for squared error, prediction − actual) and h the hessian (1 for squared error). Add them up on each side of a candidate split:</p>
          <div class="eq">gain = ½ [ G<sub>L</sub>² ⁄ (H<sub>L</sub>+λ) + G<sub>R</sub>² ⁄ (H<sub>R</sub>+λ) − G² ⁄ (H+λ) ] &nbsp;&nbsp; leaf value w = −G ⁄ (H+λ)</div>
          <p>λ is the L2 penalty (XGBoost <code>reg_lambda</code>, LightGBM <code>lambda_l2</code>, CatBoost <code>l2_leaf_reg</code>). It pulls small leaves towards zero, so a leaf with 3 rows can't claim a big correction. All three also bin each numeric column into a few hundred buckets (histograms) before searching, so a split search costs the number of buckets, not the number of rows. XGBoost made this its default (<code>tree_method="hist"</code>) in version 2.0.</p>
        </section>
        <section>
          <h2>Difference 1: how a tree grows</h2>
          <ul>
            <li><b>XGBoost, level by level</b> (<code>grow_policy="depthwise"</code>, the default). Every leaf at the current depth gets split before going deeper. You control size with <code>max_depth</code> (default 6). Balanced trees that rarely overreach, but splits get spent on branches that didn't need them.</li>
            <li><b>LightGBM, best leaf first</b>. It keeps a list of leaves and always splits the one with the largest gain, wherever it is. You control size with <code>num_leaves</code> (default 31), plus <code>max_depth</code> and <code>min_data_in_leaf</code> (default 20) as brakes. For the same number of leaves it reduces training error most. On small data that greed is how it overfits. XGBoost can do the same with <code>grow_policy="lossguide"</code>.</li>
            <li><b>CatBoost, the same split across a level</b> (symmetric or "oblivious" trees, the default <code>grow_policy="SymmetricTree"</code>, <code>depth</code> default 6). At each level it picks the one question that has the most total gain over all the current leaves, and asks it everywhere. Each tree is cruder, which acts as regularisation. Scoring a row is just <code>depth</code> yes/no answers read as a binary number. CatBoost also offers <code>Depthwise</code> and <code>Lossguide</code>.</li>
          </ul>
          <p>Slide <b>Leaves per tree</b> to 4 and then 16 and watch the maps. LightGBM chases the high-sales corner, XGBoost splits evenly, and CatBoost draws full-width lines. With few training days or little noise, see which library's test error curve wins. There's no fixed winner; it depends on the data.</p>
        </section>
        <section>
          <h2>Difference 2: category columns</h2>
          <p>Store, product, supplier or promo type can't be compared with ≤. The three libraries do different things with them. Edit the sales below (or reshuffle CatBoost's random order) and watch each method's numbers.</p>
          <div class="plot" style="padding:14px">
            <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:end;margin-bottom:10px">
              <div class="ctrl" style="min-width:200px;margin:0"><label for="ca">CatBoost prior weight a <output id="caV"></output></label><input type="range" id="ca" min="0" max="5" step="0.5" value="1"></div>
              <div class="ctrl" style="min-width:200px;margin:0"><label for="cs">LightGBM cat_smooth <output id="csV"></output></label><input type="range" id="cs" min="0" max="20" step="1" value="1"></div>
              <div class="btns" style="margin:0"><button class="btn" id="cshuf" type="button">Shuffle CatBoost's row order</button><button class="btn" id="creset" type="button">Reset sales</button></div>
            </div>
            <div style="overflow-x:auto">${h4("Rows, in CatBoost's random order")}<table class="ia-table" id="ctab"></table></div>
            <div style="overflow-x:auto;margin-top:16px">${h4("Splitting stores into two groups")}<table class="ia-table" id="cstab"></table><div id="cwork" style="font:.78rem/1.7 var(--font-mono);margin-top:10px"></div></div>
          </div>
          <ul>
            <li><b>One-hot</b> (XGBoost without <code>enable_categorical</code>, and all three for columns with very few levels): one yes/no column per store, so a split can only say "store B vs everyone else".</li>
            <li><b>Sorted partition</b> (LightGBM, and XGBoost 1.6+ with <code>enable_categorical=True</code>): sort the stores by average gradient, then try only the cuts along that order. Fisher (1958) showed the best two-group split is one of them. It is powerful, but with many small stores it can find groupings that are just noise. <code>cat_smooth</code> (default 10), <code>min_data_per_group</code> and <code>max_cat_to_onehot</code> (default 4) are the brakes.</li>
            <li><b>Ordered target statistics</b> (CatBoost): replace the store by a number, its average sales, but for each row computed only from rows <i>earlier</i> in a random order, blended with a prior: (sum of earlier same-store sales + a × prior) ÷ (earlier same-store rows + a). The naive version (each store's full average) puts each row's own answer inside its feature. Look at store F, which has a single row. CatBoost also builds combinations such as store × promo type automatically.</li>
          </ul>
        </section>
        <section>
          <h2>Difference 3: missing values</h2>
          <p>Below, "days since last promotion" is blank for some products (say, new products that have never had a promotion). Blank means missing; type in or delete values.</p>
          <div class="plot" style="padding:14px">
            ${two(`<div style="overflow-x:auto">${h4("Data (blank = missing)")}<table class="ia-table" id="mtab"></table></div>`,
              `<div style="overflow-x:auto">${h4("Every split, with missing rows sent each way")}<table class="ia-table" id="mstab"></table><div id="mwork" style="font:.78rem/1.7 var(--font-mono);margin-top:10px"></div></div>`)}
          </div>
          <ul>
            <li><b>XGBoost and LightGBM</b> learn a default direction at every split: they score the split with the missing rows on the left, then on the right, and keep the better. If missing means something (new product, sensor off), the model can use it. LightGBM's <code>zero_as_missing</code> also treats zeros as missing, which matters for sparse data.</li>
            <li><b>CatBoost</b> by default (<code>nan_mode="Min"</code>) treats missing as smaller than every real value. Missing rows always fall on the low side, but a split between "missing" and everything else is still possible. <code>"Max"</code> puts them on the high side, and <code>"Forbidden"</code> raises an error.</li>
            <li>None of them needs you to fill the gaps first. Filling with an average can hide a useful signal: in a retail comparison on this site's Research page, filling gaps with a neural imputer made LightGBM much worse.</li>
          </ul>
        </section>
        <section>
          <h2>Difference 4: speed</h2>
          <p>All three are fast enough for most planning data. On very large data the differences come from these tricks:</p>
          <ul>
            <li><b>LightGBM: GOSS and feature bundling.</b> Gradient-based one-side sampling keeps the rows with the largest gradients and samples the rest. Example: 100,000 rows, keep the top 20% by |g| (20,000 rows), sample 10% of the other 80,000 (8,000 rows), and weight those 8,000 by (1 − 0.2) ÷ 0.1 = 8 so the sums stay unbiased. Each split search then reads 28,000 rows instead of 100,000. In LightGBM 4 it is <code>data_sample_strategy="goss"</code>; the default is ordinary row sampling. Exclusive feature bundling merges sparse columns that are never non-zero together, such as one-hot columns, into one.</li>
            <li><b>XGBoost: hist and GPUs.</b> With <code>tree_method="hist"</code> its training speed is usually close to LightGBM's. Its GPU support (<code>device="cuda"</code>) is mature and handles very large data.</li>
            <li><b>CatBoost: fast prediction, slower training with categories.</b> Symmetric trees make scoring very quick, which matters in a live system scoring millions of rows. Ordered statistics and feature combinations make training slower when there are many category columns. Its GPU mode is strong.</li>
          </ul>
          <p>In Bentéjac et al.'s comparison across many datasets, CatBoost was most accurate on average and LightGBM fastest, with XGBoost second on both. The accuracy differences were small. Tuning and features usually matter more than which of the three you pick.</p>
        </section>
        <section>
          <h2>When to pick which</h2>
          <div style="overflow-x:auto"><table class="ia-table" style="font-family:inherit">
            <tr><th style="text-align:left">Situation</th><th style="text-align:left">Start with</th><th style="text-align:left">Why</th></tr>
            ${[
              ["Large data, mostly numeric, many SKUs × days (M5-style global forecasting)", "LightGBM", "fastest to train and tune; the usual choice of top M5 teams"],
              ["Many category columns (store, product, supplier, region), some with many levels", "CatBoost", "ordered statistics avoid leakage; little tuning needed"],
              ["Small data (a few thousand rows) and little time to tune", "CatBoost", "symmetric trees and good defaults overfit less"],
              ["Very large data on GPUs, or a cluster (Spark, Dask)", "XGBoost", "most mature distributed and GPU training"],
              ["Need monotone constraints (price up → demand down), custom losses, quantiles", "any", "all three support these; check the parameter names below"],
              ["Must score millions of rows quickly in production", "CatBoost", "symmetric trees score with a few comparisons and a table lookup"],
              ["You want the best possible accuracy", "try all three", "tune each, compare on the same time-based split, and consider averaging them"],
            ].map(([a, b, c]) => `<tr><td style="text-align:left;white-space:normal;font-family:inherit">${a}</td><td style="text-align:left;font-family:inherit"><b>${b}</b></td><td style="text-align:left;white-space:normal;font-family:inherit">${c}</td></tr>`).join("")}
          </table></div>
        </section>
        <section>
          <h2>The same setting under three names</h2>
          <div style="overflow-x:auto"><table class="ia-table">
            <tr><th style="text-align:left">Setting</th><th style="text-align:left">XGBoost</th><th style="text-align:left">LightGBM</th><th style="text-align:left">CatBoost</th></tr>
            ${[
              ["Learning rate", "learning_rate / eta (0.3)", "learning_rate (0.1)", "learning_rate (picked automatically)"],
              ["Number of trees", "n_estimators", "n_estimators / num_iterations (100)", "iterations (1000)"],
              ["Tree size", "max_depth (6)", "num_leaves (31), max_depth (no limit)", "depth (6)"],
              ["Growth rule", "grow_policy depthwise / lossguide", "always leaf-wise", "grow_policy SymmetricTree / Depthwise / Lossguide"],
              ["L2 penalty λ", "reg_lambda (1)", "lambda_l2 (0)", "l2_leaf_reg (3)"],
              ["Smallest leaf", "min_child_weight (1, a hessian sum)", "min_data_in_leaf (20)", "min_data_in_leaf (non-symmetric trees only)"],
              ["Row sampling", "subsample", "bagging_fraction + bagging_freq, or GOSS", "subsample, bagging_temperature"],
              ["Column sampling", "colsample_bytree", "feature_fraction", "rsm"],
              ["Categories", "enable_categorical=True + category dtype", "categorical_feature, category dtype", "cat_features"],
              ["Missing values", "learned direction (automatic)", "learned direction; zero_as_missing", "nan_mode (Min)"],
              ["Early stopping", "early_stopping_rounds", "early_stopping callback", "early_stopping_rounds / od_wait"],
            ].map((r) => `<tr>${r.map((c, j) => `<td style="text-align:left;white-space:normal${j ? "" : ";font-family:inherit"}">${j ? c : `<b>${c}</b>`}</td>`).join("")}</tr>`).join("")}
          </table></div>
          <p class="hint">Defaults in brackets are for the main Python interfaces as of late 2026; check your installed version's documentation.</p>
        </section>
        <section>
          <h2>The three side by side in code</h2>
          ${code}
        </section>
        <section>
          <h2>Try this</h2>
          <ol>
            <li>Leaves per tree 2: all three maps are identical, because the first split is the same best split for everyone.</li>
            <li>Leaves 4: compare the worked steps. XGBoost splits both halves, LightGBM spends its second split where the gain is largest, CatBoost asks one shared question.</li>
            <li>Training days 60, minimum rows per leaf 1, leaves 16: LightGBM's error curve often bottoms out early and rises; raise λ or the minimum rows per leaf and watch it recover.</li>
            <li>In the store table, set store F's sales to 200. The naive encoding of F jumps to 200; CatBoost's ordered value for that row stays at the prior.</li>
            <li>In the missing-value table, make the blank rows' sales low. The learned direction flips from right to left.</li>
          </ol>
          <p>Related: <a href="#gradient-boosting">gradient boosting step by step</a>, <a href="#hyperparameter-tuning">tuning</a>, <a href="#global-forecasting">global ML forecasting</a>, <a href="#feature-engineering">feature engineering and leakage</a>, <a href="#dummies-interactions">dummy variables</a>, <a href="#missing-data">missing data</a>, <a href="#shap">SHAP values</a>, <a href="#model-zoo">model comparison</a>.</p>
        </section>`,
    });

    const $ = (s) => root.querySelector(s);

    // ---------------- tree growing (squared error: g = pred − y, h = 1)
    function edgesFor(col) {
      const s = col.slice().sort((a, b) => a - b), e = [];
      for (let b = 1; b < BINS; b++) { const v = s[Math.floor((b / BINS) * (s.length - 1))]; if (!e.length || v > e[e.length - 1]) e.push(v); }
      return e;
    }
    const binOf = (v, e) => { let lo = 0, hi = e.length; while (lo < hi) { const m = (lo + hi) >> 1; if (v <= e[m]) hi = m; else lo = m + 1; } return lo; };
    const sc = (G, H, lam) => (H + lam > 0 ? (G * G) / (H + lam) : 0);

    function grower(D, g, lam, minLeaf) {
      const E = D.edges, B = D.bins;
      const hist = (idx, f) => { const nb = E[f].length + 1, G = new Float64Array(nb), H = new Float64Array(nb); for (const i of idx) { const b = B[i][f]; G[b] += g[i]; H[b] += 1; } return { G, H }; };
      const node = (idx, box, depth) => { let G = 0; for (const i of idx) G += g[i]; return { idx, box, depth, G, H: idx.length }; };
      function best(nd) {
        if (nd.best !== undefined) return nd.best;
        let b = null;
        for (let f = 0; f < 2; f++) {
          const { G, H } = hist(nd.idx, f); let gl = 0, hl = 0;
          for (let k = 0; k < G.length - 1; k++) {
            gl += G[k]; hl += H[k]; const hr = nd.H - hl;
            if (hl < minLeaf || hr < minLeaf) continue;
            const gain = 0.5 * (sc(gl, hl, lam) + sc(nd.G - gl, hr, lam) - sc(nd.G, nd.H, lam));
            if (!b || gain > b.gain) b = { f, k, t: E[f][k], gain, GL: gl, HL: hl, GR: nd.G - gl, HR: hr };
          }
        }
        return (nd.best = b && b.gain > 1e-9 ? b : null);
      }
      function split(nd, f, k, order) {
        const t = E[f][k], L = [], Rr = [];
        for (const i of nd.idx) (B[i][f] <= k ? L : Rr).push(i);
        const bl = nd.box.slice(), br = nd.box.slice();
        bl[2 * f + 1] = t; br[2 * f] = t;
        Object.assign(nd, { f, k, t, order, left: node(L, bl, nd.depth + 1), right: node(Rr, br, nd.depth + 1) });
      }
      const box0 = [X1[0], X1[1], X2[0], X2[1]];
      return {
        depth(Dp) {
          const r = node(D.all, box0, 0); let q = [r];
          for (let d = 0; d < Dp; d++) { const nx = []; for (const nd of q) { const b = best(nd); if (b) { split(nd, b.f, b.k, d + 1); nx.push(nd.left, nd.right); } } q = nx; }
          return { root: r };
        },
        leaf(L) {
          const r = node(D.all, box0, 0), leaves = [r]; let order = 0;
          while (leaves.length < L) {
            let bi = -1, bg = 0;
            leaves.forEach((nd, i) => { const b = best(nd); if (b && b.gain > bg) { bg = b.gain; bi = i; } });
            if (bi < 0) break;
            const nd = leaves[bi], b = best(nd); split(nd, b.f, b.k, ++order);
            leaves.splice(bi, 1, nd.left, nd.right);
          }
          return { root: r };
        },
        sym(Dp) {
          const r = node(D.all, box0, 0); let q = [r]; const levels = [];
          for (let d = 0; d < Dp; d++) {
            let b = null;
            const hs = q.map((nd) => [hist(nd.idx, 0), hist(nd.idx, 1)]);
            for (let f = 0; f < 2; f++) {
              const nb = E[f].length + 1, tot = new Float64Array(nb - 1);
              q.forEach((nd, j) => { const { G, H } = hs[j][f]; let gl = 0, hl = 0; for (let k = 0; k < nb - 1; k++) { gl += G[k]; hl += H[k]; tot[k] += 0.5 * (sc(gl, hl, lam) + sc(nd.G - gl, nd.H - hl, lam) - sc(nd.G, nd.H, lam)); } });
              for (let k = 0; k < nb - 1; k++) if (!b || tot[k] > b.gain) b = { f, k, t: E[f][k], gain: tot[k] };
            }
            if (!b || b.gain <= 1e-9) break;
            levels.push(b); const nx = [];
            for (const nd of q) { split(nd, b.f, b.k, d + 1); nx.push(nd.left, nd.right); }
            q = nx;
          }
          return { root: r, levels };
        },
        best,
      };
    }
    const leafOf = (nd, x) => { while (nd.left) nd = x[nd.f] <= nd.t ? nd.left : nd.right; return nd; };
    const w = (nd, lam) => -nd.G / (nd.H + lam);
    const leaves = (nd, out = []) => { if (nd.left) { leaves(nd.left, out); leaves(nd.right, out); } else out.push(nd); return out; };

    // ---------------- data and fitting
    let seed = 3, D = null, M = null;
    function genData() {
      const n = +$("#n").value, sd = +$("#noise").value, r = rng(seed * 31 + 7), rt = rng(9090);
      const mk = (k, gen) => { const X = [], y = []; for (let i = 0; i < k; i++) { const a = X1[1] * gen(), t = X2[1] * gen(); X.push([a, t]); y.push(truth(a, t) + sd * gen.normal()); } return { X, y }; };
      const tr = mk(n, r), te = mk(NTEST, rt);
      const edges = [0, 1].map((f) => edgesFor(tr.X.map((x) => x[f])));
      D = { ...tr, te, sd, edges, bins: tr.X.map((x) => x.map((v, f) => binOf(v, edges[f]))), all: tr.X.map((_, i) => i) };
    }
    function fit() {
      const Dp = +$("#lv").value, L = 2 ** Dp, lam = +$("#lam").value, minLeaf = +$("#ml").value, lr = +$("#lr").value, n = D.y.length;
      const base = D.y.reduce((s, v) => s + v, 0) / n;
      const res = POL.map((p) => {
        const pr = new Float64Array(n).fill(base), pt = new Float64Array(NTEST).fill(base), err = [];
        const mse = () => D.te.y.reduce((s, y, i) => s + (y - pt[i]) ** 2, 0) / NTEST;
        err.push(mse()); let first = null;
        for (let t = 0; t < R; t++) {
          const g = new Float64Array(n); for (let i = 0; i < n; i++) g[i] = pr[i] - D.y[i];
          const gr = grower(D, g, lam, minLeaf), tree = p === "depth" ? gr.depth(Dp) : p === "leaf" ? gr.leaf(L) : gr.sym(Dp);
          if (!t) first = { ...tree, gr, g };
          for (let i = 0; i < n; i++) pr[i] += lr * w(leafOf(tree.root, D.X[i]), lam);
          for (let i = 0; i < NTEST; i++) pt[i] += lr * w(leafOf(tree.root, D.te.X[i]), lam);
          err.push(mse());
        }
        const best = err.indexOf(Math.min(...err));
        return { first, err, best };
      });
      M = { res, base, lam, lr, Dp, L, minLeaf };
    }

    // ---------------- drawing
    const plots = [0, 1, 2].map((i) => new Plot($(`#t${i}`), { x: X1, y: X2, pad: { l: 40, b: 36, r: 8, t: 22 } }));
    const pe = new Plot($("#ge"), { x: [0, R], pad: { l: 50, b: 38 } });
    const ECOL = () => [css("--violet"), css("--good"), css("--ink")], EDASH = [null, [8, 4], [2, 3]], EDASH_S = ["", "8 4", "2 3"];
    function drawTree(i) {
      const p = plots[i], tr = M.res[i].first, lam = M.lam, g = p.ctx;
      p.resize(); p.clear();
      const ls = leaves(tr.root), mx = Math.max(1e-9, ...ls.map((l) => Math.abs(w(l, lam))));
      for (const l of ls) {
        const v = w(l, lam), [a0, a1, t0, t1] = l.box;
        g.globalAlpha = 0.06 + 0.36 * Math.abs(v) / mx; g.fillStyle = css(v >= 0 ? "--accent" : "--warm");
        g.fillRect(p.sx(a0), p.sy(t1), p.sx(a1) - p.sx(a0), p.sy(t0) - p.sy(t1));
      }
      g.globalAlpha = 1;
      p.axes({ xLabel: "discount (%)", yLabel: "temperature (°C)", yFormat: (v) => fmt(v, 0), xFormat: (v) => fmt(v, 0) });
      D.X.forEach((x) => p.dot(x[0], x[1], 1.6, css("--muted")));
      const labels = [];
      (function walk(nd) {
        if (!nd.left) return;
        const [a0, a1, t0, t1] = nd.box;
        if (nd.f === 0) { p.path([nd.t, nd.t], [t0, t1], css("--ink"), 1.6); labels.push([nd.t, (t0 + t1) / 2, nd.order]); }
        else { p.path([a0, a1], [nd.t, nd.t], css("--ink"), 1.6); labels.push([(a0 + a1) / 2, nd.t, nd.order]); }
        walk(nd.left); walk(nd.right);
      })(tr.root);
      g.font = "600 10px " + css("--font-mono"); g.textAlign = "center"; g.textBaseline = "middle";
      const seen = new Set();
      for (const [x, y, o] of labels) {
        if (i === 2 && seen.has(o)) continue; seen.add(o);
        const X = p.sx(x), Y = p.sy(y);
        g.beginPath(); g.arc(X, Y, 8, 0, Math.PI * 2); g.fillStyle = css("--surface"); g.fill(); g.strokeStyle = css("--ink"); g.lineWidth = 1; g.stroke();
        g.fillStyle = css("--ink"); g.fillText(String(o), X, Y + 0.5);
      }
      const q = [+$("#qa").value, +$("#qt").value];
      p.dot(q[0], q[1], 6, null, css("--ink")); p.dot(q[0], q[1], 2, css("--ink"));
      const sse0 = M.res[i].first.g.reduce((s, v) => s + v * v, 0);
      const sse1 = D.X.reduce((s, x, j) => { const r = -M.res[i].first.g[j] - w(leafOf(tr.root, x), lam); return s + r * r; }, 0);
      $(`#t${i}Cap`).innerHTML = `${ls.length} leaves, ${ls.filter((l) => !l.H).length ? `${ls.filter((l) => !l.H).length} empty, ` : ""}max depth ${Math.max(...ls.map((l) => l.depth))}. This one tree cuts training squared error by <b>${fmt(100 * (1 - sse1 / sse0), 1)}%</b>.`;
    }
    function drawErr() {
      const top = Math.max(D.sd * D.sd * 3, ...M.res.map((r) => r.err[Math.min(R, 20)])) * 1.05, ks = M.res[0].err.map((_, i) => i), col = ECOL();
      pe.resize(); pe.y = [0, top]; pe.clear();
      pe.axes({ xLabel: "number of trees", yLabel: "test mean squared error", yFormat: (v) => fmt(v, 0) });
      pe.path([0, R], [D.sd * D.sd, D.sd * D.sd], css("--muted"), 1, [3, 4]);
      M.res.forEach((r, i) => { pe.path(ks, r.err.map((v) => Math.min(v, top)), col[i], 2.2, EDASH[i]); pe.dot(r.best, r.err[r.best], 4.5, col[i]); });
      $("#geKey").innerHTML = NAMES.map((n, i) => key(col[i], n, EDASH_S[i])).join("") + key(css("--muted"), "noise floor", "3 4");
      const bestI = [0, 1, 2].reduce((a, i) => (M.res[i].err[M.res[i].best] < M.res[a].err[M.res[a].best] ? i : a), 0);
      $("#geCap").innerHTML = `Error on ${NTEST} fresh days, same learning rate (${M.lr}) and ${M.L} leaves per tree for all three. Lowest: <b>${NAMES[bestI]}</b> (${fmt(M.res[bestI].err[M.res[bestI].best], 1)} at ${M.res[bestI].best} trees). The noise alone gives ${fmt(D.sd * D.sd, 1)}. Our versions are simplified: same loss, same gain formula, only the growth rule differs.`;
    }
    const fN = (v, d = 1) => (v >= -0.5 * 10 ** -d ? "" : "−") + fmt(Math.abs(v), d), sq = (v, d = 1) => (v < -0.5 * 10 ** -d ? `(${fN(v, d)})` : fN(v, d)) + "²";
    const desc = (b, le) => `${b.f ? "temperature" : "discount"} ${le === false ? ">" : "≤"} ${fmt(b.t, 1)}${b.f ? "°" : "%"}`;
    function work() {
      const lam = M.lam, B = (t) => `<b style="color:var(--ink)">${t}</b>`, r = M.res[1].first, gr = r.gr, root = r.root, b = gr.best(root), L = [];
      L.push(`every day starts at the average, ${B(fmt(M.base, 2))}; g = prediction − actual, h = 1`);
      L.push(`root: ${root.H} days, G = Σg = ${fN(root.G, 2)}, H = ${root.H}`);
      if (!b) { $("#work").innerHTML = L.join("<br>") + "<br>no split passes the minimum leaf size"; return; }
      const a = sc(b.GL, b.HL, lam), c = sc(b.GR, b.HR, lam), d0 = sc(root.G, root.H, lam);
      L.push(`best first split (the same for all three): ${B(desc(b))}`);
      L.push(`&nbsp; left: G<sub>L</sub> = ${fN(b.GL)}, H<sub>L</sub> = ${b.HL} &nbsp; right: G<sub>R</sub> = ${fN(b.GR)}, H<sub>R</sub> = ${b.HR}`);
      L.push(`&nbsp; gain = ½ [${sq(b.GL)}/(${b.HL}+${lam}) + ${sq(b.GR)}/(${b.HR}+${lam}) − ${sq(root.G, 2)}/(${root.H}+${lam})] = ½ [${fmt(a, 0)} + ${fmt(c, 0)} − ${fmt(d0, 0)}] = ${B(fmt(0.5 * (a + c - d0), 0))}`);
      L.push(`&nbsp; leaf values w = −G/(H+λ): left ${fN(-b.GL / (b.HL + lam), 2)}, right ${fN(-b.GR / (b.HR + lam), 2)}`);
      if (M.Dp >= 2) {
        // children as nodes: rebuild from the depth-wise first tree (same first split)
        const dr = M.res[0].first.root, bl = M.res[0].first.gr.best(dr.left), br = M.res[0].first.gr.best(dr.right);
        L.push(`step 2: best split inside each half`);
        L.push(`&nbsp; left half: ${bl ? `${desc(bl)}, gain ${fmt(bl.gain, 0)}` : "none"} &nbsp; right half: ${br ? `${desc(br)}, gain ${fmt(br.gain, 0)}` : "none"}`);
        L.push(`&nbsp; ${B("XGBoost")} splits both halves: total gain ${fmt((bl ? bl.gain : 0) + (br ? br.gain : 0), 0)}`);
        const pick = !bl ? "right" : !br ? "left" : bl.gain >= br.gain ? "left" : "right", pg = pick === "left" ? bl : br;
        L.push(`&nbsp; ${B("LightGBM")} splits only the ${pick} half (gain ${pg ? fmt(pg.gain, 0) : 0}); its next split goes wherever the gain is largest, even deeper on the same branch`);
        const lv = M.res[2].first.levels[1];
        if (lv) L.push(`&nbsp; ${B("CatBoost")} asks one question in both halves: ${desc(lv)}, summed gain ${fmt(lv.gain, 0)} (vs ${fmt((bl ? bl.gain : 0) + (br ? br.gain : 0), 0)} if each half chose freely)`);
      } else L.push(`with 2 leaves the three trees are identical; add leaves to see them differ`);
      $("#work").innerHTML = L.map((l) => `<div>${l}</div>`).join("");
    }
    function path() {
      const lam = M.lam, q = [+$("#qa").value, +$("#qt").value], B = (t) => `<b style="color:var(--ink)">${t}</b>`, L = [];
      L.push(`example day: discount ${q[0]}%, temperature ${q[1]}°C, true average sales ${fmt(truth(q[0], q[1]), 1)}`);
      [0, 1].forEach((i) => {
        let nd = M.res[i].first.root; const steps = [];
        while (nd.left) { const yes = q[nd.f] <= nd.t; steps.push(`${nd.f ? "temp" : "disc"} ≤ ${fmt(nd.t, 1)}? ${yes ? "yes" : "no"}`); nd = yes ? nd.left : nd.right; }
        L.push(`${B(NAMES[i])}: ${steps.join(" → ") || "no splits"} → leaf of ${nd.H} days, w = ${fN(w(nd, lam), 2)}; after the learning rate adds ${fN(M.lr * w(nd, lam), 2)}`);
      });
      const c = M.res[2].first, bits = c.levels.map((lv) => (q[lv.f] > lv.t ? 1 : 0)), idx = bits.reduce((s, b) => s * 2 + b, 0), nd = leafOf(c.root, q);
      L.push(`${B("CatBoost")}: ${c.levels.map((lv, j) => `${lv.f ? "temp" : "disc"} > ${fmt(lv.t, 1)}? ${bits[j]}`).join(", ") || "no splits"} → bits ${bits.join("") || "–"} = leaf ${idx} of ${2 ** c.levels.length} in a lookup table, w = ${fN(w(nd, lam), 2)} (${nd.H} days)`);
      L.push(`CatBoost needs exactly ${c.levels.length} comparison${c.levels.length === 1 ? "" : "s"} for every row, whichever leaf it lands in`);
      $("#path").innerHTML = L.map((l) => `<div>${l}</div>`).join("");
    }
    function readouts() {
      $("#ro").innerHTML = M.res.map((r, i) => `<div class="ro"><b>${NAMES[i]}: best test error, at trees</b><span class="num">${fmt(r.err[r.best], 1)} @ ${r.best}</span></div>`).join("");
    }
    function labels() {
      $("#lvV").textContent = 2 ** +$("#lv").value; $("#lamV").textContent = $("#lam").value; $("#mlV").textContent = $("#ml").value; $("#lrV").textContent = fmt(+$("#lr").value, 2);
      $("#nV").textContent = $("#n").value; $("#noiseV").textContent = "SD " + $("#noise").value; $("#qaV").textContent = $("#qa").value + "%"; $("#qtV").textContent = $("#qt").value + "°C";
    }
    function draw() { [0, 1, 2].forEach(drawTree); drawErr(); }
    function render() { labels(); draw(); work(); path(); readouts(); }
    function refit() { labels(); fit(); render(); }
    function full() { genData(); refit(); }
    ["#qa", "#qt"].forEach((s) => $(s).addEventListener("input", render));
    ["#lv", "#lam", "#ml", "#lr"].forEach((s) => $(s).addEventListener("input", refit));
    ["#n", "#noise"].forEach((s) => $(s).addEventListener("input", full));
    $("#resim").addEventListener("click", () => { seed++; full(); });
    $("#reset").addEventListener("click", () => { $(".bench").querySelectorAll("input[type=range]").forEach((e) => (e.value = e.defaultValue)); seed = 3; full(); });

    // Rebuild a table without losing the cursor: a rebuild during a blur would throw, and Tab should land in the next box.
    let rebuilding = false;
    function safely(build) {
      if (rebuilding) return; rebuilding = true;
      const a = document.activeElement, sel = a && a.matches && a.matches("input[data-ci], input[data-mi]") ? (a.dataset.ci != null ? `input[data-ci="${a.dataset.ci}"]` : `input[data-mi="${a.dataset.mi}"][data-c="${a.dataset.c}"]`) : null;
      try { build(); } finally { rebuilding = false; }
      if (sel) { const el = root.querySelector(sel); if (el) el.focus(); }
    }
    // ---------------- categories
    const CAT0 = [["A", 52], ["A", 48], ["A", 55], ["B", 70], ["B", 74], ["C", 41], ["C", 45], ["C", 39], ["D", 66], ["D", 62], ["E", 58], ["F", 90]];
    let cat = CAT0.map((r) => r.slice()), perm = [], pseed = 11;
    const shuffle = () => { const r = rng(pseed), p = cat.map((_, i) => i); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } perm = p; };
    function catTables() {
      const a = +$("#ca").value, s = +$("#cs").value, n = cat.length, ys = cat.map((r) => r[1]), mean = ys.reduce((t, v) => t + v, 0) / n;
      $("#caV").textContent = a; $("#csV").textContent = s;
      const stores = [...new Set(cat.map((r) => r[0]))].sort();
      const st = stores.map((k) => { const v = cat.filter((r) => r[0] === k).map((r) => r[1]); const G = v.reduce((t, y) => t + (mean - y), 0); return { k, n: v.length, sum: v.reduce((t, y) => t + y, 0), G }; });
      const avg = Object.fromEntries(st.map((o) => [o.k, o.sum / o.n]));
      // ordered statistics along the permutation
      const seenS = {}, seenN = {}, ord = new Array(n);
      perm.forEach((i) => { const k = cat[i][0], S = seenS[k] || 0, c = seenN[k] || 0; ord[i] = { v: (S + a * mean) / (c + a || 1), S, c }; seenS[k] = S + cat[i][1]; seenN[k] = c + 1; });
      $("#ctab").innerHTML = `<tr><th>order</th><th>store</th><th>sales</th><th>naive: store average</th><th>CatBoost: earlier rows only</th></tr>` +
        perm.map((i, pos) => { const o = ord[i]; return `<tr><td>${pos + 1}</td><td>${cat[i][0]}</td><td><input type="number" data-ci="${i}" value="${cat[i][1]}" aria-label="sales row ${pos + 1}" ${inp}></td><td${st.find((x) => x.k === cat[i][0]).n === 1 ? ' style="color:var(--bad);font-weight:700"' : ""}>${fmt(avg[cat[i][0]], 1)}</td><td title="(${fmt(o.S, 0)} + ${a}×${fmt(mean, 1)}) / (${o.c} + ${a})">${a || o.c ? fmt(o.v, 1) : "–"}<div style="font-size:.7rem;color:var(--muted)">(${fmt(o.S, 0)}+${a}×${fmt(mean, 1)})/(${o.c}+${a})</div></td></tr>`; }).join("");
      // LightGBM sorted partition (gain with λ = 0, H = rows)
      const sorted = st.slice().sort((x, y) => x.G / (x.n + s) - y.G / (y.n + s)), Gt = st.reduce((t, o) => t + o.G, 0);
      const g2 = (GL, HL) => 0.5 * (sc(GL, HL, 0) + sc(Gt - GL, n - HL, 0) - sc(Gt, n, 0));
      let gl = 0, hl = 0, bestP = null; const cuts = [];
      sorted.slice(0, -1).forEach((o, j) => { gl += o.G; hl += o.n; const gn = g2(gl, hl); cuts.push(gn); if (!bestP || gn > bestP.gain) bestP = { j, gain: gn }; });
      let bestO = null; st.forEach((o) => { const gn = g2(o.G, o.n); if (!bestO || gn > bestO.gain) bestO = { k: o.k, gain: gn }; });
      $("#cstab").innerHTML = `<tr><th>rank</th><th>store</th><th>rows</th><th>G = Σ(ȳ − y)</th><th>G ⁄ (rows + ${s})</th><th>gain if cut after</th></tr>` +
        sorted.map((o, j) => `<tr${bestP && j === bestP.j ? ' style="outline:2px solid var(--accent);outline-offset:-2px"' : ""}><td>${j + 1}</td><td>${o.k}</td><td>${o.n}</td><td>${fN(o.G)}</td><td>${fN(o.G / (o.n + s), 2)}</td><td>${j < cuts.length ? fmt(cuts[j], 0) : ""}</td></tr>`).join("");
      const grpL = bestP ? sorted.slice(0, bestP.j + 1).map((o) => o.k) : [], grpR = sorted.slice(bestP ? bestP.j + 1 : 0).map((o) => o.k);
      const single = st.filter((o) => o.n === 1).map((o) => o.k);
      $("#cwork").innerHTML = [
        `average of all ${n} rows ȳ = ${fmt(mean, 2)} (also CatBoost's prior here)`,
        `<b style="color:var(--ink)">LightGBM / XGBoost partition</b>: {${grpL.join(", ")}} vs {${grpR.join(", ")}}, gain ${fmt(bestP ? bestP.gain : 0, 0)}`,
        `<b style="color:var(--ink)">one-hot</b>: best is store ${bestO.k} vs the rest, gain ${fmt(bestO.gain, 0)} (${fmt(100 * bestO.gain / (bestP ? bestP.gain : 1), 0)}% of the partition's)`,
        single.length ? `<span style="color:var(--bad)">${single.length > 1 ? `stores ${single.slice(0, -1).join(", ")} and ${single[single.length - 1]} each have` : `store ${single[0]} has`} one row: the naive average is that row's own sales, a perfect but fake predictor in training. CatBoost gives ${single.length > 1 ? "each of those rows" : "that row"} the prior (${fmt(mean, 1)}), because no earlier rows of that store exist${+$("#ca").value === 0 ? " (with a = 0 there is nothing to use at all, hence the dash)" : ""}.</span>` : `every store has at least two rows; the naive encoding still includes each row's own sales`,
        `${s === 0 ? "cat_smooth 0: stores with one row get extreme ratios and can drive the grouping" : `cat_smooth ${s} shrinks small stores' ratios towards 0 before sorting (LightGBM's default is 10)`}`,
      ].map((l) => `<div>${l}</div>`).join("");
    }
    $("#ctab").addEventListener("change", (e) => { const t = e.target.closest("input[data-ci]"); if (!t) return; const v = parseFloat(t.value); if (isFinite(v)) cat[+t.dataset.ci][1] = v; safely(catTables); });
    ["#ca", "#cs"].forEach((s) => $(s).addEventListener("input", catTables));
    $("#cshuf").addEventListener("click", () => { pseed++; shuffle(); catTables(); });
    $("#creset").addEventListener("click", () => { cat = CAT0.map((r) => r.slice()); catTables(); });
    shuffle(); catTables();

    // ---------------- missing values
    const MIS0 = [[2, 80], [5, 76], [8, 70], [12, 62], [15, 60], [20, 55], [null, 78], [null, 82], [25, 50], [null, 75]];
    let mis = MIS0.map((r) => r.slice());
    function misTables() {
      const lam = 1, n = mis.length, mean = mis.reduce((t, r) => t + r[1], 0) / n, g = mis.map((r) => mean - r[1]);
      $("#mtab").innerHTML = `<tr><th>product</th><th>days since promo</th><th>sales</th><th>g = ȳ − y</th></tr>` +
        mis.map((r, i) => `<tr><td>${i + 1}</td><td><input type="number" data-mi="${i}" data-c="0" value="${r[0] == null ? "" : r[0]}" placeholder="blank" aria-label="days since promo, product ${i + 1}" ${inp}></td><td><input type="number" data-mi="${i}" data-c="1" value="${r[1]}" aria-label="sales, product ${i + 1}" ${inp}></td><td>${fN(g[i])}</td></tr>`).join("");
      const obs = [...new Set(mis.filter((r) => r[0] != null).map((r) => r[0]))].sort((a, b) => a - b);
      const Gm = mis.reduce((t, r, i) => t + (r[0] == null ? g[i] : 0), 0), Hm = mis.filter((r) => r[0] == null).length, Gt = g.reduce((t, v) => t + v, 0);
      const gain = (GL, HL) => 0.5 * (sc(GL, HL, lam) + sc(Gt - GL, n - HL, lam) - sc(Gt, n, lam));
      const rows = [];
      if (Hm && obs.length) rows.push({ lbl: "missing | all values", gl: gain(Gm, Hm), gr: null, cat: true });
      obs.slice(0, -1).forEach((t) => {
        let G = 0, H = 0; mis.forEach((r, i) => { if (r[0] != null && r[0] <= t) { G += g[i]; H++; } });
        rows.push({ lbl: `≤ ${fmt(t, 0)}`, gl: gain(G + Gm, H + Hm), gr: Hm ? gain(G, H) : null });
      });
      let bx = null, bc = null;
      rows.forEach((r, j) => { if (!r.cat) { if (!bx || r.gl > bx.v) bx = { j, side: "left", v: r.gl }; if (r.gr != null && r.gr > bx.v) bx = { j, side: "right", v: r.gr }; } if (!bc || r.gl > bc.v) bc = { j, v: r.gl }; });
      const hl = (j, side) => (bx && bx.j === j && bx.side === side ? ' style="outline:2px solid var(--accent);outline-offset:-2px;font-weight:700"' : "");
      $("#mstab").innerHTML = `<tr><th>split</th><th>gain, missing → left</th><th>gain, missing → right</th></tr>` +
        rows.map((r, j) => `<tr><td>${r.lbl}</td><td${r.cat ? (bc && bc.j === j ? ' style="outline:2px dashed var(--violet);outline-offset:-2px"' : "") : hl(j, "left")}>${fmt(r.gl, 0)}${bc && bc.j === j ? " ◆" : ""}</td><td${hl(j, "right")}>${r.gr == null ? "–" : fmt(r.gr, 0)}</td></tr>`).join("");
      const B = (t) => `<b style="color:var(--ink)">${t}</b>`;
      $("#mwork").innerHTML = (!obs.length ? ["every value is missing: nothing to split"] : [
        `ȳ = ${fmt(mean, 2)}; ${Hm} missing rows with G = ${fN(Gm)} (${Gm < 0 ? "above-average sales" : "below-average sales"}); λ = ${lam}`,
        bx ? `${B("XGBoost / LightGBM")}: best is ${rows[bx.j].lbl} with missing sent ${B(bx.side)}, gain ${fmt(bx.v, 0)}` : "no split",
        bc ? `${B("CatBoost (nan_mode Min)")}: missing always counts as the lowest value, so only the left column is open to it (plus "missing | all values"). Best: ${rows[bc.j].lbl}, gain ${fmt(bc.v, 0)} ◆` : "",
        bx && bc ? (bc.v >= bx.v - 1e-9 ? `here CatBoost loses nothing` : `here CatBoost's best is ${fmt(100 * bc.v / bx.v, 0)}% of the learned direction's; nan_mode Max would put missing on the high side instead`) : "",
      ]).map((l) => `<div>${l}</div>`).join("");
    }
    $("#mtab").addEventListener("change", (e) => {
      const t = e.target.closest("input[data-mi]"); if (!t) return;
      const i = +t.dataset.mi, c = +t.dataset.c, v = parseFloat(t.value);
      if (c === 0) mis[i][0] = t.value.trim() === "" || !isFinite(v) ? null : v; else if (isFinite(v)) mis[i][1] = v;
      safely(misTables);
    });
    misTables();

    full();
    return watch([...plots.map((p) => p.c), $("#ge")], () => draw());
  },
});
