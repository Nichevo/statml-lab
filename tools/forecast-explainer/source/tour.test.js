// Presses every button of the guided example at phone and desktop width, with the network off
const { chromium } = require('playwright'), F = 'file://' + require('path').resolve(__dirname, '../model-explainer-example.html');
(async () => {
  const b = await chromium.launch();
  await Promise.all([390, 1200].map(async (w) => {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, offline: true, acceptDownloads: true, reducedMotion: 'reduce', colorScheme: w < 500 ? 'dark' : 'light' }), p = await c.newPage(), errs = [], out = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(F); await p.waitForSelector('#steps button'); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/tour-${w}.png`, fullPage: true });
    const state = () => p.evaluate(() => ({ wk: document.querySelector('#wk').textContent, scope: document.querySelector('#scope').innerText, bars: document.querySelectorAll('#weeks button').length, open: (document.querySelector('#steps [aria-expanded=true]') || { innerText: '' }).innerText.split('\n')[0], pane: document.querySelector('#pane h2').innerText, bad: /NaN|undefined/.test(document.body.innerText), over: document.documentElement.scrollWidth > innerWidth, y: Math.round(scrollY) }));
    for (const t of ['week', 'part', 'store', 'june', 'past', 'reach', 'week']) { await p.click(`[data-tour=${t}]`); out.push([t, await state()]); }
    const [sv] = await Promise.all([p.waitForEvent('download'), p.click('#bSave')]), q = await c.newPage(); q.on('pageerror', (e) => errs.push('saved ' + e.message)); await sv.saveAs(`/tmp/tour-saved-${w}.html`); await q.goto(`file:///tmp/tour-saved-${w}.html`); await q.waitForSelector('#steps button'); if (await q.$('#tour')) errs.push('tour in saved report');
    await p.click('#tour summary'); await p.click('[data-tour=reset]'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-tour=csv]')]); const f = await d.path();
    await p.click('[data-tour=own]'); await p.setInputFiles('#file', f); await p.click('#go'); await p.waitForSelector('#steps button', { state: 'visible' });
    console.log(w, 'errors', errs, 'own file', (await p.innerText('#top')).replace(/\n/g, ' ')); out.forEach((o) => console.log('  ', o[0], JSON.stringify(o[1])));
  })); await b.close();
})();
