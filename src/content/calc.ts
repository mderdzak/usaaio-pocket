import { g, s, mc, num, tf, spot, ord, V, M, N, P, S, C, SC, dot, dotS, nopts, topts, type Example, type Item } from './dsl'
const R = String.raw

export const items: Item[] = [
  // ---------------- partials ----------------
  g('partial.1', 1, r => {
    const a = r.nz(-4, 5), b = r.nz(-4, 5), x = r.nz(-3, 3), y = r.nz(-3, 3)
    return num(R`Let $f(x, y) = ${C(a, 'x^2')} ${SC(b, 'y')}$. What is $\frac{\partial f}{\partial x}$ at $(${N(x)}, ${N(y)})$?`, 2 * a * x, 'Treat y as a constant. What is the slope of a constant?',
      R`The $y$ term does not change with $x$, so it drops out. That leaves $${C(2 * a, 'x')}$, which is $${N(2 * a * x)}$ at $x = ${N(x)}$.`, { p: { a, b, x, y }, wrong: [[2 * a * x + b, 'term'], [a * x, 'half'], [a * x * x + b * y, 'concept']] })
  }),
  g('partial.2', 2, r => {
    const a = r.nz(-3, 4), n = r.int(2, 3), b = r.nz(-4, 4), t = (s1: string, s2: string) => `$${s1} ${s2}$`
    return mc(R`Let $f(x, y) = ${C(a, `x^${n}y`)} ${SC(b, 'y')}$. What is $\frac{\partial f}{\partial y}$?`,
      topts(t(C(a, `x^${n}`), S(b)), [[t(C(n * a, n === 2 ? 'xy' : 'x^2y'), S(b)), 'concept'], [`$${C(a, `x^${n}`)}$`, 'term'], [t(C(a, `x^${n}y`), S(b)), 'early'], [t(C(a, `x^${n}`), SC(b, 'y')), 'early']]),
      'Treat x as a constant, so both terms are a constant times y.', R`With $x$ fixed, each term is a number times $y$, so its slope is that number.`, { p: { a, n, b } })
  }),
  g('partial.3', 3, r => {
    const a = r.pick([1, 2, 3, -1, -2]), b = r.nz(-3, 3), x = r.nz(-2, 2), y = r.nz(-2, 2), u = a * x + b * y, v = 2 * u * b
    return num(R`Let $f(x, y) = (${C(a, 'x')} ${SC(b, 'y')})^2$. What is $\frac{\partial f}{\partial y}$ at $(${N(x)}, ${N(y)})$?`, v, 'Use the chain rule. The bracket has its own slope with respect to y.',
      R`The outer slope is $2 \cdot ${P(u)}$, since the bracket equals $${N(u)}$. The bracket changes by $${N(b)}$ per unit of $y$. The product is $${N(v)}$.`, { p: { a, b, x, y }, wrong: [[2 * u, 'chain'], [2 * u * a, 'concept'], [u * b, 'half']] })
  }),
  s('partial.4', 3, mc(R`Let $f(x, y) = e^{xy}$. What is $\frac{\partial^2 f}{\partial x \, \partial y}$?`, [[R`$(1 + xy)\,e^{xy}$`], [R`$xy\,e^{xy}$`, 'term'], [R`$e^{xy}$`, 'chain'], [R`$y^2 e^{xy}$`, 'concept']],
    'Take one partial first. The result is a product, so the next step needs the product rule.', R`First $\frac{\partial f}{\partial y} = x e^{xy}$. Then the product rule in $x$ gives $e^{xy} + x \cdot y e^{xy}$. The easy term to forget is the first one.`)),
  g('grad.1', 1, r => {
    const a = r.nz(-4, 4), b = r.nz(-4, 4), x = r.nz(-3, 3), y = r.nz(-3, 3)
    return mc(R`Let $f(x, y) = ${C(a, 'x')} ${SC(b, 'y^2')}$. What is the gradient $\nabla f$ at $(${N(x)}, ${N(y)})$?`,
      topts(`$${V([a, 2 * b * y])}$`, [[`$${V([a * x, 2 * b * y])}$`, 'concept'], [`$${V([a, b * y])}$`, 'half'], [`$${V([2 * b * y, a])}$`, 'order'], [`$${V([a, -2 * b * y])}$`, 'sign']], [[`$${V([a, 2 * b])}$`, 'early'], [`$${V([a + 1, 2 * b * y])}$`, 'arith']]),
      'Find each partial derivative, then plug in the point.', R`$\frac{\partial f}{\partial x} = ${N(a)}$ and $\frac{\partial f}{\partial y} = ${C(2 * b, 'y')}$. At the point that is $${V([a, 2 * b * y])}$. It points in the direction of fastest increase.`, { p: { a, b, x, y } })
  }),
  g('grad.2', 2, r => {
    const x = r.nz(-4, 4), y = r.nz(-4, 4)
    return mc(R`Let $f(x, y) = xy$. What is $\nabla f$ at $(${N(x)}, ${N(y)})$?`, topts(`$${V([y, x])}$`, [[`$${V([x, y])}$`, 'order'], [`$${V([1, 1])}$`, 'concept'], [`$${V([-y, -x])}$`, 'sign']], [[`$${V([x * y, x * y])}$`, 'concept'], [`$${V([0, 1])}$`, 'concept'], [`$${V([2 * x, 2 * y])}$`, 'concept']]),
      'For each partial, the other variable acts as the coefficient.', R`$\frac{\partial f}{\partial x} = y$ and $\frac{\partial f}{\partial y} = x$, so the entries swap places: $${V([y, x])}$.`, { p: { x, y } })
  }),
  s('grad.3', 3, mc(R`You stand on a level curve of $f$ (a curve where $f$ is constant) at a point with $\nabla f \neq 0$. Which way does $\nabla f$ point?`, [['Perpendicular to the curve'], ['Along the curve', 'concept'], ['Toward the origin', 'concept'], [R`Toward lower values of $f$`, 'sign']],
    'Moving along the curve does not change the value. What does that say about a dot product?', R`Along the curve the change is $\nabla f \cdot u = 0$ for a direction $u$ on the curve. So the gradient is perpendicular to it, and it points toward higher values.`)),
  g('grad.4', 3, r => {
    const a = r.nz(-3, 3), b = r.nz(-3, 3), k = r.pick([1, 2]), x0 = r.nz(-3, 3), y0 = r.nz(-3, 3), c = -2 * x0 * k, d = -2 * y0
    return mc(R`At which point is the gradient of $f(x, y) = ${k === 1 ? '' : k}x^2 + y^2 ${SC(c, 'x')} ${SC(d, 'y')} ${S(a + b || 1)}$ equal to zero?`,
      topts(`$(${N(x0)}, ${N(y0)})$`, [[`$(${N(-x0)}, ${N(-y0)})$`, 'sign'], [`$(${N(c)}, ${N(d)})$`, 'early'], [`$(${N(2 * x0)}, ${N(2 * y0)})$`, 'half']], [[`$(${N(y0)}, ${N(x0)})$`, 'order'], ['$(0, 0)$', 'concept']]),
      'Set each partial derivative to zero and solve the two small equations.', R`$${C(2 * k, 'x')} ${S(c)} = 0$ gives $x = ${N(x0)}$, and $2y ${S(d)} = 0$ gives $y = ${N(y0)}$. This bowl has its lowest point there.`, { p: { k, c, d } })
  }),
  g('dirder.1', 1, r => {
    const g0 = [r.nz(-6, 6), r.nz(-6, 6)], ax = r.int(0, 1), sg = r.nz(-1, 1), u = ax ? [0, sg] : [sg, 0], v = dot(g0, u)
    return num(R`At a point, $\nabla f = ${V(g0)}$. What is the directional derivative of $f$ in the unit direction $u = ${V(u)}$?`, v, 'Take the dot product of the gradient with the unit direction.', R`$\nabla f \cdot u = ${dotS(g0, u)} = ${N(v)}$. It is the slope you feel when walking in direction $u$.`, { p: { g0, u }, wrong: [[-v, 'sign'], [g0[0] + g0[1], 'concept']] })
  }),
  g('dirder.2', 2, r => {
    const [a, b, n] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]]), k = [a * r.nz(-1, 1), b * r.nz(-1, 1)], up = r.bool()
    return num(R`At a point, $\nabla f = ${V(k)}$. What is the ${up ? 'largest' : 'smallest (most negative)'} directional derivative over all unit directions?`, up ? n : -n, 'The best direction lines up with the gradient. How long is the gradient?',
      R`$\nabla f \cdot u = \|\nabla f\| \cos\theta$, where $\theta$ is the angle between them. The ${up ? 'largest cosine is $1$' : 'smallest cosine is $-1$'}, so the answer is $${up ? n : -n}$.`, { p: { k, up }, wrong: [[up ? -n : n, 'sign'], [a + b, 'formula'], [n * n, 'early']] })
  }),
  g('dirder.3', 3, r => {
    const [a, b] = r.pick([[3, 4], [4, 3]]), d = [a * r.nz(-1, 1), b], m = [r.nz(-3, 3), r.nz(-3, 3)], g0 = [m[0] * 5, m[1] * 5], v = dot(g0, d) / 5
    return num(R`At a point, $\nabla f = ${V(g0)}$. What is the directional derivative in the direction of $d = ${V(d)}$? (Note that $d$ is not a unit vector.)`, v, 'Turn the direction into a unit vector before the dot product.',
      R`$\|d\| = 5$, so the unit direction is $\frac{1}{5}d$. Then $\frac{1}{5}(${dotS(g0, d)}) = \frac{1}{5} \cdot ${P(5 * v)} = ${N(v)}$. Skipping the division would measure length as well as slope.`, { p: { g0, d }, wrong: [[5 * v, 'norm'], [-v, 'sign']] })
  }),
  s('dirder.4', 3, mc(R`At a point, the directional derivative of a smooth $f$ is $2$ in direction $${V([1, 0])}$ and $-1$ in direction $${V([0, 1])}$. What is it in direction $${V([-1, 0])}$?`, [['$-2$'], ['$2$', 'sign'], ['$1$', 'concept'], ['It cannot be known', 'concept']],
    'You know the gradient from the two given slopes.', R`The gradient is $${V([2, -1])}$. Its dot product with $${V([-1, 0])}$ is $-2$. Walking backward flips the sign of the slope.`)),

  // ---------------- matcalc ----------------
  s('mcalc.1', 1, mc(R`Let $f(x) = a^T x$ with a constant vector $a$. What is $\nabla_x f$?`, [[R`$a$`], [R`$x$`, 'concept'], [R`$2a$`, 'half'], [R`$a^T x$`, 'early']],
    'Write the product as a sum and look at the slope for one entry.', R`$f = a_1 x_1 + a_2 x_2 + \dots$, so the slope for $x_i$ is $a_i$. Collecting them gives $a$. It is the vector version of the slope of $ax$.`)),
  g('mcalc.2', 1, r => {
    const x = [r.nz(-5, 5), r.nz(-5, 5)]
    return mc(R`Let $f(x) = x^T x = \|x\|^2$. What is $\nabla f$ at $x = ${V(x)}$?`, topts(`$${V(x.map(t => 2 * t))}$`, [[`$${V(x)}$`, 'half'], [`$${V(x.map(t => t * t))}$`, 'concept'], [`$${V(x.map(t => -2 * t))}$`, 'sign']], [[`$${V([2, 2])}$`, 'concept'], [`$${V(x.map(t => 2 * t + 1))}$`, 'arith']]),
      'Each entry is squared and added. Take the slope of one square.', R`$f = x_1^2 + x_2^2$, so the gradient is $2x = ${V(x.map(t => 2 * t))}$. It is the vector version of the slope of $x^2$.`, { p: { x } })
  }),
  s('mcalc.3', 2, mc(R`$A$ is symmetric. What is the gradient of $f(x) = x^T A x$?`, [[R`$2Ax$`], [R`$Ax$`, 'half'], [R`$2A$`, 'early'], [R`$x^T A$`, 'half']],
    'The variable appears twice, so two equal pieces show up.', R`In general the gradient is $(A + A^T)x$, one piece for each $x$. When $A = A^T$ the pieces match and give $2Ax$.`)),
  g('mcalc.4', 2, r => {
    const a = r.int(1, 3), b = r.nz(-2, 2), c = r.int(1, 3), x = [r.nz(-2, 2), r.nz(-2, 2)], A = [[a, b], [b, c]], y = A.map(w => dot(w, x))
    return mc(R`Let $f(x) = x^T A x$ with $A = ${M(A)}$. What is $\nabla f$ at $x = ${V(x)}$?`, topts(`$${V(y.map(t => 2 * t))}$`, [[`$${V(y)}$`, 'half'], [`$${V([2 * a * x[0], 2 * c * x[1]])}$`, 'term'], [`$${V(y.map(t => -2 * t))}$`, 'sign']], [[`$${V([2 * y[0] + 2, 2 * y[1]])}$`, 'arith'], [`$${V([2 * y[0], 2 * y[1] - 2])}$`, 'arith']]),
      'The matrix is symmetric, so multiply it by the vector and account for the two copies of x.', R`$Ax = ${V(y)}$, and the gradient is $2Ax = ${V(y.map(t => 2 * t))}$.`, { p: { A, x } })
  }),
  s('mcalc.5', 3, mc(R`The least squares loss is $L(w) = \|Xw - y\|^2$, with data matrix $X$, weights $w$ and targets $y$. What is $\nabla_w L$?`, [[R`$2X^T(Xw - y)$`], [R`$2X(Xw - y)$`, 'shape'], [R`$2(Xw - y)$`, 'chain'], [R`$X^T(Xw - y)^2$`, 'concept']],
    'Use the chain rule, then check that the result has the same shape as the weights.', R`The outer slope is $2(Xw - y)$ and the inner map is $X$. Multiplying by $X^T$ turns one number per sample into one number per weight.`)),
  s('mcalc.6', 3, ord(R`Order the derivation of the gradient of $L(w) = \|Xw - y\|^2$, where $X$ is data, $w$ weights and $y$ targets.`,
    [R`$L = (Xw - y)^T(Xw - y)$`, R`$L = w^T X^T X w - 2y^T X w + y^T y$`, R`$\nabla L = 2X^T X w - 2X^T y$`, R`$\nabla L = 2X^T(Xw - y)$`], 'Rewrite the length, expand, differentiate, then factor.', R`The squared length becomes a product, which expands into quadratic, linear and constant parts. The constant has zero gradient.`)),
  g('hess.1', 1, r => {
    const a = r.nz(-3, 4), b = r.nz(-3, 4), c = r.nz(-4, 4)
    return num(R`Let $f(x, y) = ${C(a, 'x^2')} ${SC(c, 'xy')} ${SC(b, 'y^2')}$. What is the top left entry of its Hessian, $\frac{\partial^2 f}{\partial x^2}$?`, 2 * a, 'Take the x partial twice.', R`The first partial is $${C(2 * a, 'x')} ${SC(c, 'y')}$. Its slope in $x$ is $${N(2 * a)}$.`, { p: { a, b, c }, wrong: [[a, 'half'], [c, 'concept']] })
  }),
  s('hess.2', 1, tf(R`For a smooth function $f(x, y)$, the Hessian matrix is symmetric.`, true, 'Compare taking x first then y with taking y first then x.', R`For smooth functions the mixed partials agree: $\frac{\partial^2 f}{\partial x \partial y} = \frac{\partial^2 f}{\partial y \partial x}$. Those are the mirrored entries.`, { tag: 'concept' })),
  g('hess.3', 2, r => {
    const a = r.nz(-3, 3), b = r.nz(-3, 3), c = r.nz(-4, 4)
    const m = (x: number, y: number, z: number) => `$${M([[x, y], [y, z]])}$`
    return mc(R`What is the Hessian of $f(x, y) = ${C(a, 'x^2')} ${SC(c, 'xy')} ${SC(b, 'y^2')}$?`, topts(m(2 * a, c, 2 * b), [[m(a, c, b), 'half'], [m(2 * a, 2 * c, 2 * b), 'half'], [m(2 * a, 0, 2 * b), 'term']], [[m(2 * b, c, 2 * a), 'order'], [m(2 * a, -c, 2 * b), 'sign']]),
      'Square terms go on the diagonal after two derivatives. The mixed term is differentiated once in each variable.', R`$\frac{\partial^2 f}{\partial x^2} = ${N(2 * a)}$, $\frac{\partial^2 f}{\partial y^2} = ${N(2 * b)}$, and the mixed partial is $${N(c)}$ in both off diagonal spots.`, { p: { a, b, c } })
  }),
  g('hess.4', 2, r => {
    const k = r.int(0, 2), a = r.int(1, 5), b = r.int(1, 5), H = k === 0 ? [[a, 0], [0, b]] : k === 1 ? [[-a, 0], [0, -b]] : [[a, 0], [0, -b]], o = ['A local minimum', 'A local maximum', 'A saddle point']
    return mc(R`At a point where $\nabla f = 0$, the Hessian is $${M(H)}$. What is this point?`, [[o[k]], ...[0, 1, 2].filter(i => i !== k).map(i => [o[i], i + k === 1 ? 'sign' : 'concept'] as [string, 'sign' | 'concept']), ['It cannot be decided', 'concept']],
      'Look at the signs of the curvatures along each axis.', ['Both curvatures are positive, so the surface bends up in every direction.', 'Both curvatures are negative, so the surface bends down in every direction.', 'It bends up one way and down the other, like a saddle.'][k], { p: { H } })
  }),
  g('hess.5', 3, r => {
    const x = r.nz(-2, 3), y = r.nz(-2, 3), v = 2 * x
    return num(R`Let $f(x, y) = x^2 y$. What is the mixed partial $\frac{\partial^2 f}{\partial x \, \partial y}$ at $(${N(x)}, ${N(y)})$?`, v, 'Take the partial in one variable, then differentiate the result in the other.', R`$\frac{\partial f}{\partial y} = x^2$, and its slope in $x$ is $2x$. At $x = ${N(x)}$ that is $${N(v)}$.`, { p: { x, y }, wrong: [[2 * y, 'concept'], [2 * x * y, 'early'], [x * x, 'early']] })
  }),
  s('hess.6', 3, mc(R`Near a point $x$, the second order Taylor expansion is $f(x + d) \approx f(x) + \nabla f^T d + {?}$ Here $d$ is a small step and $H$ is the Hessian. What is the missing term?`, [[R`$\frac{1}{2} d^T H d$`], [R`$d^T H d$`, 'half'], [R`$H d$`, 'shape'], [R`$\frac{1}{2} \nabla f^T H$`, 'concept']],
    'Compare with the one variable version, and check that the term is a single number.', R`In one variable the term is $\frac{1}{2}f''(x)d^2$. The vector version replaces $f''$ with $H$ and puts $d$ on both sides.`)),

  // ---------------- descent ----------------
  g('gd.1', 1, r => {
    const w = r.nz(-5, 6), gr = r.pick([-6, -4, -2, 2, 4, 6]), h = r.pick([0.5, 1]), v = w - h * gr
    return num(R`One gradient descent step is $w \leftarrow w - \eta g$, with learning rate $\eta$ and gradient $g$. If $w = ${N(w)}$, $g = ${N(gr)}$ and $\eta = ${N(h)}$, what is the new $w$?`, v, 'Multiply the learning rate by the gradient, then subtract it.', R`$${N(w)} - ${N(h)} \cdot ${P(gr)} = ${N(v)}$. Subtracting moves downhill, against the gradient.`, { p: { w, gr, h }, wrong: [[w + h * gr, 'sign'], [w - gr, 'term'], [h * gr, 'early']] })
  }),
  g('gd.2', 2, r => {
    const w = r.nz(-4, 6), c = r.int(-3, 4), h = r.pick([0.5, 0.25, 1]), cc = c === w ? c + 2 : c, v = w - h * 2 * (w - cc)
    return num(R`Let $f(w) = (w ${cc === 0 ? '- 0' : S(-cc)})^2$. Start at $w = ${N(w)}$ and take one gradient descent step with learning rate $${N(h)}$. What is the new $w$?`, v, 'Find the slope at the start, then step against it.', R`The slope is $2(w ${cc === 0 ? '- 0' : S(-cc)}) = ${N(2 * (w - cc))}$. The step gives $${N(w)} - ${N(h)} \cdot ${P(2 * (w - cc))} = ${N(v)}$.`, { p: { w, c: cc, h }, wrong: [[w + h * 2 * (w - cc), 'sign'], [w - h * (w - cc), 'half']] })
  }),
  g('gd.3', 3, r => {
    const w0 = r.pick([8, 16, -8, 24]), h = r.pick([0.25, 0.5]), a = 1, f = 1 - 2 * h * a / 1, n = h === 0.5 ? 1 : 3, k = h === 0.5 ? 1 : 1 - 0.5
    const ans = h === 0.5 ? 0 : w0 * k ** n
    return num(R`Minimize $f(w) = w^2$ from $w_0 = ${N(w0)}$ with learning rate $${N(h)}$. What is $w$ after ${n === 1 ? '1 step' : `${n} steps`}?`, ans, 'Find the factor that multiplies w at each step, then apply it repeatedly.', R`Each step gives $w - ${N(h)} \cdot 2w = ${f === 0 ? '0' : `${N(f)}w`}$. ${f === 0 ? 'This learning rate lands exactly on the minimum.' : `After ${n} steps that is $${N(w0)} \\cdot ${N(f ** n)} = ${N(ans)}$.`}`, { p: { w0, h, n }, wrong: [[w0 * f, 'early'], [-ans, 'sign']] })
  }),
  g('gd.4', 3, r => {
    const w = [r.nz(-3, 4), r.nz(-3, 4)], a = r.pick([1, 2, 3]), h = 0.5, v = [w[0] - h * 2 * w[0], w[1] - h * 2 * a * w[1]]
    return mc(R`Let $f(w_1, w_2) = w_1^2 ${SC(a, 'w_2^2')}$. Take one gradient descent step from $${V(w)}$ with learning rate $\frac{1}{2}$. Where do you land?`,
      topts(`$${V(v)}$`, [[`$${V([w[0] + w[0], w[1] + a * w[1]])}$`, 'sign'], [`$${V([w[0] / 2, w[1] - a * w[1] / 2])}$`, 'half'], [`$${V([0, 0])}$`, 'over']], [[`$${V([v[0], v[1] + 1])}$`, 'arith'], [`$${V([v[0] + 1, v[1]])}$`, 'arith']]),
      'Compute the gradient at the starting point, then update each entry on its own.', R`The gradient is $${V([2 * w[0], 2 * a * w[1]])}$. Half of it is $${V([w[0], a * w[1]])}$, and subtracting gives $${V(v)}$.${a > 1 ? ' The two directions have different curvature, so one rate does not suit both.' : ''}`, { p: { w, a } })
  }),
  s('lr.1', 1, mc('The training loss jumps up and down and then grows without limit. What is the most likely cause?', [['The learning rate is too large'], ['The learning rate is too small', 'reverse'], ['There are too many training samples', 'concept'], ['The loss is convex', 'concept']],
    'Picture stepping across a valley.', 'Steps that are too long overshoot the bottom and land higher on the other side each time. A tiny rate would be slow but steady.')),
  g('lr.2', 2, r => {
    const w = r.pick([2, 4, 6, -2, -4]), n = r.pick([2, 4, 8]), h = 1 / n, a = n / 2
    return num(R`Let $f(w) = ${C(a, 'w^2')}$. Starting at $w = ${N(w)}$, which learning rate $\eta$ reaches the minimum in exactly one step?`, h, 'Write the update and set the new value equal to the minimum point.', R`The update is $w - \eta \cdot ${n}w = (1 - ${n}\eta)w$. It is zero when $\eta = ${N(h)}$, one over the curvature $f'' = ${n}$.`, { p: { a, w }, wrong: [[1 / a, 'half'], [n, 'reverse']] })
  }),
  g('lr.3', 3, r => {
    const a = r.pick([1, 2, 4, 5, 3]), k = 2 * a
    return mc(R`Gradient descent on $f(w) = ${C(a, 'w^2')}$ shrinks toward $0$ only if the learning rate $\eta$ is positive and below some limit. What is the limit?`, nopts(1 / a, [[1 / k, 'half'], [2 / a, 'half'], [a, 'reverse'], [k, 'reverse']]),
      'Find the factor that multiplies w each step. Its size must stay below 1.', R`Each step multiplies $w$ by $1 - ${k}\eta$. We need $|1 - ${k}\eta| < 1$, which means $0 < \eta < ${N(1 / a)}$. At half this limit it lands on the minimum in one step.`, { p: { a } })
  }),
  s('lr.4', 3, mc(R`Each step of gradient descent on $f(w) = w^2$ multiplies $w$ by $1 - 2\eta$. With $\eta = 0.75$, what does the path look like?`, [['It flips sign each step and shrinks to 0'], ['It shrinks to 0 without changing sign', 'sign'], ['It flips sign each step and grows', 'concept'], ['It reaches 0 in one step', 'concept']],
    'Work out the factor. Look at its sign and its size separately.', R`The factor is $-0.5$. The negative sign makes it hop across the minimum, and the size below $1$ makes it shrink.`)),
  g('convex.1', 1, r => {
    const k = r.int(0, 3), o: [string, boolean, string][] = [['x^2', true, "Its second derivative is $2$, which is positive everywhere."], ['x^3', false, 'Its second derivative is $6x$, which is negative for negative $x$.'], ['e^x', true, 'Its second derivative is $e^x$, which is positive everywhere.'], ['-x^2', false, 'Its second derivative is $-2$, so it bends down. It is concave.']]
    return tf(R`The function $f(x) = ${o[k][0]}$ is convex on all real numbers.`, o[k][1], 'Check the sign of the second derivative everywhere.', `${o[k][2]} Convex means it never bends downward.`, { p: { k }, tag: 'concept' })
  }),
  s('convex.2', 2, mc('Why is a convex loss helpful for gradient descent?', [['Every local minimum is a global minimum'], ['It has no minimum at all', 'concept'], ['Any learning rate will converge', 'over'], ['The gradient is the same everywhere', 'concept']],
    'Think about whether you can get stuck in a bad valley.', 'A convex function has no separate bad valleys. A learning rate that is too large can still make training blow up.')),
  g('convex.3', 3, r => {
    const a = r.pick([1, 2, 3, 4]), k = r.int(1, 4), c = a * k * k
    return num(R`For $f(x, y) = ${C(a, 'x^2')} ${SC(2 * a * k, 'xy')} + c\,y^2$, what is the smallest $c$ that makes $f$ convex?`, c, 'Write the Hessian and ask when its determinant is not negative.', R`The Hessian is $${M([[2 * a, 2 * a * k], [2 * a * k, '2c']])}$. Its determinant $${4 * a}c - ${4 * a * a * k * k}$ must be at least $0$, so $c \geq ${c}$. Convex allows zero curvature.`, { p: { a, b: 2 * a * k }, wrong: [[c + 1, 'concept'], [4 * c, 'half'], [k * k, 'early']] })
  }),
  s('convex.4', 3, mc(R`$f$ and $g$ are convex functions. Which one might not be convex?`, [[R`$f - g$`], [R`$f + g$`, 'concept'], [R`$3f$`, 'concept'], [R`$\max(f, g)$`, 'concept']],
    'Try flat and curved examples. Which operation can turn a bowl upside down?', R`With $f = 0$ and $g = x^2$, the difference is $-x^2$, which is concave. Sums, positive multiples and maximums keep convexity.`)),

  // ---------------- lagrange ----------------
  s('lagr.1', 1, mc(R`You maximize $f(x)$ subject to $g(x) = 0$. What holds at the best point, if $\nabla g \neq 0$ there?`, [[R`$\nabla f = \lambda \nabla g$ for some number $\lambda$`], [R`$\nabla f = 0$ always`, 'over'], [R`$\nabla f \cdot \nabla g = 0$ always`, 'concept'], [R`$f = g$`, 'concept']],
    'If the gradient had a part along the constraint, you could still improve.', R`Moving along the constraint cannot help any more, so $\nabla f$ has no part along it. That makes it parallel to $\nabla g$. The number $\lambda$ is the multiplier.`)),
  g('lagr.2', 1, r => {
    const k = r.int(2, 9)
    return num(R`Maximize $xy$ subject to $x + y = ${2 * k}$. What is the best $x$?`, k, 'Set the two gradients parallel. What does that say about x and y?', R`$\nabla(xy) = ${V(['y', 'x'])}$ must be a multiple of $${V([1, 1])}$, so $x = y$. The sum $${2 * k}$ then gives $x = ${k}$.`, { p: { s: 2 * k }, wrong: [[2 * k, 'half'], [k * k, 'concept']] })
  }),
  g('lagr.3', 2, r => {
    const k = r.int(1, 6) * 2
    return num(R`Minimize $x^2 + y^2$ subject to $x + y = ${k}$. What is the smallest value of $x^2 + y^2$?`, k * k / 2, 'Find the best point using symmetry or parallel gradients, then plug it back in.', R`$${V(['2x', '2y'])}$ must be parallel to $${V([1, 1])}$, so $x = y = ${k / 2}$. The value is $${k * k / 4} + ${k * k / 4} = ${k * k / 2}$. The question asks for the value, not the point.`, { p: { k }, wrong: [[k / 2, 'early'], [k * k, 'half'], [k * k / 4, 'term']] })
  }),
  s('lagr.4', 2, spot(R`Maximize $f = x + y$ subject to $x^2 + y^2 = 2$. Tap the first wrong line.`, [R`Set $${V([1, 1])} = \lambda ${V(['2x', '2y'])}$`, R`So $x = y$`, R`Then $2x^2 = 2$, so $x = 1$ or $x = -1$`, R`The maximum is at $(-1, -1)$`], 3, 'Compare the value of the function at both candidates.',
    R`$f(1, 1) = 2$ and $f(-1, -1) = -2$. The maximum is at $(1, 1)$. The multiplier condition finds both the best and the worst point.`, { tag: 'sign' })),
  g('lagr.5', 3, r => {
    const [a, b, n] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13]]), q = [a * r.nz(-1, 1), b * r.nz(-1, 1)], rad = r.int(1, 3)
    return num(R`What is the maximum of $f(x, y) = ${C(q[0], 'x')} ${SC(q[1], 'y')}$ on the circle $x^2 + y^2 = ${rad * rad}$?`, n * rad, 'The best point lines up with the coefficient vector. Use lengths.', R`At the best point $${V(['x', 'y'])}$ is parallel to $${V(q)}$, which has length ${n}. The circle has radius ${rad}, so the maximum is $${n} \cdot ${rad} = ${n * rad}$.`, { p: { q, rad }, wrong: [[n * rad * rad, 'square'], [(a + b) * rad, 'formula'], [n, 'term']] })
  }),
  g('lagr.6', 3, r => {
    const a = r.int(1, 3), b = r.int(1, 3), t = r.int(1, 4), k = (a * a + b * b) * t
    return num(R`Minimize $x^2 + y^2$ subject to $${C(a, 'x')} ${SC(b, 'y')} = ${k}$. The condition is $\nabla f = \lambda \nabla g$, with $g = ${C(a, 'x')} ${SC(b, 'y')}$. What is $\lambda$?`, 2 * t, 'Solve for x and y in terms of the multiplier, then use the constraint.', R`$2x = ${C(a, R`\lambda`)}$ and $2y = ${C(b, R`\lambda`)}$. The constraint becomes $\frac{${a * a + b * b}}{2}\lambda = ${k}$, so $\lambda = ${2 * t}$. It tells how fast the best value grows as the constraint number grows.`, { p: { a, b, k }, wrong: [[t, 'half'], [k, 'early']] })
  }),
  s('dual.1', 1, mc('In a minimization problem, what does the dual problem give you?', [['A lower bound on the best value'], ['An upper bound on the best value', 'reverse'], ['Always the exact best point', 'over'], ['The gradient of the loss', 'concept']],
    'Weak duality says which side the dual value sits on.', 'For any allowed multipliers, the dual value is at most the primal minimum. Under strong duality the two are equal.')),
  g('dual.2', 1, r => {
    const p = r.int(5, 20), gap = r.int(0, 5)
    return num(R`A minimization problem has best value $${p}$. Its dual has best value $${p - gap}$. What is the duality gap?`, gap, 'Compare the two best values.', gap === 0 ? 'The gap is primal minus dual, which is 0. A zero gap is called strong duality.' : R`The gap is primal minus dual: $${p} - ${p - gap} = ${gap}$. The dual never goes above the primal minimum.`, { p: { p, d: p - gap }, wrong: [[-gap, 'sign'], [2 * p - gap, 'op']] })
  }),
  s('dual.3', 2, mc(R`For the constraint $g(x) \leq 0$ with multiplier $\mu \geq 0$, complementary slackness says $\mu\, g(x) = 0$ at the best point. If $g(x) = -3$ there, what is $\mu$?`, [['$0$'], ['$3$', 'concept'], [R`$-3$`, 'sign'], [R`$\frac{1}{3}$`, 'reverse']],
    'A product is zero, and one factor is not zero.', R`Since $g(x) \neq 0$, the other factor must be $0$. The constraint has room to spare, so it does not push on the solution.`)),
  g('dual.4', 2, r => {
    const a = r.int(1, 5), l = 2 * r.int(1, 4)
    return mc(R`Minimize $x^2$ subject to $x \geq ${a}$. The Lagrangian is $L(x, \mu) = x^2 + \mu(${a} - x)$ with $\mu \geq 0$. For fixed $\mu = ${l}$, which $x$ makes $L$ smallest?`, nopts(l / 2, [[l, 'half'], [a, 'concept'], [-l / 2, 'sign'], [0, 'concept']]),
      'Hold the multiplier fixed and set the slope in x to zero.', R`The slope is $2x - \mu$, so $x = \frac{\mu}{2} = ${l / 2}$. In this step you ignore the constraint, since the multiplier already charges for breaking it.`, { p: { a, l } })
  }),
  g('dual.5', 3, r => {
    const a = r.int(1, 6)
    return num(R`Minimize $x^2$ subject to $x \geq ${a}$. The dual function is $d(\mu) = ${C(a, R`\mu`)} - \frac{\mu^2}{4}$ for $\mu \geq 0$. What is the largest value of $d$?`, a * a, 'Find where the slope of the dual function is zero, then plug it back in.', R`$${a} - \frac{\mu}{2} = 0$ gives $\mu = ${2 * a}$. Then $d = ${2 * a * a} - ${a * a} = ${a * a}$. It matches the primal minimum, so the gap is zero.`, { p: { a }, wrong: [[2 * a, 'early'], [2 * a * a, 'term'], [a, 'square']] })
  }),
  s('dual.6', 3, ord('Put the steps of building and solving a dual problem in order (for a minimization).', ['Write the Lagrangian with a multiplier for each constraint', 'Minimize the Lagrangian over the original variables', 'Call the result the dual function of the multipliers', 'Maximize the dual function over allowed multipliers'],
    'The original variables must disappear before you work on the multipliers.', 'Minimizing over the original variables leaves a function of the multipliers alone. Maximizing it gives the best lower bound.')),

  // ---------------- chainrule ----------------
  g('mchain.1', 1, r => {
    const a = r.nz(-5, 5), b = r.nz(-5, 5)
    return num(R`$z$ depends on $y$, and $y$ depends on $x$. If $\frac{dz}{dy} = ${N(a)}$ and $\frac{dy}{dx} = ${N(b)}$, what is $\frac{dz}{dx}$?`, a * b, 'Combine the two rates along the chain.', R`Rates along one path multiply: $${P(a)} \cdot ${P(b)} = ${N(a * b)}$.`, { p: { a, b }, wrong: [[a + b, 'op'], [-a * b, 'sign']] })
  }),
  s('mchain.2', 1, mc(R`$z$ depends on $x$ through both $u$ and $v$. How do you get $\frac{dz}{dx}$?`, [['Multiply along each path, then add the paths'], ['Add along each path, then multiply the paths', 'op'], ['Use only the path with the larger slope', 'term'], ['Multiply all four slopes together', 'op']],
    'Each path carries its own share of the change.', R`$\frac{dz}{dx} = \frac{\partial z}{\partial u}\frac{du}{dx} + \frac{\partial z}{\partial v}\frac{dv}{dx}$. Each product is the change through one path, and total change is the sum.`)),
  g('mchain.3', 2, r => {
    const a = r.nz(-4, 4), b = r.nz(-4, 4), c = r.nz(-3, 3), d = r.nz(-3, 3), v = a * c + b * d
    return num(R`$\frac{\partial z}{\partial u} = ${N(a)}$, $\frac{\partial z}{\partial v} = ${N(b)}$, $\frac{du}{dt} = ${N(c)}$ and $\frac{dv}{dt} = ${N(d)}$. What is $\frac{dz}{dt}$?`, v, 'Two paths lead from t to z. Handle each one, then combine.', R`$${dotS([a, b], [c, d])} = ${N(v)}$. Each path multiplies, then the paths add.`, { p: { a, b, c, d }, wrong: [[a * c, 'term'], [a * c * b * d, 'op'], [(a + b) * (c + d), 'op']] })
  }),
  g('mchain.4', 2, r => {
    const x = r.nz(-3, 3), a = r.nz(-3, 3), v = 2 * (x + a)
    return num(R`Let $z = u^2$ and $u = x ${S(a)}$. What is $\frac{dz}{dx}$ at $x = ${N(x)}$?`, v, 'Find u first. Then multiply the outer slope by the inner slope.', R`At $x = ${N(x)}$, $u = ${N(x + a)}$. The outer slope is $2u = ${N(v)}$ and the inner slope is $1$, so the answer is $${N(v)}$.`, { p: { x, a }, wrong: [[2 * x, 'concept'], [(x + a) ** 2, 'concept']] })
  }),
  g('mchain.5', 3, r => {
    const t = r.pick([1, 2, 3, -1, -2]), a = r.nz(-3, 3), v = 3 * a * t * t
    return num(R`Let $z = xy$ with $x = t^2$ and $y = ${C(a, 't')}$. What is $\frac{dz}{dt}$ at $t = ${N(t)}$?`, v, 'Follow both paths from t to z, one through x and one through y.', R`$y \cdot 2t + x \cdot ${P(a)}$ at $t = ${N(t)}$ is $${N(a * t * 2 * t)} ${S(a * t * t)} = ${N(v)}$. You can check it with $z = ${C(a, 't^3')}$.`, { p: { t, a }, wrong: [[2 * a * t * t, 'term'], [a * t * t, 'term'], [2 * t * a, 'op']] })
  }),
  g('mchain.6', 3, r => {
    const w = r.nz(-3, 3), x = r.nz(-3, 3), b = r.nz(-2, 2), e = r.nz(-3, 3), y = w * x + b - e
    return num(R`A tiny model has $p = wx + b$ and loss $L = (p - y)^2$. With $w = ${N(w)}$, $x = ${N(x)}$, $b = ${N(b)}$ and target $y = ${N(y)}$, what is $\frac{\partial L}{\partial w}$?`, 2 * e * x, 'Find the error first. Then chain the loss slope with how the prediction depends on w.', R`$p = ${N(w * x + b)}$, so the error $p - y$ is $${N(e)}$. The slope is $2 \cdot ${P(e)} \cdot x = ${N(2 * e * x)}$. The factor $x$ is $\frac{\partial p}{\partial w}$.`, { p: { w, x, b, y }, wrong: [[2 * e, 'chain'], [e * x, 'half'], [2 * e * w, 'concept'], [-2 * e * x, 'sign']] })
  }),
  g('jac.1', 1, r => {
    const m = r.int(2, 6); let n = r.int(2, 6); if (n === m) n = m + 1
    return mc(R`$f$ takes ${m} inputs and gives ${n} outputs. With one row per output, what shape is its Jacobian (the matrix of all partial derivatives)?`, [[R`$${n} \times ${m}$`], [R`$${m} \times ${n}$`, 'shape'], [R`$${m} \times ${m}$`, 'shape'], [R`$${n} \times ${n}$`, 'shape']],
      'Rows are outputs. Columns are inputs.', R`Row $i$ holds the slopes of output $i$ with respect to each input. That gives $${n} \times ${m}$, just like a matrix that maps ${m} numbers to ${n}.`, { p: { m, n } })
  }),
  s('jac.2', 1, mc(R`Let $f(x) = Ax$ with a constant matrix $A$. What is the Jacobian of $f$?`, [[R`$A$`], [R`$A^T$`, 'shape'], [R`$Ax$`, 'early'], [R`$x$`, 'concept']], 'Think of the vector version of the slope of a line.', R`Output $i$ is $\sum_j A_{ij}x_j$, so its slope with respect to $x_j$ is $A_{ij}$. A linear map is its own Jacobian.`)),
  g('jac.3', 2, r => {
    const x = r.nz(-4, 4), y = r.nz(-4, 4), m = (a: number[][]) => `$${M(a)}$`
    return mc(R`Let $f(x, y) = ${V(['x^2', 'xy'])}$. What is its Jacobian at $(${N(x)}, ${N(y)})$, with one row per output?`, topts(m([[2 * x, 0], [y, x]]), [[m([[2 * x, y], [0, x]]), 'shape'], [m([[2 * x, 0], [x, y]]), 'order'], [m([[x, 0], [y, x]]), 'half']], [[m([[2 * x, 1], [y, x]]), 'concept'], [m([[2 * x, 0], [1, 1]]), 'concept'], [m([[2 * x, 0], [-y, -x]]), 'sign']]),
      'Fill one row at a time: the slopes of that output in x, then in y.', R`The first output has slopes $2x$ and $0$. The second has slopes $y$ and $x$. Plug in the point.`, { p: { x, y } })
  }),
  g('jac.4', 2, r => {
    const a = r.nz(-3, 4), b = r.nz(-3, 4), c = r.nz(-3, 4), d = r.nz(-3, 4)
    return num(R`Let $f(x, y) = ${V([`${C(a, 'x')} ${SC(b, 'y')}`, `${C(c, 'x')} ${SC(d, 'y')}`])}$. What is the determinant of its Jacobian?`, a * d - b * c, 'Read the coefficients into a matrix, then take the determinant.', R`The Jacobian is $${M([[a, b], [c, d]])}$ and its determinant is $${N(a * d - b * c)}$. It tells how the map scales small areas.`, { p: { a, b, c, d }, wrong: [[a * d + b * c, 'sign'], [b * c - a * d, 'sign']] })
  }),
  g('jac.5', 3, r => {
    const [k, m, n] = r.sample([2, 3, 4, 5, 6, 7], 3)
    return mc(R`$f$ maps ${k} numbers to ${m}, and $g$ maps ${m} numbers to ${n}. With one row per output, how do you get the Jacobian of $g(f(x))$?`, [[R`$J_g J_f$, with shape $${n} \times ${k}$`], [R`$J_f J_g$, with shape $${k} \times ${n}$`, 'order'], [R`$J_f J_g$, with shape $${n} \times ${k}$`, 'order'], [R`$J_g + J_f$, with shape $${m} \times ${m}$`, 'op']],
      'Write both shapes and see which order multiplies.', R`$J_g$ is $${n} \times ${m}$ and $J_f$ is $${m} \times ${k}$, so $J_g J_f$ is $${n} \times ${k}$. The last function goes on the left.`, { p: { k, m, n } })
  }),
  s('jac.6', 3, mc(R`ReLU acts on each entry: $f(x) = \max(x, 0)$. What is the Jacobian at $x = ${V([2, -1, 5])}$?`, [[R`Diagonal with entries $1, 0, 1$`], [R`Diagonal with entries $2, 0, 5$`, 'concept'], ['The full identity matrix', 'concept'], [R`Diagonal with entries $1, -1, 1$`, 'sign']],
    'Each output depends on only one input. What is the slope on each side of zero?', R`Output $i$ depends only on input $i$, so everything off the diagonal is $0$. The slope is $1$ for positive inputs and $0$ for negative ones.`)),
]

export const examples: Record<string, Example> = {
  partial: { q: R`Let $f(x, y) = 3x^2 y$. Find $\frac{\partial f}{\partial x}$ at $(2, -1)$.`, steps: [R`Hold $y$ fixed, so $3y$ is a constant multiplier.`, R`The slope of $x^2$ is $2x$, so the partial is $6xy$.`, R`At $(2, -1)$ it is $6 \cdot 2 \cdot (-1) = -12$.`] },
  grad: { q: R`Find $\nabla f$ for $f(x, y) = x^2 + 3y$ at $(4, 1)$.`, steps: [R`$\frac{\partial f}{\partial x} = 2x$, which is $8$.`, R`$\frac{\partial f}{\partial y} = 3$.`, R`The gradient is $${V([8, 3])}$.`] },
  dirder: { q: R`$\nabla f = ${V([10, 5])}$. Find the slope in the direction of $${V([4, 3])}$.`, steps: [R`The direction has length $5$, so the unit vector is $${V([4 / 5, 3 / 5])}$.`, R`Dot product: $10 \cdot \frac{4}{5} + 5 \cdot \frac{3}{5}$.`, R`That is $8 + 3 = 11$.`] },
  mcalc: { q: R`Find the gradient of $f(x) = b^T x + x^T x$ where $b$ is constant.`, steps: [R`The linear part $b^T x$ has gradient $b$.`, R`The squared length $x^T x$ has gradient $2x$.`, R`Together: $b + 2x$, which has the same shape as $x$.`] },
  hess: { q: R`Find the Hessian of $f(x, y) = x^2 + 5xy - y^2$.`, steps: [R`First partials: $2x + 5y$ and $5x - 2y$.`, R`Differentiate each again: $2$ and $5$, then $5$ and $-2$.`, R`$H = ${M([[2, 5], [5, -2]])}$. Its determinant is negative, so critical points are saddles.`] },
  gd: { q: R`Take one step on $f(w) = (w - 1)^2$ from $w = 5$ with learning rate $\frac{1}{4}$.`, steps: [R`The slope is $2(5 - 1) = 8$.`, R`The step is $\frac{1}{4} \cdot 8 = 2$.`, R`The new $w$ is $5 - 2 = 3$, which is closer to the minimum at $1$.`] },
  lr: { q: R`For $f(w) = 6w^2$, which learning rates make gradient descent converge?`, steps: [R`The slope is $12w$, so each step multiplies $w$ by $1 - 12\eta$.`, R`The size of this factor must be below $1$.`, R`That gives $0 < \eta < \frac{1}{6}$.`] },
  convex: { q: R`Is $f(x) = x^4 + x^2$ convex?`, steps: [R`The second derivative is $12x^2 + 2$.`, R`It is always at least $2$.`, 'It is never negative, so the function is convex.'] },
  lagr: { q: R`Maximize $xy$ subject to $x + 2y = 8$.`, steps: [R`Parallel gradients: $${V(['y', 'x'])} = \lambda ${V([1, 2])}$, so $x = 2y$.`, R`The constraint becomes $4y = 8$, so $y = 2$ and $x = 4$.`, R`The maximum value is $8$.`] },
  dual: { q: R`Find the dual of minimizing $x^2$ subject to $x \geq 1$.`, steps: [R`Lagrangian: $x^2 + \mu(1 - x)$ with $\mu \geq 0$.`, R`Minimize over $x$: $x = \frac{\mu}{2}$, which gives $d(\mu) = \mu - \frac{\mu^2}{4}$.`, R`Maximize: $\mu = 2$ and $d = 1$. This equals the primal value at $x = 1$.`] },
  mchain: { q: R`$z = uv$ with $u = 3t$ and $v = t^2$. Find $\frac{dz}{dt}$ at $t = 1$.`, steps: [R`Path through $u$: $v \cdot 3 = 1 \cdot 3 = 3$.`, R`Path through $v$: $u \cdot 2t = 3 \cdot 2 = 6$.`, R`Add the paths: $9$. Check: $z = 3t^3$ has slope $9t^2 = 9$.`] },
  jac: { q: R`Find the Jacobian of $f(x, y) = ${V(['x + y', 'x^2'])}$ at $(3, 1)$.`, steps: [R`Row 1, slopes of $x + y$: $1$ and $1$.`, R`Row 2, slopes of $x^2$: $2x = 6$ and $0$.`, R`$J = ${M([[1, 1], [6, 0]])}$.`] },
}
