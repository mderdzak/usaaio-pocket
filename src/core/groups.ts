import { GROUPS, type Concept, type Group } from '../content/groups'
import { MAKERS, VARIANTS, type Problem } from '../content/group-problems'
import { addDays, diffDays, type Day } from './dates'
import type { ConceptF, EndF, FormulaP, Recall } from './events'
import { answersMatch, parseAnswer } from './frac'
import { hash32, Rng } from './rng'

/** Right on this many different days in a row makes a concept mastered. */
export const MASTER_DAYS = 3
/** A mastered concept comes back after this many days. Groups take turns, so 6 lands closest to once a week. */
export const MASTERED_GAP = 6
/** New problems differ from this many of the last ones on the same concept. */
export const NO_REPEAT = 6

export const conceptById = new Map<string, Concept>(GROUPS.flatMap(g => g.concepts.map(c => [c.id, c] as const)))
export const groupOf = (n: number): Group | undefined => GROUPS.find(g => g.n === n)
const homeGroup = new Map<string, number>(GROUPS.flatMap(g => g.concepts.map(c => [c.id, g.n] as const)))

export type Mark = 'New' | 'Learning' | 'Mastered'
export interface CState { mark: Mark; /** Right days in a row, newest first. */ run: number; last?: Day; /** The last day it came up had a miss. */ missed: boolean; /** Next kind of question. A missed kind comes back until it is right. */ v: number; sigs: number[] }
/** A task from an assignment link. Synced like a setting, so the home screen app sees it too. */
export interface Assign { key: string; group: number; /** Concept numbers, or null for the whole group. */ concepts: number[] | null; day: Day }
export interface Plan { group: number; ids: string[]; /** Missed on an earlier day and added from another group. */ extra: string[] }
export interface FState {
  c: Map<string, CState>
  /** The last whole group that was finished, and when. */
  done: { group: number; day: Day } | null
  /** Nothing was finished and no starting group was picked yet. */
  ask: boolean
  /** What the rotation suggests. Null when everything is mastered and nothing is due. */
  next: Plan | null
  /** First day on which something is due again, when `next` is null. */
  nextDue: Day | null
  assign: Assign | null
}

/** Works out marks, misses and the next group from the saved steps. Same steps in, same result out, in any order of syncing. */
export function formulaState(log: { day: Day; p: FormulaP }[], settings: Record<string, unknown>, today: Day): FState {
  const seen = new Set<string>(), steps = new Map<string, { day: Day; f: ConceptF; right: boolean }[]>(), ends: { day: Day; f: EndF }[] = []
  for (const { day, p } of log) {
    const k = p.f.t === 'end' ? `${p.sess}|end` : `${p.sess}|${p.f.i}`
    if (seen.has(k)) continue
    seen.add(k)
    if (p.f.t === 'end') ends.push({ day, f: p.f })
    else { const l = steps.get(p.f.c) ?? []; l.push({ day, f: p.f, right: correct(p.f) }); steps.set(p.f.c, l) }
  }
  const c = new Map<string, CState>()
  for (const id of conceptById.keys()) {
    const l = steps.get(id) ?? [], days = new Map<Day, boolean>()
    // One miss makes the whole day a miss, also when a later try that day was right.
    for (const s of l) days.set(s.day, (days.get(s.day) ?? true) && s.right)
    const order = [...days].sort((a, b) => (a[0] < b[0] ? 1 : -1))
    let run = 0; while (order[run]?.[1]) run++
    const n = VARIANTS[conceptById.get(id)!.problem] ?? 1
    c.set(id, { mark: !l.length ? 'New' : run >= MASTER_DAYS ? 'Mastered' : 'Learning', run, last: order[0]?.[0], missed: order.length > 0 && !order[0][1], v: !l.length ? 0 : (l.at(-1)!.f.v + (l.at(-1)!.f.ok ? 1 : 0)) % n, sigs: l.slice(-NO_REPEAT).map(s => s.f.sig) })
  }
  const last = ends.filter(e => e.f.counts).at(-1), done = last ? { group: last.f.group, day: last.day } : null
  const start = groupOf(settings.formulaStart as number)
  const a = settings.formulaAssign as Assign | null | undefined
  const assign = a && a.day === today && groupOf(a.group) && !ends.some(e => e.f.assign === a.key) ? a : null
  const base: FState = { c, done, ask: !done && !start, next: null, nextDue: null, assign }
  const from = done ? GROUPS.findIndex(g => g.n === done.group) + 1 : start ? GROUPS.indexOf(start) : 0
  for (let i = 0; i < GROUPS.length && !base.next; i++) {
    const g = GROUPS[(from + i) % GROUPS.length], ids = g.concepts.map(x => x.id).filter(id => due(c.get(id)!, today))
    if (ids.length) base.next = { group: g.n, ids, extra: carried(base, today, ids) }
  }
  if (!base.next) base.nextDue = [...c.values()].map(s => addDays(s.last!, MASTERED_GAP)).sort()[0] ?? null
  return base
}
/** Correct means recalled in full and right on the first try. */
export const correct = (f: { recall: Recall; ok: boolean }) => f.recall === 'all' && f.ok
const due = (s: CState, today: Day) => s.mark !== 'Mastered' || diffDays(today, s.last!) >= MASTERED_GAP
/** Concepts missed on an earlier day that are not in `have`. */
export const carried = (s: FState, today: Day, have: string[]): string[] => [...s.c].filter(([id, x]) => x.missed && x.last! < today && !have.includes(id)).map(([id]) => id)

// ---------- Sessions ----------
export type Mode = 'today' | 'group' | 'concept' | 'assign' | 'redo'
export interface FSlot { c: string; v: number; seed: string; extra?: boolean }
/** A session in progress. Plain data, saved after every step, so it can go on after the app was closed. */
export interface FSession {
  id: string; mode: Mode; group: number; counts: boolean; assign?: string; day: Day
  slots: FSlot[]; i: number; step: 'recall' | 'check' | 'use' | 'after'
  recall?: Recall
  /** Everything checked so far on this problem. */
  tries: string[][]; right: boolean
  results: ConceptF[]; ms: number; over: boolean
}
export const problemOf = (s: FSlot): Problem => MAKERS[conceptById.get(s.c)!.problem](new Rng(`formula|${s.c}|${s.seed}`), s.v)
/** Tells two problems apart. */
export const sigOf = (p: Problem) => hash32(p.q + JSON.stringify(p.boxes))
/** A slot with new numbers that did not come up lately. */
export function newSlot(s: FState, c: string, seed: string, extra = false): FSlot {
  const x = s.c.get(c)!, mk = (i: number): FSlot => ({ c, v: x.v, seed: `${seed}.${i}`, ...(extra ? { extra } : {}) })
  for (let i = 0; i < 200; i++) if (!x.sigs.includes(sigOf(problemOf(mk(i))))) return mk(i)
  return mk(200)
}
export function newSession(s: FState, today: Day, id: string, mode: Mode, group: number, ids: string[], extra: string[] = [], assign?: string): FSession {
  const counts = mode === 'today' || ((mode === 'group' || mode === 'assign') && groupOf(group)!.concepts.every(c => ids.includes(c.id)))
  const slots = [...ids.map(c => newSlot(s, c, `${id}.${c}`)), ...extra.map(c => newSlot(s, c, `${id}.${c}`, true))]
  return { id, mode, group, counts, ...(assign ? { assign } : {}), day: today, slots, i: 0, step: 'recall', tries: [], right: false, results: [], ms: 0, over: false }
}
/** Sessions that cover a whole group also bring back what was missed on an earlier day. */
export const wholeGroup = (s: FState, today: Day, n: number): Plan => { const ids = groupOf(n)!.concepts.map(c => c.id); return { group: n, ids, extra: carried(s, today, ids) } }
export const assigned = (s: FState, today: Day, a: Assign): Plan => {
  const all = groupOf(a.group)!.concepts
  return a.concepts && a.concepts.length < all.length ? { group: a.group, ids: a.concepts.flatMap(k => all[k - 1]?.id ?? []), extra: [] } : wholeGroup(s, today, a.group)
}
/** Goes on with a session. On a later day it picks up the misses of the earlier day, because it is now the next day's session. */
export function resumed(f: FSession, s: FState, today: Day): FSession {
  if (f.day === today) return f
  const add = f.counts ? carried(s, today, f.slots.slice(f.i).map(x => x.c)) : []
  return { ...f, day: today, slots: [...f.slots, ...add.map(c => newSlot(s, c, `${f.id}.${today}.${c}`, true))] }
}
export const full = (p: Problem, given: string[]) => given.length === p.a.length && given.every(g => parseAnswer(g ?? '') !== null)
export const isRight = (p: Problem, given: string[]) => full(p, given) && p.a.every((a, i) => answersMatch(given[i], a))
export const hintFor = (p: Problem, given: string[]) => p.next(given.map(g => parseAnswer(g)!))
export const minutes = (n: number) => `about ${Math.max(3, Math.round(n * 2.5))} minutes`
export const conceptNo = (id: string) => ({ group: homeGroup.get(id)!, no: groupOf(homeGroup.get(id)!)!.concepts.findIndex(c => c.id === id) + 1 })

// ---------- Assignment links ----------
/**
 * Reads ?group=2&concepts=1,3. Returns null when the address holds no assignment, and 'bad' when it holds one that means nothing.
 * Values that do not exist are left out.
 */
export function readLink(search: string): { group: number; concepts: number[] | null } | 'bad' | null {
  const q = new URLSearchParams(search), g = q.get('group'), cs = q.get('concepts')
  if (g === null && cs === null) return null
  const group = /^\d{1,4}$/.test(g ?? '') ? groupOf(Number(g)) : undefined
  if (!group) return 'bad'
  if (cs === null) return { group: group.n, concepts: null }
  const nums = [...new Set(cs.split(',').map(t => t.trim()).filter(t => /^\d{1,4}$/.test(t)).map(Number))].filter(k => k >= 1 && k <= group.concepts.length)
  return nums.length ? { group: group.n, concepts: nums } : 'bad'
}
/** The address without the assignment, so a reload does not start it again. */
export function withoutLink(search: string): string { const q = new URLSearchParams(search); q.delete('group'); q.delete('concepts'); const s = q.toString(); return s ? '?' + s : '' }
