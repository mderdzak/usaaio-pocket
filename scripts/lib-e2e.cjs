// Shared parts of the browser checks. They run the production build at phone size against a Supabase (local by default).
const { chromium } = require('playwright'); const { spawn, execSync } = require('child_process'); const path = require('path'); const fs = require('fs')
const root = path.join(__dirname, '..'), BASE = '/usaaio-pocket/'
function supabase() {
  if (process.env.SUPABASE_TEST_URL) return { url: process.env.SUPABASE_TEST_URL, key: process.env.SUPABASE_TEST_KEY }
  const s = JSON.parse(execSync('npx supabase status -o json', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString()); return { url: s.API_URL, key: s.PUBLISHABLE_KEY }
}
async function serve(port) {
  const dir = path.join(root, 'node_modules/.e2e-' + port), { url, key } = supabase()
  if (process.env.E2E_SITE) return { site: process.env.E2E_SITE, url, key, stop: () => {} } // test a published site
  execSync(`npx vite build --outDir ${dir} --emptyOutDir`, { cwd: root, env: { ...process.env, VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key }, stdio: ['ignore', 'ignore', 'inherit'] })
  const p = spawn('npx', ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort', '--bypass-lock', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore', detached: true })
  const site = `http://127.0.0.1:${port}${BASE}`
  for (let i = 0; i < 60; i++) { try { if ((await fetch(site)).ok) break } catch { /* not up yet */ } await new Promise(r => setTimeout(r, 250)) }
  const stop = () => { try { process.kill(-p.pid) } catch { /* gone */ } fs.rmSync(dir, { recursive: true, force: true }) }
  process.on('exit', stop) // also after a crash
  return { site, dir, url, key, stop }
}
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' }
/** Things that are cut off or overlap: wider than the screen, or clipped math and text. */
const layout = page => page.evaluate(() => {
  const bad = [], W = document.documentElement.clientWidth, dlg = document.querySelector('dialog[open]')
  if (document.documentElement.scrollWidth > W + 1) bad.push(`page is ${document.documentElement.scrollWidth} wide`)
  for (const e of (dlg ?? document.body).querySelectorAll('*')) {
    if (e.closest('.sr') || e.closest('svg') || e.closest('.katex') || !e.getClientRects().length) continue
    const s = getComputedStyle(e), r = e.getBoundingClientRect()
    if (s.display !== 'inline' && e.clientWidth && e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'visible') bad.push(`scrolls sideways: ${e.className || e.tagName} ${(e.textContent || '').slice(0, 60)}`)
    if (r.right > W + 1 || r.left < -1) bad.push(`off screen: ${e.className || e.tagName} ${(e.textContent || '').slice(0, 40)}`)
    if ((e.tagName === 'BUTTON' || e.tagName === 'INPUT') && !e.classList.contains('inline') && e.type !== 'checkbox' && (r.height < 43.5 || r.width < 43.5)) bad.push(`small tap target ${Math.round(r.width)}x${Math.round(r.height)}: ${e.className} ${(e.textContent || '').slice(0, 30)}`)
  }
  for (const k of (dlg ?? document.body).querySelectorAll('.katex-html')) { const r = k.getBoundingClientRect(); if (r.right > W + 1) bad.push('math off screen: ' + k.textContent.slice(0, 40)) }
  return [...new Set(bad)]
})
module.exports = { chromium, serve, phone, layout, root, BASE }
