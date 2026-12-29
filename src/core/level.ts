import { diffDays, type Day } from './dates'
import type { Diff } from '../content/dsl'

export interface LA { ok: boolean; guess: boolean; help: boolean; d: Diff; day: Day; fresh?: boolean }
export type Band = 'Not started' | 'Beginner' | 'Developing' | 'Strong' | 'Mastered'
export interface Level { score: number; band: Band; n: number; learning: boolean; refresh: boolean }

const DECAY = 0.88, PRIOR = 1.6
const WEIGHT: Record<Diff, number> = { 1: 1, 2: 1.5, 3: 2 }
export const REFRESH_DAYS = 21
export const MASTER_MIN = 8
export const MASTER_HARD = 2

export const bandOf = (score: number): Band => (score >= 85 ? 'Mastered' : score >= 65 ? 'Strong' : score >= 40 ? 'Developing' : 'Beginner')
/** Answers that count. A miss on a topic the person has not reached yet is left out. */
export const counted = <T extends LA>(as: T[]): T[] => as.filter(a => !(a.fresh && !a.ok))
const credit = (a: LA) => (!a.ok ? 0 : a.guess ? 0.4 : a.help ? 0.6 : 1)
/** Different days with a right, unguessed, unhelped hard answer. */
export const hardDays = (as: LA[]) => new Set(as.filter(a => a.d === 3 && a.ok && !a.guess && !a.help).map(a => a.day)).size

/**
 * The one skill score of the app. `answers` are oldest first.
 * Each answer earns 0 to 1 credit. Newer and harder answers weigh more, and a small
 * constant in the bottom keeps the number low until there is enough evidence.
 */
export function level(answers: LA[], today: Day): Level {
  const as = counted(answers), n = as.length
  if (n === 0) return { score: 0, band: 'Not started', n, learning: false, refresh: false }
  let num = 0, den = PRIOR, w = 1
  for (let i = n - 1; i >= 0; i--) { const x = w * WEIGHT[as[i].d]; num += x * credit(as[i]); den += x; w *= DECAY }
  let score = Math.round(100 * num / den)
  if (n < MASTER_MIN || hardDays(as) < MASTER_HARD) score = Math.min(score, 84)
  return { score, band: bandOf(score), n, learning: n < 5, refresh: diffDays(today, as[n - 1].day) >= REFRESH_DAYS }
}
/** Score after each answer, for the level over time chart. */
export function levelHistory(answers: LA[], max = 40): { day: Day; score: number }[] {
  const as = counted(answers), out = []
  for (let i = Math.max(1, as.length - max + 1); i <= as.length; i++) out.push({ day: as[i - 1].day, score: level(as.slice(0, i), as[i - 1].day).score })
  return out
}
/** What is missing for the next level, in plain words. */
export function toNext(answers: LA[], today: Day): string {
  const as = counted(answers), now = level(as, today)
  if (!as.length) return 'Answer your first question here to get a level.'
  if (now.band === 'Mastered') return 'You are at the top level. Review now and then to stay fresh.'
  const next = { Beginner: 40, Developing: 65, Strong: 85 }[now.band as 'Beginner']
  const sim = as.slice(); let k = 0
  // Imagine right answers without help: medium ones, or hard ones when aiming for Mastered.
  while (k < 40 && level(sim, today).score < Math.min(next, 84)) { sim.push({ ok: true, guess: false, help: false, d: next === 85 ? 3 : 2, day: today }); k++ }
  const name = bandOf(next)
  if (next < 85) return `About ${k} more right ${k === 1 ? 'answer' : 'answers'} on medium questions to reach ${name}.`
  const parts: string[] = []
  const more = Math.max(k, MASTER_MIN - as.length, 1), hard = MASTER_HARD - hardDays(as)
  parts.push(`About ${more} more right ${more === 1 ? 'answer' : 'answers'}, mostly on hard questions, to reach ${name}.`)
  if (hard > 0) parts.push(hard === 2 ? 'You also need right answers to hard questions on 2 different days.' : 'You also need a right answer to a hard question on another day.')
  return parts.join(' ')
}
/** A parent level is the plain average of the parts that were started. */
export function combine(parts: Level[]): Level & { started: number; of: number } {
  const on = parts.filter(p => p.n > 0), n = on.reduce((s, p) => s + p.n, 0)
  if (!on.length) return { score: 0, band: 'Not started', n: 0, learning: false, refresh: false, started: 0, of: parts.length }
  const score = Math.round(on.reduce((s, p) => s + p.score, 0) / on.length)
  return { score, band: bandOf(score), n, learning: n < 5, refresh: on.some(p => p.refresh), started: on.length, of: parts.length }
}
