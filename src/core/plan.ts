import { DEFAULT_DAY_1, SCHEDULE } from '../config/schedule'
import { EXAM_DATE } from '../config/app'
import { diffDays, isDay, planDay, addDays, type Day } from './dates'
import { TOPICS } from './taxonomy'

export type PlanMode = 'default' | 'own' | 'all'
export const UNLOCKED = -9999
export interface Plan {
  mode: PlanMode; day1: Day; today: number
  /** Plan day of a topic for this person. */
  dayOf: (topic: string) => number
  open: (topic: string) => boolean
  dateOf: (topic: string) => Day
  /** Topics that are open, newest first. */
  opened: string[]
}
export function makePlan(settings: Record<string, unknown>, today: Day): Plan {
  const mode = (settings.plan as PlanMode) ?? 'default'
  const own = settings.day1
  const day1 = mode === 'own' && typeof own === 'string' && isDay(own) ? own : DEFAULT_DAY_1
  const n = planDay(today, day1)
  const dayOf = (t: string) => { const o = settings['topic:' + t]; return typeof o === 'number' ? o : SCHEDULE[t] }
  const open = (t: string) => mode === 'all' || dayOf(t) <= n
  const opened = TOPICS.map(t => t.id).filter(open).sort((a, b) => dayOf(b) - dayOf(a))
  return { mode, day1, today: n, dayOf, open, opened, dateOf: t => addDays(day1, dayOf(t) - 1) }
}
export const daysToExam = (today: Day) => Math.max(0, diffDays(EXAM_DATE, today))
