// Draws the app icon and saves all sizes. Run: npm run icons (needs Playwright, which only this script and the browser test use).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path')
const out = path.join(__dirname, '..', 'public'); fs.mkdirSync(out, { recursive: true })
// A stacked fraction made of blocks: the app's "no paper" math in one shape.
const art = '<rect x="150" y="108" width="92" height="92" rx="22" fill="#fff"/><rect x="270" y="108" width="92" height="92" rx="22" fill="#9dbcff"/><rect x="108" y="238" width="296" height="36" rx="18" fill="#fff"/><rect x="210" y="312" width="92" height="92" rx="22" fill="#fff"/>'
const svg = (r, k = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${r}" fill="#2456c4"/><g transform="translate(256 256) scale(${k}) translate(-256 -256)">${art}</g></svg>`
;(async () => {
  fs.writeFileSync(path.join(out, 'favicon.svg'), svg(112))
  const b = await chromium.launch(), p = await b.newPage()
  for (const [name, size, s] of [['icon-192', 192, svg(112)], ['icon-512', 512, svg(112)], ['icon-maskable-512', 512, svg(0, 0.8)], ['apple-touch-icon', 180, svg(0, 0.9)]]) {
    await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px}</style>${s}`)
    await p.screenshot({ path: path.join(out, name + '.png'), omitBackground: true })
  }
  await b.close()
})()
