import { g, s, mc, num, tf, spot, ord, V, M, N, P, S, C, SC, dot, dotS, nopts, topts, sum, type Example, type Item } from './dsl'
const R = String.raw
const I2 = [[1, 0], [0, 1]]
const det2 = (A: number[][]) => A[0][0] * A[1][1] - A[0][1] * A[1][0]
const TR = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]]

export const items: Item[] = [
  // ---------------- systems ----------------
  g('rank.1', 1, r => {
    const kind = r.int(0, 3); let A: number[][]
    if (kind === 0) A = [[0, 0], [0, 0]]
    else if (kind === 1) { const a = r.nz(-3, 3), b = r.nz(-3, 3), k = r.nz(-2, 3); A = [[a, b], [a * k, b * k]] }
    else { do A = [[r.nz(-3, 4), r.nz(-3, 4)], [r.nz(-3, 4), r.nz(-3, 4)]]; while (det2(A) === 0) }
    const k = Math.min(kind, 2)
    return num(R`What is the rank of $${M(A)}$?`, k, 'Ask whether any row is nonzero. Then ask whether one row is a multiple of the other.',
      k === 0 ? 'Every entry is zero, so no row points anywhere. The zero matrix is the only matrix with rank 0.'
        : k === 1 ? 'The rows are multiples of each other, so they span one direction. It is not the zero matrix, so the rank is 1, not 0.'
          : 'Neither row is a multiple of the other, so they span two directions and the rank is 2.',
      { p: { A }, wrong: k === 0 ? [[1, 'rank']] : k === 1 ? [[0, 'rank'], [2, 'concept']] : [[1, 'concept']] })
  }),
  s('rank.2', 2, mc(R`Which statement about rank is correct?`,
    [['Only the zero matrix has rank 0'], ['Any matrix with determinant 0 has rank 0', 'rank'], ['Any matrix with a zero row has rank 0', 'rank'], ['The zero matrix has rank 1', 'rank']],
    'Rank counts independent directions. Ask what it takes to have none at all.',
    'One nonzero entry already gives one direction, so the rank is at least 1. A determinant of 0 only says the rank is less than full.')),
  g('rank.3', 3, r => {
    const kind = r.int(1, 2), a = [r.nz(-2, 3), r.nz(-2, 3), r.int(0, 3)]
    let b: number[], c: number[]
    if (kind === 1) { const k = r.pick([-1, 2, 3]), m = r.pick([0, -2, 1]); b = a.map(x => k * x || 0); c = a.map(x => m * x || 0) }
    else { do b = [r.nz(-2, 3), r.nz(-2, 3), r.int(0, 3)]; while (a[0] * b[1] === a[1] * b[0]); c = a.map((x, i) => x + b[i]) }
    return num(R`What is the rank of $${M([a, b, c])}$?`, kind, 'Look for a row that is a multiple of another row, or the sum of two others.',
      kind === 1 ? 'Every row is a multiple of the first row, so there is only one independent direction. The rank is 1.'
        : 'Row 3 is row 1 plus row 2, so it adds nothing new. Rows 1 and 2 are not multiples of each other, so the rank is 2.',
      { p: { A: [a, b, c] }, wrong: [[3, 'concept'], [kind === 1 ? 0 : 1, 'rank'], [kind === 1 ? 2 : 1, 'concept']] })
  }),
  g('rank.4', 3, r => {
    const n = r.int(4, 8), m = r.int(3, 9), k = r.int(1, Math.min(m, n) - 1)
    return num(R`A $${m} \times ${n}$ matrix $A$ has rank ${k}. What is the dimension of its null space (all $x$ with $Ax = 0$)?`, n - k,
      'The columns split into two groups: pivots and free ones. Use the number of columns.',
      R`Rank plus null space dimension equals the number of columns: $${n} - ${k} = ${n - k}$. Each input direction is either kept or sent to zero.`,
      { p: { m, n, k }, wrong: [[m - k, 'shape'], [k, 'concept']] })
  }),
  g('inverse.1', 1, r => {
    const a = r.int(1, 3), b = r.nz(-2, 3), c = r.nz(1, 2), u = r.bool()
    const A = u ? [[1 + b * c, b], [c, 1]] : [[a, a - 1 || 1], [1, 1]]
    if (det2(A) !== 1) { A[0] = [2, 1]; A[1] = [1, 1] }
    const inv = [[A[1][1], -A[0][1]], [-A[1][0], A[0][0]]], f = (X: number[][]) => `$${M(X.map(w => w.map(x => x || 0)))}$`
    return mc(R`The matrix $A = ${M(A)}$ has determinant $1$. What is $A^{-1}$?`,
      topts(f(inv), [[f([[A[1][1], A[0][1]], [A[1][0], A[0][0]]]), 'sign'], [f([[-A[0][0], A[0][1]], [A[1][0], -A[1][1]]]), 'formula'], [f([[A[0][0], -A[0][1]], [-A[1][0], A[1][1]]]), 'formula']],
        [[f([[A[0][0], A[1][0]], [A[0][1], A[1][1]]]), 'concept'], [f([[-A[1][1], A[0][1]], [A[1][0], -A[0][0]]]), 'sign']]),
      'For a 2 by 2 matrix, swap one diagonal and change signs on the other.',
      R`Swap the main diagonal entries, flip the signs of the other two, then divide by the determinant, which is $1$. You can check that $A A^{-1} = I$.`, { p: { A } })
  }),
  s('inverse.2', 2, mc(R`$A$ and $B$ are invertible. What is $(AB)^{-1}$?`,
    [[R`$B^{-1}A^{-1}$`], [R`$A^{-1}B^{-1}$`, 'order'], [R`$BA$`, 'concept'], [R`$A^{-1} + B^{-1}$`, 'op']],
    'Undo the last thing that was done first, like taking off shoes before socks.',
    R`$AB$ applies $B$ first, then $A$. To undo it, undo $A$ first, then $B$. Check: $ABB^{-1}A^{-1} = I$.`)),
  g('inverse.3', 3, r => {
    let A: number[][]; do A = [[r.int(1, 4), r.nz(-3, 3)], [r.nz(-3, 3), r.int(1, 4)]]; while (![2, 3, 4, 5, -2, -3, -5].includes(det2(A)))
    const D = det2(A), up = r.bool(), v = up ? -A[0][1] / D : A[1][1] / D
    return mc(R`Let $A = ${M(A)}$. What is the ${up ? 'top right' : 'top left'} entry of $A^{-1}$?`,
      nopts(v, [[v * D, 'norm'], [-v, 'sign'], [up ? -A[1][0] / D : A[0][0] / D, 'formula'], [1 / D, 'formula']]),
      'Find the determinant first. Then use the swap and sign rule, and remember to divide.',
      R`The determinant is $${dotS([A[0][0]], [A[1][1]])} - ${P(A[0][1])} \cdot ${P(A[1][0])} = ${N(D)}$. The entry is $${up ? R`-${P(A[0][1])}` : N(A[1][1])}$ divided by $${N(D)}$, which is $${N(v)}$.`, { p: { A, up } })
  }),
  g('inverse.4', 3, r => {
    const p = r.int(3, 6), q = r.pick([1, 2, 3])
    const d = q === 1 ? '' : R`\frac{1}{${q}}`, w = (x: string) => q === 1 ? `$${x}$` : `$${d}(${x})$`
    return mc(R`An invertible matrix $A$ satisfies $A^2 = ${p}A - ${q === 1 ? '' : q}I$, where $I$ is the identity. Which expression equals $A^{-1}$?`,
      [[w(`${p}I - A`)], [w(`A - ${p}I`), 'sign'], [w(`${p}A - I`), 'term'], [R`$A - ${p}I + ${q === 1 ? '' : q}A$`, 'op']],
      'Multiply both sides by the inverse once, then solve for it.',
      R`Multiplying by $A^{-1}$ gives $A = ${p}I - ${q === 1 ? '' : q}A^{-1}$. Move terms to get $${q === 1 ? '' : q}A^{-1} = ${p}I - A$${q === 1 ? '' : `, then divide by ${q}`}.`, { p: { p, q } })
  }),
  g('det.1', 1, r => {
    const A = [[r.nz(-4, 5), r.nz(-4, 5)], [r.nz(-4, 5), r.nz(-4, 5)]]
    return num(R`What is the determinant of $${M(A)}$?`, det2(A), 'Main diagonal product minus the other diagonal product.',
      R`$${P(A[0][0])} \cdot ${P(A[1][1])} - ${P(A[0][1])} \cdot ${P(A[1][0])} = ${N(A[0][0] * A[1][1])} - ${P(A[0][1] * A[1][0])} = ${N(det2(A))}$. It measures how much the map scales area.`,
      { p: { A }, wrong: [[A[0][0] * A[1][1] + A[0][1] * A[1][0], 'sign'], [-det2(A), 'sign']] })
  }),
  g('det.2', 2, r => {
    const d = r.nz(-5, 6), k = r.int(2, 4)
    return mc(R`$A$ is a $2 \times 2$ matrix with $\det(A) = ${N(d)}$. What is $\det(${k}A)$?`,
      nopts(k * k * d, [[k * d, 'square'], [d, 'concept'], [k ** 3 * d, 'exp'], [k + d, 'op']]),
      'Multiplying the matrix scales every row. Count how many rows there are.',
      R`Each of the 2 rows brings out a factor of ${k}, so the determinant is $${k}^2 \cdot ${P(d)} = ${N(k * k * d)}$. Area scales by the square of the length scale.`, { p: { d, k } })
  }),
  g('det.3', 3, r => {
    const a = r.pick([1, 2, 3, -1, -2]), k = r.nz(-5, 5), b = r.nz(-4, 4), m = b * r.nz(-2, 2), kk = a === 1 || a === -1 ? (b * m) / a : k
    const c = a === 1 || a === -1 ? m : a * r.nz(-2, 2), kv = a === 1 || a === -1 ? kk : (b * c) / a
    return num(R`For which value of $k$ is $${M([[a, b], [c, 'k']])}$ not invertible?`, kv,
      'A matrix is not invertible exactly when its determinant is zero. Set that up and solve.',
      R`The determinant is $${C(a, 'k')} - ${P(b)} \cdot ${P(c)} = ${C(a, 'k')} ${S(-b * c)}$. It is zero when $k = ${N(kv)}$.`, { p: { a, b, c }, wrong: [[-kv, 'sign'], [b * c, 'early']] })
  }),
  g('det.4', 3, r => {
    const a = r.pick([2, 3, 4, -2, -3]), b = r.pick([2, 3, 4, 5, -2])
    return mc(R`Square matrices have $\det(A) = ${N(a)}$ and $\det(B) = ${N(b)}$. What is $\det(A^2 B^{-1})$?`,
      nopts(a * a / b, [[a * a * b, 'reverse'], [2 * a / b, 'exp'], [a / b, 'square'], [a * a - b, 'op']]),
      'The determinant of a product is the product of determinants. An inverse flips the determinant.',
      R`It is $\det(A)^2 \cdot \frac{1}{\det(B)} = ${a * a} \cdot ${P(1 / b)} = ${N(a * a / b)}$. The order of the matrices does not matter for the determinant.`, { p: { a, b } })
  }),
  g('indep.1', 1, r => {
    const a = [r.nz(-3, 4), r.nz(-3, 4)], dep = r.bool(), k = r.pick([-2, -1, 2, 3]); let b = a.map(x => k * x)
    if (!dep) b = [b[0], b[1] + r.nz(-1, 1) * r.int(1, 2)]
    return tf(R`The vectors $${V(a)}$ and $${V(b)}$ are linearly independent.`, !dep, 'Check whether one vector is a multiple of the other.',
      dep ? R`The second is $${N(k)}$ times the first, so they lie on one line and are dependent.` : 'No single number turns the first vector into the second, so they point along different lines and are independent.', { p: { a, b }, tag: 'reverse' })
  }),
  s('indep.2', 2, mc(R`What can you say about any three vectors in $\mathbb{R}^2$?`,
    [['They are always linearly dependent'], ['They are always linearly independent', 'reverse'], ['They are independent if none is zero', 'concept'], ['They are independent if no two are parallel', 'concept']],
    'Compare how many vectors there are with how many dimensions the space has.',
    R`A plane has room for only 2 independent directions. With 3 vectors, at least one is a combination of the others.`)),
  g('indep.3', 3, r => {
    const a = r.nz(-3, 3), b = r.nz(-3, 3), p = r.nz(-3, 3), q = r.nz(-3, 3), k = p * a + q * b
    return num(R`Let $u = ${V([1, 0, a])}$, $v = ${V([0, 1, b])}$ and $w = ${V([p, q, 'k'])}$. For which $k$ are the three vectors linearly dependent?`, k,
      'The first two entries of w tell you how much of u and v it must contain.',
      R`$w$ must be $${C(p, 'u')} ${SC(q, 'v')}$ because of its first two entries. The third entry is then $${dotS([p, q], [a, b])} = ${N(k)}$.`, { p: { a, b, p, q }, wrong: [[p * a - q * b, 'sign'], [a + b, 'term']] })
  }),
  s('indep.4', 3, mc(R`Vectors $u, v, w$ are linearly independent. Which set is dependent?`,
    [[R`$u - v,\; v - w,\; w - u$`], [R`$u,\; u + v,\; u + v + w$`, 'concept'], [R`$2u,\; 3v,\; 4w$`, 'concept'], [R`$u + v,\; v,\; w$`, 'concept']],
    'Try adding all three vectors in each set.',
    R`$(u - v) + (v - w) + (w - u) = 0$, a combination that is zero without all coefficients being zero. That is the definition of dependence.`)),
  g('axb.1', 1, r => {
    const a = r.pick([2, 3, 4, -2]), d = r.pick([2, 3, 5, -3]), x = r.nz(-4, 4), y = r.nz(-4, 4)
    return mc(R`Solve $${M([[a, 0], [0, d]])} x = ${M([[a * x], [d * y]])}$. What is $x$?`,
      topts(`$${V([x, y])}$`, [[`$${V([a * a * x, d * d * y])}$`, 'op'], [`$${V([-x, -y])}$`, 'sign'], [`$${V([x, -y])}$`, 'sign']], [[`$${V([y, x])}$`, 'order'], [`$${V([x + 1, y])}$`, 'arith']]),
      'A diagonal matrix gives two separate small equations.',
      R`The rows say $${C(a, 'x_1')} = ${N(a * x)}$ and $${C(d, 'x_2')} = ${N(d * y)}$. Dividing gives $${V([x, y])}$.`, { p: { a, d, b: [a * x, d * y] } })
  }),
  g('axb.2', 2, r => {
    const x = r.nz(-4, 6), y = r.nz(-4, 6)
    return num(R`Solve the system $$\begin{aligned} x + y &= ${N(x + y)} \\ x - y &= ${N(x - y)} \end{aligned}$$ What is $x$?`, x,
      'Add the two equations so that one unknown disappears.',
      R`Adding gives $2x = ${N(2 * x)}$, so $x = ${N(x)}$ (and $y = ${N(y)}$).`, { p: { s: x + y, d: x - y }, wrong: [[2 * x, 'early'], [y, 'concept']] })
  }),
  g('axb.3', 3, r => {
    const a = r.nz(-3, 3), b = r.nz(-3, 3), k = r.pick([2, 3, -2]), c = r.nz(-4, 4), same = r.bool(), e = same ? c * k : c * k + r.nz(-2, 2)
    return mc(R`How many solutions does $${M([[a, b], [k * a, k * b]])} x = ${M([[c], [e]])}$ have?`,
      [[same ? 'Infinitely many' : 'None'], [same ? 'None' : 'Infinitely many', 'reverse'], ['Exactly one', 'concept'], ['Exactly two', 'concept']],
      'The rows of the matrix are related. Check whether the right side has the same relation.',
      R`Row 2 of the matrix is $${N(k)}$ times row 1. The right side ${same ? 'follows the same rule, so the second equation adds nothing and a whole line of solutions works' : 'breaks that rule, so the two equations contradict each other'}.`, { p: { a, b, k, c, e } })
  }),
  g('axb.4', 3, r => {
    const x = [r.nz(-3, 3), r.nz(-3, 3), r.nz(-3, 3)], u = r.nz(-2, 2), v = r.nz(-2, 2), w = r.nz(-2, 2)
    const b = [x[0] + u * x[1] + v * x[2], x[1] + w * x[2], x[2]]
    return num(R`Use back substitution: $$${M([[1, u, v], [0, 1, w], [0, 0, 1]])} \begin{bmatrix} x \\ y \\ z \end{bmatrix} = ${M(b.map(t => [t]))}$$ What is $y$?`, x[1],
      'Start from the bottom row, then use that value in the row above.',
      R`The bottom row gives $z = ${N(x[2])}$. The middle row says $y ${SC(w, 'z')} = ${N(b[1])}$, so $y = ${N(b[1])} - ${P(w)} \cdot ${P(x[2])} = ${N(x[1])}$.`,
      { p: { u, v, w, b }, wrong: [[b[1], 'early'], [b[1] + w * x[2], 'sign']] })
  }),

  // ---------------- eigen ----------------
  g('eigval.1', 1, r => {
    const [a, d] = r.sample([-3, -2, -1, 1, 2, 3, 4, 5], 2), b = r.nz(-4, 4)
    return num(R`What is the larger eigenvalue of $${M([[a, b], [0, d]])}$?`, Math.max(a, d), 'For a triangular matrix, look at the diagonal.',
      R`A triangular matrix has its eigenvalues on the diagonal: $${N(a)}$ and $${N(d)}$. The entry above the diagonal does not matter.`, { p: { A: [[a, b], [0, d]] }, wrong: [[Math.min(a, d), 'concept'], [b, 'concept']] })
  }),
  g('eigval.2', 1, r => {
    const a = r.nz(-4, 5), b = r.nz(-4, 5)
    return num(R`A $2 \times 2$ matrix has trace $${N(a + b)}$ (the sum of its diagonal). One eigenvalue is $${N(a)}$. What is the other?`, b,
      'The trace equals the sum of the eigenvalues.', R`The eigenvalues add to the trace, so the other is $${N(a + b)} - ${P(a)} = ${N(b)}$.`, { p: { t: a + b, a }, wrong: [[2 * a + b, 'sign'], [-b, 'sign']] })
  }),
  g('eigval.3', 2, r => {
    const a = r.int(-2, 5), b = r.nz(-4, 4)
    return mc(R`What are the eigenvalues of $${M([[a, b], [b, a]])}$?`,
      topts(R`$${N(a - Math.abs(b))}$ and $${N(a + Math.abs(b))}$`, [[R`$${N(a)}$ and $${N(b)}$`, 'concept'], [R`$${N(a)}$ and $${N(a)}$`, 'concept'], [R`$${N(-a - Math.abs(b))}$ and $${N(-a + Math.abs(b))}$`, 'sign']], [[R`$0$ and $${N(2 * a)}$`, 'formula'], [R`$0$ and $${N(2 * a + 7)}$`, 'formula']]),
      R`Try the vectors with entries 1, 1 and 1, minus 1.`,
      R`$${V([1, 1])}$ is stretched by $a + b$ and $${V([1, -1])}$ by $a - b$, where $a$ is the diagonal entry and $b$ the other one. That gives $${N(a + b)}$ and $${N(a - b)}$.`, { p: { a, b } })
  }),
  g('eigval.4', 2, r => {
    const a = r.int(-3, 5), d = r.int(-3, 5), t0 = a + d; const t = t0 === 0 ? 1 : t0, aa = t0 === 0 ? a + 1 : a, b = r.nz(-3, 3), c = r.nz(-3, 3)
    const D = aa * d - b * c, DD = D === 0 ? 0 : D, poly = (u: number, w: number) => `$\\lambda^2 ${SC(u, '\\lambda')}${w === 0 ? '' : ' ' + S(w)}$`
    return mc(R`Eigenvalues $\lambda$ solve $\det(A - \lambda I) = 0$. What is this polynomial for $A = ${M([[aa, b], [c, d]])}$?`,
      topts(poly(-t, DD), [[poly(t, DD), 'sign'], [poly(-t, aa * d + b * c), 'sign'], [poly(-t, -DD), 'sign']], [[poly(t, -DD), 'sign'], [poly(-t, DD + 1), 'arith'], [poly(-t, DD - 1), 'arith']]),
      'You only need the trace and the determinant. Watch the sign in front of the trace.',
      R`For a $2 \times 2$ matrix it is $\lambda^2 - (\text{trace})\lambda + \det$. The trace is $${N(t)}$ and the determinant is $${N(DD)}$.`, { p: { A: [[aa, b], [c, d]] } })
  }),
  g('eigval.5', 3, r => {
    const l = r.pick([-3, -2, 2, 3, 4]), k = r.nz(-4, 4)
    return num(R`$A$ has eigenvalue $${N(l)}$. What eigenvalue must $A^2 ${SC(k, 'I')}$ have, for the same eigenvector?`, l * l + k,
      'Apply the matrix twice to the eigenvector, then deal with the identity term.',
      R`If $Av = ${P(l)}v$ then $A^2 v = ${l * l}v$, and the identity term adds $${N(k)}v$. So the eigenvalue is $${l * l} ${S(k)} = ${N(l * l + k)}$.`, { p: { l, k }, wrong: [[2 * l + k, 'exp'], [l + k, 'square'], [-l * l + k, 'sign'], [l * l, 'early']] })
  }),
  g('eigval.6', 3, r => {
    const l1 = r.int(-3, 5), l2 = l1 - r.int(1, 4), a = l2 + r.pick([-1, l1 - l2 + 1]), d = l1 + l2 - a, bc = a * d - l1 * l2, b = r.bool() ? 1 : -1, c = bc / b
    return num(R`Use the trace and determinant. What is the larger eigenvalue of $${M([[a, b], [c, d]])}$?`, l1,
      'Find two numbers whose sum is the trace and whose product is the determinant.',
      R`The trace is $${N(a + d)}$ and the determinant is $${N(a * d - b * c)}$. The numbers $${N(l1)}$ and $${N(l2)}$ have that sum and product, so they are the eigenvalues.`,
      { p: { A: [[a, b], [c, d]] }, wrong: [[l2, 'early'], [-l2, 'sign'], [Math.max(a, d), 'concept']] })
  }),
  g('eigvec.1', 1, r => {
    const l = r.pick([-2, 2, 3, 4, 5]), v = [1, r.pick([-1, 1, 2])], b = r.nz(-3, 3), c = r.nz(-3, 3)
    const A = [[l - b * v[1], b], [c, l - c / v[1]]]
    if (!Number.isInteger(A[1][1])) { A[1] = [2, l - 1] }
    return num(R`The vector $v = ${V(v)}$ is an eigenvector of $A = ${M(A)}$. What is its eigenvalue?`, l,
      'Multiply the matrix by the vector, then compare the result with the vector.',
      R`$Av = ${V(A.map(w => dot(w, v)))}$, which is $${N(l)}$ times $v$. An eigenvector keeps its line and is only scaled.`, { p: { A, v }, wrong: [[-l, 'sign'], [A[0][0], 'concept']] })
  }),
  s('eigvec.2', 1, tf(R`If $v$ is an eigenvector of $A$ with eigenvalue $4$, then $3v$ is an eigenvector with eigenvalue $12$.`, false,
    'Apply the matrix to the scaled vector and see what multiplies it.', R`$A(3v) = 3(4v) = 4(3v)$. So $3v$ is an eigenvector, but its eigenvalue is still $4$. Scaling the vector does not change the stretch factor.`, { tag: 'concept' })),
  g('eigvec.3', 2, r => {
    const a = r.int(-2, 4); let d = r.int(-2, 4); if (d === a) d = a + 1
    const b = (d - a) * r.pick([1, 2, -1]), v = [b / (d - a), 1]
    return mc(R`$A = ${M([[a, b], [0, d]])}$ has eigenvalue $${N(d)}$. Which vector is an eigenvector for it?`,
      topts(`$${V(v)}$`, [[`$${V([-v[0], 1])}$`, 'sign'], [`$${V([1, 0])}$`, 'concept'], [`$${V([0, 1])}$`, 'concept']]),
      'Subtract the eigenvalue from the diagonal, then find a vector sent to zero.',
      R`$A - ${P(d)}I$ has top row $${V([a - d, b])}$. A vector with zero dot product with that row is $${V(v)}$. The vector $${V([1, 0])}$ belongs to the other eigenvalue, $${N(a)}$.`, { p: { A: [[a, b], [0, d]], l: d } })
  }),
  s('eigvec.4', 2, spot(R`Finding eigenvectors of $A = ${M([[3, 1], [0, 2]])}$ for $\lambda = 2$. Tap the first wrong line.`,
    [R`Solve $(A - 2I)v = 0$`, R`$A - 2I = ${M([[1, 1], [0, 0]])}$`, R`So $v_1 + v_2 = 0$`, R`An eigenvector is $${V([1, 1])}$`], 3, 'Check that each line follows from the one before.',
    R`$v_1 + v_2 = 0$ means the entries are opposite, such as $${V([1, -1])}$. Check: $A${V([1, -1])} = ${V([2, -2])}$.`, { tag: 'sign' })),
  g('eigvec.5', 3, r => {
    const l = r.pick([2, 3, -2, -1]), n = r.int(3, 4), v = [r.int(1, 3), r.nz(-2, 2)], y = l ** n
    return mc(R`$Av = ${N(l)}v$ with $v = ${V(v)}$. What is $A^{${n}} v$?`,
      topts(`$${V(v.map(x => x * y))}$`, [[`$${V(v.map(x => x * l * n))}$`, 'exp'], [`$${V(v.map(x => x ** n * y))}$`, 'over'], [`$${V(v.map(x => -x * y))}$`, 'sign'], [`$${V(v.map(x => x * l))}$`, 'early']], [[`$${V(v.map(x => x * y * l))}$`, 'index'], [`$${V(v.map(x => x * y + 1))}$`, 'arith']]),
      'Each multiplication by the matrix scales the vector by the same factor.',
      R`Each step multiplies by $${N(l)}$, so $A^{${n}}v = ${P(l)}^{${n}} v = ${N(y)}v = ${V(v.map(x => x * y))}$.`, { p: { l, n, v } })
  }),
  g('eigvec.6', 3, r => {
    const a = r.nz(-3, 3), b = r.pick([1, -1, 2]), k0 = r.nz(-3, 3), c = b * k0
    return num(R`A symmetric matrix has two different eigenvalues, with eigenvectors $${V([a * b, b])}$ and $${V([c / b, 'k'])}$. What is $k$?`, -a * c / b,
      'For a symmetric matrix, eigenvectors with different eigenvalues have a special angle between them.',
      R`They must be perpendicular, so the dot product $${N(a * c)} ${SC(b, 'k')}$ is $0$. That gives $k = ${N(-a * c / b)}$.`, { p: { u: [a * b, b], w: c / b }, wrong: [[a * c / b, 'sign']] })
  }),

  // ---------------- eigdecomp ----------------
  s('eigdec.1', 1, mc(R`In the eigendecomposition $A = PDP^{-1}$, what are the columns of $P$?`,
    [[R`Eigenvectors of $A$`], [R`Eigenvalues of $A$`, 'concept'], [R`Rows of $A$`, 'concept'], [R`Singular values of $A$`, 'concept']],
    'Think about which matrix must hold numbers on a diagonal, and which holds directions.', R`$AP = PD$ says that $A$ scales each column of $P$ by the matching diagonal entry of $D$. So columns are eigenvectors and $D$ holds eigenvalues.`)),
  g('eigdec.2', 2, r => {
    const a = r.pick([2, 3, -1, -2]), b = r.pick([1, -1, 4, 0]), n = r.int(2, 4)
    const d = (x: number, y: number) => `$${M([[x, 0], [0, y]])}$`
    return mc(R`$A = PDP^{-1}$ with $D = ${M([[a, 0], [0, b]])}$. Then $A^{${n}} = P D' P^{-1}$. What is $D'$?`,
      topts(d(a ** n, b ** n), [[d(a * n, b * n), 'exp'], [d(a, b), 'concept'], [d(-(a ** n), b ** n), 'sign']], [[d(a ** n, b), 'term'], [d(a + n, b + n), 'op'], [d(a ** (n + 1), b ** (n + 1)), 'index']]),
      'Write out the product and see which middle pieces cancel.', R`Every inner $P^{-1}P$ cancels, leaving $D^{${n}}$. A diagonal matrix power just raises each diagonal entry to that power.`, { p: { a, b, n } })
  }),
  g('eigdec.3', 3, r => {
    const a = r.nz(-4, 5); let b = r.nz(-4, 5); if (b === a) b = a === 5 ? 4 : a + 1; if (b === 0) b = 1
    return num(R`A $2 \times 2$ matrix $A$ has eigenvalues $${N(a)}$ and $${N(b)}$. What is the trace of $A^2$ (the sum of its diagonal)?`, a * a + b * b,
      'Find the eigenvalues of the squared matrix first. Then recall what the trace adds up.',
      R`$A^2$ has eigenvalues $${a * a}$ and $${b * b}$. The trace is their sum, $${a * a + b * b}$. Squaring the trace of $A$ would be a different number.`, { p: { a, b }, wrong: [[(a + b) ** 2, 'order'], [a + b, 'early'], [a * a * b * b, 'op']] })
  }),
  s('eigdec.4', 3, ord(R`Put the steps for diagonalizing a $2 \times 2$ matrix $A$ in order.`,
    [R`Write $\det(A - \lambda I) = 0$`, R`Solve it for the eigenvalues $\lambda$`, R`For each $\lambda$, solve $(A - \lambda I)v = 0$`, R`Put the eigenvectors in the columns of $P$`, R`Put the matching eigenvalues in $D$, in the same order as the columns`],
    'You need the scaling factors before you can find the directions.', R`Eigenvalues come first, then eigenvectors. The order in $D$ must match the column order in $P$, or $A = PDP^{-1}$ fails.`)),
  g('symm.1', 1, r => {
    const a = r.int(-4, 5), b = r.nz(-5, 5), c = r.int(-4, 5)
    return num(R`For which $k$ is $${M([[a, 'k'], [b, c]])}$ symmetric?`, b, 'Compare the matrix with its transpose.', R`Symmetric means $A = A^T$, so mirrored entries match. That needs $k = ${N(b)}$.`, { p: { A: [[a, null], [b, c]] }, wrong: [[-b, 'sign'], [a, 'concept']] })
  }),
  s('symm.2', 2, tf('A real symmetric matrix can have eigenvalues that are not real numbers.', false, 'Recall the special guarantee that symmetric matrices come with.',
    R`Real symmetric matrices always have real eigenvalues, and a full set of perpendicular eigenvectors. Rotation matrices can have complex ones, but they are not symmetric.`, { tag: 'concept' })),
  s('symm.3', 3, mc(R`You are showing that $X^T X$ is symmetric. The first line is $(X^T X)^T = {?}$ What is the correct next expression?`,
    [[R`$X^T (X^T)^T$`], [R`$(X^T)^T X^T$`, 'order'], [R`$X X^T$`, 'order'], [R`$X^T X^T$`, 'term']],
    'The transpose of a product flips the order of the factors.', R`$(AB)^T = B^T A^T$ with $A = X^T$ and $B = X$ gives $X^T (X^T)^T = X^T X$. It equals its own transpose, so it is symmetric.`)),
  g('symm.4', 3, r => {
    const a = r.int(1, 5), b = r.nz(-4, 4), c = r.int(1, 5), k = r.bool() ? 2 * b : 2 * b + 1
    return mc(R`Write $${C(a, 'x^2')} ${SC(k, 'xy')} ${SC(c, 'y^2')}$ as $v^T A v$ with $v = ${V(['x', 'y'])}$ and $A$ symmetric. What is each off diagonal entry of $A$?`,
      nopts(k / 2, [[k, 'half'], [-k / 2, 'sign'], [2 * k, 'reverse'], [a, 'concept']]),
      'The mixed term gets a share from two matching entries.', R`The $xy$ term is split between two equal entries, so each one is half of $${N(k)}$, which is $${N(k / 2)}$.`, { p: { a, k, c } })
  }),
  g('posdef.1', 1, r => {
    const k = r.int(0, 2), a = r.int(1, 6), b = k === 0 ? r.int(1, 6) : k === 1 ? 0 : -r.int(1, 6)
    const o = ['Positive definite', 'Positive semidefinite, but not positive definite', 'Indefinite']
    return mc(R`A symmetric matrix has eigenvalues $${N(a)}$ and $${N(b)}$. Which name fits?`, [[o[k]], ...[0, 1, 2].filter(i => i !== k).map(i => [o[i], 'concept'] as [string, 'concept']), ['Negative definite', 'sign']],
      'Look only at the signs of the eigenvalues, including zero.', ['Both eigenvalues are positive, so every nonzero vector gives a positive value.', 'No eigenvalue is negative, but one is zero, so some nonzero vector gives exactly zero.', 'One eigenvalue is positive and one is negative, so the value can go either way.'][k], { p: { a, b } })
  }),
  g('posdef.2', 2, r => {
    const a = r.int(1, 4), b = r.nz(-2, 2), c = r.int(1, 4), x = r.nz(-2, 2), y = r.nz(-2, 2), v = a * x * x + 2 * b * x * y + c * y * y
    return num(R`Let $A = ${M([[a, b], [b, c]])}$ and $x = ${V([x, y])}$. What is $x^T A x$?`, v, 'Multiply the matrix by the vector first, then take a dot product with the same vector.',
      R`$Ax = ${V([a * x + b * y, b * x + c * y])}$. Dotting with $x$ gives $${N(v)}$.`, { p: { A: [[a, b], [b, c]], x: [x, y] }, wrong: [[a * x * x + b * x * y + c * y * y, 'half'], [a * x * x - 2 * b * x * y + c * y * y, 'sign']] })
  }),
  g('posdef.3', 3, r => {
    const a = r.pick([1, 2, 3, 4]), b = a * r.nz(-2, 2), k = (b * b) / a + 1
    return num(R`What is the smallest whole number $k$ that makes $${M([[a, b], [b, 'k']])}$ positive definite?`, k,
      'The top left entry is already positive. Now make the determinant strictly positive.', R`You need $${C(a, 'k')} - ${b * b} > 0$, so $k > ${N(b * b / a)}$. At $k = ${b * b / a}$ the matrix is only semidefinite, so the answer is $${k}$.`, { p: { a, b }, wrong: [[k - 1, 'early'], [Math.abs(b) + 1, 'square']] })
  }),
  s('posdef.4', 3, mc(R`For any real matrix $X$, why is $v^T X^T X v \geq 0$ for every vector $v$?`,
    [[R`It equals $\|Xv\|^2$, a squared length`], [R`$X^T X$ has only positive entries`, 'concept'], [R`$X^T X$ is always the identity`, 'concept'], [R`$X^T X$ is always invertible`, 'over']],
    'Group the factors into two copies of the same vector.', R`$v^T X^T X v = (Xv)^T (Xv) = \|Xv\|^2$. It can be $0$ when $Xv = 0$, so $X^T X$ is always positive semidefinite, not always definite.`)),

  // ---------------- orthogonal ----------------
  g('orth.1', 1, r => {
    const a = [r.nz(-4, 4), r.nz(-4, 4)], k = r.nz(-2, 2), yes = r.bool(), b = yes ? [-k * a[1], k * a[0]] : [k * a[1], k * a[0]]
    return tf(R`The vectors $${V(a)}$ and $${V(b)}$ are orthogonal.`, yes, 'Orthogonal means one specific number is zero. Compute it.', R`Their dot product is $${dotS(a, b)} = ${N(dot(a, b))}$. ${yes ? 'Zero means they are perpendicular.' : 'It is not zero, so they are not perpendicular.'}`, { p: { a, b }, tag: 'sign' })
  }),
  g('orth.2', 1, r => {
    const c = r.nz(-3, 3), k = r.nz(-4, 4), a = r.pick([1, -1, 2]) * c, b = -k / (a / c)
    const bb = Number.isInteger(b) ? b : -k * (a / c), kk = -(a * bb) / c
    return num(R`For which $k$ is $${V([a, c])}$ orthogonal to $${V([bb, 'k'])}$?`, kk, 'Set the dot product equal to zero and solve.', R`$${N(a * bb)} ${SC(c, 'k')} = 0$ gives $k = ${N(kk)}$.`, { p: { a, c, b: bb }, wrong: [[-kk, 'sign']] })
  }),
  s('orth.3', 2, mc(R`$Q$ is a square matrix with orthonormal columns. What is $Q^{-1}$?`, [[R`$Q^T$`], [R`$Q$`, 'concept'], [R`$-Q$`, 'sign'], [R`$Q^T Q$`, 'early']],
    'Think about the dot products between columns, and which product collects them.', R`$Q^T Q$ holds all column dot products: $1$ on the diagonal and $0$ elsewhere. So $Q^T Q = I$, which makes $Q^T$ the inverse.`)),
  g('orth.4', 2, r => {
    const [a, b, n] = r.pick(TR), x = [a * r.nz(-1, 1), b * r.nz(-1, 1)]
    return num(R`$Q$ is an orthogonal matrix and $x = ${V(x)}$. What is $\|Qx\|$, the L2 length of $Qx$?`, n, 'Orthogonal matrices only rotate or reflect.', R`Rotations and reflections keep lengths, so $\|Qx\| = \|x\| = \sqrt{${a * a + b * b}} = ${n}$.`, { p: { x }, wrong: [[n * n, 'early'], [a + b, 'formula'], [1, 'concept']] })
  }),
  g('orth.5', 3, r => {
    const [a, b, n] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13], [12, 5, 13]]), sg = r.nz(-1, 1)
    return mc(R`The vector $${V([sg * a / n, 'k'])}$ has length 1 and $k > 0$. What is $k$?`, nopts(b / n, [[1 - a / n, 'square'], [(b * b) / (n * n), 'early'], [a / n, 'concept'], [n / b, 'reverse']]),
      'The squares of the entries must add to 1. Solve for the missing square, then take a root.', R`$k^2 = 1 - ${N((a * a) / (n * n))} = ${N((b * b) / (n * n))}$, so $k = ${N(b / n)}$. Unit length plus zero dot products is what makes columns orthonormal.`, { p: { x: a / n } })
  }),
  s('orth.6', 3, spot(R`Checking whether $Q = ${M([[1, 1], [1, -1]])}$ is an orthogonal matrix. Tap the first wrong line.`,
    [R`Column dot product: $1 \cdot 1 + 1 \cdot (-1) = 0$`, 'So the columns are perpendicular', R`Each column has squared length $1 + 1 = 2$`, R`So $Q^T Q = I$ and $Q$ is orthogonal`], 3, 'Perpendicular columns are only half of the definition.',
    R`The columns must also have length 1. Here $Q^T Q = 2I$. Dividing $Q$ by $\sqrt{2}$ fixes it.`, { tag: 'norm' })),
  g('proj.1', 1, r => {
    const x = [r.nz(-6, 6), r.nz(-6, 6)], ax = r.int(0, 1)
    return mc(R`What is the projection of $${V(x)}$ onto the ${ax ? 'vertical' : 'horizontal'} axis, the line through $${V(ax ? [0, 1] : [1, 0])}$?`,
      topts(`$${V(ax ? [0, x[1]] : [x[0], 0])}$`, [[`$${V(ax ? [x[0], 0] : [0, x[1]])}$`, 'axis'], [`$${V(ax ? [0, 1] : [1, 0])}$`, 'concept'], [`$${V([0, 0])}$`, 'concept']], [[`$${V(x)}$`, 'concept'], [`$${V([-x[0], -x[1]])}$`, 'sign']]),
      'Think of the shadow of the vector on that axis.', R`Projection keeps the part along the axis and removes the rest. The answer is still a vector on that axis.`, { p: { x, ax } })
  }),
  s('proj.2', 1, mc(R`$p$ is the projection of $y$ onto a subspace. What is true about the leftover $y - p$?`, [['It is perpendicular to the subspace'], ['It lies inside the subspace', 'reverse'], ['It is always zero', 'over'], [R`It has the same length as $y$`, 'concept']],
    'Picture dropping straight down from a point to a floor.', R`The closest point is reached by going straight down, at a right angle. This is exactly why least squares residuals are perpendicular to the feature columns.`)),
  g('proj.3', 2, r => {
    const b = r.pick([[1, 1], [2, 1], [1, 2], [1, -1], [2, -1], [1, 3]]), a = [r.nz(-5, 5), r.nz(-5, 5)], d = dot(a, b), n = dot(b, b)
    return mc(R`The projection of $a = ${V(a)}$ onto $b = ${V(b)}$ is $c\,b$ for some number $c$. What is $c$?`, nopts(d / n, [[d, 'norm'], [-d / n, 'sign'], [d / sum(b.map(Math.abs)), 'formula'], [n / (d || 1), 'reverse']]),
      'Divide one dot product by another. The bottom uses only the vector you project onto.', R`$c = \frac{a \cdot b}{b \cdot b} = ${n === 1 ? N(d) : R`\frac{${d}}{${n}}`}${d % n === 0 || Math.abs(d) > 1 ? ` = ${N(d / n)}` : ''}$. Dividing by $b \cdot b$ removes the effect of how long $b$ is.`, { p: { a, b } })
  }),
  g('proj.4', 2, r => {
    const m = r.nz(-4, 4), k = r.nz(-3, 3), a = [m + k, m - k]
    return mc(R`Project $a = ${V(a)}$ onto the line through $${V([1, 1])}$. What vector do you get?`, topts(`$${V([m, m])}$`, [[`$${V([2 * m, 2 * m])}$`, 'norm'], [`$${V([k, -k])}$`, 'concept'], [`$${V([-m, -m])}$`, 'sign']], [[`$${V([m + 1, m + 1])}$`, 'arith'], [`$${V([k, k])}$`, 'sign']]),
      'Find the dot product with the direction, divide by its squared length, then scale the direction.', R`$\frac{a \cdot b}{b \cdot b} = ${N(m)}$ with $b = ${V([1, 1])}$, so the projection is $${V([m, m])}$. Projecting onto $${V([1, 1])}$ replaces every entry with the average.`, { p: { a } })
  }),
  g('proj.5', 3, r => {
    const x = r.int(-4, 5), k = r.pick([2, 4, -2, -4]), a = [x + k, x]
    return num(R`$p$ is the projection of $a = ${V(a)}$ onto $${V([1, 1])}$. What is the squared length $\|a - p\|^2$?`, k * k / 2, 'Find the projection, subtract it, then add the squares of what is left.',
      R`$p = ${V([x + k / 2, x + k / 2])}$ and $a - p = ${V([k / 2, -k / 2])}$. Its squared length is $${k * k / 4} + ${k * k / 4} = ${k * k / 2}$.`, { p: { a }, wrong: [[k * k / 4, 'term'], [0, 'sign'], [k * k, 'norm']] })
  }),
  s('proj.6', 3, mc(R`A projection matrix satisfies $P^2 = P$. Which eigenvalues can it have?`, [[R`Only $0$ and $1$`], [R`Only $1$ and $-1$`, 'concept'], ['Any positive number', 'over'], [R`Only $1$`, 'term']],
    'Apply the rule to an eigenvector and get an equation for the eigenvalue.', R`If $Pv = \lambda v$ then $\lambda^2 = \lambda$, so $\lambda$ is $0$ or $1$. Directions are either kept fully or removed fully.`)),

  // ---------------- svd ----------------
  s('svdc.1', 1, mc(R`In the SVD $A = U \Sigma V^T$, what is always true about the diagonal entries of $\Sigma$?`, [['They are never negative'], ['They are the eigenvalues of A', 'concept'], ['They add to 1', 'concept'], ['They are all different', 'over']],
    'Think of them as stretch amounts.', R`Singular values are lengths of stretching, so they are zero or positive. They match the size of eigenvalues only for symmetric matrices.`)),
  g('svdc.2', 1, r => {
    const a = r.int(1, 4), b = a + r.int(1, 4), sw = r.bool(), D = sw ? [[-b, 0], [0, a]] : [[a, 0], [0, -b]]
    return num(R`What is the largest singular value of $${M(D)}$?`, b, 'Singular values measure stretching, so think about size, not sign.', R`The matrix stretches one axis by $${a}$ and the other by $${b}$, with a flip. Singular values ignore the flip, so the largest is $${b}$.`, { p: { D }, wrong: [[-b, 'sign'], [a, 'sign']] })
  }),
  g('svdc.3', 2, r => {
    const z = r.int(1, 2), k = r.int(1, 3), m = z + k + r.int(0, 2), n = z + k, sv = r.sample([9, 7, 5, 4, 3, 2, 1], k).sort((a, b) => b - a).concat(Array(z).fill(0))
    return num(R`A $${m} \times ${n}$ matrix has singular values $${sv.join(', ')}$. What is its rank?`, k, 'Count only the singular values that actually stretch something.', R`The rank is the number of nonzero singular values, which is ${k}. A zero singular value means a direction is flattened.`, { p: { sv }, wrong: [[n, 'concept'], [z, 'reverse'], [sv[0], 'concept']] })
  }),
  g('svdc.4', 2, r => {
    const a = r.int(2, 9), b = r.int(1, a - 1)
    return mc(R`$A^T A$ has eigenvalues $${a * a}$ and $${b * b}$. What are the singular values of $A$?`, [[R`$${a}$ and $${b}$`], [R`$${a * a}$ and $${b * b}$`, 'square'], [R`$${a ** 4}$ and $${b ** 4}$`, 'reverse'], [R`$${a}$ and $${-b}$`, 'sign']].map(o => o as [string, 'square']),
      'Compare the product with the SVD: each singular value shows up twice.', R`$A^T A = V \Sigma^2 V^T$, so its eigenvalues are the squared singular values. Take positive square roots to get $${a}$ and $${b}$.`, { p: { e: [a * a, b * b] } })
  }),
  g('svdc.5', 3, r => {
    const m = r.int(5, 9), n = r.int(2, 4)
    return mc(R`$A$ is $${m} \times ${n}$. In the full SVD $A = U \Sigma V^T$, what are the shapes of $U$ and $V$?`, [[R`$${m} \times ${m}$ and $${n} \times ${n}$`], [R`$${n} \times ${n}$ and $${m} \times ${m}$`, 'reverse'], [R`$${m} \times ${n}$ and $${m} \times ${n}$`, 'shape'], [R`$${m} \times ${m}$ and $${m} \times ${m}$`, 'shape']],
      'One factor acts on outputs and the other acts on inputs. Both are square.', R`$U$ rotates the output space, which has size ${m}. $V$ rotates the input space, which has size ${n}. $\Sigma$ is $${m} \times ${n}$ to connect them.`, { p: { m, n } })
  }),
  g('svdc.6', 3, r => {
    const [a, b, n] = r.pick(TR), [c, d, k] = r.pick([[1, 0, 1], [0, 2, 2], [3, 0, 3], [0, 1, 1], [3, 4, 5]]), u = [a, b * r.nz(-1, 1)], v = [c, d]
    return num(R`Let $A = uv^T$ with $u = ${V(u)}$ and $v = ${V(v)}$. $A$ has one nonzero singular value. What is it?`, n * k, 'Rewrite each vector as its length times a unit vector.', R`$A = \|u\| \, \|v\| \cdot \hat{u}\hat{v}^T$ with unit vectors $\hat{u}, \hat{v}$. So the singular value is $${n} \cdot ${k} = ${n * k}$, and the rank is 1.`, { p: { u, v }, wrong: [[n, 'term'], [Math.abs(dot(u, v)), 'concept'], [n * n * k * k, 'early']] })
  }),
  g('lowrank.1', 1, r => {
    const a = r.int(4, 9), b = r.int(1, 3), sw = r.bool(), D = sw ? [[b, 0], [0, a]] : [[a, 0], [0, b]]
    return mc(R`What is the best rank 1 approximation of $${M(D)}$?`, [[`$${M(sw ? [[0, 0], [0, a]] : [[a, 0], [0, 0]])}$`], [`$${M(sw ? [[b, 0], [0, 0]] : [[0, 0], [0, b]])}$`, 'reverse'], [`$${M(I2)}$`, 'rank'], [`$${M([[0, 0], [0, 0]])}$`, 'rank']],
      'Keep the direction with the most stretch.', R`Keep the largest singular value, $${a}$, and set the other to zero. The identity has rank 2 and the zero matrix has rank 0.`, { p: { D } })
  }),
  s('lowrank.2', 1, mc(R`To get the best rank $k$ approximation from an SVD, what do you do?`, [[R`Keep the $k$ largest singular values and drop the rest`], [R`Keep the $k$ smallest singular values`, 'reverse'], [R`Keep the first $k$ rows of $A$`, 'concept'], [R`Round every entry of $A$ to $k$ digits`, 'concept']],
    'Think about which pieces carry the most of the matrix.', 'Each singular value measures how much its piece contributes. Dropping the smallest ones loses the least.')),
  g('lowrank.3', 2, r => {
    const sv = [r.int(6, 9), r.int(3, 5), r.int(1, 2)], k = r.int(1, 2), e = sum(sv.slice(k).map(x => x * x))
    return num(R`A matrix has singular values $${sv.join(', ')}$. You keep the best rank ${k} approximation. What is the squared Frobenius error (the sum of squared entry errors)?`, e, 'Only the dropped singular values matter.', R`The error is the sum of squares of what you dropped: $${sv.slice(k).map(x => `${x}^2`).join(' + ')} = ${e}$.`, { p: { sv, k }, wrong: [[sum(sv.slice(k)), 'square'], [sum(sv.slice(0, k).map(x => x * x)), 'reverse']] })
  }),
  g('lowrank.4', 2, r => {
    const m = r.pick([20, 50, 100]), n = r.pick([10, 30, 50, 100]), k = r.int(1, 3), t = k * (m + n + 1)
    return mc(R`You store a rank ${k} approximation of a $${m} \times ${n}$ matrix as $k$ left vectors, $k$ right vectors and $k$ singular values. How many numbers is that?`, nopts(t, [[m * n, 'concept'], [k * (m + n), 'term'], [k * m * n, 'op'], [m + n + 1, 'term']]),
      'Count the numbers for one piece, then multiply by the number of pieces.', R`Each piece needs $${m} + ${n} + 1 = ${m + n + 1}$ numbers. ${k === 1 ? 'There is one piece' : `There are ${k} pieces`}, so $${t}$ in total, compared with $${m * n}$ for the full matrix.`, { p: { m, n, k } })
  }),
  g('lowrank.5', 3, r => {
    const sv = r.pick([[2, 1, 0], [3, 1, 0], [2, 1, 1], [3, 1, 1], [4, 2, 0], [2, 2, 1], [6, 2, 0]]), T = sum(sv.map(x => x * x)), k = sv[0] ** 2 / T
    return mc(R`A matrix has singular values $${sv.join(', ')}$. What fraction of the total squared size does its best rank 1 approximation keep?`, nopts(k, [[sv[0] / sum(sv), 'square'], [1 - k, 'reverse'], [1 / 3, 'concept'], [sv[1] ** 2 / T, 'reverse']]),
      'Compare squares, not the singular values themselves.', R`The kept part is $${sv[0] ** 2}$ out of $${sv.map(x => x * x).join(' + ')} = ${T}$, which is $${N(k)}$. The squares add up like energy.`, { p: { sv } })
  }),
  s('lowrank.6', 3, mc(R`$A$ has rank 3 with singular values $8, 5, 2$. What is the spectral norm error (the largest stretch of $A - A_2$) of the best rank 2 approximation $A_2$?`, [['$2$'], ['$4$', 'square'], ['$5$', 'index'], ['$0$', 'concept']],
    'Ask what singular values are left in the difference.', R`$A - A_2$ keeps only the dropped piece, whose stretch is $2$. The spectral norm is the largest remaining singular value, with no squaring.`)),
]

export const examples: Record<string, Example> = {
  rank: { q: R`What is the rank of $${M([[2, 4], [1, 2]])}$?`, steps: ['It has nonzero entries, so the rank is at least 1.', R`Row 1 is $2$ times row 2, so the rows give only one direction.`, 'The rank is 1. It would be 0 only if every entry were 0.'] },
  inverse: { q: R`Find the inverse of $${M([[3, 1], [4, 2]])}$.`, steps: [R`Determinant: $3 \cdot 2 - 1 \cdot 4 = 2$.`, R`Swap the main diagonal and flip the other signs: $${M([[2, -1], [-4, 3]])}$.`, R`Divide by $2$: $${M([[1, -1 / 2], [-2, 3 / 2]])}$.`] },
  det: { q: R`Find $\det ${M([[2, -3], [4, 1]])}$.`, steps: [R`Main diagonal: $2 \cdot 1 = 2$.`, R`Other diagonal: $(-3) \cdot 4 = -12$.`, R`Subtract: $2 - (-12) = 14$. It is not zero, so the matrix is invertible.`] },
  indep: { q: R`Are $${V([1, 2])}$ and $${V([3, 5])}$ linearly independent?`, steps: [R`If they were dependent, one number would turn $1$ into $3$ and $2$ into $5$.`, R`The first needs $3$, but $3 \cdot 2 = 6$, not $5$.`, 'No single multiple works, so they are independent.'] },
  axb: { q: R`Solve $x + 2y = 7$ and $y = 2$.`, steps: ['The second equation already gives y.', R`Put it into the first: $x + 4 = 7$.`, R`So $x = 3$ and the solution is $${V([3, 2])}$. This is back substitution.`] },
  eigval: { q: R`Find the eigenvalues of $${M([[4, 1], [2, 3]])}$.`, steps: [R`The trace is $4 + 3 = 7$ and the determinant is $12 - 2 = 10$.`, R`Find two numbers with sum $7$ and product $10$.`, R`They are $5$ and $2$.`] },
  eigvec: { q: R`Is $${V([1, 1])}$ an eigenvector of $${M([[4, 1], [2, 3]])}$?`, steps: [R`Multiply: $${V([4 + 1, 2 + 3])} = ${V([5, 5])}$.`, R`This is $5$ times $${V([1, 1])}$.`, 'Yes, with eigenvalue 5. The vector stays on its own line.'] },
  eigdec: { q: R`$A = PDP^{-1}$ with $D = ${M([[2, 0], [0, 5]])}$. Find the eigenvalues and determinant of $A^2$.`, steps: [R`$A^2 = PD^2P^{-1}$ because the middle $P^{-1}P$ cancels.`, R`Its eigenvalues are $4$ and $25$.`, R`The determinant is their product, $100$.`] },
  symm: { q: R`Write $3x^2 - 8xy + y^2$ with a symmetric matrix.`, steps: [R`The squares go on the diagonal: $3$ and $1$.`, R`The $xy$ coefficient $-8$ is split into two equal halves, $-4$ each.`, R`$A = ${M([[3, -4], [-4, 1]])}$.`] },
  posdef: { q: R`Is $${M([[2, 3], [3, 5]])}$ positive definite?`, steps: [R`The top left entry is $2 > 0$.`, R`The determinant is $10 - 9 = 1 > 0$.`, 'Both are positive, so both eigenvalues are positive and the matrix is positive definite.'] },
  orth: { q: R`Make $${V([3, 4])}$ and $${V([-4, 3])}$ into orthonormal vectors.`, steps: [R`Their dot product is $-12 + 12 = 0$, so they are already perpendicular.`, R`Each has length $5$, so divide each by $5$.`, R`You get $${V([3 / 5, 4 / 5])}$ and $${V([-4 / 5, 3 / 5])}$.`] },
  proj: { q: R`Project $${V([5, 1])}$ onto $${V([2, 1])}$.`, steps: [R`Dot product: $10 + 1 = 11$. Squared length of the direction: $4 + 1 = 5$.`, R`The scale is $\frac{11}{5}$.`, R`The projection is $\frac{11}{5} \cdot ${V([2, 1])} = ${V([22 / 5, 11 / 5])}$.`] },
  svdc: { q: R`Find the singular values and rank of $${M([[0, 3], [0, 0]])}$.`, steps: [R`$A^T A = ${M([[0, 0], [0, 9]])}$.`, R`Its eigenvalues are $9$ and $0$, so the singular values are $3$ and $0$.`, 'One singular value is nonzero, so the rank is 1.'] },
  lowrank: { q: R`A matrix has singular values $10, 3, 1$. What is the squared error of the best rank 1 approximation?`, steps: ['Keep the largest singular value, 10.', R`Drop $3$ and $1$.`, R`The squared error is $3^2 + 1^2 = 10$.`] },
}
