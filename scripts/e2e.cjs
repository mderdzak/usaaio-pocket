// Real browser checks of the production build: accounts, offline practice, syncing, midnight, and two people on one phone. Run: npm run test:e2e
const { chromium, serve, phone, root } = require('./lib-e2e.cjs'); const fs = require('fs')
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

  // Formula Groups: the right answers come from the app's own generators, which tests/unit/groups-problems.test.ts checks separately.
  const vite = await require('vite').createServer({ root, configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' }), { problemOf } = await vite.ssrLoadModule('/src/core/groups.ts')
  const openF = p => p.evaluate(async () => { const n = (await indexedDB.databases()).find(d => d.name.startsWith('usaaio-')).name, w = r => new Promise((a, b) => { r.onsuccess = () => a(r.result); r.onerror = b }), d = await w(indexedDB.open(n)), v = await w(d.transaction('kv').objectStore('kv').get('formula')); d.close(); return v })
  const fill = async (p, wrong) => {
    const f = await openF(p), pr = problemOf(f.slots[f.i]), txt = x => { for (let d = 1; d < 400; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9) return d === 1 ? String(n) : `${n}/${d}` } }
    for (let i = 0; i < pr.a.length; i++) {
      if (pr.boxes.t === 'yesno') { await p.getByRole('radiogroup', { name: `Matrix ${i + 1}` }).getByRole('radio', { name: (pr.a[i] === 1) !== !!wrong ? 'Yes' : 'No' }).click(); continue }
      await p.locator('.box').nth(i).click(); while (await p.locator('.box').nth(i).locator('.typed').count()) await p.getByRole('button', { name: 'Delete' }).click()
      const t = txt(pr.a[i] + (wrong ? 1 : 0)); for (const c of t) await p.locator('.pad').getByRole('button', { name: { '-': 'Minus sign', '/': 'Fraction bar', '.': 'Decimal point' }[c] ?? c, exact: true }).click()
    }
    return pr
  }
  const concept = async (p, { recall = 'Got all of it', wrong = false } = {}) => {
    await p.getByText('Say or picture the whole formula.').waitFor(); ok(!(await p.locator('.formula, .opt, .card').count()), 'something besides the name is shown before recalling'); await btn(p, 'Reveal').click()
    await p.locator('.card.formula .tex-block').first().waitFor(); await p.getByText(/^Usual mistakes?$/).waitFor(); await btn(p, recall).click()
    await p.locator('.prompt').waitFor(); ok(!(await p.locator('.card.formula').count()), 'the formula is visible during the problem')
    const pr = await fill(p, wrong); await btn(p, 'Check').click()
    if (wrong) { await p.getByText('What to do next:').waitFor(); ok(!(await btn(p, 'Full solution').count()), 'solution offered too early'); await fill(p, false); await btn(p, 'Try again').click(); await p.getByText('The first try counts').waitFor(); await btn(p, 'Full solution').click(); await p.locator('.fb .steps li').first().waitFor() }
    await p.locator('.fb').waitFor(); await nextBtn(p).last().click(); return pr
  }
  const card = p => p.locator('.card.fg')

  const tests = {
    'formula groups: first choice, a full session offline, second round, copy, next day, sync': async () => {
      const { c, p } = await open(), n = 'fg_' + tag; await p.clock.install({ time: new Date(2027, 0, 14, 10) }); await signUp(p, n); await synced(p); await swReady(p)
      ok(/Choose a group/.test(await card(p).innerText()), 'did not ask for the first group'); await btn(p, 'Choose a group').click(); await p.getByText('Which group do you want to start with?').waitFor(); await p.getByRole('button', { name: 'Group 3', exact: true }).click(); await p.getByText("Today's group: Group 3").waitFor()
      await c.setOffline(true); await p.reload(); await hash(p, ''); ok(/Group 3[\s\S]*about 10 minutes/.test(await card(p).innerText()), 'home card'); await card(p).getByRole('button', { name: 'Start' }).click()
      await concept(p); await concept(p, { recall: 'Missed part' })
      // Closed in the middle of a problem: it goes on there, and the formula stays hidden.
      await btn(p, 'Reveal').click(); await btn(p, 'Got all of it').click(); await fill(p, true); await btn(p, 'Check').click(); await p.getByText('What to do next:').waitFor(); await p.reload(); await p.getByText('What to do next:').waitFor(); await fill(p, false); await btn(p, 'Try again').click(); await p.getByText('The first try counts').waitFor(); await nextBtn(p).last().click()
      await concept(p); await p.getByText('Session done').waitFor(); ok(/^2\s*of 4/.test(await p.locator('.hero').innerText()), 'score ' + await p.locator('.hero').innerText()); await p.getByText('Next: Group 1.').waitFor()
      await btn(p, 'Copy for Claude').click(); await p.getByText('Copied').waitFor(); const t = await p.evaluate(() => navigator.clipboard.readText())
      ok(/^USAAIO Formula Groups, Jan 14, 2027\nGroup 3\n/.test(t) && /Recall: Missed part/.test(t) && /Problem: missed\n {3}Question: .+\n {3}My answer: .+/.test(t) && /Next: Group 1$/.test(t) && !t.includes(n), 'copied text:\n' + t)
      await btn(p, /^Redo the missed ones/).click(); await concept(p); await concept(p); await p.getByText('Session done').waitFor(); await btn(p, 'Done').click(); ok(/Group 3 is done for today/.test(await card(p).innerText()), 'not done'); ok((await rows(n)).every(e => e.kind !== 'session'), 'reached the server while offline')
      await c.setOffline(false); await synced(p); await hash(p, 'settings'); await btn(p, 'Sync now').click().catch(() => {}); const got = (await rows(n)).filter(e => e.p.src === 'formula'); ok(got.length === 8, 'saved steps: ' + got.length); ok(got.filter(e => e.p.f.t === 'end' && e.p.f.counts).length === 1, 'group counted twice')
      // The next day, on another phone: group 1 with both misses, and nothing else changed.
      const two = await open(); await two.p.clock.install({ time: new Date(2027, 0, 15, 9) }); await logIn(two.p, n); await card(two.p).getByText("Today's group: Group 1").waitFor(); ok(/with 2 missed last time/.test(await card(two.p).innerText()), await card(two.p).innerText())
      await hash(two.p, 'stats'); await two.p.getByText('Answer a few questions').waitFor(); ok(!(await two.p.getByText('Recent sessions').count()), 'shows up in the stats'); await c.close(); await two.c.close()
    },
    'formula groups: assignment links, logged out, offline, invalid, and a link during a session': async () => {
      const { c, p } = await open(), n = 'fl_' + tag; await p.clock.install({ time: new Date(2027, 0, 14, 10) }); await signUp(p, n); await synced(p); await swReady(p)
      const at = q => p.goto(s.site + q), slots = async () => { await p.getByText('Say or picture the whole formula.').waitFor(); return (await openF(p)).slots.map(x => x.c).join() }
      await at('?group=3'); ok(await slots() === 'variance,binomial,map,hoeffding', 'group 3'); ok(!/group=/.test(p.url()), 'link still in the address: ' + p.url())
      await c.setOffline(true); await at('?group=2&concepts=1,3'); ok(await slots() === 'matgrad,logistic', 'concepts 1 and 3 offline'); await concept(p)
      // A session with a saved answer is open: the link shows both and throws nothing away.
      await at('?group=1'); await p.getByText('Assigned for today: Group 1').waitFor(); await p.getByText('1 of 2 done').waitFor(); await btn(p, 'Continue').click(); await concept(p); await p.getByText('Session done').waitFor(); await btn(p, 'Done').click()
      await card(p).getByText('Assigned for today: Group 1').waitFor(); await card(p).getByRole('button', { name: 'Start' }).click(); for (let i = 0; i < 4; i++) await concept(p); await p.getByText('Next: Group 2.').waitFor(); await btn(p, 'Done').click()
      for (const q of ['?group=9', '?group=abc', '?group=2&concepts=7', '?concepts=1']) { await at(q); await p.getByRole('heading', { name: 'Formula Groups' }).waitFor(); await p.getByRole('heading', { name: 'Group 3' }).waitFor(); ok(!/group=|concepts=/.test(p.url()), q + ' stays in the address') }
      await at('?group=2&concepts=4,9,x'); ok(await slots() === 'posdef', 'bad values left out'); await c.setOffline(false); await hash(p, ''); await synced(p); await c.close()
      const o = await open(); await o.p.clock.install({ time: new Date(2027, 0, 20, 10) }); await o.p.goto(s.site + '?group=2&concepts=1,3'); await o.p.getByRole('tab', { name: 'Log in' }).click(); await o.p.getByLabel('Username').fill(n); await o.p.locator('[name=password]').fill(PW); await o.p.locator('form .btn.primary').click(); await o.p.getByText('Say or picture the whole formula.').waitFor(); ok((await openF(o.p)).slots.length === 2, 'assignment after logging in'); await o.c.close()
    },
    'formula groups: one concept by hand, a wrong second try, and an open practice session stays': async () => {
      const { c, p } = await open(), n = 'fo_' + tag; await p.clock.install({ time: new Date(2027, 0, 14, 10) }); await signUp(p, n, /Unlock/); await btn(p, 'Start').click(); await answer(p); await btn(p, /Leave/).click(); await hash(p, 'groups')
      ok(await p.locator('.mark-new').count() === 12, 'marks'); await btn(p, /^Practice MAP estimate/).click(); await btn(p, 'Reveal').click(); await btn(p, 'Blank').click(); await fill(p, true); await btn(p, 'Check').click(); await p.getByText('What to do next:').waitFor(); ok(await btn(p, 'Try again').isDisabled(), 'the same answer can be sent twice')
      await p.locator('.pad').getByRole('button', { name: '9', exact: true }).click(); await btn(p, 'Try again').click(); await p.getByText('Still not right').waitFor(); ok(!(await p.locator('.fb .steps').count()), 'solution shown before asking'); await btn(p, 'Full solution').click(); await p.locator('.fb .steps').waitFor(); await btn(p, 'See results').click(); await btn(p, 'Done').click()
      await p.getByText('Session in progress').waitFor(); await hash(p, 'groups'); ok(await p.locator('.mark-learning').count() === 1, 'not marked as learning'); ok(/Last practiced Jan 14/.test(await p.locator('main').innerText()), 'no date'); await p.getByText('Which group do you want to start with?').waitFor(); await c.close()
    },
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
  await vite.close(); await b.close(); s.stop(); console.log(fails.length ? 'Problems: ' + [...new Set(fails)].join('; ') : 'All browser checks passed.'); process.exit(fails.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
