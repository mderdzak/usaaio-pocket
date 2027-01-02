import type { Rng } from '../core/rng'
import { C, dot, M, N, P, S, SC, V } from './dsl'

/** What the answer area looks like. Each box takes one number. `yesno` takes 1 for yes and 0 for no. */
export type Boxes = { t: 'num'; label?: string } | { t: 'vec'; n: number } | { t: 'point' } | { t: 'range' } | { t: 'shape' } | { t: 'mat' } | { t: 'yesno'; ms: string[] }
export interface Problem {
  q: string; boxes: Boxes; a: number[]
  /** After a first wrong answer: what to do next, in words. It never gives a number away. */
  next: (given: number[]) => string
  /** The full solution, step by step. The last step holds the answer. */
  sol: string[]
}
const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9)
const times = (k: number, a: number[]) => a.map(x => k * x)
/** Cleans up floating point dust: 0.1 * 3 is 0.3, and there is no negative zero. */
const clean = (x: number) => { const y = Math.round(x * 1e9) / 1e9; return y === 0 ? 0 : y }
const D = (x: number) => String(clean(x))
const DP = (x: number) => (x < 0 ? `(${D(x)})` : D(x))
const DS = (x: number) => (x < 0 ? `- ${D(-x)}` : `+ ${D(x)}`)
const DV = (xs: number[]) => V(xs.map(D))
type M2 = [[number, number], [number, number]]
const mv = (A: M2, x: number[]) => A.map(r => dot(r, x))
const T = (A: M2): M2 => [[A[0][0], A[1][0]], [A[0][1], A[1][1]]]
const mm = (A: M2, B: M2): M2 => A.map(r => [r[0] * B[0][0] + r[1] * B[1][0], r[0] * B[0][1] + r[1] * B[1][1]]) as M2
const mat = (r: Rng, lo: number, hi: number): M2 => [[r.int(lo, hi), r.int(lo, hi)], [r.int(lo, hi), r.int(lo, hi)]]
const dots = (a: number[], b: number[]) => a.map((x, i) => `${P(x)} \\cdot ${P(b[i])}`).join(' + ')

/** Each generator gets the random source and a variant number. Variants take turns, see VARIANTS. */
const makers = {
  projection(r: Rng): Problem {
    for (;;) {
      const n = r.int(1, 4) === 1 ? 3 : 2, a = Array.from({ length: n }, () => r.int(-3, 3)), b = Array.from({ length: n }, () => r.int(-5, 5))
      const aa = dot(a, a), ab = dot(a, b), k = ab / aa
      if (a.filter(Boolean).length < 2 || aa > 14 || !k || Math.abs(k) > 4 || !Number.isInteger(2 * k) || same(times(k, a), b)) continue
      const ans = times(k, a).map(clean), bb = dot(b, b)
      return {
        q: `Project $b = ${V(b)}$ onto $a = ${V(a)}$.`, boxes: { t: 'vec', n }, a: ans,
        next: g => g.every(x => Math.abs(x - k) < 1e-9) ? 'That is only the scale factor. Multiply the whole vector $a$ by it.'
          : same(g, times(ab / bb, b)) ? 'That lies along $b$. The answer has to lie along $a$, so scale $a$ and divide by $a$ dotted with itself.'
            : same(g, times(ab, a)) ? 'Divide by $a$ dotted with itself.'
              : same(g, times(-k, a)) ? 'Check the sign of $a$ dotted with $b$.'
                : 'Find $a$ dotted with $b$ and $a$ dotted with itself again. Their ratio is the number that scales $a$.',
        sol: [`$a \\cdot b = ${dots(a, b)} = ${N(ab)}$`, `$a \\cdot a = ${dots(a, a)} = ${N(aa)}$`, `The scale factor is $${N(k)}$.`, `The projection is $${N(k)} \\cdot ${V(a)} = ${V(ans)}$.`],
      }
    }
  },

  directional(r: Rng): Problem {
    const mono = (i: number, j: number) => (i ? (i > 1 ? `x^${i}` : 'x') : '') + (j ? (j > 1 ? `y^${j}` : 'y') : '')
    type Term = [c: number, i: number, j: number]
    const poly = (ts: Term[]) => {
      const t = ts.filter(z => z[0])
      if (!t.length) return '0'
      return t.map(([c, i, j], k) => { const m = mono(i, j); return m ? (k ? SC(c, m) : C(c, m)) : k ? S(c) : N(c) }).join(' ')
    }
    const at = (ts: Term[], x: number, y: number) => ts.reduce((s, [c, i, j]) => s + c * x ** i * y ** j, 0)
    for (;;) {
      const shapes: [number, number][][] = [[[2, 0], [0, 2]], [[2, 0], [1, 1]], [[1, 1], [0, 2]], [[2, 0], [0, 1]], [[1, 0], [0, 2]], [[1, 1], [0, 1]], [[2, 1]]]
      const f = r.pick(shapes).map(([i, j]): Term => [r.nz(-3, 4), i, j]), x = r.int(-3, 3), y = r.int(-3, 3)
      const fx = f.map(([c, i, j]): Term => [c * i, i - 1, j]).filter(t => t[0]), fy = f.map(([c, i, j]): Term => [c * j, i, j - 1]).filter(t => t[0])
      const g = [at(fx, x, y), at(fy, x, y)], m = r.int(1, 2), d = r.pick([[3, 4], [4, 3]]).map(z => z * m * (r.int(1, 3) === 1 ? -1 : 1)), L = 5 * m, a = clean(dot(g, d) / L)
      if (!a || Math.abs(a) > 20 || g.some(z => Math.abs(z) > 20)) continue
      return {
        q: `Let $f(x, y) = ${poly(f)}$. Find the directional derivative at $(${x}, ${y})$ in the direction of $${V(d)}$.`, boxes: { t: 'num' }, a: [a],
        next: ([v]) => Math.abs(v - dot(g, d)) < 1e-9 ? 'The direction you used is too long. Divide it by its length first, then take the dot product.'
          : Math.abs(v + a) < 1e-9 ? 'Check the signs in the dot product.'
            : 'Find both partial derivatives at the point. Then make the direction length 1 and take the dot product.',
        sol: [`$\\nabla f = ${V([poly(fx), poly(fy)])}$, which is $${V(g)}$ at the point.`, `The direction has length $${L}$, so $u = ${V(d.map(z => z / L))}$.`, `$D_u f = \\frac{${g.map((z, i) => `${P(z)} \\cdot ${P(d[i])}`).join(' + ')}}{${L}} = ${N(a)}$`],
      }
    }
  },

  descent(r: Rng, v: number): Problem {
    if (v === 1) {
      const c = r.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 16, 20, 25, 30, 40, 50, 0.5, 0.25, 1.5, 2.5]), hi = 1 / c
      return {
        q: `Gradient descent runs on $f(x) = ${C(c, 'x^2')}$ from a start with $x \\ne 0$. For which learning rates $\\eta$ does it converge to the minimum? Give both ends.`, boxes: { t: 'range' }, a: [0, hi],
        next: ([lo, up]) => Math.abs(up - hi) < 1e-9 && lo !== 0 ? 'The top end is right. Now think about the smallest step that still moves downhill.'
          : Math.abs(up - hi / 2) < 1e-9 ? 'That rate lands on the minimum in one step. Larger rates can jump past it and still converge, so find where that stops.'
            : 'Write one update and factor out $x$. The number in front of $x$ must have size less than 1.',
        sol: [`$f'(x) = ${C(2 * c, 'x')}$`, `One step gives $x_{\\text{new}} = (1 - ${C(2 * c, '\\eta')}) \\, x$.`, `It shrinks when $|1 - ${C(2 * c, '\\eta')}| < 1$, so $${C(2 * c, '\\eta')}$ must be between $0$ and $2$.`, `$0 < \\eta < ${N(hi)}$`],
      }
    }
    for (;;) {
      const a = r.int(1, 4), b = r.int(-6, 6), x = r.nz(-5, 5), e = r.pick([0.1, 0.2, 0.5, 0.25, 0.05]), s = 2 * a * x + b, step = clean(e * s), ans = clean(x - step)
      if (!s || Math.abs(s) > 30 || !Number.isInteger(clean(step * 10))) continue
      return {
        q: `Take one gradient descent step on $f(x) = ${C(a, 'x^2')}${b ? ' ' + SC(b, 'x') : ''}$ from $x = ${x}$ with $\\eta = ${D(e)}$. What is $x_{\\text{new}}$?`, boxes: { t: 'num' }, a: [ans],
        next: ([g]) => Math.abs(g - clean(x + step)) < 1e-9 ? 'You moved uphill. Subtract the step instead of adding it.'
          : Math.abs(g - step) < 1e-9 ? 'That is only the step. Subtract it from where you started.'
            : Math.abs(g - (x - s)) < 1e-9 ? 'Multiply the slope by the learning rate before you subtract.'
              : 'Find the slope at the starting point, multiply it by the learning rate, and subtract that from the start.',
        sol: [`$f'(x) = ${C(2 * a, 'x')}${b ? ' ' + S(b) : ''}$, so $f'(${x}) = ${s}$.`, `The step is $${D(e)} \\cdot ${DP(s)} = ${D(step)}$.`, `$x_{\\text{new}} = ${x} ${DS(-step)} = ${D(ans)}$`],
      }
    }
  },

  lagrange(r: Rng, v: number): Problem {
    for (;;) {
      const p = r.int(1, 5), q = r.int(1, 5), x = r.int(1, 10), y = r.int(1, 10), c = 2 * p * x
      if (p * x !== q * y || c > 60 || x * y < 2) continue
      const con = `$${C(p, 'x')} ${SC(q, 'y')} = ${c}$ with $x, y > 0$`, half = [`$\\nabla f = \\lambda \\nabla g$ gives $y = ${C(p, '\\lambda')}$ and $x = ${C(q, '\\lambda')}$.`, `So $${C(p, 'x')} = ${C(q, 'y')}$. Each one is half of $${c}$, which is $${c / 2}$.`]
      if (v === 0) return {
        q: `Maximize $xy$ subject to ${con}. At which point is the maximum?`, boxes: { t: 'point' }, a: [x, y],
        next: g => x !== y && same(g, [y, x]) ? 'You have the two numbers the wrong way around. Check which one goes with which coefficient.'
          : same(g, [c / p, c / q]) ? 'Each of those uses up the whole constraint alone. At the best point the two terms share it equally.'
            : 'Set the two gradients parallel. That tells you how the two terms of the constraint compare.',
        sol: [...half, `$x = ${x}$ and $y = ${y}$`],
      }
      return {
        q: `Find the maximum value of $xy$ subject to ${con}.`, boxes: { t: 'num' }, a: [x * y],
        next: ([g]) => g === x || g === y ? 'That is one coordinate of the best point. The question asks for the value of $xy$ there.'
          : 'Find the best point first. The two terms of the constraint are equal there. Then multiply its coordinates.',
        sol: [...half, `The best point is $x = ${x}$, $y = ${y}$.`, `The maximum is $xy = ${x * y}$.`],
      }
    }
  },

  matgrad(r: Rng, v: number): Problem {
    for (;;) {
      const x = [r.int(-3, 3), r.int(-3, 3)]
      if (!x[0] && !x[1]) continue
      if (v === 0) {
        const a = [r.nz(-9, 9), r.nz(-9, 9)]
        if (same(a, x)) continue
        return {
          q: `Let $f(x) = a^T x$ with $a = ${V(a)}$. Find $\\nabla f$ at $x = ${V(x)}$.`, boxes: { t: 'vec', n: 2 }, a,
          next: g => same(g, x) ? 'That is the point. Ask how fast $f$ changes when one entry of $x$ changes.' : 'Write $f$ out as a sum and take the derivative for each entry of $x$. The point does not matter here.',
          sol: [`$f(x) = ${C(a[0], 'x_1')} ${SC(a[1], 'x_2')}$`, `The derivatives for $x_1$ and $x_2$ are the numbers in front, at any point.`, `$\\nabla f = a = ${V(a)}$`],
        }
      }
      if (v === 1) {
        const A = mat(r, -3, 4); if (r.int(1, 3) === 1) A[1][0] = A[0][1]
        const s: M2 = [[2 * A[0][0], A[0][1] + A[1][0]], [A[0][1] + A[1][0], 2 * A[1][1]]], ans = mv(s, x).map(clean), sym = A[0][1] === A[1][0]
        if (ans.some(z => Math.abs(z) > 30) || (!ans[0] && !ans[1]) || (!A[0][1] && !A[1][0])) continue
        return {
          q: `Let $f(x) = x^T A x$ with $$A = ${M(A)}.$$ Find $\\nabla f$ at $x = ${V(x)}$.`, boxes: { t: 'vec', n: 2 }, a: ans,
          next: g => !sym && same(g, times(2, mv(A, x))) ? 'That shortcut needs a symmetric matrix. Here you have to add the transpose.'
            : same(g, mv(A, x)) ? 'You used the matrix only once. Add its transpose before you multiply by $x$.'
              : 'Add the matrix and its transpose first, then multiply the sum by $x$.',
          sol: [`$$A + A^T = ${M(s)}$$`, `Multiply by $x = ${V(x)}$: $${dots(s[0], x)} = ${ans[0]}$ and $${dots(s[1], x)} = ${ans[1]}$.`, `$\\nabla f = ${V(ans)}$`],
        }
      }
      const A = mat(r, -2, 3), e = [r.int(-3, 3), r.int(-3, 3)], b = mv(A, x).map((z, i) => z - e[i]), Ax = mv(A, x).map(clean), half = mv(T(A), e).map(clean), ans = times(2, half).map(clean)
      if ((!half[0] && !half[1]) || same(half, mv(A, e)) || b.some(z => Math.abs(z) > 12) || ans.some(z => Math.abs(z) > 30)) continue
      return {
        q: `Let $f(x) = \\|Ax - b\\|^2$ with $$A = ${M(A)}$$ and $b = ${V(b)}$. Find $\\nabla f$ at $x = ${V(x)}$.`, boxes: { t: 'vec', n: 2 }, a: ans,
        next: g => same(g, half) ? 'You are missing the factor that comes from the square.'
          : same(g, times(2, mv(A, e))) || same(g, mv(A, e)) ? 'Use the transpose of the matrix in front, not the matrix itself.'
            : same(g, times(-1, ans)) || same(g, times(-1, half)) ? 'Check the order of the subtraction. It is $Ax$ first, then minus $b$.'
              : 'Find $Ax - b$ first. Then multiply it by the transpose of $A$, and double the result.',
        sol: [`$Ax = ${V(Ax)}$, so $Ax - b = ${V(e)}$.`, `$A^T$ times that: $${dots(T(A)[0], e)} = ${half[0]}$ and $${dots(T(A)[1], e)} = ${half[1]}$.`, `Double it: $\\nabla f = ${V(ans)}$`],
      }
    }
  },

  jacobian(r: Rng, v: number): Problem {
    if (v === 0) {
      const [k, n, m] = r.sample([2, 3, 4, 5, 6, 7, 8, 9], 3), G = `$G$ maps $\\mathbb{R}^${k}$ to $\\mathbb{R}^${n}$`, F = `$F$ maps $\\mathbb{R}^${n}$ to $\\mathbb{R}^${m}$`
      return {
        q: `${r.bool() ? `${G} and ${F}` : `${F} and ${G}`}. What is the shape of the Jacobian of $F \\circ G$? Give rows, then columns.`, boxes: { t: 'shape' }, a: [m, k],
        next: g => same(g, [k, m]) ? 'You have the two numbers the wrong way around. Outputs give the rows and inputs give the columns.'
          : g.includes(n) ? 'The size in the middle cancels when the two Jacobians are multiplied. Look at the first input and the last output.'
            : 'Follow the map from start to end. Count the outputs of the last function for the rows and the inputs of the first one for the columns.',
        sol: [`$J_F$ is $${m} \\times ${n}$ and $J_G$ is $${n} \\times ${k}$.`, `The product $J_F J_G$ loses the middle size $${n}$.`, `The Jacobian of $F \\circ G$ is $${m} \\times ${k}$.`],
      }
    }
    for (;;) {
      const F = mat(r, -2, 3), G = mat(r, -2, 3), A = mm(F, G).map(z => z.map(clean)) as M2, B = mm(G, F)
      if (same(A.flat(), B.flat()) || A.flat().some(z => Math.abs(z) > 15) || [F, G, A].some(z => z.flat().filter(Boolean).length < 3)) continue
      const g = `$$J_G(x) = ${M(G)}$$`, f = `$$J_F(G(x)) = ${M(F)}$$`
      return {
        q: `At a point $x$, ${r.bool() ? g + ' and ' + f : f + ' and ' + g} Find the Jacobian of $F \\circ G$ at $x$.`, boxes: { t: 'mat' }, a: A.flat(),
        next: z => same(z, B.flat()) ? 'You multiplied in the wrong order. The function that runs first goes on the right.'
          : same(z, [A[0][0], A[1][0], A[0][1], A[1][1]]) ? 'Your rows and columns are swapped.'
            : same(z, F.flat().map((q, i) => q * G.flat()[i])) ? 'Do not multiply entry by entry. Each row of the left matrix meets each column of the right one.'
              : 'Put the Jacobian of $F$ on the left and the one of $G$ on the right. Then take each row times each column.',
        sol: [`$G$ runs first, so its matrix goes on the right: $J_F(G(x)) \\, J_G(x)$.`, `Top row: $${dots(F[0], T(G)[0])} = ${A[0][0]}$ and $${dots(F[0], T(G)[1])} = ${A[0][1]}$.`, `Bottom row: $${dots(F[1], T(G)[0])} = ${A[1][0]}$ and $${dots(F[1], T(G)[1])} = ${A[1][1]}$.`, `$$J_{F \\circ G}(x) = ${M(A)}$$`],
      }
    }
  },

  logistic(r: Rng, v: number): Problem {
    for (;;) {
      const y = r.int(0, 1), n = r.int(1, 4) === 1 ? 3 : 2, big = v === 1, x = Array.from({ length: n }, () => (big ? r.pick([1, 2, 3, 4, 5, 10, 20]) * (r.bool() ? 1 : -1) : r.nz(-6, 6)))
      const w = Array.from({ length: n }, () => r.nz(-4, 4)), s = big ? r.pick([0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]) : 0.5
      if (!big && dot(w, x)) continue
      if (new Set(x.map(Math.abs)).size < 2) continue
      const e = clean(s - y), a = x.map(z => clean(e * z))
      return {
        q: `One example has $x = ${V(x)}$ and $y = ${y}$. ${big ? `The model gives $\\sigma(w^T x) = ${D(s)}$.` : `The weights are $w = ${V(w)}$.`} Find the gradient of the cross entropy loss for $w$.`, boxes: { t: 'vec', n }, a,
        next: g => same(g, times(-1, a)) ? 'Your error has the wrong sign. Take the prediction minus the label.'
          : g.every(z => Math.abs(z - e) < 1e-9) ? 'That is only the error. Multiply it by the whole vector $x$.'
            : y === 1 && same(g, times(s, x).map(clean)) ? 'You used the prediction alone. Subtract the label from it first.'
              : big ? 'Take the prediction minus the label, then multiply $x$ by that number.' : 'Find $w^T x$ first and put it into the sigmoid. Then take the prediction minus the label, and multiply $x$ by that.',
        sol: [...(big ? [] : [`$w^T x = ${dots(w, x)} = 0$, so $\\sigma = 0.5$.`]), `The error is $\\sigma - y = ${D(s)} - ${y} = ${D(e)}$.`, `The gradient is $${DP(e)} \\cdot ${V(x)} = ${DV(a)}$.`],
      }
    }
  },

  posdef(r: Rng): Problem {
    type S2 = [a: number, b: number, d: number]
    const det = ([a, b, d]: S2) => a * d - b * b, tr = ([a, , d]: S2) => a + d, yes = (z: S2) => tr(z) > 0 && det(z) > 0
    const find = (ok: (z: S2) => boolean): S2 => { for (;;) { const z: S2 = [r.int(-6, 9), r.nz(-6, 6), r.int(-6, 9)]; if (ok(z)) return z } }
    const no: ((z: S2) => boolean)[] = [z => det(z) === 0 && tr(z) > 0, z => det(z) > 0 && tr(z) < 0, z => det(z) < 0 && tr(z) > 0 && z[0] > 0 && z[2] > 0, z => det(z) < 0]
    for (;;) {
      const k = r.int(0, 3), bad = r.shuffle(no).slice(0, 3 - k), ms = r.shuffle([...Array.from({ length: k }, () => find(yes)), ...bad.map(find)])
      if (new Set(ms.map(String)).size < 3) continue
      const a = ms.map(z => (yes(z) ? 1 : 0)), tex = ms.map(([p, q, s]) => M([[p, q], [q, s]]))
      return {
        q: 'Which of these symmetric matrices are positive definite? Answer for each one.', boxes: { t: 'yesno', ms: tex }, a,
        next: g => {
          const off = ms.filter((_, i) => g[i] !== a[i])
          return off.some(z => !yes(z) && det(z) > 0) ? 'A determinant above zero is not enough. Look at the sign of every trace too.'
            : off.some(z => det(z) === 0) ? 'Work out each determinant exactly. Zero does not count as positive.'
              : 'Work out the trace and the determinant of each matrix again. Both must be above zero.'
        },
        sol: ms.map((z, i) => `Matrix ${i + 1}: the trace is $${tr(z)}$ and the determinant is $${z[0]} \\cdot ${P(z[2])} - ${P(z[1])}^2 = ${det(z)}$. ${yes(z) ? 'Both are positive, so yes.' : 'They are not both positive, so no.'}`),
      }
    }
  },

  variance(r: Rng): Problem {
    for (;;) {
      const a = r.nz(-5, 5), b = r.int(1, 5) * (r.int(1, 10) <= 6 ? -1 : 1), X = r.int(1, 9), Y = r.int(1, 9), p = a * a * X, q = b * b * Y, v = p + q
      if ((Math.abs(a) === 1 && Math.abs(b) === 1) || p > 130 || q > 130) continue
      return {
        q: `$X$ and $Y$ are independent, with $\\text{Var}(X) = ${X}$ and $\\text{Var}(Y) = ${Y}$. Find $\\text{Var}(${C(a, 'X')} ${SC(b, 'Y')})$.`, boxes: { t: 'num' }, a: [v],
        next: ([g]) => g === p - q || g === q - p ? 'Variances of independent parts always add, also when there is a minus sign.'
          : g === a * X + b * Y || g === Math.abs(a) * X + Math.abs(b) * Y ? 'Square the numbers in front before you multiply.'
            : g === a * a + b * b ? 'You squared the numbers in front. Now multiply each square by its variance.'
              : 'Square each number in front, multiply it by its own variance, and add the two parts.',
        sol: [`$${P(a)}^2 \\cdot ${X} = ${p}$`, `$${P(b)}^2 \\cdot ${Y} = ${q}$`, `$\\text{Var}(${C(a, 'X')} ${SC(b, 'Y')}) = ${p} + ${q} = ${v}$`],
      }
    }
  },

  binomial(r: Rng): Problem {
    const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n, k - 1) * (n - k + 1)) / k)
    const [t, d] = r.pick([[1, 2], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]]), n = r.int(2, d === 2 ? 5 : d === 3 ? 4 : 3), k = r.int(1, n - 1), c = choose(n, k), one = (t ** k * (d - t) ** (n - k)) / d ** n
    return {
      q: `Each try succeeds with probability $${N(t / d)}$, and the tries are independent. What is the probability of exactly ${k} ${k === 1 ? 'success' : 'successes'} in ${n} tries?`, boxes: { t: 'num' }, a: [c * one],
      next: ([g]) => Math.abs(g - one) < 1e-9 ? 'That is the probability of one exact order. Multiply by the number of orders.'
        : Math.abs(g - c * (t / d) ** k) < 1e-9 ? 'You left out the tries that fail. Each one has its own probability.'
          : 'Find the probability of one exact order of successes and failures. Then count how many orders there are.',
      sol: [`There are $\\binom{${n}}{${k}} = ${c}$ orders.`, `One order has probability $\\left(${N(t / d)}\\right)^${k} \\left(${N(1 - t / d)}\\right)^${n - k} = \\frac{${t ** k * (d - t) ** (n - k)}}{${d ** n}}$.`, `$P(${k}) = ${c} \\cdot \\frac{${t ** k * (d - t) ** (n - k)}}{${d ** n}} = ${N(c * one)}$`],
    }
  },

  map(r: Rng): Problem {
    for (;;) {
      const a = r.int(2, 6), b = r.int(2, 6), n = r.int(3, 15), k = r.int(0, n), top = k + a - 1, bot = n + a + b - 2, v = top / bot
      const slips = [k / n, (k + a) / (n + a + b), (k + a) / bot, top / (n + a + b)]
      if (slips.some(s => Math.abs(s - v) < 1e-9)) continue
      return {
        q: `A coin has a $\\text{Beta}(${a}, ${b})$ prior on its chance of heads. You see ${k} ${k === 1 ? 'head' : 'heads'} in ${n} flips. What is the MAP estimate?`, boxes: { t: 'num' }, a: [v],
        next: ([g]) => Math.abs(g - slips[0]) < 1e-9 ? 'That uses only the flips. Bring in the prior as extra heads and extra tails.'
          : Math.abs(g - slips[1]) < 1e-9 ? 'That is the mean of the posterior. The MAP estimate is its peak, which takes a little off the top and the bottom.'
            : Math.abs(g - slips[2]) < 1e-9 ? 'The bottom is right. Check what gets taken off the top.'
              : Math.abs(g - slips[3]) < 1e-9 ? 'The top is right. Check what gets taken off the bottom.'
                : 'Add the prior to the counts. Then take off what the formula takes off, on the top and on the bottom.',
        sol: [`Top: $${k} + ${a} - 1 = ${top}$`, `Bottom: $${n} + ${a} + ${b} - 2 = ${bot}$`, `$\\hat{p} = \\frac{${top}}{${bot}}${N(v) === `\\frac{${top}}{${bot}}` ? '' : ` = ${N(v)}`}$`],
      }
    }
  },

  hoeffding(r: Rng): Problem {
    // Whole numbers only, so rounding up is exact: n = L / (2 e^2) with L and e both in hundredths.
    const [conf, L] = r.pick([[90, 300], [95, 369], [99, 530]]), e = r.pick([5, 10, 20]), x = (50 * L) / (e * e), n = Math.ceil(x), l = (L / 100).toFixed(2), eps = D(e / 100)
    return {
      q: `Samples are independent and between 0 and 1. What is the smallest $n$ for which Hoeffding guarantees an error below $\\varepsilon = ${eps}$ with ${conf}% confidence? Use $\\ln \\frac{2}{\\delta} = ${l}$.`, boxes: { t: 'num' }, a: [n],
      next: ([g]) => Math.abs(g - x) < 0.51 ? 'You are very close. Think about which way to round so the guarantee still holds.'
        : Math.abs(g - 2 * x) < 1.01 ? 'You are missing the 2 that stands next to $n$ in the exponent.'
          : 'Set the bound equal to the chance of error you allow and solve for $n$. You get the log divided by twice the squared error.',
      sol: [`$n \\ge \\frac{\\ln \\frac{2}{\\delta}}{2 \\varepsilon^2} = \\frac{${l}}{2 \\cdot ${eps}^2}$`, `The bottom is $${D((2 * e * e) / 10000)}$, which gives $${D(x)}$.`, `${x === n ? 'That is already a whole number' : 'Round up'}, so $n = ${n}$.`],
    }
  },
}
export type Maker = keyof typeof makers
export const MAKERS: Record<Maker, (r: Rng, v: number) => Problem> = makers
/** Generators with more than one kind of question go through them in turn. */
export const VARIANTS: Partial<Record<Maker, number>> = { descent: 2, lagrange: 2, matgrad: 3, jacobian: 2, logistic: 2 }
