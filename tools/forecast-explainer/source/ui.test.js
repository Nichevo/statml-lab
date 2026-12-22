const { chromium } = require('playwright'); const fs = require('fs');
const F = 'file://' + require('path').resolve(__dirname, '../model-explainer.html');
function walk() {
  const bad = new Set(), X = window.explainer, q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)]; let n = 0, w = '';
  const T = () => { n++; const t = q('#report').innerText; const m = t.match(/.{0,30}(NaN|undefined|Infinity|\bnull\b).{0,20}/); if (m) bad.add(w + ' text ' + m[0]); if (document.documentElement.scrollWidth > innerWidth) bad.add(w + ' overflow'); };
  const set = (e, v) => { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
  let sums = 0, k = 0; const nd = X.R.dims.length, sels = [X.R.dims.map(() => -1)]; for (let d = 0; d < nd; d++) { const s = X.R.dims.map(() => -1); s[d] = X.R.dims[d].values.length - 1; sels.push(s); } if (nd) sels.push([...X.R.items[0]]);
  for (const s of sels) { const V = X.load(X.pickItems(s)); for (let t = 0; t < V.f.length; t++) { k++; if (Math.abs(V.base[t] + V.p.reduce((a, p) => a + p[t], 0) - V.f[t]) > 1e-6) sums++; } }
  for (const s of sels.slice(0, 4)) { X.choose(s); for (const t of [0, X.R.H - 1]) { qa('#weeks button')[t].click(); for (const b of qa('#steps > button').map((b) => b.dataset.k)) { w = s + ' ' + t + ' part ' + b; q('#steps > button[data-k="' + b + '"]').click(); T(); const r = q('#steps [data-sub]'); if (r) { r.click(); T(); } }
    for (const v of qa('#views button').map((b) => b.dataset.v)) { w = s + ' ' + t + ' ' + v; q('#views [data-v="' + v + '"]').click(); T(); if (v === 'calc') for (const c of qa('#pane [data-t]').map((b) => b.dataset.t)) { q('#pane [data-t="' + c + '"]').click(); T(); } if (v === 'eff' && q('#ef')) for (const o of [...q('#ef').options].map((o) => o.value)) { set(q('#ef'), o); T(); } if (v === 'mon') for (const o of [...q('#mr').options].map((o) => o.value)) { set(q('#mr'), o); T(); } } } }
  // the main graph: every range, one month only, and periods without a forecast
  X.choose(X.R.dims.map(() => -1)); const rng = []; for (const b of qa('#quick button').map((b) => b.dataset.q)) { w = 'range ' + b; q('[data-q="' + b + '"]').click(); T(); rng.push(X.vis().length); for (const t of [X.vis()[0], X.vis()[Math.floor(X.vis().length / 2)]]) { q('#weeks [data-t="' + t + '"]').click(); T(); for (const v of qa('#views button').map((b) => b.dataset.v)) { w = 'range ' + b + ' ' + t + ' ' + v; q('#views [data-v="' + v + '"]').click(); T(); for (const h of qa('#pane [data-hm]').map((b) => b.dataset.hm)) { q('#pane [data-hm="' + h + '"]').click(); T(); } } } }
  if (q('#ro')) for (const m of [...q('#ro').options].map((o) => o.value)) { w = 'month ' + m; set(q('#ro'), m); T(); if (m !== '-1') rng.push(X.vis().length); }
  w = 'one period'; if (q('#ro')) set(q('#ro'), '-1'); set(q('#rf'), q('#rt').value); T(); rng.push(X.vis().length);
  return { ranges: rng.join(' '), views: n, sums: k, sumErrors: sums, bad: [...bad].slice(0, 8) };
}
(async () => {
  const b = await chromium.launch(); const files = process.argv.slice(2); // file.csv, or file.csv+past.csv for a separate file of past sales
  await Promise.all(files.map(async (f) => {
    const c = await b.newContext({ viewport: { width: 384, height: 800 }, offline: true, acceptDownloads: true }), p = await c.newPage(), errs = [], net = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) net.push(r.url()); });
    await p.goto(F); if (f === 'demo') await p.click('#demo'); else await p.setInputFiles('#file', f.split('+')[0]); await p.waitForSelector('#go'); if (f.includes('+')) { await p.setInputFiles('#pf', f.split('+')[1]); await p.waitForSelector('#pfX'); } const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), msg = await p.innerText('#oN'); const t0 = Date.now(); await p.click('#go');
    await p.waitForFunction(() => window.explainer || document.querySelector('#err').textContent, null, { timeout: 170000 }); const err = await p.innerText('#err').catch(() => ''); if (err) { console.log(f, 'MESSAGE', err); return; } const secs = (Date.now() - t0) / 1000; const r = await p.evaluate(walk);
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]); const out = '/tmp/saved-' + f.replace(/\W/g, '_') + '.html'; await d.saveAs(out); const s = await c.newPage(); s.on('pageerror', (e) => errs.push('saved ' + e.message)); await s.goto('file://' + out); await s.waitForSelector('#steps button'); const same = (await s.innerText('#top')) !== ''; const [d2] = await Promise.all([p.waitForEvent('download'), p.click('#bCsv')]); const csv = fs.readFileSync(await d2.path(), 'utf8').split('\r\n');
    console.log(f, JSON.stringify({ msg, setupOverflow: over, secs, ...r, saved: same, savedKB: Math.round(fs.statSync(out).size / 1024), csvRows: csv.length, net, errs: errs.slice(0, 4) })); await c.close();
  })); await b.close();
})();
