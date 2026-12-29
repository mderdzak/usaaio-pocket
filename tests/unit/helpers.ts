import type { AnswerP, Ev } from '../../src/core/events'
import type { SetSnapshot } from '../../src/core/events'
import { itemById } from '../../src/content'
import { addDays, dayIndex, type Day } from '../../src/core/dates'

let n = 0
export const uid = () => `e${String(++n).padStart(6, '0')}`
export const T = (day: Day, min = 600) => dayIndex(day) * 86400000 + min * 60000
export const answer = (day: Day, key: string, p: Partial<AnswerP> = {}, min = 600 + (n % 500)): Ev => {
  const it = itemById.get(key)!
  return { id: uid(), at: T(day, min), day, kind: 'answer', p: { key, sub: it.sub, d: it.d, seed: 's', ok: true, guess: false, help: false, mistake: null, ms: 9000, ans: 0, src: 'mixed', sess: 'x', i: 0, ...p } }
}
export const set = (k: string, v: unknown, day: Day, min = 1): Ev => ({ id: uid(), at: T(day, min), day, kind: 'settings', p: { k, v } })
/** A finished run of a Daily Set. `right` is how many of the 10 are right. */
export function run(set: SetSnapshot, o: { run?: string; day?: Day; min?: number; right?: number; redo?: boolean; finish?: boolean; endDay?: Day; endMin?: number } = {}): Ev[] {
  const { run = uid(), day = set.date, min = 500, right = 10, redo = false, finish = true, endDay = day, endMin = min + 11 } = o
  const evs: Ev[] = [{ id: uid(), at: T(day, min), day, kind: 'set_start', p: { run, redo, set } }]
  set.main.forEach((q, i) => { if (finish || i < 4) evs.push(answer(day, q.key, { ok: i < right, src: 'daily', sess: run, i }, min + 1 + i / 100)) })
  if (finish) evs.push({ id: uid(), at: T(endDay, endMin), day: endDay, kind: 'set_finish', p: { run, date: set.date, score: right, ms: 90000 } })
  return evs
}
export const days = (a: Day, b: Day): Day[] => { const o = []; for (let d = a; d <= b; d = addDays(d, 1)) o.push(d); return o }
