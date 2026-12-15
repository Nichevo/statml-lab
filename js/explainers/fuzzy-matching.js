// Fuzzy matching: edit distance, Jaro-Winkler and bigram Jaccard, then grouping near-duplicate supplier names at a threshold.
(function () {
  const R = String.raw;
  // Supplier names from three systems, with the true company behind each (used only to score the grouping).
  const NAMES = [
    ["Acme Ltd", "acme"], ["ACME Limited", "acme"], ["Acme Ltd.", "acme"], ["Acme Lt", "acme"],
    ["Acme Tools", "acmetools"],
    ["Brightway Foods Inc", "bright"], ["Brightway Foods", "bright"], ["Bright Way Foods", "bright"],
    ["Cobalt Retail Group", "cobalt"], ["Cobalt Retail", "cobalt"], ["Cobalt Logistics", "cobaltlog"],
    ["Delta Supplies", "delta"], ["Delta Supply Co", "delta"], ["Delta Air Supplies", "deltaair"],
    ["Echo Markets", "echo"], ["Echo Market", "echo"],
  ];
  const SUFFIX = /\b(ltd|limited|lt|inc|incorporated|co|company|group|llc|plc|corp|corporation)\b/g;

  function normalise(s, o) {
    let t = s;
    if (o.lower) t = t.toLowerCase();
    if (o.punct) t = t.replace(/[.,'&()-]/g, " ");
    if (o.suffix) t = t.toLowerCase().replace(SUFFIX, " ");
    t = t.replace(/\s+/g, " ").trim();
    if (o.sort) t = t.split(" ").sort().join(" ");
    return t;
  }
  function lev(a, b) { // full matrix, for drawing
    const n = a.length, m = b.length, D = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1));
    // trace one optimal path back from the corner
    const path = new Set([`${m},${n}`]), ops = []; let i = m, j = n;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1)) { ops.push(a[j - 1] === b[i - 1] ? ["keep", a[j - 1]] : ["sub", `${a[j - 1]}→${b[i - 1]}`]); i--; j--; }
      else if (j > 0 && D[i][j] === D[i][j - 1] + 1) { ops.push(["del", a[j - 1]]); j--; }
      else { ops.push(["ins", b[i - 1]]); i--; }
      path.add(`${i},${j}`);
    }
    return { D, d: D[m][n], path, ops: ops.reverse() };
  }
  function levD(a, b) {
    let prev = Array.from({ length: a.length + 1 }, (_, j) => j);
    for (let i = 1; i <= b.length; i++) { const cur = [i]; for (let j = 1; j <= a.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1)); prev = cur; }
    return prev[a.length];
  }
  const levSim = (a, b) => (a.length || b.length ? 1 - levD(a, b) / Math.max(a.length, b.length) : 1);
  function jaro(a, b) {
    if (a === b) return 1; const la = a.length, lb = b.length; if (!la || !lb) return 0;
    const w = Math.max(0, Math.floor(Math.max(la, lb) / 2) - 1), ma = new Array(la).fill(false), mb = new Array(lb).fill(false);
    let m = 0;
    for (let i = 0; i < la; i++) for (let j = Math.max(0, i - w); j < Math.min(lb, i + w + 1); j++) if (!mb[j] && a[i] === b[j]) { ma[i] = mb[j] = true; m++; break; }
    if (!m) return 0;
    let t = 0, k = 0; for (let i = 0; i < la; i++) if (ma[i]) { while (!mb[k]) k++; if (a[i] !== b[k]) t++; k++; }
    return (m / la + m / lb + (m - t / 2) / m) / 3;
  }
  function jw(a, b) { const j = jaro(a, b); let l = 0; while (l < 4 && l < a.length && l < b.length && a[l] === b[l]) l++; return j + l * 0.1 * (1 - j); }
  const grams = (s) => { const t = ` ${s} `, g = new Set(); for (let i = 0; i < t.length - 1; i++) g.add(t.slice(i, i + 2)); return g; };
  function jac(a, b) { const A = grams(a), B = grams(b); let n = 0; A.forEach((x) => B.has(x) && n++); return n / (A.size + B.size - n || 1); }
  const MEASURES = [["lev", "Edit distance", levSim], ["jw", "Jaro–Winkler", jw], ["jac", "Bigram Jaccard", jac]];

  Lab.register({
    id: "fuzzy-matching",
    group: "Data cleaning",
    title: "Fuzzy matching: finding near-duplicate names",
    blurb: "‘ACME Limited’, ‘Acme Ltd.’ and ‘Acme Lt’ are one supplier; ‘Delta Air Supplies’ is not ‘Delta Supplies’. Watch an edit-distance grid fill in, then group 16 names at a threshold and count right and wrong merges.",
    lede: "Exact matching treats ‘Acme Ltd’ and ‘ACME Limited’ as different suppliers, so spend, orders and forecasts get split. Fuzzy matching scores how alike two strings are, and calls them the same above a threshold. The score depends on how you clean the names first and which similarity you use, and no threshold is perfect: set it low and different companies merge; set it high and the same company stays split.",
    quiz: [
      ["What is the edit distance from 'Acme Lt' to 'Acme Ltd'?", "1: insert one 'd'. Edit (Levenshtein) distance counts the fewest single-character inserts, deletes and substitutions needed to turn one string into the other."],
      ["Why do 'ACME Limited' and 'Acme Ltd.' score low before normalising and high after?", "Before, they differ in case, punctuation and the suffix (Limited vs Ltd), which is many character edits. Lower-casing, removing punctuation and dropping legal suffixes leaves 'acme' and 'acme': identical."],
      ["Why does 'Delta Air Supplies' end up grouped with 'Delta Supplies' at moderate thresholds?", "They share most of their characters. String similarity can't know that 'Air' makes it a different company. That's why matches above a threshold need review, or extra evidence such as address, tax number or bank details."],
      ["What does Jaro–Winkler reward that edit distance doesn't?", "A shared beginning. Winkler's adjustment boosts pairs that agree on their first few characters, which suits names, where typos tend to come later in the string."],
      ["With 10,000 suppliers, why not compare every pair?", "That's about 50 million pairs. Real record linkage uses blocking: only compare names that share a postcode, country or first letters, then score those pairs."],
    ],
    deeper: [
      ["Navarro (2001), A guided tour to approximate string matching", "https://doi.org/10.1145/375360.375365", "survey of edit distance and the algorithms that compute it fast"],
      ["Fellegi & Sunter (1969), A Theory for Record Linkage", "https://doi.org/10.1080/01621459.1969.10501049", "the probabilistic framework behind matching records across files"],
      ["Christen (2012), Data Matching", "https://doi.org/10.1007/978-3-642-31164-2", "book on record linkage, blocking and de-duplication"],
      ["Cohen, Ravikumar & Fienberg (2003), A comparison of string metrics for matching names and records", "https://www.cs.cmu.edu/~wcohen/postscript/kdd-2003-match-ws.pdf", "Jaro–Winkler and TF-IDF style measures compared on name data"],
      ["Microsoft: Power Query fuzzy matching", "https://learn.microsoft.com/en-us/power-query/fuzzy-matching", "fuzzy merge and cluster values in Excel and Power BI"],
      ["RapidFuzz documentation", "https://rapidfuzz.github.io/RapidFuzz/", "fast Python library for ratio, token sort and Jaro–Winkler scores"],
      ["Splink (UK Ministry of Justice)", "https://moj-analytical-services.github.io/splink/", "open-source probabilistic record linkage for millions of records"],
    ],
    diy: {
      intro: "Edit distance can be built as a grid in Excel, exactly like the one on this page. Put the first name in A1 and the second in A2.",
      steps: [
        ["Normalise both names: lower case, punctuation to spaces, legal suffixes removed, spaces collapsed.", "B1: =TRIM(SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(LOWER(A1),\".\",\" \"),\" ltd\",\"\"),\" limited\",\"\"))"],
        ["Number the columns and rows from 0: the cost of building each prefix from nothing.", "C4: 0\nD4: =SEQUENCE(1,LEN(B1))\nC5: =SEQUENCE(LEN(B2))"],
        ["Put one letter of each name along the top and down the side.", "D3: =MID($B$1,D4,1)   (fill right)\nB5: =MID($B$2,C5,1)   (fill down)"],
        ["Each cell is the cheapest of: delete (left + 1), insert (above + 1), or keep/substitute (diagonal + 0 if the letters match, else + 1). Fill across and down.", "D5: =MIN(C5+1,D4+1,C4+(D$3<>$B5))"],
        ["The bottom-right cell is the edit distance. Turn it into a similarity between 0 and 1.", "=1-INDEX(D5:Z30,LEN(B2),LEN(B1))/MAX(LEN(B1),LEN(B2))"],
        ["For a whole list, Power Query is easier: Add Column > Cluster values, or Merge Queries with ‘Use fuzzy matching’ and a threshold. Excel's <> ignores case; use NOT(EXACT(…)) if case should count."],
      ],
    },
    glyph: `<svg viewBox="0 0 96 64" fill="none" stroke="currentColor" stroke-width="2"><text x="8" y="24" font-size="13" font-family="monospace" fill="currentColor" stroke="none">ACME</text><text x="8" y="50" font-size="13" font-family="monospace" fill="currentColor" stroke="none">Acme</text><path d="M52 18 C66 18 66 44 80 44" stroke="var(--accent)"/><path d="M52 44 C66 44 66 18 80 18" stroke="var(--accent)" opacity=".4"/><circle cx="84" cy="31" r="7" stroke="var(--accent)"/></svg>`,

    mount(root) {
      const opt = { lower: true, punct: true, suffix: false, sort: false };
      let meas = "lev", thr = 0.8, a = "ACME Limited", b = "Acme Ltd.";
      root.innerHTML = Lab.page(this, {
        figure: `
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">Two names, step by step</h4>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">
              <label style="font-size:.85rem">Name A<input id="a" type="text" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink);font:inherit"></label>
              <label style="font-size:.85rem">Name B<input id="b" type="text" style="width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink);font:inherit"></label>
            </div>
            <div id="norm" style="font-size:.85rem;margin-bottom:8px"></div>
            <div style="overflow:auto;max-height:420px"><table class="fz-grid" id="grid"></table></div>
            <div class="fz-ops" id="ops" style="margin-top:8px"></div>
            <div id="scores" style="margin-top:8px;font-size:.85rem"></div>
          </div>
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">Every pair of 16 supplier names (click a square to load the pair)</h4>
            <div style="overflow:auto"><table class="fz-heat" id="heat"></table></div>
            <p style="margin:6px 0 0;font-size:.78rem;color:var(--muted)">Darker = more similar. Outlined squares are at or above the threshold, so those two names are matched.</p>
          </div>
          <div class="plot" style="padding:14px">
            <h4 class="dc-h4">The groups that result</h4>
            <div class="fz-groups" id="groups"></div>
            <p style="margin:8px 0 0;font-size:.78rem;color:var(--muted)">Matched pairs are chained into groups. Each chip's colour is the company it really belongs to, so a group with two colours is a wrong merge, and one colour split across groups is a missed match.</p>
          </div>`,
        panel: `
          <div class="ctrl"><label>Clean the names first</label>
            <div class="dc-steps" id="opts">
              <label><input type="checkbox" data-k="lower" checked><span>Lower case</span></label>
              <label><input type="checkbox" data-k="punct" checked><span>Punctuation to spaces</span></label>
              <label><input type="checkbox" data-k="suffix"><span>Drop legal suffixes<small>ltd, limited, inc, co, group…</small></span></label>
              <label><input type="checkbox" data-k="sort"><span>Sort the words<small>‘Foods Brightway’ = ‘Brightway Foods’</small></span></label>
            </div></div>
          <div class="ctrl"><label>Similarity measure</label>
            <div class="seg" id="meas" style="grid-auto-flow:row">${MEASURES.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === meas}">${n}</button>`).join("")}</div></div>
          <div class="ctrl"><label for="thr">Match threshold <output id="thrV"></output></label><input type="range" id="thr" min="0.5" max="1" step="0.01" value="${thr}"></div>
          <div class="readouts" id="ro"></div>`,
        notes: `
          <section>
            <h2>Three ways to score two strings</h2>
            <ul>
              <li><b>Edit (Levenshtein) distance:</b> the fewest single-letter inserts, deletes and substitutions to turn one into the other. Similarity = 1 − distance ÷ length of the longer string. The grid above is the whole calculation: each cell is the distance between the first <i>i</i> letters of one and the first <i>j</i> of the other.</li>
              <li><b>Jaro–Winkler:</b> counts letters the two share in roughly the same place, penalises swapped letters, and adds a bonus for a shared start (up to 4 letters). Built for names in census record linkage.</li>
              <li><b>Bigram Jaccard:</b> split each string into overlapping pairs of letters (‘ac’, ‘cm’, ‘me’…), then shared pairs ÷ all distinct pairs. Word order matters much less, so it copes with ‘Bright Way Foods’ vs ‘Brightway Foods’. Power Query's fuzzy matching is also built on a Jaccard similarity.</li>
            </ul>
            <div class="eq">edit similarity = 1 − d(a, b) ÷ max(|a|, |b|)<br>Jaro = ⅓ (m/|a| + m/|b| + (m − t)/m), &nbsp; JW = Jaro + ℓ × 0.1 × (1 − Jaro)<br>Jaccard = |bigrams(a) ∩ bigrams(b)| ÷ |bigrams(a) ∪ bigrams(b)|</div>
            <p>(m = matching letters, t = half the number of matched letters out of order, ℓ = shared prefix up to 4.)</p>
          </section>
          <section>
            <h2>Try this</h2>
            <ol>
              <li>With only lower case and punctuation on, slide the threshold down until all the Acme names join. Notice what else joins at the same time.</li>
              <li>Switch on ‘Drop legal suffixes’. The Acme, Brightway and Cobalt names become nearly identical, so a high threshold now works.</li>
              <li>Look at Delta Supplies and Delta Air Supplies. No measure separates them well, because the difference is one meaningful word. That's a job for extra fields (address, tax ID) or a person.</li>
            </ol>
          </section>
          <section>
            <h2>In practice</h2>
            <p>Normalise, then block (only compare names sharing a country, postcode or first letter), then score, then send matches above a high threshold through automatically and a band below it to review. Save the confirmed pairs as a mapping table so the next run reuses them; the <a href="#cleaning-cookbook">cookbook</a> shows how to apply one. For millions of records, probabilistic record linkage (Fellegi–Sunter, as in Splink) combines evidence from several fields.</p>
          </section>
          <section style="grid-column:1/-1">
            <h2>Code</h2>
            ${Lab.code.block({
              py: R`import re
from rapidfuzz import fuzz, process, utils
from rapidfuzz.distance import Levenshtein, JaroWinkler

Levenshtein.distance("acme lt", "acme ltd")            # 1
Levenshtein.normalized_similarity("acme lt", "acme ltd")  # 0.875
JaroWinkler.similarity("acme limited", "acme ltd")

names = ["Acme Ltd", "ACME Limited", "Acme Ltd.", "Brightway Foods Inc", "Bright Way Foods"]
suffix = r"\b(ltd|limited|inc|co|group|llc|plc)\b"
clean = [re.sub(r"\s+", " ", re.sub(suffix, " ", utils.default_process(n))).strip()
         for n in names]
sim = process.cdist(clean, clean, scorer=fuzz.ratio) / 100     # pairwise matrix

# group: link every pair above the threshold, take connected components
import networkx as nx
G = nx.Graph(); G.add_nodes_from(range(len(names)))
G.add_edges_from((i, j) for i in range(len(names)) for j in range(i + 1, len(names))
                 if sim[i][j] >= 0.8)
groups = [[names[i] for i in comp] for comp in nx.connected_components(G)]`,
              r: R`library(stringdist)
stringdist("acme lt", "acme ltd", method = "lv")          # 1
stringsim("acme limited", "acme ltd", method = "jw", p = 0.1)
stringsim("bright way foods", "brightway foods", method = "jaccard", q = 2)

names <- c("Acme Ltd", "ACME Limited", "Acme Ltd.", "Brightway Foods Inc", "Bright Way Foods")
clean <- names |> tolower() |> str_replace_all("[[:punct:]]", " ") |>
  str_remove_all("\\b(ltd|limited|inc|co|group|llc|plc)\\b") |> str_squish()
sim <- stringsimmatrix(clean, clean, method = "lv")

# group: hierarchical clustering on distance, cut at 1 - threshold (single linkage = chaining)
groups <- cutree(hclust(as.dist(1 - sim), method = "single"), h = 1 - 0.8)
split(names, groups)`,
              sql: R`-- PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;   -- levenshtein()
CREATE EXTENSION IF NOT EXISTS pg_trgm;         -- similarity(), trigram Jaccard

SELECT levenshtein('acme lt', 'acme ltd');      -- 1

SELECT a.name AS name_a, b.name AS name_b,
       1 - levenshtein(lower(a.name), lower(b.name))::numeric
           / greatest(length(a.name), length(b.name)) AS edit_sim,
       similarity(a.name, b.name)                       AS trigram_sim
FROM suppliers a
JOIN suppliers b ON a.id < b.id
               AND left(lower(a.name), 1) = left(lower(b.name), 1)   -- blocking
ORDER BY edit_sim DESC;`,
              xl: R`For a pair: build the grid described in "Do it yourself" below.
For a list, Power Query (Data > Get Data > From Table/Range):
  Add Column > Cluster values: threshold 0.8, ignore case, ignore spaces.
  Or Home > Merge Queries > tick "Use fuzzy matching to perform the merge".

M code for the clustering step:
= Table.AddFuzzyClusterColumn(Source, "supplier", "supplier_group",
      [IgnoreCase = true, IgnoreSpace = true, Threshold = 0.8])
Add TransformationTable = a table with From and To columns to force known pairs together.`,
            }, { note: "Python needs rapidfuzz (and networkx for grouping); R needs stringdist and stringr." })}
          </section>`,
      });
      const $ = (s) => root.querySelector(s);
      const esc = Lab.code.esc;
      $("#a").value = a; $("#b").value = b;
      const COLORS = { acme: "--accent", acmetools: "--warm", bright: "--good", cobalt: "--violet", cobaltlog: "--bad", delta: "--accent", deltaair: "--warm", echo: "--good" };
      const tint = (c, p) => `color-mix(in srgb, var(${c}) ${p}%, transparent)`;

      function drawPair() {
        const A = normalise(a, opt), B = normalise(b, opt), L = lev(A, B);
        $("#norm").innerHTML = `After cleaning: <code>‘${esc(A)}’</code> and <code>‘${esc(B)}’</code>`;
        if (A.length > 40 || B.length > 40) { $("#grid").innerHTML = `<tr><td style="width:auto;padding:6px">Names over 40 characters: grid hidden. Distance = ${L.d}.</td></tr>`; }
        else {
          let h = `<tr><th></th><th></th>${[...A].map((c) => `<th>${c === " " ? "␣" : esc(c)}</th>`).join("")}</tr>`;
          for (let i = 0; i <= B.length; i++) {
            h += `<tr><th>${i ? (B[i - 1] === " " ? "␣" : esc(B[i - 1])) : ""}</th>` + L.D[i].map((v, j) => `<td class="${L.path.has(`${i},${j}`) ? "path" : ""}${i === B.length && j === A.length ? " end" : ""}">${v}</td>`).join("") + "</tr>";
          }
          $("#grid").innerHTML = h;
        }
        const ops = L.ops.filter(([k]) => k !== "keep");
        $("#ops").innerHTML = ops.length ? `Edits on the shaded path (${ops.length}): ` + ops.map(([k, v]) => `<span class="${k}">${k === "sub" ? "swap " : k === "ins" ? "insert " : "delete "}‘${esc(v).replace(/ /g, "␣")}’</span>`).join(", ") : "No edits: the cleaned names are identical.";
        $("#scores").innerHTML = MEASURES.map(([k, n, f]) => { const s = f(A, B); return `<span class="pill ${s >= thr ? "ok" : "idle"}" style="margin-right:6px">${n} ${s.toFixed(2)}</span>`; }).join("") + `<span style="color:var(--muted)"> edit distance ${L.d}, longer string ${Math.max(A.length, B.length)} letters</span>`;
      }
      function drawAll() {
        const f = MEASURES.find((m) => m[0] === meas)[2], cl = NAMES.map(([n]) => normalise(n, opt)), N = NAMES.length;
        const S = cl.map((x) => cl.map((y) => f(x, y)));
        // heat map
        let h = `<thead><tr><th></th>${NAMES.map(([n]) => `<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>`;
        for (let i = 0; i < N; i++) {
          h += `<tr><th>${esc(NAMES[i][0])}</th>`;
          for (let j = 0; j < N; j++) {
            const s = S[i][j], hit = i !== j && s >= thr, sel = (NAMES[i][0] === a && NAMES[j][0] === b) || (NAMES[j][0] === a && NAMES[i][0] === b);
            h += `<td data-i="${i}" data-j="${j}" class="${hit ? "hit" : ""}${sel ? " sel" : ""}" title="${esc(NAMES[i][0])} vs ${esc(NAMES[j][0])}: ${s.toFixed(2)}" style="background:${tint("--accent", Math.round(Math.max(0, s) ** 2 * 90))}">${i === j ? "" : Math.round(s * 100)}</td>`;
          }
          h += "</tr>";
        }
        $("#heat").innerHTML = h + "</tbody>";
        // groups by union-find
        const par = NAMES.map((_, i) => i), find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (S[i][j] >= thr) par[find(i)] = find(j);
        const G = new Map(); NAMES.forEach((_, i) => { const r = find(i); if (!G.has(r)) G.set(r, []); G.get(r).push(i); });
        const groups = [...G.values()].sort((x, y) => y.length - x.length);
        $("#groups").innerHTML = groups.map((g) => { const mixed = new Set(g.map((i) => NAMES[i][1])).size > 1; return `<div>${g.map((i) => `<span class="fz-chip" style="background:${tint(COLORS[NAMES[i][1]], 22)};border-color:var(${COLORS[NAMES[i][1]]})">${esc(NAMES[i][0])}</span>`).join("")}${mixed ? ` <span class="pill bad">wrong merge</span>` : ""}</div>`; }).join("");
        // pair scores against the truth
        let tp = 0, fp = 0, fn = 0;
        for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
          const same = NAMES[i][1] === NAMES[j][1], grouped = find(i) === find(j);
          if (same && grouped) tp++; else if (!same && grouped) fp++; else if (same && !grouped) fn++;
        }
        const truthN = new Set(NAMES.map((x) => x[1])).size;
        $("#thrV").textContent = thr.toFixed(2);
        $("#ro").innerHTML = [
          ["Groups found", `${groups.length} <span style="color:var(--muted)">(truth ${truthN})</span>`],
          ["Same-company pairs joined", `${tp} of ${tp + fn}`],
          ["Different companies merged (pairs)", fp ? `<span class="pill bad">${fp}</span>` : "0"],
          ["Same company left apart (pairs)", fn ? `<span class="pill warn">${fn}</span>` : "0"],
          ["Precision of merges", tp + fp ? ((tp / (tp + fp)) * 100).toFixed(0) + "%" : "–"],
          ["Recall of merges", ((tp / (tp + fn)) * 100).toFixed(0) + "%"],
        ].map(([n, v]) => `<div class="ro"><b>${n}</b><span class="num">${v}</span></div>`).join("");
      }
      const draw = () => { drawPair(); drawAll(); };
      $("#opts").addEventListener("change", (e) => { const k = e.target.dataset.k; if (k) { opt[k] = e.target.checked; draw(); } });
      $("#meas").addEventListener("click", (e) => { const t = e.target.closest("button"); if (!t) return; meas = t.dataset.v; $("#meas").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === t))); draw(); });
      $("#thr").addEventListener("input", (e) => { thr = +e.target.value; draw(); });
      $("#a").addEventListener("input", (e) => { a = e.target.value; draw(); });
      $("#b").addEventListener("input", (e) => { b = e.target.value; draw(); });
      $("#heat").addEventListener("click", (e) => { const td = e.target.closest("td[data-i]"); if (!td || td.dataset.i === td.dataset.j) return; a = NAMES[+td.dataset.i][0]; b = NAMES[+td.dataset.j][0]; $("#a").value = a; $("#b").value = b; draw(); });
      draw();
      return null;
    },
  });
})();
