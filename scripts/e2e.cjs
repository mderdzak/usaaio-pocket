// Real browser checks of the production build: accounts, offline practice, syncing, midnight, and two people on one phone. Run: npm run test:e2e
const { chromium, serve, phone } = require('./lib-e2e.cjs'); const fs = require('fs')
const ok = (c, m) => { if (!c) throw new Error(m) }, PW = 'correct-horse-9', tag = Math.random().toString(36).slice(2, 8)
const accounts = []
;(async () => {
  const s = await serve(4183), b = await chromium.launch(), fails = []
  const REST = async (name, pw = PW) => { const r = await (await fetch(s.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: s.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@users.usaaio-pocket.invalid', password: pw }) })).json(); return r.access_token }
  const rows = async (name, pw) => { const t = await REST(name, pw), out = []; for (let i = 0; ; i += 1000) { const r = await (await fetch(`${s.url}/rest/v1/events?select=*&order=seq&offset=${i}&limit=1000`, { headers: { apikey: s.key, Authorization: 'Bearer ' + t } })).json(); out.push(...r); if (r.length < 1000) return out } }
  const open = async (o = {}) => { const c = await b.newContext({ ...phone, permissions: ['clipboard-read', 'clipboard-write'], ...o }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => fails.push('page error: ' + e.message)); return { c, p } }
  const btn = (p, n) => p.getByRole('button', { name: n }).first()
  const signUp = async (p, name, plan = /Follow the Day 1/) => {
    accounts.push(name); await p.goto(s.site); await p.getByLabel('Username').fill(name); await p.locator('[name=password]').fill(PW); await btn(p, 'Create account').click()
    const code = await p.locator('.code-big').innerText(); await p.getByRole('checkbox').check(); await btn(p, 'Continue').click(); await p.getByRole('radio', { name: plan }).click(); await btn(p, 'Continue').click(); await p.getByText("Today's Daily Set").waitFor(); return code
  }
  const logIn = async (p, name, pw = PW) => { await p.goto(s.site); await p.getByRole('tab', { name: 'Log in' }).click(); await p.getByLabel('Username').fill(name); await p.locator('[name=password]').fill(pw); await p.locator('form .btn.primary').click() }
  const synced = p => p.getByRole('button', { name: /^Synced/ }).waitFor()
  const synced2 = p => p.getByText('Synced.').waitFor()
  const swReady = p => p.waitForFunction(async () => { const r = await navigator.serviceWorker.ready; return r.active?.state === 'activated' && (await caches.keys()).length > 0 })
  const text = async p => (await p.locator('.prompt').first().innerText()) + ((await p.locator('.qs-main > .code').count()) ? await p.locator('.qs-main > .code').first().innerText() : '')
  const answer = async p => {
    await p.locator('.qs').waitFor()
    if (await p.locator('.pad').count()) await p.locator('.key').first().click()
    else if (await p.locator('.opts [aria-pressed]').count()) { const n = await p.locator('.opt').count(); for (let i = 0; i < n; i++) await p.locator('.opt').nth(i).click() }
    else await p.locator('.opt').first().click()
    await btn(p, 'Check').click(); await p.locator('.fb').waitFor()
  }
  const nextBtn = p => p.locator('.dock .btn.primary')
  const run = async (p, end) => { const seen = []; for (let i = 0; i < 40; i++) { seen.push(await text(p)); await answer(p); const last = /result|bonus/i.test(await nextBtn(p).innerText()); await nextBtn(p).click(); if (last) { await p.getByText(end).first().waitFor(); return seen } } throw new Error('session did not end') }
  const hash = (p, h) => p.evaluate(x => { location.hash = '#/' + x }, h)

  const tests = {
    'offline: a full session and Daily Set after a cold start, resume, then sync': async () => {
      let { c, p } = await open(); const n = 'off_' + tag; await p.clock.install({ time: new Date(2027, 0, 14, 10) }); await signUp(p, n); await synced(p); await swReady(p)
      await c.setOffline(true); await p.reload(); await p.getByText("Today's Daily Set").waitFor()
      await p.getByRole('radio', { name: '5', exact: true }).click(); await btn(p, 'Start').click()
      await answer(p); const q = await text(p); await p.close(); p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => fails.push('page error: ' + e.message)); await p.clock.install({ time: new Date(2027, 0, 14, 10, 5) }); await p.goto(s.site); await p.getByRole('button', { name: 'Resume', exact: true }).click(); await p.locator('.prompt').waitFor(); ok(await text(p) === q, 'resumed on another question'); ok(await p.locator('.fb').count() === 1, 'feedback lost after closing')
      await btn(p, 'I guessed').click(); await nextBtn(p).click(); await run(p, 'Session done')
      await hash(p, ''); await btn(p, 'Do 10 questions').click(); await btn(p, 'Start the set').click(); await run(p, 'Share result')
      ok(await p.evaluate(() => [...document.fonts].some(f => /KaTeX/.test(f.family) && f.status === 'loaded')), 'math fonts did not load offline')
      await hash(p, ''); await p.getByRole('button', { name: /^Waiting to sync/ }).waitFor(); const before = (await rows(n)).length
      await c.setOffline(false); await synced(p); const got = await rows(n), a = got.filter(e => e.kind === 'answer')
      ok(before < 5, 'offline answers were already on the server'); ok(a.filter(e => e.p.src === 'daily').length === 10 && a.filter(e => e.p.src === 'mixed').length >= 6, 'answers missing after sync: ' + a.length)
      ok(new Set(got.map(e => e.id)).size === got.length, 'counted twice'); ok(got.filter(e => e.kind === 'set_finish').length === 1, 'no set result'); ok(got.some(e => e.kind === 'mark'), 'guess not saved')
      // The same account on a second phone shows it.
      const two = await open(); await two.p.clock.install({ time: new Date(2027, 0, 14, 12) }); await logIn(two.p, n); await btn(two.p, 'See result').waitFor(); ok(!(await two.p.getByText('Pick a study plan').count()), 'asked for the plan twice'); await c.close(); await two.c.close()
    },
    'midnight: a new set by itself, and an open set stays with its day': async () => {
      const { c, p } = await open({ timezoneId: 'America/New_York' }), n = 'mid_' + tag; await p.clock.install({ time: new Date('2027-01-15T04:50:00Z') }); await signUp(p, n)
      await p.getByText('Next set in 10 min').waitFor(); await btn(p, 'Do 10 questions').click(); await btn(p, 'Start the set').click(); const first = await text(p); await answer(p); await nextBtn(p).click()
      await p.clock.fastForward('11:00'); await p.waitForTimeout(200); ok(/Daily Set Jan 14/.test(await p.locator('header').innerText()), 'the open set changed its day'); await run(p, 'Finished after midnight')
      await hash(p, ''); await p.getByText('Jan 15').waitFor(); await btn(p, 'Do 10 questions').click(); await btn(p, 'Start the set').click(); ok(await text(p) !== first, 'same set after midnight')
      // Home changes while it is just open.
      await btn(p, /Leave/).click(); await hash(p, ''); await p.clock.fastForward('24:00:00'); await p.getByText('Jan 16').waitFor(); await btn(p, 'Do 10 questions').waitFor(); await c.close()
    },
    'same set for different accounts, sharing, making up a missed set': async () => {
      const go = async (n, plan) => { const { c, p } = await open({ timezoneId: n.startsWith('sa') ? 'Asia/Tokyo' : 'America/Los_Angeles' }); await p.clock.install({ time: new Date('2027-02-03T18:00:00Z') }); await signUp(p, n, plan); await hash(p, 'daily/2027-02-02'); await btn(p, 'Start the set').click(); const q = await run(p, 'Made up later'); return { c, p, q } }
      const [x, y] = await Promise.all([go('sa_' + tag, /Follow/), go('sb_' + tag, /Unlock/)]); ok(JSON.stringify(x.q) === JSON.stringify(y.q), 'different questions'); ok(new Set(x.q).size === 10, 'repeats')
      await y.p.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) }); await btn(y.p, 'Share result').click(); await y.p.getByText('Copied').waitFor(); const t = await y.p.evaluate(() => navigator.clipboard.readText())
      ok(/^USAAIO Pocket Daily Set, Feb 2, 2027: \d+ of 10\nhttp\S+$/.test(t), 'share text: ' + t)
      await hash(y.p, 'history'); await y.p.getByText('Made up later').waitFor(); await y.p.getByLabel('Missed only').check(); ok(!(await y.p.getByText('Made up later').count()), 'filter')
      await hash(y.p, 'stats'); await y.p.locator('.facts div').filter({ hasText: 'day streak' }).locator('dd').getByText('0', { exact: true }).waitFor(); await x.c.close(); await y.c.close()
    },
    'two people on one phone, and the warning before losing answers': async () => {
      const { c, p } = await open(), a = 'pa_' + tag, z = 'pb_' + tag; await signUp(p, a, /Unlock/); await synced(p); await swReady(p); await btn(p, 'Start').click(); await answer(p); await btn(p, /Leave/).click(); await synced(p)
      await c.setOffline(true); await p.getByRole('button', { name: 'Resume', exact: true }).click(); await nextBtn(p).click(); await answer(p); await btn(p, /Leave/).click(); await hash(p, 'settings'); await btn(p, 'Log out').click(); await p.getByText('Answers not synced yet').waitFor(); await btn(p, 'Stay logged in').click()
      await c.setOffline(false); await hash(p, ''); await synced(p); await hash(p, 'settings'); await btn(p, 'Log out').click(); await p.getByRole('tab', { name: 'Sign up' }).waitFor()
      const left = await p.evaluate(async () => ({ db: (await indexedDB.databases()).map(d => d.name), ls: Object.keys(localStorage) })); ok(!left.db.length && !left.ls.length, 'left on the phone: ' + JSON.stringify(left))
      await signUp(p, z); await hash(p, 'stats'); await p.getByText('Answer a few questions').waitFor(); await hash(p, 'settings'); ok(await p.getByText(z).count() && !(await p.getByText(a).count()), 'wrong person'); ok((await rows(a)).filter(e => e.kind === 'answer').length === 2, 'answers of the first person'); await c.close()
    },
    'account screens: taken name, recovery code, new password, download, delete': async () => {
      const { c, p } = await open({ acceptDownloads: true }), n = 'acc_' + tag, code = await signUp(p, n); await synced(p)
      const o = await open(); await o.p.goto(s.site); await o.p.getByLabel('Username').fill(n.toUpperCase()); await o.p.locator('[name=password]').fill(PW); await btn(o.p, 'Create account').click(); await o.p.getByText('That username is taken').waitFor()
      const reset = async (cd, pw) => { await o.p.goto(s.site); await o.p.getByRole('tab', { name: 'Log in' }).click(); await btn(o.p, 'Forgot password').click(); await o.p.getByLabel('Username').fill(n); await o.p.getByLabel('Recovery code').fill(cd); await o.p.locator('[name=password]').fill(pw); await btn(o.p, 'Set new password').click() }
      await reset('AAAA-BBBB-CCCC-DDDD-EEEE', 'new-password-1'); await o.p.getByRole('alert').waitFor(); await reset(code.toLowerCase(), 'new-password-1'); await o.p.getByText('Password changed').waitFor(); ok(await o.p.locator('.code-big').innerText() !== code, 'same code'); await o.p.getByRole('checkbox').check(); await btn(o.p, 'Continue').click(); await o.p.getByText("Today's Daily Set").waitFor()
      await hash(o.p, 'settings'); const d = o.p.waitForEvent('download'); await btn(o.p, 'Download my data').click(); const f = JSON.parse(fs.readFileSync(await (await d).path(), 'utf8')); ok(f.username === n && f.events.length >= 1, 'download')
      await btn(o.p, 'Dark').isVisible(); await o.p.getByRole('radio', { name: 'Dark' }).click(); ok(await o.p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'theme'); await synced2(o.p); await o.p.reload(); await o.p.getByText('Signed in as').waitFor(); await o.p.waitForTimeout(300); ok(await o.p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'theme after a restart')
      await btn(o.p, 'Delete my account').click(); await o.p.locator('[name=current]').fill('new-password-1'); await o.p.getByRole('checkbox', { name: 'Yes, delete everything' }).check(); await o.p.locator('dialog .btn.danger').click(); await o.p.getByRole('tab', { name: 'Sign up' }).waitFor(); ok(!(await REST(n, 'new-password-1')), 'login still works'); await c.close(); await o.c.close()
    },
    'sections: a mix across sections, difficulty, and practice again': async () => {
      const { c, p } = await open(), n = 'sec_' + tag; await p.clock.install({ time: new Date(2027, 0, 5, 10) }); await signUp(p, n); await hash(p, 'sections/math'); await btn(p, /^Probability and Bayes/).click(); await p.getByRole('checkbox', { name: "Add Bayes' rule to the mix" }).check()
      await p.getByRole('tab', { name: 'AI' }).click(); await p.getByRole('checkbox', { name: 'Add Backpropagation to the mix' }).check(); await btn(p, 'Practice 2 picks').click(); await p.getByRole('radio', { name: 'Hard' }).click(); await p.getByRole('radio', { name: '5', exact: true }).click(); await p.locator('dialog').getByRole('button', { name: 'Start' }).click()
      const m = []; for (let i = 0; i < 5; i++) { m.push(await p.locator('.qmeta').innerText()); await answer(p); await nextBtn(p).click() } await p.getByText('Session done').waitFor(); ok(m.every(t => /Hard/.test(t)), m.join()); await hash(p, 'sections/python'); await btn(p, /^Practice again/).click(); await p.locator('.qs').waitFor()
      await btn(p, /Leave/).click(); await p.getByText('Do 10 questions').waitFor(); await c.close()
    },
  }
  const only = process.argv[2]
  await Promise.all(Object.entries(tests).filter(([n]) => !only || n.startsWith(only)).map(async ([n, f]) => { const t = Date.now(); try { await f(); console.log('ok    ' + n + ` (${((Date.now() - t) / 1000).toFixed(1)} s)`) } catch (e) { fails.push(n); for (const [i, x] of b.contexts().entries()) for (const g of x.pages()) if (process.env.SHOT) await g.screenshot({ path: `${process.env.SHOT}-${i}.png` }).catch(() => {}); console.log('FAIL  ' + n + '\n      ' + String(e.message).split('\n').slice(0, 8).join('\n      ')) } }))
  // Remove the test accounts.
  for (const n of accounts) { const t = await REST(n); if (t) await fetch(s.url + '/functions/v1/account', { method: 'POST', headers: { apikey: s.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', password: PW }) }) }
  await b.close(); s.stop(); console.log(fails.length ? 'Problems: ' + [...new Set(fails)].join('; ') : 'All browser checks passed.'); process.exit(fails.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
