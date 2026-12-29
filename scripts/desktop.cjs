// Checks the computer layout: nothing cut off at three window sizes, and a whole session by keyboard. Screenshots go to screenshots/desktop. Run: npm run desktop
const { chromium, serve, layout, root } = require('./lib-e2e.cjs'); const path = require('path'); const fs = require('fs')
const out = path.join(root, 'screenshots/desktop'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })
const PW = 'correct-horse-9'
;(async () => {
  const s = await serve(4187), b = await chromium.launch(), problems = []
  await Promise.all([[1440, 900, 'light'], [1024, 768, 'dark'], [932, 430, 'light']].map(async ([w, h, theme]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, locale: 'en-US', serviceWorkers: 'block' }), p = await c.newPage(); p.setDefaultTimeout(10000); let n = 0; const tag = `${w}`, name = 'desk_' + Math.random().toString(36).slice(2, 9)
    try {
      p.on('pageerror', e => problems.push(tag + ' error: ' + e.message)); await p.clock.install({ time: new Date(2027, 0, 14, 18) })
      const shot = async l => { await p.waitForTimeout(100); for (const x of await layout(p)) problems.push(`${tag} ${l}: ${x}`); await p.screenshot({ path: path.join(out, `${tag}-${String(++n).padStart(2, '0')}-${l}.png`) }) }
      const to = async x => { await p.evaluate(y => { location.hash = '#/' + y }, x); await p.waitForTimeout(120) }
      await p.goto(s.site); await shot('signup'); await p.getByLabel('Username').fill(name); await p.locator('[name=password]').fill(PW); await p.keyboard.press('Enter')
      await p.getByRole('checkbox').check(); await shot('code'); await p.getByRole('button', { name: 'Continue' }).click(); await p.getByRole('button', { name: 'Continue' }).click(); await p.getByText("Today's Daily Set").waitFor(); await shot('home')
      // Keyboard only: pick, check, next, until the session ends or every question type was seen.
      const seen = new Set()
      const keys = async (max, all) => {
        for (let i = 0; i < max; i++) {
          await p.locator('.qs').waitFor(); const t = await p.locator('.pad').count() ? 'number' : await p.locator('.opts [aria-pressed]').count() ? 'order' : await p.locator('[aria-label=Lines]').count() ? 'spot' : await p.locator('.opts.two').count() ? 'truefalse' : 'choice', fresh = !seen.has(t); seen.add(t)
          if (seen.size === 1 && fresh) { await p.keyboard.press('h'); await p.locator('.hint').waitFor(); await p.keyboard.press('e'); await p.locator('dialog[open]').waitFor(); await shot('example'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !document.querySelector('dialog[open]')) }
          if (t === 'number') await p.keyboard.type('-3/4'); else if (t === 'order') { const k = await p.locator('.opt').count(); for (let j = 1; j <= k; j++) await p.keyboard.press(String(j)) } else await p.keyboard.press(t === 'truefalse' ? 't' : t === 'spot' ? '2' : 'b')
          if (fresh) await shot('q-' + t); await p.keyboard.press('Enter'); await p.locator('.fb').waitFor(); if (fresh) await shot('q-' + t + '-done')
          if (all && seen.size === 5) return p.getByRole('button', { name: 'Finish' }).click()
          const last = /result/i.test(await p.locator('.dock .primary').innerText()); await p.keyboard.press('Enter'); if (last) return
        }
      }
      await p.getByRole('radio', { name: '5', exact: true }).click(); await p.getByRole('button', { name: 'Start', exact: true }).click(); await keys(20)
      await p.getByText('Session done').waitFor(); await to('sections/ai'); await p.getByRole('button', { name: 'Practice', exact: true }).first().click(); await p.getByRole('radio', { name: 'Keep going until I stop' }).click(); await p.locator('dialog .btn.big').click(); await keys(90, true)
      if (seen.size < 5) problems.push(tag + ' types seen: ' + [...seen])
      await p.getByText('Session done').waitFor(); await shot('done')
      for (const [x, l] of [['daily/2027-01-14', 'daily'], ['history', 'history'], ['sections/math', 'sections'], ['skills', 'skills'], ['skills/dot', 'skill'], ['formulas', 'formulas'], ['stats', 'stats'], ['settings', 'settings'], ['privacy', 'privacy']]) { await to(x); await shot(l) }
      await to('sections/math'); await p.getByRole('button', { name: 'Practice', exact: true }).first().click(); await shot('setup'); await p.keyboard.press('Escape')
      await to(''); await p.getByRole('button', { name: 'Start', exact: true }).click(); await p.getByRole('button', { name: /Leave/ }).click(); await p.getByText('Session in progress').waitFor(); await shot('home-resume')
    } catch (e) { problems.push(tag + ' ' + e.message.split('\n').slice(0, 4).join(' ')); await p.screenshot({ path: path.join(out, tag + '-FAIL.png') }) }
    const t = (await (await fetch(s.url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: s.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: name + '@users.usaaio-pocket.invalid', password: PW }) })).json()).access_token
    if (t) await fetch(s.url + '/functions/v1/account', { method: 'POST', headers: { apikey: s.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete', password: PW }) })
  }))
  await b.close(); s.stop(); console.log(problems.length ? [...new Set(problems)].join('\n') : 'Desktop layout and keyboard work.'); process.exit(problems.length ? 1 : 0)
})().catch(e => { console.error(e); process.exit(1) })
