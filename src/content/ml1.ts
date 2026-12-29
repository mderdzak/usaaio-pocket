import { g, s, mc, num, V, M, N, P, S, C, SC, dot, nopts, topts, sum, type Example, type Item } from './dsl'
const R = String.raw

export const items: Item[] = [
  // ---------------- linreg ----------------
  g('lreg.1', 1, r => {
    const w = r.nz(-4, 5), b = r.nz(-6, 6), x = r.nz(-4, 5), y = w * x + b
    return num(R`A model predicts $\hat{y} = wx + b$ with weight $w = ${N(w)}$ and bias $b = ${N(b)}$. What does it predict at $x = ${N(x)}$?`, y, 'Multiply first, then add the bias.', R`$${P(w)} \cdot ${P(x)} ${S(b)} = ${N(y)}$. The weight says how much the prediction moves per unit of $x$.`, { p: { w, b, x }, wrong: [[w * x, 'bias'], [w * (x + b), 'order'], [w * x - b, 'sign']] })
  }),
  g('lreg.2', 2, r => {
    const x1 = r.int(-2, 3), dx = r.int(1, 4), w = r.nz(-4, 4), b = r.nz(-5, 5), y1 = w * x1 + b, y2 = w * (x1 + dx) + b
    return num(R`A line passes exactly through $(${N(x1)}, ${N(y1)})$ and $(${N(x1 + dx)}, ${N(y2)})$. What is its slope $w$?`, w, 'Compare the change in y with the change in x.', R`$y$ changes by $${N(y2 - y1)}$ while $x$ changes by $${dx}$, so $w = ${N(w)}$. With only two points, least squares fits them exactly.`, { p: { x1, x2: x1 + dx, y1, y2 }, wrong: [[-w, 'sign'], [y2 - y1, 'norm'], [b, 'concept']] })
  }),
  g('lreg.3', 3, r => {
    const x = r.pick([[1, 2], [1, 1], [2, 1], [1, 3], [1, 2, 0]]), w = r.nz(-3, 4), e = r.nz(-1, 1), sx = sum(x.map(t => t * t)), y = x.map(t => w * t); y[0] += e * x[1]; y[1] -= e * x[0]
    return num(R`Fit $\hat{y} = wx$ (no bias) by least squares to the points ${x.map((t, i) => `$(${N(t)}, ${N(y[i])})$`).join(', ')}. What is $w$?`, w, 'Divide the sum of x times y by the sum of x squared.', R`$w = \frac{\sum xy}{\sum x^2} = \frac{${sum(x.map((t, i) => t * y[i]))}}{${sx}} = ${N(w)}$. This is the projection of $y$ onto $x$.`, { p: { x, y }, wrong: [[sum(x.map((t, i) => t * y[i])), 'norm'], [sum(y) / sum(x), 'formula']] })
  }),
  s('lreg.4', 3, mc('A linear regression with a bias term is fitted by least squares. What must be true about the residuals (target minus prediction) on the training data?', [['They add up to 0'], ['They are all 0', 'over'], ['They are all positive', 'sign'], ['Half are positive and half are negative', 'concept']],
    'Set the slope of the loss with respect to the bias to zero.', R`The slope of the loss in $b$ is $-2\sum (y_i - \hat{y}_i)$, where $y_i$ is the target and $\hat{y}_i$ the prediction. At the minimum it is zero. The sum is balanced, not the count.`)),
  g('mse.1', 1, r => {
    const e = r.pick([[1, 1, 2], [1, 2, 2], [2, 2, 2], [1, 1, 1], [0, 1, 1], [3, 0, 0], [0, 2, 2], [1, 2, 4], [2, 2, 1]]).map(x => x * r.nz(-1, 1) || 0), y = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], q = sum(e.map(x => x * x)), v = q / 3
    return num(R`Targets are $${V(y)}$ and predictions are $${V(y.map((t, i) => t + e[i]))}$. What is the MSE (mean squared error)?`, v, 'Subtract, square each error, then average.', R`The errors are $${V(e)}$, their squares add to $${q}$, and the average over 3 is $${N(v)}$.`, { p: { y, h: y.map((t, i) => t + e[i]) }, wrong: [[q, 'norm'], [sum(e.map(Math.abs)) / 3, 'square'], [(sum(e) / 3) ** 2, 'order']] })
  }),
  s('mse.2', 2, mc('One training point has an error of 10 and every other point has an error of 1. How much more does the large error add to the MSE than a small one?', [['100 times as much'], ['10 times as much', 'square'], ['20 times as much', 'formula'], ['The same amount', 'concept']], 'What happens to an error before it is averaged?', 'Errors are squared, so 10 becomes 100 while 1 stays 1. That is why MSE is sensitive to outliers.')),
  g('mse.3', 3, r => {
    const m = r.int(3, 9), a = r.int(1, 4), v = r.bool() ? [m - a, m, m + a] : [m - a, m - a, m + 2 * a], q = sum(v.map(t => (t - m) ** 2)) / 3
    return num(R`You must predict one constant $c$ for the targets $${v.join(', ')}$. What is the smallest possible MSE?`, q, 'Find the best constant first. Then compute the error it leaves.', R`The best constant is the mean, $${m}$. The squared errors average to $${N(q)}$, which is the variance of the targets.`, { p: { v }, wrong: [[m, 'early'], [3 * q, 'norm'], [0, 'concept']] })
  }),
  g('mse.4', 3, r => {
    const w = r.nz(-3, 3), x = r.nz(-3, 3), e = r.nz(-3, 3), y = w * x - e
    return num(R`For one sample, $L = (wx - y)^2$ with weight $w = ${N(w)}$, input $x = ${N(x)}$ and target $y = ${N(y)}$. What is $\frac{dL}{dw}$?`, 2 * e * x, 'Find the error, then use the chain rule. The input is part of the slope.', R`The error is $${N(w * x)} - ${P(y)} = ${N(e)}$. The slope is $2 \cdot \text{error} \cdot x = 2 \cdot ${P(e)} \cdot ${P(x)} = ${N(2 * e * x)}$.`, { p: { w, x, y }, wrong: [[2 * e, 'chain'], [e * x, 'half'], [-2 * e * x, 'sign']] })
  }),
  s('normaleq.1', 1, mc(R`With data matrix $X$, targets $y$ and weights $w$, which equation is the normal equation?`, [[R`$X^T X w = X^T y$`], [R`$X X^T w = X y$`, 'shape'], [R`$X w = X^T y$`, 'term'], [R`$X^T X w = y$`, 'term']], 'Start from predictions equal to targets and multiply both sides by the same matrix.', R`Setting the gradient $2X^T(Xw - y)$ to zero gives $X^T X w = X^T y$. It says the residual is perpendicular to every feature column.`)),
  g('normaleq.2', 2, r => {
    const a = r.pick([1, 2, 4, 5]), b = r.pick([1, 2, 3, 10]), w = [r.nz(-4, 4), r.nz(-4, 4)]
    return mc(R`Suppose $X^T X = ${M([[a, 0], [0, b]])}$ and $X^T y = ${V([a * w[0], b * w[1]])}$. What are the least squares weights?`, topts(`$${V(w)}$`, [[`$${V([a * a * w[0], b * b * w[1]])}$`, 'op'], [`$${V([a * w[0], b * w[1]])}$`, 'early'], [`$${V([-w[0], -w[1]])}$`, 'sign']], [[`$${V([w[1], w[0]])}$`, 'order'], [`$${V([w[0] + 1, w[1]])}$`, 'arith'], [`$${V([w[0], w[1] + 1])}$`, 'arith']]),
      'Solve the normal equation. A diagonal matrix splits it into separate small equations.', R`Divide each entry of $X^T y$ by the matching diagonal entry: $${V(w)}$. Perpendicular features can be fitted one at a time.`, { p: { a, b, c: [a * w[0], b * w[1]] } })
  }),
  s('normaleq.3', 3, mc(R`When does the normal equation $X^T X w = X^T y$ have more than one solution? ($X$ has one row per sample and one column per feature.)`, [['When the columns of X are linearly dependent'], ['When the rows of X are linearly dependent', 'shape'], ['When there are more samples than features', 'reverse'], ['When the targets are noisy', 'concept']], 'Ask when the matrix on the left fails to have an inverse.', R`$X^T X$ is invertible exactly when $X$ has full column rank. If one feature copies another, you can shift weight between them without changing any prediction.`)),
  g('normaleq.4', 3, r => {
    const n = r.pick([50, 100, 200]), d = r.int(3, 6)
    return mc(R`You have ${n} samples and ${d} features, plus a column of ones for the bias. What is the shape of $X^T X$?`, [[R`$${d + 1} \times ${d + 1}$`], [R`$${d} \times ${d}$`, 'bias'], [R`$${n} \times ${n}$`, 'shape'], [R`$${n} \times ${d + 1}$`, 'early']], 'Count the columns of the data matrix, including the extra one.', R`$X$ is $${n} \times ${d + 1}$ with the ones column. So $X^T X$ is $${d + 1} \times ${d + 1}$, no matter how many samples there are.`, { p: { n, d } })
  }),

  // ---------------- regular ----------------
  g('gdreg.1', 1, r => {
    const w = r.nz(-3, 5), gr = r.pick([-20, -10, 10, 20, 30]), h = 0.1, v = Math.round((w - h * gr) * 10) / 10
    return num(R`The loss gradient for a weight is $${gr}$. The weight is $${N(w)}$ and the learning rate is $0.1$. What is the weight after one step?`, v, 'Scale the gradient by the learning rate, then move the opposite way.', R`The step is $0.1 \cdot ${P(gr)} = ${N(h * gr)}$. New weight: $${N(w)} - ${P(Math.round(h * gr))} = ${N(v)}$.`, { p: { w, gr }, wrong: [[w + h * gr, 'sign'], [w - gr, 'term']] })
  }),
  g('gdreg.2', 2, r => {
    const x = r.sample([1, 2, 3, -1, -2], 2), e = [r.nz(-3, 3), r.nz(-3, 3)], q = dot(x, e)
    return num(R`For MSE, the gradient in $w$ is $\frac{2}{n}\sum e_i x_i$, with errors $e_i = \hat{y}_i - y_i$ and inputs $x_i$. With $n = 2$, errors $${V(e)}$ and inputs $${V(x)}$, what is it?`, q, 'Multiply each error by its input, add, then apply the factor in front.', R`The sum is $${N(q)}$ and $\frac{2}{2} = 1$, so the gradient is $${N(q)}$. Inputs with large size have a stronger pull on the weight.`, { p: { x, e }, wrong: [[2 * q, 'norm'], [sum(e), 'chain'], [q / 2, 'half']] })
  }),
  g('gdreg.3', 3, r => {
    const x = r.pick([1, 2, 3]), y = r.pick([4, 6, 8, 12, -6]), h = r.pick([0.1, 0.5, 0.25]), v = Math.round(h * 2 * y * x * 100) / 100
    return num(R`Start with $w = 0$ and model $\hat{y} = wx$. One sample has $x = ${x}$, $y = ${N(y)}$, and the loss is $(\hat{y} - y)^2$. With learning rate $${h}$, what is $w$ after one step?`, v, 'The first prediction is zero. Get the error, then the slope, then the step.', R`The error is $${N(-y)}$ and the slope is $2 \cdot ${P(-y)} \cdot ${x} = ${N(-2 * y * x)}$. The step gives $0 - ${h} \cdot ${P(-2 * y * x)} = ${N(v)}$.`, { p: { x, y, h }, wrong: [[-v, 'sign'], [v / 2, 'half'], [v / x, 'chain']] })
  }),
  s('gdreg.4', 3, mc('Two students train the same linear regression by gradient descent from different starting weights, with a good learning rate and features that are not redundant. What happens?', [['Both reach the same weights'], ['They end in different local minima', 'concept'], ['Only the one starting at zero converges', 'over'], ['Both diverge', 'concept']], 'What shape is the squared error surface?', 'Squared error for a linear model is a bowl with one lowest point when no feature is redundant. The start affects how long it takes, not where it ends.')),
  g('scaling.1', 1, r => {
    const m = r.pick([10, 20, 50, 100]), sd = r.pick([2, 5, 10]), z = r.nz(-3, 3)
    return num(R`A feature has mean $${m}$ and standard deviation $${sd}$. What is the standardized value of $${m + z * sd}$?`, z, 'Subtract the mean, then divide by the standard deviation.', R`$\frac{${m + z * sd} - ${m}}{${sd}} = ${N(z)}$. After standardizing, a feature has mean 0 and standard deviation 1.`, { p: { m, sd, x: m + z * sd }, wrong: [[z * sd, 'norm'], [-z, 'sign']] })
  }),
  g('scaling.2', 2, r => {
    const lo = r.int(0, 10), q = r.pick([4, 5, 10]), k = r.int(1, q - 1), u = r.int(1, 3)
    return mc(R`Min max scaling maps the smallest value to $0$ and the largest to $1$. A feature ranges from $${lo}$ to $${lo + q * u}$. What does $${lo + k * u}$ become?`, nopts(k / q, [[(lo + k * u) / (lo + q * u), 'term'], [1 - k / q, 'reverse'], [k * u, 'norm'], [1 / 2, 'concept']]), 'How far along the range is the value?', R`It is $${k * u}$ above the minimum, out of a range of $${q * u}$. That gives $${N(k / q)}$.`, { p: { lo, hi: lo + q * u, x: lo + k * u } })
  }),
  s('scaling.3', 3, mc('You standardize features before training. Which mean and standard deviation should be used for the test set?', [['The ones computed from the training set'], ['The ones computed from the test set', 'concept'], ['The ones computed from both sets together', 'concept'], ['Always 0 and 1', 'concept']], 'Imagine a single new sample arriving after training is done.', 'Using test statistics leaks information and also changes the meaning of the features. The model must see test data on the same scale it was trained on.')),
  s('scaling.4', 3, mc('One feature is around 1000 and another is around 1. Why is plain gradient descent slow on this regression?', [['The loss is steep in one direction and flat in the other'], ['The loss is no longer convex', 'concept'], ['The gradient is zero for the large feature', 'reverse'], ['Linear models cannot use large numbers', 'over']], 'Gradients scale with the size of the input. What does that do to the shape of the bowl?', 'The bowl becomes a long narrow valley. A learning rate small enough for the steep side barely moves along the flat side. Scaling makes the bowl rounder.')),
  s('poly.1', 1, mc(R`You fit $\hat{y} = w_0 + w_1 x + w_2 x^2$ to data, where $w_0, w_1, w_2$ are weights. Why is this still called linear regression?`, [['It is linear in the weights'], ['It is linear in x', 'concept'], ['The curve is nearly a straight line', 'concept'], ['The loss is linear', 'concept']], 'Which letters are being learned, and how do they appear?', R`$x$ and $x^2$ are just two input columns. The weights appear only to the first power, so the normal equation still works.`)),
  g('poly.2', 2, r => {
    const w = [r.nz(-3, 3), r.nz(-3, 3), r.nz(-2, 2)], x = r.pick([-3, -2, -1, 2, 3]), v = w[0] + w[1] * x + w[2] * x * x
    return num(R`Polynomial features turn $x$ into $${V(['1', 'x', 'x^2'])}$. With weights $${V(w)}$, what is the prediction at $x = ${N(x)}$?`, v, 'Build the feature vector, then take a dot product with the weights.', R`The features are $${V([1, x, x * x])}$. The dot product is $${N(w[0])} ${S(w[1] * x)} ${S(w[2] * x * x)} = ${N(v)}$.`, { p: { w, x }, wrong: [[w[0] + w[1] * x - w[2] * x * x, 'sign'], [w[0] + w[1] * x + 2 * w[2] * x, 'exp']] })
  }),
  g('poly.3', 3, r => {
    const d = r.int(2, 5), v = 1 + d + d + d * (d - 1) / 2
    return num(R`You expand ${d} features into all terms of degree 2 or less: the constant 1, each feature, each square, and each product of two different features. How many columns result?`, v, 'Count each kind of term on its own, then add.', R`$1$ constant, $${d}$ features, $${d}$ squares and $\binom{${d}}{2} = ${d * (d - 1) / 2}$ products. The total is $${v}$. This grows quickly with more features.`, { p: { d }, wrong: [[v - 1, 'bias'], [2 * d + 1, 'term'], [1 + d + d * d, 'concept']] })
  }),
  s('poly.4', 3, mc('A degree 9 polynomial is fitted by least squares to 10 points with different x values. What do you expect?', [['Training error 0, but wild swings between points'], ['High training error and a flat curve', 'reverse'], ['Training error 0 and excellent predictions on new data', 'over'], ['No solution exists', 'concept']], 'Compare the number of weights with the number of points.', 'Ten weights can pass through ten points exactly, noise included. That is overfitting: perfect on the training data and poor in between.')),
  s('ridge.1', 1, mc(R`What does ridge regression add to the squared error loss? ($w$ are the weights and $\lambda \geq 0$ sets the strength.)`, [[R`$\lambda \sum w_j^2$`], [R`$\lambda \sum |w_j|$`, 'concept'], [R`$\lambda \sum w_j$`, 'square'], [R`$\lambda$ times the number of weights`, 'concept']], 'Ridge uses the L2 norm.', 'Ridge charges for the squared size of the weights. Large weights become very expensive, so all weights shrink smoothly.')),
  g('ridge.2', 2, r => {
    const a = r.pick([1, 2, 3, 4]), l = r.pick([1, 2, 4, 6]), w = r.nz(-4, 5), b = w * (a + l)
    return num(R`With one feature, ridge gives $w = \frac{\sum xy}{\sum x^2 + \lambda}$. If $\sum xy = ${N(b)}$, $\sum x^2 = ${a}$ and $\lambda = ${l}$, what is $w$?`, w, 'Add the penalty to the bottom first, then divide.', R`$\frac{${b}}{${a} + ${l}} = ${N(w)}$. Without the penalty it would be $${N(b / a)}$, so ridge pulls the weight toward zero.`, { p: { b, a, l }, wrong: [[b / a, 'term'], [b / a + l, 'order']] })
  }),
  s('ridge.3', 3, mc(R`Ridge solves $(X^T X + \lambda I) w = X^T y$ with $\lambda > 0$. Why does it always have exactly one solution?`, [[R`$X^T X + \lambda I$ has only positive eigenvalues`], [R`$X^T X$ is always invertible`, 'over'], [R`$\lambda I$ removes the noise from $y$`, 'concept'], ['The targets are always centered', 'concept']], 'What does adding a multiple of the identity do to each eigenvalue?', R`$X^T X$ has eigenvalues that are zero or more. Adding $\lambda I$ raises each by $\lambda$, so none can be zero and the matrix is invertible.`)),
  s('ridge.4', 3, mc(R`You make the ridge strength $\lambda$ much larger. What happens to bias and variance?`, [['Bias goes up and variance goes down'], ['Bias goes down and variance goes up', 'reverse'], ['Both go up', 'concept'], ['Both go down', 'over']], 'Think about how flexible the model is when weights are forced to be small.', 'Small weights make the model less able to react to the data. It varies less between training sets, but it can miss real patterns.')),
  s('lasso.1', 1, mc('Which feature of lasso makes it useful for picking features?', [['It can set some weights to exactly 0'], ['It makes all weights equal', 'concept'], ['It keeps only the largest weight', 'over'], ['It doubles important weights', 'concept']], 'Think of the corners in the shape of an L1 ball.', 'The absolute value penalty pushes with constant force even on tiny weights, so weak ones reach zero. Ridge only shrinks them.')),
  g('lasso.2', 2, r => {
    const w = [r.nz(-5, 5), r.nz(-5, 5), r.nz(-3, 3)], l = r.pick([2, 3, 0.5]), v = l * sum(w.map(Math.abs))
    return num(R`Weights are $w = ${V(w)}$ and $\lambda = ${l}$. What is the lasso penalty $\lambda \sum |w_j|$?`, v, 'Add the sizes of the weights, ignoring signs, then scale.', R`The sizes add to $${sum(w.map(Math.abs))}$, times $${l}$ gives $${N(v)}$.`, { p: { w, l }, wrong: [[l * sum(w), 'sign'], [l * sum(w.map(x => x * x)), 'concept'], [v / l, 'early']] })
  }),
  g('lasso.3', 3, r => {
    const t = r.int(1, 4), z = r.pick([-1, 1]) * r.int(0, 8), v = Math.abs(z) <= t ? 0 : Math.sign(z) * (Math.abs(z) - t)
    return num(R`In a simple lasso problem, each weight is soft thresholded: move it toward $0$ by $t$, and stop at $0$ if you would cross it. With $t = ${t}$, what does $${N(z || 0)}$ become?`, v || 0, 'Compare the size of the weight with the threshold before you move it.', Math.abs(z) <= t ? R`The size $${Math.abs(z)}$ is not more than $${t}$, so it stops at $0$. This is how lasso removes features.` : R`Moving $${t}$ toward zero gives $${N(v)}$. The sign is kept.`, { p: { z: z || 0, t }, wrong: [[z - t, 'sign'], [z + t, 'sign'], [z, 'early']] })
  }),
  s('lasso.4', 3, mc('Two features are exact copies of each other. How do ridge and lasso usually treat them?', [['Ridge splits the weight evenly, lasso may keep just one'], ['Lasso splits the weight evenly, ridge keeps just one', 'reverse'], ['Both always drop one copy', 'over'], ['Both fail to have any solution', 'concept']], 'Compare the penalty for one weight of 2 with the penalty for two weights of 1.', R`Squares: $2^2 = 4$ but $1^2 + 1^2 = 2$, so ridge prefers to share. Absolute values: $2$ and $1 + 1$ tie, so lasso has no reason to share.`)),

  // ---------------- logistic ----------------
  s('logreg.1', 1, mc(R`In logistic regression, the score $z = w \cdot x + b$ (weights $w$, input $x$, bias $b$) is exactly $0$. What probability does the model predict?`, [[R`$\frac{1}{2}$`], ['$0$', 'concept'], ['$1$', 'concept'], ['It depends on the weights', 'concept']], 'Where does the sigmoid curve cross its middle?', R`$\sigma(0) = \frac{1}{1 + e^0} = \frac{1}{2}$. A score of zero is the decision boundary, where the model is unsure.`)),
  g('logreg.2', 2, r => {
    const w = [r.nz(-3, 3), r.nz(-3, 3)], b = r.nz(-4, 4), x = [r.int(-2, 3), r.int(-2, 3)], z0 = dot(w, x) + b, bb = z0 === 0 ? b + 1 : b, z = dot(w, x) + bb
    return mc(R`A logistic regression has weights $${V(w)}$ and bias $${N(bb)}$. It predicts class 1 when the probability is above $\frac{1}{2}$. What happens at $x = ${V(x)}$?`, [[R`Score $${N(z)}$, so class ${z > 0 ? 1 : 0}`], [R`Score $${N(z)}$, so class ${z > 0 ? 0 : 1}`, 'reverse'], [R`Score $${N(-z)}$, so class ${z > 0 ? 0 : 1}`, 'sign'], [R`Score $${N(z - bb === z ? z + 1 : z - bb === -z ? z + 2 : z - bb)}$, so class ${z > 0 ? 1 : 0}`, 'bias']],
      'You only need the sign of the score.', R`$w \cdot x + b = ${N(z)}$. The sigmoid is above $\frac{1}{2}$ exactly when the score is positive, so the class is ${z > 0 ? 1 : 0}.`, { p: { w, b: bb, x } })
  }),
  s('logreg.3', 3, mc(R`The odds are $\frac{p}{1 - p}$, where $p$ is the predicted probability of class 1. In logistic regression, what equals the score $w \cdot x + b$?`, [['The natural log of the odds'], ['The odds', 'exp'], ['The probability', 'concept'], ['The log of the probability', 'term']], 'Solve the sigmoid equation for the score.', R`From $p = \frac{1}{1 + e^{-z}}$ with score $z$, you get $\frac{p}{1-p} = e^z$. So $z$ is the log of the odds. Adding 1 to the score multiplies the odds by $e$.`)),
  g('logreg.4', 3, r => {
    const w = [r.pick([1, 2, 3, -1, -2]), r.pick([1, 2, 4])], x1 = r.nz(-3, 3), x2 = r.nz(-3, 3), b = -(w[0] * x1 + w[1] * x2)
    return num(R`A logistic regression has score $${C(w[0], 'x_1')} ${SC(w[1], 'x_2')} ${b === 0 ? '+ 0' : S(b)}$. On the decision boundary, what is $x_2$ when $x_1 = ${N(x1)}$?`, x2, 'On the boundary the score has one special value.', R`Set the score to $0$: $${N(w[0] * x1)} ${SC(w[1], 'x_2')} ${b === 0 ? '+ 0' : S(b)} = 0$, so $x_2 = ${N(x2)}$. The boundary is a straight line, even though the probability curve is bent.`, { p: { w, b, x1 }, wrong: [[-x2, 'sign'], [x2 * w[1], 'early']] })
  }),
  g('xent.1', 1, r => {
    const y = r.int(0, 1), k = r.pick([2, 3, 4, 5]), p = 1 / k, t = y ? p : 1 - p
    return mc(R`The true label is $${y}$ and the model says the probability of class 1 is $${N(p)}$. What is the binary cross entropy loss (natural log)?`, topts(R`$-\ln ${N(t)}$`, [[R`$-\ln ${N(1 - t)}$`, 'reverse'], [R`$\ln ${N(t)}$`, 'sign'], [R`$1 - ${N(t)}$`, 'formula']], [[R`$-\ln ${N(t * t)}$`, 'square'], [R`$${N(t)}$`, 'early']]), 'Find the probability given to the correct class.', R`The loss is minus the log of the probability on the true class, which is $${N(t)}$ here. It is always zero or positive.`, { p: { y, k } })
  }),
  g('xent.2', 2, r => {
    const p = r.shuffle([[0.5, 0.25, 0.25], [0.7, 0.2, 0.1], [0.6, 0.3, 0.1], [0.5, 0.4, 0.1]][r.int(0, 3)]), c = r.int(0, 2)
    return mc(R`A 3 class model outputs probabilities $${V(p.map(String))}$. The true class is number ${c + 1}. What is the cross entropy loss?`, topts(R`$-\ln ${p[c]}$`, [[R`$-\ln ${p[(c + 1) % 3]}$`, 'index'], [R`$-\ln ${p[(c + 2) % 3]}$`, 'index'], [R`$1 - ${p[c]}$`, 'formula'], [R`$\ln ${p[c]}$`, 'sign']]), 'With a one hot target, only one term of the sum survives.', R`The target is $1$ for the true class and $0$ elsewhere, so only $-\ln ${p[c]}$ remains. The other probabilities matter only because all three add to 1.`, { p: { p, c } })
  }),
  g('xent.3', 3, r => {
    const a = r.pick([2, 4, 8]), b = r.pick([1, 2, 4]), v = Math.log2(a) + Math.log2(b)
    return num(R`Two samples give the true class probabilities $${N(1 / a)}$ and $${N(1 / b)}$. Using log base 2, what is the average cross entropy?`, v / 2, 'Turn each probability into a power of 2. Then average the two losses.', R`$-\log_2 ${N(1 / a)} = ${Math.log2(a)}$ and $-\log_2 ${N(1 / b)} = ${Math.log2(b)}$. The average is $${N(v / 2)}$.`, { p: { a, b }, wrong: [[v, 'norm'], [-v / 2, 'sign'], [(1 / a + 1 / b) / 2, 'early']] })
  }),
  s('xent.4', 3, mc('Why is cross entropy preferred over MSE for training a classifier with a sigmoid output?', [['It keeps a strong gradient when the model is confident and wrong'], ['It is always smaller than MSE', 'concept'], ['It does not need labels', 'concept'], ['It makes the sigmoid linear', 'concept']], 'Look at what happens to each gradient where the sigmoid is flat.', R`With MSE the slope of the sigmoid multiplies the gradient, and it is almost zero for extreme scores. With cross entropy that factor cancels, leaving probability minus label.`)),
  g('mae.1', 1, r => {
    const e = [r.nz(-4, 4), r.nz(-4, 4), r.nz(-4, 4)], y = [r.int(2, 8), r.int(2, 8), r.int(2, 8)], v = sum(e.map(Math.abs))
    return num(R`Targets are $${V(y)}$ and predictions are $${V(y.map((t, i) => t + e[i]))}$. What is the MAE (mean absolute error)?`, v / 3, 'Find each error, drop its sign, then average.', R`The absolute errors are $${e.map(Math.abs).join(', ')}$, with average $${N(v / 3)}$.`, { p: { y, h: y.map((t, i) => t + e[i]) }, wrong: [[v, 'norm'], [sum(e) / 3, 'sign'], [sum(e.map(x => x * x)) / 3, 'concept']] })
  }),
  s('mae.2', 2, mc('Your data has a few extreme outliers that are mistakes. Which loss is less affected by them?', [['MAE'], ['MSE', 'reverse'], ['Both are affected equally', 'concept'], ['Neither can handle outliers', 'over']], 'Compare how the two losses grow when an error becomes huge.', 'MAE grows in proportion to the error. MSE grows with its square, so one outlier can take over the whole loss.')),
  g('mae.3', 3, r => {
    const a = r.int(1, 4), b = a + r.int(1, 3), c = b + r.int(6, 20)
    return num(R`You predict one constant for the targets $${r.shuffle([a, b, c]).join(', ')}$. Which constant gives the smallest MAE?`, b, 'Which kind of average balances the number of points on each side?', R`Moving the constant toward one side helps the points there and hurts the others equally per unit. The balance point is the median, $${b}$. MSE would pick the mean instead.`, { p: { v: [a, b, c] }, wrong: [[(a + b + c) / 3, 'concept'], [(a + c) / 2, 'concept']] })
  }),
  s('mae.4', 3, mc(R`For one sample, $L = |\hat{y} - y|$ with prediction $\hat{y}$ and target $y$. The prediction is $5$ too low. What is $\frac{dL}{d\hat{y}}$?`, [['$-1$'], ['$1$', 'sign'], ['$-5$', 'concept'], ['$-10$', 'concept']], 'The slope of an absolute value has only a sign, not a size.', R`Raising a prediction that is too low reduces the loss one for one, so the slope is $-1$. It does not depend on how large the error is, unlike MSE.`)),
  g('hinge.1', 1, r => {
    const y = r.nz(-1, 1), sc = r.pick([-2, -1, 0.5, 0, 1, 2, 3, -0.5]), v = Math.max(0, 1 - y * sc)
    return num(R`The hinge loss is $\max(0, 1 - y s)$, with label $y = ${N(y)}$ and score $s = ${N(sc)}$. What is the loss?`, v, 'Multiply label and score first. Then compare with zero at the end.', R`$1 - ${P(y)} \cdot ${P(sc)} = ${N(1 - y * sc)}$. ${1 - y * sc < 0 ? 'That is negative, so the loss is $0$.' : `So the loss is $${N(v)}$.`}`, { p: { y, sc }, wrong: [[1 - y * sc, 'early'], [Math.max(0, 1 + y * sc), 'sign'], [Math.max(0, -y * sc), 'term']] })
  }),
  s('hinge.2', 2, mc(R`A point is classified correctly, with label times score equal to $0.4$. What is its hinge loss, $\max(0, 1 - \text{label} \cdot \text{score})$?`, [['$0.6$'], ['$0$, because it is correct', 'concept'], ['$0.4$', 'early'], ['$1.4$', 'sign']], 'Being correct is not enough for zero loss.', R`$1 - 0.4 = 0.6$. The hinge loss still charges correct points that sit inside the margin. It reaches zero only when label times score is at least $1$.`)),
  g('hinge.3', 3, r => {
    const ys = [1, -1, 1], sc = [r.pick([2, 0, 1, -1, 3]), r.pick([-2, 0, 1, -1, 2]), r.pick([0.5, 1.5, -1, 0, 2])], l = sc.map((x, i) => Math.max(0, 1 - ys[i] * x)), v = sum(l)
    return num(R`Three points have labels $${V(ys)}$ and scores $${V(sc)}$. What is the total hinge loss, adding $\max(0, 1 - \text{label} \cdot \text{score})$ over the points?`, v, 'Handle one point at a time and never let a loss go below zero.', R`The losses are ${l.map(x => `$${N(x)}$`).join(', ')}, which add to $${N(v)}$. A point far on the right side adds nothing, not a negative amount.`, { p: { ys, sc }, wrong: [[sum(sc.map((x, i) => 1 - ys[i] * x)), 'early'], [v / 3, 'norm']] })
  }),
  s('hinge.4', 3, mc(R`For hinge loss with score $s = w \cdot x$, label $y$ and weights $w$, a point has $y s = 3$. What is the gradient of its loss with respect to $w$?`, [[R`$0$`], [R`$-yx$`, 'concept'], [R`$x$`, 'concept'], [R`$-3x$`, 'concept']], 'Is this point on the flat part or the sloped part of the loss?', R`Since $3 > 1$, the loss is flat at zero there, so the point does not pull on the weights. Only points with $ys < 1$ contribute $-yx$. Those are the support vectors.`)),
]

export const examples: Record<string, Example> = {
  lreg: { q: R`Fit $\hat{y} = wx$ by least squares to $(1, 2)$ and $(2, 5)$.`, steps: [R`$\sum xy = 1 \cdot 2 + 2 \cdot 5 = 12$.`, R`$\sum x^2 = 1 + 4 = 5$.`, R`$w = \frac{12}{5}$. No single slope hits both points, so this is the best compromise.`] },
  mse: { q: R`Targets are $${V([1, 4])}$ and predictions are $${V([3, 3])}$. Find the MSE.`, steps: [R`Errors: $2$ and $-1$.`, R`Squares: $4$ and $1$.`, R`Average: $\frac{5}{2}$.`] },
  normaleq: { q: R`One feature, $x = ${V([1, 1, 2])}$ and $y = ${V([2, 4, 6])}$. Solve the normal equation for $w$.`, steps: [R`$X^T X = 1 + 1 + 4 = 6$.`, R`$X^T y = 2 + 4 + 12 = 18$.`, R`$6w = 18$ gives $w = 3$.`] },
  gdreg: { q: R`Model $\hat{y} = wx$, $w = 1$, sample $x = 2$, $y = 5$, squared error, learning rate $0.1$. Take one step.`, steps: [R`Prediction $2$, error $2 - 5 = -3$.`, R`Slope: $2 \cdot (-3) \cdot 2 = -12$.`, R`New weight: $1 - 0.1 \cdot (-12) = 2.2$.`] },
  scaling: { q: 'Standardize 8 when the mean is 5 and the standard deviation is 2.', steps: [R`Subtract the mean: $3$.`, R`Divide by the standard deviation: $\frac{3}{2}$.`, 'The value is one and a half standard deviations above the mean.'] },
  poly: { q: R`Weights $${V([2, -1, 3])}$ act on $${V(['1', 'x', 'x^2'])}$. Predict at $x = -1$.`, steps: [R`Features at $x = -1$: $${V([1, -1, 1])}$.`, R`Dot product: $2 + 1 + 3$.`, R`The prediction is $6$.`] },
  ridge: { q: R`$\sum xy = 20$, $\sum x^2 = 4$ and $\lambda = 6$. Compare the plain and ridge weights.`, steps: [R`Plain least squares: $\frac{20}{4} = 5$.`, R`Ridge: $\frac{20}{4 + 6} = 2$.`, 'The penalty shrinks the weight but does not make it zero.'] },
  lasso: { q: R`Soft threshold $-7$ and $1$ with $t = 3$.`, steps: [R`$-7$ moves $3$ toward zero and becomes $-4$.`, R`$1$ would cross zero, so it stops at $0$.`, 'Small weights vanish, which is how lasso selects features.'] },
  logreg: { q: R`Weights $${V([2, -1])}$, bias $-3$. Which class does $x = ${V([1, 4])}$ get?`, steps: [R`Score: $2 - 4 - 3 = -5$.`, R`A negative score means a probability below $\frac{1}{2}$.`, 'The prediction is class 0.'] },
  xent: { q: R`The label is $0$ and the model says $p = 0.9$ for class 1. What is the loss?`, steps: [R`The probability given to the true class is $1 - 0.9 = 0.1$.`, R`The loss is $-\ln 0.1$, about $2.3$.`, 'It is large because the model was confident and wrong.'] },
  mae: { q: R`Targets $${V([10, 20])}$, predictions $${V([7, 21])}$. Find the MAE.`, steps: [R`Errors: $-3$ and $1$.`, R`Sizes: $3$ and $1$.`, R`Average: $2$.`] },
  hinge: { q: R`Label $-1$, score $-0.25$. Find the hinge loss.`, steps: [R`Label times score: $(-1)(-0.25) = 0.25$.`, R`$1 - 0.25 = 0.75$.`, 'It is positive, so that is the loss. The point is correct but inside the margin.'] },
}
