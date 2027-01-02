import { describe, expect, it } from 'vitest'
import { GROUPS } from '../../src/content/groups'
import { addDays, type Day } from '../../src/core/dates'
import { derive } from '../../src/core/derive'
import type { Ev, FormulaP, Recall } from '../../src/core/events'
import { assigned, conceptById, correct, formulaState, full, isRight, minutes, newSession, problemOf, readLink, resumed, sigOf, wholeGroup, withoutLink, type Assign, type FSession, type Mode, type Plan } from '../../src/core/groups'
import { summary } from '../../src/core/plain'
import { answer, set, T, uid } from './helpers'

const D0 = '2027-01-04', D = (n: number) => addDays(D0, n)
/** One account: plays sessions by the same rules as the screens. */
class Player {
  evs: Ev[]
  constructor(start: number | null = 3) { this.evs = start === null ? [] : [set('formulaStart', start, '2027-01-01')] }
  state(day: Day) { const x = derive(this.evs, day); return formulaState(x.formula, x.settings, day) }
  add(day: Day, p: FormulaP, min: number) { this.evs.push({ id: uid(), at: T(day, min), day, kind: 'session', p }) }
  /** Plays a session. `miss` names the concepts to get wrong, `part` the ones recalled only partly. `stop` leaves after that many. */
  play(day: Day, mode: Mode, plan: Plan, o: { miss?: string[]; part?: string[]; stop?: number; min?: number; assign?: string } = {}): FSession {
    const s = newSession(this.state(day), day, uid(), mode, plan.group, plan.ids, plan.extra, o.assign)
    return this.go(day, s, o)
  }
  go(day: Day, s: FSession, o: { miss?: string[]; part?: string[]; stop?: number; min?: number } = {}): FSession {
    for (; s.i < (o.stop ?? s.slots.length); s.i++) {
      const slot = s.slots[s.i], p = problemOf(slot), ok = !o.miss?.includes(slot.c), recall: Recall = o.part?.includes(slot.c) ? 'part' : 'all'
      const f = { t: 'concept' as const, i: s.i, c: slot.c, recall, ok, v: slot.v, seed: slot.seed, sig: sigOf(p), given: p.a.map(x => String(ok ? x : x + 1)) }
      s.results.push(f); this.add(day, { src: 'formula', sess: s.id, label: slot.c, n: 1, right: correct(f) ? 1 : 0, ms: 1000, f }, (o.min ?? 600) + s.i)
    }
    if (s.i === s.slots.length) this.add(day, { src: 'formula', sess: s.id, label: 'Group', n: s.results.length, right: 0, ms: 1, f: { t: 'end', group: s.group, counts: s.counts, ...(s.assign ? { assign: s.assign } : {}) } }, (o.min ?? 600) + 50)
    return s
  }
  today(day: Day, o: Parameters<Player['play']>[3] = {}) { return this.play(day, 'today', this.state(day).next!, o) }
}
const G = (n: number) => GROUPS[n - 1].concepts.map(c => c.id)

describe('rotation', () => {
  it('asks for a starting group once, then goes 3, 1, 2, 3', () => {
    expect(new Player(null).state(D0)).toMatchObject({ ask: true, done: null })
    const p = new Player(3), got = []
    expect(p.state(D0).ask).toBe(false)
    for (let i = 0; i < 7; i++) got.push(p.today(D(i)).group)
    expect(got).toEqual([3, 1, 2, 3, 1, 2, 3])
  })
  it('a skipped day, or a week, never skips a group', () => {
    const p = new Player(3); p.today(D0); expect(p.state(D(1)).next!.group).toBe(1); expect(p.state(D(2)).next!.group).toBe(1); expect(p.state(D(9)).next!.group).toBe(1)
    expect(p.today(D(9)).group).toBe(1); expect(p.state(D(10)).next!.group).toBe(2)
  })
  it('moves on by finishing, not by the date: twice on one day gives two groups, and an unfinished one stays', () => {
    const p = new Player(3); p.today(D0); expect(p.today(D0, { min: 800 }).group).toBe(1)
    p.today(D(1), { stop: 2 }); expect(p.state(D(1)).next!.group).toBe(2); expect(p.state(D(2)).next!.group).toBe(2)
  })
  it('a picked group counts as doing that group. One concept, some concepts and a second round do not', () => {
    const p = new Player(3); p.play(D0, 'group', wholeGroup(p.state(D0), D0, 1)); expect(p.state(D(1)).next!.group).toBe(2)
    p.play(D(1), 'concept', { group: 3, ids: ['map'], extra: [] }); p.play(D(1), 'redo', { group: 3, ids: G(3), extra: [] }); expect(p.state(D(1)).next!.group).toBe(2); expect(p.state(D(1)).done!.group).toBe(1)
  })
})

describe('misses', () => {
  it('come back on the next day in another group, but not on the same day', () => {
    const p = new Player(3); p.today(D0, { miss: ['map'], part: ['binomial'] })
    expect(p.state(D0).next).toEqual({ group: 1, ids: G(1), extra: [] })
    expect(p.state(D(1)).next).toEqual({ group: 1, ids: G(1), extra: ['binomial', 'map'] })
    const s = p.today(D(1)); expect(s.slots.map(x => x.c)).toEqual([...G(1), 'binomial', 'map']); expect(s.slots.filter(x => x.extra).length).toBe(2)
    expect(p.state(D(2)).next!.extra).toEqual([])
  })
  it('wait through skipped days, come back again when missed again, and are not doubled in their own group', () => {
    const p = new Player(3); p.today(D0, { miss: ['map'] }); expect(p.state(D(5)).next!.extra).toEqual(['map'])
    p.today(D(5), { miss: ['map'] }); expect(p.state(D(6)).next!.extra).toEqual(['map'])
    expect(wholeGroup(p.state(D(6)), D(6), 3)).toEqual({ group: 3, ids: G(3), extra: [] })
  })
  it('a second round with new numbers on the same day does not take the miss away', () => {
    const p = new Player(3), s = p.today(D0, { miss: ['map'] }), again = p.play(D0, 'redo', { group: 3, ids: ['map'], extra: [] }, { min: 700 })
    expect(problemOf(again.slots[0]).q).not.toBe(problemOf(s.slots[2]).q); expect(p.state(D0).c.get('map')).toMatchObject({ missed: true, run: 0 }); expect(p.state(D(1)).next!.extra).toEqual(['map'])
  })
  it('a session that is continued on the next day picks up the misses of the day before', () => {
    const p = new Player(3), s = p.today(D0, { miss: ['variance'], stop: 2 }); expect(resumed(s, p.state(D0), D0)).toBe(s)
    const r = resumed(s, p.state(D(1)), D(1)); expect(r.slots.slice(r.i).map(x => x.c)).toEqual(['map', 'hoeffding', 'variance']); p.go(D(1), r)
    expect(p.state(D(1)).c.get('variance')).toMatchObject({ missed: false, run: 1 }); expect(p.state(D(2)).next).toMatchObject({ group: 1, extra: [] })
  })
  it('recalling only part, or nothing, is a miss even when the problem is right', () => {
    for (const r of ['part', 'blank'] as const) expect(correct({ recall: r, ok: true })).toBe(false)
    expect(correct({ recall: 'all', ok: false })).toBe(false); expect(correct({ recall: 'all', ok: true })).toBe(true)
  })
})

describe('mastery', () => {
  const one = (p: Player, day: Day, miss = false, min = 600) => p.play(day, 'concept', { group: 3, ids: ['map'], extra: [] }, { miss: miss ? ['map'] : [], min })
  const mark = (p: Player, day: Day) => p.state(day).c.get('map')!.mark
  it('needs 3 different days in a row, counting only days it came up', () => {
    const p = new Player(3); expect(mark(p, D0)).toBe('New')
    one(p, D0); one(p, D0, false, 700); one(p, D0, false, 800); expect(mark(p, D0)).toBe('Learning')
    one(p, D(4)); expect(mark(p, D(4))).toBe('Learning'); one(p, D(11)); expect(mark(p, D(11))).toBe('Mastered')
  })
  it('a miss on one of the days starts the count again, in either order on that day', () => {
    for (const first of [true, false]) { const p = new Player(3); one(p, D0); one(p, D(1)); one(p, D(2), first); one(p, D(2), !first, 700); expect(mark(p, D(2))).toBe('Learning'); one(p, D(3)); one(p, D(4)); expect(mark(p, D(4))).toBe('Learning'); one(p, D(5)); expect(mark(p, D(5))).toBe('Mastered') }
  })
  it('then it comes up about once a week, and one miss puts it back', () => {
    const p = new Player(3); for (const i of [0, 1, 2]) one(p, D(i))
    expect(p.state(D(3)).next!.ids).toEqual(['variance', 'binomial', 'hoeffding']); expect(p.state(D(7)).next!.ids).not.toContain('map'); expect(p.state(D(8)).next!.ids).toContain('map')
    one(p, D(8)); expect(mark(p, D(8))).toBe('Mastered'); expect(p.state(D(10)).next!.ids).not.toContain('map')
    one(p, D(14), true); expect(mark(p, D(14))).toBe('Learning'); expect(p.state(D(15)).next!.ids).toContain('map')
  })
  it('a fully mastered group is skipped until something in it is due, and with nothing due there is no suggestion', () => {
    const p = new Player(1); for (const i of [0, 1, 2]) p.play(D(i), 'group', wholeGroup(p.state(D(i)), D(i), 2))
    p.play(D(2), 'group', wholeGroup(p.state(D(2)), D(2), 1), { min: 800 }); expect(p.state(D(3)).next!.group).toBe(3)
    expect(p.state(D(8)).next!.group).toBe(2)
    const q = new Player(1); for (const i of [0, 1, 2]) for (const n of [1, 2, 3]) q.play(D(i), 'group', wholeGroup(q.state(D(i)), D(i), n), { min: 600 + 100 * n })
    expect(q.state(D(3))).toMatchObject({ next: null, nextDue: D(8) }); expect(q.state(D(8)).next).toMatchObject({ group: 1, ids: G(1) })
  })
  it('over 60 days with every answer right, a mastered concept shows up every 5 to 10 days', () => {
    const p = new Player(3), seen = new Map<string, number[]>()
    for (let i = 0; i < 60; i++) if (p.state(D(i)).next) for (const s of p.today(D(i)).slots) seen.set(s.c, [...(seen.get(s.c) ?? []), i])
    for (const [c, l] of seen) for (let k = 3; k < l.length; k++) { expect(l[k] - l[k - 1], c).toBeGreaterThanOrEqual(6); expect(l[k] - l[k - 1], c).toBeLessThanOrEqual(10) }
  })
})

describe('new numbers', () => {
  it('a problem is never one of the last 6 on that concept, and the kinds take turns', () => {
    const p = new Player(3), sigs = new Map<string, number[]>(), kinds = new Map<string, number[]>()
    for (let i = 0; i < 45; i++) for (const s of p.play(D(i), 'group', wholeGroup(p.state(D(i)), D(i), (i % 3) + 1)).results) {
      expect((sigs.get(s.c) ?? []).slice(-6), s.c).not.toContain(s.sig); sigs.set(s.c, [...(sigs.get(s.c) ?? []), s.sig]); kinds.set(s.c, [...(kinds.get(s.c) ?? []), s.v])
    }
    expect(kinds.get('matgrad')!.slice(0, 6)).toEqual([0, 1, 2, 0, 1, 2]); expect(kinds.get('lagrange')!.slice(0, 4)).toEqual([0, 1, 0, 1]); expect(kinds.get('jacobian')!.slice(0, 4)).toEqual([0, 1, 0, 1])
  })
  it('a missed kind is asked again until it is right', () => { const p = new Player(2); p.today(D0, { miss: ['matgrad'] }); expect(p.state(D(1)).c.get('matgrad')!.v).toBe(0); p.today(D(1)); expect(p.state(D(2)).c.get('matgrad')!.v).toBe(1) })
  it('takes equal forms and refuses half filled answers', () => {
    const p = { q: '', boxes: { t: 'vec' as const, n: 2 }, a: [0.5, -1.5], next: () => '', sol: [] }
    for (const g of [['1/2', '-3/2'], ['0.5', '-1.5'], ['.50', '-6/4']]) expect(isRight(p, g)).toBe(true)
    expect(isRight(p, ['-1.5', '0.5'])).toBe(false); expect(full(p, ['1/2', ''])).toBe(false); expect(full(p, ['1/2', '-'])).toBe(false); expect(isRight(p, ['1/2'])).toBe(false)
  })
})

describe('syncing', () => {
  it('the same steps twice, or in any order, give the same result', () => {
    const p = new Player(3); p.today(D0, { miss: ['map'] }); p.today(D(1)); p.today(D(2), { part: ['posdef'] })
    const x = (e: Ev[]) => { const d = derive(e, D(3)); return formulaState(d.formula, d.settings, D(3)) }, want = x(p.evs)
    expect(x([...p.evs, ...p.evs])).toEqual(want); expect(x([...p.evs].reverse())).toEqual(want)
    // Saved twice under new ids, for example from two tabs with the same session open.
    expect(x([...p.evs, ...p.evs.map(e => ({ ...e, id: uid(), at: e.at + 5 }))])).toEqual(want)
  })
  it('a reset clears it and keeps the starting group', () => {
    const p = new Player(2); p.today(D0); p.evs.push({ id: uid(), at: T(D0, 1000), day: D0, kind: 'reset', p: {} })
    expect(p.state(D(1))).toMatchObject({ ask: false, done: null, next: { group: 2 } }); expect(p.state(D(1)).c.get('matgrad')!.mark).toBe('New')
  })
  it('leaves levels, streak, answers, reviews and sessions alone', () => {
    const old = [answer(D0, 'dot.1'), answer(D0, 'dot.2', { ok: false })], p = new Player(3); p.today(D0); p.today(D(1))
    const a = derive(old, D(1)), b = derive([...old, ...p.evs], D(1))
    for (const k of ['answers', 'bySub', 'cards', 'levels', 'agg', 'runs', 'sessions', 'streak', 'onTime'] as const) expect(b[k], k).toEqual(a[k])
  })
})

describe('assignment links', () => {
  it('reads groups and concepts and ignores what does not exist', () => {
    expect(readLink('?group=3')).toEqual({ group: 3, concepts: null }); expect(readLink('?group=2&concepts=1,3')).toEqual({ group: 2, concepts: [1, 3] }); expect(readLink('?group=2&concepts=1%2C3')).toEqual({ group: 2, concepts: [1, 3] })
    expect(readLink('?group=2&concepts=3,9,x,3,-1,0')).toEqual({ group: 2, concepts: [3] })
    for (const s of ['?group=9', '?group=', '?group=abc', '?group=1.5', '?group=-1', '?concepts=1', '?group=2&concepts=7,8', '?group=2&concepts=', '?group=<b>']) expect(readLink(s), s).toBe('bad')
    for (const s of ['', '?', '?utm_source=x']) expect(readLink(s)).toBeNull()
    expect(withoutLink('?group=3&a=1&concepts=2')).toBe('?a=1'); expect(withoutLink('?group=3')).toBe('')
  })
  it('replaces the suggestion for that day until it is done, and moves the rotation only for a whole group', () => {
    const p = new Player(3), t = (key: string, group: number, concepts: number[] | null, day: Day): Assign => ({ key, group, concepts, day })
    const a = t('k1', 2, [1, 3], D0); p.evs.push(set('formulaAssign', a, D0)); expect(p.state(D0).assign).toEqual(a); expect(p.state(D(1)).assign).toBeNull()
    expect(assigned(p.state(D0), D0, a)).toEqual({ group: 2, ids: ['matgrad', 'logistic'], extra: [] })
    p.play(D0, 'assign', assigned(p.state(D0), D0, a), { assign: 'k1' }); expect(p.state(D0).assign).toBeNull(); expect(p.state(D0).next!.group).toBe(3)
    const b = t('k2', 2, null, D(1)); p.evs.push(set('formulaAssign', b, D(1))); p.play(D(1), 'assign', assigned(p.state(D(1)), D(1), b), { assign: 'k2' }); expect(p.state(D(2)).next!.group).toBe(3); expect(p.state(D(2)).done!.group).toBe(2)
  })
})

it('the summary for Claude has the date, group, ratings, missed problems with answers, and the next group', () => {
  const p = new Player(3), s = p.today(D0, { miss: ['map'], part: ['binomial'] }), t = summary(s, p.state(D0))
  expect(t).toMatch(/^USAAIO Formula Groups, Jan 4, 2027\nGroup 3\n/); expect(t).toMatch(/Binomial probability of exactly k successes\n {3}Recall: Missed part\n {3}Problem: right on the first try/)
  expect(t).toMatch(/MAP estimate for a coin with a Beta\(a, b\) prior\n {3}Recall: Got all of it\n {3}Problem: missed\n {3}Question: A coin has a Beta\(\d, \d\) prior .*\n {3}My answer: [\d./]+/); expect(t).toMatch(/\nNext: Group 1$/); expect(t.match(/Question:/g)!.length).toBe(1); expect(t).not.toMatch(/[\\${}–—]/)
  expect(minutes(4)).toBe('about 10 minutes'); expect(conceptById.size).toBe(12)
})
