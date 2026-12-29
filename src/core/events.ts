import type { Day } from './dates'
import type { Answer, Question } from './question'
import type { Mistake } from '../content/mistakes'
import type { Diff } from '../content/dsl'

/**
 * Everything a person does is saved as a small event that never changes. The account is the set of its events,
 * so merging two devices is a set union by id: nothing is lost and nothing is counted twice.
 */
export interface AnswerP {
  key: string; sub: string; d: Diff; seed: string
  ok: boolean; guess: boolean; help: boolean; mistake: Mistake | null; ms: number; ans: Answer
  src: 'mixed' | 'section' | 'daily'
  /** Practice session id, or Daily Set run id with the question number. */
  sess: string; i: number
  /** The topic was not unlocked yet for this person, so a miss does not lower the level. */
  fresh?: boolean
}
export interface SetSnapshot { date: Day; version: number; main: Question[]; bonus: Question[] }
export type Ev = { id: string; at: number; day: Day } & (
  | { kind: 'answer'; p: AnswerP }
  | { kind: 'mark'; p: { ref: string } }
  | { kind: 'set_start'; p: { run: string; redo: boolean; set: SetSnapshot } }
  | { kind: 'set_finish'; p: { run: string; date: Day; score: number; ms: number } }
  | { kind: 'session'; p: { sess: string; src: 'mixed' | 'section'; label: string; n: number; right: number; ms: number } }
  | { kind: 'settings'; p: { k: string; v: unknown } }
  | { kind: 'reset'; p: Record<string, never> }
)
export type Kind = Ev['kind']
export type AnswerEv = Extract<Ev, { kind: 'answer' }>
export const byTime = (a: { at: number; id: string }, b: { at: number; id: string }) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
