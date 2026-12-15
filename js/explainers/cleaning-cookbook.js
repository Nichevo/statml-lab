// Data cleaning cookbook: recipes by problem, each with a before/after example and code in Python, R, SQL and Excel.
(function () {
  const R = String.raw;
  // cat, title, what it fixes, examples [before, after], pitfall, related explainer ids, code
  const RECIPES = [
    ["Inspect", "Profile every column before changing anything",
      "Count rows, blanks, distinct values, minimum and maximum for each column. Most problems show up here: a numeric column with text in it, a region with 11 spellings, a date range that ends next year.",
      [["region: 11 distinct", "should be 4"], ["qty max 1000", "median 9"]],
      "Profiling after cleaning hides what you changed. Profile the raw data and keep the output.",
      ["data-cleaning", "distributions"],
      { py: R`df.info()                                # types and non-null counts
df.describe(include="all").T             # min, max, mean, top value per column
df.isna().sum()                          # blanks per column
df.nunique()                             # distinct values per column
df["region"].value_counts(dropna=False)  # every spelling, with its count`,
        r: R`glimpse(df)
summary(df)
df |> summarise(across(everything(), \(x) sum(is.na(x))))   # blanks per column
df |> summarise(across(everything(), n_distinct))           # distinct per column
df |> count(region, sort = TRUE)
# skimr::skim(df) does all of this in one table`,
        sql: R`SELECT count(*)                  AS rows,
       count(region)             AS region_filled,
       count(DISTINCT region)    AS region_distinct,
       min(order_date), max(order_date)
FROM orders;

SELECT region, count(*) FROM orders GROUP BY region ORDER BY 2 DESC;`,
        xl: R`=COUNTA(D2:D5000)            non-blank cells
=COUNTBLANK(D2:D5000)        blanks
=ROWS(UNIQUE(D2:D5000))      distinct values (Excel 365)
=MIN(F2:F5000)  =MAX(F2:F5000)
=SUMPRODUCT(--ISTEXT(F2:F5000))   numbers stored as text
Or: Insert > PivotTable, put the column in Rows and Count of it in Values.`,
      }],
    ["Inspect", "Find values that don't fit the pattern",
      "Most codes have a shape: an SKU is a letter, a dash and three digits; a postcode has a known format. Test every value against the pattern and list the ones that fail.",
      [["A-100", "ok"], ["a100", "fails"], ["A-1OO", "fails (letter O)"]],
      "Excel's = and MATCH ignore case, so 'a-100' quietly matches 'A-100'. Use EXACT when case matters.",
      [],
      { py: R`bad = df[~df["sku"].str.fullmatch(r"[A-Z]-\d{3}", na=False)]
print(bad["sku"].value_counts())`,
        r: R`df |> filter(!str_detect(sku, "^[A-Z]-\\d{3}$")) |> count(sku)`,
        sql: R`SELECT sku, count(*) FROM orders
WHERE sku !~ '^[A-Z]-\d{3}$'          -- PostgreSQL regex
GROUP BY sku;`,
        xl: R`=REGEXTEST(E2, "^[A-Z]-\d{3}$", 0)        Microsoft 365 (0 = case-sensitive)
Without REGEXTEST:
=AND(LEN(E2)=5, EXACT(LEFT(E2,1), UPPER(LEFT(E2,1))), MID(E2,2,1)="-", ISNUMBER(--RIGHT(E2,3)))`,
      }],
    ["Text", "Trim spaces, fix case, remove hidden characters",
      "Leading and trailing spaces, double spaces, mixed case, and invisible characters (non-breaking spaces from web pages, tabs, line breaks) make identical names look different.",
      [["' west'", "West"], ["'NORTH  EAST'", "North East"], ["'Acme Ltd'", "Acme Ltd"]],
      "Excel's TRIM doesn't remove the non-breaking space (CHAR(160)); replace it first. And title case can damage codes and brands (‘McDonald’, ‘IBM’), so apply it only to columns where it's safe.",
      ["data-cleaning"],
      { py: R`s = (df["name"].str.replace(" ", " ")          # non-breaking space
                .str.replace(r"[\t\r\n]", " ", regex=True)
                .str.strip()
                .str.replace(r"\s+", " ", regex=True)
                .str.title())
df["name"] = s`,
        r: R`df <- df |> mutate(name = name |>
  str_replace_all(" ", " ") |>
  str_squish() |>            # trims and collapses inner whitespace, incl. tabs and newlines
  str_to_title())`,
        sql: R`UPDATE orders SET name =
  initcap(regexp_replace(btrim(replace(name, chr(160), ' ')), '\s+', ' ', 'g'));`,
        xl: R`=PROPER(TRIM(CLEAN(SUBSTITUTE(C2, CHAR(160), " "))))
CLEAN removes line breaks and other control characters; TRIM collapses spaces.`,
      }],
    ["Text", "Map variants to one standard value",
      "After trimming, the remaining variants are real alternatives: abbreviations (Sth), old names, legal suffixes. List them in a two-column mapping table and apply it.",
      [["Sth", "South"], ["Acme Limited", "Acme Ltd"], ["UK / GB / U.K.", "GB"]],
      "Hard-coding fixes inside formulas or scripts hides them. A mapping table can be reviewed, versioned and reused; print the values that didn't match so new variants get added.",
      ["fuzzy-matching", "data-cleaning"],
      { py: R`mapping = pd.read_csv("region_map.csv")             # columns: from, to
m = dict(zip(mapping["from"], mapping["to"]))
df["region"] = df["region"].replace(m)
print(sorted(set(df["region"]) - set(mapping["to"])))   # values still not standard`,
        r: R`mapping <- read_csv("region_map.csv")                # columns: from, to
df <- df |> left_join(mapping, by = c("region" = "from")) |>
  mutate(region = coalesce(to, region)) |> select(-to)
setdiff(unique(df$region), mapping$to)                  # values still not standard`,
        sql: R`UPDATE orders o SET region = m."to"
FROM region_map m WHERE o.region = m."from";

SELECT DISTINCT region FROM orders
WHERE region NOT IN (SELECT "to" FROM region_map);`,
        xl: R`=XLOOKUP(TRIM(D2), Map[from], Map[to], TRIM(D2))
Then a list of anything not yet standard:
=UNIQUE(FILTER(K2:K5000, ISNA(XMATCH(K2:K5000, Map[to]))))`,
      }],
    ["Text", "Split one column into several (and join them back)",
      "Exports often pack several fields into one: ‘A-100 - Cold brew 1L’, ‘Smith, Jane’, ‘2026-W10’. Split on the delimiter into separate columns, and check every row produced the same number of parts.",
      [["A-100 - Cold brew 1L", "A-100 | Cold brew 1L"], ["Smith, Jane", "Jane | Smith"]],
      "Descriptions can contain the delimiter too (‘Cold brew - decaf’). Split on the first occurrence only.",
      [],
      { py: R`parts = df["item"].str.split(" - ", n=1, expand=True)   # split on the first " - " only
df["sku"], df["description"] = parts[0], parts[1]
print(df["description"].isna().sum(), "rows had no delimiter")`,
        r: R`df <- df |> separate_wider_delim(item, delim = " - ", names = c("sku", "description"),
                                  too_many = "merge", too_few = "align_start")`,
        sql: R`SELECT split_part(item, ' - ', 1)                       AS sku,
       substr(item, strpos(item, ' - ') + 3)            AS description
FROM orders WHERE strpos(item, ' - ') > 0;`,
        xl: R`=TEXTBEFORE(B2, " - ")      sku (Excel 365)
=TEXTAFTER(B2, " - ")       description (everything after the first " - ")
=TEXTSPLIT(B2, " - ")       all parts across columns
Join back: =TEXTJOIN(" - ", TRUE, C2:D2)`,
      }],
    ["Types", "Numbers stored as text",
      "Currency symbols, thousands separators, a decimal comma, trailing minus signs and stray spaces stop values from being numbers. Sums skip them with no error.",
      [["$1,250.00", "1250"], ["18,00", "18"], ["120-", "-120"], ["1O", "blank + flag"]],
      "Never strip ‘everything that isn't a digit’: ‘1O’ (letter O) would become 1. Remove only known symbols, and let anything else fail to blank so a rule can flag it. In R, readr::parse_number has the same trap.",
      ["data-cleaning"],
      { py: R`s = (df["price"].astype(str)
       .str.replace(r"USD|EUR|[$€£\s]", "", regex=True)
       .str.replace(r"^(-?\d+),(\d{2})$", r"\1.\2", regex=True)  # decimal comma
       .str.replace(r"^(\d+(?:\.\d+)?)-$", r"-\1", regex=True)   # trailing minus
       .str.replace(",", ""))                                    # thousands separators
df["price"] = pd.to_numeric(s, errors="coerce")           # anything else -> NaN
df[df["price"].isna()]                                    # look at what failed`,
        r: R`to_number <- function(x) {
  x <- str_remove_all(x, "USD|EUR|[$€£\\s]")
  x <- str_replace(x, "^(-?\\d+),(\\d{2})$", "\\1.\\2")
  x <- str_replace(x, "^(\\d+(\\.\\d+)?)-$", "-\\1")
  suppressWarnings(as.numeric(str_remove_all(x, ",")))
}
df <- df |> mutate(price = to_number(price))
# readr::parse_number(x, locale = locale(decimal_mark = ",")) is fine for clean
# European numbers, but it reads "1O" as 1.`,
        sql: R`SELECT CASE WHEN p ~ '^-?\d+(\.\d+)?$' THEN p::numeric END AS price
FROM (SELECT regexp_replace(
               regexp_replace(regexp_replace(price, 'USD|EUR|[$€£\s]', '', 'g'),
                              '^(-?\d+),(\d{2})$', '\1.\2'),
               ',', '', 'g') AS p
      FROM orders) s;`,
        xl: R`=IFERROR(VALUE(SUBSTITUTE(SUBSTITUTE(TRIM(G2), "$", ""), ",", "")), "")
Decimal comma: =IFERROR(NUMBERVALUE(G2, ",", "."), "")
Trailing minus: =IF(RIGHT(G2,1)="-", -VALUE(LEFT(G2, LEN(G2)-1)), VALUE(G2))
Or select the column, Data > Text to Columns > Finish, which converts in place.`,
      }],
    ["Types", "Dates in mixed formats",
      "One column can hold ISO dates, day-first and month-first text, month names, Excel serial numbers (days since 30 Dec 1899) and Unix timestamps. Parse each format explicitly into a real date.",
      [["46086", "2026-03-05"], ["05/03/2026", "2026-03-05 (day first)"], ["4 Mar 2026", "2026-03-04"]],
      "Letting software guess per row is how 05/03 becomes 5 March in one row and 3 May in the next. Decide the convention per source: any value with more than 12 in the first position settles it.",
      ["data-cleaning"],
      { py: R`def parse_date(s):
    s = str(s).strip()
    if re.fullmatch(r"\d{5}", s):                       # Excel serial
        return pd.Timestamp("1899-12-30") + pd.Timedelta(days=int(s))
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d %b %Y"):    # the formats this source uses
        try:
            return pd.to_datetime(s, format=fmt)
        except ValueError:
            pass
    return pd.NaT
df["date"] = df["date"].map(parse_date)
# Which convention? Look for a first number above 12:
df["date_raw"].str.extract(r"^(\d{1,2})/")[0].astype(float).max()`,
        r: R`library(lubridate)
d <- parse_date_time(df$date, orders = c("Ymd", "dmY", "d b Y"), quiet = TRUE)
serial <- str_detect(df$date, "^\\d{5}$") & !is.na(df$date)
d[serial] <- as_datetime(as_date(as.numeric(df$date[serial]), origin = "1899-12-30"))
df$date <- as_date(d)`,
        sql: R`SELECT CASE
  WHEN d ~ '^\d{5}$'               THEN DATE '1899-12-30' + d::int
  WHEN d ~ '^\d{4}-\d{2}-\d{2}$'   THEN d::date
  WHEN d ~ '^\d{2}/\d{2}/\d{4}$'   THEN to_date(d, 'DD/MM/YYYY')
  WHEN d ~ '^\d{1,2} [A-Za-z]{3} \d{4}$' THEN to_date(d, 'DD Mon YYYY')
END AS order_date
FROM (SELECT btrim(date_text) AS d FROM orders) s;`,
        xl: R`=IF(ISNUMBER(B2), B2,
   IF(ISNUMBER(FIND("/", B2)), DATE(RIGHT(B2,4), MID(B2,4,2), LEFT(B2,2)),
   IFERROR(DATEVALUE(B2), "")))
Excel already stores real dates and serials as numbers, so ISNUMBER passes them through.
Check with =ISNUMBER(N2) down the column, and format as yyyy-mm-dd.`,
      }],
    ["Types", "Codes that lost their leading zeros",
      "Product codes, postcodes and account numbers read as numbers lose leading zeros (00123 → 123) and long IDs turn into 1.23E+15. Read them as text, and pad back to the known length when the damage is already done.",
      [["123", "00123"], ["1.23457E+15", "read as text instead"]],
      "Padding only works when you know the length. IDs above 15 digits that went through Excel as numbers have already lost their last digits and can't be recovered: re-export them as text.",
      [],
      { py: R`df = pd.read_csv("orders.csv", dtype={"sku": str, "postcode": str})   # prevent it
df["sku"] = df["sku"].astype(str).str.zfill(5)                          # repair: pad to 5`,
        r: R`df <- read_csv("orders.csv", col_types = cols(sku = col_character()))
df <- df |> mutate(sku = str_pad(sku, width = 5, side = "left", pad = "0"))`,
        sql: R`SELECT lpad(sku::text, 5, '0') AS sku FROM orders;`,
        xl: R`=TEXT(A2, "00000")
To stop it happening: import with Data > From Text/CSV and set the column type to Text,
or format the column as Text before pasting.`,
      }],
    ["Duplicates", "Exact duplicates and duplicates by key",
      "Re-loaded files and overlapping extracts repeat rows. Decide what ‘the same’ means: identical in every column, or the same business key (order + line) with the latest version kept.",
      [["1001 · A-100 · 10 (twice)", "one row"], ["1005 v1, 1005 v2", "keep latest"]],
      "Remove duplicates after standardising text and types, or ‘Acme’ and ‘Acme ’ stay separate. Look at the duplicates before dropping them: two identical sales can be genuine.",
      ["data-cleaning", "fuzzy-matching"],
      { py: R`dups = df[df.duplicated(["order_id", "line"], keep=False)]     # look first
print(len(dups), "rows share a key")
df = (df.sort_values("loaded_at")
        .drop_duplicates(["order_id", "line"], keep="last"))`,
        r: R`df |> count(order_id, line) |> filter(n > 1)                  # look first
df <- df |> arrange(desc(loaded_at)) |>
  distinct(order_id, line, .keep_all = TRUE)`,
        sql: R`SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id, line
                               ORDER BY loaded_at DESC) AS rn
  FROM orders) x
WHERE rn = 1;`,
        xl: R`Key:  =A2 & "|" & B2
Flag: =IF(COUNTIF(K$2:K2, K2) > 1, "duplicate", "")       first one kept
Count per key: =COUNTIF(K:K, K2)
Excel 365 keeps unique rows with =UNIQUE(A2:G5000).`,
      }],
    ["Duplicates", "Near duplicates (typos and spelling variants)",
      "‘Brightway Foods Inc’ and ‘Bright Way Foods’ are the same customer but not the same text. Score every pair by string similarity and review the pairs above a threshold.",
      [["ACME Limited ~ Acme Ltd.", "same after normalising"], ["Delta Supplies ~ Delta Air Supplies", "different!"]],
      "No threshold separates all true matches from false ones. Normalise first (case, punctuation, legal suffixes), block on something reliable (country, postcode) to cut the number of pairs, and keep a human review step.",
      ["fuzzy-matching"],
      { py: R`from rapidfuzz import process, fuzz, utils
names = df["customer"].unique().tolist()
scores = process.cdist(names, names, scorer=fuzz.token_sort_ratio,
                       processor=utils.default_process)          # 0-100
pairs = [(names[i], names[j], scores[i][j])
         for i in range(len(names)) for j in range(i + 1, len(names))
         if scores[i][j] >= 85]`,
        r: R`library(stringdist)
names <- unique(df$customer)
sim <- stringsimmatrix(tolower(names), tolower(names), method = "jw", p = 0.1)
pairs <- which(sim >= 0.9 & upper.tri(sim), arr.ind = TRUE)
tibble(a = names[pairs[, 1]], b = names[pairs[, 2]], sim = sim[pairs])`,
        sql: R`CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- trigram similarity, 0 to 1
SELECT a.name, b.name, similarity(a.name, b.name) AS sim
FROM customers a JOIN customers b ON a.id < b.id
WHERE a.name % b.name                     -- uses the trigram index; default cut 0.3
ORDER BY sim DESC;`,
        xl: R`Power Query: Home > Group By is exact, so instead use
Add Column > Cluster values (fuzzy), or Merge Queries with "Use fuzzy matching"
and set the similarity threshold (0 to 1). The M function behind it:
Table.AddFuzzyClusterColumn(Source, "customer", "customer_clean",
    [IgnoreCase = true, IgnoreSpace = true, Threshold = 0.8])`,
      }],
    ["Missing", "Placeholders that mean ‘missing’",
      "Systems fill gaps with codes that look like data: 0, -1, 999, 'N/A', '?', '-', '1900-01-01'. Turn them into real missing values so averages and counts are honest.",
      [["-999", "NA"], ["'N/A'", "NA"], ["1900-01-01", "NA"], ["0 sales (store closed)", "NA"]],
      "Zero is the dangerous one: a real zero (no sales) and ‘not recorded’ need different treatment. Check with the source system which it is before replacing.",
      ["missing-data", "censored-demand"],
      { py: R`df = pd.read_csv("orders.csv", na_values=["N/A", "n/a", "?", "-", "-999"])
df.loc[df["date"] == "1900-01-01", "date"] = pd.NA
df["units"] = df["units"].mask(df["store_closed"], pd.NA)   # zero that isn't a real zero`,
        r: R`df <- read_csv("orders.csv", na = c("", "NA", "N/A", "?", "-", "-999"))
df <- df |> mutate(date  = na_if(date, as_date("1900-01-01")),
                   units = if_else(store_closed, NA_real_, units))`,
        sql: R`SELECT NULLIF(NULLIF(btrim(region), ''), 'N/A') AS region,
       NULLIF(qty, -999)                            AS qty,
       CASE WHEN store_closed THEN NULL ELSE units END AS units
FROM orders;`,
        xl: R`=IF(OR(F2=-999, F2="N/A", F2="?", F2="-"), "", F2)
COUNTIF finds them first: =COUNTIF(F2:F5000, -999)`,
      }],
    ["Missing", "Fill gaps: lookup, carry forward, interpolate",
      "Fill from trusted reference data first (price list, customer master). For a slowly changing attribute, carry the last value forward within each item. For a time series, interpolate short gaps; see the missing-data page for seasonal fills.",
      [["price blank, SKU A-100", "12.50 from price list"], ["10, _, 14", "12 (interpolated)"]],
      "Always add a column saying the value was filled, and never carry forward across items: sort and group by item first.",
      ["missing-data", "data-cleaning"],
      { py: R`df["price_filled"] = df["price"].isna()
df["price"] = df["price"].fillna(df["sku"].map(price_list))       # lookup
df = df.sort_values(["sku", "date"])
df["cost"] = df.groupby("sku")["cost"].ffill()                    # carry forward per SKU
df["units"] = (df.groupby("sku")["units"]
                 .transform(lambda s: s.interpolate(limit=2)))    # gaps of up to 2`,
        r: R`df <- df |> mutate(price_filled = is.na(price),
                   price = coalesce(price, unname(price_list[sku]))) |>
  arrange(sku, date) |> group_by(sku) |>
  fill(cost, .direction = "down") |>
  mutate(units = zoo::na.approx(units, maxgap = 2, na.rm = FALSE)) |> ungroup()`,
        sql: R`-- carry the last known cost forward within each SKU (PostgreSQL)
SELECT sku, date,
       max(cost) OVER (PARTITION BY sku, grp) AS cost_filled
FROM (SELECT *, count(cost) OVER (PARTITION BY sku ORDER BY date) AS grp
      FROM orders) x;
-- count() only rises on non-null rows, so each gap joins the group of the value before it`,
        xl: R`Lookup:        =IF(G2="", XLOOKUP(E2, Prices[sku], Prices[price], ""), G2)
Carry forward: =IF(AND(H3="", E3=E2), I2, H3)       sorted by sku then date
Interpolate one gap: =IF(C3="", (C2+C4)/2, C3)`,
      }],
    ["Validity", "Range and business-rule checks",
      "Write down what valid data looks like and test every row: quantity is a whole number above zero (or a marked return), price within 50% of the list price, dates inside the extract window, codes present in the master tables.",
      [["qty = -4", "flag: return"], ["ship date < order date", "flag"], ["price 4.00 vs list 40", "flag"]],
      "Flag, don't delete. Count flags by rule on every run, so a jump (200 flags instead of the usual 5) tells you something changed upstream.",
      ["data-cleaning", "spc-control-charts"],
      { py: R`rules = {
    "qty not positive":   df["qty"] <= 0,
    "ship before order":  df["ship_date"] < df["order_date"],
    "price off list":     (df["price"] / df["list_price"] - 1).abs() > 0.5,
    "future date":        df["order_date"] > pd.Timestamp.today(),
}
for name, bad in rules.items():
    df[name] = bad
    print(f"{bad.sum():5d}  {name}")
# pandera or Great Expectations turn rules like these into reusable checks.`,
        r: R`library(validate)
rules <- validator(qty > 0,
                   ship_date >= order_date,
                   abs(price / list_price - 1) <= 0.5,
                   order_date <= Sys.Date())
out <- confront(df, rules)
summary(out)               # passes, fails and NAs per rule
violating(df, out)         # the rows that broke at least one rule`,
        sql: R`SELECT
  count(*) FILTER (WHERE qty <= 0)                          AS qty_not_positive,
  count(*) FILTER (WHERE ship_date < order_date)            AS ship_before_order,
  count(*) FILTER (WHERE abs(price / list_price - 1) > 0.5) AS price_off_list,
  count(*) FILTER (WHERE order_date > current_date)         AS future_date
FROM orders;`,
        xl: R`=TEXTJOIN("; ", TRUE,
   IF(N(F2)<=0, "qty not positive", ""),
   IF(J2<B2, "ship before order", ""),
   IF(ABS(G2/XLOOKUP(E2, Prices[sku], Prices[price])-1)>0.5, "price off list", ""),
   IF(B2>TODAY(), "future date", ""))
Plus Data > Data Validation on input sheets to stop bad entries at the source.`,
      }],
    ["Validity", "Robust outlier flags by group",
      "Compare each value with the median of its own group (SKU, store) using the median absolute deviation, which a few wild values can't inflate. Flag values with a robust z-score above about 3.5.",
      [["qty 1000, SKU median 9", "robust z ≈ 300 → flag"], ["qty 14", "z ≈ 1.2 → fine"]],
      "A promotion or a bulk order is an outlier and also real. Flag for review and keep a reason; for time series, compare against a forecast band instead (see time-series anomalies).",
      ["outliers", "ts-anomalies"],
      { py: R`g = df.groupby("sku")["qty"]
med = g.transform("median")
mad = g.transform(lambda s: (s - s.median()).abs().median())
df["robust_z"] = (df["qty"] - med) / (1.4826 * mad)
df["outlier"] = df["robust_z"].abs() > 3.5`,
        r: R`df <- df |> group_by(sku) |>
  mutate(robust_z = (qty - median(qty, na.rm = TRUE)) / mad(qty, na.rm = TRUE),
         outlier  = abs(robust_z) > 3.5) |> ungroup()
# R's mad() already includes the 1.4826 constant`,
        sql: R`WITH m AS (SELECT sku, percentile_cont(0.5) WITHIN GROUP (ORDER BY qty) AS med
           FROM orders GROUP BY sku),
d AS (SELECT o.*, m.med, abs(o.qty - m.med) AS dev FROM orders o JOIN m USING (sku)),
s AS (SELECT sku, percentile_cont(0.5) WITHIN GROUP (ORDER BY dev) AS mad
      FROM d GROUP BY sku)
SELECT d.*, (qty - med) / NULLIF(1.4826 * mad, 0) AS robust_z
FROM d JOIN s USING (sku);`,
        xl: R`=LET(q, FILTER($F$2:$F$5000, $E$2:$E$5000=E2),
     m, MEDIAN(q),
     mad, MEDIAN(ABS(q - m)),
     (F2 - m) / (1.4826 * mad))
Flag: =IF(ABS(K2) > 3.5, "check", "")`,
      }],
    ["Validity", "Check keys before you join",
      "Before joining sales to a product or customer master, check the lookup key is unique and find rows with no match. A duplicate key in the master silently multiplies rows; an orphan silently drops them or leaves blanks.",
      [["SKU Z-999 not in master", "orphan"], ["A-100 twice in master", "rows double after join"]],
      "Compare row counts and the total of a value column before and after every join. If either changes unexpectedly, the keys are wrong.",
      [],
      { py: R`assert master["sku"].is_unique, master[master["sku"].duplicated(keep=False)]
merged = df.merge(master, on="sku", how="left",
                  validate="many_to_one", indicator=True)    # raises if master has dup keys
print(merged["_merge"].value_counts())                       # left_only = orphans
assert len(merged) == len(df)`,
        r: R`master |> count(sku) |> filter(n > 1)              # duplicate keys
anti_join(df, master, by = "sku") |> count(sku)     # orphans
merged <- left_join(df, master, by = "sku", relationship = "many-to-one")
stopifnot(nrow(merged) == nrow(df))`,
        sql: R`SELECT sku, count(*) FROM products GROUP BY sku HAVING count(*) > 1;

SELECT o.sku, count(*) FROM orders o
LEFT JOIN products p ON p.sku = o.sku
WHERE p.sku IS NULL GROUP BY o.sku;`,
        xl: R`Orphan:      =ISNA(XMATCH(E2, Products[sku]))
Dup in master: =COUNTIF(Products[sku], [@sku]) > 1        inside the Products table
XLOOKUP returns only the first match, so duplicates in the master go unnoticed.`,
      }],
    ["Validity", "Convert units and currencies to one basis",
      "Quantities arrive in eaches, cases and pallets; weights in kg and lb; prices in several currencies. Convert with a factor table and flag any unit the table doesn't know.",
      [["3 CS (12 per case)", "36 EA"], ["2.2 lb", "1.0 kg"], ["€40 at 1.08", "$43.20"]],
      "Units per case differ by product: the factor table needs the SKU in its key, not just the unit. For currencies, use the rate for the transaction date, not today's.",
      [],
      { py: R`f = df.merge(uom, on=["sku", "unit"], how="left")      # uom: sku, unit, per_each
f["qty_each"] = f["qty"] * f["per_each"]
unknown = f[f["per_each"].isna()][["sku", "unit"]].drop_duplicates()
f = pd.merge_asof(f.sort_values("date"), fx.sort_values("date"),
                  on="date", by="currency")                # rate on or before the date
f["amount_usd"] = f["amount"] * f["usd_rate"]`,
        r: R`df <- df |> left_join(uom, by = c("sku", "unit")) |>
  mutate(qty_each = qty * per_each)
df |> filter(is.na(per_each)) |> distinct(sku, unit)        # units with no factor
df <- df |> left_join(fx, join_by(currency, closest(date >= rate_date))) |>
  mutate(amount_usd = amount * usd_rate)`,
        sql: R`SELECT o.*, o.qty * u.per_each AS qty_each, o.amount * r.usd_rate AS amount_usd
FROM orders o
LEFT JOIN uom u ON u.sku = o.sku AND u.unit = o.unit
LEFT JOIN LATERAL (SELECT usd_rate FROM fx
                   WHERE fx.currency = o.currency AND fx.rate_date <= o.order_date
                   ORDER BY fx.rate_date DESC LIMIT 1) r ON true;`,
        xl: R`Factor: =XLOOKUP(E2 & "|" & H2, Uom[sku] & "|" & Uom[unit], Uom[per_each], "unknown")
Each:   =IF(ISNUMBER(I2), F2 * I2, "")
FX on or before the date: =XLOOKUP(1, (Fx[currency]=K2)*(Fx[date]<=B2), Fx[usd_rate], "", 0, -1)
(Fx sorted by date, so searching from the bottom finds the latest earlier rate.)`,
      }],
    ["Time series", "Make the calendar complete",
      "A week with no sales often has no row at all, so a moving average or model just skips it. Build the full calendar for every item and join the data onto it, so missing weeks appear as explicit gaps or zeros.",
      [["weeks 1, 2, 4", "weeks 1, 2, 3 (gap), 4"]],
      "Decide per gap whether it's a true zero (no sales) or missing (no data); the calendar only makes the gap visible. Start each item at its first sale, not at the start of the calendar, or new items look like years of zeros.",
      ["missing-data", "intermittent-demand"],
      { py: R`weeks = pd.date_range(df["week"].min(), df["week"].max(), freq="W-MON")
full = pd.MultiIndex.from_product([df["sku"].unique(), weeks], names=["sku", "week"])
s = df.set_index(["sku", "week"])["units"].reindex(full)   # missing weeks -> NaN
s = s.reset_index()
s["units"] = s["units"].fillna(0)   # only if no row really means no sales`,
        r: R`df <- df |> complete(sku, week = seq(min(week), max(week), by = "week"))
# with tsibble: as_tsibble(df, key = sku, index = week) |> fill_gaps()`,
        sql: R`SELECT s.sku, w.week, coalesce(d.units, 0) AS units
FROM (SELECT DISTINCT sku FROM sales) s
CROSS JOIN generate_series(DATE '2025-01-06', DATE '2026-12-28',
                           INTERVAL '1 week') AS w(week)
LEFT JOIN sales d ON d.sku = s.sku AND d.week = w.week::date;`,
        xl: R`Weeks:  =SEQUENCE(104, 1, DATE(2025,1,6), 7)            Mondays
Units:  =SUMIFS(Sales[units], Sales[sku], $B$1, Sales[week], A2)
SUMIFS gives 0 for a missing week; use COUNTIFS first if you need to tell 0 from no row.`,
      }],
    ["Time series", "Roll daily transactions up to weeks or months",
      "Transactions need a consistent bucket before forecasting. Choose the week definition (Monday start? ISO weeks?) once and use it everywhere, and aggregate in the right units.",
      [["Tue 3 Mar, Thu 5 Mar", "week of Mon 2 Mar"], ["2026-03-31 23:30 UTC", "1 Apr local!"]],
      "Time zones move late-evening orders into the next day, week or month. Convert timestamps to the business's local time before taking the date.",
      ["monthly-to-weekly"],
      { py: R`df["ts"] = pd.to_datetime(df["ts"], utc=True).dt.tz_convert("Europe/London")
weekly = (df.set_index("ts").groupby("sku")["qty"]
            .resample("W-SUN").sum()            # weeks ending Sunday = starting Monday
            .reset_index())`,
        r: R`df <- df |> mutate(ts = with_tz(ts, "Europe/London"),
                   week = floor_date(as_date(ts), "week", week_start = 1))
weekly <- df |> count(sku, week, wt = qty, name = "qty")`,
        sql: R`SELECT sku,
       date_trunc('week', ts AT TIME ZONE 'Europe/London')::date AS week,  -- Monday
       sum(qty) AS qty
FROM orders GROUP BY 1, 2 ORDER BY 1, 2;`,
        xl: R`Week start (Monday): =INT(B2) - WEEKDAY(B2, 3)
Month:               =EOMONTH(B2, -1) + 1
Then a PivotTable, or =SUMIFS(qty, sku, $A2, week, C$1)`,
      }],
    ["Reshape", "Wide to long (one row per item and period)",
      "Spreadsheets often have a column per month. Most tools want one row per item and period (tidy data): it makes filtering, joining and plotting by date straightforward.",
      [["SKU | Jan | Feb | Mar", "SKU | month | units"]],
      "Month headers are text: parse them into real dates as part of the reshape, or ‘Apr’ sorts before ‘Feb’.",
      ["data-cleaning"],
      { py: R`long = df.melt(id_vars="sku", var_name="month", value_name="units")
long["month"] = pd.to_datetime(long["month"], format="%b-%Y")`,
        r: R`long <- df |> pivot_longer(-sku, names_to = "month", values_to = "units") |>
  mutate(month = my(month))     # lubridate: "Jan-2026" -> 2026-01-01`,
        sql: R`SELECT f.sku, v.month, v.units
FROM forecast_wide f
CROSS JOIN LATERAL (VALUES (DATE '2026-01-01', f.jan),
                           (DATE '2026-02-01', f.feb),
                           (DATE '2026-03-01', f.mar)) AS v(month, units);`,
        xl: R`Power Query: select the SKU column, Transform > Unpivot Other Columns.
Excel 365 formula (SKUs in A2:A10, months in B1:M1, values in B2:M10):
=HSTACK(TOCOL(IF(SEQUENCE(1,12), A2:A10)),
        TOCOL(IF(SEQUENCE(ROWS(A2:A10)), B1:M1)),
        TOCOL(B2:M10))`,
      }],
    ["Audit", "Keep a log of what cleaning changed",
      "Record rows in and out of every step, how many values each rule changed or flagged, and keep the raw file untouched. Then anyone (including you, in six months) can see what happened and rerun it.",
      [["16 rows in", "14 out: 2 duplicates"], ["3 prices parsed", "1 filled from list"]],
      "Cleaning by hand in a spreadsheet leaves no record and can't be rerun on next month's data. Even in Excel, keep raw data on its own sheet and build cleaned columns with formulas.",
      ["data-cleaning"],
      { py: R`log = []
def step(df, name, fn):
    out = fn(df)
    log.append({"step": name, "rows_in": len(df), "rows_out": len(out)})
    return out

df = step(df, "drop duplicates", lambda d: d.drop_duplicates())
df = step(df, "drop test orders", lambda d: d[~d["customer"].str.contains("TEST")])
pd.DataFrame(log)`,
        r: R`library(tidylog)     # prints what each dplyr verb did, e.g.
df <- df |> distinct() |> filter(!str_detect(customer, "TEST"))
#> distinct: removed 2 rows (13%), 14 rows remaining
#> filter: removed one row (7%), 13 rows remaining`,
        sql: R`CREATE TABLE cleaning_log (step text, rows_out bigint, run_at timestamptz DEFAULT now());
INSERT INTO cleaning_log (step, rows_out) SELECT 'raw',     count(*) FROM raw_orders;
INSERT INTO cleaning_log (step, rows_out) SELECT 'deduped', count(*) FROM t_dedup;`,
        xl: R`Keep three sheets: Raw (never edited), Clean (formulas pointing at Raw), Log.
Log rows:  =ROWS(Raw!A2:A5000) - COUNTBLANK(Raw!A2:A5000)    rows in
           =COUNTIF(Clean!R:R, "duplicate")                  duplicates removed
           =COUNTIF(Clean!U:U, "*suspect*")                  suspect quantities`,
      }],
  ];
  const CATS = ["All", ...new Set(RECIPES.map((r) => r[0]))];

  Lab.register({
    id: "cleaning-cookbook",
    group: "Data cleaning",
    title: "Data cleaning cookbook: methods and code",
    blurb: `${RECIPES.length} recipes for the problems real data has (text that should be numbers, mixed dates, lost leading zeros, duplicates, placeholders, broken joins, missing weeks), each with code in Python, R, SQL and Excel.`,
    lede: "A reference of cleaning methods, organised by the problem they fix. Each recipe shows a small before-and-after, the trap to avoid, and code to copy in Python (pandas), R (tidyverse), SQL (PostgreSQL) or Excel. Pick your language once on the right and every snippet on the site switches to it.",
    quiz: [
      ["Your pivot shows 'West' and 'West' as two rows. What's the likely cause, and the fix?", "A hidden character: a trailing space, or a non-breaking space (CHAR(160)) that TRIM doesn't remove. SUBSTITUTE the CHAR(160) away, then TRIM, then compare LEN() of the two values to confirm."],
      ["Why read every column as text first?", "Automatic type guessing drops leading zeros, turns long IDs into 1.23E+15, guesses date formats row by row and turns 'N/A' into an error. Reading as text keeps the raw values, and you then convert each column on purpose."],
      ["After joining sales to the product master, total revenue went up 4%. What happened?", "The master has duplicate keys, so some sales rows matched twice. Check that the lookup key is unique before joining, and compare row counts and totals before and after."],
      ["Why is filling missing weeks with zero sometimes right and sometimes wrong?", "If no row means no sales (a real zero), zero is right. If no row means the data wasn't recorded or the item was out of stock, zero understates demand; leave it missing and handle it (see missing data and censored demand)."],
      ["Should cleaning delete outliers?", "Rarely. Flag them with a reason and let each analysis decide. A forecast might exclude a one-off bulk order; a revenue report must include it."],
    ],
    deeper: [
      ["Broman & Woo (2018), Data Organization in Spreadsheets", "https://doi.org/10.1080/00031305.2017.1375989", "how to set spreadsheets up so they need less cleaning"],
      ["Wickham (2014), Tidy Data", "https://doi.org/10.18637/jss.v059.i10", "the long, one-row-per-observation shape and the verbs to get there"],
      ["van der Loo & de Jonge (2021), Data Validation Infrastructure for R", "https://doi.org/10.18637/jss.v097.i10", "the validate package: rules as data, confronted with records"],
      ["de Jonge & van der Loo, An introduction to data cleaning with R", "https://cran.r-project.org/doc/contrib/de_Jonge+van_der_Loo-Introduction_to_data_cleaning_with_R.pdf", "free guide from Statistics Netherlands"],
      ["R for Data Science (2e): Strings", "https://r4ds.hadley.nz/strings.html", "stringr and regular expressions, with exercises"],
      ["pandas user guide: Working with text data", "https://pandas.pydata.org/docs/user_guide/text.html", "the .str methods used above"],
      ["Microsoft: Power Query fuzzy matching", "https://learn.microsoft.com/en-us/power-query/fuzzy-matching", "how Excel's fuzzy merge and cluster values work"],
      ["Rahm & Do (2000), Data Cleaning: Problems and Current Approaches", "http://sites.computer.org/debull/A00DEC-CD.pdf", "the classic taxonomy of data quality problems"],
    ],
    diy: {
      intro: "A routine you can repeat on any new extract in Excel. Keep the raw data on its own sheet and do every step as a formula column.",
      steps: [
        ["Import with Data > From Text/CSV and set ID and code columns to Text before loading, so leading zeros survive."],
        ["Profile each column: blanks, distinct values, text in number columns.", "=COUNTBLANK(D:D)\n=ROWS(UNIQUE(D2:D5000))\n=SUMPRODUCT(--ISTEXT(F2:F5000))"],
        ["Standardise text, removing non-breaking spaces and line breaks.", "=PROPER(TRIM(CLEAN(SUBSTITUTE(C2,CHAR(160),\" \"))))"],
        ["Convert number-like text; blanks mark what failed.", "=IFERROR(NUMBERVALUE(G2,\".\",\",\"),\"\")"],
        ["Flag duplicates on a key built from cleaned columns.", "=IF(COUNTIF(K$2:K2,K2)>1,\"duplicate\",\"\")"],
        ["Flag rule breaks with one TEXTJOIN per row, and count each flag in a log table.", "=COUNTIF(U:U,\"*future date*\")"],
      ],
    },
    glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 8 h30 a6 6 0 0 1 6 6 v44 a4 4 0 0 0 -4 -4 h-32 z"/><path d="M82 8 h-30 a6 6 0 0 0 -2 6 v44 a4 4 0 0 1 4 -4 h28 z"/><line x1="20" y1="20" x2="42" y2="20"/><line x1="20" y1="30" x2="40" y2="30" opacity=".5"/><text x="58" y="34" font-size="13" font-family="monospace" fill="currentColor" stroke="none">{ }</text></svg>`,

    mount(root) {
      let cat = "All", q = "";
      root.innerHTML = Lab.page(this, {
        figure: `<div class="ck-grid" id="list"></div><p id="none" hidden style="color:var(--muted)">No recipe matches. Try another word.</p>`,
        panel: `
          <div class="ctrl"><label>Language for every snippet</label>
            <div class="seg" id="lang">${Lab.code.LANGS.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === Lab.code.get()}">${n}</button>`).join("")}</div></div>
          <div class="ctrl"><label for="q">Search</label><input id="q" type="search" placeholder="e.g. date, zero, join" style="padding:7px 9px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit"></div>
          <div class="ctrl"><label>Problem area</label>
            <div class="seg" id="cat" style="grid-auto-flow:row;grid-template-columns:repeat(2,1fr)">${CATS.map((c) => `<button type="button" data-v="${c}" aria-pressed="${c === cat}">${c}</button>`).join("")}</div></div>
          <div class="readouts" id="ro"></div>
          <p style="font-size:.8rem;color:var(--muted);margin:0">Python uses pandas, R the tidyverse, SQL PostgreSQL (most work in other databases with small changes), Excel Microsoft 365 functions.</p>`,
        notes: `
          <section>
            <h2>Five habits that prevent most cleaning mistakes</h2>
            <ol>
              <li><b>Never overwrite the raw data.</b> Clean into new columns, tables or files.</li>
              <li><b>Read as text, convert on purpose.</b> Automatic type guessing is where leading zeros, long IDs and day-first dates get damaged.</li>
              <li><b>Missing is not zero.</b> Use real blanks (NaN, NA, NULL) for unknown values.</li>
              <li><b>Flag, count, then decide.</b> Every rule produces a flag column and a count. Deleting is a separate, visible choice.</li>
              <li><b>Make it rerunnable.</b> A script or formula chain that runs on next month's file beats a perfect manual clean once.</li>
            </ol>
          </section>
          <section>
            <h2>See them working</h2>
            <p>The <a href="#data-cleaning">step-by-step cleaning page</a> runs several of these recipes on one messy table, so you can switch each step on and off and see its effect on the totals. <a href="#fuzzy-matching">Fuzzy matching</a> shows how near-duplicate names are scored and grouped. For gaps and outliers in time series see <a href="#missing-data">missing data</a>, <a href="#outliers">outliers</a> and <a href="#ts-anomalies">time-series anomalies</a>.</p>
          </section>`,
      });
      const $ = (s) => root.querySelector(s);
      const esc = Lab.code.esc;
      const exTxt = (s) => esc(s).replace(/ /g, "<s>⍽</s>");
      function draw() {
        const words = q.toLowerCase().split(/\s+/).filter(Boolean);
        const hits = RECIPES.filter((r) => (cat === "All" || r[0] === cat) && words.every((w) => [r[1], r[2], r[4], ...r[3].flat()].join(" ").toLowerCase().includes(w)));
        $("#list").innerHTML = hits.map(([c, t, what, ex, pit, see, code]) => `
          <div class="ck-card">
            <span class="ck-cat">${c}</span>
            <h3>${t}</h3>
            <p>${what}</p>
            <div class="ck-ex">${ex.map(([a, b]) => `<span>${exTxt(a)} → <b>${exTxt(b)}</b></span>`).join("")}</div>
            ${Lab.code.block(code)}
            <p class="ck-pit"><b>Watch out:</b> ${pit}</p>
            ${see.length ? `<p style="font-size:.82rem">See it: ${see.map((id) => `<a href="#${id}">${Lab.titleOf(id)}</a>`).join(" · ")}</p>` : ""}
          </div>`).join("");
        $("#none").hidden = hits.length > 0;
        $("#ro").innerHTML = `<div class="ro"><b>Recipes shown</b><span class="num">${hits.length} of ${RECIPES.length}</span></div>`;
      }
      const syncLang = () => $("#lang").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === Lab.code.get())));
      $("#lang").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) Lab.code.set(b.dataset.v); });
      document.addEventListener("lab-code-lang", syncLang);
      $("#cat").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; cat = b.dataset.v; $("#cat").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); });
      $("#q").addEventListener("input", (e) => { q = e.target.value; draw(); });
      draw();
      return () => document.removeEventListener("lab-code-lang", syncLang);
    },
  });
})();
