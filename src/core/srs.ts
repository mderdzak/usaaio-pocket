import { addDays, type Day } from './dates'
import type { AnswerEv } from './events'

export const INTERVALS = [1, 3, 7, 14, 30]
export interface Card { stage: number; due: Day; last: Day; seen: number }

/** One answer on a question type. Wrong or guessed starts over tomorrow. Right waits longer each time it was due. */
export function review(c: Card | undefined, day: Day, a: { ok: boolean; guess: boolean; help: boolean }): Card {
  const seen = (c?.seen ?? 0) + 1
  if (!a.ok || a.guess) return { stage: 0, due: addDays(day, 1), last: day, seen }
  if (c && day < c.due) return { ...c, last: day, seen }
  const stage = c?.stage ?? 0
  // Right with a hint or example: come back after the same wait, but do not move up.
  return { stage: a.help ? stage : Math.min(stage + 1, INTERVALS.length - 1), due: addDays(day, INTERVALS[stage]), last: day, seen }
}
export function cards(answers: AnswerEv[]): Map<string, Card> {
  const m = new Map<string, Card>()
  for (const { day, p } of answers) m.set(p.key, review(m.get(p.key), day, p))
  return m
}
