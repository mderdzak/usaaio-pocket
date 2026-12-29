import type { Item, Diff } from '../content/dsl'
import type { Mistake } from '../content/mistakes'
import { Rng } from './rng'
import { answersMatch } from './frac'

/** One concrete question with its numbers filled in. Plain data, so it can be saved with a Daily Set. */
export interface Question {
  key: string; sub: string; d: Diff; seed: string; gen: boolean
  t: 'mc' | 'num' | 'tf' | 'spot' | 'order'
  q: string; code?: string; hint: string; sol: string
  /** mc: shuffled options, with the mistake each wrong one stands for. */
  opts?: string[]; tags?: (Mistake | null)[]
  /** mc: index of the right option. spot: index of the wrong line. tf: 1 for true, 0 for false. */
  right?: number
  num?: number; wrong?: [number, Mistake][]
  lines?: string[]
  /** order: steps in shuffled order, and the right sequence as indexes into that list. */
  steps?: string[]; seq?: number[]
  tag?: Mistake
}
/** What the person entered: an index, keypad text, or an order. */
export type Answer = number | string | number[]

export function instantiate(item: Item, seed: string): Question {
  const b = item.make(new Rng(`${item.id}|${seed}`))
  const r = new Rng(`${item.id}|${seed}|order`)
  const base = { key: item.id, sub: item.sub, d: item.d, seed, gen: item.gen, q: b.q, code: b.code, hint: b.hint, sol: b.sol }
  switch (b.t) {
    case 'mc': { const o = r.shuffle(b.opts); return { ...base, t: 'mc', opts: o.map(x => x[0]), tags: o.map(x => x[1] ?? null), right: o.indexOf(b.opts[0]) } }
    case 'num': return { ...base, t: 'num', num: b.a === 0 ? 0 : b.a, wrong: b.wrong }
    case 'tf': return { ...base, t: 'tf', right: b.a ? 1 : 0, tag: b.tag }
    case 'spot': return { ...base, t: 'spot', lines: b.lines, right: b.bad, tag: b.tag }
    case 'order': {
      let idx = b.steps.map((_, i) => i)
      do idx = r.shuffle(idx); while (idx.every((x, i) => x === i))
      return { ...base, t: 'order', steps: idx.map(i => b.steps[i]), seq: b.steps.map((_, i) => idx.indexOf(i)) }
    }
  }
}

export function grade(q: Question, a: Answer): { ok: boolean; mistake: Mistake | null } {
  if (q.t === 'num') {
    const ok = answersMatch(String(a), q.num!)
    if (ok) return { ok, mistake: null }
    const hit = q.wrong?.find(([w]) => Math.abs(w - q.num!) > 1e-9 && answersMatch(String(a), w))
    return { ok, mistake: hit ? hit[1] : null }
  }
  if (q.t === 'order') { const ok = Array.isArray(a) && a.length === q.seq!.length && a.every((x, i) => x === q.seq![i]); return { ok, mistake: ok ? null : 'order' } }
  const ok = a === q.right
  return { ok, mistake: ok ? null : q.t === 'mc' ? q.tags![a as number] ?? null : q.tag ?? null }
}
