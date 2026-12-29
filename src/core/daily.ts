import { DEFAULT_DAY_1, SCHEDULE } from '../config/schedule'
import { LAUNCH_DATE } from '../config/app'
import { ITEMS, itemById } from '../content'
import type { Diff, Item } from '../content/dsl'
import LOCK from '../content/daily-lock.json'
import { addDays, planDay, type Day } from './dates'
import type { SetSnapshot } from './events'
import { instantiate } from './question'
import { Rng } from './rng'
import { subById, TOPICS } from './taxonomy'

export const MAIN = 10
export const BONUS = 5
export interface Lock { version: number; sets: Record<Day, { v: number; k: string[] }> }
export const lock = LOCK as Lock

const topicOf = (key: string) => subById.get(itemById.get(key)!.sub)!.topic
const pool: Item[] = ITEMS.filter(i => !i.off).sort((a, b) => (a.id < b.id ? -1 : 1))

/** Picks the 15 question types for a date. Uses only the date, the default plan and the previous 7 sets, never the person. */
export function pickKeys(date: Day, version: number, previous: string[][]): string[] {
  const r = new Rng(`daily|${version}|${date}`), n = planDay(date, DEFAULT_DAY_1)
  const open = TOPICS.filter(t => SCHEDULE[t.id] <= n).sort((a, b) => SCHEDULE[b.id] - SCHEDULE[a.id] || (a.id < b.id ? -1 : 1)).map(t => t.id)
  const recent = open.slice(0, Math.min(8, Math.max(4, Math.ceil(open.length / 3)))), older = open.slice(recent.length)
  const used = new Set(previous.flat()), count = new Map<string, number>(), out: string[] = []
  const take = (topics: string[], d: Diff): boolean => {
    // topics not used yet today come first, then a second question on the same topic
    for (const c of [0, 1]) for (const t of r.shuffle(topics.filter(x => (count.get(x) ?? 0) === c))) {
      const fit = pool.filter(i => i.d === d && !used.has(i.id) && topicOf(i.id) === t)
      if (!fit.length) continue
      const it = r.pick(fit); used.add(it.id); out.push(it.id); count.set(t, c + 1)
      return true
    }
    return false
  }
  const slot = (d: Diff, fresh: boolean) => {
    const first = fresh ? recent : older, second = fresh ? older : recent
    for (const e of [d, 2, 1, 3] as Diff[]) if (take(first, e) || take(second, e)) return
    throw new Error(`no question left for ${date}`)
  }
  const who = r.shuffle([true, true, true, true, true, false, false, false, false, false])
  ;([1, 1, 1, 1, 2, 2, 2, 2, 3, 3] as Diff[]).forEach((d, i) => slot(d, who[i]))
  ;([2, 2, 3, 3, 3] as Diff[]).forEach((d, i) => slot(d, i % 2 === 0))
  return out
}

const cache = new Map<Day, { v: number; k: string[] }>()
/** Question types of a date. Locked dates come from the lock file, later ones are worked out the same way. */
export function keysFor(date: Day, use: Lock = lock): { v: number; k: string[] } {
  if (date < LAUNCH_DATE) throw new Error('before the launch date')
  if (use.sets[date]) return use.sets[date]
  if (use === lock && cache.has(date)) return cache.get(date)!
  let start = date
  while (start > LAUNCH_DATE && !use.sets[addDays(start, -1)] && !(use === lock && cache.has(addDays(start, -1)))) start = addDays(start, -1)
  const local = new Map<Day, { v: number; k: string[] }>()
  const get = (d: Day) => local.get(d) ?? use.sets[d] ?? (use === lock ? cache.get(d) : undefined)
  for (let d = start; d <= date; d = addDays(d, 1)) {
    const prev = [1, 2, 3, 4, 5, 6, 7].map(i => get(addDays(d, -i))?.k ?? [])
    const e = { v: use.version, k: pickKeys(d, use.version, prev) }
    local.set(d, e); if (use === lock) cache.set(d, e)
  }
  return local.get(date)!
}
/** The full Daily Set of a date, with everyone's numbers. */
export function buildSet(date: Day): SetSnapshot {
  const { v, k } = keysFor(date), qs = k.map(id => instantiate(itemById.get(id)!, `daily ${date}`))
  return { date, version: v, main: qs.slice(0, MAIN), bonus: qs.slice(MAIN, MAIN + BONUS) }
}
