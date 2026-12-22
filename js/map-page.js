// Concept map (#map): a web of themes, then the topics in one theme, then one topic with its neighbours.
// Links and positions live in js/map-data.js. Boxes are ordinary links; the lines are drawn behind them.
(function () {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const MAX = 6; // boxes shown on one side of a topic before "more"

  let model = null;
  function build() {
    if (model) return model;
    const D = Lab.mapData, nodes = new Map(), themes = new Map(), links = [];
    D.themes.forEach(([id, area, name, blurb, pos]) => themes.set(id, { id, area, name, blurb, pos, topics: [], near: new Map() }));
    const exs = new Map(Lab.explainers.map((e) => [e.id, e]));
    const add = (id, theme, short) => {
      const n = { id, theme, short, ex: exs.get(id), area: themes.get(theme).area, first: [], next: [], vs: [], with: [] };
      nodes.set(id, n); themes.get(theme).topics.push(n);
    };
    Object.entries(D.topics).forEach(([id, [theme, short]]) => { if (exs.has(id)) add(id, theme, short); });
    const fresh = Lab.explainers.filter((e) => !nodes.has(e.id));
    if (fresh.length) {
      themes.set("new", { id: "new", area: "stats", name: "New pages", blurb: "Recently added, not linked into the map yet.", pos: [2, 6], topics: [], near: new Map() });
      fresh.forEach((e) => add(e.id, "new", e.title.split(/[:,?]/)[0]));
    }
    Object.entries(D.topics).forEach(([id, [, , rel]]) => ["first", "vs", "with"].forEach((kind) => (rel[kind] || []).forEach((to) => {
      const a = nodes.get(id), b = nodes.get(to);
      if (!a || !b) return;
      a[kind].push(b); b[kind === "first" ? "next" : kind].push(a);
      links.push({ a, b, kind });
      if (a.theme !== b.theme) [[a, b], [b, a]].forEach(([x, y]) => { const m = themes.get(x.theme).near; m.set(y.theme, (m.get(y.theme) || 0) + 1); });
    })));
    return (model = { nodes, themes, links, areas: D.areas });
  }

  // ---------- drawing the lines
  // specs: [{ a, b, cls, arrow, dir }] with a and b elements inside `web`
  function drawLines(web, specs) {
    const svg = web.querySelector("svg"), o = web.getBoundingClientRect();
    if (!o.width) return;
    svg.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`);
    const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top }; };
    const f = (n) => n.toFixed(1);
    // Rows of boxes, top to bottom. A line that has to get past a row goes through a gap in it, never behind a box,
    // so it can't be mistaken for a link to the box in between.
    const rows = [];
    [...web.querySelectorAll(".cm-box, .cm-centre")].filter((el) => el.offsetParent).map(box).sort((p, q) => p.y - q.y).forEach((k) => {
      const last = rows[rows.length - 1];
      if (last && k.t < last.b - 4) { last.boxes.push(k); last.t = Math.min(last.t, k.t); last.b = Math.max(last.b, k.b); } else rows.push({ t: k.t, b: k.b, boxes: [k] });
    });
    const gapIn = (row, x) => {
      const bs = row.boxes.slice().sort((p, q) => p.l - q.l);
      const gaps = [bs[0].l - 5, ...bs.slice(1).map((k, i) => (bs[i].r + k.l) / 2), bs[bs.length - 1].r + 5];
      return gaps.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p));
    };
    svg.innerHTML = specs.map(({ a, b, cls = "", arrow, width }) => {
      const A = box(a), B = box(b);
      let d, tip = "";
      const overlapY = Math.min(A.b, B.b) - Math.max(A.t, B.t) > 8;
      if (overlapY) { // side by side
        const right = B.x > A.x, x1 = right ? A.r : A.l, x2 = right ? B.l : B.r;
        const mid = rows.some((w) => w.boxes.some((k) => k.x > Math.min(A.x, B.x) + 1 && k.x < Math.max(A.x, B.x) - 1 && Math.min(k.b, A.b, B.b) > Math.max(k.t, A.t, B.t)));
        if (mid) { // something sits between them: dip underneath
          const y = Math.max(A.b, B.b), dip = 18;
          d = `M${f(A.x)} ${f(A.b)}C${f(A.x)} ${f(y + dip)} ${f(B.x)} ${f(y + dip)} ${f(B.x)} ${f(B.b)}`;
        } else {
          const m = (x1 + x2) / 2;
          d = `M${f(x1)} ${f(A.y)}C${f(m)} ${f(A.y)} ${f(m)} ${f(B.y)} ${f(x2)} ${f(B.y)}`;
        }
      } else {
        const down = B.y > A.y, y1 = down ? A.b : A.t, y2 = down ? B.t : B.b, s = down ? -1 : 1;
        const between = rows.filter((w) => w.t > Math.min(y1, y2) && w.b < Math.max(y1, y2));
        if (!down) between.reverse();
        const bend = (x, y, x2, yy) => `C${f(x)} ${f((y + yy) / 2)} ${f(x2)} ${f((y + yy) / 2)} ${f(x2)} ${f(yy)}`;
        let x = A.x, y = y1;
        d = `M${f(x)} ${f(y)}`;
        between.forEach((w) => {
          const inY = down ? w.t : w.b, outY = down ? w.b : w.t;
          const g = gapIn(w, x + (B.x - x) * ((w.t + w.b) / 2 - y) / (y2 - y));
          d += bend(x, y, g, inY) + `L${f(g)} ${f(outY)}`; x = g; y = outY;
        });
        d += bend(x, y, B.x, y2);
        if (arrow) tip = `<path class="cm-tip" d="M${f(B.x - 4.5)} ${f(y2 + 7 * s)}L${f(B.x)} ${f(y2)}L${f(B.x + 4.5)} ${f(y2 + 7 * s)}"/>`;
      }
      return `<path class="cm-line ${cls}" d="${d}"${width ? ` style="stroke-width:${width}"` : ""}/>${tip}`;
    }).join("");
  }
  function keepDrawn(web, getSpecs) {
    const go = () => drawLines(web, getSpecs());
    const ro = new ResizeObserver(go);
    ro.observe(web); go();
    return { redraw: go, stop: () => ro.disconnect() };
  }

  const topicBox = (n, cls = "") => `<a class="cm-box a-${n.area} ${cls}" data-id="${n.id}" href="#map/${n.id}" title="${esc(n.ex.title)}">${esc(n.short)}</a>`;
  const legend = (areas) => `<div class="cm-legend">${Object.entries(areas).map(([k, l]) => `<span class="a-${k}"><i></i>${l}</span>`).join("")}</div>`;

  // ---------- the three views. Each returns { crumbs, web, panel, lines(web) }
  function overview(M) {
    const T = [...M.themes.values()];
    return {
      crumbs: [["Map"]],
      cls: "cm-themes",
      web: T.map((t) => `<a class="cm-box cm-theme a-${t.area}" data-id="${t.id}" href="#map/${t.id}" style="--c:${t.pos[0] + 1};--r:${t.pos[1] + 1}"><b>${esc(t.name)}</b><small>${t.topics.length} topics</small></a>`).join(""),
      caption: "Tap a theme to see its topics. Lines join the themes with the most topics in common; thicker means more.",
      panel: `<div><h4>Colours</h4>${legend(M.areas)}</div>
        <div><h4>Good places to start</h4><ul class="cm-list">${[["exponential-smoothing", "Forecasting"], ["reorder-point", "Inventory"], ["least-squares", "Statistics"], ["decision-tree", "Machine learning"], ["cost-margin", "Supply chain money"]].filter(([id]) => M.nodes.has(id)).map(([id, l]) => `<li><a href="#map/${id}">${esc(M.nodes.get(id).short)}</a> <span>${l}</span></li>`).join("")}</ul></div>
        <p class="hint">Not sure what you need? <a href="#which-method">Which method when?</a> asks a few questions and picks one.</p>`,
      lines: (web, hot) => {
        const at = (id) => web.querySelector(`[data-id="${id}"]`), out = [];
        const top = (t) => Math.max(...t.near.values()); // every theme shows at least its strongest link
        T.forEach((t) => t.near.forEach((n, to) => {
          if (t.id > to) return;
          const on = hot === t.id || hot === to;
          if (hot ? on : n >= 3 || n === top(t) || n === top(M.themes.get(to))) out.push({ a: at(t.id), b: at(to), cls: on ? "on" : "", width: 1 + Math.min(n, 7) * 0.5 });
        }));
        return out;
      },
    };
  }

  function themeView(M, t) {
    // Rows run from "start here" to "builds on the rows above", using only links inside the theme.
    const inside = new Set(t.topics), depth = new Map();
    const d = (n) => { if (!depth.has(n)) { depth.set(n, 0); depth.set(n, Math.max(-1, ...n.first.filter((x) => inside.has(x)).map(d)) + 1); } return depth.get(n); };
    t.topics.forEach(d);
    const rows = [];
    t.topics.forEach((n) => (rows[d(n)] = rows[d(n)] || []).push(n));
    const spot = new Map(), place = (r) => r.forEach((n, i) => spot.set(n, (i + 0.5) / r.length));
    rows.forEach((r, i) => {
      if (i) { // sit each topic near what it builds on
        const want = (n) => { const p = n.first.filter((x) => spot.has(x)); return p.length ? p.reduce((s, x) => s + spot.get(x), 0) / p.length : 0.5; };
        r.sort((a, b) => want(a) - want(b));
      }
      place(r);
    });
    const near = [...t.near].sort((a, b) => b[1] - a[1]);
    return {
      crumbs: [["Map", "map"], [t.name]],
      cls: "cm-rows",
      web: rows.map((r, i) => {
        const label = rows.length < 2 ? "" : i === 0 ? (r.length > 1 ? "Start with any of these" : "Start here") : i === 1 ? "Then these" : "Then";
        const lines = []; const per = r.length === 4 ? 2 : 3;
        for (let k = 0; k < r.length; k += per) lines.push(r.slice(k, k + per));
        return `<div class="cm-tier">${label ? `<span class="cm-tag">${label}</span>` : ""}${lines.map((l) => `<div class="cm-row">${l.map((n) => topicBox(n)).join("")}</div>`).join("")}</div>`;
      }).join(""),
      caption: "Arrows run from what to learn first to what builds on it. Dashed lines join alternatives, plain lines join topics used together. Tap a topic to see all its links.",
      panel: `<div><h2 class="cm-name">${esc(t.name)}</h2><p class="cm-blurb">${esc(t.blurb)}</p></div>
        <div><h4>Open a page</h4><ul class="cm-list">${t.topics.map((n) => `<li><a href="#${n.id}">${esc(n.ex.title)}</a></li>`).join("")}</ul></div>
        ${near.length ? `<div><h4>Connected themes</h4><div class="cm-chips">${near.map(([id]) => { const x = M.themes.get(id); return `<a class="cm-chip a-${x.area}" href="#map/${id}"><i></i>${esc(x.name)}</a>`; }).join("")}</div></div>` : ""}`,
      lines: (web) => {
        const at = (n) => web.querySelector(`[data-id="${n.id}"]`);
        return M.links.filter((l) => inside.has(l.a) && inside.has(l.b)).map((l) => (l.kind === "first" ? { a: at(l.b), b: at(l.a), arrow: true } : { a: at(l.a), b: at(l.b), cls: l.kind }));
      },
    };
  }

  function topicView(M, n) {
    const t = M.themes.get(n.theme);
    // Neighbours from the same theme come first, then the best-connected ones.
    const size = (x) => x.first.length + x.next.length + x.vs.length + x.with.length;
    const order = (l) => l.slice().sort((a, b) => (b.theme === n.theme) - (a.theme === n.theme) || size(b) - size(a));
    const zone = (key, label) => {
      const l = order(n[key]);
      if (!l.length) return `<div class="cm-zone z-${key}"></div>`;
      const cut = l.length > MAX + 1 ? MAX : l.length;
      return `<div class="cm-zone z-${key}"><span class="cm-tag">${label}</span><div class="cm-set">${l.map((x, i) => topicBox(x, i >= cut ? "cm-extra" : "")).join("")}</div>${cut < l.length ? `<button type="button" class="cm-more" data-more="${key}">Show ${l.length - cut} more</button>` : ""}</div>`;
    };
    const facts = [["first", "Learn first"], ["next", "Where it leads"], ["vs", "Alternatives"], ["with", "Works with"]].filter(([k]) => n[k].length);
    return {
      crumbs: [["Map", "map"], [t.name, `map/${t.id}`], [n.short]],
      cls: "cm-focus",
      web: `${zone("first", "Learn first")}
        ${zone("vs", "Alternatives")}
        <div class="cm-centre a-${n.area}"><b>${esc(n.short)}</b><a class="btn primary" href="#${n.id}">Open page</a></div>
        ${zone("with", "Works with")}
        ${zone("next", "Where it leads")}`,
      caption: "Tap any box to move there and see its own links.",
      panel: `<div><h2 class="cm-name">${esc(n.ex.title)}</h2><p class="cm-blurb">${esc(n.ex.blurb)}</p></div>
        <a class="btn primary cm-open" href="#${n.id}">Open this page</a>
        <div><h4>Open a linked page</h4>${facts.map(([k, l]) => `<p class="cm-rel"><b>${l}</b> ${order(n[k]).map((x) => `<a href="#${x.id}">${esc(x.short)}</a>`).join(", ")}</p>`).join("")}</div>`,
      lines: (web) => {
        const c = web.querySelector(".cm-centre"), out = [];
        web.querySelectorAll(".cm-zone").forEach((z) => {
          const key = z.className.match(/z-(\w+)/)[1];
          z.querySelectorAll(".cm-box").forEach((b) => {
            if (!b.offsetParent) return;
            out.push(key === "first" ? { a: b, b: c, arrow: true } : { a: c, b, cls: key, arrow: key === "next" });
          });
        });
        return out;
      },
    };
  }

  // ---------- search: topic names, titles and blurbs, plus every glossary term
  function find(M, q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const words = q.split(/\s+/), hits = new Map();
    const starts = (s) => new RegExp(`(^|[^a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(s);
    const every = (s) => words.every((w) => s.includes(w));
    M.nodes.forEach((n) => {
      const name = `${n.short} ${n.ex.title} ${n.id.replace(/-/g, " ")}`.toLowerCase(), more = `${n.ex.blurb} ${M.themes.get(n.theme).name}`.toLowerCase();
      const score = (starts(n.short.toLowerCase()) ? 10 : starts(name) ? 8 : every(name) ? 5 : 0) + (every(more) ? 2 : 0);
      if (score) hits.set(n.id, { n, score, term: 0, why: "" });
    });
    // A page's best glossary match adds to its score.
    (Lab.terms || []).forEach(([term, , see]) => {
      const n = M.nodes.get(see), s = term.toLowerCase(), add = s === q ? 6 : starts(s) ? 4 : every(s) ? 2 : 0;
      if (!n || !add) return;
      const h = hits.get(see) || { n, score: 0, term: 0, why: "" };
      if (add > h.term) { h.score += add - h.term; h.term = add; h.why = term; }
      hits.set(see, h);
    });
    return [...hits.values()].sort((a, b) => b.score - a.score).slice(0, 8);
  }

  // ---------- page shell: built once, then only the picture and panel change as you move around
  let live = null;
  Lab.mapPage = (main, where) => {
    const M = build();
    const root = main.querySelector(".cm") ? main : null;
    if (!root) {
      main.innerHTML = `
        <div class="wrap cm">
          <header class="ex-head"><div class="eyebrow">Reference</div><h1>Concept map</h1>
            <p>How the ${M.nodes.size} topics on this site connect. Pick a theme, follow the lines, or search for a word.</p></header>
          <div class="cm-find"><input type="search" id="cmQ" autocomplete="off" placeholder="Find a topic or term, e.g. MAPE" aria-label="Find a topic or term"><div class="cm-hits" id="cmHits" hidden></div></div>
          <nav class="cm-crumbs" aria-label="Where you are on the map"></nav>
          <div class="bench"><div class="figure"><div class="cm-frame"><div class="cm-web"></div><p class="hint cm-cap"></p></div></div>
            <aside class="panel cm-panel" aria-label="About this part of the map" aria-live="polite"></aside></div>
        </div>`;
      const q = main.querySelector("#cmQ"), box = main.querySelector("#cmHits");
      const show = () => {
        const hits = find(M, q.value);
        box.hidden = !q.value.trim();
        box.innerHTML = hits.length ? hits.map(({ n, why }) => `<a class="a-${n.area}" href="#map/${n.id}"><i></i><span><b>${esc(n.short)}</b><small>${why ? `covers “${esc(why)}”` : esc(M.themes.get(n.theme).name)}</small></span></a>`).join("") : `<p class="hint">Nothing matches. Try a shorter word, or the <a href="#glossary">glossary</a>.</p>`;
      };
      const clear = () => { q.value = ""; box.hidden = true; };
      q.addEventListener("input", show);
      q.addEventListener("keydown", (e) => {
        if (e.key === "Escape") clear();
        if (e.key === "Enter") { const a = box.querySelector("a[class]"); if (a) { location.hash = a.getAttribute("href"); q.blur(); } }
      });
      box.addEventListener("click", (e) => { if (e.target.closest("a")) clear(); });
    }
    const node = M.nodes.get(where), theme = M.themes.get(where);
    const V = node ? topicView(M, node) : theme ? themeView(M, theme) : overview(M);
    const $ = (s) => main.querySelector(s);
    document.title = `${node ? `${node.short} · ` : theme ? `${theme.name} · ` : ""}Concept map · StatML Lab`;
    $("#cmQ").value = ""; $("#cmHits").hidden = true;
    $(".cm-crumbs").innerHTML = V.crumbs.map(([l, h]) => (h ? `<a href="#${h}">${esc(l)}</a>` : `<span aria-current="page">${esc(l)}</span>`)).join('<i aria-hidden="true">›</i>');
    // A fresh element each time, so listeners from the last view go with it.
    const web = document.createElement("div");
    web.className = `cm-web ${V.cls}`;
    web.innerHTML = `<svg aria-hidden="true"></svg>${V.web}`;
    $(".cm-web").replaceWith(web);
    $(".cm-cap").textContent = V.caption;
    $(".cm-panel").innerHTML = V.panel;
    let hot = null;
    live = keepDrawn(web, () => V.lines(web, hot));
    const mine = live;
    web.addEventListener("click", (e) => { const b = e.target.closest("[data-more]"); if (b) { b.parentNode.classList.add("all"); b.remove(); mine.redraw(); } });
    if (!node && !theme) {
      const light = (e) => { const b = e.target.closest(".cm-theme"), id = e.type === "pointerleave" || !b ? null : b.dataset.id; if (id !== hot) { hot = id; mine.redraw(); } };
      web.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") light(e); });
      web.addEventListener("pointerleave", light);
      web.addEventListener("focusin", light);
    }
    // Moving within the map from further down the page (the panel on a phone): bring the picture back into view.
    const top = $(".cm-crumbs").getBoundingClientRect().top;
    if (root && top < 0) window.scrollBy(0, top - 8);
    return () => mine.stop();
  };
})();
