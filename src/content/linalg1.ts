import { g, s, mc, num, tf, spot, V, M, N, P, C, SC, dot, dotS, plus, nopts, sum, type Example, type Item } from './dsl'
const R = String.raw
const TRIPLES = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13]]
const QUADS = [[1, 2, 2, 3], [2, 1, 2, 3], [2, 3, 6, 7], [6, 2, 3, 7], [2, 4, 4, 6], [4, 4, 7, 9], [1, 4, 8, 9]]

export const items: Item[] = [
  // ---------------- vectors ----------------
  g('dot.1', 1, r => {
    const a = [r.nz(-5, 5), r.nz(-5, 5)], b = [r.nz(-5, 5), r.nz(-5, 5)]
    return num(R`Let $u = ${V(a)}$ and $v = ${V(b)}$. What is the dot product $u \cdot v$?`, dot(a, b),
      'Multiply matching entries, then add the products. Watch the signs.',
      R`$${dotS(a, b)} = ${N(dot(a, b))}$. The dot product adds up how much matching entries agree.`,
      { p: { a, b }, wrong: [[Math.abs(a[0] * b[0]) + Math.abs(a[1] * b[1]), 'sign'], [a[0] * b[0] - a[1] * b[1], 'sign'], [a[0] * b[1] + a[1] * b[0], 'order']] })
  }),
  g('dot.2', 2, r => {
    const a = [r.nz(-4, 4), r.nz(-4, 4), r.nz(-4, 4)], b = [r.nz(-4, 4), r.nz(-4, 4), r.nz(-4, 4)], d = dot(a, b)
    const pr = a.map((x, i) => x * b[i])
    return mc(R`Let $u = ${V(a)}$ and $v = ${V(b)}$. What is $u \cdot v$?`,
      nopts(d, [[sum(pr.map(Math.abs)), 'sign'], [pr[0] + pr[1] - pr[2], 'sign'], [pr[0] + pr[1], 'early'], [-d, 'sign']]),
      'Find the three products first, each with its own sign, then add them.',
      R`The products are ${pr.map(x => `$${N(x)}$`).join(', ')}, and $${plus(pr)} = ${N(d)}$. The answer is one number, not a vector.`, { p: { a, b } })
  }),
  g('dot.3', 3, r => {
    const b = r.nz(-4, 4), c = r.nz(-4, 4), k = r.nz(-5, 5), a = r.nz(-1, 1) * Math.abs(c) * r.int(1, 2)
    const t = a * b + k * c
    return num(R`For which number $k$ is $${V([a, 'k'])} \cdot ${V([b, c])} = ${N(t)}$?`, k,
      'Write the dot product as an equation in k, then move the known product to the other side.',
      R`The dot product is $${N(a * b)} ${SC(c, 'k')}$. Setting it equal to $${N(t)}$ gives $${C(c, 'k')} = ${N(t - a * b)}$, so $k = ${N(k)}$.`,
      { p: { a, b, c, t }, wrong: [[-k, 'sign'], [c * k, 'early'], [(t + a * b) / c, 'sign']] })
  }),
  g('dot.4', 3, r => {
    const m = r.int(2, 6); let n = r.int(1, 5); if (n === m) n = m - 1
    return num(R`Vectors $u$ and $v$ have lengths $\|u\| = ${m}$ and $\|v\| = ${n}$. What is $(u + v) \cdot (u - v)$?`, m * m - n * n,
      'Expand it like a product of two brackets. Notice which terms cancel.',
      R`Expanding gives $u \cdot u - u \cdot v + v \cdot u - v \cdot v$. The middle terms cancel, and $u \cdot u = \|u\|^2$. So it is $${m * m} - ${n * n} = ${m * m - n * n}$.`,
      { p: { m, n }, wrong: [[m - n, 'square'], [m * m + n * n, 'sign']] })
  }),
  s('dot.5', 2, spot(R`Someone computes $${V([2, -3])} \cdot ${V([-1, -4])}$. Tap the first wrong line.`,
    [R`$2 \cdot (-1) + (-3) \cdot (-4)$`, R`$= -2 + (-12)$`, R`$= -14$`], 1, 'Check the sign of each product.',
    R`A negative times a negative is positive, so $(-3) \cdot (-4) = 12$. The right total is $-2 + 12 = 10$.`, { tag: 'sign' })),
  g('norms.1', 1, r => {
    const a = [r.nz(-6, 6), r.nz(-6, 6), r.nz(-6, 6)], n = sum(a.map(Math.abs))
    return num(R`What is the L1 norm of $x = ${V(a)}$?`, n, 'Drop the sign of each entry, then add.',
      R`The L1 norm adds absolute values: $${a.map(Math.abs).join(' + ')} = ${n}$. It is the total distance walked along the axes.`,
      { p: { a }, wrong: [[sum(a), 'sign'], [Math.max(...a.map(Math.abs)), 'formula']] })
  }),
  g('norms.2', 2, r => {
    const [x, y, z, n] = r.pick(QUADS), a = [x * r.nz(-1, 1), y * r.nz(-1, 1), z * r.nz(-1, 1)]
    return mc(R`What is the L2 norm of $x = ${V(a)}$?`,
      nopts(n, [[n * n, 'early'], [x + y + z, 'formula'], [Math.max(x, y, z), 'formula']]),
      'Square every entry, add the squares, and then there is one more step.',
      R`The squares add to $${x * x} + ${y * y} + ${z * z} = ${n * n}$, and $\sqrt{${n * n}} = ${n}$. The L2 norm is the straight line length.`, { p: { a } })
  }),
  g('norms.3', 3, r => {
    const [x, y, n] = r.pick(TRIPLES), a = [r.int(-4, 4), r.int(-4, 4)], b = [a[0] + x * r.nz(-1, 1), a[1] + y * r.nz(-1, 1)]
    return num(R`What is the L2 distance between $u = ${V(a)}$ and $v = ${V(b)}$?`, n,
      'Subtract the vectors first. Then find the length of the difference.',
      R`The difference is $u - v = ${V([a[0] - b[0], a[1] - b[1]])}$. Its length is $\sqrt{${x * x} + ${y * y}} = ${n}$.`,
      { p: { a, b }, wrong: [[n * n, 'early'], [x + y, 'formula']] })
  }),
  g('norms.4', 3, r => {
    const [x, y, n] = r.pick(TRIPLES), a = [x * r.nz(-1, 1), y * r.nz(-1, 1)]
    return num(R`For $x = ${V(a)}$, how much bigger is the L1 norm than the L2 norm?`, x + y - n,
      'Find both norms separately, then subtract.',
      R`L1 is $${x} + ${y} = ${x + y}$ and L2 is $\sqrt{${x * x + y * y}} = ${n}$. The gap is $${x + y - n}$. Walking along the axes is never shorter than the straight line.`,
      { p: { a }, wrong: [[x + y, 'early'], [n, 'early']] })
  }),
  s('cosine.1', 1, mc(R`You double every entry of $u$ but leave $v$ alone. What happens to the cosine similarity of $u$ and $v$?`,
    [['It stays the same'], ['It doubles', 'norm'], ['It is cut in half', 'reverse'], ['It is multiplied by 4', 'square']],
    'Think about whether the angle between the two arrows changes.',
    R`Doubling $u$ doubles the dot product and also doubles $\|u\|$, so the factor cancels. Cosine similarity measures only direction.`)),
  g('cosine.2', 2, r => {
    const [x, y, n] = r.pick([[3, 4, 5], [4, 3, 5]]), sx = r.nz(-1, 1), sy = r.nz(-1, 1), k = r.int(1, 3), a = [x * sx, y * sy], ax = r.int(0, 1), b = ax ? [0, k] : [k, 0]
    const d = dot(a, b) / k
    return mc(R`What is the cosine similarity of $u = ${V(a)}$ and $v = ${V(b)}$?`,
      nopts(d / n, [[-d / n, 'sign'], [d * k / n, 'norm'], [d * k, 'early'], [(ax ? a[0] : a[1]) / n, 'order']]),
      'Find the dot product, then divide by both lengths.',
      R`The dot product is $${N(d * k)}$ and the lengths are $${n}$ and $${k}$. So the cosine is $${k > 1 ? R`\frac{${d * k}}{${n * k}} = ` : ''}${N(d / n)}$.`, { p: { a, b } })
  }),
  g('cosine.3', 3, r => {
    const [x, y] = r.pick([[3, 4], [4, 3]]), sx = r.nz(-1, 1), a = [x * sx, y], b = [y * r.nz(-1, 1), x]
    const d = dot(a, b)
    return mc(R`What is the cosine similarity of $u = ${V(a)}$ and $v = ${V(b)}$?`,
      nopts(d / 25, [[d / 5, 'norm'], [-d / 25, 'sign'], [d, 'early'], [d === 0 ? 1 : 1, 'concept'], [d / 10, 'op']]),
      'You need the dot product and both lengths. Both vectors come from the same well known right triangle.',
      R`The dot product is $${N(d)}$. Both lengths are $5$, so divide by $5 \cdot 5 = 25$ to get $${N(d / 25)}$.`, { p: { a, b } })
  }),
  s('cosine.4', 3, mc(R`Two nonzero vectors satisfy $u \cdot v = -\|u\| \, \|v\|$, where $\|\cdot\|$ is length. What must be true?`,
    [['They point in exactly opposite directions'], ['They are perpendicular', 'concept'], ['They point the same way', 'sign'], ['They have the same length', 'norm']],
    'Turn the equation into a statement about the cosine of the angle.',
    R`Dividing by both lengths gives a cosine of $-1$. That happens only at $180^\circ$, so one vector is a negative multiple of the other.`)),
  s('cosine.5', 2, tf(R`If the cosine similarity of two nonzero vectors is $0$, their dot product must also be $0$.`, true,
    'Look at which part of the formula can make the whole fraction zero.',
    R`Cosine similarity is the dot product divided by the two lengths. A fraction is $0$ only when its top is $0$.`, { tag: 'concept' })),

  // ---------------- matmul ----------------
  g('matprod.1', 1, r => {
    const A = [[r.int(-3, 4), r.int(-3, 4)], [r.int(-3, 4), r.int(-3, 4)]], x = [r.nz(-3, 3), r.nz(-3, 3)], y = A.map(w => dot(w, x))
    const col = [dot([A[0][0], A[1][0]], x), dot([A[0][1], A[1][1]], x)]
    const opts: [string, ('shape' | 'sign' | 'arith')?][] = [[`$${V(y)}$`]]
    for (const [w, t] of [[col, 'shape'], [[A[0][0] * x[0] - A[0][1] * x[1], A[1][0] * x[0] - A[1][1] * x[1]], 'sign'], [[y[1], y[0]], 'shape'], [[y[0] + 1, y[1]], 'arith'], [[y[0], y[1] - 1], 'arith'], [[y[0] - 1, y[1] + 1], 'arith']] as const)
      if (opts.length < 4 && !opts.some(o => o[0] === `$${V(w as number[])}$`)) opts.push([`$${V(w as number[])}$`, t])
    return mc(R`Let $A = ${M(A)}$ and $x = ${V(x)}$. What is $Ax$?`, opts,
      'Take the dot product of each row of the matrix with the vector.',
      R`Row 1 gives $${dotS(A[0], x)} = ${N(y[0])}$ and row 2 gives $${dotS(A[1], x)} = ${N(y[1])}$. Each output entry is one row dotted with $x$.`, { p: { A, x } })
  }),
  g('matprod.2', 2, r => {
    const e = () => r.int(-3, 4), A = [[e(), e()], [e(), e()]], B = [[e(), e()], [e(), e()]], i = r.int(0, 1), j = r.int(0, 1)
    const right = A[i][0] * B[0][j] + A[i][1] * B[1][j]
    return num(R`Let $$A = ${M(A)}, \quad B = ${M(B)}$$ What is the entry of $AB$ in row ${i + 1}, column ${j + 1}?`, right,
      'Use one row from the left matrix and one column from the right matrix.',
      R`Row ${i + 1} of $A$ dotted with column ${j + 1} of $B$ is $${dotS(A[i], [B[0][j], B[1][j]])} = ${N(right)}$.`,
      { p: { A, B, i, j }, wrong: [[A[i][j] * B[i][j], 'op'], [B[i][0] * A[0][j] + B[i][1] * A[1][j], 'order']] })
  }),
  s('matprod.3', 3, mc(R`For square matrices $A$ and $B$, which expression always equals $(A + B)^2$?`,
    [[R`$A^2 + AB + BA + B^2$`], [R`$A^2 + 2AB + B^2$`, 'order'], [R`$A^2 + B^2$`, 'term'], [R`$A^2 + 2BA + B^2$`, 'order']],
    'Expand the product and keep the left and right order of each pair.',
    R`$(A+B)(A+B)$ gives four products. $AB$ and $BA$ can differ, so they cannot be merged into $2AB$.`)),
  g('matprod.4', 3, r => {
    const a = r.nz(-3, 4), n = r.int(3, 6)
    return num(R`Let $A = ${M([[1, a], [0, 1]])}$. What is the top right entry of $A^{${n}}$ (the product of ${n} copies of $A$)?`, a * n,
      'Multiply two copies and see how the top right entry changes. Then follow the pattern.',
      R`Each extra copy adds $${N(a)}$ to the top right entry and leaves the rest alone. After ${n} copies it is $${n} \cdot ${P(a)} = ${N(a * n)}$.`,
      { p: { a, n }, wrong: [[a ** n, 'op'], [a * (n - 1), 'index']] })
  }),
  g('affine.1', 1, r => {
    const w = [r.nz(-4, 4), r.nz(-4, 4)], x = [r.nz(-3, 3), r.nz(-3, 3)], b = r.nz(-5, 5), y = dot(w, x) + b
    return num(R`An affine map is $f(x) = w \cdot x + b$, with weights $w = ${V(w)}$ and bias $b = ${N(b)}$. What is $f(x)$ at $x = ${V(x)}$?`, y,
      'Do the dot product first, then add the bias.',
      R`The dot product is $${N(dot(w, x))}$. Adding the bias gives $${N(dot(w, x))} ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${N(y)}$.`,
      { p: { w, x, b }, wrong: [[y - b, 'bias'], [y - 2 * b, 'sign']] })
  }),
  s('affine.2', 2, mc(R`Let $f(x) = Ax + b$ with matrix $A$ and vector $b \neq 0$. Why is $f$ not a linear map?`,
    [[R`$f(0) = b$, but a linear map sends $0$ to $0$`], [R`$A$ may not be square`, 'concept'], [R`$A$ may not have an inverse`, 'concept'], ['Its graph is curved', 'concept']],
    'Test what happens to the zero vector.',
    R`Every linear map satisfies $f(0) = 0$. The shift $b$ breaks that, so the map is affine but not linear.`)),
  g('affine.3', 3, r => {
    const a = r.nz(-3, 3), b = r.nz(-4, 4), c = r.nz(-3, 3), d = r.nz(-4, 4)
    return num(R`Let $f(x) = ${C(a, 'x')} ${b < 0 ? '-' : '+'} ${Math.abs(b)}$ and $g(x) = ${C(c, 'x')} ${d < 0 ? '-' : '+'} ${Math.abs(d)}$. The map $g(f(x))$ is affine too. What is its constant term (its bias)?`, c * b + d,
      'The constant term is what you get when the input is zero.',
      R`At $x = 0$, $f(0) = ${N(b)}$, and $g(${N(b)}) = ${N(c)} \cdot ${P(b)} ${d < 0 ? '-' : '+'} ${Math.abs(d)} = ${N(c * b + d)}$. The second map also scales the first bias.`,
      { p: { a, b, c, d }, wrong: [[b + d, 'term'], [a * d + b, 'order']] })
  }),
  s('affine.4', 3, mc(R`Two affine layers run in a row with no activation: $h = W_1 x + b_1$, then $y = W_2 h + b_2$. ($W_i$ are weights, $b_i$ are biases.) Which single layer gives the same output?`,
    [[R`Weights $W_2 W_1$, bias $W_2 b_1 + b_2$`], [R`Weights $W_1 W_2$, bias $W_2 b_1 + b_2$`, 'order'], [R`Weights $W_2 W_1$, bias $b_1 + b_2$`, 'term'], [R`Weights $W_1 + W_2$, bias $b_1 + b_2$`, 'op']],
    'Substitute the first layer into the second and expand.',
    R`$W_2(W_1 x + b_1) + b_2 = W_2 W_1 x + W_2 b_1 + b_2$. This is why stacking layers without activations adds no power.`)),
  g('matshapes.1', 1, r => {
    const [m, n, k] = [r.int(2, 4), r.int(5, 7), r.int(8, 9)]
    return mc(R`$A$ is $${m} \times ${n}$ and $B$ is $${n} \times ${k}$. What is the shape of $AB$?`,
      [[R`$${m} \times ${k}$`], [R`$${k} \times ${m}$`, 'reverse'], [R`$${n} \times ${n}$`, 'shape'], ['It is not defined', 'shape']],
      'The inner sizes must match and then disappear. Look at the outer sizes.',
      R`The inner sizes ${n} and ${n} match, so the product exists. The outer sizes remain: $${m} \times ${k}$.`, { p: { m, n, k } })
  }),
  g('matshapes.2', 2, r => {
    const [m, n] = [r.int(2, 4), r.int(5, 8)]
    return mc(R`$X$ is $${m} \times ${n}$. What is the shape of $X^T X$, where $X^T$ is the transpose?`,
      [[R`$${n} \times ${n}$`], [R`$${m} \times ${m}$`, 'order'], [R`$${m} \times ${n}$`, 'shape'], [R`$${n} \times ${m}$`, 'early']],
      'Write the shape of the transpose first, then line up the two shapes.',
      R`$X^T$ is $${n} \times ${m}$, and $(${n} \times ${m})(${m} \times ${n})$ gives $${n} \times ${n}$. With samples as rows, this is features by features.`, { p: { m, n } })
  }),
  g('matshapes.3', 3, r => {
    const [b, i, o] = [r.int(10, 20), r.int(3, 5), r.int(6, 9)]
    return mc(R`$X$ is $${b} \times ${i}$, with one sample per row. You want $Y = XW + b$ to be $${b} \times ${o}$. What shapes do $W$ and the bias $b$ need?`,
      [[R`$W$: $${i} \times ${o}$, $b$: length ${o}`], [R`$W$: $${o} \times ${i}$, $b$: length ${o}`, 'reverse'], [R`$W$: $${i} \times ${o}$, $b$: length ${i}`, 'shape'], [R`$W$: $${b} \times ${o}$, $b$: length ${b}`, 'shape']],
      'Match the inner sizes to get the weights. Then ask how many outputs each sample has.',
      R`$(${b} \times ${i})(${i} \times ${o})$ gives $${b} \times ${o}$. The bias adds one number per output, so it has length ${o} and is shared by all samples.`, { p: { b, i, o } })
  }),
  s('matshapes.4', 3, mc(R`$u$ and $v$ are column vectors of length $n$. What are the shapes of $u^T v$ and $u v^T$?`,
    [[R`$1 \times 1$ and $n \times n$`], [R`$n \times n$ and $1 \times 1$`, 'reverse'], [R`$1 \times 1$ and $1 \times 1$`, 'concept'], [R`$n \times 1$ and $1 \times n$`, 'shape']],
    'Write each vector with its row and column counts, then multiply.',
    R`$(1 \times n)(n \times 1)$ is $1 \times 1$, the dot product. $(n \times 1)(1 \times n)$ is $n \times n$, the outer product.`)),
  s('matshapes.5', 2, spot(R`$A$ is $2 \times 3$, $B$ is $3 \times 4$ and $C$ is $4 \times 1$. Tap the wrong line.`,
    [R`$AB$ is $2 \times 4$`, R`$BC$ is $3 \times 1$`, R`$ABC$ is $2 \times 1$`, R`$B^T A^T$ is $3 \times 2$`], 3, 'Check inner and outer sizes on each line, and transpose carefully.',
    R`$B^T$ is $4 \times 3$ and $A^T$ is $3 \times 2$, so $B^T A^T$ is $4 \times 2$. It equals $(AB)^T$.`, { tag: 'shape' })),
]

export const examples: Record<string, Example> = {
  dot: { q: R`Find $${V([2, -1, 3])} \cdot ${V([4, 5, -2])}$.`, steps: [R`Multiply matching entries: $8$, $-5$ and $-6$.`, R`Add them with their signs: $8 - 5 - 6 = -3$.`, 'The negative total means the vectors point more away from each other than together.'] },
  norms: { q: R`Find the L1 and L2 norms of $${V([-6, 8])}$.`, steps: [R`L1: add absolute values, $6 + 8 = 14$.`, R`L2: add squares, $36 + 64 = 100$.`, R`Then take the root: $\sqrt{100} = 10$.`] },
  cosine: { q: R`Find the cosine similarity of $${V([1, 0])}$ and $${V([6, 8])}$.`, steps: [R`Dot product: $1 \cdot 6 + 0 \cdot 8 = 6$.`, R`Lengths: $1$ and $\sqrt{36 + 64} = 10$.`, R`Divide: $\frac{6}{1 \cdot 10} = \frac{3}{5}$.`] },
  matprod: { q: R`Multiply $${M([[1, 2], [0, -1]])}$ by $${V([3, 4])}$.`, steps: [R`Row 1: $1 \cdot 3 + 2 \cdot 4 = 11$.`, R`Row 2: $0 \cdot 3 + (-1) \cdot 4 = -4$.`, R`The result is $${V([11, -4])}$. For two matrices, repeat this for every column of the right one, and keep the order.`] },
  affine: { q: R`Let $f(x) = 2x + 3$ and $g(x) = -x + 1$. What is $g(f(x))$?`, steps: [R`Put $f(x)$ into $g$: $-(2x + 3) + 1$.`, R`Expand: $-2x - 3 + 1$.`, R`Combine: $-2x - 2$. Two affine maps in a row make one affine map.`] },
  matshapes: { q: R`$A$ is $5 \times 2$ and $B$ is $2 \times 7$. What shapes are $AB$ and $A^T A$?`, steps: [R`$AB$: the inner 2s match, so it is $5 \times 7$.`, R`$A^T$ is $2 \times 5$.`, R`$A^T A$ is $(2 \times 5)(5 \times 2)$, which is $2 \times 2$.`] },
}
