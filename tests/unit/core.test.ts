import { afterAll, describe, expect, it } from 'vitest'
import { answersMatch, parseAnswer } from '../../src/core/frac'
import { addDays, dayIndex, isDay, localDay, msToMidnight, planDay } from '../../src/core/dates'
import { makePlan, UNLOCKED } from '../../src/core/plan'
import { INTERVALS, review, type Card } from '../../src/core/srs'
import { level, toNext, combine, hardDays, type LA } from '../../src/core/level'
import { SUBTOPICS, TOPICS, UNITS, SECTIONS } from '../../src/core/taxonomy'
import { SCHEDULE } from '../../src/config/schedule'
import { itemsBySub, ITEMS, itemById } from '../../src/content'
import { derive, dayRec, dueKeys, history } from '../../src/core/derive'
import { buildSet } from '../../src/core/daily'
import { arrange, buildMixed, nextPick, poolOf, reachable, scheduleRetry, subsOf, topicOf, type Session, type Slot } from '../../src/core/session'
import type { Ev } from '../../src/core/events'
import { answer, days, run, set, T, uid } from './helpers'

const TZ0 = process.env.TZ
afterAll(() => { process.env.TZ = TZ0 })

describe('fraction checking', () => {
  it('accepts equivalent forms', () => {
    for (const s of ['1/2', '0.5', '.5', '2/4', '-1/-2', '0.50', '5/10']) expect(answersMatch(s, 0.5), s).toBe(true)
    for (const s of ['-3', '-6/2', '-3.0', '3/-1']) expect(answersMatch(s, -3), s).toBe(true)
    expect(answersMatch('1/3', 1 / 3)).toBe(true)
    expect(answersMatch('0', 0)).toBe(true); expect(answersMatch('-0', 0)).toBe(true)
  })
  it('rejects wrong, rounded or broken input', () => {
    for (const s of ['1/3', '-0.5', '2', '', '-', '.', '/', '1/', '1/0', '1//2', '1/2/3', '1.2.3', '--1', '1-1']) expect(answersMatch(s, 0.5), s).toBe(false)
    expect(answersMatch('0.3', 1 / 3)).toBe(false)
    for (const s of ['', '-', '1/0', '1/', '.']) expect(parseAnswer(s), s).toBeNull()
  })
})

describe('plan day', () => {
  it('Day 1 is Nov 30, 2026', () => {
    expect(planDay('2026-11-30', '2026-11-30')).toBe(1)
    expect(planDay('2026-12-01', '2026-11-30')).toBe(2)
    expect(planDay('2027-02-03', '2026-11-30')).toBe(66)
    expect(planDay('2027-02-19', '2026-11-30')).toBe(82)
    expect(isDay('2027-02-30')).toBe(false)
  })
  it('daylight saving time cannot shift the day, in any zone', () => {
    for (const tz of ['America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Kolkata', 'Pacific/Auckland', 'America/Santiago', 'Pacific/Kiritimati']) {
      process.env.TZ = tz
      for (const [y, from, to] of [[2026, 0, 364], [2027, 0, 364]]) for (let i = from; i <= to; i++) for (const [h, m] of [[0, 0], [2, 30], [12, 0], [23, 59]]) {
        const d = new Date(y, 0, 1 + i, h, m)
        expect(localDay(d)).toBe(addDays(`${y}-01-01`, i))
        expect(planDay(localDay(d), `${y}-01-01`)).toBe(i + 1)
      }
    }
  })
  it('the next set comes at local midnight, on 23 and 25 hour days too', () => {
    process.env.TZ = 'America/New_York'
    const cases: [Date, number][] = [[new Date(2027, 2, 14, 0, 0), 23], [new Date(2026, 10, 1, 0, 0), 25], [new Date(2027, 0, 10, 0, 0), 24]]
    for (const [d, h] of cases) {
      expect(msToMidnight(d)).toBe(h * 3600e3)
      const before = new Date(d.getTime() + msToMidnight(d) - 1), after = new Date(d.getTime() + msToMidnight(d))
      expect(localDay(before)).toBe(localDay(d)); expect(localDay(after)).toBe(addDays(localDay(d), 1))
    }
  })
})

describe('topic unlocking', () => {
  it('follows the default plan', () => {
    const p = makePlan({}, '2026-12-01')
    expect(p.today).toBe(2); expect(p.opened).toEqual(['vectors'])
    for (const t of TOPICS) { const at = makePlan({}, addDays('2026-11-30', SCHEDULE[t.id] - 1)); expect(at.open(t.id)).toBe(true); expect(makePlan({}, addDays('2026-11-30', SCHEDULE[t.id] - 2)).open(t.id)).toBe(false) }
    expect(makePlan({}, '2027-02-03').opened.length).toBe(TOPICS.length)
  })
  it('own plan, unlock everything, early and later', () => {
    const own = makePlan({ plan: 'own', day1: '2027-01-10' }, '2027-01-12')
    expect(own.today).toBe(3); expect(own.opened.sort()).toEqual(['matmul', 'vectors']); expect(own.dateOf('vectors')).toBe('2027-01-11')
    expect(makePlan({ plan: 'all' }, '2020-01-01').opened.length).toBe(TOPICS.length)
    const p = makePlan({ 'topic:conv': UNLOCKED, 'topic:vectors': 40 }, '2026-12-29')
    expect(p.open('conv')).toBe(true); expect(p.open('vectors')).toBe(false)
    expect(makePlan({ plan: 'own', day1: 'junk' }, '2026-12-01').day1).toBe('2026-11-30')
  })
  it('every topic has a day in the schedule file', () => { expect(Object.keys(SCHEDULE).sort()).toEqual(TOPICS.map(t => t.id).sort()) })
})

describe('spaced repetition', () => {
  const ok = { ok: true, guess: false, help: false }
  it('waits 1, 3, 7, 14, then 30 days', () => {
    let c: Card | undefined, day = '2027-01-01'; const waits = []
    for (let i = 0; i < 7; i++) { c = review(c, day, ok); waits.push(dayIndex(c.due) - dayIndex(day)); day = c.due }
    expect(waits).toEqual([...INTERVALS, 30, 30])
  })
  it('wrong or guessed comes back the next day and starts over', () => {
    let c = review(undefined, '2027-01-01', ok); c = review(c, c.due, ok); c = review(c, c.due, ok)
    for (const a of [{ ...ok, ok: false }, { ...ok, guess: true }]) { const w = review(c, '2027-01-12', a); expect(w.due).toBe('2027-01-13'); expect(w.stage).toBe(0) }
  })
  it('a right answer before the due day does not push it further away', () => {
    const w = review(undefined, '2027-01-01', { ...ok, ok: false })
    expect(review(w, '2027-01-01', ok).due).toBe('2027-01-02')
  })
  it('right after opening help repeats the same wait', () => {
    const c = review(undefined, '2027-01-01', { ...ok, help: true }); expect(c.due).toBe('2027-01-02'); expect(c.stage).toBe(0)
  })
})

describe('level function', () => {
  const D = '2027-01-20'
  const mk = (n: number, f: (i: number) => Partial<LA> = () => ({})): LA[] => Array.from({ length: n }, (_, i) => ({ ok: true, guess: false, help: false, d: ((i % 3) + 1) as 1 | 2 | 3, day: addDays('2027-01-01', i), ...f(i) }))
  it('no answers: not started', () => expect(level([], D)).toMatchObject({ score: 0, band: 'Not started', n: 0 }))
  it('all right climbs to Mastered', () => {
    let last = 0
    for (let n = 1; n <= 20; n++) { const s = level(mk(n), D).score; expect(s).toBeGreaterThanOrEqual(last - 3); last = s }
    expect(level(mk(16), D).band).toBe('Mastered')
  })
  it('all wrong is 0', () => expect(level(mk(12, () => ({ ok: false })), D)).toMatchObject({ score: 0, band: 'Beginner' }))
  it('all guessed stays low', () => expect(level(mk(20, () => ({ guess: true })), D).score).toBeLessThan(40))
  it('help counts for less than clean answers and more than guesses', () => {
    const clean = level(mk(10), D).score, help = level(mk(10, () => ({ help: true })), D).score, guess = level(mk(10, () => ({ guess: true })), D).score
    expect(clean).toBeGreaterThan(help); expect(help).toBeGreaterThan(guess)
  })
  it('improving beats getting worse', () => expect(level(mk(12, i => ({ ok: i >= 6 })), D).score).toBeGreaterThan(level(mk(12, i => ({ ok: i < 6 })), D).score + 20))
  it('hard questions count more', () => {
    const a = mk(6, i => ({ d: i === 5 ? 3 : 1, ok: i === 5 })), b = mk(6, i => ({ d: 1, ok: i === 5 }))
    expect(level(a, D).score).toBeGreaterThan(level(b, D).score)
  })
  it('too few answers: still learning, never Mastered', () => {
    expect(level(mk(4), D).learning).toBe(true); expect(level(mk(5), D).learning).toBe(false)
    for (let n = 1; n < 8; n++) expect(level(mk(n, () => ({ d: 3 })), D).band).not.toBe('Mastered')
  })
  it('Mastered needs 2 right hard answers on different days', () => {
    expect(level(mk(40, () => ({ d: 1 })), D).score).toBeLessThanOrEqual(84)
    expect(level(mk(40, () => ({ d: 3, day: '2027-01-02' })), D).score).toBe(84)
    expect(level(mk(40, i => ({ d: 3, guess: i > 0 && i < 20, day: i < 39 ? '2027-01-02' : '2027-01-03' })), D).band).toBe('Mastered')
    expect(hardDays(mk(4, () => ({ d: 3, guess: true })))).toBe(0)
  })
  it('time alone never lowers it, but asks for a refresh', () => {
    const a = level(mk(9), '2027-01-10'), b = level(mk(9), '2027-03-30')
    expect(b.score).toBe(a.score); expect(a.refresh).toBe(false); expect(b.refresh).toBe(true)
  })
  it('a miss on a topic not reached yet changes nothing', () => {
    expect(level([...mk(6), { ok: false, guess: false, help: false, d: 3, day: D, fresh: true }], D).score).toBe(level(mk(6), D).score)
    expect(level([{ ok: false, guess: false, help: false, d: 3, day: D, fresh: true }], D).band).toBe('Not started')
  })
  it('says what is missing and parents average started parts', () => {
    expect(toNext(mk(2, () => ({ ok: false })), D)).toMatch(/to reach Developing/)
    expect(toNext(mk(12, () => ({ d: 1 })), D)).toMatch(/2 different days/)
    expect(toNext(mk(20), D)).toMatch(/top level/)
    const c = combine([level(mk(8), D), level([], D), level(mk(8, () => ({ ok: false })), D)])
    expect(c).toMatchObject({ started: 2, of: 3 }); expect(c.score).toBe(Math.round(level(mk(8), D).score / 2))
  })
  it('every subtopic appears, has questions and can reach Mastered with its own questions', () => {
    const x = derive([], D); for (const s of SUBTOPICS) expect(x.levels.has(s.id)).toBe(true)
    for (const s of SUBTOPICS) {
      const its = itemsBySub.get(s.id)!, evs: Ev[] = []
      for (let r = 0; r < 4; r++) its.forEach((i, k) => evs.push(answer(addDays('2027-01-01', r), i.id, {}, 100 + k)))
      expect(derive(evs, D).levels.get(s.id)!.band, s.id).toBe('Mastered')
    }
  })
})

describe('merging, resets and the Daily Set record', () => {
  const s1 = buildSet('2027-01-05'), D = '2027-01-08'
  it('two devices: same result in any order, nothing lost, nothing twice', () => {
    const a = [answer('2027-01-04', 'dot.1'), answer('2027-01-04', 'dot.2', { ok: false })], b = [answer('2027-01-04', 'dot.3'), answer('2027-01-05', 'norms.1')]
    const x = derive([...a, ...b, ...a], D), y = derive([...b.slice().reverse(), ...a, ...b], D)
    expect(x.answers.length).toBe(4); expect(y).toEqual(x)
  })
  it('same set finished on two devices: the one finished first counts', () => {
    const slow = run(s1, { run: 'A', min: 400, endMin: 900, right: 9 }), quick = run(s1, { run: 'B', min: 500, endMin: 600, right: 6 })
    for (const evs of [[...slow, ...quick], [...quick, ...slow]]) {
      const x = derive(evs, D), r = dayRec(x, '2027-01-05', D)
      expect(r.first!.run).toBe('B'); expect(r.first!.finish!.score).toBe(6); expect(r.redos.map(z => z.run)).toEqual(['A'])
      expect(x.answers.length).toBe(10)
    }
  })
  it('the same question answered on two devices in one run counts once, the earlier one', () => {
    const evs = run(s1, { run: 'A' }), dup = answer('2027-01-05', s1.main[0].key, { ok: false, src: 'daily', sess: 'A', i: 0 }, 1000)
    const x = derive([dup, ...evs], D); expect(x.answers.length).toBe(10); expect(x.runs.get('2027-01-05')!.first!.answers.get(0)!.ok).toBe(true)
  })
  it('redo keeps the original score and does not change levels', () => {
    const one = run(s1, { run: 'A', right: 5 }), redo = run(s1, { run: 'C', right: 10, redo: true, min: 700 })
    const x = derive([...one, ...redo], D), r = dayRec(x, '2027-01-05', D)
    expect(r.first!.finish!.score).toBe(5); expect(r.redos[0].finish!.score).toBe(10); expect([...x.levels]).toEqual([...derive(one, D).levels])
  })
  it('I guessed after answering marks the answer', () => {
    const a = answer('2027-01-04', 'dot.1'), m: Ev = { id: uid(), at: a.at + 5, day: a.day, kind: 'mark', p: { ref: a.id } }
    expect(derive([a, m], D).cards.get('dot.1')).toMatchObject({ stage: 0, due: '2027-01-05' })
  })
  it('a reset hides older progress, even if it arrives later, and keeps settings', () => {
    const old = answer('2027-01-04', 'dot.1'), late = answer('2027-01-03', 'dot.2'), now = answer('2027-01-07', 'dot.3')
    const x = derive([old, set('theme', 'dark', '2027-01-02'), { id: uid(), at: T('2027-01-06'), day: '2027-01-06', kind: 'reset', p: {} }, now, late], D)
    expect(x.answers.map(a => a.p.key)).toEqual(['dot.3']); expect(x.settings.theme).toBe('dark')
  })
  it('the newest setting wins', () => expect(derive([set('theme', 'dark', '2027-01-05'), set('theme', 'light', '2027-01-04')], D).settings.theme).toBe('dark'))
  it('streak counts only sets finished on their own day', () => {
    const evs = days('2027-01-04', '2027-01-07').flatMap(d => run(buildSet(d)))
    expect(derive(evs, '2027-01-07').streak).toBe(4)
    expect(derive(evs, '2027-01-08').streak).toBe(4) // today is still open
    expect(derive(evs, '2027-01-09').streak).toBe(0)
  })
  it('a missed set made up later: more mastery and reviews, same streak, labeled late', () => {
    const base = ['2027-01-04', '2027-01-06', '2027-01-07'].flatMap(d => run(buildSet(d))), made = run(s1, { day: '2027-01-07', min: 1100, right: 8 })
    const a = derive(base, '2027-01-07'), b = derive([...base, ...made], '2027-01-07')
    expect(a.streak).toBe(2); expect(b.streak).toBe(2); expect(b.onTime).toEqual(a.onTime)
    expect(b.answers.length).toBe(a.answers.length + 10); expect(b.cards.size).toBeGreaterThan(a.cards.size); expect([...b.levels]).not.toEqual([...a.levels])
    expect(dayRec(a, '2027-01-05', '2027-01-07').status).toBe('missed'); expect(dayRec(b, '2027-01-05', '2027-01-07').status).toBe('late')
  })
  it('crossing midnight finishes as the earlier day, without the streak', () => {
    const x = derive(run(s1, { min: 1435, endDay: '2027-01-06', endMin: 4 }), '2027-01-06')
    expect(dayRec(x, '2027-01-05', '2027-01-06').status).toBe('after'); expect(dayRec(x, '2027-01-06', '2027-01-06').status).toBe('open'); expect(x.streak).toBe(0)
  })
  it('history lists every date since launch, newest first, with saved questions', () => {
    const h = history(derive(run(s1, { finish: false }), D), D)
    expect(h[0].date).toBe(D); expect(h.at(-1)!.date).toBe('2026-12-29'); expect(h.length).toBe(11)
    expect(h.find(x => x.date === '2027-01-05')!.status).toBe('started'); expect(h.find(x => x.date === '2027-01-05')!.first!.set).toEqual(s1)
  })
})

describe('mixed sessions', () => {
  const check = (slots: Slot[], open: (t: string) => boolean, many: boolean) => {
    const t = slots.map(s => topicOf(s.key)); for (const x of t) expect(open(x)).toBe(true)
    if (many) for (let i = 2; i < t.length; i++) expect(t[i] === t[i - 1] && t[i] === t[i - 2], t.join()).toBe(false)
  }
  it('uses only open topics, has the asked length, no topic 3 times in a row', () => {
    for (const day of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-08', '2026-12-29', '2027-01-20', '2027-02-10']) for (const len of [5, 10, 20]) for (let k = 0; k < 6; k++) {
      const p = makePlan({}, day), hist = p.opened.slice(-3).flatMap(t => TOPICS.find(x => x.id === t)!.subs).flatMap(s => itemsBySub.get(s.id)!.slice(0, 4)).map(i => answer(addDays(day, -2), i.id, { ok: k % 2 === 0 }))
      const s = buildMixed(derive(k < 3 ? [] : hist, day), p, day, len, `m${k}`)
      expect(s.length, `${day} ${len}`).toBe(len); check(s, p.open, p.opened.length > 1)
      if (p.opened.length > 3) expect(new Set(s.map(x => x.key)).size).toBe(len)
    }
  })
  it('is mostly due reviews and weak topics', () => {
    const day = '2027-01-10', evs = ITEMS.filter(i => makePlan({}, day).open(topicOf(i.id))).slice(0, 80).map(i => answer('2027-01-05', i.id, { ok: false }))
    const x = derive(evs, day), s = buildMixed(x, makePlan({}, day), day, 10, 'z')
    expect(s.filter(q => q.why === 'review').length).toBe(5); expect(s.filter(q => q.why !== 'recent').length).toBeGreaterThanOrEqual(8)
  })
  it('is empty when nothing is open yet', () => expect(buildMixed(derive([], '2026-11-30'), makePlan({}, '2026-11-30'), '2026-11-30', 5, 'q')).toEqual([]))
  it('reviews of topics that are not open are not due', () => {
    const x = derive([answer('2026-12-28', 'convop.1', { ok: false })], '2026-12-29'), p = makePlan({}, '2026-12-29')
    expect(dueKeys(x, '2026-12-29', () => true)).toEqual(['convop.1']); expect(dueKeys(x, '2026-12-29', k => p.open(topicOf(k)))).toEqual([])
  })
  it('missed questions come back later in the session, once, with other numbers', () => {
    for (let k = 0; k < 40; k++) {
      const p = makePlan({}, k % 2 ? '2026-12-02' : '2027-01-10'), slots = buildMixed(derive([], '2027-01-10'), p, '2027-01-10', 5, `r${k}`)
      let s: Session = { id: `r${k}`, src: 'mixed', label: '', length: 5, slots, i: 0, results: [], startedAt: 0 }
      for (; s.i < s.slots.length; s = { ...s, i: s.i + 1 }) { const q = s.slots[s.i]; s = scheduleRetry(s, q.key); if (q.why !== 'retry') { const r = s.slots.findIndex(z => z.key === q.key && z.why === 'retry'); expect(r).toBeGreaterThan(s.i); expect(s.slots[r].seed).not.toBe(q.seed); if (s.i === 0) expect(r).toBeGreaterThanOrEqual(k % 2 ? 2 : 3) } }
      expect(s.slots.length).toBeLessThanOrEqual(15); check(s.slots, p.open, true)
    }
  })
  it('arrange keeps every question', () => { const s = ITEMS.slice(0, 30).map(i => ({ key: i.id, seed: '', why: 'recent' as const })); expect(arrange(s).map(x => x.key).sort()).toEqual(s.map(x => x.key).sort()) })
})

describe('sections', () => {
  const x = derive([], '2027-01-10')
  const start = (subs: string[], diff: 0 | 1 | 2 | 3): Session => ({ id: 'p' + subs[0] + diff, src: 'section', label: '', length: null, sel: { subs, diff, label: '' }, slots: [], i: 0, results: [], startedAt: 0 })
  it('every section, unit, topic, subtopic and difficulty gives only matching questions and is never empty', () => {
    for (const id of [...SECTIONS, ...UNITS, ...TOPICS, ...SUBTOPICS].map(z => z.id)) for (const d of [0, 1, 2, 3] as const) {
      const subs = subsOf(id); let s = start(subs, d); expect(subs.length, id).toBeGreaterThan(0)
      for (let k = 0; k < 8; k++) { const q = nextPick(s, x)!; expect(q, `${id} ${d}`).toBeTruthy(); const it = itemById.get(q.key)!; expect(subs).toContain(it.sub); if (d) expect(it.d).toBe(d); s = { ...s, slots: [...s.slots, q], i: k } }
    }
  })
  it('no repeats until the matches run out, then new numbers, then says so', () => {
    for (const [id, d] of [['dot', 0], ['cosine', 0], ['bayes', 2], ['sns', 0], ['cparam', 3]] as const) {
      let s = start(subsOf(id), d); const n = poolOf(s.sel!).length, gens = poolOf(s.sel!).filter(i => i.gen).length
      for (let k = 0; k < 2 * n; k++) s = { ...s, slots: [...s.slots, nextPick(s, x)!] }
      expect(new Set(s.slots.slice(0, n).map(q => q.key)).size).toBe(n); expect(s.slots.slice(0, n).some(q => q.again)).toBe(false)
      const second = s.slots.slice(n)
      expect(second.slice(0, gens).every(q => itemById.get(q.key)!.gen && !q.again)).toBe(true)
      expect(second.slice(gens).every(q => q.again)).toBe(true); expect(new Set(s.slots.map(q => q.seed)).size).toBe(2 * n)
    }
  })
  it('whole sections use reached topics only, with a switch, and never come out empty', () => {
    const p = makePlan({}, '2027-01-10')
    expect(reachable(['ai'], p, false).subs.every(s => p.open(TOPICS.find(t => t.subs.some(z => z.id === s))!.id))).toBe(true)
    expect(reachable(['ai'], p, true).subs.length).toBeGreaterThan(reachable(['ai'], p, false).subs.length)
    const early = reachable(['python'], makePlan({}, '2026-12-01'), false); expect(early.none).toBe(true); expect(early.subs.length).toBe(7)
  })
  it('extra practice never changes the Daily Set, its score or the streak, but counts for levels', () => {
    const base = run(buildSet('2027-01-09')), extra = Array.from({ length: 30 }, (_, i) => answer('2027-01-10', ITEMS[i * 3].id, { src: 'section', ok: i % 2 === 0 }))
    const a = derive(base, '2027-01-10'), b = derive([...base, ...extra], '2027-01-10')
    expect(b.streak).toBe(a.streak); expect(b.runs).toEqual(a.runs); expect(b.answers.length).toBe(a.answers.length + 30); expect([...b.levels]).not.toEqual([...a.levels])
  })
})
