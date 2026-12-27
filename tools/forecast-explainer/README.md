# Forecast explainer

One HTML file that explains the output of a forecasting model you already have. It reads a CSV and shows why each forecast is what it is: the actual bar, the forecast bar split into parts that add up, and which items drive each part. It doesn't train or run a model.

**To use it:** download `model-explainer.html` and open it in a browser. Nothing to install, and it works offline. The file you load stays on your device: the page's security policy blocks it from sending anything.

**To see it first:** open `model-explainer-example.html`. It has example data loaded and a short guided tour.

## What the CSV needs

One row per item and date, with a header row.

| Column | Needed? |
|---|---|
| Date | Yes (daily, weekly, monthly or quarterly) |
| Forecast | Yes |
| One column per driver with how much it added or took off (`shap_…`, `contrib_…`, or named components such as trend and holidays) | Yes |
| The model's starting point (`shap_base`, expected value, intercept) | Recommended, so the page can check that everything adds up |
| Product, store or other groups; actual sales; driver values | Optional |
| `low_…` and `high_…` per driver: the lowest and highest forecast when only that driver changes | Optional, for "What could change it" |

Past periods don't need a forecast. Rows with only actual sales, or a separate past sales file with the same product and store columns, are used for the season and for comparing with earlier years. You choose which periods the main graph shows.

`sample-model-output.csv` is an example: a LightGBM model's output on simulated ice cream sales, with two earlier years of sales that have no forecast.

## Export it from LightGBM

```python
contrib = model.predict(X, pred_contrib=True)
out = df[["date", "product", "store", "actual"]].copy()
out["forecast"] = model.predict(X)
out["shap_base"] = contrib[:, -1]
for j, c in enumerate(X.columns):
    if c not in out: out[c] = X[c].values
    out["shap_" + c] = contrib[:, j]
out.to_csv("model_output.csv", index=False)
```

The page has notes for XGBoost, CatBoost and other models (these have not been run as part of testing).

## Good to know

- A driver that added almost nothing can still matter a lot: its value may simply be ordinary this week (Främling 2026, [Importance is not influence](https://arxiv.org/abs/2612.21883)). "What could change it" shows how far each effect has moved in other periods. With the `low_…` and `high_…` columns it also shows how far each driver could move this forecast. Your own code makes those predictions; the export code is on the page.
- Log-scale models (Poisson, Tweedie) and targets scaled per item are detected and converted to units.
- If the breakdown doesn't add up to the forecast, the gap is shown as its own part.
- With a year or more of rows per item, parts are measured from each item's own usual level. With less, they are measured from the model's starting point.
- A part is the credit the model gave a driver. It isn't proof of cause.

## Change it

Edit the files in `source/src/`, then run `python3 source/build.py` and `node source/build-example.js`. Tests: `node source/edge.js` (awkward files) and `node source/ui.test.js demo` (a full click-through in a browser, needs Playwright) and `node source/tour.test.js` (the example's guided tour).
