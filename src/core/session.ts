import { ITEMS, itemById, itemsBySub } from '../content'
import type { Diff, Item } from '../content/dsl'
import type { Derived } from './derive'
import { dueKeys } from './derive'
import type { Day } from './dates'
import type { Plan } from './plan'
import { instantiate, type Question } from './question'
import { Rng } from './rng'
import { SECTIONS, subById, SUBTOPICS, topicById, TOPICS } from './taxonomy'

export type Why = 'review' | 'weak' | 'recent' | 'retry' | 'pick'
export interface Slot { key: string; seed: string; why: Why; again?: boolean }
export interface Sel { subs: string[]; diff: 0 | Diff; label: string }
/** A practice session. Plain data, saved after every answer so it can be resumed. */
export interface Session {
  id: string; src: 'mixed' | 'section'; label: string
  /** Number of planned questions, or null for "until I stop". */
  length: number | null
  sel?: Sel; slots: Slot[]; i: number
  results: { id: string; key: string; ok: boolean; guess: boolean; ms: number }[]
  startedAt: number
  /** Answer already given to the current question, so a reload does not ask it twice. */
  pending?: { answerId: string; ans: number | string | number[]; ok: boolean }
}
export const active = (k: string) => { const i = itemById.get(k); return !!i && !i.off }
export const topicOf = (key: string): string => subById.get(itemById.get(key)!.sub)!.topic
export const questionOf = (s: Slot): Question => instantiate(itemById.get(s.key)!, s.seed)

/** True when putting `t` at position i makes three of the same topic in a row. */
function triple(list: string[], i: number, t: string): boolean {
  const l = [...list.slice(0, i), t, ...list.slice(i)]
  for (let j = Math.max(0, i - 2); j <= i; j++) if (l[j] === t && l[j + 1] === t && l[j + 2] === t) return true
  return false
}
const lastSeen = (x: Derived, k: string): string => x.cards.get(k)?.last ?? ''

/** Mostly due reviews and weak topics, plus some recent topics. Uses only topics that are open. */
export function buildMixed(x: Derived, plan: Plan, today: Day, length: number, id: string): Slot[] {
  const r = new Rng(`mixed|${id}`)
  if (!plan.opened.length) return []
  const many = plan.opened.length > 1, cap = many ? Math.max(2, Math.ceil(length / 2)) : Infinity
  const count = new Map<string, number>(), used = new Set<string>(), picked: Slot[] = []
  const add = (key: string, why: Why) => {
    const t = topicOf(key)
    if (used.has(key) || (count.get(t) ?? 0) >= cap || picked.length >= length) return false
    used.add(key); count.set(t, (count.get(t) ?? 0) + 1); picked.push({ key, seed: `${id}.${picked.length}`, why }); return true
  }
  const fromSub = (sub: string, why: Why) => {
    const s = x.levels.get(sub)!.score, want = s < 40 ? [1, 2, 3] : s < 65 ? [2, 1, 3] : [3, 2, 1]
    const fit = r.shuffle((itemsBySub.get(sub) ?? []).filter(i => active(i.id) && !used.has(i.id)))
      .sort((a, b) => (lastSeen(x, a.id) < lastSeen(x, b.id) ? -1 : lastSeen(x, a.id) > lastSeen(x, b.id) ? 1 : want.indexOf(a.d) - want.indexOf(b.d)))
    // new and long unseen questions first, close to the person's level
    return fit.some(i => add(i.id, why))
  }
  const openKey = (k: string) => active(k) && plan.open(topicOf(k))
  const dueN = Math.ceil(length * 0.5)
  for (const k of dueKeys(x, today, openKey)) { if (picked.length >= dueN) break; add(k, 'review') }
  const subs = SUBTOPICS.filter(s => plan.open(s.topic))
  const weak = r.shuffle(subs.filter(s => x.levels.get(s.id)!.n > 0 && x.levels.get(s.id)!.score < 65)).sort((a, b) => x.levels.get(a.id)!.score - x.levels.get(b.id)!.score)
  const weakEnd = picked.length + Math.ceil(length * 0.3)
  for (const s of weak) { if (picked.length >= weakEnd) break; fromSub(s.id, 'weak') }
  const recent = plan.opened.slice(0, 6)
  const recentSubs = r.shuffle(subs.filter(s => recent.includes(s.topic)))
  for (const s of recentSubs) { if (picked.length >= length) break; fromSub(s.id, 'recent') }
  for (let round = 0; picked.length < length && round < 12; round++) for (const s of r.shuffle(subs)) { if (picked.length >= length) break; fromSub(s.id, 'recent') }
  // very small plans: allow the same question type again with new numbers
  for (let g = 0; picked.length < length && g < 200; g++) { const it = r.pick(ITEMS.filter(i => openKey(i.id))); if (!many || !triple(picked.map(p => topicOf(p.key)), picked.length, topicOf(it.id))) picked.push({ key: it.id, seed: `${id}.${picked.length}`, why: 'recent' }) }
  return arrange(r.shuffle(picked))
}
/** Orders slots so a topic never appears more than twice in a row, when there is more than one topic. */
export function arrange(slots: Slot[]): Slot[] {
  const left = slots.slice(), out: Slot[] = []
  while (left.length) {
    const n = new Map<string, number>()
    for (const s of left) n.set(topicOf(s.key), (n.get(topicOf(s.key)) ?? 0) + 1)
    const a = out.at(-1), b = out.at(-2), ban = a && b && topicOf(a.key) === topicOf(b.key) ? topicOf(a.key) : null
    const max = [...n].sort((p, q) => q[1] - p[1])[0]
    // Place the most common topic early enough that it can still be spread out.
    const urgent = max[0] !== ban && max[1] > 2 * (left.length - max[1])
    let k = urgent ? left.findIndex(s => topicOf(s.key) === max[0]) : left.findIndex(s => topicOf(s.key) !== ban)
    if (k < 0) k = 0
    out.push(left.splice(k, 1)[0])
  }
  return out
}
/** Puts a missed or guessed question back into the session, at least 3 questions later when possible. Each one comes back once. */
export function scheduleRetry(s: Session, key: string): Session {
  if (s.src !== 'mixed' || s.slots.some(x => x.key === key && x.why === 'retry')) return s
  const slot: Slot = { key, seed: `${s.id}.r${s.i}`, why: 'retry' }, tops = s.slots.map(x => topicOf(x.key)), t = topicOf(key)
  for (let i = Math.min(s.i + 4, s.slots.length); i <= s.slots.length; i++) if (!triple(tops, i, t)) return { ...s, slots: [...s.slots.slice(0, i), slot, ...s.slots.slice(i)] }
  for (let i = s.slots.length - 1; i > s.i; i--) if (!triple(tops, i, t)) return { ...s, slots: [...s.slots.slice(0, i), slot, ...s.slots.slice(i)] }
  // Everything left is the same topic: put a question from another topic in between.
  const have = new Set(s.slots.map(x => x.key)), other = s.slots.find(x => topicOf(x.key) !== t)
  if (!other) return { ...s, slots: [...s.slots, slot] }
  const ot = topicOf(other.key), buf = ITEMS.find(i => !i.off && topicOf(i.id) === ot && !have.has(i.id))
  return { ...s, slots: [...s.slots, ...(buf ? [{ key: buf.id, seed: slot.seed + 'b', why: 'recent' as Why }] : []), slot] }
}

/** Subtopics behind a section, unit, topic or subtopic id. */
export function subsOf(id: string): string[] {
  if (subById.has(id)) return [id]
  if (topicById.has(id)) return topicById.get(id)!.subs.map(s => s.id)
  for (const s of SECTIONS) {
    if (s.id === id) return s.units.flatMap(u => u.topics.flatMap(t => t.subs.map(x => x.id)))
    for (const u of s.units) if (u.id === id) return u.topics.flatMap(t => t.subs.map(x => x.id))
  }
  return []
}
/** Subtopics for a whole section or unit: only open topics, unless upcoming ones are included or nothing is open yet. */
export function reachable(ids: string[], plan: Plan, upcoming: boolean): { subs: string[]; none: boolean } {
  const all = ids.flatMap(subsOf), open = all.filter(s => plan.open(subById.get(s)!.topic))
  return upcoming ? { subs: all, none: false } : open.length ? { subs: open, none: false } : { subs: all, none: true }
}
export const poolOf = (sel: Sel): Item[] => sel.subs.flatMap(s => itemsBySub.get(s) ?? []).filter(i => !i.off && (sel.diff === 0 || i.d === sel.diff))

/** Next question for extra practice. Every matching question comes once before any comes back. */
export function nextPick(s: Session, x: Derived): Slot | null {
  const pool = poolOf(s.sel!)
  if (!pool.length) return null
  const r = new Rng(`${s.id}|${s.slots.length}`), times = new Map<string, number>(pool.map(i => [i.id, 0]))
  for (const q of s.slots) if (times.has(q.key)) times.set(q.key, times.get(q.key)! + 1)
  const low = Math.min(...times.values()), lastSub = s.slots.length ? itemById.get(s.slots.at(-1)!.key)!.sub : ''
  let fit = pool.filter(i => times.get(i.id) === low)
  // Going round again: types with new numbers come first, handwritten ones only after those.
  if (low > 0 && fit.some(i => i.gen)) fit = fit.filter(i => i.gen)
  const other = fit.filter(i => i.sub !== lastSub)
  if (other.length) fit = other
  const old = r.shuffle(fit).sort((a, b) => (lastSeen(x, a.id) < lastSeen(x, b.id) ? -1 : lastSeen(x, a.id) > lastSeen(x, b.id) ? 1 : 0))
  const it = r.pick(old.slice(0, Math.max(1, Math.ceil(old.length / 3))))
  return { key: it.id, seed: `${s.id}.${s.slots.length}`, why: 'pick', again: low > 0 && !it.gen }
}
/** Names a mix, such as "Math" or "Dot product + 3 more". */
export function labelOf(ids: string[]): string {
  const name = (id: string) => SECTIONS.find(s => s.id === id)?.name ?? SECTIONS.flatMap(s => s.units).find(u => u.id === id)?.name ?? topicById.get(id)?.name ?? subById.get(id)?.name ?? id
  return ids.length <= 2 ? ids.map(name).join(' + ') : `${name(ids[0])} + ${ids.length - 1} more`
}
export const allTopics = TOPICS
