import { afterAll, describe, expect, it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { LAUNCH_DATE, EXAM_DATE } from '../../src/config/app'
import { itemById } from '../../src/content'
import { buildSet, keysFor, lock, type Lock } from '../../src/core/daily'
import { addDays, localDay } from '../../src/core/dates'
import { hash32 } from '../../src/core/rng'
import { makePlan } from '../../src/core/plan'
import { topicOf } from '../../src/core/session'
import { days } from './helpers'

const LAST = addDays(EXAM_DATE, 60), all = days(LAUNCH_DATE, LAST)
const fingerprint = (d: string) => hash32(JSON.stringify(buildSet(d)))

if (process.env.FREEZE) it('freeze', () => {
  // Keeps every set up to tomorrow exactly as published and works out later ones again with the new content.
  const today = process.env.FREEZE === '1' ? localDay() : process.env.FREEZE!, keep = addDays(today, 1), next: Lock = { version: lock.version, sets: {} }
  for (const [d, e] of Object.entries(lock.sets)) if (d <= keep) next.sets[d] = e
  const same = (l: Lock) => all.filter(d => d > keep).every(d => !lock.sets[d] || keysFor(d, l).k.join() === lock.sets[d].k.join())
  if (Object.keys(lock.sets).length && !same(next)) next.version++
  for (const d of all) next.sets[d] ??= keysFor(d, next)
  writeFileSync('src/content/daily-lock.json', `{\n  "version": ${next.version},\n  "sets": {\n${Object.keys(next.sets).sort().map(d => `    "${d}": ${JSON.stringify(next.sets[d])}`).join(',\n')}\n  }\n}\n`)
  console.log(`Daily Sets locked through ${LAST}, version ${next.version}`)
}, 60000)
else describe('Daily Set', () => {
  const TZ0 = process.env.TZ
  afterAll(() => { process.env.TZ = TZ0 })
  it('every date from launch through the exam and beyond has a valid set', () => {
    for (const d of all) {
      const s = buildSet(d), keys = [...s.main, ...s.bonus].map(q => q.key), plan = makePlan({}, d)
      expect(s.main.length, d).toBe(10); expect(s.bonus.length, d).toBe(5); expect(new Set(keys).size, d).toBe(15)
      const n = new Map<string, number>()
      for (const k of keys) { const t = topicOf(k); n.set(t, (n.get(t) ?? 0) + 1); expect(plan.open(t), `${d} ${t}`).toBe(true) }
      expect(Math.max(...n.values()), d).toBeLessThanOrEqual(2)
      for (let i = 1; i <= 7; i++) { const p = addDays(d, -i); if (p >= LAUNCH_DATE) for (const k of keysFor(p).k) expect(keys, `${d} repeats ${k} from ${p}`).not.toContain(k) }
      expect(new Set(s.main.map(q => q.d)), d).toEqual(new Set([1, 2, 3]))
    }
  })
  it('mixes recent and older topics', () => {
    for (const d of days(LAUNCH_DATE, '2027-02-03')) { const newest = new Set(makePlan({}, d).opened.slice(0, 10)), t = buildSet(d).main.map(q => topicOf(q.key)); expect(t.some(x => newest.has(x)), d).toBe(true); expect(t.some(x => !newest.has(x)), d).toBe(true) }
  })
  it('is the same for everyone: rebuilt sets are identical, and later sets do not depend on what was opened before', () => {
    const one = all.map(fingerprint), two = all.slice().reverse().map(fingerprint).reverse()
    expect(two).toEqual(one); expect(new Set(one).size).toBe(all.length)
  })
  it('a past date opens the set it showed on its own day', () => { const then = buildSet('2027-01-03'); buildSet('2027-02-19'); expect(buildSet('2027-01-03')).toEqual(then) })
  it('changes at local midnight, on daylight saving days too', () => {
    process.env.TZ = 'America/New_York'
    for (const [y, m, d] of [[2027, 0, 5], [2027, 2, 14], [2027, 2, 15]]) {
      const before = localDay(new Date(y, m, d, 23, 59, 59)), after = localDay(new Date(y, m, d + 1, 0, 0, 0))
      expect(after).toBe(addDays(before, 1)); expect(fingerprint(after)).not.toBe(fingerprint(before)); expect(fingerprint(localDay(new Date(y, m, d, 0, 0, 0)))).toBe(fingerprint(before))
    }
  })
  it('published sets still have all their questions', () => {
    for (const [d, e] of Object.entries(lock.sets)) for (const k of e.k) expect(itemById.has(k), `${d} needs ${k}. Use off: true instead of deleting it.`).toBe(true)
  })
  it('the lock file is up to date. If this fails after you changed questions or the schedule, run: npm run freeze', () => {
    const dates = Object.keys(lock.sets).sort(), v = lock.version, from = dates.find(d => lock.sets[d].v === v)!
    const kept: Lock = { version: v, sets: Object.fromEntries(dates.filter(d => d < from).map(d => [d, lock.sets[d]])) }
    for (const d of dates.filter(x => x >= from && x > addDays(LAUNCH_DATE, 7)).slice(-60)) expect(keysFor(d, { ...kept, sets: { ...kept.sets, ...Object.fromEntries(dates.filter(z => z < d).map(z => [z, lock.sets[z]])) } }).k, d).toEqual(lock.sets[d].k)
  })
})
