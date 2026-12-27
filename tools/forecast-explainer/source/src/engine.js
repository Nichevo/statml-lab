// Everything that is not the screen: reading the model's output file, checking its breakdown, adding it up. Nothing is fitted.
// Written as one function with no outside references, so it can run in a Web Worker, on the page, or in Node.
function makeEngine() {
  "use strict";
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const median = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const fail = (msg) => { const e = new Error(msg); e.friendly = true; throw e; };

  // ---------- reading the file
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "").replace(/^sep=(.)\r?\n/i, "");
    let head = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i]; if (c === '"') q = !q; if (!q && (c === "\n" || c === "\r")) break; head += c; }
    const bare = head.replace(/"[^"]*"/g, ""), count = (d) => bare.split(d).length - 1;
    const delim = [",", ";", "\t", "|"].sort((a, b) => count(b) - count(a))[0];
    if (!count(delim)) fail("Only one column was found. The file needs at least a date column and a forecast column, separated by commas, semicolons or tabs.");
    const rows = []; let row = [], cell = "", inQ = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += c; }
      else if (c === '"' && cell.trim() === "") { inQ = true; cell = ""; }
      else if (c === delim) { row.push(cell.trim()); cell = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell.trim()); cell = ""; if (row.some((v) => v !== "")) rows.push(row); row = []; }
      else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell.trim()); if (row.some((v) => v !== "")) rows.push(row); }
    if (rows.length < 3) fail("The file has fewer than two rows of data.");
    const names = rows[0].map((h, i) => h || "Column " + (i + 1)), seen = {};
    names.forEach((h, i) => { if (seen[h]) names[i] = h + " (" + ++seen[h] + ")"; else seen[h] = 1; });
    const cols = names.map((_, j) => { const c = new Array(rows.length - 1); for (let i = 1; i < rows.length; i++) c[i - 1] = rows[i][j] === undefined ? "" : rows[i][j]; return c; });
    let comma = 0, point = 0;
    for (const c of cols) for (let i = 0; i < Math.min(c.length, 400); i++) { if (/^-?\d+,\d{1,2}$|^-?\d{1,3}(\.\d{3})+,\d+$|^-?0,\d+$/.test(c[i])) comma++; if (/^-?\d*\.\d{1,2}$|^-?\d{1,3}(,\d{3})+\.\d+$/.test(c[i])) point++; }
    return { names, cols, n: rows.length - 1, delim, decComma: comma > point };
  }
  const BLANK = /^(|na|n\/a|#n\/a|nan|null|none|-|\.|#value!|#ref!|#div\/0!)$/i;
  function num(s, decComma) {
    if (BLANK.test(s)) return NaN;
    if (/^(true|yes|y)$/i.test(s)) return 1; if (/^(false|no|n)$/i.test(s)) return 0;
    let t = s, neg = false; if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
    t = t.replace(/[\s\u00a0$£€¥%]/g, "").replace(/^(nzd|aud|usd)/i, "");
    t = decComma ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return NaN;
    return neg ? -t : +t;
  }
  const day = (y, m, d) => { if (y < 100) y += y < 70 ? 2000 : 1900; if (m < 1 || m > 12 || d < 1 || d > 31) return NaN; const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCMonth() === m - 1 ? t / 864e5 : NaN; };
  const isoWeek = (y, w) => { const j4 = day(y, 1, 4), dow = (new Date(j4 * 864e5).getUTCDay() + 6) % 7; return w >= 1 && w <= 53 ? j4 - dow + (w - 1) * 7 : NaN; };
  const mon = (s) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
  function dateOf(s, mdy, loose) {
    let m;
    if ((m = /^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:[T ].*)?$/.exec(s))) return day(+m[1], +m[2], m[3] ? +m[3] : 1);
    if ((m = /^(\d{4})[- ]?W(?:k|eek)?[- ]?(\d{1,2})$/i.exec(s))) return isoWeek(+m[1], +m[2]);
    if ((m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?:[T ,].*)?$/.exec(s))) return mdy ? day(+m[3], +m[1], +m[2]) : day(+m[3], +m[2], +m[1]);
    if ((m = /^(?:[a-z]{3,9},? )?(\d{1,2})[- ]([a-z]{3,9})[- ,]+(\d{4}|\d{2})(?: .*)?$/i.exec(s)) && mon(m[2])) return day(+m[3], mon(m[2]), +m[1]);
    if ((m = /^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})$/i.exec(s)) && mon(m[1])) return day(+m[3], mon(m[1]), +m[2]);
    if ((m = /^([a-z]{3,9})[- ']+(\d{4}|\d{2})$/i.exec(s)) && mon(m[1])) return day(+m[2], mon(m[1]), 1);
    if ((m = /^(\d{4})[- ]([a-z]{3,9})(?:[- ](\d{1,2}))?$/i.exec(s)) && mon(m[2])) return day(+m[1], mon(m[2]), m[3] ? +m[3] : 1);
    if ((m = /^(\d{4})[- ]?Q([1-4])$/i.exec(s))) return day(+m[1], m[2] * 3 - 2, 1);
    if (loose) {
      if ((m = /^((?:19|20)\d{2})(\d{2})(\d{2})$/.exec(s))) return day(+m[1], +m[2], +m[3]);
      if ((m = /^((?:19|20)\d{2})(\d{2})$/.exec(s))) return +m[2] <= 12 ? day(+m[1], +m[2], 1) : NaN;
      if (/^\d{5}(\.\d+)?$/.test(s) && +s > 20000 && +s < 60000) return Math.floor(+s) - 25569;
    }
    return NaN;
  }
  // day/month or month/day: a value above 12 settles it; otherwise the order that gives the most regular spacing wins
  function dateOrder(col) {
    let first = false, second = false, any = false; const s = [...new Set(col)];
    for (const v of s) { const m = /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})/.exec(v); if (m) { any = true; if (+m[1] > 12) first = true; if (+m[2] > 12) second = true; } }
    if (!any) return { mdy: false, unsure: false }; if (first !== second) return { mdy: second, unsure: false };
    const reg = (mdy) => { const d = s.map((v) => dateOf(v, mdy)).filter((v) => v === v).sort((a, b) => a - b), g = {}; let top = 0; for (let i = 1; i < d.length; i++) top = Math.max(top, (g[d[i] - d[i - 1]] = (g[d[i] - d[i - 1]] || 0) + 1)); return top / Math.max(1, d.length - 1); };
    const a = reg(false), b = reg(true); return { mdy: b > a + 0.1, unsure: Math.abs(a - b) <= 0.1 };
  }

  // ---------- what is each column?
  const RX = {
    date: /date|week|month|period|^day$|^ds$|time/i, made: /cutoff|cut.off|origin|run.?date|run.?id|created|made|as.?of|snapshot|version|issued|horizon|steps?.?ahead|weeks?.?ahead|months?.?ahead|lead.?time/i,
    fcBest: /^(y.?hat|y.?pred|pred|preds|prediction|predicted|predictions?|forecast|fcst|fc|model|output|fitted|estimate)$/i, fc: /forecast|fcst|predict|y.?hat|\bpred\b|fitted/i,
    actBest: /^(y|actuals?|sales|units?|qty|quantity|volume|demand|target|label|observed|y.?true|units? sold|sales units|sales qty|sales volume|count)$/i, act: /actual|observed|y.?true|units|qty|quantity|sold|sales|demand/i,
    base: /^(base|baseline|bias|intercept|expected|expected.?value|base.?value|average.?prediction|constant|e.?f.?x.?)$/i,
    contrib: /^(shap|contrib|contribution|phi|effect|impact|attribution|component|comp)(?:[ _.:-]*(?:value|values|of))?[ _.:(-]+(.+?)\)?$|^(.+?)[ _.:(-]+(shap|contrib|contribution|phi|effect|impact|attribution|component)(?:[ _]*(?:value|values))?\)?$/i,
    group: /product|sku|item|store|shop|branch|region|area|categor|brand|channel|customer|warehouse|\bdc\b|site|location|market|country|state|family|department|dept|segment|range|group|plant|description|material|article|supplier|unique.?id|series/i,
    bound: /lower|upper|\blo\b|\bhi\b|p10|p50|p90|quantile|interval|conf|error|residual|\bape\b|mape|wape/i,
  };
  // which part does a feature belong to? the person can change every one of these
  const KINDS = [["promo", "Promotion", /promo|disc|offer|display|deal|special|catalog|leaflet|flyer|mailer|markdown|advert|\bads?\b|media|campaign|marketing/i], ["oth", "Other offers", /cannibal|competitor|other.?(offer|promo|disc)|cross/i], ["price", "Price", /price|rrp|\basp\b/i], ["hol", "Holiday", /holiday|event|easter|christmas|xmas|school/i], ["temp", "Weather", /temp|rain|weather|sunshine|snow|humid|wind/i],
    ["ly", "Last year", /lag.?(52|51|53|364|365|12)\b|last.?year|\bly\b|year.?ago|seasonal.?lag|yoy/i], ["recent", "Recent sales", /lag|roll|moving|\bma\d*\b|ewm|recent|momentum|last|prev|avg.?\d|mean.?\d|std.?\d|volatil|diff|autoreg|^ar\d*$/i], ["trend", "Growth", /trend|time.?(index|idx|step)|growth|^t$|^year$|^yr$|days.?since|elapsed|level/i], ["season", "Season", /season|month|week|quarter|day.?of|\bdow\b|\bdoy\b|\bwoy\b|\bsin|\bcos|fourier|yearly|monthly|weekday/i], ["item", "Item and store", /product|sku|item|store|shop|branch|region|area|categor|brand|channel|customer|family|department|dept|segment|cluster|size|_id$|\bid\b/i]];
  const words = (s) => String(s).replace(/_+/g, " ").trim(), kindOf = (n) => { const w = words(n), k = (w.match(KINDS[1][2]) && KINDS[1]) || KINDS.find((q) => q[2].test(w)); return k ? { kind: k[0], part: k[1] } : { kind: "driver", part: w[0].toUpperCase() + w.slice(1) }; };
  const key = (s) => words(s).toLowerCase().replace(/[^a-z0-9%]+/g, " ").trim();
  function guess(T) {
    const N = T.n, step = Math.max(1, Math.floor(N / 3000)), info = T.names.map((name, j) => { const c = T.cols[j], set = new Set(c); let nb = 0, nn = 0, dn = 0, ld = 0, m = 0; for (let i = 0; i < N; i += step) { const v = c[i]; if (BLANK.test(v)) continue; nb++; const x = num(v, T.decComma); if (x === x) { nn++; m++; } if (dateOf(v, false) === dateOf(v, false) || dateOf(v, true) === dateOf(v, true)) dn++; if (dateOf(v, false, true) === dateOf(v, false, true)) ld++; } return { name: words(name), distinct: set.size, numeric: nb > 0 && nn / nb > 0.95, date: nb > 0 && dn / nb > 0.95, looseDate: nb > 0 && ld / nb > 0.95 }; });
    const role = info.map(() => null), why = info.map(() => ""), of = info.map(() => null), find = (f) => info.findIndex((x, i) => !role[i] && f(x, i)), set = (i, r) => { if (i >= 0) role[i] = r; return i; };
    info.forEach((x, i) => { if (/^(row ?(names?|no|num(ber)?|id)?|index|unnamed.*|)$/i.test(x.name) && x.distinct === N && x.numeric) { role[i] = "ignore"; why[i] = "Row number"; } });
    // columns named as contributions first, because "shap_forecast_x" or "contrib_sales" would otherwise confuse the rest
    info.forEach((x, i) => { if (role[i] || !x.numeric) return; const m = RX.contrib.exec(T.names[i]); if (!m) return; const f = m[2] || m[3]; if (RX.base.test(words(f))) role[i] = "base"; else { role[i] = "contrib"; of[i] = f; } });
    const reach = () => { const k = new Set(role.map((r, i) => (r === "contrib" ? key(of[i]) : null)).filter(Boolean)); info.forEach((x, i) => { const m = /^(low|high)(?:est)?[ _.:-]+(.+)$/i.exec(T.names[i]); if (role[i] || !x.numeric || !m || !k.has(key(m[2])) || k.has(key(T.names[i]))) return; role[i] = m[1].toLowerCase(); of[i] = m[2]; }); }; reach();
    info.forEach((x, i) => { if (!role[i] && (RX.made.test(x.name)) && (x.date || x.numeric)) role[i] = "made"; });
    let date = set(find((x) => x.date && RX.date.test(x.name)), "date"); if (date < 0) date = set(find((x) => x.date && !x.numeric), "date"); if (date < 0) date = set(find((x) => x.looseDate && RX.date.test(x.name)), "date");
    let f = set(find((x) => x.numeric && RX.fcBest.test(x.name)), "forecast"); if (f < 0) f = set(find((x) => x.numeric && RX.fc.test(x.name) && !RX.bound.test(x.name)), "forecast");
    let a = set(find((x) => x.numeric && RX.actBest.test(x.name)), "actual"); if (a < 0) a = set(find((x) => x.numeric && RX.act.test(x.name) && !/lag|roll|avg|mean|last|prev/i.test(x.name)), "actual");
    let b = role.indexOf("base"); if (b < 0) b = set(find((x) => x.numeric && RX.base.test(x.name)), "base");
    const named = role.includes("contrib"), had = role.map((q, i) => (q === "contrib" ? i : -1)).filter((i) => i >= 0);
    if (f >= 0) { // no names to go on: do the leftover number columns add up to the forecast?
      const cand = info.map((x, i) => i).filter((i) => (!role[i] || role[i] === "contrib") && info[i].numeric && !RX.bound.test(info[i].name)), rows = []; for (let r = 0; r < N && rows.length < 300; r += step) { const v = num(T.cols[f][r], T.decComma), z = cand.map((i) => num(T.cols[i][r], T.decComma)); if (v === v && z.every((q) => q === q)) rows.push([v - (b >= 0 ? num(T.cols[b][r], T.decComma) : 0), z]); }
      const miss = (use) => mean(rows.map(([v, z]) => Math.abs(v - use.reduce((s, q) => s + z[q], 0)))) / (mean(rows.map((q) => Math.abs(q[0]))) || 1); let use = cand.map((_, q) => q); const only = use.filter((q) => had.includes(cand[q])), grp = use.filter((q) => !RX.group.test(info[cand[q]].name)); if (rows.length > 3 && !(only.length && (b >= 0 || only.length > 3))) { if (miss(use) > 0.01 && miss(grp) <= 0.01) use = grp; if (use.length > 1 && miss(use) <= 0.01) use.forEach((q) => { if (role[cand[q]]) return; role[cand[q]] = "contrib"; of[cand[q]] = info[cand[q]].name.replace(/ effects?$/i, ""); }); }
    }
    reach(); const byKey = {}; role.forEach((r, i) => { if (r === "contrib") byKey[key(of[i])] = i; });
    info.forEach((x, i) => { if (role[i]) return; if (byKey[key(T.names[i])] !== undefined) { role[i] = "value"; return; } if (x.distinct === 1) { role[i] = "ignore"; why[i] = "Same value in every row"; return; } if (RX.bound.test(x.name)) { role[i] = "ignore"; why[i] = "Not part of the breakdown"; return; } if (x.numeric && !(RX.group.test(x.name) && x.distinct < N / 3)) { role[i] = "ignore"; why[i] = named ? "No breakdown column with this name" : "Not part of the breakdown"; return; } if (x.distinct > Math.max(50, N / 3)) { role[i] = "ignore"; why[i] = "Nearly every row is different"; return; } if (x.date) { role[i] = "ignore"; why[i] = "Second date column"; return; } role[i] = "group"; });
    // a text column that isn't needed to tell rows apart and changes over time is not a group
    const gs = () => role.map((r, i) => (r === "group" ? i : -1)).filter((i) => i >= 0), combo = (cs) => new Set(Array.from({ length: N }, (_, r) => cs.map((c) => T.cols[c][r]).join("\u0001"))).size;
    if (N <= 400000) gs().filter((i) => !RX.group.test(info[i].name)).forEach((i) => { const o = gs().filter((j) => j !== i); if (o.length && date >= 0 && combo([...o, date]) >= N * 0.98 && combo([...o, i]) > combo(o) * 1.5) { role[i] = "ignore"; why[i] = "Changes over time, so it isn't a group"; } });
    return { cols: role.map((r, i) => { const k = kindOf(of[i] || T.names[i]); return { role: r, part: k.part, of: of[i], why: why[i] }; }), date, forecast: f, actual: a, base: b, info };
  }

  // ---------- dates
  const parts0 = (d) => { const t = new Date(d * 864e5); return [t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()]; };
  function datesOf(T, date, other) {
    if (Array.isArray(date)) {
      const [y, w] = date, isM = /month|mth/i.test(T.names[w]), out = new Array(T.n);
      for (let i = 0; i < T.n; i++) { const a = num(T.cols[y][i]), b = num(T.cols[w][i]); out[i] = isM ? day(a, b, 1) : isoWeek(a, b); }
      return { days: out, unsure: false, mdy: false };
    }
    const c = T.cols[date], o = dateOrder(c), memo = new Map(); if (T.mdy !== undefined && !other) { o.mdy = T.mdy; o.unsure = false; }
    return { ...o, days: c.map((v) => { let x = memo.get(v); if (x === undefined) memo.set(v, (x = dateOf(v, o.mdy, true))); return x; }) };
  }
  const CYC = { W: 52, M: 12, Q: 4 }, HOR = { W: 13, M: 6, Q: 4 }, PER = { W: "week", M: "month", Q: "quarter" };

  // ---------- read the model's rows, check the breakdown adds up, and add everything up by item and period. Nothing is fitted or forecast here.
  function run(T, cfg, say) {
    say = say || (() => {}); const notes = [], note = (t, bad) => notes.push({ t, bad: !!bad }), N = T.n, dc = T.decComma, C = cfg.contribs, big = (v) => v.toLocaleString("en");
    if (!Array.isArray(cfg.date) && !(cfg.date !== null && cfg.date >= 0)) fail("Choose which column holds the date."); if (!(cfg.forecast >= 0)) fail("Choose which column holds the model's forecast."); if (!C.length) fail("NOBREAKDOWN");
    say("Reading the rows", 0.05); const { days } = datesOf(T, cfg.date), u = [...new Set(days.filter((v) => v === v))].sort((a, b) => a - b); if (!u.length) fail("No dates could be read from the date column.");
    const gap = u.length > 1 ? median(u.slice(1).map((v, i) => v - u[i])) : 7, given = gap <= 3 ? "D" : gap <= 10 ? "W" : gap <= 45 ? "M" : gap <= 120 ? "Q" : "Y"; if (given === "Y") fail("The dates are about a year apart. The tool needs daily, weekly, monthly or quarterly rows."); const freq = cfg.period || (given === "D" ? "W" : given), cyc = CYC[freq]; if ({ D: 0, W: 1, M: 2, Q: 3 }[given] > { W: 1, M: 2, Q: 3 }[freq]) fail("The file is less detailed than the period you chose. Pick a longer period.");
    const num_ = (c) => { const o = new Float64Array(N), k = T.cols[c]; for (let r = 0; r < N; r++) o[r] = num(k[r], dc); return o; }, F = num_(cfg.forecast), A = cfg.actual >= 0 ? num_(cfg.actual) : new Float64Array(N).fill(NaN), B = cfg.base >= 0 ? num_(cfg.base) : null, X = C.map((c) => num_(c.col));
    // one forecast per item and date: where a file holds several runs, keep the latest
    const gk = new Array(N); for (let r = 0; r < N; r++) gk[r] = cfg.groups.map((c) => T.cols[c][r] || "(blank)").join("\u0001"); let use = new Uint8Array(N).fill(1);
    if (cfg.made >= 0) { const isD = guessDate(T.cols[cfg.made]), m = isD ? datesOf(T, cfg.made, true).days : num_(cfg.made), best = new Map(); let drop = 0; for (let r = 0; r < N; r++) { const k = gk[r] + "\u0002" + days[r], q = best.get(k), v = isD ? m[r] : -m[r]; if (q === undefined) best.set(k, [r, v]); else { drop++; if (v > q[1]) { use[q[0]] = 0; best.set(k, [r, v]); } else use[r] = 0; } } if (drop) note("The file has more than one forecast for the same item and date. The most recent one was kept, and " + big(drop) + " older rows were left out."); }
    let noF = 0, noX = 0, badD = 0, filled = 0; const good = new Uint8Array(N); for (let r = 0; r < N; r++) { if (!use[r]) continue; if (days[r] !== days[r]) { badD++; continue; } if (F[r] !== F[r]) { noF++; continue; } let k = 0; for (const x of X) if (x[r] === x[r]) k++; if (!k) { noX++; continue; } if (k < X.length) { filled++; for (const x of X) if (x[r] !== x[r]) x[r] = 0; } good[r] = 1; }
    if (badD) note(big(badD) + " rows had no readable date and were left out.", true); if (noF) note(big(noF) + " rows had no forecast. They are shown with their actual sales only."); if (noX) note(big(noX) + " rows had a forecast but no breakdown, so they can't be explained and were left out.", true); if (filled) note(big(filled) + " rows had gaps in the breakdown. Gaps were counted as 0.", true);
    const R = []; for (let r = 0; r < N; r++) if (good[r]) R.push(r); if (!R.length) fail("No row has both a forecast and a breakdown. Check those columns.");
    // ---- does start + breakdown = forecast? tries plain units, then log scale, then a scaled target
    say("Checking that the breakdown adds up", 0.3); const S = new Float64Array(N); for (const r of R) { let s = 0; for (const x of X) s += x[r]; S[r] = s; } const tol = (e, f) => Math.abs(e) <= Math.max(0.01, Math.abs(f) * 0.005), scaleF = mean(R.map((r) => Math.abs(F[r]))) || 1, share = (g) => R.reduce((c, r) => c + (tol(g(r), Math.abs(F[r]) + scaleF * 0.2) ? 1 : 0), 0) / R.length; let link = "sum", base = B, ratio = null, worked = false;
    const cv = (a) => { const m = mean(a), s = Math.sqrt(mean(a.map((v) => (v - m) ** 2))); return { m, s }; }; const pos = R.every((r) => F[r] > 0);
    const ratioOf = (b) => { const m = new Map(); for (const r of R) { const q = b[r] + S[r]; if (Math.abs(q) < 1e-9) continue; if (!m.has(gk[r])) m.set(gk[r], []); m.get(gk[r]).push(F[r] / q); } const o = new Map(); m.forEach((v, k) => o.set(k, median(v))); return o; };
    if (B) { for (const r of R) if (B[r] !== B[r]) B[r] = 0; const sSum = share((r) => F[r] - B[r] - S[r]); if (sSum < 0.98) { const sLog = pos ? share((r) => F[r] - Math.exp(Math.min(50, B[r] + S[r]))) : 0; if (sLog > Math.max(0.95, sSum + 0.02)) link = "log"; else { const q = ratioOf(B); if (share((r) => F[r] - (q.get(gk[r]) || 0) * (B[r] + S[r])) > Math.max(0.95, sSum + 0.02)) { link = "scaled"; ratio = q; } } } }
    else {
      worked = true; base = new Float64Array(N); const a = cv(R.map((r) => F[r] - S[r])), l = pos ? cv(R.map((r) => Math.log(F[r]) - S[r])) : null, m = new Map(); for (const r of R) { if (!m.has(gk[r])) m.set(gk[r], []); m.get(gk[r]).push(r); }
      if (a.s < scaleF * 0.003) for (const r of R) base[r] = F[r] - S[r]; else if (l && l.s < 0.003) { link = "log"; for (const r of R) base[r] = l.m; }
      else { // forecast = c x (start + breakdown) with one c per item: a straight line of F on S whose start/slope agree across items
        const ab = new Map(); let ok = 0, all = 0; m.forEach((v, k) => { const mx = mean(v.map((r) => S[r])), my = mean(v.map((r) => F[r])); let p = 0, q = 0; v.forEach((r) => { p += (S[r] - mx) * (F[r] - my); q += (S[r] - mx) ** 2; }); const c = q > 0 ? p / q : 0; ab.set(k, [c, my - c * mx]); v.forEach((r) => { all++; if (tol(F[r] - (my - c * mx) - c * S[r], Math.abs(F[r]) + scaleF * 0.2)) ok++; }); });
        const st = cv([...ab.values()].filter((q) => q[0] > 0).map((q) => q[1] / q[0])); if (ok / all > 0.95 && [...ab.values()].every((q) => q[0] > 0) && st.s < Math.abs(st.m) * 0.02 + 1e-6 && Math.min(...[...m.values()].map((v) => v.length)) > 2) { link = "scaled"; ratio = new Map([...ab].map(([k, q]) => [k, q[0]])); for (const r of R) base[r] = st.m; }
        else for (const r of R) base[r] = F[r] - S[r];
        if (link === "sum") note("There is no column for the model's starting point, and the forecast less the breakdown differs from row to row. The difference is shown as the starting point, so the tool can't confirm the breakdown is complete.", true);
      }
    }
    // everything into forecast units; a log-scale model is shared out so that the parts still add up exactly
    const left = new Float64Array(N); let lost = 0, tot = 0, offRows = 0;
    const B0 = new Float64Array(N); for (const r of R) { if (link === "log") { const b = Math.exp(base[r]), d = Math.log(F[r]) - base[r], w = Math.abs(d) < 1e-9 ? F[r] : (F[r] - b) / d; for (const x of X) x[r] *= w; B0[r] = b; } else if (link === "scaled") { const c = ratio.get(gk[r]) || 0; for (const x of X) x[r] *= c; B0[r] = base[r] * c; } else B0[r] = base[r]; let s = B0[r]; for (const x of X) s += x[r]; left[r] = F[r] - s; lost += Math.abs(left[r]); tot += Math.abs(F[r]); if (!tol(left[r], Math.abs(F[r]) + scaleF * 0.2)) offRows++; }
    if (link === "log") note("The model works on a log scale (as Poisson and Tweedie models do), so its breakdown multiplies. Each part was converted to " + "units in proportion, and they add up exactly."); if (link === "scaled") note("The breakdown is in scaled units, a fixed multiple for each item. It was converted back to the forecast's units.");
    const mism = offRows > R.length * 0.02; if (mism) note("The breakdown doesn't fully add up to the forecast in " + big(offRows) + " of " + big(R.length) + " rows (" + ((lost / tot) * 100).toFixed(1) + "% of the forecast). The gap is shown as \u201cNot in the breakdown\u201d. A driver column may be missing or set to Ignore.", true); else if (!worked) note("Checked: the starting point plus the breakdown equals the forecast" + (offRows ? " in all but " + big(offRows) + " rows, where the difference is shown as \u201cNot in the breakdown\u201d" : " in all " + big(R.length) + " rows") + ".");
    if (worked && link === "sum" && !mism && !notes.some((n) => /no column for the model/.test(n.t))) note("There is no column for the model's starting point. It was worked out as the forecast less the breakdown, and is the same in every row.");
    // ---- periods
    say("Adding up by item and " + PER[freq], 0.5); const first = u[0], anchor = given === "W" ? first : first - ((new Date(first * 864e5).getUTCDay() + 6) % 7), pOf = freq === "W" ? (d) => Math.floor((d - anchor + (given === "W" ? 3 : 0)) / 7) : (d) => { const [y, m] = parts0(d); return freq === "M" ? y * 12 + m : y * 4 + Math.floor(m / 3); };
    let lo = Infinity, hi = -Infinity; const per = new Float64Array(N).fill(NaN); for (let r = 0; r < N; r++) if (use[r] && days[r] === days[r]) { per[r] = pOf(days[r]); if (good[r]) { lo = Math.min(lo, per[r]); hi = Math.max(hi, per[r]); } }
    if (given === "D") { const cnt = {}; new Set(R.map((r) => days[r])).forEach((d) => { cnt[pOf(d)] = (cnt[pOf(d)] || 0) + 1; }); const typ = median(Object.values(cnt)), a = lo, b = hi; if (hi - lo > 1) { if (cnt[lo] < typ * 0.8) lo++; if (cnt[hi] < typ * 0.8) hi--; } if (a !== lo || b !== hi) note("The first or last " + PER[freq] + " was incomplete, so it was left out."); }
    if (given !== freq) note("The file is " + { D: "daily", W: "weekly", M: "monthly" }[given] + ", so forecasts, sales and parts were added up by " + PER[freq] + ".");
    // past sales: rows of this file without a forecast, and the separate file if there is one
    const flo = lo, known = new Map(), exact = new Set(R.map((r) => gk[r])); for (const r of R) known.set(gk[r].trim().toLowerCase(), gk[r]);
    const PS = []; for (let r = 0; r < N; r++) if (use[r] && days[r] === days[r] && A[r] === A[r] && known.has(gk[r].trim().toLowerCase())) PS.push([exact.has(gk[r]) ? gk[r] : known.get(gk[r].trim().toLowerCase()), per[r], days[r], A[r]]);
    const own = new Set(PS.map((q) => q[0] + "\u0002" + q[1])); if (cfg.hist) for (const q of pastSales(T, cfg, known, pOf, freq, given, note)) if (!own.has(q[0] + "\u0002" + q[1])) PS.push(q);
    const seen = new Map(); for (const q of PS) { if (!seen.has(q[1])) seen.set(q[1], new Set()); seen.get(q[1]).add(q[2]); }
    { const ps = [...seen.keys()].sort((a, b) => a - b), typ = median([...seen.values()].map((v) => v.size)); if (ps.length > 2) for (const p of [ps[0], ps[ps.length - 1]]) if (seen.get(p).size < typ * 0.8) seen.delete(p); for (const p of seen.keys()) lo = Math.min(lo, p); let late = 0; for (const p of seen.keys()) if (p > hi) late++; if (late) note(big(late) + " " + PER[freq] + (late > 1 ? "s" : "") + " of sales after the last forecast were left out."); }
    const W = hi - lo + 1; if (W > 3000) fail("The dates cover too long a period. Check that the date column was read correctly."); const start = Array.from({ length: W }, (_, t) => { const p = lo + t; return freq === "W" ? anchor + p * 7 : freq === "M" ? Date.UTC(Math.floor(p / 12), p % 12, 1) / 864e5 : Date.UTC(Math.floor(p / 4), (p % 4) * 3, 1) / 864e5; }), posn = start.map((d) => { if (freq === "M") return parts0(d)[1]; if (freq === "Q") return Math.floor(parts0(d)[1] / 3); const m = d + 3; return Math.min(51, Math.floor((m - Date.UTC(parts0(m)[0], 0, 1) / 864e5) / 7)); });
    // ---- groups and items
    const dims = cfg.groups.map((c) => ({ name: words(T.names[c]), values: [], ix: new Map() })), ix = new Map(), items = [], it = new Int32Array(N).fill(-1); for (const r of R) { let i = ix.get(gk[r]); if (i === undefined) { i = items.length; ix.set(gk[r], i); items.push(cfg.groups.map((c, g) => { const v = T.cols[c][r] || "(blank)", D = dims[g]; let q = D.ix.get(v); if (q === undefined) { q = D.values.length; D.values.push(v); D.ix.set(v, q); } return q; })); } it[r] = i; } for (let r = 0; r < N; r++) if (use[r] && !good[r] && ix.has(gk[r])) it[r] = ix.get(gk[r]);
    dims.forEach((D, g) => { const o = D.values.map((v, i) => i).sort((a, b) => D.values[a].localeCompare(D.values[b], "en", { numeric: true })), back = []; o.forEach((q, i) => { back[q] = i; }); D.values = o.map((q) => D.values[q]); items.forEach((k) => { k[g] = back[k[g]]; }); }); const keep = dims.map((D, g) => (D.values.length > 1 ? g : -1)).filter((g) => g >= 0), I = items.length; if (I > 5000) fail("There are " + big(I) + " items. The most this tool handles is 5,000. Leave out the most detailed group column, or split the file.");
    if (I * W * C.length > 4e7) fail("The file is too large to show in one page (" + big(I) + " items, " + big(W) + " periods, " + C.length + " drivers). Export fewer past periods or split it by group.");
    const grid = (v) => Array.from({ length: I }, () => new Float64Array(W).fill(v || 0)), fc = grid(), bs = grid(), un = grid(), ac = grid(), cn = Array.from({ length: I }, () => new Uint16Array(W)), ca = Array.from({ length: I }, () => new Uint16Array(W)), aAll = grid(), cAll = Array.from({ length: I }, () => new Uint16Array(W)), phi = C.map(() => grid()); let dup = 0;
    for (let r = 0; r < N; r++) { const i = it[r], t = per[r] - lo; if (i < 0 || !(t >= 0 && t < W)) continue; if (!good[r]) continue; if (cn[i][t]++ && given === freq) dup++; fc[i][t] += F[r]; bs[i][t] += B0[r]; un[i][t] += left[r]; if (A[r] === A[r]) { ac[i][t] += A[r]; ca[i][t]++; } for (let j = 0; j < C.length; j++) phi[j][i][t] += X[j][r]; }
    for (const [k, p, , v] of PS) { const i = ix.get(k), t = p - lo; if (t < 0 || t >= W || !seen.has(p)) continue; aAll[i][t] += v; cAll[i][t]++; }
    if (cfg.hist) for (let i = 0; i < I; i++) for (let t = 0; t < W; t++) if (cn[i][t] && !ca[i][t] && cAll[i][t]) { ac[i][t] = aAll[i][t]; ca[i][t] = cn[i][t]; }
    if (dup) note(big(dup) + " rows repeated an item and date, and were added together. If that's wrong, a group column or the \u201cForecast made on\u201d column may be missing.", true);
    // ---- how far each driver alone could move the forecast, if the model's owner exported it
    const lims = C.map((c) => { if (!(c.low >= 0 && c.high >= 0)) return null; const a = num_(c.low), b = num_(c.high), lo_ = grid(), hi_ = grid(), n = grid(); let any = 0, out = 0; for (const r of R) { const i = it[r], t = per[r] - lo; if (!(t >= 0 && t < W) || a[r] !== a[r] || b[r] !== b[r]) continue; const l = Math.min(a[r], b[r]), h = Math.max(a[r], b[r]); any++; if (F[r] < l - Math.abs(F[r]) * 0.02 - 0.01 || F[r] > h + Math.abs(F[r]) * 0.02 + 0.01) out++; lo_[i][t] += Math.min(l, F[r]); hi_[i][t] += Math.max(h, F[r]); n[i][t]++; } if (!any) return null; if (out > any * 0.2) note("The lowest and highest forecasts for " + words(c.name) + " don't contain the forecast itself in " + big(out) + " rows. They may be in other units, or come from another version of the model.", true); return [lo_, hi_].map((g) => g.map((q, i) => Array.from(q, (v, t) => (n[i][t] && n[i][t] === cn[i][t] ? +v.toPrecision(6) : null)))); });
    // ---- driver values, for the wording and the charts
    const feats = C.map((c) => { const f = { name: words(c.name), part: c.part, kind: null, raw: null, text: false }; if (!(c.value >= 0)) return f; const col = T.cols[c.value]; let nb = 0, nn = 0; for (const r of R) { if (BLANK.test(col[r])) continue; nb++; const x = num(col[r], dc); if (x === x) nn++; } if (!nb) return f; f.text = nn / nb < 0.95; const cnt = grid(); f.raw = f.text ? Array.from({ length: I }, () => new Array(W).fill(null)) : grid(); for (const r of R) { const i = it[r], t = per[r] - lo; if (!(t >= 0 && t < W)) continue; if (f.text) { if (!BLANK.test(col[r])) f.raw[i][t] = col[r]; } else { const x = num(col[r], dc); if (x === x) { f.raw[i][t] += x; cnt[i][t]++; } } } if (!f.text) f.raw = f.raw.map((a, i) => Array.from(a, (v, t) => (cnt[i][t] ? v / cnt[i][t] : null))); return f; });
    const isCal = (j) => /^(season|trend|item)$/.test(kindOf(C[j].name).kind);
    // ---- where to measure from: the item's own ordinary level (default) or the model's single starting point
    say("Working out each item's usual level", 0.7); const len = fc.map((_, i) => { let c = 0; for (let t = 0; t < W; t++) if (cn[i][t]) c++; return c; }), typical = median(len), origin = cfg.origin === "model" || cfg.origin === "usual" ? cfg.origin : typical >= cyc ? "usual" : "model", ref = C.map(() => new Float64Array(I)), typ = C.map(() => new Array(I).fill(null)), kinds = [];
    C.forEach((c, j) => { const f = feats[j]; let zero = 0, n = 0; if (f.raw && !f.text) for (let i = 0; i < I; i++) for (const v of f.raw[i]) if (v !== null) { n++; if (v === 0) zero++; } f.kind = f.text ? "text" : !f.raw ? "none" : !isCal(j) && n && zero / n >= 0.5 ? "event" : "level"; });
    for (let i = 0; i < I; i++) { const on = []; for (let t = 0; t < W; t++) if (cn[i][t]) on.push(t); const w = on.length > cyc ? on.slice(-Math.floor(on.length / cyc) * cyc) : on; C.forEach((c, j) => { const f = feats[j]; let use = w; if (f.kind === "event") { const z = w.filter((t) => !f.raw[i][t]); if (z.length) use = z; } if (origin === "usual") ref[j][i] = mean(use.map((t) => phi[j][i][t] / cn[i][t])); if (f.raw && !f.text) { const v = w.map((t) => f.raw[i][t]).filter((q) => q !== null); if (v.length) typ[j][i] = f.kind === "event" ? 0 : mean(v); } }); }
    if (origin === "usual") note("Parts are measured from each item's own usual level: its average over the " + (typical > cyc ? "full years in the file" : "file") + ", and for on-off drivers such as promotions, from the periods without them.");
    else note(cfg.origin === "model" ? "Parts are measured from the model's own starting point, which is " + (link === "scaled" ? "scaled for each item." : "the same for every item.") : "There is less than a year of forecasts per item, so parts are measured from the model's own starting point instead of each item's usual level.");
    // ---- parts, stored as whole units per item so any group adds up exactly
    say("Building the parts", 0.8); const parts = []; C.forEach((c, j) => { let p = parts.find((q) => q.name === c.part); if (!p) parts.push((p = { name: c.part, kind: null, cols: [] })); p.cols.push(j); }); const ORDER = ["item", "trend", "season", "ly", "driver", "promo", "price", "oth", "hol", "temp", "recent"]; parts.forEach((p) => { const k = KINDS.find((q) => q[1] === p.name); p.kind = k ? k[0] : "driver"; }); parts.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)); if (offRows) parts.push({ name: "Not in the breakdown", kind: "gap", cols: [] });
    const size = median(fc.map((a, i) => { let s = 0; for (const v of a) s += Math.abs(v); return s / Math.max(1, len[i]); })), U = size >= 40 ? 1 : size >= 4 ? 10 : 100, r4 = (v) => +v.toPrecision(6), val = parts.map(() => Array.from({ length: I }, () => new Array(W).fill(0))), baseI = Array.from({ length: I }, () => new Array(W).fill(0)), fcI = Array.from({ length: I }, () => new Array(W).fill(0));
    for (let i = 0; i < I; i++) for (let t = 0; t < W; t++) { const n = cn[i][t]; if (!n) continue; let b = bs[i][t]; const v = parts.map((p) => { let s = p.kind === "gap" ? un[i][t] : 0; for (const j of p.cols) { const q = ref[j][i] * n; phi[j][i][t] -= q; b += q; s += phi[j][i][t]; } return s; }), f = Math.round(fc[i][t] * U), z = v.map((q) => Math.round(q * U)), bI = Math.round(b * U); let g = 0; z.forEach((q, k) => { if (Math.abs(q) > Math.abs(z[g])) g = k; }); z[g] += f - bI - z.reduce((a, q) => a + q, 0); z.forEach((q, k) => { val[k][i][t] = q || 0; }); baseI[i][t] = bI; fcI[i][t] = f; }
    if (I > 1) note("Each item is rounded to " + (U === 1 ? "whole units" : U === 10 ? "one decimal" : "two decimals") + " so that every total adds up on screen. Totals can differ very slightly from adding up your file.");
    // ---- which periods to show: the ones without actual sales if there are any, otherwise the latest
    let last = W - 1; while (last >= 0 && !ca.some((a) => a[last])) last--; const FW = hi - flo + 1; let nx = last + 1; while (nx < W && !cn.some((a) => a[nx])) nx++; const fut = W - nx, none = last < 0, H = Math.max(1, Math.min(FW, 60, cfg.horizon || (none ? FW : fut || HOR[freq]))), mode = none ? "noact" : fut ? "next" : "test";
    say("Drawing the page", 0.97); return { v: 2, title: words(T.names[cfg.forecast]), actual: cfg.actual >= 0 ? words(T.names[cfg.actual]) : null, freq, given, cyc, mode, H, n: W - H, start, pos: posn, dims: keep.map((g) => ({ name: dims[g].name, values: dims[g].values })), items: items.map((k) => keep.map((g) => k[g])), unit: U, notes, link, origin, parts: parts.map((p, k) => ({ k: "p" + k, ...p })), base: baseI, val, fc: fcI, on: cn.map((a) => Array.from(a, (v) => (v ? 1 : 0))),
      act: ac.map((a, i) => Array.from(a, (v, t) => (cn[i][t] && ca[i][t] === cn[i][t] ? Math.round(v * U) : null))), actAll: aAll.map((a, i) => Array.from(a, (v, t) => (cAll[i][t] ? Math.round(v * U) : null))), lead: bs.map((a, i) => { let b = 0, n = 0; for (let t = 0; t < W; t++) if (cn[i][t]) { b += bs[i][t]; n++; } return r4(b / Math.max(1, n)); }), feats: feats.map((f, j) => ({ ...f, low: lims[j] && lims[j][0], high: lims[j] && lims[j][1], ref: Array.from(ref[j], (v, i) => { let c = 0, n = 0; for (let t = 0; t < W; t++) if (cn[i][t]) { c += cn[i][t]; n++; } return r4((v * c) / Math.max(1, n)); }), typ: typ[j].map((v) => (v === null ? null : r4(v))), raw: f.raw && f.raw.map((a) => a.map((v) => (typeof v === "number" ? r4(v) : v))), phi: phi[j].map((a, i) => Array.from(a, (v, t) => (cn[i][t] ? r4(v) || 0 : 0))) })) };
  }
  // ---------- a separate file of past sales, matched to the items in the model's file by its group columns
  function pastSales(T, cfg, known, pOf, freq, given, note) {
    const { T: P, date, actual } = cfg.hist, big = (v) => v.toLocaleString("en"), miss = [], cols = cfg.groups.map((g) => { const j = P.names.findIndex((n) => key(n) === key(T.names[g])); if (j < 0 && new Set(T.cols[g]).size > 1) miss.push(words(T.names[g])); return j; });
    if (miss.length) fail("The past sales file has no column called " + miss.map((m) => "\u201c" + m + "\u201d").join(" or ") + ", so its rows can't be matched to your forecasts. Rename the column, or set that column to Ignore.");
    const { days } = datesOf(P, date), u = [...new Set(days.filter((v) => v === v))].sort((a, b) => a - b); if (!u.length) fail("No dates could be read in the past sales file."); const gap = u.length > 1 ? median(u.slice(1).map((v, i) => v - u[i])) : 7;
    if (gap > { W: 10, M: 45, Q: 120 }[freq]) fail("The past sales are less detailed than the forecasts. Choose a longer period under \u201cShow per\u201d.");
    const fixed = cfg.groups.map((g) => T.cols[g].find((v) => v !== "") || "(blank)"), out = [], other = new Set(), hit = new Set(); let bad = 0;
    for (let r = 0; r < P.n; r++) { const v = num(P.cols[actual][r], P.decComma), d = days[r]; if (v !== v) continue; if (d !== d) { bad++; continue; } const k = cols.map((c, g) => (c < 0 ? fixed[g] : P.cols[c][r] || "(blank)")).join("\u0001").trim().toLowerCase(), i = known.get(k); if (i === undefined) { other.add(k); continue; } hit.add(i); out.push([i, pOf(d), d, v]); }
    if (!out.length) fail("None of the items in the past sales file match the items in your model's file. Check that the names are written the same way."); note("Past sales were read from a second file: " + big(out.length) + " rows for " + big(hit.size) + " of " + big(known.size) + " items.", hit.size < known.size);
    if (other.size) note(big(other.size) + " items in the past sales file have no forecast and were left out."); if (bad) note(big(bad) + " rows of past sales had no readable date and were left out.", true); if (gap <= 3 && freq === "W" && given === "W") note("Daily past sales were added up into weeks starting on the dates in your model's file. If those are week-ending dates, the past sales are out by a week.");
    return out;
  }
  const guessDate = (c) => { let a = 0, b = 0; for (let i = 0; i < c.length && b < 200; i++) if (c[i] !== "") { b++; if (dateOf(c[i], false) === dateOf(c[i], false) || dateOf(c[i], true) === dateOf(c[i], true)) a++; } return b > 0 && a / b > 0.9; };
  return { parseCSV, guess, run, datesOf, num, kindOf, words, HOR };
}
if (typeof module !== "undefined") module.exports = makeEngine;
