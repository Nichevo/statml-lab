// Concept map (#map): a round web of themes that you zoom into to reach the topics (#map/<theme>),
// then one topic with its neighbours (#map/<topic>).
// Themes, names and links live in js/map-data.js. Boxes are ordinary links; the lines are drawn behind them.
(function () {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const SHOW = 6; // papers shown under a topic before "more"
  const MAX = 6; // boxes shown on one side of a topic before "more"

  // Research papers for each topic: the ones its page cites under "Go deeper" (those with a summary in papers.js),
  // plus the papers in the Research tab that name the page in `related`. Posts and discussions are left out.
  function addPapers(nodes, themes) {
    const urlKey = (u) => u.toLowerCase().replace(/^https?:\/\/(www\.|dx\.)?/, "").replace(/^(arxiv\.org\/)pdf\//, "$1abs/").replace(/(arxiv\.org\/abs\/[\d.]+)v\d+$/, "$1").replace(/(\.pdf)?[/#]*$/, "");
    const nameKey = (t) => t.toLowerCase().replace(/<[^>]*>|&\w+;/g, "").replace(/[^a-z0-9]/g, "");
    const byUrl = new Map(), byName = new Map();
    const same = (url, title) => byUrl.get(urlKey(url)) || byName.get(nameKey(title));
    const keep = (p, title) => { byUrl.set(urlKey(p.url), p); byName.set(nameKey(title), p); return p; };
    const lists = new Map([...nodes.keys()].map((id) => [id, new Map()])); // topic -> paper -> how well it fits
    const put = (id, p, fit) => { const l = lists.get(id); if (l) l.set(p, (l.get(p) || 0) + fit); };
    ((Lab.research && Lab.research.items) || []).filter((x) => x.type === "paper" && !x.discussion).forEach((x) => {
      const worth = x.score ? x.score.reduce((a, b) => a + b, 0) / x.score.length : 3;
      const p = same(x.url, x.title) || keep({ url: x.url, title: esc(x.title), by: esc(`${x.authors}, ${x.date.slice(0, 4)}`), text: esc(x.summary), landmark: !!x.landmark, worth }, x.title);
      (x.related || []).forEach((id, i) => put(id, p, worth + (i ? 0 : 1.5)));
    });
    nodes.forEach((n) => (n.ex.deeper || []).forEach(([title, url, note]) => {
      const text = Lab.paperSummaries && Lab.paperSummaries[url];
      if (!text) return;
      put(n.id, same(url, title) || keep({ url, title, by: note || "", text, landmark: false, worth: 3.5 }, title), 5);
    }));
    const best = (l) => [...l].sort((a, b) => b[1] - a[1]).map(([p]) => p);
    nodes.forEach((n) => { n.papers = best(lists.get(n.id)); });
    themes.forEach((t) => {
      const all = new Map(); t.topics.forEach((n) => n.papers.forEach((p) => all.set(p, Math.max(all.get(p) || 0, p.worth + (p.landmark ? 0.5 : 0)))));
      t.papers = best(all);
    });
  }
  const badge = (l) => (l.length ? `<span class="cm-count" aria-label="${l.length} research ${l.length === 1 ? "paper" : "papers"}">${l.length}</span>` : "");
  const paperLink = (p) => `<a href="${esc(p.url)}" target="_blank" rel="noopener">${p.title}</a>`;

  let model = null;
  function build() {
    if (model) return model;
    const D = Lab.mapData, nodes = new Map(), themes = new Map(), links = [];
    D.themes.forEach(([id, area, name, blurb]) => themes.set(id, { id, area, name, blurb, topics: [], near: new Map() }));
    const exs = new Map(Lab.explainers.map((e) => [e.id, e]));
    const add = (id, theme, short) => {
      const n = { id, theme, short, ex: exs.get(id), area: themes.get(theme).area, first: [], next: [], vs: [], with: [] };
      nodes.set(id, n); themes.get(theme).topics.push(n);
    };
    Object.entries(D.topics).forEach(([id, [theme, short]]) => { if (exs.has(id)) add(id, theme, short); });
    const fresh = Lab.explainers.filter((e) => !nodes.has(e.id));
    if (fresh.length) {
      themes.set("new", { id: "new", area: "stats", name: "New pages", blurb: "Recently added, not linked into the map yet.", topics: [], near: new Map() });
      fresh.forEach((e) => add(e.id, "new", e.title.split(/[:,?]/)[0]));
    }
    Object.entries(D.topics).forEach(([id, [, , rel]]) => ["first", "vs", "with"].forEach((kind) => (rel[kind] || []).forEach((to) => {
      const a = nodes.get(id), b = nodes.get(to);
      if (!a || !b) return;
      a[kind].push(b); b[kind === "first" ? "next" : kind].push(a);
      links.push({ a, b, kind });
      if (a.theme !== b.theme) [[a, b], [b, a]].forEach(([x, y]) => { const m = themes.get(x.theme).near; m.set(y.theme, (m.get(y.theme) || 0) + 1); });
    })));
    addPapers(nodes, themes);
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
    [...web.querySelectorAll(".cm-box, .cm-centre")].filter((el) => el.offsetParent).map((el) => ({ ...box(el), mid: !!el.closest(".z-vs, .z-with, .cm-centre") })).sort((p, q) => p.y - q.y).forEach((k) => {
      const last = rows[rows.length - 1]; // the topic and everything beside it count as one row, however tall the sides are
      if (last && (k.t < last.b - 4 || (k.mid && last.boxes[0].mid))) { last.boxes.push(k); last.t = Math.min(last.t, k.t); last.b = Math.max(last.b, k.b); } else rows.push({ t: k.t, b: k.b, boxes: [k] });
    });
    const gapIn = (row, x) => {
      const bs = row.boxes.slice().sort((p, q) => p.l - q.l);
      const gaps = [bs[0].l - 5, ...bs.slice(1).map((k, i) => (bs[i].r + k.l) / 2), bs[bs.length - 1].r + 5];
      return gaps.reduce((p, q) => (Math.abs(q - x) < Math.abs(p - x) ? q : p));
    };
    svg.innerHTML = specs.map(({ a, b, cls = "", arrow, side }) => {
      const A = box(a), B = box(b);
      let d, tip = "";
      if (side || Math.min(A.b, B.b) - Math.max(A.t, B.t) > 8) { // side by side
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
      return `<path class="cm-line ${cls}" d="${d}"/>${tip}`;
    }).join("");
  }
  function keepDrawn(web, getSpecs) {
    const go = () => drawLines(web, getSpecs());
    const ro = new ResizeObserver(go);
    ro.observe(web); go();
    return { redraw: go, stop: () => ro.disconnect() };
  }

  const topicBox = (n, cls = "") => `<a class="cm-box a-${n.area} ${cls}" data-id="${n.id}" href="#map/${n.id}" title="${esc(n.ex.title)}">${esc(n.short)}${badge(n.papers)}</a>`;
  const legend = (areas) => `<div class="cm-legend">${Object.entries(areas).map(([k, l]) => `<span class="a-${k}"><i></i>${l}</span>`).join("")}</div>`;

  // ---------- the web: hubs in the middle, themes around them, topics around each theme
  const BOX = [620, 350], RING = [225, 125], FAR = 0.42; // room for one theme; its ring of topics; below this zoom only theme names show
  // Where a theme's topics sit around its name: a ring for up to eight, a taller rounded box for more.
  function seats(n) {
    if (n <= 8) return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + ((i + (n % 2 ? 0 : 0.5)) / n) * 2 * Math.PI; return [Math.cos(a) * RING[0], Math.sin(a) * RING[1]]; });
    const deep = sideRows(n), right = Math.min(deep, Math.ceil((n - 6) / 2)), left = n - 6 - right, half = ((deep + 1) / 2) * STEP;
    const down = (k, x) => Array.from({ length: k }, (_, i) => [x, (i + 1) * STEP - half]);
    return [[-190, -half], [0, -half], [190, -half], ...down(right, 205), [190, half], [0, half], [-190, half], ...down(left, -205).reverse()];
  }
  const STEP = 83, sideRows = (n) => Math.ceil((n - 6) / 2), tallness = (n) => BOX[1] + (n > 8 ? Math.max(0, sideRows(n) - 2) * STEP : 0);
  function place(M, tall) {
    const W = tall ? 2900 : 4300, H = tall ? 4500 : 2900, cx = W / 2, cy = H / 2, themes = [...M.themes.values()];
    const items = themes.map((t, i) => {
      const a = -Math.PI / 2 - 0.95 + (i / themes.length) * 2 * Math.PI, k = i % 2 ? 1 : 0.66;
      return { t, x: cx + Math.cos(a) * (cx - BOX[0] / 2) * k, y: cy + Math.sin(a) * (cy - BOX[1] / 2) * k, w: BOX[0], h: tallness(t.topics.length) };
    });
    const hubs = Object.keys(M.areas).map((area) => {
      const mine = items.filter((p) => p.t && p.t.area === area), mx = mine.reduce((s, p) => s + p.x - cx, 0), my = mine.reduce((s, p) => s + p.y - cy, 0), d = Math.hypot(mx, my) || 1;
      return { area, x: cx + (mx / d) * W * 0.13, y: cy + (my / d) * H * 0.12, w: tall ? 480 : 400, h: tall ? 480 : 400 };
    });
    const all = [...items, ...hubs];
    for (let step = 0; step < 2000; step++) { // nudge overlapping boxes apart
      let moved = false;
      all.forEach((p, i) => all.slice(i + 1).forEach((q) => {
        const ox = (p.w + q.w) / 2 - Math.abs(p.x - q.x), oy = (p.h + q.h) / 2 - Math.abs(p.y - q.y);
        if (ox <= 0 || oy <= 0) return;
        moved = true;
        const key = ox < oy ? "x" : "y", push = ((key === "x" ? ox : oy) / 2 + 1) * (p[key] < q[key] ? -1 : 1) * 0.6;
        p[key] += push; q[key] -= push;
      }));
      all.forEach((p) => { p.x = Math.max(p.w / 2, Math.min(W - p.w / 2, p.x)); p.y = Math.max(p.h / 2, Math.min(H - p.h / 2, p.y)); });
      if (!moved) break;
    }
    const topics = new Map(), spots = new Map(items.map((p) => [p.t.id, p]));
    items.forEach((p) => { const at = seats(p.t.topics.length); p.t.topics.forEach((n, i) => topics.set(n.id, { x: p.x + at[i][0], y: p.y + at[i][1] })); });
    return { W, H, cx, cy, spots, hubs, topics };
  }

  let seen = null; // where the reader left the web, for coming back to it
  function webCanvas(M, web) {
    const tall = web.clientWidth < 700, P = place(M, tall), { W, H } = P;
    const pt = (p) => `${p.x.toFixed(0)} ${p.y.toFixed(0)}`, at = (p) => `left:${p.x.toFixed(0)}px;top:${p.y.toFixed(0)}px`;
    const curve = (p, q, pull) => { const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; return `M${pt(p)}Q${(mx + (P.cx - mx) * pull).toFixed(0)} ${(my + (P.cy - my) * pull).toFixed(0)} ${pt(q)}`; };
    const ties = []; M.themes.forEach((t) => t.near.forEach((n, to) => { if (t.id < to && n > 1) ties.push([t.id, to, n]); }));
    // Lines between topics stop at the edge of the box, so arrowheads show.
    const link = ({ a, b, kind }) => {
      const same = a.theme === b.theme, [f, g] = kind === "first" ? [b, a] : [a, b], p = P.topics.get(f.id), q = P.topics.get(g.id);
      const dx = q.x - p.x, dy = q.y - p.y, k = Math.min(86 / (Math.abs(dx) || 1), 33 / (Math.abs(dy) || 1), 0.5), e = { x: q.x - dx * k, y: q.y - dy * k }, u = Math.hypot(dx, dy) || 1, ux = dx / u, uy = dy / u;
      const tip = kind === "first" ? `M${pt({ x: e.x - ux * 13 - uy * 8, y: e.y - uy * 13 + ux * 8 })}L${pt(e)}L${pt({ x: e.x - ux * 13 + uy * 8, y: e.y - uy * 13 - ux * 8 })}` : "";
      return `<path class="cm-link ${same ? "in" : "out"} ${kind}" data-a="${a.id}" data-b="${b.id}" d="M${pt(p)}L${pt(e)}${tip}"/>`;
    };
    const themes = [...M.themes.values()];
    web.innerHTML = `<div class="cm-stage" style="width:${W}px;height:${H}px">
        ${themes.map((t) => `<div class="cm-patch a-${t.area}" style="${at(P.spots.get(t.id))};width:${BOX[0] - 24}px;height:${P.spots.get(t.id).h - 24}px"></div>`).join("")}
        <svg width="${W}" height="${H}" aria-hidden="true">
          ${ties.map(([a, b, n]) => `<path class="cm-tie" data-a="${a}" data-b="${b}" style="--w:${(0.6 + n * 0.35).toFixed(2)}" d="${curve(P.spots.get(a), P.spots.get(b), 0.3)}"/>`).join("")}
          ${P.hubs.map((h) => `<path class="cm-spoke a-${h.area}" d="M${P.cx} ${P.cy}L${pt(h)}${themes.filter((t) => t.area === h.area).map((t) => `M${pt(h)}L${pt(P.spots.get(t.id))}`).join("")}"/>`).join("")}
          ${M.links.map(link).join("")}
          ${themes.map((t) => t.topics.map((n) => `<circle class="cm-dot a-${t.area}" r="13" cx="${P.topics.get(n.id).x.toFixed(0)}" cy="${P.topics.get(n.id).y.toFixed(0)}"/>`).join("")).join("")}
        </svg>
        ${P.hubs.map((h) => `<button type="button" class="cm-hub a-${h.area}" data-area="${h.area}" style="${at(h)}">${esc(M.areas[h.area])}</button>`).join("")}
        ${themes.map((t) => `<a class="cm-theme a-${t.area}" data-theme-id="${t.id}" href="#map/${t.id}" style="${at(P.spots.get(t.id))}">${esc(t.name)}${badge(t.papers)}</a>${t.topics.map((n) => topicBox(n).replace("<a ", `<a style="${at(P.topics.get(n.id))}" `)).join("")}`).join("")}
      </div>
      <div class="cm-zoom"><button type="button" data-zoom="1.4" aria-label="Zoom in">+</button><button type="button" data-zoom="0.71" aria-label="Zoom out">−</button><button type="button" data-zoom="all" aria-label="Show the whole web">All</button></div>`;
    const stage = web.querySelector(".cm-stage"), MAXZ = 1.6;
    let x = 0, y = 0, z = 1, where = "";
    const vw = () => web.clientWidth, vh = () => web.clientHeight, fit = () => Math.min(vw() / W, vh() / H);
    const clamp = (n) => Math.max(fit(), Math.min(MAXZ, n));
    const put = () => {
      const keep = (p, size, room) => (size <= room ? (room - size) / 2 : Math.max(room - size - 60, Math.min(60, p)));
      x = keep(x, W * z, vw()); y = keep(y, H * z, vh());
      stage.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)})`;
      stage.style.setProperty("--z", z.toFixed(4));
      stage.classList.toggle("far", z < FAR);
      seen = { where, tall, cx: (vw() / 2 - x) / z, cy: (vh() / 2 - y) / z, z };
    };
    const centre = (cx, cy, nz) => { z = clamp(nz); x = vw() / 2 - cx * z; y = vh() / 2 - cy * z; put(); };
    let frame = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };
    const glide = (cx, cy, nz) => { // step the zoom itself, so names resize along the way
      stop();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return centre(cx, cy, nz);
      const s = { ...seen }, end = clamp(nz), t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / 420)), e = 1 - (1 - k) ** 3, zz = s.z * (end / s.z) ** e, f = Math.abs(end - s.z) < 1e-4 ? e : (1 / s.z - 1 / zz) / (1 / s.z - 1 / end);
        centre(s.cx + (cx - s.cx) * f, s.cy + (cy - s.cy) * f, zz);
        frame = k < 1 ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    };
    const zoomAt = (px, py, f) => { const nz = clamp(z * f); x = px - ((px - x) * nz) / z; y = py - ((py - y) * nz) / z; z = nz; put(); };
    const go = (to, jump) => { // to: a theme id, or "" for the whole web
      where = to;
      const p = P.spots.get(to), move = jump ? centre : glide;
      if (p) move(p.x, p.y, Math.max(FAR + 0.05, Math.min(1.1, vw() / (BOX[0] + 10), vh() / p.h))); else move(W / 2, H / 2, 0);
    };

    // drag, pinch and wheel
    const fingers = new Map(); let moved = 0;
    const inWeb = (e) => { const o = web.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; };
    const down = (e) => { if (!fingers.size) moved = 0; if (e.target.closest(".cm-zoom")) return; stop(); fingers.set(e.pointerId, inWeb(e)); };
    const move = (e) => {
      const p = fingers.get(e.pointerId); if (!p) return;
      const n = inWeb(e), dx = n[0] - p[0], dy = n[1] - p[1];
      if (fingers.size === 2) {
        const o = [...fingers].find(([id]) => id !== e.pointerId)[1];
        x += dx / 2; y += dy / 2; moved = 99;
        zoomAt((n[0] + o[0]) / 2, (n[1] + o[1]) / 2, Math.hypot(n[0] - o[0], n[1] - o[1]) / (Math.hypot(p[0] - o[0], p[1] - o[1]) || 1));
      } else { moved += Math.hypot(dx, dy); if (moved > 6) { x += dx; y += dy; put(); } }
      fingers.set(e.pointerId, n);
    };
    const up = (e) => fingers.delete(e.pointerId);
    web.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    web.addEventListener("dragstart", (e) => e.preventDefault());
    web.addEventListener("wheel", (e) => { e.preventDefault(); stop(); zoomAt(...inWeb(e), Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
    web.addEventListener("click", (e) => { if (moved > 6 && e.detail) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true); // the end of a drag is not a tap
    web.addEventListener("click", (e) => {
      const b = e.target.closest("[data-zoom]"), h = e.target.closest("[data-area]"), t = e.target.closest("[data-theme-id]");
      if (b) { stop(); if (b.dataset.zoom !== "all") zoomAt(vw() / 2, vh() / 2, +b.dataset.zoom); else if (where) location.hash = "#map"; else go(""); }
      if (t && t.dataset.themeId === where) { e.preventDefault(); go(where); } // already the address: just centre it again
      if (h) {
        const ps = themes.filter((q) => q.area === h.dataset.area).map((q) => P.spots.get(q.id)), side = (k, d) => [Math.min(...ps.map((q) => q[k] - q[d] / 2)), Math.max(...ps.map((q) => q[k] + q[d] / 2))], [l, rr] = side("x", "w"), [tt, bb] = side("y", "h");
        glide((l + rr) / 2, (tt + bb) / 2, Math.min(vw() / (rr - l), vh() / (bb - tt), FAR - 0.01));
      }
    });
    // Light up the lines of whatever is under the mouse or has the keyboard focus.
    const glow = (el) => { const b = el && el.closest("[data-id],[data-theme-id]"), id = b && (b.dataset.id || b.dataset.themeId); web.querySelectorAll(".cm-link,.cm-tie").forEach((l) => l.classList.toggle("on", !!id && (l.dataset.a === id || l.dataset.b === id))); };
    web.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") glow(e.target); });
    web.addEventListener("pointerleave", () => glow(null));
    web.addEventListener("focusin", (e) => {
      web.scrollLeft = web.scrollTop = 0; // the browser scrolls to focused items; the map moves itself instead
      if (!e.target.matches(":focus-visible")) return;
      glow(e.target);
      const n = e.target.closest("[data-id]"), t = e.target.closest("[data-theme-id]"), p = n ? P.topics.get(n.dataset.id) : t && P.spots.get(t.dataset.themeId);
      if (p) { const px = x + p.x * z, py = y + p.y * z; if (px < 60 || py < 40 || px > vw() - 60 || py > vh() - 40) glide(p.x, p.y, z); }
    });
    let size = "";
    const ro = new ResizeObserver(() => { const now = `${vw()}x${vh()}`; if (size && now !== size && !frame) { if (seen.z <= fit() * 1.02 || !where) go(where, true); else centre(seen.cx, seen.cy, z); } size = now; });
    ro.observe(web);
    return {
      open: (to) => { const back = seen && seen.where === to && seen.tall === tall ? { ...seen } : null; if (back) { where = to; centre(back.cx, back.cy, back.z); } else go(to, true); },
      go,
      stop: () => { stop(); ro.disconnect(); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); },
    };
  }

  // ---------- what goes with each view: { crumbs, caption, panel }, plus web and lines for a topic
  const overview = (M) => ({
    crumbs: [["Map"]],
    caption: "Tap a theme to zoom in to its topics, or a coloured circle to see that whole area. Drag to move; pinch or scroll to zoom.",
    panel: `<div><h4>Colours</h4>${legend(M.areas)}</div>
      <div><h4>Good places to start</h4><ul class="cm-list">${[["exponential-smoothing", "Forecasting"], ["reorder-point", "Inventory"], ["least-squares", "Statistics"], ["decision-tree", "Machine learning"], ["cost-margin", "Supply chain money"]].filter(([id]) => M.nodes.has(id)).map(([id, l]) => `<li><a href="#map/${id}">${esc(M.nodes.get(id).short)}</a> <span>${l}</span></li>`).join("")}</ul></div>
      <p class="hint">Not sure what you need? <a href="#which-method">Which method when?</a> asks a few questions and picks one.</p>`,
  });

  function themeView(M, t) {
    const near = [...t.near].sort((a, b) => b[1] - a[1]);
    return {
      crumbs: [["Map", "map"], [t.name]],
      caption: "Tap a topic to see all its links. Arrows run from what to learn first to what builds on it; dashed lines join alternatives.",
      panel: `<div><h2 class="cm-name">${esc(t.name)}</h2><p class="cm-blurb">${esc(t.blurb)}</p></div>
        <div><h4>Open a page</h4><ul class="cm-list">${t.topics.map((n) => `<li><a href="#${n.id}">${esc(n.ex.title)}</a></li>`).join("")}</ul></div>
        ${t.papers.length ? `<div class="cm-on"><h4>Papers to start with</h4><ul class="cm-list">${t.papers.slice(0, 5).map((p) => `<li>${paperLink(p)} <span>${p.by}</span></li>`).join("")}</ul></div>` : ""}
        ${near.length ? `<div><h4>Connected themes</h4><div class="cm-chips">${near.map(([id]) => { const x = M.themes.get(id); return `<a class="cm-chip a-${x.area}" href="#map/${id}"><i></i>${esc(x.name)}</a>`; }).join("")}</div></div>` : ""}`,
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
        ${zone("next", "Where it leads")}
        <section class="cm-papers cm-on"><h3>Research papers${n.papers.length ? ` <span>${n.papers.length}</span>` : ""}</h3>
          ${n.papers.length ? `<div class="cm-cards">${n.papers.map((p, i) => `<article class="${i >= SHOW ? "cm-extra" : ""}"><h4>${paperLink(p)}</h4><p class="cm-by">${p.by}${p.landmark ? ` <span class="pill rs-lm">Landmark</span>` : ""}</p><p>${p.text}</p></article>`).join("")}</div>${n.papers.length > SHOW ? `<button type="button" class="cm-more" data-more="papers">Show ${n.papers.length - SHOW} more</button>` : ""}` : `<p class="hint">None collected for this topic yet.</p>`}
        </section>`,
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
            out.push(key === "first" ? { a: b, b: c, arrow: true } : { a: c, b, cls: key, arrow: key === "next", side: key !== "next" });
          });
        });
        const papers = web.querySelector(".cm-papers");
        if (papers.offsetParent) out.push({ a: c, b: papers, cls: "paper" });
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
  let canvas = null; // the web, kept while moving between it and its themes
  Lab.mapPage = (main, where) => {
    const M = build();
    const root = main.querySelector(".cm") ? main : null;
    if (!root) {
      main.innerHTML = `
        <div class="wrap cm">
          <header class="ex-head"><div class="eyebrow">Reference</div><h1>Concept map</h1>
            <p>How the ${M.nodes.size} topics on this site connect. Zoom in to a theme, follow the lines, or search for a word.</p></header>
          <div class="cm-find"><input type="search" id="cmQ" autocomplete="off" placeholder="Find a topic or term, e.g. MAPE" aria-label="Find a topic or term"><div class="cm-hits" id="cmHits" hidden></div></div>
          <div class="cm-bar"><nav class="cm-crumbs" aria-label="Where you are on the map"></nav>
            <button type="button" class="cm-switch" role="switch" aria-checked="false"><i aria-hidden="true"></i>Research papers</button></div>
          <div class="bench"><div class="figure"><div class="cm-frame"><div class="cm-web"></div><p class="hint cm-cap"></p></div></div>
            <aside class="panel cm-panel" aria-label="About this part of the map" aria-live="polite"></aside></div>
        </div>`;
      const q = main.querySelector("#cmQ"), box = main.querySelector("#cmHits");
      const show = () => {
        const hits = find(M, q.value);
        box.hidden = !q.value.trim();
        box.innerHTML = hits.length ? hits.map(({ n, why }) => `<a class="a-${n.area}" href="#map/${n.id}"><i></i><span><b>${esc(n.short)}</b><small>${why ? `covers “${esc(why)}”` : esc(M.themes.get(n.theme).name)}</small></span></a>`).join("") : `<p class="hint">Nothing matches. Try a shorter word, or the <a href="#glossary">glossary</a>.</p>`;
      };
      const sw = main.querySelector(".cm-switch");
      const papers = (on) => { sw.setAttribute("aria-checked", String(on)); main.querySelector(".cm").classList.toggle("papers", on); };
      try { papers(localStorage.getItem("cm-papers") === "on"); } catch (e) { /* storage unavailable: starts off */ }
      sw.addEventListener("click", () => { const on = sw.getAttribute("aria-checked") !== "true"; papers(on); try { localStorage.setItem("cm-papers", on ? "on" : "off"); } catch (e) { /* storage unavailable */ } });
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
    $(".cm-cap").innerHTML = `${V.caption}${node ? "" : `<span class="cm-on"> Numbers show how many research papers are linked; tap through to a topic to read them.</span>`}`;
    $(".cm-panel").innerHTML = V.panel;
    const old = $(".cm-web");
    let stop;
    if (!node && canvas && canvas.web === old) {
      canvas.go(theme ? where : "");
      stop = canvas.leave;
    } else {
      // A fresh element, so listeners from the last view go with it.
      const web = document.createElement("div");
      web.className = `cm-web ${node ? V.cls : "cm-round"}`;
      if (node) web.innerHTML = `<svg aria-hidden="true"></svg>${V.web}`;
      old.replaceWith(web);
      $(".cm-frame").classList.toggle("flush", !node);
      if (node) {
        const lines = keepDrawn(web, () => V.lines(web));
        web.addEventListener("click", (e) => { const b = e.target.closest("[data-more]"); if (b) { b.parentNode.classList.add("all"); b.remove(); lines.redraw(); } });
        stop = lines.stop;
      } else {
        const c = webCanvas(M, web);
        // Leaving for another part of the web keeps it alive; anything else takes it down.
        const leave = () => { const to = location.hash.replace(/^#map\/?/, ""); if (web.isConnected && (location.hash === "#map" || M.themes.has(to))) return; c.stop(); if (canvas && canvas.web === web) canvas = null; };
        canvas = { web, go: c.go, leave };
        c.open(theme ? where : "");
        stop = leave;
      }
    }
    // Moving within the map from further down the page (the panel on a phone): bring the picture back into view.
    const top = $(".cm-crumbs").getBoundingClientRect().top;
    if (root && top < 0) window.scrollBy(0, top - 8);
    return stop;
  };
})();
