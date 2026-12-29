import { g, s, mc, num, tf, spot, ord, V, M, N, P, S, C, dot, nopts, topts, sum, type Example, type Item } from './dsl'
const R = String.raw
const relu = (x: number) => Math.max(0, x)

export const items: Item[] = [
  // ---------------- mlp ----------------
  s('mlps.1', 1, mc('Why does a multilayer perceptron (MLP) need a nonlinear activation between its layers?', [['Without one, all the layers collapse into a single linear layer'], ['Without one, the weights cannot be updated', 'concept'], ['It keeps all the weights positive', 'concept'], ['It makes training data larger', 'concept']], 'What do you get when you multiply two weight matrices?', R`$W_2(W_1 x) = (W_2 W_1)x$ is still linear in $x$. A nonlinearity between the weight matrices $W_1$ and $W_2$ lets depth add new shapes.`)),
  g('mlps.2', 2, r => {
    const a = r.int(2, 5), h = r.int(2, 6), o = r.int(1, 3), v = a * h + h + h * o + o
    return num(R`An MLP has ${a} inputs, one hidden layer with ${h} units and ${o} output${o > 1 ? 's' : ''}. Every layer has biases. How many parameters does it have?`, v, 'Handle each layer on its own: weights, then biases.', R`Hidden layer: $${a} \cdot ${h} + ${h} = ${a * h + h}$. Output layer: $${h} \cdot ${o} + ${o} = ${h * o + o}$. The total is $${v}$.`, { p: { a, h, o }, wrong: [[a * h + h * o, 'bias'], [a * h + h, 'early'], [(a + h + o), 'op']] })
  }),
  s('mlps.3', 3, mc('Which problem can a single linear layer not solve, while an MLP with one small hidden layer can?', [['XOR'], ['AND', 'concept'], ['OR', 'concept'], ['Predicting a constant', 'concept']], 'Draw the four corner points and try to separate the labels with one line.', 'In XOR the two positive points sit on opposite corners, so no single line separates them. A hidden layer can draw two lines and combine them.')),
  s('mlps.4', 3, mc('You double the width of both hidden layers in an MLP. Roughly how does the number of weights between those two hidden layers change?', [['It becomes 4 times as large'], ['It doubles', 'op'], ['It stays the same', 'concept'], ['It becomes 8 times as large', 'exp']], 'The number of weights between two layers is a product.', R`If both widths go from $n$ to $2n$, the weights go from $n \cdot n$ to $2n \cdot 2n = 4n^2$.`)),
  g('relu.1', 1, r => {
    const x = [r.nz(-5, 5), r.int(2, 5), -r.int(1, 5)], y = x.map(relu)
    return mc(R`What is ReLU applied to $${V(x)}$?`, topts(`$${V(y)}$`, [[`$${V(x.map(Math.abs))}$`, 'concept'], [`$${V(x)}$`, 'concept'], [`$${V(x.map(t => (t > 0 ? 1 : 0)))}$`, 'concept'], [`$${V(x.map(t => Math.min(0, t) || 0))}$`, 'sign'], [`$${V(x.map(t => -t))}$`, 'sign']]), 'Handle each entry on its own. What happens to negatives?', R`$\text{ReLU}(x) = \max(0, x)$: positive entries stay the same and negative entries become $0$.`, { p: { x } })
  }),
  g('relu.2', 2, r => {
    const x = r.nz(-5, 5), w = r.nz(-3, 3), b = r.nz(-4, 4), z0 = w * x + b, bb = z0 === 0 ? (b === 4 ? 3 : b + 1) || 1 : b, z = w * x + bb, v = z > 0 ? w : 0
    return num(R`Let $y = \text{ReLU}(wx + b)$ with $w = ${N(w)}$ and $b = ${N(bb)}$. What is $\frac{dy}{dx}$ at $x = ${N(x)}$?`, v, 'Find the input to ReLU. Which side of zero is it on?', R`$wx + b = ${N(z)}$. ${z > 0 ? R`That is positive, so ReLU passes the slope through and the answer is $w = ${N(w)}$.` : 'That is negative, so ReLU is flat and the slope is $0$.'}`, { p: { w, b: bb, x }, wrong: z > 0 ? [[1, 'chain'], [0, 'reverse']] : [[w, 'concept']] })
  }),
  s('relu.3', 3, mc('A hidden unit with ReLU has a negative input for every training sample. What happens to its weights during training?', [['They stop updating, because the gradient is 0'], ['They grow quickly', 'reverse'], ['They become exactly 0', 'concept'], ['Nothing special happens', 'concept']], 'What is the slope of ReLU on the negative side?', 'The slope is 0 there, so no gradient flows back into the unit. This is called a dead ReLU. Leaky ReLU keeps a small slope to avoid it.')),
  g('relu.4', 3, r => {
    const a = r.int(1, 4), x = r.pick([-5, -3, -2, 2, 3, 6]), v = relu(x) - relu(x - a)
    return num(R`Let $f(x) = \text{ReLU}(x) - \text{ReLU}(x - ${a})$. What is $f(${N(x)})$?`, v, 'Evaluate both pieces separately, then subtract.', R`$\text{ReLU}(${N(x)}) = ${relu(x)}$ and $\text{ReLU}(${N(x - a)}) = ${relu(x - a)}$. The difference is $${v}$. Two ReLUs make a ramp that rises and then stays flat at $${a}$.`, { p: { a, x }, wrong: [[a === v ? x : a, 'concept'], [relu(x), 'term'], [relu(x) + relu(x - a), 'sign']] })
  }),
  s('sigmoid.1', 1, mc(R`What range of values can the sigmoid $\sigma(x) = \frac{1}{1 + e^{-x}}$ output?`, [['Strictly between 0 and 1'], ['Strictly between $-1$ and $1$', 'concept'], ['0 or larger', 'concept'], ['Any real number', 'concept']], 'Try very large positive and very large negative inputs.', R`The bottom is always more than $1$, so the output is positive and below $1$. That makes it useful as a probability.`)),
  g('sigmoid.2', 2, r => {
    const k = r.pick([2, 3, 4, 9]), neg = r.bool(), v = neg ? 1 / (k + 1) : k / (k + 1)
    return mc(R`What is the sigmoid $\sigma(x) = \frac{1}{1 + e^{-x}}$ at $x = ${neg ? '-' : ''}\ln ${k}$?`, nopts(v, [[1 - v, 'sign'], [1 / k, 'term'], [neg ? 1 / (k + 2) : (k - 1) / k, 'arith'], [1 / 2, 'concept']]), 'Simplify the exponential of a log first.', R`$e^{-x} = ${neg ? k : R`\frac{1}{${k}}`}$, so $\sigma = ${N(v)}$. Also note that $\sigma(-x) = 1 - \sigma(x)$.`, { p: { k, neg } })
  }),
  g('sigmoid.3', 3, r => {
    const q = r.pick([2, 4, 5, 10]), a = r.int(1, q - 1), p = a / q
    return mc(R`At some input the sigmoid outputs $\sigma = ${N(p)}$. What is its slope there?`, nopts(p * (1 - p), [[p, 'concept'], [1 - p, 'early'], [p * p, 'concept'], [2 * p * (1 - p), 'half']]), 'The slope can be written using only the output.', R`$\sigma' = \sigma(1 - \sigma) = ${N(p)} \cdot ${N(1 - p)} = ${N(p * (1 - p))}$. It is never more than $\frac{1}{4}$.`, { p: { p } })
  }),
  s('sigmoid.4', 3, mc('Why do deep networks with sigmoid in every layer often train slowly?', [[R`Each layer multiplies the gradient by at most $\frac{1}{4}$, so it fades`], ['The sigmoid output is negative', 'sign'], ['The sigmoid has no derivative', 'concept'], ['The loss is always zero', 'concept']], 'Think about multiplying many small slopes together.', R`The largest slope of the sigmoid is $\frac{1}{4}$. After many layers the product of slopes is tiny unless weights make up for it, so early layers barely learn. This is the vanishing gradient problem.`)),
  s('tanh.1', 1, mc(R`What is $\tanh(0)$, and what range does $\tanh$ cover?`, [[R`$0$, with outputs between $-1$ and $1$`], [R`$\frac{1}{2}$, with outputs between $0$ and $1$`, 'concept'], [R`$1$, with outputs between $0$ and $1$`, 'concept'], [R`$0$, with outputs of any size`, 'concept']], 'Compare it with the sigmoid, which is centered at one half.', R`$\tanh$ is a stretched and shifted sigmoid: $\tanh(x) = 2\sigma(2x) - 1$, where $\sigma$ is the sigmoid. Its outputs are centered at zero.`)),
  g('tanh.2', 2, r => {
    const q = r.pick([2, 3, 4, 5]), a = r.nz(-(q - 1), q - 1), t = a / q
    return mc(R`At some input $\tanh$ outputs $t = ${N(t)}$. The slope is $1 - t^2$. What is it?`, nopts(1 - t * t, [[1 + t * t, 'sign'], [1 - Math.abs(t), 'square'], [t * t, 'early'], [Math.abs(t) * (1 - Math.abs(t)), 'concept']]), 'Square the output first. The sign disappears.', R`$t^2 = ${N(t * t)}$, so the slope is $${N(1 - t * t)}$.`, { p: { t } })
  }),
  g('tanh.3', 3, r => {
    const k = r.pick([2, 3, 4, 5]), v = (k * k - 1) / (k * k + 1)
    return mc(R`Use $\tanh(x) = \frac{e^x - e^{-x}}{e^x + e^{-x}}$. What is $\tanh(\ln ${k})$?`, nopts(v, [[(k - 1) / (k + 1), 'exp'], [-v, 'sign'], [k / (k + 1), 'concept'], [1 / v, 'reverse']]), 'Replace each exponential by a simple number.', R`$e^x = ${k}$ and $e^{-x} = \frac{1}{${k}}$. Multiply top and bottom by $${k}$ to get $\frac{${k * k} - 1}{${k * k} + 1} = ${N(v)}$.`, { p: { k } })
  }),
  s('tanh.4', 3, mc('Compare the largest slopes of tanh and sigmoid. Which statement is right?', [[R`Tanh reaches $1$ and sigmoid only $\frac{1}{4}$`], [R`Both reach $1$`, 'concept'], [R`Sigmoid reaches $1$ and tanh only $\frac{1}{4}$`, 'reverse'], [R`Both reach $\frac{1}{4}$`, 'concept']], 'Evaluate each slope at zero.', R`At $0$, tanh has slope $1 - 0^2 = 1$ and sigmoid has $\frac{1}{2} \cdot \frac{1}{2} = \frac{1}{4}$. So tanh passes gradients better near zero, but both go flat for large inputs.`)),
  s('softmax.1', 1, mc('What is always true about the outputs of softmax?', [['They are positive and add up to 1'], ['They are between $-1$ and $1$', 'concept'], ['The largest one is always 1', 'over'], ['They are equal', 'concept']], 'Think about what a list of class probabilities must satisfy.', 'Exponentials are positive, and dividing by their sum makes the total 1. The largest output gets close to 1 but never reaches it.')),
  g('softmax.2', 2, r => {
    const e = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], i = r.int(0, 2), t = sum(e), z = e.map(x => (x === 1 ? '0' : `\\ln ${x}`))
    return mc(R`The logits (raw scores) are $${V(z)}$. What is the softmax probability of class ${i + 1}?`, nopts(e[i] / t, [[1 / 3, 'concept'], [e[(i + 1) % 3] / t, 'index'], [e[i] / (t - e[i]), 'norm'], [1 - e[i] / t, 'reverse']]), 'Take the exponential of each logit, then divide by the total.', R`The exponentials are $${e.join(', ')}$, with sum $${t}$. Class ${i + 1} gets $${N(e[i] / t)}$.`, { p: { e, i } })
  }),
  g('softmax.3', 3, r => {
    const cc = r.nz(-5, 9), z = [r.int(0, 3), r.int(0, 3)]
    return mc(R`You add $${N(cc)}$ to every logit (raw score) before softmax. What happens to the output probabilities?`, [['They stay the same'], [cc > 0 ? 'They all go up' : 'They all go down', 'concept'], ['The largest one gets larger', 'concept'], ['They get closer to equal', 'concept']], 'Factor the shift out of every exponential.', R`$e^{z + c} = e^c e^z$ for a logit $z$ and a shift $c$. The factor $e^c$ appears on the top and the bottom and cancels.`, { p: { cc, z } })
  }),
  s('softmax.4', 3, mc('You multiply all logits (raw scores) by 10 before softmax. What happens to the output?', [['It gets closer to picking only the largest logit'], ['It gets closer to equal probabilities', 'reverse'], ['It does not change', 'concept'], ['The outputs no longer add to 1', 'concept']], 'What happens to the gaps between the logits?', 'Gaps grow 10 times, and exponentials turn gaps into huge ratios. Dividing by a large temperature does the opposite and flattens the output.')),

  // ---------------- forward (12) ----------------
  g('fwd.1', 1, r => {
    const w = [r.nz(-3, 3), r.nz(-3, 3)], x = [r.nz(-3, 3), r.nz(-3, 3)], b = r.nz(-4, 4), z = dot(w, x) + b
    return num(R`A neuron computes $\text{ReLU}(w \cdot x + b)$ with weights $w = ${V(w)}$, bias $b = ${N(b)}$ and input $x = ${V(x)}$. What is its output?`, relu(z), 'Find the value before the activation first.', R`$w \cdot x + b = ${N(z)}$, and ReLU gives $${relu(z)}$.`, { p: { w, x, b }, wrong: [[z, 'early'], [relu(z - b), 'bias'], [Math.abs(z), 'concept']] })
  }),
  g('fwd.2', 1, r => {
    const w = r.nz(-3, 4), b = r.nz(-3, 3), v = r.nz(-3, 3), x = r.nz(-3, 3), h = w * x + b
    return num(R`A tiny network has $h = wx + b$ (no activation) and $y = vh$. With $w = ${N(w)}$, $b = ${N(b)}$, $v = ${N(v)}$ and $x = ${N(x)}$, what is $y$?`, v * h, 'Work from the input to the output, one step at a time.', R`$h = ${N(w * x)} ${S(b)} = ${N(h)}$, then $y = ${P(v)} \cdot ${P(h)} = ${N(v * h)}$.`, { p: { w, b, v, x }, wrong: [[v * w * x, 'bias'], [h, 'early'], [v * w * x + b, 'order']] })
  }),
  s('fwd.3', 1, ord('Put the forward pass of a classifier with one hidden layer in order.', ['Multiply the input by the first weights and add the bias', 'Apply the hidden activation', 'Multiply by the second weights and add the bias', 'Apply softmax to get probabilities', 'Compute the loss against the label'], 'Data flows from the input to the loss.', 'Each layer is a linear step followed by a nonlinear step. The loss comes last because it needs the prediction.')),
  s('fwd.4', 1, mc('During the forward pass, what does the network change?', [['Nothing, it only computes values'], ['Its weights', 'concept'], ['Its learning rate', 'concept'], ['The labels', 'concept']], 'Which step of training actually updates the parameters?', 'The forward pass computes activations and the loss. Weights change only in the optimizer step, after the backward pass. (Batch norm running averages are a small exception.)')),
  g('fwd.5', 2, r => {
    const W = [[r.nz(-2, 2), r.nz(-2, 2)], [r.nz(-2, 2), r.nz(-2, 2)]], x = [r.nz(-3, 3), r.nz(-3, 3)], z = W.map(w => dot(w, x)), h = z.map(relu)
    return mc(R`A hidden layer computes $h = \text{ReLU}(Wx)$ with $W = ${M(W)}$ and $x = ${V(x)}$. What is $h$?`, topts(`$${V(h)}$`, [[`$${V(z)}$`, 'early'], [`$${V(z.map(Math.abs))}$`, 'concept'], [`$${V([h[1], h[0]])}$`, 'shape'], [`$${V([dot([W[0][0], W[1][0]], x), dot([W[0][1], W[1][1]], x)].map(relu))}$`, 'shape']], [[`$${V([h[0] + 1, h[1]])}$`, 'arith'], [`$${V([h[0], h[1] + 1])}$`, 'arith'], [`$${V([h[0] + 1, h[1] + 1])}$`, 'arith']]), 'Multiply first, then clip the negatives.', R`$Wx = ${V(z)}$. ReLU replaces negative entries with $0$, which gives $${V(h)}$.`, { p: { W, x } })
  }),
  g('fwd.6', 2, r => {
    const h = [r.int(0, 4), r.int(0, 4)], v = [r.nz(-3, 3), r.nz(-3, 3)], b = r.nz(-3, 3), y = dot(h, v) + b
    return num(R`The hidden activations are $h = ${V(h)}$. The output layer has weights $${V(v)}$ and bias $${N(b)}$, with no activation. What is the output?`, y, 'Dot product, then bias. Is there an activation at the end?', R`$${N(h[0] * v[0])} ${S(h[1] * v[1])} ${S(b)} = ${N(y)}$. Regression outputs usually have no activation, so negative values are allowed.`, { p: { h, v, b }, wrong: [[y - b, 'bias'], [relu(y), 'concept']] })
  }),
  g('fwd.7', 2, r => {
    const b = r.pick([16, 32, 64]), i = r.pick([10, 20, 784]), h = r.pick([50, 100, 128]), o = r.pick([3, 5])
    return mc(R`A batch of ${b} samples with ${i} features goes through a hidden layer of ${h} units, then an output layer of ${o} units. What shape is the output?`, [[R`$${b} \times ${o}$`], [R`$${o} \times ${b}$`, 'shape'], [R`$${h} \times ${o}$`, 'concept'], [R`$${b} \times ${h}$`, 'early']], 'The batch size stays. The last dimension follows the last layer.', R`The shapes go $${b} \times ${i}$, then $${b} \times ${h}$, then $${b} \times ${o}$. Each sample gets its own row of ${o} outputs.`, { p: { b, i, h, o } })
  }),
  s('fwd.8', 2, spot(R`Forward pass for $x = 2$, with $h = \text{ReLU}(-3x + 1)$ and $y = 4h + 5$. Tap the first wrong line.`, [R`$-3 \cdot 2 + 1 = -5$`, R`$h = -5$`, R`$y = 4 \cdot (-5) + 5 = -15$`], 1, 'Did every operation get applied?', R`$h = \text{ReLU}(-5) = 0$. Then $y = 4 \cdot 0 + 5 = 5$. The bias still reaches the output even when the unit is off.`, { tag: 'early' })),
  g('fwd.9', 3, r => {
    const x = r.nz(-3, 3), w1 = r.nz(-2, 3), w2 = r.nz(-3, 2), b1 = r.int(-2, 2), v1 = r.nz(-3, 3), v2 = r.nz(-3, 3), h1 = relu(w1 * x + b1), h2 = relu(w2 * x), y = v1 * h1 + v2 * h2
    return num(R`A network has $h_1 = \text{ReLU}(${C(w1, 'x')} ${b1 === 0 ? '+ 0' : S(b1)})$, $h_2 = \text{ReLU}(${C(w2, 'x')})$ and output $y = ${C(v1, 'h_1')} ${v2 < 0 ? '-' : '+'} ${C(Math.abs(v2), 'h_2')}$. What is $y$ at $x = ${N(x)}$?`, y || 0, 'Compute the two hidden units separately. Some may be switched off.', R`$h_1 = ${h1}$ and $h_2 = ${h2}$. So $y = ${P(v1)} \cdot ${h1} + ${P(v2)} \cdot ${h2} = ${N(y || 0)}$.`, { p: { x, w1, w2, b1, v1, v2 }, wrong: [[v1 * (w1 * x + b1) + v2 * w2 * x, 'term'], [h1 + h2, 'early']] })
  }),
  g('fwd.10', 3, r => {
    const e = r.pick([[1, 2], [1, 3], [2, 3], [1, 4]]), i = r.int(0, 1), p = e[i] / sum(e), z = e.map(x => (x === 1 ? '0' : `\\ln ${x}`))
    return mc(R`The last layer outputs logits (raw scores) $${V(z)}$ and the true class is number ${i + 1}. What is the cross entropy loss after softmax?`, topts(R`$-\ln ${N(p)}$`, [[R`$-\ln ${N(1 - p)}$`, 'index'], [R`$\ln ${N(p)}$`, 'sign'], [R`$1 - ${N(p)}$`, 'formula']]), 'Turn the logits into probabilities first. Then use only the true class.', R`The exponentials are $${e.join(', ')}$, so softmax gives $${N(p)}$ for the true class. The loss is minus its log.`, { p: { e, i } })
  }),
  s('fwd.11', 3, mc(R`A network computes $\text{ReLU}(x) - \text{ReLU}(-x)$. What simpler function is this?`, [[R`$x$`], [R`$|x|$`, 'sign'], ['$0$', 'concept'], [R`$2x$`, 'half']], 'Test one positive and one negative input.', R`For $x = 3$ it is $3 - 0 = 3$. For $x = -3$ it is $0 - 3 = -3$. So two ReLU units can pass a value through unchanged. Adding instead of subtracting would give $|x|$.`)),
  g('fwd.12', 3, r => {
    const k = r.int(2, 4), a = r.pick([2, 3]), x = r.int(1, 2), v = a ** k * x, sg = r.bool()
    return num(R`A network has ${k} layers. Each layer computes $\text{ReLU}(${a}h)$ from its input $h$. What is the final output for the input $x = ${sg ? x : -x}$?`, sg ? v : 0, 'Follow the value through the first layer and look at its sign.', sg ? R`Every layer multiplies by $${a}$, so the output is $${a}^${k} \cdot ${x} = ${v}$. Repeated scaling like this is how activations can blow up.` : R`The first ReLU turns the negative value into $0$, and it stays $0$ through all later layers.`, { p: { k, a, x: sg ? x : -x }, wrong: sg ? [[a * k * x, 'exp'], [a * x, 'early']] : [[-v, 'concept'], [v, 'sign']] })
  }),

  // ---------------- backprop (12) ----------------
  s('bp.1', 1, mc('What does backpropagation compute?', [['The gradient of the loss with respect to every weight'], ['The best weights in one step', 'concept'], ['The output of the network', 'concept'], ['The learning rate', 'concept']], 'It answers how the loss would change if each weight moved a little.', 'Backpropagation applies the chain rule from the loss back to each weight. The optimizer then uses these gradients to update the weights.')),
  g('bp.2', 1, r => {
    const a = r.nz(-4, 4), b = r.nz(-4, 4)
    return num(R`Let $y = ab$ with $a = ${N(a)}$ and $b = ${N(b)}$, and suppose $\frac{\partial L}{\partial y} = 1$ for the loss $L$. What is $\frac{\partial L}{\partial a}$?`, b, 'For a product, what is the slope in one factor?', R`$\frac{\partial y}{\partial a} = b = ${N(b)}$. A multiply gate sends each input the value of the other one.`, { p: { a, b }, wrong: [[a, 'reverse'], [a * b, 'early']] })
  }),
  g('bp.3', 1, r => {
    const a = r.nz(-5, 5)
    return num(R`Let $y = u + v$, and suppose $\frac{\partial L}{\partial y} = ${N(a)}$ for the loss $L$. What is $\frac{\partial L}{\partial u}$?`, a, 'How much does a sum change when one part grows by one?', R`$\frac{\partial y}{\partial u} = 1$, so the gradient passes through unchanged. A plus gate copies the gradient to every input.`, { p: { a }, wrong: [[a / 2, 'concept'], [2 * a, 'half']] })
  }),
  s('bp.4', 1, tf('The backward pass visits the layers from the loss back to the input.', true, 'Which slope is known first?', 'The slope of the loss with respect to the output is known first. Each earlier layer reuses the slope of the layer after it, which avoids repeated work.', { tag: 'order' })),
  g('bp.5', 2, r => {
    const x = r.nz(-3, 3), w = r.nz(-3, 3), v = r.nz(-3, 3), e = r.nz(-2, 2), y = v * w * x - e
    return num(R`Let $h = wx$, $\hat{y} = vh$ and $L = (\hat{y} - y)^2$, with $x = ${N(x)}$, $w = ${N(w)}$, $v = ${N(v)}$ and target $y = ${N(y)}$. What is $\frac{\partial L}{\partial v}$?`, 2 * e * w * x, 'Get the error, then multiply by what v is multiplied with.', R`$h = ${N(w * x)}$ and $\hat{y} = ${N(v * w * x)}$, so the error is $${N(e)}$. Then $2 \cdot ${P(e)} \cdot h = ${N(2 * e * w * x)}$.`, { p: { x, w, v, y }, wrong: [[2 * e, 'chain'], [e * w * x, 'half'], [2 * e * v, 'concept']] })
  }),
  g('bp.6', 2, r => {
    const d = [r.nz(-3, 3), r.nz(-3, 3)], z = [r.nz(-4, 4), r.nz(-4, 4)], v = d.map((x, i) => (z[i] > 0 ? x : 0))
    return mc(R`ReLU received the input $z = ${V(z)}$. The gradient arriving from the next layer is $${V(d)}$. What gradient goes back to $z$?`, topts(`$${V(v)}$`, [[`$${V(d)}$`, 'chain'], [`$${V(d.map(relu))}$`, 'concept'], [`$${V(z.map(relu))}$`, 'concept'], [`$${V(d.map((x, i) => (z[i] > 0 ? 0 : x)))}$`, 'reverse']], [[`$${V([0, 0])}$`, 'concept'], [`$${V(v.map(x => x + 1))}$`, 'arith'], [`$${V(v.map(x => x - 1))}$`, 'arith'], [`$${V(v.map(x => 2 * x + 2))}$`, 'arith']]), 'Look at the sign of the inputs, not at the sign of the gradient.', R`Where the input was positive the gradient passes, and where it was negative the gradient becomes $0$. The gradient itself may be negative.`, { p: { d, z } })
  }),
  s('bp.7', 2, mc('One value is used in two branches of a network, and both reach the loss. How do you get its gradient?', [['Add the gradients from both branches'], ['Multiply the gradients from both branches', 'op'], ['Take the larger gradient', 'concept'], ['Use only the last branch', 'term']], 'This is the multivariable chain rule.', 'Each branch carries part of the effect on the loss, and the effects add. This is also why shared weights, as in convolutions, sum their gradients.')),
  s('bp.8', 2, mc(R`A linear layer computes $y = Wx$ for one sample, with weight matrix $W$ and input vector $x$. Given $\delta = \frac{\partial L}{\partial y}$ for the loss $L$, what is $\frac{\partial L}{\partial W}$?`, [[R`$\delta x^T$`], [R`$x \delta^T$`, 'shape'], [R`$W^T \delta$`, 'concept'], [R`$\delta^T x$`, 'shape']], 'The answer must have the same shape as the weight matrix.', R`Entry $(i, j)$ of $W$ multiplies $x_j$ and feeds output $i$, so its gradient is $\delta_i x_j$. That is $\delta x^T$. The expression $W^T\delta$ is the gradient for $x$.`)),
  g('bp.9', 3, r => {
    const x = r.nz(-3, 3), w = r.nz(-3, 3), v = r.nz(-3, 3), e = r.nz(-2, 2), z = w * x, on = z > 0, y = v * relu(z) - e, a = on ? 2 * e * v * x : 0
    return num(R`Let $h = \text{ReLU}(wx)$, $\hat{y} = vh$ and $L = (\hat{y} - y)^2$, with $x = ${N(x)}$, $w = ${N(w)}$, $v = ${N(v)}$ and target $y = ${N(y)}$. What is $\frac{\partial L}{\partial w}$?`, a, 'Check whether the ReLU is on before you chain the slopes.', on ? R`$wx = ${N(z)}$ is positive, so ReLU has slope $1$. The error is $${N(e)}$. The chain gives $2 \cdot ${P(e)} \cdot ${P(v)} \cdot ${P(x)} = ${N(a)}$.` : R`$wx = ${N(z)}$ is negative, so ReLU is off and its slope is $0$. No gradient reaches $w$, even though the error is not zero.`, { p: { x, w, v, y }, wrong: on ? [[2 * e * x, 'chain'], [2 * e * v, 'chain'], [a / 2, 'half']] : [[2 * e * v * x, 'concept'], [2 * e, 'chain']] })
  }),
  g('bp.10', 3, r => {
    const w = [r.nz(-3, 3), r.nz(-3, 3)], d = [r.nz(-3, 3), r.nz(-3, 3)], v = dot(w, d)
    return num(R`One input $x$ feeds two units: $y_1 = ${C(w[0], 'x')}$ and $y_2 = ${C(w[1], 'x')}$. The loss gradients are $\frac{\partial L}{\partial y_1} = ${N(d[0])}$ and $\frac{\partial L}{\partial y_2} = ${N(d[1])}$. What is $\frac{\partial L}{\partial x}$?`, v, 'The input reaches the loss along two paths.', R`Each path multiplies, then the paths add: $${P(d[0])} \cdot ${P(w[0])} + ${P(d[1])} \cdot ${P(w[1])} = ${N(v)}$. In matrix form this is $W^T\delta$, with weights $W$ and output gradient $\delta$.`, { p: { w, d }, wrong: [[d[0] * w[0], 'term'], [sum(d) * sum(w), 'op'], [sum(d), 'chain']] })
  }),
  s('bp.11', 3, ord(R`A network computes $z = wx$, then $h = \sigma(z)$, then $L = (h - y)^2$, where $\sigma$ is the sigmoid and $y$ the target. Put the backward pass in order.`, [R`$\frac{\partial L}{\partial h} = 2(h - y)$`, R`$\frac{\partial L}{\partial z} = \frac{\partial L}{\partial h} \cdot h(1 - h)$`, R`$\frac{\partial L}{\partial w} = \frac{\partial L}{\partial z} \cdot x$`, R`$w \leftarrow w - \eta \frac{\partial L}{\partial w}$, with learning rate $\eta$`], 'Start at the loss. Each line needs the one before it.', 'Every line multiplies the previous gradient by one local slope. The update comes last because it needs the finished gradient.')),
  s('bp.12', 3, spot(R`Find $\frac{dL}{dw}$ for $L = (wx - y)^2$ at $w = 2$, $x = 3$, $y = 4$, where $x$ is the input and $y$ the target. Tap the first wrong line.`, [R`Prediction: $wx = 6$`, R`Error: $6 - 4 = 2$`, R`$\frac{dL}{d(wx)} = 2 \cdot 2 = 4$`, R`$\frac{dL}{dw} = 4$`], 3, 'Is there still one more link in the chain?', R`The prediction depends on $w$ through $x$, so multiply by $x$: $\frac{dL}{dw} = 4 \cdot 3 = 12$.`, { tag: 'chain' })),

  // ---------------- softmaxgrad ----------------
  s('smce.1', 1, mc(R`Softmax turns logits $z$ into probabilities $p$, and the loss is cross entropy with one hot target $y$. What is the gradient of the loss with respect to $z$?`, [[R`$p - y$`], [R`$y - p$`, 'sign'], [R`$\frac{y}{p}$`, 'early'], [R`$p(1 - p)$`, 'concept']], 'It is one of the simplest results in deep learning: a difference.', R`The messy parts of softmax and the log cancel, leaving prediction minus target. The more wrong a probability is, the stronger the push.`)),
  g('smce.2', 1, r => {
    const p = r.shuffle(r.pick([[0.5, 0.3, 0.2], [0.7, 0.2, 0.1], [0.6, 0.3, 0.1], [0.4, 0.4, 0.2]])), c = r.int(0, 2), f = (x: number[]) => `$${V(x.map(t => String(+t.toFixed(2))))}$`, g0 = p.map((x, i) => x - (i === c ? 1 : 0))
    return mc(R`Softmax outputs $p = ${V(p.map(String))}$ and the true class is number ${c + 1}. What is the gradient of the cross entropy loss with respect to the logits (raw scores)?`, topts(f(g0), [[f(g0.map(x => -x)), 'sign'], [f(p), 'term'], [f(p.map((x, i) => (i === c ? x - 1 : 0))), 'term']]), 'Subtract the one hot target from the probabilities.', R`$p - y$ with $y = ${V([0, 1, 2].map(i => (i === c ? 1 : 0)))}$. The entries add to $0$: the true class is pushed up and the others down.`, { p: { p, c } })
  }),
  g('smce.3', 2, r => {
    const k = r.int(2, 10), t = r.bool()
    return mc(R`An untrained classifier gives equal probability to all ${k} classes. What is the gradient of cross entropy with respect to the logit of ${t ? 'the true class' : 'one wrong class'}?`, nopts(t ? 1 / k - 1 : 1 / k, [[t ? 1 - 1 / k : -1 / k, 'sign'], [t ? 1 / k : 1 / k - 1, 'term'], [0, 'concept'], [t ? -1 : 1, 'term']]), 'Use probability minus target for that class.', t ? R`$p - y = ${N(1 / k)} - 1 = ${N(1 / k - 1)}$. The negative sign means that raising this logit lowers the loss.` : R`$p - y = ${N(1 / k)} - 0$. The positive sign means that lowering this logit lowers the loss.`, { p: { k, t } })
  }),
  s('smce.4', 2, tf('The gradient of softmax with cross entropy with respect to the logits always adds up to 0.', true, 'Add up the probabilities and add up the target.', R`Both $p$ and the one hot target $y$ add to $1$, so $p - y$ adds to $0$. This fits the fact that shifting all logits equally changes nothing.`, { tag: 'concept' })),
  g('smce.5', 3, r => {
    const q = r.pick([2, 4, 5]), a = r.int(1, q - 1), p = a / q, x = r.nz(-3, 3) * q, t = r.int(0, 1), v = (p - t) * x
    return num(R`In logistic regression with cross entropy, the predicted probability is $${N(p)}$ and the label is $${t}$. One input feature has value $${N(x)}$. What is the loss gradient for its weight?`, v, 'Probability minus label, then one more chain rule factor.', R`$p - y = ${N(p - t)}$. The weight multiplies the feature, so the gradient is $${P(p - t)} \cdot ${P(x)} = ${N(v)}$.`, { p: { p, t, x }, wrong: [[p - t, 'chain'], [-v, 'sign']] })
  }),
  s('smce.6', 3, ord(R`Order the derivation of $\frac{\partial L}{\partial z_c}$ for the true class $c$. Here $z$ are logits, $p$ is softmax of $z$ and $L$ is cross entropy.`, [R`$L = -\ln p_c$`, R`$L = -z_c + \ln \sum_j e^{z_j}$`, R`$\frac{\partial L}{\partial z_c} = -1 + \frac{e^{z_c}}{\sum_j e^{z_j}}$`, R`$\frac{\partial L}{\partial z_c} = p_c - 1$`], 'Simplify the log before taking the derivative.', R`The log of a fraction splits into two terms. The second term has a derivative that is softmax again, which gives $p_c - 1$, or prediction minus target.`)),
  s('init.1', 1, mc('Why should you not start all weights of a hidden layer at the same value?', [['All units would get the same gradient and stay copies of each other'], ['The loss would be negative', 'concept'], ['The forward pass would fail', 'concept'], ['The learning rate would become 0', 'concept']], 'If two units start the same, what could ever make them different?', 'Equal weights give equal outputs and equal gradients, so the units never become different. Random starting values break this symmetry.')),
  s('init.2', 1, tf('It is common to start biases at 0 even though weights start at random values.', true, 'What already breaks the symmetry between units?', 'Random weights already make the units different, so zero biases are fine.', { tag: 'concept' })),
  g('init.3', 2, r => {
    const n = r.pick([4, 25, 100, 400, 16]), k = Math.sqrt(n)
    return num(R`A linear unit adds ${n} independent terms $w_i x_i$. Each input has mean 0 and variance 1, and each weight has mean 0 and variance $\sigma^2$. Which $\sigma$ makes the output variance equal to 1?`, 1 / k, 'Output variance is the number of terms times the weight variance. Then take a root.', R`$${n}\sigma^2 = 1$ gives $\sigma = \frac{1}{\sqrt{${n}}} = ${N(1 / k)}$. More inputs need smaller weights.`, { p: { n }, wrong: [[1 / n, 'early'], [k, 'reverse']] })
  }),
  g('init.4', 2, r => {
    const n = r.pick([8, 50, 200, 32, 128, 2, 18])
    return mc(R`He initialization uses weight variance $\frac{2}{n}$, where $n$ is the number of inputs. What is the standard deviation for $n = ${n}$?`, nopts(Math.sqrt(2 / n), [[2 / n, 'early'], [Math.sqrt(2 / n) / 2, 'half'], [1 / n, 'half'], [4 / (n * n), 'square']]), 'Go from variance to standard deviation.', R`The variance is $\frac{2}{${n}}${N(2 / n) === `\\frac{2}{${n}}` ? '' : ` = ${N(2 / n)}`}$, and its square root is $${N(Math.sqrt(2 / n))}$. Stopping at the variance is a common slip.`, { p: { n } })
  }),
  s('init.5', 3, mc(R`He initialization (variance $\frac{2}{n}$ for $n$ inputs) has an extra factor of 2 compared with the basic rule $\frac{1}{n}$. Why?`, [['ReLU sets about half of its inputs to 0, which halves the signal'], ['ReLU doubles its inputs', 'reverse'], ['There are two passes, forward and backward', 'concept'], ['Every layer has weights and biases', 'concept']], 'What does ReLU do to a value that is equally likely to be positive or negative?', 'For symmetric inputs, ReLU keeps half of the average squared size. Doubling the weight variance makes up for it, so the signal keeps its size through many layers.')),
  g('init.6', 3, r => {
    const a = r.pick([2, 3, 0.5]), k = a === 3 ? r.int(2, 4) : r.int(3, 5), v = a ** k
    return num(R`Each layer of a deep linear network multiplies the size of the signal by about $${a}$ because of its initialization. By what factor has it changed after ${k} layers?`, v, 'The same factor applies again at each layer.', R`$${a}^${k} = ${N(v)}$. ${a > 1 ? 'Weights that start too large make signals and gradients explode.' : 'Weights that start too small make signals and gradients vanish.'}`, { p: { a, k }, wrong: [[a * k, 'exp'], [a ** (k - 1), 'index']] })
  }),

  // ---------------- normdrop ----------------
  g('bn.1', 1, r => {
    const m = r.int(-3, 6), sd = r.int(1, 4), z = r.pick([-2, -1, 1, 2]), x = m + sd * z
    return num(R`Batch norm first normalizes: subtract the batch mean, divide by the batch standard deviation. With mean $${N(m)}$ and standard deviation $${sd}$, what does $${N(x)}$ become?`, z, 'Center first, then scale.', R`$${N(x)} - ${P(m)} = ${N(z * sd)}$, divided by $${sd}$ gives $${N(z)}$.`, { p: { m, sd, x }, wrong: [[z * sd, 'norm'], [-z, 'sign']] })
  }),
  g('bn.2', 2, r => {
    const z = r.pick([-2, -1, 1, 2, 0.5]), ga = r.int(2, 5), be = r.nz(-4, 4), v = ga * z + be
    return num(R`After normalizing, batch norm computes $\gamma \hat{x} + \beta$ with learned scale $\gamma$ and shift $\beta$. For $\hat{x} = ${N(z)}$, $\gamma = ${ga}$ and $\beta = ${N(be)}$, what comes out?`, v, 'Scale, then shift.', R`$${ga} \cdot ${P(z)} ${S(be)} = ${N(v)}$. These two learned numbers let the layer pick any mean and spread it needs.`, { p: { z, ga, be }, wrong: [[ga * z, 'term'], [ga * (z + be), 'order']] })
  }),
  g('bn.3', 3, r => {
    const cc = r.pick([32, 64, 16, 128, 10])
    return num(R`A batch norm layer normalizes ${cc} features (or channels). How many learned parameters does it have?`, 2 * cc, 'There are two learned numbers for each feature.', R`Each feature has a scale and a shift, so $2 \cdot ${cc} = ${2 * cc}$. The running mean and variance are stored too, but they are not trained by gradients.`, { p: { cc }, wrong: [[cc, 'half'], [4 * cc, 'concept']] })
  }),
  s('bn.4', 3, mc('A linear layer is followed directly by batch norm. Why is the bias of the linear layer usually left out?', [['Subtracting the batch mean cancels it'], ['Batch norm cannot handle biases', 'concept'], ['The bias would double the learning rate', 'concept'], ['The bias is needed only in eval mode', 'mode']], 'What happens to a constant when you subtract the mean?', R`A bias adds the same number to every sample, so the mean moves by the same amount and the difference is unchanged. The learned shift of batch norm does the job instead.`)),
  s('drop.1', 1, mc('What does dropout do during training?', [['Sets random activations to 0'], ['Removes random training samples', 'concept'], ['Deletes weights for good', 'over'], ['Lowers the learning rate', 'concept']], 'It forces the network not to rely on any single unit.', 'Each step uses a different random mask, so units cannot depend too much on each other. This acts as regularization.')),
  g('drop.2', 2, r => {
    const p = r.pick([0.5, 0.2, 0.75, 0.6, 0.8]), x = p === 0.2 ? 4 * r.int(1, 4) : p === 0.6 ? 2 * r.int(1, 5) : r.int(1, 6), v = Math.round(x / (1 - p) * 1e6) / 1e6
    return num(R`PyTorch dropout with $p = ${p}$ drops each value with chance $${p}$ and divides the survivors by $1 - p$. In training mode, an activation of $${x}$ survives. What value comes out?`, v, 'The survivors get larger, to make up for the dropped ones.', R`$\frac{${x}}{1 - ${p}} = \frac{${x}}{${+(1 - p).toFixed(2)}} = ${N(v)}$. This keeps the expected value the same.`, { p: { p, x }, wrong: [[x, 'mode'], [x * (1 - p), 'reverse'], [x / p, 'concept']] })
  }),
  g('drop.3', 3, r => {
    const x = r.int(2, 12), p = r.pick([0.2, 0.5, 0.25, 0.1])
    return num(R`Inverted dropout with drop chance $p = ${p}$ outputs $0$ or $\frac{x}{1 - p}$ for an activation $x = ${x}$. What is the expected output?`, x, 'Weight each outcome by its chance.', R`$p \cdot 0 + (1 - p) \cdot \frac{x}{1 - p} = x = ${x}$. Because the average is unchanged, nothing needs to be rescaled at test time.`, { p: { x, p }, wrong: [[Math.round(x * (1 - p) * 1e6) / 1e6, 'term'], [Math.round(x * p * 1e6) / 1e6, 'concept']] })
  }),
  s('drop.4', 3, mc('A model with strong dropout shows higher training loss than validation loss. What is the most likely reason?', [['Dropout is active for the training loss and off for the validation loss'], ['The validation set is part of the training set', 'over'], ['The learning rate is negative', 'concept'], ['Dropout is active only during validation', 'reverse']], 'In which mode is each loss measured?', 'The training loss is measured on a handicapped network with units missing. Validation uses the full network, so it can look better.')),
  s('traineval.1', 1, mc('Which layers behave differently in training and evaluation?', [['Dropout and batch norm'], ['Linear and ReLU', 'mode'], ['Softmax and ReLU', 'mode'], ['Every layer', 'over']], 'Which layers use randomness or statistics of the current batch?', 'Dropout is random only in training. Batch norm uses batch statistics in training and stored running averages in evaluation.')),
  s('traineval.2', 2, mc('In evaluation mode, which mean and variance does batch norm use?', [['Running averages collected during training'], ['The mean and variance of the test batch', 'mode'], ['Always mean 0 and variance 1', 'concept'], ['The mean and variance of the test set labels', 'concept']], 'Should the prediction for one sample depend on the others in its batch?', 'Running averages make each prediction depend only on its own input, and they work even for a single sample.')),
  g('traineval.3', 3, r => {
    const p = r.pick([0.2, 0.3, 0.5, 0.4]), x = [r.int(1, 9), r.int(1, 9), r.int(1, 9)], f = (k: number) => `$${V(x.map(t => String(+(t * k).toFixed(2))))}$`
    return mc(R`A dropout layer with $p = ${p}$ is in evaluation mode. The input is $${V(x)}$. What is the output in PyTorch?`, topts(f(1), [[f(1 - p), 'concept'], [`$${V([0, x[1], x[2]])}$`, 'mode'], [f(1 / (1 - p)), 'mode']]), 'Is there anything random or anything to fix up in this mode?', R`Dropout does nothing in evaluation mode. The scaling by $\frac{1}{1 - p}$ already happened during training, so no correction is needed.`, { p: { p, x } })
  }),
  s('traineval.4', 3, mc('You forget to switch a model with batch norm to evaluation mode, and predict one sample at a time (a batch of 1 image). What goes wrong?', [['The statistics come from that single sample, so outputs are distorted'], ['The model trains its weights on the test sample', 'grad'], ['Nothing, batch norm ignores the batch size', 'concept'], ['The output has the wrong number of classes', 'concept']], 'Where do the mean and variance come from in training mode?', 'In training mode batch norm normalizes with the current batch, here one image. It also keeps changing the running averages. Weights do not change without an optimizer step.')),
]

export const examples: Record<string, Example> = {
  mlps: { q: 'Count the parameters of an MLP with 3 inputs, 4 hidden units and 2 outputs.', steps: [R`Hidden layer: $3 \cdot 4 = 12$ weights and $4$ biases, so $16$.`, R`Output layer: $4 \cdot 2 = 8$ weights and $2$ biases, so $10$.`, R`Total: $26$.`] },
  relu: { q: R`Find $\text{ReLU}(2x - 6)$ and its slope at $x = 5$ and at $x = 1$.`, steps: [R`At $x = 5$: the input is $4$, so the output is $4$ and the slope is $2$.`, R`At $x = 1$: the input is $-4$, so the output is $0$ and the slope is $0$.`, 'ReLU either passes everything or blocks everything.'] },
  sigmoid: { q: R`Find $\sigma(\ln 7)$ and the slope there, where $\sigma$ is the sigmoid.`, steps: [R`$e^{-\ln 7} = \frac{1}{7}$.`, R`$\sigma = 1$ divided by $1 + \frac{1}{7}$, which is $\frac{7}{8}$.`, R`Slope: $\frac{7}{8} \cdot \frac{1}{8} = \frac{7}{64}$.`] },
  tanh: { q: R`$\tanh$ outputs $\frac{3}{10}$ at some input. What is the slope there?`, steps: [R`The slope is $1 - t^2$ for output $t$.`, R`$t^2 = \frac{9}{100}$.`, R`The slope is $\frac{91}{100}$.`] },
  softmax: { q: R`Find softmax of $${V([R`\ln 6`, R`\ln 2`, '0'])}$.`, steps: [R`Exponentials: $6, 2, 1$.`, R`Sum: $9$.`, R`Probabilities: $${V([2 / 3, 2 / 9, 1 / 9])}$.`] },
  fwd: { q: R`$h = \text{ReLU}(${V([1, -2])} \cdot x + 1)$ and $y = 3h - 2$. Find $y$ at $x = ${V([4, 1])}$.`, steps: [R`Inside: $4 - 2 + 1 = 3$.`, R`ReLU keeps it: $h = 3$.`, R`Output: $9 - 2 = 7$.`] },
  bp: { q: R`$L = (vwx - y)^2$ with $x = 1$, $w = 2$, $v = 3$, target $y = 5$. Find $\frac{\partial L}{\partial w}$.`, steps: [R`Prediction $6$, error $1$.`, R`Slope at the output: $2 \cdot 1 = 2$.`, R`Multiply back through $v$ and $x$: $2 \cdot 3 \cdot 1 = 6$.`] },
  smce: { q: R`Softmax gives $${V(['0.8', '0.2'])}$ and the true class is number 2. Find the gradient with respect to the logits.`, steps: [R`Target: $${V([0, 1])}$.`, R`Prediction minus target: $${V(['0.8', '-0.8'])}$.`, 'Gradient descent lowers the first logit and raises the second.'] },
  init: { q: 'A ReLU layer has 72 inputs. Find the He standard deviation.', steps: [R`Variance: $\frac{2}{72} = \frac{1}{36}$.`, R`Standard deviation: $\sqrt{\frac{1}{36}} = \frac{1}{6}$.`, 'This keeps the signal size steady from layer to layer.'] },
  bn: { q: R`A batch has values $1, 3$. Apply batch norm with $\gamma = 2$ and $\beta = 1$ (scale and shift).`, steps: [R`Mean $2$, standard deviation $1$.`, R`Normalized: $-1$ and $1$.`, R`Scale and shift: $-1$ and $3$.`] },
  drop: { q: R`Dropout with $p = 0.9$ in training mode gets the value $1$. What can come out?`, steps: [R`With chance $0.9$ it becomes $0$.`, R`With chance $0.1$ it becomes $\frac{1}{0.1} = 10$.`, R`The average is $0.1 \cdot 10 = 1$, the same as before.`] },
  traineval: { q: 'A model has a linear layer, batch norm, ReLU and dropout. What changes when you switch to evaluation?', steps: ['Linear and ReLU work the same way.', 'Batch norm switches from batch statistics to running averages.', 'Dropout stops dropping and passes values through.'] },
}
