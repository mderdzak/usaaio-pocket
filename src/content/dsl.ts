import type { Rng } from '../core/rng'
import { gcd, toFrac } from '../core/frac'
import type { Mistake } from './mistakes'

export type Diff = 1 | 2 | 3
export type Opt = [text: string, tag?: Mistake]
/** p holds the generator's raw numbers so tests can recompute the answer in a different way. */
interface Common { q: string; code?: string; hint: string; sol: string; p?: unknown }
export type Body =
  | (Common & { t: 'mc'; opts: Opt[] })
  | (Common & { t: 'num'; a: number; wrong?: [number, Mistake][] })
  | (Common & { t: 'tf'; a: boolean; tag?: Mistake })
  | (Common & { t: 'spot'; lines: string[]; bad: number; tag?: Mistake })
  | (Common & { t: 'order'; steps: string[] })

/** Set `off: true` to retire an item: it leaves practice and future Daily Sets, but past sets still work. Never delete an item. */
export interface Item { id: string; sub: string; d: Diff; gen: boolean; make: (r: Rng) => Body; off?: boolean }
export interface Example { q: string; steps: string[]; code?: string }

type X = { p?: unknown; code?: string; tag?: Mistake; wrong?: [number, Mistake][] }
/** Multiple choice. The first option is the right one; the app shuffles them. */
export const mc = (q: string, opts: Opt[], hint: string, sol: string, x: X = {}): Body => ({ t: 'mc', q, opts, hint, sol, p: x.p, code: x.code })
export const num = (q: string, a: number, hint: string, sol: string, x: X = {}): Body => ({ t: 'num', q, a, hint, sol, wrong: x.wrong, p: x.p, code: x.code })
export const tf = (q: string, a: boolean, hint: string, sol: string, x: X = {}): Body => ({ t: 'tf', q, a, hint, sol, tag: x.tag, p: x.p, code: x.code })
export const spot = (q: string, lines: string[], bad: number, hint: string, sol: string, x: X = {}): Body => ({ t: 'spot', q, lines, bad, hint, sol, tag: x.tag, p: x.p })
export const ord = (q: string, steps: string[], hint: string, sol: string): Body => ({ t: 'order', q, steps, hint, sol })

/** Handwritten item. The id is "subtopic.number"; never reuse or renumber an id. */
export const s = (id: string, d: Diff, body: Body): Item => ({ id, sub: id.split('.')[0], d, gen: false, make: () => body })
/** Generated item: new numbers every time. */
export const g = (id: string, d: Diff, make: (r: Rng) => Body): Item => ({ id, sub: id.split('.')[0], d, gen: true, make })

// ---- math text helpers (all return LaTeX without the $ signs) ----
export const fr = (n: number, d = 1): string => {
  if (d < 0) { n = -n; d = -d }
  const k = gcd(n, d); n /= k; d /= k
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`
}
/** Any number as an integer or a stacked fraction. */
export const N = (x: number): string => { const f = toFrac(x); if (!f) throw new Error('not a simple number: ' + x); return fr(f[0], f[1]) }
/** Number in parentheses when negative. */
export const P = (x: number): string => (x < 0 ? `(${N(x)})` : N(x))
/** Signed term: "+ 3" or "- 3". */
export const S = (x: number): string => (x < 0 ? `- ${N(-x)}` : `+ ${N(x)}`)
/** Coefficient times a symbol: 1x is x, -1x is -x. */
export const C = (k: number, v: string): string => (k === 1 ? v : k === -1 ? `-${v}` : `${N(k)}${v}`)
export const SC = (k: number, v: string): string => (k < 0 ? `- ${C(-k, v)}` : `+ ${C(k, v)}`)
export const V = (xs: (number | string)[]): string => `\\langle ${xs.map(x => (typeof x === 'number' ? N(x) : x)).join(', ')} \\rangle`
export const M = (rows: (number | string)[][]): string => `\\begin{bmatrix} ${rows.map(r => r.map(x => (typeof x === 'number' ? N(x) : x)).join(' & ')).join(' \\\\ ')} \\end{bmatrix}`
export const dotS = (a: number[], b: number[]): string => a.map((x, i) => `${P(x)} \\cdot ${P(b[i])}`).join(' + ')
export const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0)
export const dot = (a: number[], b: number[]): number => sum(a.map((x, i) => x * b[i]))
export const plus = (xs: number[]): string => xs.map((x, i) => (i === 0 ? N(x) : S(x))).join(' ')

/** Build 4 options from numbers. Duplicates of earlier options are dropped and nearby slips fill the gaps. */
export function nopts(right: number, wrongs: [number, Mistake][], fmt: (x: number) => string = x => `$${N(x)}$`): Opt[] {
  const out: Opt[] = [[fmt(right)]]
  const has = (t: string) => out.some(o => o[0] === t)
  for (const [w, tag] of wrongs) { if (out.length < 4 && Number.isFinite(w) && !has(fmt(w))) out.push([fmt(w), tag]) }
  for (const w of [right + 1, right * 2, right - 1, right + 2, right + 3, right + 4]) {
    if (out.length < 4 && !has(fmt(w)) && (right < 0 || w >= 0)) out.push([fmt(w), 'arith'])
  }
  return out
}
/** Build options from texts, dropping duplicates, filled from spare texts. */
export function topts(right: string, wrongs: Opt[], spare: Opt[] = []): Opt[] {
  const out: Opt[] = [[right]]
  for (const o of [...wrongs, ...spare]) if (out.length < 4 && !out.some(x => x[0] === o[0])) out.push(o)
  return out
}
