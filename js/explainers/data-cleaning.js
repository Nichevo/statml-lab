// Data cleaning workbench: a messy order table, cleaning steps you switch on and off, and the same pipeline as code.
(function () {
  // The raw extract: order lines merged from three systems. Every column arrives as text.
  const COLS = ["order", "date", "customer", "region", "sku", "qty", "price"];
  const RAW = [
    ["1001", "2026-03-02", "Acme Ltd", "North", "A-100", "10", "12.50"],
    ["1002", "03/03/2026", "acme ltd. ", "north", "A-100", "12", "$12.50"],
    ["1003", "2026-03-03", "Brightway Foods", "South", "B-200", "5", "40"],
    ["1004", "4 Mar 2026", "BRIGHTWAY FOODS", "Sth", "B-200", "1O", "40.00"],
    ["1005", "2026-03-04", "Cobalt Retail", "", "A-100", "8", "12.5"],
    ["1005", "2026-03-04", "Cobalt Retail ", "", "A-100", "8", "12.5"],
    ["1006", "46086", "Cobalt Retail", "East", "C-300", "20", ""],
    ["1007", "2026-03-05", "Acme Limited", "N", "C-300", "-4", "18.00"],
    ["1008", "05/03/2026", "Delta Supplies", "West", "B-200", "1000", "40"],
    ["1009", "2026-03-06", "Delta Supplies", "west", "A-100", "15", "12.50"],
    ["1001", "2026-03-02", "Acme Ltd", "North", "A-100", "10", "12.50"],
    ["1010", "2027-03-06", "Brightway Foods", "South", "C-300", "6", "18"],
    ["1011", "2026-03-06", "Echo Markets", "East", "Z-999", "3", "25"],
    ["1012", "06/03/2026", "echo markets", "EAST", "B-200", "7", "USD 40"],
    ["1013", "2026-03-07", "Delta Supplies", " West", "C-300", "9", "18,00"],
    ["1014", "2026-03-07", "Acme Ltd", "North", "A-100", "", "12.50"],
  ];
  const PRICE_LIST = { "A-100": 12.5, "B-200": 40, "C-300": 18 };
  const REGION_MAP = { Sth: "South", N: "North", Nth: "North" };
  const CUSTOMER_MAP = { "Acme Ltd.": "Acme Ltd", "Acme Limited": "Acme Ltd" };
  const EXTRACT = "2026-03-08"; // the day the file was pulled: nothing can be later
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  function parseDate(s) {
    let m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/))) return s;
    if ((m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/))) return iso(m[3], +m[2], +m[1]); // this source writes the day first
    if ((m = s.match(/^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/)) && MON[m[2].toLowerCase()]) return iso(m[3], MON[m[2].toLowerCase()], +m[1]);
    if ((m = s.match(/^\d{5}$/))) { const d = new Date(Date.UTC(1899, 11, 30) + +s * 864e5); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
    return null;
  }
  function parseNum(s) {
    let t = s.replace(/USD|[$€£\s]/g, "");
    if (/^-?\d+,\d{2}$/.test(t)) t = t.replace(",", ".");
    t = t.replace(/,/g, "");
    return /^-?\d+(\.\d+)?$/.test(t) ? +t : null;
  }
  // What a spreadsheet SUM would treat as a number without any cleaning.
  const strictNum = (v) => (typeof v === "number" ? v : /^-?\d+(\.\d+)?$/.test(v) ? +v : null);
  const title = (s) => s.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

  const STEPS = [
    ["trim", "Trim spaces and fix case", "‘ west’, ‘north’, ‘EAST’ become West, North, East"],
    ["map", "Map variants to one name", "Sth → South, N → North, Acme Limited → Acme Ltd"],
    ["parse", "Parse numbers and dates", "$12.50, 18,00, 46086, 03/03/2026 become real values"],
    ["dedup", "Remove duplicate rows", "the same order line loaded twice"],
    ["fill", "Fill gaps from reference data", "region from the customer's other orders, price from the price list"],
    ["validate", "Check rules and flag rows", "negative, suspect, future, unknown or missing values"],
  ];
  const ERR = ["qty missing or not a number", "suspect qty (>10× median)", "future date", "date not parsed", "unknown SKU", "price missing"];

  function run(on) {
    const rows = RAW.map((r, i) => {
      const cells = {}; COLS.forEach((c, j) => (cells[c] = r[j]));
      return { i, cells, notes: {}, gone: null, flags: [] };
    });
    const note = (row, c, v, why) => { if (v !== row.cells[c]) { row.notes[c] = (row.notes[c] ? row.notes[c] + "; " : "") + why; row.cells[c] = v; } };
    if (on.trim) rows.forEach((r) => ["customer", "region"].forEach((c) => note(r, c, title(r.cells[c].trim().replace(/\s+/g, " ")), "trimmed / case fixed")));
    if (on.map) rows.forEach((r) => {
      if (REGION_MAP[r.cells.region]) note(r, "region", REGION_MAP[r.cells.region], "mapped");
      if (CUSTOMER_MAP[r.cells.customer]) note(r, "customer", CUSTOMER_MAP[r.cells.customer], "mapped");
    });
    if (on.parse) rows.forEach((r) => {
      const d = parseDate(r.cells.date); if (d) note(r, "date", d, "parsed to ISO date");
      ["qty", "price"].forEach((c) => { const v = r.cells[c]; if (v === "") return; const n = parseNum(v); if (n != null) { if (strictNum(v) == null) note(r, c, n, "text parsed to number"); else r.cells[c] = n; } });
    });
    if (on.dedup) {
      const seen = new Map();
      rows.forEach((r) => { const k = COLS.map((c) => String(r.cells[c])).join("\u0001"); if (seen.has(k)) r.gone = `duplicate of row ${seen.get(k) + 1}`; else seen.set(k, r.i); });
    }
    const live = rows.filter((r) => !r.gone);
    if (on.fill) {
      live.forEach((r) => {
        if (r.cells.region === "") {
          const cnt = {}; live.forEach((o) => { if (o.cells.customer === r.cells.customer && o.cells.region !== "") cnt[o.cells.region] = (cnt[o.cells.region] || 0) + 1; });
          const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
          if (best) note(r, "region", best[0], "filled from the customer's other orders");
        }
        if (r.cells.price === "" && PRICE_LIST[r.cells.sku] != null) note(r, "price", PRICE_LIST[r.cells.sku], "filled from the price list");
      });
    }
    if (on.validate) {
      const qs = live.map((r) => strictNum(r.cells.qty)).filter((v) => v != null).sort((a, b) => a - b);
      const med = qs.length ? (qs[(qs.length - 1) >> 1] + qs[qs.length >> 1]) / 2 : 0;
      live.forEach((r) => {
        const q = strictNum(r.cells.qty), p = strictNum(r.cells.price), d = r.cells.date, isoD = /^\d{4}-\d{2}-\d{2}$/.test(d);
        if (q == null) r.flags.push(ERR[0]);
        if (q != null && q < 0) r.flags.push("return (negative qty)");
        if (q != null && q > 10 * med) r.flags.push(ERR[1]);
        if (isoD && d > EXTRACT) r.flags.push(ERR[2]);
        if (!isoD) r.flags.push(ERR[3]);
        if (PRICE_LIST[r.cells.sku] == null) r.flags.push(ERR[4]);
        if (p == null) r.flags.push(ERR[5]);
      });
    }
    return rows;
  }

  // ---------- the same pipeline as code
  const CODE = {
    load: {
      py: `import re
import pandas as pd

# Read every column as text first, so nothing is silently converted or dropped.
df = pd.read_csv("orders.csv", dtype=str, keep_default_na=False)
price_list = {"A-100": 12.50, "B-200": 40.00, "C-300": 18.00}
print(len(df), "rows loaded")`,
      r: `library(tidyverse)   # includes stringr and lubridate

# Read every column as text first, so nothing is silently converted.
df <- read_csv("orders.csv", col_types = cols(.default = col_character()))
price_list <- c("A-100" = 12.50, "B-200" = 40.00, "C-300" = 18.00)
nrow(df)`,
      sql: `-- PostgreSQL. Load the file into a staging table with every column as text.
CREATE TABLE raw_orders (order_id text, date text, customer text,
                         region text, sku text, qty text, price text);
\\copy raw_orders FROM 'orders.csv' CSV HEADER

CREATE TABLE price_list (sku text PRIMARY KEY, price numeric);
INSERT INTO price_list VALUES ('A-100', 12.50), ('B-200', 40.00), ('C-300', 18.00);`,
      xl: `Sheet "Raw": the file as delivered in A:G (order, date, customer, region, sku, qty, price).
Never edit these columns. Build each cleaned column to the right, one step per column.
Table "Prices": sku, price.   Table "Map": from, to (the spelling fixes).`,
    },
    trim: {
      py: `for col in ["customer", "region"]:
    df[col] = (df[col].str.replace("\\u00a0", " ")          # non-breaking spaces from web pages
                      .str.strip()
                      .str.replace(r"\\s+", " ", regex=True)  # collapse double spaces
                      .str.title())`,
      r: `df <- df |>
  mutate(across(c(customer, region),
                \\(x) str_to_title(str_squish(str_replace_all(x, "\\u00a0", " ")))))`,
      sql: `CREATE TABLE t_trim AS
SELECT order_id, date, sku, qty, price,
       initcap(regexp_replace(btrim(customer), '\\s+', ' ', 'g')) AS customer,
       initcap(regexp_replace(btrim(region),   '\\s+', ' ', 'g')) AS region
FROM raw_orders;`,
      xl: `J2 customer:  =PROPER(TRIM(SUBSTITUTE(C2, CHAR(160), " ")))
K2 region:    =PROPER(TRIM(SUBSTITUTE(D2, CHAR(160), " ")))
TRIM removes leading/trailing spaces and collapses double spaces inside the text.
CHAR(160) is the non-breaking space that TRIM on its own leaves behind.`,
    },
    map: {
      py: `region_map   = {"Sth": "South", "N": "North", "Nth": "North"}
customer_map = {"Acme Ltd.": "Acme Ltd", "Acme Limited": "Acme Ltd"}
df["region"]   = df["region"].replace(region_map)
df["customer"] = df["customer"].replace(customer_map)
# Keep the maps in a file under version control; add to them, don't patch rows by hand.`,
      r: `region_map   <- c("Sth" = "South", "N" = "North", "Nth" = "North")
customer_map <- c("Acme Ltd." = "Acme Ltd", "Acme Limited" = "Acme Ltd")
df <- df |> mutate(
  region   = coalesce(unname(region_map[region]), region),
  customer = coalesce(unname(customer_map[customer]), customer))`,
      sql: `CREATE TABLE t_map AS
SELECT order_id, date, sku, qty, price,
       CASE customer WHEN 'Acme Ltd.' THEN 'Acme Ltd'
                     WHEN 'Acme Limited' THEN 'Acme Ltd' ELSE customer END AS customer,
       CASE region WHEN 'Sth' THEN 'South' WHEN 'N' THEN 'North'
                   WHEN 'Nth' THEN 'North' ELSE region END AS region
FROM t_trim;
-- With many variants, keep them in a mapping table and LEFT JOIN it instead.`,
      xl: `L2 customer:  =XLOOKUP(J2, Map[from], Map[to], J2)
M2 region:    =XLOOKUP(K2, Map[from], Map[to], K2)
The 4th argument returns the value unchanged when it isn't in the map.`,
    },
    parse: {
      py: `def to_number(s):
    s = re.sub(r"USD|[$€£\\s]", "", s)
    if re.fullmatch(r"-?\\d+,\\d{2}", s):     # decimal comma: 18,00 -> 18.00
        s = s.replace(",", ".")
    return pd.to_numeric(s.replace(",", ""), errors="coerce")   # "1O" -> NaN, not 1

def to_date(s):
    if re.fullmatch(r"\\d{5}", s):            # Excel serial number
        return pd.Timestamp("1899-12-30") + pd.Timedelta(days=int(s))
    if "/" in s:                               # this source writes the day first
        return pd.to_datetime(s, format="%d/%m/%Y", errors="coerce")
    return pd.to_datetime(s, errors="coerce")  # 2026-03-02, 4 Mar 2026

df["qty"]   = df["qty"].map(to_number)
df["price"] = df["price"].map(to_number)
df["date"]  = df["date"].map(to_date)`,
      r: `to_number <- function(x) {
  x <- str_remove_all(x, "USD|[$€£\\\\s]")
  x <- if_else(str_detect(x, "^-?\\\\d+,\\\\d{2}$"), str_replace(x, ",", "."), x)
  suppressWarnings(as.numeric(str_remove_all(x, ",")))   # "1O" -> NA
  # not readr::parse_number(): it would quietly read "1O" as 1
}
to_date <- function(x) {
  out <- as_date(parse_date_time(x, orders = c("Ymd", "dmY", "d b Y"), quiet = TRUE))
  serial <- !is.na(x) & str_detect(x, "^\\\\d{5}$")      # Excel serial numbers
  out[serial] <- as_date(as.numeric(x[serial]), origin = "1899-12-30")
  out
}
df <- df |> mutate(qty = to_number(qty), price = to_number(price), date = to_date(date))`,
      sql: `CREATE TABLE t_parse AS
SELECT order_id, customer, region, sku,
  CASE WHEN date ~ '^\\d{5}$'               THEN DATE '1899-12-30' + date::int
       WHEN date ~ '^\\d{2}/\\d{2}/\\d{4}$'    THEN to_date(date, 'DD/MM/YYYY')
       WHEN date ~ '^\\d{4}-\\d{2}-\\d{2}$'    THEN date::date
       WHEN date ~ '^\\d{1,2} [A-Za-z]{3} \\d{4}$' THEN to_date(date, 'DD Mon YYYY')
  END AS date,
  CASE WHEN q ~ '^-?\\d+(\\.\\d+)?$' THEN q::numeric END AS qty,    -- '1O' -> NULL
  CASE WHEN p ~ '^-?\\d+(\\.\\d+)?$' THEN p::numeric END AS price
FROM (SELECT *,
        regexp_replace(qty, '\\s', '', 'g') AS q,
        regexp_replace(regexp_replace(price, 'USD|[$€£\\s]', '', 'g'),
                       '^(-?\\d+),(\\d{2})$', '\\1.\\2') AS p
      FROM t_map) s;`,
      xl: `N2 date:   =IF(ISNUMBER(B2), B2,
             IF(ISNUMBER(FIND("/", B2)), DATE(RIGHT(B2,4), MID(B2,4,2), LEFT(B2,2)),
             IFERROR(DATEVALUE(B2), "")))          format N as a date
O2 qty:    =IFERROR(VALUE(TRIM(F2)), "")
P2 price:  =IFERROR(VALUE(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(TRIM(G2), "USD", ""), "$", ""), ",", ".")), "")
Excel already stores 2026-03-02 and 46086 as date numbers, so ISNUMBER catches both.
The comma swap is right for 18,00 but wrong for 1,250.00: check which your data has.`,
    },
    dedup: {
      py: `before = len(df)
df = df.drop_duplicates()                       # identical in every column
# by key instead, keeping the latest version:
# df = df.sort_values("loaded_at").drop_duplicates(["order", "sku"], keep="last")
print(before - len(df), "duplicate rows removed")`,
      r: `before <- nrow(df)
df <- df |> distinct()          # or: distinct(order, sku, .keep_all = TRUE)
before - nrow(df)`,
      sql: `CREATE TABLE t_dedup AS
SELECT DISTINCT * FROM t_parse;
-- one row per key instead:
-- SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id, sku
--                ORDER BY date DESC) AS rn FROM t_parse) x WHERE rn = 1;`,
      xl: `Q2 key:   =TEXTJOIN("|", FALSE, A2, N2, L2, M2, E2, O2, P2)
R2 dup?:  =IF(COUNTIF(Q$2:Q2, Q2) > 1, "duplicate", "")
Flag first, then filter, so you can see what was removed.
(Data > Remove Duplicates deletes rows with no record of which ones.)`,
    },
    fill: {
      py: `df["region"] = df["region"].replace("", pd.NA)
usual = (df.dropna(subset=["region"])
           .groupby("customer")["region"].agg(lambda s: s.mode().iat[0]))
df["region_filled"] = df["region"].isna()          # keep a record of what was filled
df["region"] = df["region"].fillna(df["customer"].map(usual))
df["price_filled"] = df["price"].isna()
df["price"] = df["price"].fillna(df["sku"].map(price_list))`,
      r: `usual <- df |> filter(!is.na(region)) |> count(customer, region) |>
  slice_max(n, n = 1, by = customer, with_ties = FALSE) |>
  select(customer, usual_region = region)
df <- df |> left_join(usual, by = "customer") |>
  mutate(region_filled = is.na(region), price_filled = is.na(price),
         region = coalesce(region, usual_region),
         price  = coalesce(price, unname(price_list[sku]))) |>
  select(-usual_region)`,
      sql: `CREATE TABLE t_fill AS
WITH usual AS (
  SELECT DISTINCT ON (customer) customer, region AS usual_region
  FROM t_dedup WHERE region IS NOT NULL AND region <> ''
  GROUP BY customer, region
  ORDER BY customer, count(*) DESC)
SELECT d.order_id, d.date, d.customer, d.sku, d.qty,
       COALESCE(NULLIF(d.region, ''), u.usual_region) AS region,
       NULLIF(d.region, '') IS NULL                  AS region_filled,
       COALESCE(d.price, pl.price)                   AS price,
       d.price IS NULL                               AS price_filled
FROM t_dedup d
LEFT JOIN usual u      ON u.customer = d.customer
LEFT JOIN price_list pl ON pl.sku = d.sku;`,
      xl: `S2 region:  =IF(M2<>"", M2, IFERROR(INDEX(FILTER(M$2:M$17, (L$2:L$17=L2)*(M$2:M$17<>"")), 1), ""))
T2 price:   =IF(P2<>"", P2, XLOOKUP(E2, Prices[sku], Prices[price], ""))
The region formula takes the first known region on the customer's other rows;
a customer master table with XLOOKUP is better when you have one.`,
    },
    validate: {
      py: `extract_date = pd.Timestamp("2026-03-08")
med = df["qty"].median()
rules = {
    "qty missing or not a number": df["qty"].isna(),
    "return (negative qty)":       df["qty"] < 0,
    "suspect qty (>10x median)":   df["qty"] > 10 * med,
    "future date":                 df["date"] > extract_date,
    "date not parsed":             df["date"].isna(),
    "unknown SKU":                 ~df["sku"].isin(list(price_list)),
    "price missing":               df["price"].isna(),
}
df["flags"] = ""
for name, bad in rules.items():
    df.loc[bad, "flags"] += name + "; "
for name, bad in rules.items():
    print(f"{bad.sum():3d}  {name}")            # a count per rule, every run

use = (df["flags"] == "") | (df["flags"] == "return (negative qty); ")
revenue = (df.loc[use, "qty"] * df.loc[use, "price"]).sum()`,
      r: `extract_date <- as_date("2026-03-08")
df <- df |> mutate(
  f_qty     = is.na(qty),
  f_return  = !is.na(qty) & qty < 0,
  f_suspect = !is.na(qty) & qty > 10 * median(qty, na.rm = TRUE),
  f_future  = !is.na(date) & date > extract_date,
  f_date    = is.na(date),
  f_sku     = !sku %in% names(price_list),
  f_price   = is.na(price),
  exclude   = f_qty | f_suspect | f_future | f_date | f_sku | f_price)
df |> summarise(across(starts_with("f_"), sum))     # a count per rule
df |> filter(!exclude) |> summarise(revenue = sum(qty * price))`,
      sql: `CREATE TABLE t_valid AS
SELECT t.*,
  concat_ws('; ',
    CASE WHEN qty IS NULL        THEN 'qty missing or not a number' END,
    CASE WHEN qty < 0            THEN 'return (negative qty)' END,
    CASE WHEN qty > 10 * m.med   THEN 'suspect qty' END,
    CASE WHEN date > DATE '2026-03-08' THEN 'future date' END,
    CASE WHEN date IS NULL       THEN 'date not parsed' END,
    CASE WHEN NOT EXISTS (SELECT 1 FROM price_list p WHERE p.sku = t.sku)
                                 THEN 'unknown SKU' END,
    CASE WHEN price IS NULL      THEN 'price missing' END) AS flags
FROM t_fill t
CROSS JOIN (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY qty) AS med
            FROM t_fill) m;

SELECT sum(qty * price) AS revenue
FROM t_valid WHERE flags IN ('', 'return (negative qty)');`,
      xl: `U2 flags: =TEXTJOIN("; ", TRUE,
            IF(O2="", "qty missing or not a number", ""),
            IF(N(O2)<0, "return", ""),
            IF(N(O2)>10*MEDIAN(O$2:O$17), "suspect qty", ""),
            IF(N2="", "date not parsed", IF(N2>DATE(2026,3,8), "future date", "")),
            IF(ISNA(XMATCH(E2, Prices[sku])), "unknown SKU", ""),
            IF(T2="", "price missing", ""))
V2 use?:   =IF(AND(R2="", OR(U2="", U2="return")), "yes", "no")
W2 value:  =IF(V2="yes", O2*T2, 0)          revenue: =SUM(W2:W17)
N() matters: in Excel a blank-looking "" counts as bigger than every number.`,
    },
  };

  Lab.register({
    id: "data-cleaning",
    group: "Data cleaning",
    title: "Cleaning a messy table, step by step",
    blurb: "Sixteen order lines from three systems: stray spaces, five spellings of a region, prices stored as text, a date as 46086, duplicates. Switch each cleaning step on and watch the totals change, with the code in Python, R, SQL or Excel.",
    lede: "Most of the work in any analysis happens before the analysis. This table is a merged extract of order lines, with the problems real extracts have. Each cleaning step on the right is one idea; switch them on one at a time and watch what happens to the revenue by region and to the row count. Under the table the same pipeline is written out as code you can copy, in the language you work in.",
    quiz: [
      ["Why does 'Remove duplicates' find more duplicates after trimming spaces?", "Row 6 is row 5 with a trailing space in the customer name. To a computer 'Cobalt Retail' and 'Cobalt Retail ' are different text, so the rows only become identical once the spaces are gone. Standardise first, then de-duplicate."],
      ["Before parsing, why is the revenue so far off?", "Prices like '$12.50', '18,00' and 'USD 40' are text, so a SUM or a numeric column just skips them, without any error. Text that looks like a number is one of the most common silent errors in spreadsheets."],
      ["The suspect quantity of 1000 is probably 10 with extra zeros. Why flag it rather than change it to 10?", "You don't know that it's 10. It might be 100, or a real bulk order. Flagging keeps the decision with someone who can check the source. A cleaned table should never contain guesses that nobody can trace."],
      ["Is the negative quantity an error?", "Usually not: it's a return or a credit note. Deleting it would overstate sales. Keep it, mark it, and decide per analysis whether returns belong (net sales: yes; demand for forecasting: often handled separately)."],
      ["05/03/2026: is that 5 March or 3 May?", "You can't tell from the value. Here the source system is known to write the day first. When you don't know, look for a value above 12 in the first position (like 25/03) to settle which convention the column uses, and never let the software guess row by row."],
    ],
    deeper: [
      ["Wickham (2014), Tidy Data", "https://doi.org/10.18637/jss.v059.i10", "one row per observation, one column per variable: the target shape for cleaned data"],
      ["Broman & Woo (2018), Data Organization in Spreadsheets", "https://doi.org/10.1080/00031305.2017.1375989", "12 practical rules for spreadsheets that stay clean"],
      ["de Jonge & van der Loo, An introduction to data cleaning with R (Statistics Netherlands)", "https://cran.r-project.org/doc/contrib/de_Jonge+van_der_Loo-Introduction_to_data_cleaning_with_R.pdf", "free 50-page guide: raw → technically correct → consistent data"],
      ["Rahm & Do (2000), Data Cleaning: Problems and Current Approaches", "http://sites.computer.org/debull/A00DEC-CD.pdf", "the classic map of data quality problems, single-source and multi-source"],
      ["Chu, Ilyas, Krishnan & Wang (2016), Data Cleaning: Overview and Emerging Challenges", "https://doi.org/10.1145/2882903.2912574", "survey of error detection and repair"],
      ["R for Data Science (2e), Data tidying", "https://r4ds.hadley.nz/data-tidy.html", "free book chapter with worked tidyverse code"],
      ["pandas user guide: Working with missing data", "https://pandas.pydata.org/docs/user_guide/missing_data.html", "how pandas represents and fills gaps"],
    ],
    diy: {
      intro: "The raw extract sits untouched in A:G of a sheet called Raw (order, date, customer, region, sku, qty, price), rows 2 to 17. Every cleaned column is built to the right, so each step can be checked against the original.",
      steps: [
        ["Profile first: how many blanks, how many distinct region spellings, how many prices are text.", "=COUNTBLANK(D2:D17)\n=ROWS(UNIQUE(D2:D17))\n=SUMPRODUCT(--ISTEXT(G2:G17))"],
        ["Trim and fix case (also replace the non-breaking spaces that TRIM misses).", "J2: =PROPER(TRIM(SUBSTITUTE(C2,CHAR(160),\" \")))"],
        ["Map variants through a two-column table called Map (from, to).", "L2: =XLOOKUP(J2,Map[from],Map[to],J2)"],
        ["Turn text into numbers: remove currency text, switch a decimal comma, and leave a blank if it still isn't a number.", "P2: =IFERROR(VALUE(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(TRIM(G2),\"USD\",\"\"),\"$\",\"\"),\",\",\".\")),\"\")"],
        ["Turn day-first text dates into real dates, keeping values Excel already reads as dates.", "N2: =IF(ISNUMBER(B2),B2,IF(ISNUMBER(FIND(\"/\",B2)),DATE(RIGHT(B2,4),MID(B2,4,2),LEFT(B2,2)),IFERROR(DATEVALUE(B2),\"\")))"],
        ["Build a key from the cleaned columns and flag repeats.", "Q2: =TEXTJOIN(\"|\",FALSE,A2,N2,L2,M2,E2,O2,P2)\nR2: =IF(COUNTIF(Q$2:Q2,Q2)>1,\"duplicate\",\"\")"],
        ["Fill a missing price from the price list.", "T2: =IF(P2<>\"\",P2,XLOOKUP(E2,Prices[sku],Prices[price],\"\"))"],
        ["Flag rule breaks in one column. N() stops a blank from counting as a huge number.", "U2: =TEXTJOIN(\"; \",TRUE,IF(O2=\"\",\"qty missing\",\"\"),IF(N(O2)<0,\"return\",\"\"),IF(N(O2)>10*MEDIAN(O$2:O$17),\"suspect qty\",\"\"),IF(N2>DATE(2026,3,8),\"future date\",\"\"),IF(ISNA(XMATCH(E2,Prices[sku])),\"unknown SKU\",\"\"))"],
        ["Count the flags by reason, and compare the total before and after cleaning.", "=COUNTIF(U2:U17,\"*suspect*\")\n=SUMPRODUCT(--(R2:R17=\"\"),--(U2:U17=\"\"),O2:O17,T2:T17)"],
      ],
    },
    glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="8" width="40" height="48" rx="3"/><line x1="6" y1="20" x2="46" y2="20"/><line x1="6" y1="32" x2="46" y2="32" stroke-dasharray="3 3"/><line x1="6" y1="44" x2="46" y2="44"/><path d="M52 32 H64" /><path d="M60 27 L65 32 L60 37"/><rect x="70" y="8" width="20" height="48" rx="3" stroke="var(--accent)"/><line x1="70" y1="20" x2="90" y2="20" stroke="var(--accent)"/><line x1="70" y1="32" x2="90" y2="32" stroke="var(--accent)"/><line x1="70" y1="44" x2="90" y2="44" stroke="var(--accent)"/></svg>`,

    mount(root) {
      const on = { trim: false, map: false, parse: false, dedup: false, fill: false, validate: false };
      let exclude = true;
      root.innerHTML = Lab.page(this, {
        figure: `
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">Revenue by region, as the data stands</h4>
            <div class="dc-bars" id="bars"></div>
            <p class="hint" id="barNote" style="margin:8px 0 0;font-size:.8rem;color:var(--muted)"></p>
          </div>
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">The table <span id="tblNote" style="text-transform:none;letter-spacing:0;font-weight:400"></span></h4>
            <div style="overflow:auto;max-height:520px"><table class="dc-table" id="tbl"></table></div>
            <p style="margin:8px 0 0;font-size:.78rem;color:var(--muted)">Shaded cells were changed by a step (hover to see the original). <span class="ws">·</span> marks a hidden space. Struck-through rows were removed as duplicates; faded rows are left out of the totals.</p>
          </div>
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">The same pipeline as code</h4>
            <div id="code"></div>
          </div>`,
        panel: `
          <div class="ctrl"><label>Cleaning steps (run in this order)</label>
            <div class="dc-steps" id="steps">${STEPS.map(([k, t, d]) => `<label><input type="checkbox" data-k="${k}"><span>${t}<small>${d}</small></span></label>`).join("")}</div></div>
          <div class="ctrl"><label>Rows with error flags</label>
            <div class="seg" id="excl"><button type="button" data-v="1" aria-pressed="true">Leave out of totals</button><button type="button" data-v="0" aria-pressed="false">Keep in totals</button></div></div>
          <div class="readouts" id="ro"></div>
          <div class="btns"><button class="btn" id="all" type="button">All steps on</button><button class="btn" id="none" type="button">Raw data</button></div>`,
        notes: `
          <section>
            <h2>What each step fixes</h2>
            <ul>
              <li><b>Trim and case.</b> ‘West’, ‘ West’ and ‘west’ are three different strings to a computer, so a pivot table gives each its own row. Trimming and a consistent case collapses most variants.</li>
              <li><b>Mapping.</b> Abbreviations and alternative names (‘Sth’, ‘Acme Limited’) need an explicit list of fixes. Keep that list as a table or file you can review and add to, never as edits typed into the data. For many near-miss spellings see <a href="#fuzzy-matching">fuzzy matching</a>.</li>
              <li><b>Parsing.</b> Text that looks like a number is skipped by sums without warning. Dates arrive as ISO text, day-first text, month names and Excel serial numbers (days since 30 Dec 1899). Parse each format explicitly and make anything unparseable blank, not zero.</li>
              <li><b>Duplicates.</b> The same line loaded twice doubles its revenue. Deciding what counts as ‘the same’ is a business rule: identical rows, or the same order and SKU?</li>
              <li><b>Filling from reference data.</b> A missing price can come from the price list, a missing region from the customer's other orders. Keep a column saying the value was filled. For filling gaps in a time series, see <a href="#missing-data">missing data</a>.</li>
              <li><b>Rules and flags.</b> Write down what valid data looks like and test every row: quantity is a number, dates are not in the future, SKUs exist in the master. Flag, count and review; don't silently delete.</li>
            </ul>
          </section>
          <section>
            <h2>An order that works</h2>
            <ol>
              <li>Keep the raw file untouched and read every column as text.</li>
              <li>Profile: counts, blanks, distinct values, min and max per column.</li>
              <li>Standardise text, then map variants.</li>
              <li>Parse types; anything that fails becomes missing, never zero.</li>
              <li>De-duplicate on the cleaned values.</li>
              <li>Fill from trusted reference data, and mark what was filled.</li>
              <li>Validate with explicit rules; count flags by reason every run.</li>
              <li>Write a log: rows in, rows out, changes per step. Fix the cause at the source if you can.</li>
            </ol>
            <p>Try it: switch on only ‘Remove duplicate rows’ and note the row count. Then add ‘Trim spaces’: one more duplicate appears. Order matters.</p>
          </section>
          <section>
            <h2>Related</h2>
            <p><a href="#cleaning-cookbook">The data cleaning cookbook</a> has 20 more recipes with code. Then <a href="#outliers">outliers</a>, <a href="#missing-data">missing data</a>, <a href="#fuzzy-matching">fuzzy matching</a>, and the <a href="#case-cold-brew">cold brew case study</a>, which starts by cleaning a sales history.</p>
          </section>`,
      });
      const $ = (s) => root.querySelector(s);
      const esc = Lab.code.esc;
      const money = (v) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const show = (v) => {
        if (typeof v === "number") return esc(String(v));
        if (v === "") return `<span style="color:var(--muted)">(blank)</span>`;
        return esc(v).replace(/^ +| +$/g, (m) => `<span class="ws">${"·".repeat(m.length)}</span>`);
      };

      function draw() {
        const rows = run(on), live = rows.filter((r) => !r.gone);
        const isErr = (r) => r.flags.some((f) => ERR.includes(f));
        const counted = live.filter((r) => !(exclude && on.validate && isErr(r)));
        let rev = 0, skipped = 0; const byReg = new Map();
        counted.forEach((r) => {
          const q = strictNum(r.cells.qty), p = strictNum(r.cells.price);
          if (q == null || p == null) { skipped++; return; }
          rev += q * p; byReg.set(r.cells.region, (byReg.get(r.cells.region) || 0) + q * p);
        });
        // bars
        const regs = [...byReg.entries()].sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...regs.map(([, v]) => Math.abs(v)));
        $("#bars").innerHTML = regs.map(([k, v]) => `<div class="dc-bar"><span class="lab" title="${esc(JSON.stringify(k))}">${k === "" ? "(blank)" : "‘" + show(k) + "’"}</span><span class="trk"><span class="fill" style="display:block;width:${Math.max(0, (v / mx) * 100)}%;${v < 0 ? "background:var(--bad)" : ""}"></span></span><span class="v">${money(v)}</span></div>`).join("");
        $("#barNote").textContent = regs.length > 4 ? `${regs.length} bars for what should be 4 regions: every spelling is its own group.` : regs.length === 4 ? "Four regions, as there should be." : "";
        // table
        const hd = `<tr><th>#</th>${COLS.map((c) => `<th>${c}</th>`).join("")}<th>flags</th></tr>`;
        $("#tbl").innerHTML = hd + rows.map((r) => {
          const cls = r.gone ? "gone" : exclude && on.validate && isErr(r) ? "excl" : "";
          const tds = COLS.map((c) => {
            const v = r.cells[c], ch = r.notes[c], numCol = c === "qty" || c === "price";
            const bad = numCol && v !== "" && strictNum(v) == null;
            return `<td class="mono${ch ? " chg" : ""}${bad ? " bad" : ""}"${ch ? ` title="was ‘${esc(RAW[r.i][COLS.indexOf(c)])}’: ${esc(ch)}"` : ""}>${show(v)}</td>`;
          }).join("");
          const fl = r.gone ? `<span class="dc-flag info">${r.gone}</span>` : r.flags.map((f) => `<span class="dc-flag${ERR.includes(f) ? "" : " info"}">${f}</span>`).join("");
          return `<tr class="${cls}"><td class="mono" style="color:var(--muted)">${r.i + 1}</td>${tds}<td>${fl}</td></tr>`;
        }).join("");
        const nChg = rows.reduce((s, r) => s + Object.keys(r.notes).length, 0);
        $("#tblNote").textContent = `· ${live.length} of ${rows.length} rows · ${nChg} cells changed`;
        // readouts
        const distinct = (c) => new Set(live.map((r) => r.cells[c])).size;
        const textNums = live.reduce((s, r) => s + ["qty", "price"].filter((c) => r.cells[c] !== "" && strictNum(r.cells[c]) == null).length, 0);
        const blanks = live.reduce((s, r) => s + COLS.filter((c) => r.cells[c] === "").length, 0);
        const keys = live.map((r) => COLS.map((c) => String(r.cells[c])).join("|")), dups = keys.length - new Set(keys).size;
        const nErr = live.filter(isErr).length;
        $("#ro").innerHTML = [
          ["Rows", live.length],
          ["Region spellings", distinct("region")],
          ["Customer spellings", distinct("customer")],
          ["Numbers stored as text", textNums ? `<span class="pill bad">${textNums}</span>` : "0"],
          ["Blank cells", blanks],
          ["Exact duplicate rows left", dups ? `<span class="pill bad">${dups}</span>` : "0"],
          ["Rows with error flags", on.validate ? nErr : "not checked"],
          ["Rows not summed (text / blank)", skipped],
          ["Revenue", `<b>${money(rev)}</b>`],
        ].map(([n, v]) => `<div class="ro"><b>${n}</b><span class="num">${v}</span></div>`).join("");
        // code
        const lang = Lab.code.get();
        const parts = [["load", "Load"], ...STEPS.map(([k, t]) => [k, t])];
        const com = lang === "sql" ? "--" : lang === "xl" ? "'" : "#";
        const pick = (l) => parts.map(([k, t]) => `${com} ── ${t}${k !== "load" && !on[k] ? "   (switched off above)" : ""} ──\n${CODE[k][l]}`).join("\n\n");
        $("#code").innerHTML = Lab.code.block({ py: pick("py"), r: pick("r"), sql: pick("sql"), xl: pick("xl") },
          { note: "Each block assumes the ones above it have run. SQL is written for PostgreSQL. In Excel each step is a new column next to the raw data." });
      }

      $("#steps").addEventListener("change", (e) => { const k = e.target.dataset.k; if (k) { on[k] = e.target.checked; draw(); } });
      $("#excl").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $("#excl").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); exclude = b.dataset.v === "1"; draw(); });
      const setAll = (v) => { Object.keys(on).forEach((k) => (on[k] = v)); root.querySelectorAll("#steps input").forEach((i) => (i.checked = v)); draw(); };
      $("#all").addEventListener("click", () => setAll(true));
      $("#none").addEventListener("click", () => setAll(false));
      draw();
      return null;
    },
  });
})();
