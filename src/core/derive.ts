import { LAUNCH_DATE } from '../config/app'
import { addDays, type Day } from './dates'
import { byTime, type AnswerEv, type AnswerP, type Ev, type FormulaP, type SetSnapshot } from './events'
import { combine, level, type LA, type Level } from './level'
import { cards, type Card } from './srs'
import { SECTIONS, SUBTOPICS } from './taxonomy'

export interface Run {
  run: string; date: Day; redo: boolean; start: { at: number; day: Day }; set: SetSnapshot
  /** First answer for each question number. */
  answers: Map<number, AnswerP>
  finish?: { at: number; day: Day; score: number; ms: number }
}
export type DayStatus = 'done' | 'after' | 'late' | 'started' | 'missed' | 'open'
export interface DayRec { date: Day; status: DayStatus; first?: Run; redos: Run[] }
export interface SessionRow { at: number; day: Day; src: 'mixed' | 'section' | 'daily'; label: string; n: number; right: number; ms: number }
export type Agg = Level & { started: number; of: number }
export interface Derived {
  settings: Record<string, unknown>
  answers: AnswerEv[]; bySub: Map<string, AnswerEv[]>; cards: Map<string, Card>
  levels: Map<string, Level>; agg: Map<string, Agg>
  runs: Map<Day, { first?: Run; redos: Run[] }>
  /** Formula Groups, oldest first. They stay out of levels, streak, stats and history. */
  formula: { at: number; day: Day; p: FormulaP }[]
  sessions: SessionRow[]; streak: number; onTime: Set<Day>
}
const SIX_HOURS = 6 * 3600e3

/** Turns the events of an account into everything the screens show. Same events in, same result out, in any order. */
export function derive(all: Iterable<Ev>, today: Day): Derived {
  const seen = new Set<string>(), evs: Ev[] = []
  for (const e of all) if (!seen.has(e.id)) { seen.add(e.id); evs.push(e) }
  evs.sort(byTime)
  const settings: Record<string, unknown> = {}
  let resetAt = -Infinity
  for (const e of evs) { if (e.kind === 'settings') settings[e.p.k] = e.p.v; else if (e.kind === 'reset') resetAt = Math.max(resetAt, e.at) }
  const live = evs.filter(e => e.at > resetAt)

  const guessed = new Set<string>()
  for (const e of live) if (e.kind === 'mark') guessed.add(e.p.ref)
  const runs = new Map<string, Run>(), practice: AnswerEv[] = [], daily: AnswerEv[] = [], sessions: SessionRow[] = [], formula: Derived['formula'] = []
  for (const e of live) if (e.kind === 'set_start' && !runs.has(e.p.run)) runs.set(e.p.run, { run: e.p.run, date: e.p.set.date, redo: e.p.redo, start: { at: e.at, day: e.day }, set: e.p.set, answers: new Map() })
  for (const e of live) {
    if (e.kind === 'answer') {
      const a: AnswerEv = guessed.has(e.id) && !e.p.guess ? { ...e, p: { ...e.p, guess: true } } : e
      if (a.p.src !== 'daily') { practice.push(a); continue }
      const r = runs.get(a.p.sess)
      if (r && !r.answers.has(a.p.i)) { r.answers.set(a.p.i, a.p); daily.push(a) }
    } else if (e.kind === 'set_finish') { const r = runs.get(e.p.run); if (r && !r.finish) r.finish = { at: e.at, day: e.day, score: e.p.score, ms: e.p.ms } }
    else if (e.kind === 'session') { const p = e.p; if (p.src === 'formula') formula.push({ at: e.at, day: e.day, p }); else sessions.push({ at: e.at, day: e.day, ...p }) }
  }

  // The attempt that counts: finished first. Without a finished one, started first.
  const days = new Map<Day, { first?: Run; redos: Run[] }>(), counts = new Set<string>()
  for (const r of runs.values()) { const d = days.get(r.date) ?? { redos: [] }; d.redos.push(r); days.set(r.date, d) }
  for (const d of days.values()) {
    const c = d.redos.filter(r => !r.redo)
    const done = c.filter(r => r.finish).sort((a, b) => a.finish!.at - b.finish!.at || (a.run < b.run ? -1 : 1))
    const first = done[0] ?? c.sort((a, b) => a.start.at - b.start.at || (a.run < b.run ? -1 : 1))[0]
    d.first = first; d.redos = d.redos.filter(r => r !== first)
    if (first) {
      counts.add(first.run)
      if (first.finish) sessions.push({ at: first.finish.at, day: first.finish.day, src: 'daily', label: `Daily Set ${first.date}`, n: first.set.main.length, right: first.finish.score, ms: first.finish.ms })
    }
  }
  const answers = [...practice, ...daily.filter(a => counts.has(a.p.sess))].sort(byTime)
  const bySub = new Map<string, AnswerEv[]>()
  for (const a of answers) { const l = bySub.get(a.p.sub); if (l) l.push(a); else bySub.set(a.p.sub, [a]) }

  const levels = new Map<string, Level>(), agg = new Map<string, Agg>()
  for (const s of SUBTOPICS) levels.set(s.id, level(toLA(bySub.get(s.id) ?? []), today))
  for (const s of SECTIONS) {
    for (const u of s.units) {
      for (const t of u.topics) agg.set(t.id, combine(t.subs.map(x => levels.get(x.id)!)))
      agg.set(u.id, combine(u.topics.map(t => agg.get(t.id)!)))
    }
    agg.set(s.id, combine(s.units.map(u => agg.get(u.id)!)))
  }

  const onTime = new Set<Day>()
  for (const [date, d] of days) if (d.first?.finish?.day === date) onTime.add(date)
  let streak = 0, d = onTime.has(today) ? today : addDays(today, -1)
  while (onTime.has(d)) { streak++; d = addDays(d, -1) }

  sessions.sort((a, b) => b.at - a.at)
  return { settings, answers, bySub, cards: cards(answers), levels, agg, runs: days, formula, sessions, streak, onTime }
}
export const toLA = (as: AnswerEv[]): LA[] => as.map(a => ({ ...a.p, day: a.day }))

export function dayRec(x: Derived, date: Day, today: Day): DayRec {
  const d = x.runs.get(date), f = d?.first
  const status: DayStatus = !f ? (date === today ? 'open' : 'missed') : !f.finish ? 'started'
    : f.finish.day === date ? 'done'
      : f.start.day === date && f.finish.day === addDays(date, 1) && f.finish.at - f.start.at < SIX_HOURS ? 'after' : 'late'
  return { date, status, first: f, redos: d?.redos ?? [] }
}
/** Every Daily Set date up to today, newest first. */
export function history(x: Derived, today: Day): DayRec[] {
  const out: DayRec[] = []
  for (let d = today; d >= LAUNCH_DATE; d = addDays(d, -1)) out.push(dayRec(x, d, today))
  return out
}
/** Review cards that are due and whose topic is open. */
export function dueKeys(x: Derived, today: Day, open: (key: string) => boolean): string[] {
  return [...x.cards].filter(([k, c]) => c.due <= today && open(k)).sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : a[0] < b[0] ? -1 : 1)).map(([k]) => k)
}
/** Share of right answers, or null without answers. */
export const accuracy = (as: AnswerEv[]): number | null => (as.length ? as.filter(a => a.p.ok).length / as.length : null)
