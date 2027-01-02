// Draws every question, solution, example and formula at two phone widths and lists anything that is cut off or scrolls sideways. Run: npm run layout
const { chromium, root } = require('./lib-e2e.cjs')
const look = page => page.evaluate(() => {
  const bad = [], W = document.documentElement.clientWidth
  for (const e of document.querySelectorAll('.katex-html, .tex-block, .code, .opt .grow, .opt, .fb, .card, .boxes, .box, .yesno > li, p, li')) {
    const id = e.closest('[data-id]')?.dataset.id, box = e.closest('.opt .grow, .fb, .card, .sheet-in, .hint, .page'), r = e.getBoundingClientRect(); if (!box) continue
    const lim = box.getBoundingClientRect().right
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') bad.push(`${id}: ${e.className || e.tagName} is ${e.scrollWidth} in ${e.clientWidth}: ${e.textContent.slice(0, 70)}`)
    else if (r.right > lim + 1.5 || r.right > W + 1) bad.push(`${id}: sticks out: ${e.textContent.slice(0, 70)}`)
  }
  if (window.WRAPS) for (const e of document.querySelectorAll('.tex')) { const b = [...e.querySelectorAll('.katex-html > .katex-base')].map(x => x.getBoundingClientRect()); if (b.length > 1 && b.some(x => x.top > b[0].bottom - 4 || x.left < b[0].left - 1)) bad.push('WRAP ' + e.closest('[data-id]').dataset.id.replace(/#.*/, '') + (e.closest('.prompt') ? ' PROMPT ' : ' ') + e.querySelector('annotation').textContent.replace('\\displaystyle ', '')) }
  for (const e of document.querySelectorAll('.katex-error')) bad.push(e.closest('[data-id]')?.dataset.id + ': math error')
  return [...new Set(bad)]
})
;(async () => {
  const v = await require('vite').createServer({ root, base: '/', server: { port: 4185, strictPort: true, host: '127.0.0.1' }, logLevel: 'error' }); await v.listen()
  const b = await chromium.launch(), all = []
  await Promise.all([390, 360].flatMap(w => [0, 1].map(async half => {
    const p = await b.newPage({ viewport: { width: w, height: 800 }, deviceScaleFactor: 1 }); p.on('pageerror', e => all.push('error ' + e.message))
    await p.goto('http://127.0.0.1:4185/tests/layout/index.html'); await p.waitForFunction(() => window.show); if (process.env.WRAPS) await p.evaluate(() => { window.WRAPS = true }); await p.evaluate(() => document.fonts.ready)
    const n = await p.evaluate(() => window.total), step = 20
    for (let i = half * step; i < n; i += step * 2) { await p.evaluate(([a, z]) => window.show(a, z, 4), [i, i + step]); await p.evaluate(() => document.fonts.ready); all.push(...(await look(p)).map(x => w + ' ' + x)) }
    if (!half) { await p.evaluate(() => window.extras()); await p.evaluate(() => document.fonts.ready); all.push(...(await look(p)).map(x => w + ' ' + x)) }
    else console.log(`${w} px: ${n} question types`)
  })))
  await b.close(); await v.close(); console.log(all.length ? all.join('\n') : 'Everything fits.'); process.exit(all.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
