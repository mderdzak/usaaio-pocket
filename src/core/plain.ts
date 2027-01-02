import { conceptById, problemOf, type FSession, type FState } from './groups'
import { prettyDay } from './dates'
import type { Problem } from '../content/group-problems'
import type { Recall } from './events'

const SUP: Record<string, string> = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', T: 'ᵀ', n: 'ⁿ', k: 'ᵏ' }
const WORDS: [RegExp, string][] = [
  [/\\langle\s*/g, '⟨'], [/\s*\\rangle/g, '⟩'], [/\\cdot/g, '·'], [/\\times/g, '×'], [/\\eta/g, 'η'], [/\\lambda/g, 'λ'], [/\\sigma/g, 'σ'], [/\\varepsilon/g, 'ε'], [/\\delta/g, 'δ'], [/\\mu/g, 'μ'], [/\\nabla/g, '∇'],
  [/\\circ/g, '∘'], [/\\to/g, '→'], [/\\neq?(?![a-z])/g, '≠'], [/\\geq?(?![a-z])/g, '≥'], [/\\leq?(?![a-z])/g, '≤'], [/\\\|/g, '‖'], [/\\ln/g, 'ln'], [/\\det/g, 'det'], [/\\mathbb\{R\}/g, 'ℝ'], [/\\text\{([^}]*)\}/g, '$1'], [/\\hat\{p\}/g, 'p̂'], [/\\,/g, ' '],
]
/** Math text as plain text that can be pasted anywhere: $\frac{1}{2}$ becomes 1/2. */
export function plain(text: string): string {
  return text.replace(/\$\$([^$]+)\$\$/g, ' $$$1$$ ').replace(/\$([^$]+)\$/g, (_, t: string) => {
    let s = t.replace(/\\begin\{bmatrix\}(.*?)\\end\{bmatrix\}/g, (_m, b: string) => '[' + b.trim().split(/\s*\\\\\s*/).map(r => '[' + r.trim().split(/\s*&\s*/).join(', ') + ']').join(', ') + ']')
    for (const [a, b] of WORDS) s = s.replace(a, b)
    for (let k = 0; k < 3; k++) s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (_m, a: string, b: string) => (/^[\w.]+$/.test(a) ? a : `(${a})`) + '/' + (/^[\w.]+$|^δ$/.test(b) ? b : `(${b})`))
    return s.replace(/\^\{?([0-9Tnk]+)\}?/g, (_m, x: string) => [...x].map(z => SUP[z]).join('')).replace(/_\{?(\w+)\}?/g, '_$1').replace(/-/g, '−').trim()
  }).replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim()
}
/** An answer as one short text. Takes what was typed, or the right numbers already written out. */
export function answerLine(p: Problem, g: string[]): string {
  const x = g.map(z => z.replace(/-/g, '−'))
  switch (p.boxes.t) {
    case 'num': return x[0]
    case 'vec': return `⟨${x.join(', ')}⟩`
    case 'point': return `x = ${x[0]}, y = ${x[1]}`
    case 'range': return `${x[0]} < η < ${x[1]}`
    case 'shape': return `${x[0]} × ${x[1]}`
    case 'mat': return `[[${x[0]}, ${x[1]}], [${x[2]}, ${x[3]}]]`
    case 'yesno': return g.map(z => (z === '1' ? 'yes' : 'no')).join(', ')
  }
}
export const RECALL: Record<Recall, string> = { all: 'Got all of it', part: 'Missed part', blank: 'Blank' }

/** The summary for "Copy for Claude". It holds no name or account details. */
export function summary(s: FSession, st: FState): string {
  const out = [`USAAIO Formula Groups, ${prettyDay(s.day, { month: 'short', day: 'numeric', year: 'numeric' })}`, `Group ${s.group}${s.mode === 'redo' ? ', second round on the missed concepts' : s.counts ? '' : ', selected concepts'}`, '']
  s.results.forEach((r, k) => {
    out.push(`${k + 1}. ${plain(conceptById.get(r.c)!.name)}`, `   Recall: ${RECALL[r.recall]}`, `   Problem: ${r.ok ? 'right on the first try' : r.given.length ? 'missed' : 'not tried'}`)
    if (!r.ok) {
      const p = problemOf(s.slots[r.i])
      out.push(`   Question: ${plain(p.q)}${p.boxes.t === 'yesno' ? ' ' + p.boxes.ms.map((m, i) => `(${i + 1}) ${plain(`$${m}$`)}`).join(' ') : ''}`)
      if (r.given.length) out.push(`   My answer: ${answerLine(p, r.given)}`)
    }
  })
  out.push('', st.next ? `Next: Group ${st.next.group}` : 'Next: nothing is due, every concept is mastered')
  return out.join('\n')
}
