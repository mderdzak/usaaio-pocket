// Screenshots of every screen in light and dark at 390 x 844, plus a check for anything cut off. Run: npm run shots
const { chromium, serve, phone, layout, root } = require('./lib-e2e.cjs'); const path = require('path'); const fs = require('fs')
const out = path.join(root, 'screenshots/phone'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
const NOW = new Date(2027, 0, 14, 18, 20)
;(async () => {
  const s = await serve(4181), vite = await require('vite').createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
  const load = f => vite.ssrLoadModule(f), { buildSet } = await load('/src/core/daily.ts'), { ITEMS } = await load('/src/content/index.ts'), { grade } = await load('/src/core/question.ts')
  const browser = await chromium.launch(), problems = []
  const name = 'shots_' + Math.random().toString(36).slice(2, 9), pw = 'correct-horse-9'
  // An account with two weeks of made up practice.
  const user = await (await fetch(s.url + '/auth/v1/signup', { method: 'POST', headers: { apikey: s.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@users.usaaio-pocket.invalid', password: pw, data: { username: name } }) })).json()
  const evs = [], add = (day, h, kind, p) => { const at = new Date(2027, 0, day, h, evs.length % 60, evs.length % 50); const e = { user_id: user.user.id, id: crypto.randomUUID(), at: +at, day: new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10), kind, p }; evs.push(e); return e }
  add(-2, 9, 'settings', { k: 'plan', v: 'default' })
  const ans = (q, ok) => q.t === 'mc' || q.t === 'spot' || q.t === 'tf' ? (ok ? q.right : q.t === 'tf' ? 1 - q.right : (q.right + 1) % (q.opts ?? q.lines).length) : q.t === 'num' ? (ok ? String(q.num) : String(q.wrong?.[0]?.[0] ?? 99)) : ok ? q.seq : [...q.seq].reverse()
  const play = (date, day, h, score, stop = 10) => { const set = buildSet(date), run = crypto.randomUUID(); add(day, h, 'set_start', { run, redo: false, set }); set.main.slice(0, stop).forEach((q, i) => { const a = ans(q, i < score), g = grade(q, a); add(day, h, 'answer', { key: q.key, sub: q.sub, d: q.d, seed: q.seed, ok: g.ok, guess: false, help: i === 3, mistake: g.mistake, ms: 14000 + i * 900, ans: a, src: 'daily', sess: run, i }) }); if (stop === 10) add(day, h + 1, 'set_finish', { run, date, score, ms: 181000 }) }
  play('2026-12-30', -1, 9, 7); play('2027-01-02', 5, 9, 6); play('2027-01-04', 4, 9, 9); play('2027-01-08', 8, 9, 5, 4); for (const [d, k] of [[10, 6], [11, 8], [12, 7]]) play(`2027-01-${d}`, d, 9, k)
  ITEMS.filter(i => /^(dot|norms|cosine|matprod|rank|inverse|eigval|proj|gd|bayesr|broadcast|lreg|mse)\./.test(i.id)).forEach((i, k) => { for (let r = 0; r < 2; r++) add(1 + (k + r * 6) % 12, 15, 'answer', { key: i.id, sub: i.sub, d: i.d, seed: 'x', ok: (k + r) % 4 !== 0, guess: k % 9 === 0, help: false, mistake: (k + r) % 4 ? null : ['sign', 'early', 'rank'][k % 3], ms: 9000, ans: 0, src: 'section', sess: 'x', i: 0 }) })
  add(9, 16, 'session', { sess: 'x', src: 'section', label: 'Vectors', n: 10, right: 8, ms: 140000 }); add(12, 16, 'session', { sess: 'y', src: 'mixed', label: 'Mixed session', n: 11, right: 7, ms: 200000 })
  const r = await fetch(s.url + '/rest/v1/events', { method: 'POST', headers: { apikey: s.key, Authorization: 'Bearer ' + user.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify(evs) }); if (!r.ok) throw new Error(await r.text())

  await Promise.all(['light', 'dark'].map(async theme => {
    const c = await browser.newContext({ ...phone, deviceScaleFactor: 2, colorScheme: theme, serviceWorkers: 'block' }), p = await c.newPage(); let n = 0
    p.on('pageerror', e => problems.push(theme + ' error: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(theme + ' console: ' + m.text()) })
    await p.clock.install({ time: NOW })
    const shot = async (label, full = false) => { await p.waitForTimeout(120); for (const b of await layout(p)) problems.push(`${theme} ${label}: ${b}`); await p.screenshot({ path: path.join(out, `${String(++n).padStart(2, '0')}-${label}-${theme}.png`), fullPage: full }) }
    const to = async h => { await p.evaluate(x => { location.hash = '#/' + x }, h); await p.waitForTimeout(150); await p.evaluate(() => scrollTo(0, 0)) }
    const tap = t => p.getByRole('button', { name: t }).first().click()
    await p.goto(s.site); await p.getByText('Suggest one').click(); await shot('signup')
    await tap('What is saved, and why'); await shot('privacy', true); await p.locator('.btn.primary').click()
    await p.getByRole('tab', { name: 'Log in' }).click(); await shot('login'); await tap('Forgot password'); await shot('forgot'); await tap('Back to log in')
    if (theme === 'light') { // the two screens that come only after sign up
      const c2 = await browser.newContext({ ...phone, deviceScaleFactor: 2, serviceWorkers: 'block' }), q = await c2.newPage(); await q.goto(s.site); await q.getByLabel('Username').fill(name + 'b'); await q.locator('[name=password]').fill(pw); await q.getByRole('button', { name: 'Create account' }).click()
      await q.getByText('I saved my code').waitFor(); await q.screenshot({ path: path.join(out, '00-code-light.png') }); problems.push(...(await layout(q)).map(b => 'code: ' + b)); await q.getByRole('checkbox').check(); await q.getByRole('button', { name: 'Continue' }).click(); await q.getByText('Pick a study plan').waitFor(); await q.screenshot({ path: path.join(out, '00-plan-light.png') }); problems.push(...(await layout(q)).map(b => 'plan: ' + b)); await c2.close()
    }
    await p.getByLabel('Username').fill(name); await p.locator('[name=password]').fill(pw); await p.locator('form .btn.primary').click()
    await p.getByText("Today's Daily Set").waitFor({ timeout: 15000 }); await p.waitForTimeout(400); await shot('home', true)
    await to('daily/2027-01-14'); await shot('daily-intro'); await tap('Start the set'); await shot('daily-question')
    await tap('Hint'); await shot('hint'); await tap('Show an example'); await shot('example'); await tap('Close')
    await to('daily/2027-01-11'); await shot('daily-result', true); await to('daily/2027-01-11/review'); await shot('review', true)
    await to('history'); await shot('history'); await p.getByRole('radio', { name: 'Calendar' }).click(); await shot('calendar')
    await to('sections/math'); await shot('sections', true); await p.getByRole('button', { name: /^Vectors/ }).click(); await p.getByRole('checkbox', { name: 'Add Dot product to the mix' }).check(); await shot('sections-mix'); await tap('Practice 1 pick'); await shot('setup'); await tap('Close')
    await to('sections/ai'); await shot('sections-ai')
    await to('skills'); await shot('skills'); await to('skills/vectors'); await shot('skills-topic'); await to('skills/dot'); await shot('skill', true); await tap('How levels work'); await shot('how-levels'); await tap('Close')
    await to('formulas'); await shot('formulas'); await p.getByRole('searchbox').fill('softmax'); await shot('formulas-search')
    await to('stats'); await shot('stats', true); await to('settings'); await shot('settings', true)
    for (const [b, l] of [[/^Plan/, 'plan'], [/^Move topics/, 'topics'], ['Change password', 'password'], [/^Get a new recovery/, 'newcode'], [/^Reset progress/, 'reset'], [/^Delete my account/, 'delete']]) { await tap(b); await shot('settings-' + l); await p.getByRole('button', { name: 'Close' }).click() }
    // practice, right and wrong, and each question type
    await to(''); await tap('Start'); await p.locator('.qs').waitFor(); await shot('practice')
    // Each question type, before and after an answer. A long session over one section shows them all.
    const seen = new Set()
    for (const sec of ['ai', 'math']) {
      if (seen.size >= 6) break
      await to('sections/' + sec); await p.locator('.card .btn.primary').first().click(); await p.getByRole('radio', { name: 'Keep going until I stop' }).click(); await p.getByRole('checkbox', { name: 'Include upcoming topics' }).check(); await p.locator('dialog .btn.big').click()
      for (let i = 0; i < 60 && seen.size < 6; i++) {
        await p.locator('.dock .btn.primary[disabled], .dock .btn.primary').first().waitFor()
        const t = await p.locator('.pad').count() ? 'number' : await p.locator('.opts [aria-pressed]').count() ? 'order' : await p.locator('[aria-label=Lines]').count() ? 'spot' : await p.locator('.opts.two').count() ? 'truefalse' : await p.locator('.qs-main > .code').count() ? 'code' : 'choice', isNew = !seen.has(t); seen.add(t)
        if (isNew) await shot('type-' + t, true)
        if (t === 'number') { await p.getByRole('button', { name: 'Minus sign' }).click(); await p.locator('.key').first().click(); await p.getByRole('button', { name: 'Fraction bar' }).click(); await p.locator('.key').nth(1).click(); if (isNew) await shot('type-number-typed') }
        else if (t === 'order') { const k = await p.locator('.opt').count(); for (let j = 0; j < k; j++) await p.locator('.opt').nth(j).click() } else await p.locator('.opt').first().click()
        await p.getByRole('button', { name: 'Check' }).click(); await p.locator('.fb').waitFor(); if (isNew) await shot('type-' + t + '-done', true)
        await p.locator('.dock .btn.primary').click()
      }
      if (seen.size >= 6) { await p.locator('.qs').waitFor(); await tap('Finish'); await shot('session-done') } else await p.getByRole('button', { name: /Leave/ }).click()
    }
    if (seen.size < 6) problems.push('question types seen: ' + [...seen])
    await c.close()
  }))
  for (const n of [name, name + 'b']) {
    const t = (await (await fetch(s.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: s.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: n + '@users.usaaio-pocket.invalid', password: pw }) })).json()).access_token
    const d = await fetch(s.url + '/functions/v1/account', { method: 'POST', headers: { apikey: s.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', password: pw }) }); if (!d.ok) problems.push('test account not removed: ' + n)
  }
  await browser.close(); await vite.close(); s.stop()
  console.log(problems.length ? [...new Set(problems)].join('\n') : 'No layout problems.', '\nScreenshots:', fs.readdirSync(out).length)
  process.exit(problems.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
