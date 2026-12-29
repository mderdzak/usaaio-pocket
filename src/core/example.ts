import { EXAMPLES, itemById } from '../content'
import type { Example } from '../content/dsl'
import { instantiate, type Question } from './question'

const same = (a: Question, b: Question) => a.q === b.q && a.code === b.code
/** Answer as text, for comparing and for showing in a worked example. */
export function answerText(q: Question, frac: (x: number) => string): string {
  if (q.t === 'mc') return q.opts![q.right!]
  if (q.t === 'num') return `$${frac(q.num!)}$`
  if (q.t === 'tf') return q.right ? 'True' : 'False'
  if (q.t === 'spot') return `Line ${q.right! + 1}`
  return ''
}
/** A solved question of the same type with other numbers. Types without numbers use the written example of their subtopic. */
export function exampleFor(q: Question): { twin?: Question; written: Example } {
  const item = itemById.get(q.key), written = EXAMPLES[q.sub]
  if (!item?.gen) return { written }
  let best: Question | undefined
  for (let i = 0; i < 40; i++) {
    const x = instantiate(item, `example ${q.seed} ${i}`)
    if (same(x, q)) continue
    if (answerText(x, String) !== answerText(q, String)) return { twin: x, written }
    best ??= x
  }
  return { twin: best, written }
}
