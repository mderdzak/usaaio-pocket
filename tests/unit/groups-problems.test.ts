import { describe, expect, it } from 'vitest'
import { GROUPS } from '../../src/content/groups'
import { MAKERS, VARIANTS, type Maker, type Problem } from '../../src/content/group-problems'
import { isRight } from '../../src/core/groups'
import { plain } from '../../src/core/plain'
import { toFrac } from '../../src/core/frac'
import { Rng } from '../../src/core/rng'
import { renderAll } from './render'

/**
 * Every check reads the numbers from the text the person sees, and finds the answer in a different way than the generator:
 * by measuring slopes, searching, simulating or counting instead of using the formula. So a wrong formula, a wrong key and a
 * question that shows other numbers than it uses would all fail here.
 */
const RUNS = 700
const num = String.raw`-?(?:\\frac\{\d+\}\{\d+\}|\d+(?:\.\d+)?)`
const val = (t: string): number => { const m = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(t.trim()); return m ? (m[1] ? -1 : 1) * (+m[2] / +m[3]) : Number(t) }
const vecs = (t: string) => [...t.matchAll(/\\langle ([^\\]*(?:\\frac[^\\]*)*) \\rangle/g)].map(m => m[1].split(',').map(val))
const mats = (t: string) => [...t.matchAll(/\\begin\{bmatrix\} (.*?) \\end\{bmatrix\}/g)].map(m => m[1].split('\\\\').map(r => r.split('&').map(val)))
const after = (t: string, name: string): number => { const m = new RegExp(name + ' = (' + num + ')').exec(t); if (!m) throw new Error(`no ${name} in ${t}`); return val(m[1]) }
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0)
const mul = (A: number[][], x: number[]) => A.map(r => dot(r, x))
/** Turns shown math such as "-2x^2 + 3xy" into a function, without using the generator's own code. */
function readPoly(t: string): (x: number, y: number) => number {
  const js = t.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/(\d|\))(?=[xy])/g, '$1*').replace(/([xy](?:\^\d)?)(?=[xy])/g, '$1*').replace(/-\s*(?=[xy(])/g, '-1*').replace(/\^/g, '**')
  return new Function('x', 'y', `return ${js}`) as (x: number, y: number) => number
}
const slope = (f: (t: number) => number, h = 1e-4) => (f(h) - f(-h)) / (2 * h)
const gradAt = (f: (x: number[]) => number, x: number[]) => x.map((_, i) => slope(h => f(x.map((z, j) => (i === j ? z + h : z)))))
/** Highest point of a function with one peak. */
const peak = (f: (t: number) => number, lo: number, hi: number) => { for (let i = 0; i < 200; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (f(a) < f(b)) lo = a; else hi = b } return (lo + hi) / 2 }

const CHECKS: Record<Maker, (q: string, p: Problem) => number[]> = {
  // The closest point to b on the line through a.
  projection: q => { const [b, a] = vecs(q), t = peak(z => -a.reduce((s, x, i) => s + (b[i] - z * x) ** 2, 0), -50, 50); return a.map(x => t * x) },
  // Walk a tiny distance along d and measure the change of f per distance.
  directional: q => {
    const f = readPoly(/f\(x, y\) = ([^$]+)\$/.exec(q)![1]), [, x, y] = /at \$\((-?\d+), (-?\d+)\)\$/.exec(q)!.map(Number), [d] = vecs(q), h = 1e-5 / Math.hypot(...d)
    return [(f(x + h * d[0], y + h * d[1]) - f(x - h * d[0], y - h * d[1])) / (2 * h * Math.hypot(...d))]
  },
  descent: (q, p) => {
    const f = readPoly(/f\(x\) = ([^$]+)\$/.exec(q)![1]), g = (x: number) => slope(h => f(x + h, 0))
    if (p.boxes.t === 'num') { const x = after(q, 'x'); return [x - after(q, '\\\\eta') * g(x)] }
    // Run gradient descent with many rates and find the smallest and largest that still shrink x.
    const works = (e: number) => { let x = 1; for (let i = 0; i < 5000; i++) { x -= e * 2 * f(1, 0) * x; if (Math.abs(x) > 2) return false } return Math.abs(x) < 0.9 }
    let lo = 0, hi = 100; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (works(m) || m < 0.001) lo = m; else hi = m }
    expect([works(0), works(-0.01), works(0.003)]).toEqual([false, false, true])
    return [0, lo]
  },
  // Move along the constraint and look for the largest product.
  lagrange: (q, p) => {
    const m = /subject to \$(\d*)x \+ (\d*)y = (\d+)\$/.exec(q)!, a = Number(m[1] || 1), b = Number(m[2] || 1), c = Number(m[3]), y = (x: number) => (c - a * x) / b, x = peak(t => t * y(t), 0, c / a)
    return p.boxes.t === 'point' ? [x, y(x)] : [x * y(x)]
  },
  matgrad: q => {
    if (/= a\^T x\$/.test(q)) { const [a, x] = vecs(q); return gradAt(z => dot(a, z), x) }
    const [A] = mats(q)
    if (/x\^T A x/.test(q)) return gradAt(z => dot(z, mul(A, z)), vecs(q)[0])
    const [b, x] = vecs(q); return gradAt(z => mul(A, z).reduce((s, v, i) => s + (v - b[i]) ** 2, 0), x)
  },
  jacobian: (q, p) => {
    if (p.boxes.t === 'shape') { // build real maps of those sizes, run one after the other, and count outputs and inputs
      const size = (n: string) => { const m = new RegExp(`\\$${n}\\$ maps \\$\\\\mathbb\\{R\\}\\^(\\d)\\$ to \\$\\\\mathbb\\{R\\}\\^(\\d)\\$`).exec(q)!; return [+m[1], +m[2]] }
      const [gi, go] = size('G'), [fi, fo] = size('F'); expect(go).toBe(fi)
      const map = (i: number, o: number) => (x: number[]) => { expect(x.length).toBe(i); return Array.from({ length: o }, (_, r) => x.reduce((s, v, c) => s + v * (r + c + 1), 0)) }
      return [map(fi, fo)(map(gi, go)(Array(gi).fill(1))).length, gi]
    }
    const pick = (n: string) => mats(q.slice(q.indexOf(n + ' = ')))[0], G = pick('J_G(x)'), F = pick('J_F(G(x))')
    const both = (x: number[]) => mul(F, mul(G, x)), cols = [0, 1].map(j => [0, 1].map(i => slope(h => both([j ? 0 : h, j ? h : 0])[i])))
    return [cols[0][0], cols[1][0], cols[0][1], cols[1][1]]
  },
  // The slope of the real loss, measured. When only the sigmoid is given, weights that produce it are made first.
  logistic: q => {
    const [x, shown] = vecs(q), y = after(q, 'y'), loss = (w: number[]) => { const s = 1 / (1 + Math.exp(-dot(w, x))); return -(y * Math.log(s) + (1 - y) * Math.log(1 - s)) }
    if (shown) { expect(dot(shown, x)).toBe(0); return gradAt(loss, shown) }
    const s = after(q, '\\\\sigma\\(w\\^T x\\)'), z = Math.log(s / (1 - s)); return gradAt(loss, x.map(v => (v * z) / dot(x, x)))
  },
  // Positive definite means x'Ax > 0 for every direction x. Try them all around the circle.
  posdef: (_, p) => (p.boxes as { ms: string[] }).ms.map(m => { const [A] = mats(m); expect(A[0][1]).toBe(A[1][0]); let low = Infinity; for (let i = 0; i < 1440; i++) { const t = (Math.PI * i) / 1440, x = [Math.cos(t), Math.sin(t)]; low = Math.min(low, dot(x, mul(A, x))) } return low > 0.01 ? 1 : 0 }),
  // Two outcomes for X and two for Y with the right variances, and the variance of all four results.
  variance: q => {
    const X = Math.sqrt(after(q, '\\\\text\\{Var\\}\\(X\\)')), Y = Math.sqrt(after(q, '\\\\text\\{Var\\}\\(Y\\)')), m = /Var\}\((-?\d*)X ([+-]) (\d*)Y\)\$\./.exec(q)!, k = (t: string) => (t === '' ? 1 : t === '-' ? -1 : Number(t))
    const a = k(m[1]), b = k(m[3]) * (m[2] === '-' ? -1 : 1), v = [-1, 1].flatMap(i => [-1, 1].map(j => a * (7 + i * X) + b * (3 + j * Y))), mean = v.reduce((s, z) => s + z, 0) / 4
    return [v.reduce((s, z) => s + (z - mean) ** 2, 0) / 4]
  },
  // Go through every row of successes and failures.
  binomial: q => { const m = new RegExp(`probability \\$(${num})\\$.*exactly (\\d) success(?:es)? in (\\d) tries`).exec(q)!, p = val(m[1]), k = +m[2], n = +m[3]; let t = 0; for (let z = 0; z < 2 ** n; z++) { const on = [...z.toString(2)].filter(c => c === '1').length; if (on === k) t += p ** on * (1 - p) ** (n - on) } return [t] },
  // The highest point of the posterior.
  map: q => { const m = /Beta\}\((\d+), (\d+)\).*see (\d+) heads? in (\d+) flips/.exec(q)!, [a, b, k, n] = m.slice(1).map(Number); return [peak(p => (k + a - 1) * Math.log(p) + (n - k + b - 1) * Math.log(1 - p), 1e-12, 1 - 1e-12)] },
  // Count up until the bound is small enough. The given log and the exact one must agree.
  hoeffding: q => {
    const e = after(q, '\\\\varepsilon'), conf = Number(/with (\d+)%/.exec(q)![1]), L = Number(/= (\d\.\d\d)\$\.$/.exec(q)![1]), least = (allow: number) => { let n = 1; while (2 * Math.exp(-2 * n * e * e) > allow * (1 + 1e-9)) n++; return n }
    const n = least(2 * Math.exp(-L)); expect(least(1 - conf / 100)).toBe(n); return [n]
  },
}
const shown = (x: number) => { const f = toFrac(x, 2000)!; return f[1] === 1 ? String(f[0]) : `${f[0]}/${f[1]}` }

describe('formula problems agree with a second method', () => {
  it('every concept has a generator and every generator has a check', () => { for (const c of GROUPS.flatMap(g => g.concepts)) expect(CHECKS[c.problem], c.id).toBeTruthy(); expect(Object.keys(CHECKS).sort()).toEqual(Object.keys(MAKERS).sort()) })
  for (const id of Object.keys(MAKERS) as Maker[]) for (let v = 0; v < (VARIANTS[id] ?? 1); v++) it(`${id} ${v}: ${RUNS} problems`, () => {
    const kinds = new Set<string>()
    for (let i = 0; i < RUNS; i++) {
      const p = MAKERS[id](new Rng(`test ${id} ${v} ${i}`), v), at = `${id} ${v} ${i}: ${p.q} ${JSON.stringify(p.a)}`, want = CHECKS[id](p.q, p)
      kinds.add(p.q + JSON.stringify(p.boxes))
      expect(want.length, at).toBe(p.a.length)
      want.forEach((w, k) => expect(Math.abs(w - p.a[k]), `${at}, the second method says ${want}`).toBeLessThan(1e-4 * Math.max(1, Math.abs(w))))
      // The key itself is accepted, as a fraction and as a decimal, and a near miss is not.
      expect(isRight(p, p.a.map(shown)), at).toBe(true); expect(isRight(p, p.a.map(x => String(Number(x.toFixed(6))))), at).toBe(true)
      expect(isRight(p, p.a.map((x, k) => (k ? shown(x) : p.boxes.t === 'yesno' ? String(1 - x) : shown(x + 1)))), at).toBe(false)
      // Small enough for the head.
      for (const x of p.a) { const f = toFrac(x, 250); expect(f !== null && Math.abs(x) <= 1100, `${at}: awkward`).toBe(true) }
      if (i < 150) {
        const hints = [p.a.map(x => x + 1), p.a.map(x => -x), p.a.map(x => 2 * x), p.a.map(() => 0), [...p.a].reverse()].map(g => p.next(g))
        for (const h of hints) { expect(h.length).toBeGreaterThan(20); expect(h, `${at}: a hint gives a number away: ${h}`).not.toMatch(/\d{2}|=/) }
        for (const t of [p.q, ...p.sol, ...hints]) { renderAll(t); expect(t.replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, ''), t).not.toMatch(/-|–|—/); }
        expect(plain(p.q), p.q).not.toMatch(/[\\${}]|undefined|NaN/)
      }
    }
    expect(kinds.size, 'variety').toBeGreaterThanOrEqual(id === 'hoeffding' ? 9 : 20)
  })
})

describe('the mix of problems', () => {
  const many = (id: Maker, v = 0) => Array.from({ length: 1500 }, (_, i) => MAKERS[id](new Rng(`mix ${i}`), v))
  it('positive definite: none to all three, zero determinants, and positive determinants with a negative trace', () => {
    const count = [0, 0, 0, 0]; let zero = 0, neg = 0
    for (const p of many('posdef')) { count[p.a.reduce((a, b) => a + b)]++; const ms = (p.boxes as { ms: string[] }).ms.map(m => mats(m)[0]); if (ms.some(m => m[0][0] * m[1][1] === m[0][1] ** 2)) zero++; if (ms.some(m => m[0][0] * m[1][1] > m[0][1] ** 2 && m[0][0] + m[1][1] < 0)) neg++ }
    for (const n of count) expect(n).toBeGreaterThan(250); expect(zero).toBeGreaterThan(300); expect(neg).toBeGreaterThan(300)
  })
  it('variance: negative numbers often. Logistic: both labels. Binomial: 2 to 5 tries', () => {
    expect(many('variance').filter(p => /Var\}\([^)]*-/.test(p.q)).length).toBeGreaterThan(900)
    for (const v of [0, 1]) for (const y of [0, 1]) expect(many('logistic', v).filter(p => p.q.includes(`y = ${y}$`)).length).toBeGreaterThan(500)
    for (const n of [2, 3, 4, 5]) expect(many('binomial').filter(p => p.q.includes(`in ${n} tries`)).length).toBeGreaterThan(50)
  })
  it('quadratic gradients come with and without symmetry', () => { const s = many('matgrad', 1).filter(p => { const [A] = mats(p.q); return A[0][1] === A[1][0] }).length; expect(s).toBeGreaterThan(300); expect(s).toBeLessThan(900) })
})

describe('the formula texts', () => {
  it('render, explain every variable, and hold no dashes', () => {
    for (const c of GROUPS.flatMap(g => g.concepts)) {
      expect(c.vars.length, c.id).toBeGreaterThan(1); expect(c.mistakes.length, c.id).toBeGreaterThan(0); expect(c.why, c.id).toMatch(/^[A-Z].*\.$/)
      for (const t of [c.name, c.why, ...c.mistakes, ...c.tex.map(x => `$$${x}$$`), ...c.vars.flatMap(([s, m]) => [`$${s}$`, m])]) { renderAll(t); expect(t.replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, ''), t).not.toMatch(/-|–|—/) }
      expect(plain(c.name), c.id).not.toMatch(/[\\${}]/)
    }
    const ids = GROUPS.flatMap(g => g.concepts.map(c => c.id)); expect(new Set(ids).size).toBe(ids.length)
  })
})
