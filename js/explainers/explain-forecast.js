// Why is the forecast what it is? A LightGBM forecast split into parts that add up, for one item or a whole range.
// The numbers and the trees come from js/explain-forecast-data.js (made by models/explain-forecast.py), loaded only when this page opens.
(function () {
  "use strict";
  const HTML = `<div class="xtop"><div class="pickers"><label><span>Product</span><select id="sp"></select></label><label><span>Store</span><select id="ss"></select></label></div>
<div class="xsw" id="sw" role="group" aria-label="Model"><button type="button" data-m="simple">Simple model</button><button type="button" data-m="lags">With lags</button></div></div>
<p id="scope"></p>
<div class="pick"><button type="button" id="prev" aria-label="Previous week">‹</button><b id="wk" aria-live="polite"></b><button type="button" id="next" aria-label="Next week">›</button></div>
<div id="weeks"></div>
<div class="key s m"><span><i class="act"></i>Actual</span><span id="pk"></span>Coloured bars are the forecast. Tap a week.</div>
<div class="xmain"><section class="box" aria-label="Actual, forecast and its parts"><div id="top"></div><p id="miss" class="s m"></p><div id="steps"></div></section>
<div><section class="box" id="short" style="margin-bottom:16px"></section><section class="box"><h3>The model</h3><p class="s" id="mtxt"></p></section></div></div>
<div id="views" role="group" aria-label="More detail"></div>
<section class="pane" id="p-who" hidden><h2>Which items make up the forecast</h2><p class="m">The parts of every item add up to the parts of the group. Tap a row to explain just that one.</p><div class="who" id="who"></div></section>
<section class="pane" id="p-cmp" hidden><h2>What drives each one</h2><p class="m">Two groups can grow for different reasons: one on season, another on offers.</p><div class="box" id="mx" style="margin-top:14px"></div>
<div class="who"><div class="box"><h3>Compare two</h3><div class="pickers" style="margin-top:10px"><label><span>First</span><select id="ca"></select></label><label><span>Second</span><select id="cb"></select></label></div><div id="cres"></div></div>
<div class="box"><h3>The same part over time</h3><label class="ctl"><span>Part</span><select id="cm"></select></label><p id="cnote"></p><b id="oh0"></b><svg id="o0" class="ov"></svg><b id="oh1"></b><svg id="o1" class="ov"></svg><p class="s m">Last 52 weeks, then the 13 forecast weeks on the shaded background. The outlined bar is the week you picked. Both use the same scale, as a share of each one's usual level.</p></div></section>
<section class="pane" id="p-mon" hidden><h2>What is unique about this month?</h2><p class="m">A month against its normal self, part by part. Growth and season are expected, so whatever is left is particular to that month.</p><div class="pickers"><label><span>Month</span><select id="mo"></select></label><label><span>Compare with</span><select id="mr"><option value="norm">Same month, past years</option><option value="last">Same month last year</option><option value="avg">Average week, all year</option></select></label></div>
<div class="who"><div class="box" id="mres"></div><div><div class="box" id="myr"></div><div class="box" id="msb" style="margin-top:16px"></div></div></div></section>
<section class="pane" id="p-calc" hidden><h2>How each part is calculated</h2><p class="m">Pick a part. The three charts share one scale, so you can watch the pattern appear as everything else is taken away.</p><div id="tabs"></div><div id="calc"></div><div class="box" style="margin-top:16px"><h3 id="exh"></h3><div id="ex"></div></div></section>
<section class="pane" id="p-what" hidden><h2>What if things were different?</h2><p class="m">The LightGBM model runs here in the page, so each change gives a fresh forecast for the week.</p><div id="what"><div class="box"><h3>Change the plan</h3>
<div class="row xbig"><div class="t"><span>New forecast</span><span class="n" id="wf"></span></div><div class="track" id="wb"></div></div><p class="s m" id="wd" aria-live="polite"></p>
<label class="ctl"><span>Discount on every item selected</span><select id="wdisc"></select></label>
<label class="ctl"><span>In-store display</span><select id="wdisp"><option value="">As planned</option><option value="0">No displays</option><option value="1">Display on every item selected</option></select></label>
<label class="ctl"><span>Temperature</span><select id="wtemp"></select></label>
<label class="ctl" style="margin-bottom:6px"><span>Public holiday</span><select id="whol"><option value="">As planned</option><option value="0">No holiday</option><option value="1">Holiday week</option></select></label>
<button type="button" class="cal" id="rs">Back to the plan</button></div>
<div class="box"><h3>What moves this forecast most</h3><p class="s m">Each bar changes one thing and leaves the rest as planned. The upright line is the current forecast.</p><div id="tor"></div></div></div></section>
<section class="pane" id="p-left" hidden><h2>What the forecast didn't explain</h2><div id="left"></div></section>
<section class="pane" id="p-tab" hidden><h2>All 13 weeks as numbers</h2><div class="scroll"><table id="tbl"></table></div></section>
<div id="tip" hidden></div>`;

  // Draws the whole tool into root and returns a cleanup function.
  function build(root) {
    root.innerHTML = HTML;
    const { simple: SI, lags: LA } = Lab.explainForecastData,
      CM = SI.common,
      NP = CM.products.length,
      NS = CM.stores.length,
      ALLS = [...Array(NP * NS).keys()],
      sP = (s) => Math.floor(s / NS),
      sS = (s) => s % NS;
    const $ = (s) => root.querySelector(s),
      $$ = (s) => root.querySelectorAll(s),
      f0 = (v) => Math.round(v).toLocaleString("en"),
      sg = (v) => (Math.round(v) > 0 ? "+" : Math.round(v) < 0 ? "−" : "") + f0(Math.abs(v)),
      sum = (a) => a.reduce((x, y) => x + y, 0),
      avg = (a) => (a.length ? sum(a) / a.length : 0),
      pcs = (v) => (v * 100).toFixed(1) + "%";
    const NAMES = {
      simple: [
        ["base", "Usual level"],
        ["trend", "Growth"],
        ["season", "Season"],
        ["promo", "Promotion"],
        ["cann", "Other offers"],
        ["hol", "Holiday"],
        ["temp", "Weather"],
        ["recent", "Recent sales"],
      ],
      lags: [
        ["base", "Usual level"],
        ["trend", "Growth"],
        ["season", "Time of year"],
        ["lasty", "Last year's sales"],
        ["promo", "Promotion"],
        ["cann", "Other offers"],
        ["hol", "Holiday"],
        ["temp", "Weather"],
        ["recent", "Recent weeks"],
      ],
    };
    const n0 = CM.n - CM.t0,
      TN = CM.dates.length,
      store = new Map();
    // ---- the LightGBM model itself, run in the page
    const tree = (n, x) => {
      while (typeof n != "number") n = (Number.isNaN(x[n[0]]) ? n[2] : x[n[0]] <= n[1]) ? n[3] : n[4];
      return n;
    };
    const run = (M, s, i, x) => M.scale[s] * (M.tl[s][i] + sum(M.trees.map((t) => tree(t, x))));
    // forecast every item for week i, with changes applied to the items in S (and rivals, if asked)
    function scen(m, i, S, c = {}) {
      const M = m == "lags" ? LA : SI,
        ix = (f) => M.feats.indexOf(f),
        t = n0 + i,
        inS = new Set(S),
        rivals = (s) => !inS.has(s) && S.some((q) => sS(q) == sS(s));
      const d = ALLS.map((s) => (c.disc != null && inS.has(s) ? c.disc : c.rival != null && rivals(s) ? c.rival : CM.disc[s][t]));
      return ALLS.map((s) => {
        const x = M.X[s][i].slice(),
          set = (f, v) => {
            const j = ix(f);
            if (j >= 0) x[j] = v;
          },
          on = inS.has(s),
          b = c.disp != null && on ? c.disp : CM.disp[s][t];
        set("disc", d[s]);
        set("disp", b);
        set("combo", d[s] * b);
        set("oth", (sum(ALLS.filter((q) => sS(q) == sS(s)).map((q) => d[q])) - d[s]) / (NP - 1));
        if (c.hol != null) set("hol", c.hol);
        const T = c.temp != null ? c.temp : c.dt != null ? CM.ta[t] + c.dt : null;
        if (T != null) {
          set("temp", T);
          set("temp_summer", (T * (1 + Math.cos((2 * Math.PI * (CM.woy[t] - 29)) / 52))) / 2);
        }
        if (on && c.run) for (const f of ["last", "avg4", "avg13", "yoy", "gap"]) if (ix(f) >= 0) x[ix(f)] += c.run;
        if (on && c.ly) for (const f of ["ly", "ly4"]) if (ix(f) >= 0) x[ix(f)] += c.ly;
        return run(M, s, i, x);
      });
    }
    const at = (v, S) => sum(S.map((s) => v[s]));
    // ---- add up any set of items
    function load(m, S) {
      const key = m + S.join();
      if (store.has(key)) return store.get(key);
      const M = m == "lags" ? LA : SI,
        Q = (a, i) => sum(S.map((s) => a[s][i])),
        base = sum(S.map((s) => M.base[s])),
        K = Object.keys(M.parts);
      const R = CM.dates.map((date, i) => {
        const p = { base };
        K.forEach((k) => (p[k] = Q(M.parts[k], i)));
        if (m == "simple") p.promo = p.disc + p.disp;
        const o = {
          i,
          t: CM.t0 + i,
          date,
          act: Q(CM.act, i),
          p,
          raw: p,
          discount: Q(CM.disc, i) / S.length,
          display: Q(CM.disp, i) / S.length,
          holiday: CM.hol[i],
          ta: i < n0 ? CM.ta[i] : CM.ta[i],
          real: CM.real[i],
          woy: CM.woy[i],
          gap: Q(M.gap, i),
        };
        o.oth = avg(S.map((s) => (sum(ALLS.filter((q) => sS(q) == sS(s)).map((q) => CM.disc[q][i])) - CM.disc[s][i]) / (NP - 1)));
        if (m == "lags") o.ly = Q(M.ly, i);
        o.f = sum(NAMES[m].map(([k]) => p[k]));
        o.res = o.act - o.f;
        o.up = sum(NAMES[m].map(([k]) => Math.max(0, p[k])));
        return o;
      });
      const F = R.slice(n0),
        e = M.err[0].map((_, j) => Q(M.err, j)),
        a = e.map((_, j) => Q(CM.btact, j)),
        nv = e.map((_, j) => Q(CM.btnv, j)),
        q = [...e].sort((x, y) => x - y),
        ab = (v) => sum(v.map(Math.abs)),
        sl = sum(S.map((s) => M.slope[s]));
      const out = {
        M,
        R,
        H: R.slice(0, n0),
        F,
        P: NAMES[m],
        base,
        slope: sl,
        lo: q[Math.round(0.1 * (q.length - 1))],
        hi: q[Math.round(0.9 * (q.length - 1))],
        wape: ab(e) / sum(a),
        nwape: ab(nv) / sum(a),
        runs: e.length / CM.h,
        blind: ab(F.map((r) => r.res)) / sum(F.map((r) => r.act)),
      };
      store.set(key, out);
      return out;
    }
    let mode = "simple",
      pr = -1,
      st = -1,
      cur = 1,
      S = ALLS,
      V,
      H,
      F,
      P,
      W,
      tab = "season",
      MAX = 1;
    const LAG = () => mode == "lags";
    const items = (p, s) => ALLS.filter((q) => (p < 0 || sP(q) == p) && (s < 0 || sS(q) == s));
    const dt = (s, o = { day: "numeric", month: "short" }) => new Date(s + "T12:00").toLocaleDateString("en-GB", o),
      pc = (v) => (v / MAX) * 100 + "%",
      C = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1).replace(".0", "") + "°C";
    const and = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1)),
      low = (s) => s.toLowerCase(),
      nm = () =>
        pr < 0 && st < 0
          ? "the whole range"
          : pr < 0
            ? `all products at ${CM.stores[st]}`
            : st < 0
              ? `${CM.products[pr]} at all stores`
              : `${CM.products[pr]} at ${CM.stores[st]}`;
    // what is on offer among a set of items in week t
    function offers(X, t) {
      const o = [];
      CM.products.forEach((n, p) => {
        const all = X.filter((s) => sP(s) == p),
          on = all.filter((s) => CM.disc[s][t] > 0);
        if (!on.length) return;
        const ds = on.filter((s) => CM.disp[s][t]);
        o.push(
          `${n} ${CM.disc[on[0]][t]}% off${on.length < all.length ? " in " + and(on.map((s) => CM.stores[sS(s)])) : ""}${ds.length ? (ds.length == on.length ? " with a display" : " with displays in " + and(ds.map((s) => CM.stores[sS(s)]))) : ""}`,
        );
      });
      return and(o);
    }
    const nice = (v) => {
      const e = 10 ** Math.floor(Math.log10(v)),
        m = v / e;
      return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
    };

    // one chart: past weeks as dots (or one line per year), a line, and this week
    function chart(el, w, f, { y0, y1, last = true, k, label, years, h = 190 }) {
      const W0 = el.clientWidth,
        l = 54,
        r = 12,
        t = 12,
        b = 26,
        xs = [...H.map(w.x), ...w.line.map((a) => a[0]), w.at[0]],
        ys = [...H.map(f), ...w.line.map((a) => a[1]), w.at[1], 0],
        x0 = Math.min(...xs),
        x1 = Math.max(...xs);
      y0 = y0 ?? Math.min(...ys);
      y1 = y1 ?? Math.max(...ys);
      const X = (v) => l + 6 + ((v - x0) / (x1 - x0 || 1)) * (W0 - l - r - 12),
        Y = (v) => t + ((y1 - v) / (y1 - y0 || 1)) * (h - t - b),
        sp = nice((y1 - y0 || 1) / 4.5);
      let g = "";
      for (let v = Math.ceil(y0 / sp) * sp; v <= y1 + 1e-9; v += sp)
        g += `<line x1="${l}" x2="${W0 - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${Math.abs(v) > 1e-9 ? "grid" : "muted"})"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${sg(v) || "0"}</text>`;
      let end = -99;
      g += w.ticks
        .map(([v, s], i) => {
          const a = i == 0 ? "start" : i == w.ticks.length - 1 ? "end" : "middle",
            wd = s.length * 7,
            x = X(v),
            L = a == "start" ? x : a == "end" ? x - wd : x - wd / 2;
          if (i && i < w.ticks.length - 1 && (L < end + 8 || L + wd > W0 - r - w.ticks.at(-1)[1].length * 7 - 8)) return "";
          end = L + wd;
          return `<text x="${x}" y="${h - 6}" text-anchor="${a}">${s}</text>`;
        })
        .join("");
      const pa = (a, c, sw, o = 1) =>
        `<path d="M${a.map((p) => X(p[0]).toFixed(1) + " " + Y(p[1]).toFixed(1)).join("L")}" fill="none" stroke="var(${c})" stroke-width="${sw}" opacity="${o}"/>`;
      if (years)
        YRS().forEach(
          (y, i) =>
            (g += pa(
              H.filter((a) => a.date.slice(0, 4) == y)
                .sort((a, b) => a.woy - b.woy)
                .map((a) => [a.woy, f(a)]),
              YC[i],
              1.5,
              0.8,
            )),
        );
      else g += H.map((a) => `<circle cx="${X(w.x(a)).toFixed(1)}" cy="${Y(f(a)).toFixed(1)}" r="2.6" fill="var(--${k})" opacity=".4"/>`).join("");
      if (last)
        g +=
          pa(w.line, label[0] == "~" ? "--" + k : "--ink", 2.2) +
          `<circle cx="${X(w.at[0])}" cy="${Y(w.at[1])}" r="7" fill="var(--${k})" stroke="var(--ink)" stroke-width="2.5"/>`;
      el.innerHTML = g;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", label.replace("~", ""));
      el.onpointermove = el.onpointerdown = (e) => {
        const bx = el.getBoundingClientRect(),
          mx = e.clientX - bx.left,
          my = e.clientY - bx.top;
        let best,
          bd = 900;
        H.forEach((p) => {
          const d = (X(w.x(p)) - mx) ** 2 + (Y(f(p)) - my) ** 2;
          if (d < bd) {
            bd = d;
            best = p;
          }
        });
        const tip = $("#tip");
        if (!best) {
          tip.hidden = true;
          return;
        }
        tip.textContent = `Week of ${dt(best.date, { day: "numeric", month: "short", year: "numeric" })}: ${w.fx(best)}, ${sg(f(best)) || 0} units`;
        tip.hidden = false;
        tip.style.left = Math.min(e.clientX + 12, window.innerWidth - 230) + "px";
        tip.style.top = Math.max(e.clientY - 58, 6) + "px";
      };
      el.onpointerleave = () => ($("#tip").hidden = true);
    }
    const YC = ["--trend", "--season", "--promo", "--recent", "--temp"],
      YRS = () => [...new Set(H.map((a) => a.date.slice(0, 4)))];
    const part = (k) => (p) => p.p[k] + p.res;
    function smooth(x, k) {
      const s = H.map((a) => [x(a), a.p[k]]).sort((a, b) => a[0] - b[0]),
        u = [...new Set(s.map((a) => a[0]))];
      if (u.length < 9 || k == "season") return u.map((v) => [v, avg(s.filter((a) => a[0] == v).map((a) => a[1]))]);
      const z = s.filter((a) => a[0] == 0),
        q = z.length > 40 ? s.filter((a) => a[0] != 0) : s,
        n = z.length > 40 ? 6 : 12,
        bin = Array.from({ length: n }, (_, i) => q.slice(Math.round((i * q.length) / n), Math.round(((i + 1) * q.length) / n)))
          .filter((a) => a.length)
          .map((a) => [avg(a.map((c) => c[0])), avg(a.map((c) => c[1]))]);
      return (z.length > 40 ? [[0, avg(z.map((a) => a[1]))], ...bin] : bin).sort((a, b) => a[0] - b[0]);
    }

    // ---- feature list (every feature in the lag model, added over the items)
    const wv = () => "set by the date",
      cnt = (v) => (S.length == 1 ? (v[0] ? "yes" : "no") : `${v.filter(Boolean).length} of ${S.length} items`),
      dsc = (v) => (S.length == 1 ? (v[0] ? v[0] + "% off" : "none") : v.some(Boolean) ? `${v.filter(Boolean).length} of ${S.length} items` : "none"),
      un = (v) => sg(sum(v.map((a, j) => a * LA.scale[S[j]]))) || "0",
      vs = (v) => `${sg(sum(v.map((a, j) => (a - LA.Un[S[j]]) * LA.scale[S[j]]))) || "0"} against an ordinary week`;
    const FT = {
      week: ["Week number", (v) => "week " + v[0]],
      sin1: ["Yearly wave, spring to autumn", wv],
      cos1: ["Yearly wave, winter to summer", wv],
      sin2: ["Half-year wave, first part", wv],
      cos2: ["Half-year wave, second part", wv],
      ly: ["Same week last year (lag 52)", vs],
      ly4: ["3-week average around it last year", vs],
      lydisc: ["Discount that week last year", dsc],
      disc: ["Discount", dsc],
      disp: ["In-store display", cnt],
      combo: ["Discount and display together", cnt],
      disc_prev: ["Discount the week before", dsc],
      oth: ["Average discount on other products", (v) => avg(v).toFixed(1) + "% off"],
      hol: ["Holiday this week", (v) => (v[0] ? "yes" : "no")],
      hol_next: ["Holiday next week", (v) => (v[0] ? "yes" : "no")],
      temp: ["Temperature against normal", (v) => (v[0] ? C(v[0]) : "normal")],
      temp_summer: ["Temperature, counted more in summer", (v) => (v[0] ? C(v[0]) : "normal")],
      last: ["Last known week (lag 1)", vs],
      lastdisc: ["Discount in that last week", dsc],
      avg4: ["4-week rolling average", vs],
      avg13: ["13-week rolling average", vs],
      mom: ["Momentum: last 4 weeks less the 4 before", un],
      vol: ["Volatility: spread over 13 weeks", (v) => (S.length == 1 ? "±" + f0(v[0] * LA.scale[S[0]]) : "worked out for each item")],
      yoy: ["Last 4 weeks against a year earlier", un],
      ahead: ["How far ahead the forecast is", (v) => v[0] + (v[0] == 1 ? " week" : " weeks")],
    };
    function feats(k) {
      if (!LAG()) return "";
      const L = LA.groups[k].map((f) => {
          const j = LA.feats.indexOf(f),
            raw = sum(S.map((s) => LA.phi[s][cur][j]));
          return { f, v: S.map((s) => LA.X[s][cur][j]), raw, s: Math.round(raw) };
        }),
        big = L.reduce((a, b) => (Math.abs(b.raw) > Math.abs(a.raw) ? b : a));
      big.s += F[cur].p[k] - sum(L.map((l) => l.s));
      return `<div class="sub f">${L.sort((a, b) => Math.abs(b.s) - Math.abs(a.s))
        .map((l) => `<span>${FT[l.f][0]}<small>${FT[l.f][1](l.v)}</small></span><span class="n" style="text-align:right">${sg(l.s) || "0"}</span>`)
        .join("")}</div>`;
    }
    // ---- subgroups: how each product or store explains its share of a part
    let dim = "s";
    const byP = () => pr < 0 && (st >= 0 || dim == "p");
    const subs = () =>
      S.length == 1
        ? []
        : (byP() ? CM.products.map((n, i) => ({ n, p: i, s: st })) : CM.stores.map((n, i) => ({ n, p: pr, s: i }))).map((g) => ({
            ...g,
            V: load(mode, items(g.p, g.s)),
          }));
    const val = (g, k) => (k == "miss" ? g.V.F[cur].act - g.V.F[cur].f : k == "base" ? g.V.base : g.V.F[cur].p[k]);
    // run any explanation as if one subgroup were selected, then put the page's own selection back
    function as(g, fn) {
      const o = [pr, st, S, V, H, F, P];
      pr = g.p;
      st = g.s;
      S = items(pr, st);
      V = g.V;
      ({ H, F, P } = V);
      try {
        return fn();
      } finally {
        [pr, st, S, V, H, F, P] = o;
      }
    }
    const pcu = (v) => (Math.abs(v) < 0.005 ? "0%" : (v < 0 ? "−" : "+") + Math.abs(v * 100).toFixed(0) + "%");
    function lead(k) {
      const L = subs().map((g) => ({ g, v: val(g, k), b: g.V.base })),
        T = sum(L.map((l) => l.v)),
        sgn = Math.sign(T);
      if (!L.length || !T) return null;
      const same = L.filter((l) => Math.sign(l.v) == sgn).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)),
        opp = L.filter((l) => l.v && Math.sign(l.v) != sgn).sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
      return { L, T, top: same[0], same, opp };
    }
    function leadText(k) {
      const z = lead(k);
      if (!z) return "";
      const { top, opp, T, same } = z,
        n = top.g.n,
        sh = top.v / T,
        bs = top.b / V.base,
        r = F[cur];
      let s;
      if (k == "miss")
        return `<p><b>${n}</b> sold ${f0(Math.abs(top.v))} ${T > 0 ? "more" : "less"} than forecast, the biggest share of the miss.${opp.length ? ` ${and(opp.slice(0, 2).map((o) => `<b>${o.g.n}</b> (${sg(o.v)})`))} missed in the other direction, which hides part of it in the total.` : ""}</p>`;
      if (k == "base") return `<p><b>${n}</b> is the biggest at ${f0(top.v)}, ${(sh * 100).toFixed(0)}% of the usual level.</p>`;
      s =
        same.length == 1 && !opp.length
          ? `All of this comes from <b>${n}</b>.`
          : `<b>${n}</b> ${T > 0 ? "adds" : "loses"} the most, ${sg(top.v)}` +
            (opp.length ? "." : `, which is ${(sh * 100).toFixed(0)}% of this part${sh > bs * 1.25 ? ` from ${(bs * 100).toFixed(0)}% of usual sales` : ""}.`);
      const why = {
        trend: () => `It is ${top.g.V.slope < 0 ? "shrinking" : "growing"} by ${Math.abs(top.g.V.slope).toFixed(2)} units a week.`,
        promo: () => {
          const o = offers(items(top.g.p, top.g.s), r.i);
          return o ? `On offer there: ${o}.` : "";
        },
        cann: () => {
          const p = top.g.V.F[cur].p.promo;
          return p > 0 ? "" : "It has no offer of its own, so its shoppers switch to the products that do.";
        },
      }[k];
      s += " " + (why ? why() : `That is ${pcu(top.v / top.b)} on its own usual level, against ${pcu(T / V.base)} for the group.`);
      if (opp.length) s += ` ${and(opp.slice(0, 2).map((o) => `<b>${o.g.n}</b> (${sg(o.v)})`))} ${opp.length > 1 ? "go" : "goes"} the other way.`;
      return `<p>${s}</p>`;
    }
    function from(k) {
      const G = subs();
      if (!G.length) return "";
      const L = G.map((g) => val(g, k)),
        lo = Math.min(0, ...L),
        hi = Math.max(0, ...L),
        z = hi - lo;
      if (!z) return "";
      const both = pr < 0 && st < 0,
        tap = k != "base" && k != "miss";
      return `<div class="from">${leadText(k)}${both ? `<div class="dim"><button data-dim="p" aria-pressed="${dim == "p"}">By product</button><button data-dim="s" aria-pressed="${dim == "s"}">By store</button></div>` : `<b class="s">By ${byP() ? "product" : "store"}</b>`}${tap ? '<p class="s m" style="margin:4px 0">Tap one to see its own explanation.</p>' : ""}${G.map((g, i) => `<${tap ? `button data-sub="${k}" data-i="${i}" aria-expanded="false"` : "div"} class="fr"><span>${g.n}${tap ? ' <span class="ar">▸</span>' : ""}</span><span class="bar"><i style="left:${((Math.min(0, L[i]) - lo) / z) * 100}%;width:${(Math.abs(L[i]) / z) * 100}%"></i></span><span class="n">${k == "base" ? f0(L[i]) : sg(L[i]) || "0"}</span></${tap ? "button" : "div"}>`).join("")}</div>`;
    }
    // open one subgroup's explanation of one part, inside the group's card
    function openSub(btn) {
      const k = btn.dataset.sub,
        was = btn.getAttribute("aria-expanded") == "true",
        box = btn.parentNode;
      box.querySelector(".in")?.remove();
      box.querySelectorAll("[data-sub]").forEach((b) => b.setAttribute("aria-expanded", "false"));
      if (was) return;
      btn.setAttribute("aria-expanded", "true");
      const g = subs()[btn.dataset.i],
        d = document.createElement("div");
      d.className = "in";
      btn.after(d);
      as(g, () => {
        const w = why(F[cur])[k],
          v = F[cur].p[k],
          share = v / V.base,
          deeper =
            S.length > 1
              ? st < 0
                ? CM.stores.map((n, s) => [n, load(mode, items(pr, s)).F[cur].p[k]])
                : CM.products.map((n, p) => [n, load(mode, items(p, st)).F[cur].p[k]])
              : [];
        d.innerHTML = `<b>${g.n}: ${sg(v) || "0"}</b><span class="s m"> (${pcu(share)} on its usual level of ${f0(V.base)})</span>${w.txt}${k == "trend" ? "" : feats(k)}${deeper.some((x) => x[1]) ? `<p class="s">By ${st < 0 ? "store" : "product"}: ${deeper.map(([n, x]) => `${n} <span class="n">${sg(x) || "0"}</span>`).join(", ")}.</p>` : ""}<svg></svg><button class="cal" data-goto="${g.p},${g.s}">Explain everything for ${g.n}</button>`;
        chart(d.querySelector("svg"), w.ch, part(k), { k, label: `~${g.n}: past weeks, learned effect and this week` });
        const el = d.querySelector("svg"),
          H0 = H,
          mv = el.onpointermove;
        el.onpointermove = el.onpointerdown = (e) => {
          const o = H;
          H = H0;
          try {
            mv(e);
          } finally {
            H = o;
          }
        };
      });
    }
    // ---- compare subgroups
    // how often a set of items has had an offer over the last year of history
    function rhythm(X) {
      const on = [];
      for (let i = n0 - 52; i < n0; i++) if (X.some((s) => CM.disc[s][i] > 0)) on.push(i);
      const g = on.slice(1).map((v, j) => v - on[j]),
        ever = X.some((s) => CM.disc[s].slice(0, n0).some(Boolean));
      return {
        n: on.length,
        ever,
        txt: !ever
          ? "never runs offers"
          : !on.length
            ? "had no offers in the last year"
            : g.length > 3 && g.every((v) => v == g[0]) && g[0] > 1
              ? `runs offers on a fixed cycle, every ${g[0]} weeks`
              : `had something on offer in ${on.length} of the last 52 weeks, with no fixed cycle`,
      };
    }
    const opts = () =>
      [
        ...(pr < 0 ? CM.products.map((n, i) => ({ id: "p" + i, n, p: i, s: st })) : []),
        ...(st < 0 ? CM.stores.map((n, i) => ({ id: "s" + i, n, p: pr, s: i })) : []),
      ].map((g) => ({ ...g, V: load(mode, items(g.p, g.s)) }));
    const PK = () => P.slice(1),
      rate = (g, k, r = g.V.F[cur]) => r.p[k] / g.V.base;
    let ca = "s1",
      cb = "s3",
      cm = "promo";
    function reason(g, k) {
      const X = items(g.p, g.s),
        h = g.V.H,
        b = g.V.base;
      if (k == "promo") {
        const o = offers(X, F[cur].i);
        return `${g.n} ${rhythm(X).txt}${o ? `. This week: ${o}` : ", and has nothing on offer this week"}.`;
      }
      if (k == "season") {
        const v = smoothOf(h);
        return `${g.n} swings from ${pcu(Math.min(...v) / b)} in its quietest weeks to ${pcu(Math.max(...v) / b)} at its peak.`;
      }
      if (k == "trend")
        return `${g.n} is ${g.V.slope < 0 ? "shrinking" : "growing"} by about ${Math.abs(((g.V.slope * 52) / b) * 100).toFixed(1)}% of its usual level a year.`;
      if (k == "cann") return `${g.n} sees an average of ${g.V.F[cur].oth.toFixed(1)}% off across competing products this week.`;
      return `${g.n}: ${pcu(rate(g, k))} on its usual level.`;
    }
    const smoothOf = (h) => [...new Set(h.map((a) => a.woy))].map((w) => avg(h.filter((a) => a.woy == w).map((a) => a.p.season)));
    function matrix() {
      const G = subs(),
        K = PK(),
        both = pr < 0 && st < 0,
        tot = (k) => F[cur].p[k] / V.base;
      const own = G.map((g) => {
        const d = K.map(([k, n]) => ({ k, n, d: rate(g, k) - tot(k), v: rate(g, k), t: tot(k) })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
        return { g, d };
      });
      $("#mx").innerHTML =
        (both
          ? `<div class="dim"><button data-dim="p" aria-pressed="${dim == "p"}">By product</button><button data-dim="s" aria-pressed="${dim == "s"}">By store</button></div>`
          : "") +
        `<p><b>What sets each one apart from the group:</b></p><ul>${own.map(({ g, d }) => `<li><b>${g.n}:</b> ${low(d.n)}, ${pcu(d.v)} against ${pcu(d.t)} for the group.</li>`).join("")}</ul>
 <div class="scroll"><table class="mx"><tr><th>Part</th>${G.map((g) => `<th>${g.n}</th>`).join("")}<th>Group</th></tr>${K.map(([k, n]) => {
   const mx = Math.max(...G.map((g) => Math.abs(rate(g, k))), 0.0001);
   return `<tr><td>${n}</td>${G.map((g) => {
     const v = rate(g, k),
       q = Math.abs(v) < 0.005 ? 0 : (Math.abs(v) / mx) * Math.min(1, mx / 0.04);
     return `<td style="background:color-mix(in srgb,var(--${k}) ${Math.round(q * 45)}%,transparent)">${Math.abs(v) < 0.005 ? "0%" : pcu(v)}</td>`;
   }).join("")}<td>${Math.abs(tot(k)) < 0.005 ? "0%" : pcu(tot(k))}</td></tr>`;
 }).join(
   "",
 )}<tr><td><b>Forecast</b></td>${G.map((g) => `<td><b>${pcu(g.V.F[cur].f / g.V.base - 1)}</b></td>`).join("")}<td><b>${pcu(F[cur].f / V.base - 1)}</b></td></tr></table></div><p class="s m">Each number is a share of that ${byP() ? "product's" : "store's"} own usual level, so big and small ones compare fairly. Stronger colour means a bigger effect within the row.</p>`;
    }
    function compare() {
      const O = opts();
      if (!O.some((o) => o.id == ca)) ca = O[0].id;
      if (!O.some((o) => o.id == cb) || cb == ca) cb = O.find((o) => o.id != ca).id;
      const A = O.find((o) => o.id == ca),
        B = O.find((o) => o.id == cb),
        K = PK();
      if (!K.some((k) => k[0] == cm)) cm = "promo";
      const op = (s) => O.map((o) => `<option value="${o.id}"${o.id == s ? " selected" : ""}>${o.n}</option>`).join("");
      $("#ca").innerHTML = op(ca);
      $("#cb").innerHTML = op(cb);
      $("#cm").innerHTML = K.map(([k, n]) => `<option value="${k}"${k == cm ? " selected" : ""}>${n}</option>`).join("");
      const D = K.map(([k, n]) => ({ k, n, a: rate(A, k), b: rate(B, k) })),
        v = D.flatMap((d) => [d.a, d.b]),
        lo = Math.min(0, ...v),
        z = Math.max(0, ...v) - lo || 1,
        bar = (x, k, f) =>
          `<span class="bar"><i class="${f}" style="left:${((Math.min(0, x) - lo) / z) * 100}%;width:${(Math.abs(x) / z) * 100}%;background-color:var(--${k})"></i></span>`;
      const top = [...D].sort((a, b) => Math.abs(b.a - b.b) - Math.abs(a.a - a.b)).slice(0, 2);
      $("#cres").innerHTML =
        `<p><b>${A.n}</b> is forecast at ${f0(A.V.F[cur].f)}, ${pcu(A.V.F[cur].f / A.V.base - 1)} on its usual level. <b>${B.n}</b> is at ${f0(B.V.F[cur].f)}, ${pcu(B.V.F[cur].f / B.V.base - 1)}. The biggest differences:</p><ul>${top.map((d) => `<li><b>${d.n}, ${pcu(d.a)} against ${pcu(d.b)}.</b> ${reason(A, d.k)} ${reason(B, d.k)}</li>`).join("")}</ul>
 <p class="s m">Top bar in each pair: ${A.n}. Striped bar: ${B.n}.</p>${D.map((d) => `<div class="pair"><span>${d.n}</span><div>${bar(d.a, d.k, "")}${bar(d.b, d.k, "neg")}</div><span class="n">${pcu(d.a)}<br>${pcu(d.b)}</span></div>`).join("")}`;
      over(A, B);
    }
    // one part over the last year and the 13 forecast weeks, for both groups on the same scale
    function over(A, B) {
      const rows = (g) => g.V.R.slice(n0 - 52),
        all = [A, B].flatMap((g) => rows(g).map((r) => rate(g, cm, r))),
        y0 = Math.min(0, ...all),
        y1 = Math.max(0, ...all, y0 + 0.02);
      $("#cnote").innerHTML = [A, B].map((g) => reason(g, cm)).join(" ");
      [A, B].forEach((g, j) => {
        const el = $("#o" + j);
        $("#oh" + j).textContent = g.n;
        const w = el.clientWidth,
          h = 130,
          l = 48,
          R = rows(g),
          X = (i) => l + (i / R.length) * (w - l - 4),
          Y = (v) => 8 + ((y1 - v) / (y1 - y0)) * (h - 34),
          bw = (w - l - 4) / R.length,
          sp = nice((y1 - y0) / 3);
        let s = `<rect x="${X(52)}" y="4" width="${w - 4 - X(52)}" height="${h - 26}" fill="var(--grid)"/>`;
        for (let v = Math.ceil(y0 / sp - 1e-9) * sp; v <= y1 + 1e-9; v += sp)
          s += `<line x1="${l}" x2="${w - 4}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--${Math.abs(v) < 1e-9 ? "muted" : "line"})"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.abs(v) < 1e-9 ? "0%" : (v > 0 ? "+" : "−") + Math.abs(v * 100).toFixed(sp < 0.01 ? 1 : 0) + "%"}</text>`;
        s +=
          R.map((r, i) => {
            const v = rate(g, cm, r);
            return v
              ? `<rect x="${X(i) + 0.5}" y="${Math.min(Y(v), Y(0))}" width="${Math.max(bw - 1, 1.5)}" height="${Math.max(Math.abs(Y(v) - Y(0)), 1)}" fill="var(--${cm})"${i == 52 + cur ? ' stroke="var(--ink)" stroke-width="2"' : ""}><title>Week of ${dt(r.date)}: ${pcu(v)}</title></rect>`
              : "";
          }).join("") +
          `<text x="${l}" y="${h - 6}">${dt(R[0].date, { month: "short", year: "numeric" })}</text><text x="${w - 4}" y="${h - 6}" text-anchor="end">Forecast</text>`;
        el.innerHTML = s;
        el.setAttribute("role", "img");
        el.setAttribute("aria-label", `${g.n}: this part over the last year and the 13 forecast weeks`);
      });
    }
    function groups() {
      matrix();
      compare();
    }
    // ---- one month against a normal one. Weeks belong to the month their Monday falls in; everything is an average per week.
    let mon = "",
      monFor = -1,
      mref = "norm";
    const mkey = (i) => CM.dates[i].slice(0, 7),
      mweeks = (k) => CM.dates.map((_, i) => i).filter((i) => mkey(i) == k),
      mname = (k, y = true) => dt(k + "-15", y ? { month: "long", year: "numeric" } : { month: "long" });
    // past weeks use actual sales (so they carry an unexplained part), forecast weeks use the forecast
    const mavg = (G, ix) => {
      const o = { tot: avg(ix.map((i) => (i < n0 ? G.R[i].act : G.R[i].f))), res: avg(ix.map((i) => (i < n0 ? G.R[i].res : 0))) };
      G.P.slice(1).forEach(([k]) => (o[k] = avg(ix.map((i) => G.R[i].p[k]))));
      return o;
    };
    function mrefs() {
      const st = mweeks(mon)[0],
        same = [...new Set(CM.dates.slice(0, Math.min(st, n0)).map((d) => d.slice(0, 7)))].filter((k) => k.slice(5) == mon.slice(5) && k != mon);
      return { same, ix: mref == "avg" ? H.map((r) => r.i) : (mref == "last" ? same.slice(-1) : same).flatMap(mweeks) };
    }
    function month() {
      const ix = mweeks(mon),
        { same, ix: rx } = mrefs(),
        a = mavg(V, ix),
        b = mavg(V, rx),
        mn = mname(mon, false),
        keys = [...P.slice(1).map((p) => p[0]), "res"],
        nmk = (k) => (k == "res" ? "Unexplained" : P.find((p) => p[0] == k)[1]);
      const what = mref == "avg" ? "an average week of the year" : mref == "last" ? mname(same.at(-1)) : `a normal ${mn}`,
        exp = mref == "avg" ? ["trend", "season"] : ["trend", "season"];
      const D = {};
      keys.forEach((k) => (D[k] = Math.round(a[k] - b[k]) + 0));
      const TA = Math.round(a.tot),
        TB = Math.round(b.tot),
        off = TA - TB - sum(keys.map((k) => D[k]));
      D.season += off;
      const yrs = same.map((k) => ({ k, m: mavg(V, mweeks(k)) })),
        SB = subs().map((g) => ({ g, a: mavg(g.V, ix), b: mavg(g.V, rx) }));
      const shr = (X, ids) => avg(ids.map((i) => X.filter((s) => CM.disc[s][i] > 0).length / X.length)),
        dsc = (ids) => avg(ids.map((i) => R0(i).discount)),
        pct = (v) => (v * 100).toFixed(0) + "%",
        R0 = (i) => V.R[i],
        hw = (ids) => ids.filter((i) => CM.hol[i]).length,
        wks = (n) => n + (n == 1 ? " week" : " weeks"),
        fut = ix.filter((i) => i >= n0 + 2).length;
      const tf = (v) => (Math.abs(v) < 0.05 ? "normal" : `${Math.abs(v).toFixed(1)}°C ${v < 0 ? "cooler" : "warmer"} than normal`);
      const note = {
        trend: "Sales have moved along their growth line since then.",
        season:
          mref == "avg"
            ? "The normal swing for this time of year."
            : "The same time of year is being compared, so this only moves as dates shift between weeks.",
        promo: `${pct(shr(S, ix))} of items on offer in a typical week, against ${pct(shr(S, rx))}. Average discount ${dsc(ix).toFixed(1)}%, against ${dsc(rx).toFixed(1)}%.${D.promo * (dsc(ix) - dsc(rx)) < 0 ? " Which items are on offer, and when, also changes the effect." : ""}`,
        cann: `${D.cann > 0 ? "Fewer" : "More"} sales were lost to offers on other products.`,
        hol: `${wks(hw(ix))} of ${ix.length} with a public holiday, against ${((hw(rx) / rx.length) * ix.length).toFixed(1).replace(".0", "")} of ${ix.length} normally.`,
        temp: `Temperature ${tf(avg(ix.map((i) => CM.ta[i])))}, against ${tf(avg(rx.map((i) => CM.ta[i])))} in the comparison.${fut ? " Later weeks assume normal weather, because no forecast reaches that far." : ""}`,
        recent: "Momentum from the weeks just before.",
        lasty: "What sales did a year earlier.",
        res: ix.some((i) => i < n0)
          ? "One-offs the model could not explain, in this month or the earlier ones."
          : "One-offs in the earlier months that the model could not explain. A forecast has none.",
      };
      const flag = (k) => {
        if (mref != "norm" || yrs.length < 3 || exp.includes(k) || k == "res") return "";
        const v = yrs.map((y) => y.m[k]),
          e = 0.005 * V.base,
          hi = Math.max(...v),
          lo = Math.min(...v);
        if (k == "cann") return a[k] > hi + e ? `Smallest loss of any ${mn}` : a[k] < lo - e ? `Biggest loss of any ${mn}` : "";
        return a[k] > hi + e ? `Higher than any past ${mn}` : a[k] < lo - e ? `Lower than any past ${mn}` : "";
      };
      const lo = Math.min(0, ...Object.values(D)),
        z = Math.max(0, ...Object.values(D)) - lo || 1,
        top = (k) => {
          if (!SB.length || !D[k]) return "";
          const s = SB.map((x) => [x.g.n, x.a[k] - x.b[k]])
            .filter((x) => Math.sign(x[1]) == Math.sign(D[k]))
            .sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))[0];
          return s && Math.round(s[1]) ? ` Most from ${s[0]}, ${sg(s[1])}.` : "";
        };
      const row = (k) =>
        `<div class="mrow" style="--c:var(--${k == "res" ? "muted" : k})"><div class="fr"><span>${nmk(k)}</span><span class="bar"><i style="left:${((Math.min(0, D[k]) - lo) / z) * 100}%;width:${(Math.abs(D[k]) / z) * 100}%"></i></span><span class="n">${sg(D[k]) || "0"}</span></div>${D[k] ? `<p class="s m">${flag(k) ? `<b class="flag">${flag(k)}.</b> ` : ""}${note[k]}${top(k)}</p>` : ""}</div>`;
      const uq = keys.filter((k) => !exp.includes(k)),
        us = sum(uq.map((k) => D[k])),
        es = sum(exp.map((k) => D[k])),
        rk = uq.filter((k) => k != "res" && Math.abs(D[k]) >= 0.005 * V.base).sort((p, q) => Math.abs(D[q]) - Math.abs(D[p])),
        mx = Math.max(TA, TB, ...yrs.map((y) => y.m.tot)) * 1.02,
        bar = (n, v, c) =>
          `<div class="row xbig"><div class="t"><span>${n}</span><span class="n">${f0(v)}</span></div><div class="track"><i style="left:0;width:${(v / mx) * 100}%;background:var(--${c})"></i></div></div>`;
      const fc = ix.filter((i) => i >= n0),
        act = avg(ix.map((i) => V.R[i].act)),
        cap = (s) => s[0].toUpperCase() + s.slice(1);
      $("#mres").innerHTML =
        `<p><b>${mname(mon)}</b> ${fc.length ? "is forecast at" : "sold"} ${f0(TA)} units a week, ${f0(Math.abs(TA - TB))} ${TA < TB ? "below" : "above"} ${what}. ${sg(es) || 0} of that is expected from growth and season. <b>${sg(us) || 0} is particular to this month</b>${!rk.length ? ", and no single part stands out" : ""}${rk.length ? `, mainly ${low(nmk(rk[0]))} (${sg(D[rk[0]])})${rk[1] ? ` and ${low(nmk(rk[1]))} (${sg(D[rk[1]])})` : ""}` : ""}.</p>` +
        bar(cap(what.replace(/^an? /, "")), TB, "base") +
        bar(mname(mon), TA, "trend") +
        `<h3 style="margin-top:16px">Expected</h3>${exp.map(row).join("")}<h3 style="margin-top:16px">Particular to this month</h3>${[...uq]
          .sort((p, q) => Math.abs(D[q]) - Math.abs(D[p]))
          .map(row)
          .join(
            "",
          )}<div class="row end"><div class="t"><span>Total difference</span><span class="n">${sg(sum(keys.map((k) => D[k]))) || 0}</span></div></div>` +
        (fc.length
          ? `<p class="s m">${fc.length < ix.length ? `${wks(ix.length - fc.length)} of this month had already happened, so actual sales are used there. ` : ""}What really happened: ${f0(act)} units a week.</p>`
          : "");
      $("#myr").innerHTML = yrs.length
        ? `<h3>Every ${mn} side by side</h3><p class="s m">Units a week, split into the same parts. Striped ends are taken off by negative parts. The unexplained part is not drawn.</p>` +
          [...yrs, { k: mon, m: a }]
            .map((y) => {
              const q = P.map(([k]) => [k, k == "base" ? V.base : y.m[k]]),
                up = sum(q.map((x) => Math.max(0, x[1]))),
                f = sum(q.map((x) => x[1])),
                M = Math.max(...[...yrs, { m: a }].map((v) => V.base + sum(P.slice(1).map(([k]) => Math.max(0, v.m[k]))))) * 1.01;
              let u = 0;
              return `<div class="row${y.k == mon ? " me" : ""}"><div class="t"><span>${mname(y.k)}${y.k == mon ? (fc.length ? ", forecast" : ", chosen") : ""}</span><span class="n">${f0(y.m.tot)}</span></div><div class="track xseg" style="height:22px">${q
                .filter((x) => x[1] > 0)
                .map(([k, v]) => {
                  const l = u;
                  u += v;
                  return `<i style="left:${(l / M) * 100}%;width:${(v / M) * 100}%;background:var(--${k})"></i>`;
                })
                .join(
                  "",
                )}${up - f > 1 ? `<i class="off" style="left:${(f / M) * 100}%;width:${((up - f) / M) * 100}%"></i>` : ""}</div><span class="s m">Promotion ${sg(y.m.promo) || 0}, holiday ${sg(y.m.hol) || 0}, weather ${sg(y.m.temp) || 0}</span></div>`;
            })
            .join("")
        : "";
      $("#msb").innerHTML = SB.length
        ? `<h3>What is particular in each ${byP() ? "product" : "store"}</h3><ul>${SB.map((x) => {
            const u = uq
                .filter((k) => k != "res")
                .map((k) => [k, x.a[k] - x.b[k]])
                .sort((p, q) => Math.abs(q[1]) - Math.abs(p[1])),
              t = x.a.tot - x.b.tot;
            return `<li><b>${x.g.n}, ${sg(t) || 0} (${pcu(t / x.b.tot)}):</b> ${
              u
                .slice(0, 2)
                .filter((q) => Math.abs(q[1]) >= 0.5)
                .map((q) => `${low(nmk(q[0]))} ${sg(q[1])}`)
                .join(", ") || "nothing unusual"
            }.</li>`;
          }).join("")}</ul>`
        : "";
      $("#msb").hidden = !SB.length;
    }
    function months() {
      const L = [...new Set(CM.dates.slice(n0 - 48).map((d) => d.slice(0, 7)))].reverse();
      $("#mo").innerHTML = L.map((k) => `<option value="${k}">${mname(k)}${mweeks(k).some((i) => i >= n0) ? ", forecast" : ""}</option>`).join("");
      if (monFor != cur || !L.includes(mon)) {
        mon = mkey(n0 + cur);
        monFor = cur;
      }
      $("#mo").value = mon;
      month();
    }
    function short() {
      const el = $("#short");
      el.hidden = S.length == 1;
      if (S.length == 1) return;
      const r = F[cur],
        up = r.f - V.base,
        rank = P.slice(1)
          .map(([k, n]) => ({ k, n, v: r.p[k], z: lead(k) }))
          .filter((a) => a.v && a.z)
          .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
          .slice(0, 3),
        G = subs()
          .map((g) => ({ n: g.n, q: g.V.F[cur].f / g.V.base - 1 }))
          .sort((a, b) => b.q - a.q),
        m = lead("miss");
      el.innerHTML = `<h3>In short</h3><p>The forecast is ${f0(Math.abs(up))} ${up < 0 ? "below" : "above"} the usual level. The biggest reasons:</p><ul>${rank.map((a) => `<li><b>${a.n} ${sg(a.v)}</b>, led by ${a.z.top.g.n} (${sg(a.z.top.v)})${a.z.opp.length ? `, while ${a.z.opp[0].g.n} pulls the other way (${sg(a.z.opp[0].v)})` : ""}.</li>`).join("")}</ul><p>Compared with its own usual level, ${G[0].n} is furthest ${G[0].q < 0 ? "from falling" : "up"} (${pcu(G[0].q)}) and ${G.at(-1).n} ${G.at(-1).q < 0 ? "is lowest" : "is up least"} (${pcu(G.at(-1).q)}).${m ? ` The group's miss of ${sg(m.T)} came mostly from ${m.top.g.n} (${sg(m.top.v)}).` : ""}</p>`;
    }
    const spell = (a) =>
      a
        .filter((x) => x[1])
        .map((x) => `${x[0]} ${sg(x[1])}`)
        .join(", ");
    function inside(date) {
      const a = load("simple", S).H.find((x) => x.date == date);
      return a
        ? `The week of ${dt(date, { day: "numeric", month: "short", year: "numeric" })} sold ${f0(a.act)}. The simple model splits that into ${spell(NAMES.simple.map(([k, n]) => [low(n), a.p[k]])).replace("+", "")}, and unexplained ${sg(a.res) || 0}.`
        : "";
    }

    function why(r) {
      const p = r.p,
        t = r.i,
        k = r.t - CM.tm,
        sl = V.slope,
        o = {},
        one = S.length == 1,
        far = cur > 1;
      const ends = (x, m) => {
          const v = [...H.map(x), x(r)],
            a = Math.min(...v),
            b = Math.max(...v);
          return [
            [a, sg(a) || "0"],
            [0, m],
            [b, sg(b) || "0"],
          ];
        },
        ch = (k, x, fx, ticks) => ({ x, fx, line: smooth(x, k), at: [x(r), p[k]], ticks }),
        pt = (x) => {
          const b = Math.max(...H.map(x), x(r));
          return [
            [0, "0%"],
            [b / 2, (b / 2).toFixed(0) + "%"],
            [b, b.toFixed(0) + "%"],
          ];
        };
      o.trend = {
        txt: `<p>${one ? "Underlying sales have" : "Together, underlying sales of these items have"} been ${sl < 0 ? "shrinking" : "growing"} by about ${Math.abs(sl).toFixed(2)} units a week. This week is ${k} weeks after the middle of the history, so ${k} × ${sl < 0 ? "−" : ""}${Math.abs(sl).toFixed(2)} ≈ <b>${sg(p.trend) || 0}</b>.</p>`,
        ch: {
          x: (a) => a.t,
          fx: () => "after other parts",
          line: [
            [CM.t0, (CM.t0 - CM.tm) * sl],
            [CM.n + 12, (CM.n + 12 - CM.tm) * sl],
          ],
          at: [r.t, p.trend],
          ticks: [0, 0.5, 1].map((q) => {
            const i = Math.round(q * (TN - 1));
            return [CM.t0 + i, dt(CM.dates[i], { month: "short", year: "numeric" })];
          }),
        },
      };
      const yrs = H.filter((a) => a.woy == r.woy);
      o.season = {
        txt: LAG()
          ? `<p>Where the calendar puts this week, before looking at any past sales. Last year's sales carry the rest of the seasonal pattern.</p>`
          : `<p>This time of year sells ${f0(Math.abs(p.season))} ${p.season < 0 ? "less" : "more"} than the average week of the year. The same week in the last ${yrs.length} years averaged ${sg(avg(yrs.map(part("season"))))}.</p>`,
        ch: ch(
          "season",
          (a) => a.woy,
          (a) => "week " + a.woy,
          [
            [1, "Jan"],
            [14, "Apr"],
            [27, "Jul"],
            [40, "Oct"],
            [52, "Dec"],
          ],
        ),
      };
      const of = offers(S, t),
        nof = S.filter((s) => CM.disc[s][t] > 0).length;
      o.promo = {
        txt:
          `<p>${of ? `On offer: ${of}.${one ? "" : ` That is ${nof} of the ${S.length} items.`}` : p.promo ? `Nothing selected is on offer. The small effect is left over from last week's discount.` : "Nothing selected is on offer this week, so this part is 0."}${pr < 0 && st < 0 ? "" : ` ${nm()[0].toUpperCase() + nm().slice(1)} ${rhythm(S).txt.replace(/^(runs|had|never runs)/, (m) => (pr < 0 ? { runs: "run", had: "had", "never runs": "never have" }[m] : m))}.`}</p>` +
          (!LAG() && of
            ? `<div class="sub"><span>Discount</span><span class="n">${sg(p.disc) || 0}</span><span>Display</span><span class="n">${sg(p.disp) || 0}</span></div>`
            : ""),
        note: one ? "" : "The chart uses the average discount across the items",
        ch: ch(
          "promo",
          (a) => a.discount,
          (a) => a.discount.toFixed(0) + "% average discount",
          pt((a) => a.discount),
        ),
      };
      const riv = ALLS.filter((q) => S.some((s) => sS(s) == sS(q)) && (pr < 0 || sP(q) != pr)),
        ro = offers(riv, t);
      o.cann = {
        txt: `<p>${!ro ? "No other product is on offer, so nothing is taken away." : pr < 0 ? `Products in this selection take sales from each other: shoppers who buy the offer skip something else. Offers added ${f0(p.promo)} and took back ${f0(-p.cann)}, a net gain of <b>${sg(p.promo + p.cann) || 0}</b>.` : `Other products are on offer at the same ${st < 0 ? "stores" : "store"}: ${ro}. Some shoppers switch to them.`}</p>`,
        ch: ch(
          "cann",
          (a) => a.oth,
          (a) => a.oth.toFixed(1) + "% off other products",
          pt((a) => a.oth),
        ),
      };
      const hs = H.filter((a) => a.holiday);
      o.hol = {
        txt: `<p>${r.holiday ? `There is a public holiday this week. The ${hs.length} past holiday weeks gained ${sg(avg(hs.map(part("hol")))) || 0} on average.` : "No public holiday this week, so this part is " + (p.hol ? "close to 0." : "0.")}</p>`,
        ch: ch(
          "hol",
          (a) => a.holiday,
          (a) => (a.holiday ? "holiday week" : "normal week"),
          [
            [0, "Normal week"],
            [1, "Holiday week"],
          ],
        ),
      };
      o.temp = {
        txt: `<p>${far ? `This was ${cur + 1} weeks ahead, too far for a useful weather forecast. The model assumed normal temperatures, so this part is ${sg(p.temp) || 0}.` : `The short-range forecast was ${r.ta.toFixed(1)}°C warmer than normal for the week.`}</p>`,
        ch: ch(
          "temp",
          (a) => a.ta,
          (a) => C(a.ta),
          [
            [-6, "−6°C"],
            [0, "Normal"],
            [6, "+6°C"],
          ],
        ),
      };
      const wk = H.at(-1).date;
      o.recent = LAG()
        ? {
            txt: `<p>The latest sales known when the forecast was made (up to the week of ${dt(wk)}), after growth.</p>`,
            more: `<p><b>What is inside the last known week:</b> ${inside(wk)}</p>`,
            ch: ch(
              "recent",
              (a) => a.gap,
              (a) => "4-week average " + sg(a.gap),
              ends((a) => a.gap, "Ordinary"),
            ),
          }
        : {
            txt: `<p>In the 4 weeks before the forecast was made, sales ran ${f0(Math.abs(r.gap))} units a week ${r.gap < 0 ? "below" : "above"} the same weeks a year earlier, after growth. The model carries ${sg(p.recent) || 0} of that into this week.</p>`,
            ch: ch(
              "recent",
              (a) => a.gap,
              (a) => sg(a.gap) + " on last year",
              ends((a) => a.gap, "Same as last year"),
            ),
          };
      if (LAG())
        o.lasty = {
          txt: `<p>Sales around the same week last year, after growth, compared with an ordinary week.</p>`,
          more: `<p><b>What is inside that week:</b> ${inside(CM.dates[t - 52])}</p>`,
          ch: ch(
            "lasty",
            (a) => a.ly,
            (a) => sg(a.ly) + " last year",
            ends((a) => a.ly, "Ordinary"),
          ),
        };
      return o;
    }

    function baseWhy() {
      const A = avg(H.map((a) => a.act)),
        m = (k) => avg(H.map((a) => a.p[k])),
        one = (v) => Math.abs(v).toLocaleString("en", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
        d = (v) => (Math.abs(v) < 0.05 ? "0.0" : (v < 0 ? "−" : "+") + one(v)),
        mid = H[Math.round(CM.tm - CM.t0)];
      const say = {
        promo: "Promotions: the gain from past offers, spread over every week",
        cann: "Other offers: sales lost while other products were on offer",
        hol: `Holidays: ${H.filter((a) => a.holiday).length} of the ${H.length} weeks`,
        temp: "Weather: warm weeks added more than cool weeks took away",
        recent: LAG() ? "Recent weeks: sales runs, momentum and volatility" : "Recent sales runs",
        lasty: "Last year's sales: they include past promotions and busy weeks",
        season: LAG() ? "Time of year" : "Season: highs and lows almost cancel out over the years",
        trend: "Growth: weeks before and after the middle cancel out",
      };
      const L = [
        ...["promo", "cann", "hol", "temp", "recent", "lasty", "season", "trend"].filter((k) => P.some((p) => p[0] == k)).map((k) => [say[k], -m(k)]),
        ["Left unexplained by the model", -avg(H.map((a) => a.res))],
      ];
      return `<p>What an ordinary week would sell with nothing special going on. It starts from average actual sales over the ${H.length} past weeks, then takes out what the special weeks added.</p><div class="sub"><b>Average actual sales</b><span class="n">${one(A)}</span>${L.map((l) => `<span>${l[0]}</span><span class="n" style="text-align:right">${d(l[1])}</span>`).join("")}<b>Usual level</b><span class="n" style="text-align:right">${one(V.base)}</span></div>
 <p>It's the level at the middle of the history, ${dt(mid.date, { month: "long", year: "numeric" })}. Growth then moves it to this week's date.</p>${from("base")}<p class="key s m" style="margin:4px 0"><span><i style="background:var(--base)"></i>Weekly sales</span><span><i style="background:var(--trend)"></i>Average, ${f0(A)}</span><span><i style="background:var(--ink)"></i>Usual level, ${f0(V.base)}</span></p><svg id="g-base"></svg>`;
    }
    function baseChart() {
      const el = $("#g-base"),
        w = el.clientWidth,
        h = 190,
        l = 54,
        r = 8,
        v = H.map((a) => a.act),
        A = avg(v),
        y1 = Math.max(...v),
        y0 = Math.min(...v),
        sp = nice((y1 - y0) / 4.5),
        X = (i) => l + (i / (H.length - 1)) * (w - l - r),
        Y = (a) => 10 + ((y1 - a) / (y1 - y0)) * (h - 36);
      let g = "";
      for (let a = Math.ceil(y0 / sp) * sp; a <= y1; a += sp)
        g += `<line x1="${l}" x2="${w - r}" y1="${Y(a)}" y2="${Y(a)}" stroke="var(--grid)"/><text x="${l - 6}" y="${Y(a) + 4}" text-anchor="end">${f0(a)}</text>`;
      g +=
        `<path d="M${v.map((a, i) => X(i).toFixed(1) + " " + Y(a).toFixed(1)).join("L")}" fill="none" stroke="var(--base)" stroke-width="1.5"/>` +
        [
          [A, "trend"],
          [V.base, "ink"],
        ]
          .map(([a, c]) => `<line x1="${l}" x2="${w - r}" y1="${Y(a)}" y2="${Y(a)}" stroke="var(--${c})" stroke-width="2.5"/>`)
          .join("") +
        [0, 0.5, 1]
          .map((q, j) => {
            const i = Math.round(q * (H.length - 1));
            return `<text x="${X(i)}" y="${h - 6}" text-anchor="${["start", "middle", "end"][j]}">${dt(H[i].date, { month: "short", year: "numeric" })}</text>`;
          })
          .join("");
      el.innerHTML = g;
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", "Weekly sales history with the average and the usual level");
    }

    const seg = (r, mx) => {
      let u = 0;
      const q = (v) => (v / mx) * 100 + "%";
      return (
        P.filter(([k]) => r.p[k] > 0)
          .map(([k]) => {
            const a = u;
            u += r.p[k];
            return `<i style="left:${q(a)};width:${q(r.p[k])};background:var(--${k})"></i>`;
          })
          .join("") + (r.up > r.f ? `<i class="off" style="left:${q(r.f)};width:${q(r.up - r.f)}"></i>` : "")
      );
    };
    function who() {
      const L = [];
      if (pr < 0) L.push(["By product", "p", CM.products.map((n, p) => [n, p, items(p, st)])]);
      if (st < 0) L.push(["By store", "s", CM.stores.map((n, s) => [n, s, items(pr, s)])]);
      $("#who").innerHTML = L.map(([h, d, x]) => {
        const R = x.map(([n, i, q]) => [n, i, load(mode, q).F[cur]]),
          mx = Math.max(...R.map((a) => a[2].up)) * 1.01;
        return `<div class="box"><h3>${h}</h3>${R.map(([n, i, r]) => `<button class="row" data-d="${d}" data-i="${i}"><span class="t"><span>${n} ›</span><span class="n">${f0(r.f)}</span></span><span class="track xseg" style="display:block">${seg(r, mx)}</span><span class="s m">Actual ${f0(r.act)}. Promotion ${sg(r.p.promo) || 0}, other offers ${sg(r.p.cann) || 0}</span></button>`).join("")}<div class="row end"><div class="t"><span>Adds up to the forecast</span><span class="n">${f0(sum(R.map((a) => a[2].f)))}</span></div></div></div>`;
      }).join("");
    }

    // ---- one part's explanation, opened under its row
    let open = null,
      ZZ = [];
    function openPart() {
      $$("#steps [data-k]").forEach((b) => b.setAttribute("aria-expanded", b.dataset.k == open));
      $("#steps .exp")?.remove();
      if (!P.some((p) => p[0] == open)) {
        open = null;
        return;
      }
      const k = open,
        [, n] = P.find((p) => p[0] == k),
        z = ZZ.find((q) => q.k == k),
        d = document.createElement("div");
      d.className = "exp";
      d.id = "w-" + k;
      d.style.setProperty("--c", `var(--${k})`);
      d.innerHTML =
        k == "base"
          ? baseWhy()
          : W[k].txt +
            (k == "trend" ? "" : feats(k)) +
            (W[k].more || "") +
            from(k) +
            `<p class="s m" style="margin:0 0 6px">Running total: ${f0(z.from)} → ${f0(z.to)}.${W[k].note ? " " + W[k].note + "." : ""} Small dots are past weeks with every other part taken out, the line is the average effect the model gave, and the ringed dot is this week.</p><svg class="big1" id="g-${k}"></svg><button class="cal" type="button" data-calc="${k}">See how it's calculated</button>`;
      $(`#steps [data-k="${k}"]`).after(d);
      if (k == "base") baseChart();
      else chart($("#g-" + k), W[k].ch, part(k), { k, label: "~" + n + ": past weeks, learned effect and this week" });
    }
    function show(i) {
      cur = i;
      const r = F[i],
        p = r.p;
      $("#wk").textContent = "Week of " + dt(r.date, { day: "numeric", month: "long", year: "numeric" });
      $("#prev").disabled = !i;
      $("#next").disabled = i == 12;
      $$("#weeks button").forEach((b, j) => b.setAttribute("aria-pressed", j == i));
      let u = 0;
      const Z = P.map(([k, n]) => {
          const a = u;
          u += p[k];
          return { k, n, v: p[k], a: Math.min(a, u), w: Math.abs(p[k]), from: a, to: u };
        }),
        big = (n, v, c, b) =>
          `<div class="row xbig"><div class="t"><span>${n}</span><span class="n">${f0(v)}</span></div><div class="track ${c}">${b}</div></div>`;
      $("#top").innerHTML = big("Actual sales", r.act, "", `<i class="act" style="left:0;width:${pc(r.act)}"></i>`) + big("Forecast", r.f, "xseg", seg(r, MAX));
      const d = r.act - r.f;
      $("#miss").innerHTML =
        `The forecast was ${f0(Math.abs(d))} units (${pcs(Math.abs(d) / r.act)}) too ${d > 0 ? "low" : "high"}. Here is what it is made of. Tap a part to see why it is that size.${r.up > r.f ? " The striped end of the bar is taken off by the negative parts." : ""}`;
      $("#steps").innerHTML =
        Z.map(
          (s, j) =>
            `<button class="row" type="button" aria-expanded="false" data-k="${s.k}"><span class="t"><span>${s.n}</span><span class="n">${j ? sg(s.v) || "0" : f0(s.v)}</span></span>${((z) => (j && z ? `<span class="s m" style="display:block">Most from ${z.top.g.n}, ${sg(z.top.v)}</span>` : ""))(lead(s.k))}<span class="track" style="display:block">${j ? `<u style="left:${pc(s.from)}"></u>` : ""}${s.v ? `<i class="${s.v < 0 ? "neg" : ""}" style="left:${pc(s.a)};width:${pc(s.w)};background-color:var(--${s.k})"></i>` : ""}</span></button>`,
        ).join("") + `<div class="row end"><div class="t"><span>Adds up to the forecast</span><span class="n">${f0(u)}</span></div></div>`;
      short();
      W = why(r);
      ZZ = Z;
      openPart();
      renderTab();
    }
    // ---- detail tabs: only the open one is drawn
    let view = "who";
    const TABS = [
      ["who", "Which items"],
      ["cmp", "Compare"],
      ["mon", "Month vs normal"],
      ["calc", "How it is calculated"],
      ["what", "What if"],
      ["left", "What it missed"],
      ["tab", "All 13 weeks"],
    ];
    function renderTab() {
      const one = S.length == 1;
      if (one && (view == "who" || view == "cmp")) view = "mon";
      $("#views").innerHTML = TABS.filter((t) => !one || (t[0] != "who" && t[0] != "cmp"))
        .map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k == view}">${n}</button>`)
        .join("");
      $$(".pane").forEach((p) => (p.hidden = p.id != "p-" + view));
      ({
        who,
        cmp: groups,
        mon: months,
        calc: () => calc(tab),
        what: () => {
          reset();
          tornado();
        },
        left: missed,
        tab: () => $$("#tbl tr").forEach((q, j) => q.classList.toggle("on", j == cur + 1)),
      })[view]();
    }
    function missed() {
      const r = F[cur],
        d = r.act - r.f;
      const lo = r.f + V.lo,
        hi = r.f + V.hi,
        inn = r.act >= lo && r.act <= hi,
        hd = cur > 1 ? at(scen(mode, cur, S, { temp: r.real }), S) : 0,
        whole = load(mode, ALLS),
        single = avg(ALLS.map((s) => load(mode, [s]).wape));
      $("#left").innerHTML =
        `<p>Actual sales were ${f0(r.act)} against a forecast of ${f0(r.f)}, leaving <b>${sg(d) || 0}</b> units unexplained. In earlier tests, 8 in 10 results landed within ${f0(lo)} to ${f0(hi)} for a forecast like this. This week was ${inn ? "inside that range, so the miss is normal for this model" : "outside that range, so it is worth asking what else happened"}.</p>` +
        (cur > 1
          ? `<p>The week turned out ${Math.abs(r.real).toFixed(1)}°C ${r.real < 0 ? "cooler" : "warmer"} than normal. Had the model known, it would have forecast ${f0(hd)} instead of ${f0(r.f)}.</p>`
          : "") +
        `<p>Over ${V.runs} earlier test runs, forecasts for ${nm()} missed by <b>${pcs(V.wape)}</b> on average, against ${pcs(V.nwape)} for repeating the same week last year.</p><p class="m">A single item at one store typically misses by ${pcs(single)}, and the whole range by ${pcs(whole.wape)}. Ups and downs in single items partly cancel out in a group, so a good group forecast can hide poor item forecasts.</p>` +
        (S.length > 1 ? `<div class="box" style="--c:var(--ink);margin-top:12px"><h3>Where the miss came from</h3>${from("miss")}</div>` : "");
    }

    // ---- how each part is calculated
    function calc(k) {
      tab = k;
      const r = F[cur],
        n = P.find((p) => p[0] == k)[1],
        nl = low(n),
        big = k == "trend" ? "season" : "trend",
        bn = big == "trend" ? "growth" : low(P.find((p) => p[0] == "season")[1]),
        w = W[k].ch;
      $$("#tabs button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.k == k));
      const v = [(a) => a.act - V.base, (a) => a.act - V.base - a.p[big], part(k)],
        T = [
          ["1. Start with actual sales", `Each past week's sales for ${nm()}, compared with the usual level of ${f0(V.base)}.`],
          [
            `2. Take out ${bn}`,
            big == "trend"
              ? "Each week is moved to the same point on the growth line, so the years can be compared fairly."
              : "Busy times of year move down and quiet times move up.",
          ],
          [
            k == "trend" ? "3. Take out everything else and fit a line" : "3. Take out everything else",
            (k == "trend"
              ? `The slope of the line is ${V.slope.toFixed(2).replace("-", "−")} units a week${S.length > 1 ? ", the sum of one line for each item" : ""}.`
              : `What remains is the effect of ${nl}. The black line is the average effect LightGBM gave similar weeks.`) + " The ringed dot is this week.",
          ],
        ];
      $("#calc").innerHTML =
        T.map((t, i) => `<div class="box"><h3>${t[0]}</h3><p class="s m">${t[1]}</p><svg id="c${i}"></svg></div>`).join("") +
        (k == "season"
          ? `<p class="key s m" style="grid-column:1/-1;margin:0">${YRS()
              .map((y, i) => `<span><i style="background:var(${YC[i]})"></i>${y}</span>`)
              .join("")}</p>`
          : "");
      const all = v.flatMap((f) => H.map(f)),
        y0 = Math.min(...all),
        y1 = Math.max(...all);
      v.forEach((f, i) => chart($("#c" + i), w, f, { y0, y1, last: i == 2, k, label: T[i][0], years: k == "season", h: 210 }));
      const near = (g, X = H) =>
        [...X]
          .sort((a, b) => Math.abs(g(a) - g(r)) - Math.abs(g(b) - g(r)) || b.i - a.i)
          .slice(0, 4)
          .sort((a, b) => b.i - a.i);
      const [ws, wt] =
        k == "season"
          ? [H.filter((a) => a.woy == r.woy), "the same week in past years"]
          : k == "promo"
            ? [
                r.discount
                  ? near(
                      (a) => a.discount,
                      H.filter((a) => a.discount),
                    )
                  : H.filter((a) => a.discount).slice(-4),
                r.discount ? "past weeks with the most similar average discount" : "the last weeks with an offer",
              ]
            : k == "cann"
              ? [
                  r.oth
                    ? near(
                        (a) => a.oth,
                        H.filter((a) => a.oth),
                      )
                    : H.filter((a) => a.oth).slice(-4),
                  r.oth ? "past weeks with the most similar offers elsewhere" : "the last weeks with offers elsewhere",
                ]
              : k == "hol"
                ? [H.filter((a) => a.holiday).slice(-4), "the last holiday weeks"]
                : k == "temp"
                  ? [near((a) => a.ta), "weeks with the most similar temperature"]
                  : k == "lasty"
                    ? [near((a) => a.ly), "weeks with the most similar sales a year earlier"]
                    : k == "recent"
                      ? [near((a) => a.gap), "weeks after the most similar run of sales"]
                      : [H.slice(-4), "the last weeks before the forecast"];
      $("#exh").textContent = `Worked numbers: ${wt}`;
      const rw = ws.map((a) => [a, a.p[k] + a.res]),
        none = !r.p[k] && ["promo", "cann", "hol"].includes(k);
      $("#ex").innerHTML =
        `<table><tr><th>Week of</th><th>Actual</th><th>Less usual level</th><th>Less other parts</th><th>Left for ${nl}</th></tr>${rw.map(([a, l]) => `<tr><td>${dt(a.date, { day: "numeric", month: "short", year: "2-digit" })}</td><td>${f0(a.act)}</td><td>−${f0(V.base)}</td><td>${sg(-(a.act - V.base - l)) || "0"}</td><td><b>${sg(l) || "0"}</b></td></tr>`).join("")}</table><p>Average left for ${nl}: <b>${sg(avg(rw.map((a) => a[1]))) || 0}</b>. ${none ? `None of this applies to the chosen week, so its part is 0.` : `The model uses <b>${sg(r.p[k]) || 0}</b> this week. ${k == "trend" ? "It uses the fitted line, not these few weeks." : "It differs from the average because these weeks are similar, not identical, and LightGBM holds back from chasing one-off jumps."}`}</p>`;
    }

    // ---- sensitivity
    const wif = () => {
      const c = {},
        g = (id, k) => {
          if ($(id).value !== "") c[k] = +$(id).value;
        };
      g("#wdisc", "disc");
      g("#wdisp", "disp");
      g("#wtemp", "temp");
      g("#whol", "hol");
      return c;
    };
    function reset() {
      ["#wdisc", "#wdisp", "#wtemp", "#whol"].forEach((s) => ($(s).value = ""));
      plan();
    }
    function plan() {
      const c = wif(),
        b = scen(mode, cur, ALLS),
        a = scen(mode, cur, S, c),
        r = F[cur],
        z = Math.round(at(a, S)) - Math.round(at(b, S)),
        v = r.f + z,
        rest = ALLS.filter((s) => !S.includes(s)),
        o = Math.round(at(a, rest)) - Math.round(at(b, rest)),
        mx = Math.max(v, r.f) * 1.05;
      $("#wf").textContent = f0(v);
      $("#wb").innerHTML =
        `<i style="left:0;width:${(v / mx) * 100}%;background:var(--trend)"></i><b style="position:absolute;top:-4px;bottom:-4px;left:${(r.f / mx) * 100}%;border-left:2px solid var(--ink)"></b>`;
      const nv =
        c.disc > 0 && !rhythm(S).ever
          ? ` ${nm()[0].toUpperCase() + nm().slice(1)} never had an offer, so the model borrows what it learned from other stores.`
          : "";
      $("#wd").innerHTML = !Object.keys(c).length
        ? "Same as the original forecast. Change something to test it."
        : `${z ? `${f0(Math.abs(z))} units ${z > 0 ? "more" : "fewer"} than` : "No change from"} the original ${f0(r.f)} (the upright line).` +
          (o && rest.length && c.temp == null && c.hol == null
            ? ` <b>Everything else in the range: ${sg(o)}. Net effect on the range: ${sg(z + o) || 0}.</b>`
            : "") +
          nv;
    }
    function tornado() {
      const r = F[cur],
        b = at(scen(mode, cur, S), S),
        q = (c) => r.f + at(scen(mode, cur, S, c), S) - b,
        g = 0.2 * r.p.trend;
      const L = [
          ["Discount", "0%", "30% on all", q({ disc: 0 }), q({ disc: 30 })],
          ["In-store display", "none", "all items", q({ disp: 0 }), q({ disp: 1 })],
          ...(pr >= 0 ? [["Other products' discount", "30% on all", "0%", q({ rival: 30 }), q({ rival: 0 })]] : []),
          ["Public holiday", "no", "yes", q({ hol: 0 }), q({ hol: 1 })],
          ["Temperature", "3°C cooler", "3°C warmer", q({ dt: -3 }), q({ dt: 3 })],
          ["Recent sales run", "10% lower", "10% higher", q({ run: -0.1 }), q({ run: 0.1 })],
          ...(LAG() ? [["Same weeks last year", "10% lower", "10% higher", q({ ly: -0.1 }), q({ ly: 0.1 })]] : []),
          ["Growth rate", g < 0 ? "20% faster decline" : "20% slower", g < 0 ? "20% slower decline" : "20% faster", r.f - Math.abs(g), r.f + Math.abs(g)],
        ]
          .map((a) => (a[3] <= a[4] ? a : [a[0], a[2], a[1], a[4], a[3]]))
          .map((a) => [...a.slice(0, 3), Math.round(Math.min(a[3], r.f)), Math.round(Math.max(a[4], r.f))])
          .sort((a, b) => b[4] - b[3] - (a[4] - a[3])),
        lo = Math.min(...L.map((a) => a[3])),
        hi = Math.max(...L.map((a) => a[4])),
        x = (v) => 1 + ((v - lo) / (hi - lo)) * 98;
      $("#tor").innerHTML = L.map(
        (a) =>
          `<div class="tor"><div class="t"><b>${a[0]}</b><span class="n">${f0(a[3])} to ${f0(a[4])}</span></div><div class="track"><i style="left:${x(a[3])}%;width:${x(a[4]) - x(a[3])}%;background:var(--trend);opacity:.85"></i><b style="left:${x(r.f)}%"></b></div><div class="t s m"><span>${a[1]}</span><span>${a[2]}</span></div></div>`,
      ).join("");
    }

    function pick() {
      if (pr < 0 && st < 0 && S.length != ALLS.length) {
        ca = "s1";
        cb = "s3";
      }
      S = items(pr, st);
      V = load(mode, S);
      ({ H, F, P } = V);
      MAX = Math.max(...F.flatMap((r) => [r.act, r.up])) * 1.02;
      $("#sp").value = pr;
      $("#ss").value = st;
      $$("#sw button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.m == mode));
      $("#scope").innerHTML =
        `Units per week for <b>${nm()}</b>${S.length > 1 ? `, ${S.length} items added together` : ""}. The forecast was made before the 13 weeks began.`;
      const a = load("simple", S),
        b = load("lags", S);
      $("#mtxt").innerHTML =
        (LAG()
          ? `This model uses ${LA.feats.length} features, including last year's sales, rolling averages, momentum and volatility.`
          : `This model uses ${SI.feats.length} features, including the week, offers, holidays, temperature and recent sales.`) +
        ` Typical miss for this selection in earlier tests: ${pcs(a.wape)} simple, ${pcs(b.wape)} with lags.`;
      $("#weeks").innerHTML = F.map(
        (r, i) =>
          `<button data-i="${i}" aria-label="Week of ${dt(r.date)}: actual ${r.act}, forecast ${r.f}"><i class="act" style="height:${(r.act / MAX) * 100}%"></i><span class="st" style="height:${(r.up / MAX) * 100}%">${P.filter(
            ([k]) => r.p[k] > 0,
          )
            .map(([k]) => `<s style="height:${(r.p[k] / r.up) * 100}%;background:var(--${k})"></s>`)
            .join(
              "",
            )}${r.up > r.f ? `<em class="off" style="position:absolute;inset:0 0 auto;height:${((r.up - r.f) / r.up) * 100}%"></em>` : ""}</span></button>`,
      ).join("");
      $("#pk").innerHTML = P.map(([k, n]) => `<span><i style="background:var(--${k})"></i>${n}</span>`).join(" ");
      $("#tabs").innerHTML = ["season", "lasty", "trend", "promo", "cann", "hol", "temp", "recent"]
        .filter((k) => P.some((p) => p[0] == k))
        .map((k) => `<button data-k="${k}">${P.find((p) => p[0] == k)[1]}</button>`)
        .join("");
      if (!P.some((p) => p[0] == tab)) tab = "season";
      $("#tbl").innerHTML =
        "<tr><th>Week of</th>" +
        P.map((p) => `<th>${p[1]}</th>`).join("") +
        "<th>Forecast</th><th>Actual</th></tr>" +
        F.map(
          (r) =>
            `<tr><td>${dt(r.date)}</td>${P.map(([k], j) => `<td>${j ? sg(r.p[k]) || "0" : f0(r.p[k])}</td>`).join("")}<td><b>${f0(r.f)}</b></td><td>${f0(r.act)}</td></tr>`,
        ).join("");
      show(cur);
    }

    $("#sp").innerHTML = `<option value="-1">All products</option>` + CM.products.map((p, i) => `<option value="${i}">${p}</option>`).join("");
    $("#ss").innerHTML = `<option value="-1">All stores</option>` + CM.stores.map((p, i) => `<option value="${i}">${p}</option>`).join("");
    $("#wdisc").innerHTML =
      '<option value="">As planned</option>' + [0, 10, 15, 20, 25, 30].map((v) => `<option value="${v}">${v ? v + "% off" : "No discount"}</option>`).join("");
    $("#wtemp").innerHTML =
      '<option value="">As forecast</option>' +
      [-6, -4, -2, 0, 2, 4, 6]
        .map((v) => `<option value="${v}">${v ? `${Math.abs(v)}°C ${v < 0 ? "cooler" : "warmer"} than normal` : "Normal"}</option>`)
        .join("");
    const go = (e) => e.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
    $("#sp").onchange = (e) => {
      pr = +e.target.value;
      pick();
    };
    $("#ss").onchange = (e) => {
      st = +e.target.value;
      pick();
    };
    $("#sw").onclick = (e) => {
      const b = e.target.closest("button");
      if (b) {
        mode = b.dataset.m;
        pick();
      }
    };
    $("#who").onclick = (e) => {
      const b = e.target.closest("[data-d]");
      if (b) {
        if (b.dataset.d == "p") pr = +b.dataset.i;
        else st = +b.dataset.i;
        pick();
        go($(".xf"));
      }
    };
    $("#weeks").onclick = (e) => {
      const b = e.target.closest("button");
      b && show(+b.dataset.i);
    };
    $("#prev").onclick = () => show(cur - 1);
    $("#next").onclick = () => show(cur + 1);
    $("#steps").onclick = (e) => {
      const c = e.target.closest("[data-calc]"),
        b = e.target.closest("button[data-k]");
      if (c) {
        tab = c.dataset.calc;
        view = "calc";
        renderTab();
        go($("#views"));
        return;
      }
      if (b) {
        open = open == b.dataset.k ? null : b.dataset.k;
        openPart();
        return;
      }
      subTap(e);
    };
    $("#tabs").onclick = (e) => {
      const b = e.target.closest("button");
      b && calc(b.dataset.k);
    };
    function subTap(e) {
      const s = e.target.closest("[data-sub]"),
        d = e.target.closest("[data-dim]"),
        g = e.target.closest("[data-goto]");
      if (s) openSub(s);
      if (g) {
        [pr, st] = g.dataset.goto.split(",").map(Number);
        pick();
        go($(".xf"));
      }
      if (d && d.dataset.dim != dim) {
        const id = d.closest(".exp,#mx")?.id,
          y = d.getBoundingClientRect().top;
        dim = d.dataset.dim;
        show(cur);
        const n = id ? $("#" + id + " [data-dim]") : $("#left [data-dim]");
        scrollBy(0, n.getBoundingClientRect().top - y);
      }
    }
    $("#left").onclick = $("#mx").onclick = subTap;
    $("#mo").onchange = (e) => {
      mon = e.target.value;
      month();
    };
    $("#mr").onchange = (e) => {
      mref = e.target.value;
      month();
    };
    $("#ca").onchange = (e) => {
      if (e.target.value == cb) cb = ca;
      ca = e.target.value;
      compare();
    };
    $("#cb").onchange = (e) => {
      if (e.target.value == ca) ca = cb;
      cb = e.target.value;
      compare();
    };
    $("#cm").onchange = (e) => {
      cm = e.target.value;
      compare();
    };
    $("#views").onclick = (e) => {
      const b = e.target.closest("button");
      if (b) {
        view = b.dataset.v;
        renderTab();
      }
    };
    ["#wdisc", "#wdisp", "#wtemp", "#whol"].forEach((s) => $(s).addEventListener("change", plan));
    $("#rs").onclick = reset;
    pick();
    // redraw when the width changes; colours come from CSS variables, so themes need nothing
    let lw = root.clientWidth;
    const ro = new ResizeObserver(() => {
      if (root.clientWidth != lw) {
        lw = root.clientWidth;
        openPart();
        renderTab();
      }
    });
    ro.observe(root);
    Lab.explainForecast = { load, items, scen, ALLS, NAMES }; // for checking the sums from the console
    return () => ro.disconnect();
  }

  Lab.register({
    id: "explain-forecast",
    group: "Forecasting",
    title: "Why is the forecast what it is?",
    blurb: "Take a LightGBM forecast apart: usual level, growth, season, offers, weather. The parts add up exactly, for one item or a whole range.",
    lede: "A gradient-boosted forecast is a sum of hundreds of small trees, which nobody can read. Here one is split into parts that add up to the forecast, each part shows why it is that size, and the parts of every product and store add up to the total.",
    glyph: `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M10 70H112" stroke="var(--line)" stroke-width="2"/><rect x="14" y="14" width="18" height="56" rx="2" fill="var(--ink)"/><rect x="42" y="34" width="18" height="36" fill="var(--muted)"/><rect x="42" y="24" width="18" height="9" fill="var(--accent)"/><rect x="42" y="13" width="18" height="10" fill="var(--warm)"/><path d="M60 33h12M60 23h24" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 3"/><rect x="72" y="24" width="12" height="9" fill="var(--accent)"/><rect x="88" y="13" width="18" height="10" fill="var(--warm)"/></svg>`,
    quiz: [
      [
        "The promotion part is +834 units for the whole range. Does that mean every store gained?",
        "No. Beach alone gives +576, because three of its five products were 25% off and on display that week, and Station gives exactly 0 because it never promotes. A group's part is the sum of its items' parts, so always ask which items it came from.",
      ],
      [
        "Why measure against a neutral week instead of the average week?",
        "The average week already contains some offers, holidays and warm days. Measured against it, a week with no offer would show a <i>negative</i> promotion part. Against a neutral week (no offer, no holiday, normal weather), a driver that isn't there gives exactly 0, which is what people expect.",
      ],
      [
        "The discount part is +615 units. Would cancelling the discount lose 615 units?",
        "Not necessarily. The part is a fair share of credit, with any joint effect of discount and display split between them, and other products would win back what the offer took from them. Use the <b>What if</b> tab, which reruns the model with the discount changed.",
      ],
      [
        "The model with lags gives a smaller seasonal part than the simple model. Which is right?",
        "Both. The lag model gets part of its seasonal information from last year's sales, so the credit is shared between <i>Time of year</i> and <i>Last year's sales</i>. In the week of 15 June: 1,635 in the simple model, 898 + 617 = 1,515 across the two in the lag model. When features carry the same information, add their parts before you compare.",
      ],
    ],
    diy: {
      intro:
        "You can do the roll-up in Excel whatever tool made the forecast. Put one row per item and week in <b>Parts</b>: A = Week, B = Product, C = Store, D = Usual level, E = Growth, F = Season, G = Promotion, H = Other offers, I = Holiday, J = Weather, K = Recent sales, L = Forecast, M = Actual. The numbers in step 3 are made up to keep the sums short.",
      steps: [
        ["Check that every row adds up before showing it to anyone. The result should be 0.", "=SUM(D2:K2)-L2"],
        ["If your tool rounds each part, put the leftover unit into the largest part so the row still adds up. Here Season takes it.", "=L2-SUM(D2:E2,G2:K2)"],
        [
          "Split a joint effect fairly. Run the model four times: no offer 560 (B1), discount only 700 (B2), display only 590 (B3), both 790 (B4). The discount's share is its average gain with and without the display: ((700 − 560) + (790 − 590)) / 2 = 170.",
          "=((B2-B1)+(B4-B3))/2",
        ],
        [
          "Do the same for the display: ((590 − 560) + (790 − 700)) / 2 = 60. Together 170 + 60 = 230, exactly the full gain of 790 − 560. This is a Shapley value with two drivers.",
          "=((B3-B1)+(B4-B2))/2",
        ],
        [
          "Roll up to any group: add the same part over its rows. For the promotion part of one store in one week, with the week in P1 and the store in P2:",
          "=SUMIFS(Parts!G:G,Parts!A:A,P1,Parts!C:C,P2)",
        ],
        [
          "Find what each group is driven by: its promotion part as a share of its usual level, so large and small stores can be compared.",
          "=SUMIFS(Parts!G:G,Parts!A:A,P1,Parts!C:C,P2)/SUMIFS(Parts!D:D,Parts!A:A,P1,Parts!C:C,P2)",
        ],
        [
          "Compare a month with normal: the average weekly promotion part this June, less the average over past Junes. Use a copy of the sheet with one row per week for the group you are explaining (call it <b>Weeks</b>), and add N = Month and O = Year.",
          '=AVERAGEIFS(Weeks!G:G,Weeks!N:N,6,Weeks!O:O,2026)-AVERAGEIFS(Weeks!G:G,Weeks!N:N,6,Weeks!O:O,"<2026")',
        ],
        ["Show what is left over next to the parts, so nobody thinks the explanation covers everything.", "=M2-L2"],
      ],
    },
    deeper: [
      [
        "Lundberg & Lee (2017), A unified approach to interpreting model predictions",
        "https://arxiv.org/abs/1705.07874",
        "The SHAP paper: why Shapley values are the split that adds up.",
      ],
      [
        "Lundberg et al. (2020), From local explanations to global understanding with explainable AI for trees",
        "https://doi.org/10.1038/s42256-019-0138-9",
        "Exact values for tree models, and adding them up over many predictions.",
      ],
      [
        "Janzing, Minorics & Blöbaum (2020), Feature relevance quantification in explainable AI: a causal problem",
        "https://arxiv.org/abs/1910.13413",
        "Why this page switches features to their neutral value rather than conditioning on them.",
      ],
      [
        "Kumar et al. (2020), Problems with Shapley-value-based explanations as feature importance measures",
        "https://arxiv.org/abs/2002.11097",
        "The case against reading too much into these numbers.",
      ],
      ["Ke et al. (2017), LightGBM", "https://papers.nips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html", "The model used here."],
      [
        "Makridakis et al. (2022), M5 accuracy competition",
        "https://doi.org/10.1016/j.ijforecast.2021.11.013",
        "LightGBM across many products and stores, the setting this page copies in miniature.",
      ],
      [
        "Hyndman & Athanasopoulos, Forecasting: Principles and Practice, ch. 3",
        "https://otexts.com/fpp3/decomposition.html",
        "Splitting a series into trend, season and remainder without machine learning.",
      ],
    ],
    mount(root) {
      root.innerHTML = `
    <div class="wrap">
      <header class="ex-head">
        <div class="eyebrow">${this.group}<a class="cm-see" href="#map/${this.id}">See it on the map</a></div>
        <h1>${this.title}</h1>
        <p>${this.lede}</p>
      </header>
      <div class="xf"><p class="load" role="status">Loading the model and its forecasts (about 0.9 MB)…</p></div>
      <article class="notes">
        <section>
        <h2>How the forecast is split</h2>
        <p>The data are simulated: five frozen products in four stores, 20 items in all, with five years of weekly sales. The last 13 weeks were hidden from the model. The forecast is built in two steps, and the split follows them.</p>
        <ol>
          <li><b>Growth</b> is a straight line fitted for each item. Trees can't continue a trend past the values they have seen, so it is taken out first.</li>
          <li><b>One LightGBM model</b> learns the rest across all 20 items: season, offers, holidays, temperature and recent sales.</li>
          <li><b>The usual level</b> is what the model predicts for an item in a <i>neutral</i> week: no offers, no holiday, normal weather and ordinary recent sales, averaged over all 52 weeks of the year.</li>
          <li><b>Every other part</b> is that driver's <a href="#shap">SHAP value</a>, the fair share of the gap between the neutral week and this week.</li>
        </ol>
        </section>
        <section>
        <h2>Worked numbers: the week of 15 June 2026</h2>
        <p>Whole range, simple model. Start at the usual level and add each part:</p>
        <p class="num"><b>6,191</b> + 512 growth + 1,635 season + 834 promotion − 246 other offers + 266 holiday + 264 weather − 75 recent sales = <b>9,381</b></p>
        <p>Actual sales were 9,301, so the forecast was 80 units (0.9%) too high. The same sum for one item, vanilla tubs at Beach: <span class="num">560 + 62 + 165 + 229 − 41 + 35 + 30 + 1 = <b>1,041</b></span> against 1,036 sold.</p>
        <p>The groups add up too. Of the +834 for promotions, Beach gives +576, Station gives 0 and the other two stores give the remaining +258. <i>Other offers</i> is negative because a discount on one product takes sales from the rest, which shoppers and planners often forget when they read a promotion uplift on its own.</p>
        </section>
        <section>
        <h2>Simple model or lags?</h2>
        <p>The second model has 27 features instead of 10, including last year's sales, rolling averages, momentum and volatility. On this data it is no more accurate: in 13 earlier test runs a single item missed by 6.6% on average, against 6.5% for the simple model and 13.2% for repeating last year. Its explanation is also harder to read, because last year's sales and the calendar both carry the season. Extra features should earn their place in a <a href="#backtesting">backtest</a>.</p>
        </section>
        <section>
        <h2>Use it on your own model</h2>
        <p>The <a href="tools/forecast-explainer/model-explainer.html" target="_blank" rel="noopener">forecast explainer</a> does this for a model you already have. Give it a CSV with your forecasts and how much each driver added, such as SHAP values. It explains them without training or running a model, and your file stays on your device. The <a href="tools/forecast-explainer/model-explainer-example.html" target="_blank" rel="noopener">example</a> has data loaded and a short guided tour. To use it offline, <a href="tools/forecast-explainer/model-explainer.html" download>download the page</a> and open it in your browser. There is a <a href="tools/forecast-explainer/sample-model-output.csv" download>sample file</a> too.</p>
        </section>
        <section>
        <h2>Traps</h2>
        <ul>
          <li><b>The parts explain the model, not the world.</b> If the model learned something wrong, the parts will explain the wrong thing neatly. Check them against a test such as <a href="#diff-in-diff">difference-in-differences</a> before you spend money on them.</li>
          <li><b>A part is not a what-if.</b> It shares joint effects out between drivers. To know what happens without the offer, rerun the forecast without it.</li>
          <li><b>A part near 0 doesn't mean the driver is unimportant.</b> Weather adds nothing in a week of normal weather, yet a heatwave would still move sales. A part can also be near 0 because several drivers inside it cancel out. To see what a driver could do, change it in the <b>What if</b> tab, or see <a href="#shap">what it added and what it could change</a>.</li>
          <li><b>The starting point changes every number.</b> Against last week, last year or a neutral week, the parts differ and are all correct. Say which one you used.</li>
          <li><b>Small totals can hide large parts.</b> An offer that adds 500 in one store and an offer elsewhere that takes away 500 cancel out in the total. Look one level down.</li>
          <li><b>Show the miss.</b> The unexplained units belong in the same chart, next to the <a href="#prediction-intervals">range the forecast usually lands in</a>.</li>
        </ul>
          <p>Related: <a href="#shap">SHAP values</a>, <a href="#global-forecasting">global ML forecasting</a>, <a href="#gradient-boosting">gradient boosting</a>, <a href="#promo-regression">regression with promotions</a>, <a href="#seasonal-decomposition">seasonal decomposition</a>, <a href="#sensitivity-analysis">sensitivity analysis</a> and <a href="#reconciliation">making totals add up</a>.</p>
        </section>
        ${Lab.extras(this)}
      </article>
    </div>`;
      const box = root.querySelector(".xf");
      let stop = null,
        gone = false;
      const start = () => {
        if (!gone) stop = build(box);
      };
      if (Lab.explainForecastData) start();
      else {
        const s = document.createElement("script");
        s.src = "js/explain-forecast-data.js";
        s.onload = start;
        s.onerror = () => {
          s.remove();
          if (!gone) box.innerHTML = `<p class="load" role="alert">The model data didn't load. Check your connection and reload the page.</p>`;
        };
        document.head.append(s);
      }
      return () => {
        gone = true;
        if (stop) stop();
      };
    },
  });
})();
