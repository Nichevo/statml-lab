// Code snippets in several languages with tabs: Lab.code.block({ py, r, sql, xl }, opts).
// The chosen language is shared by every block on the site and remembered per browser.
(function () {
  const LANGS = [["py", "Python"], ["r", "R"], ["sql", "SQL"], ["xl", "Excel"]];
  const KEY = "lab-code-lang";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const get = () => { try { const v = localStorage.getItem(KEY); return LANGS.some(([k]) => k === v) ? v : "py"; } catch (e) { return "py"; } };
  const set = (v) => {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    document.querySelectorAll(".codetabs").forEach(show);
    document.dispatchEvent(new CustomEvent("lab-code-lang", { detail: v }));
  };
  function show(box) {
    const want = get(), has = [...box.querySelectorAll("pre[data-l]")].map((p) => p.dataset.l);
    const l = has.includes(want) ? want : has[0];
    box.querySelectorAll(".ctab").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === l)));
    box.querySelectorAll("pre[data-l]").forEach((p) => (p.hidden = p.dataset.l !== l));
  }
  // opts.note: a line under the tabs; opts.only: list of languages to include.
  function block(snips, opts = {}) {
    const langs = LANGS.filter(([k]) => snips[k] && (!opts.only || opts.only.includes(k)));
    const cur = langs.some(([k]) => k === get()) ? get() : (langs[0] || [""])[0];
    return `<div class="codetabs"><div class="ctabs" role="group" aria-label="Language">${langs.map(([k, n]) => `<button type="button" class="ctab" data-l="${k}" aria-pressed="${k === cur}">${n}</button>`).join("")}<button type="button" class="ccp">Copy</button></div>${opts.note ? `<p class="cnote">${opts.note}</p>` : ""}${langs.map(([k]) => `<pre data-l="${k}"${k === cur ? "" : " hidden"}><code>${esc(snips[k])}</code></pre>`).join("")}</div>`;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".codetabs .ctab");
    if (t) { set(t.dataset.l); return; }
    const c = e.target.closest(".codetabs .ccp"); if (!c) return;
    const code = c.closest(".codetabs").querySelector("pre:not([hidden]) code"); if (!code) return;
    const done = (m) => { c.textContent = m; setTimeout(() => (c.textContent = "Copy"), 1200); };
    const sel = () => { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); done("Selected"); };
    try { navigator.clipboard.writeText(code.textContent).then(() => done("Copied"), sel); } catch (err) { sel(); }
  });
  Lab.code = { LANGS, get, set, block, esc };
})();
