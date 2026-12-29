import { g, s, mc, num, spot, ord, N, P, S, V, M, nopts, topts, sum, type Example, type Item } from './dsl'
const R = String.raw
const r6 = (x: number) => Math.round(x * 1e6) / 1e6

export const items: Item[] = [
  // ---------------- training ----------------
  s('loop.1', 1, ord('Put one training step in the usual order.', ['opt.zero_grad()', 'out = model(xb)', 'loss = loss_fn(out, yb)', 'loss.backward()', 'opt.step()'], 'You cannot compute gradients before there is a loss, and old gradients must go first.', 'Clear old gradients, predict, measure the loss, compute new gradients, then update the weights.')),
  s('loop.2', 2, mc('What is the bug in this training loop?', [['Gradients are never reset, so they pile up'], ['The loss is computed too early', 'order'], ['step() must come before backward()', 'order'], ['The model is called twice', 'concept']], 'Which usual line is missing?', 'backward() adds to the stored gradients. Without opt.zero_grad(), each step uses the sum of all past gradients.', { code: 'for xb, yb in dl:\n    out = model(xb)\n    loss = loss_fn(out, yb)\n    loss.backward()\n    opt.step()' })),
  s('loop.3', 3, mc('What is wrong with this loop?', [['The gradients are erased before they are used'], ['The gradients pile up between batches', 'grad'], ['The loss should come after step()', 'order'], ['Nothing is wrong', 'concept']], 'What is stored in the gradients at the moment of the update?', 'zero_grad() runs between backward() and step(), so step() has no gradient to use and the weights do not learn. Move it to the start.', { code: 'for xb, yb in dl:\n    loss = loss_fn(model(xb), yb)\n    loss.backward()\n    opt.zero_grad()\n    opt.step()' })),
  g('loop.4', 3, r => {
    const e = r.int(2, 10), b = r.pick([10, 20, 50]), k = r.int(4, 12), n = b * k
    return num(`You train for ${e} epochs on ${n} samples with batch size ${b}. How many times does opt.step() run?`, e * k, 'Find the number of batches in one epoch first.', R`One epoch has $${k}$ batches, and each batch gives one step: $${e} \cdot ${k} = ${e * k}$.`, { p: { e, n, b }, wrong: [[k, 'early'], [e * n, 'concept'], [e, 'concept']] })
  }),
  s('tmode.1', 1, mc('What does model.eval() do?', [['Switches layers such as dropout and batch norm to evaluation behavior'], ['Turns off gradient tracking', 'mode'], ['Computes the accuracy', 'api'], ['Freezes all the weights', 'concept']], 'It sets a flag that some layers check.', 'It only changes how certain layers behave. Gradients are still tracked unless you also use torch.no_grad().')),
  s('tmode.2', 2, mc('You validate after every epoch with model.eval(). What must you do before the next training epoch?', [['Call model.train()'], ['Call model.eval() again', 'mode'], ['Create a new model', 'concept'], ['Nothing, it switches back by itself', 'mode']], 'Is the flag reset automatically?', 'The mode stays until you change it. Without model.train(), dropout stays off and batch norm keeps using frozen averages for the rest of training.')),
  g('tmode.3', 3, r => {
    const p = r.pick([0.5, 0.2, 0.75]), ev = r.bool(), v = r6(1 / (1 - p))
    return mc(`Which values can appear in the printed output?`, ev ? [['Only 1'], [`Only 0 and ${v}`, 'mode'], ['Only 0 and 1', 'concept'], [`Only ${r6(1 - p)}`, 'concept']] : [[`Only 0 and ${v}`], ['Only 0 and 1', 'concept'], ['Only 1', 'mode'], [`Only 0 and ${r6(1 - p)}`, 'reverse']], 'Which mode is the layer in? In training mode the survivors are rescaled.', ev ? 'In eval mode dropout passes everything through unchanged.' : R`In training mode each value is dropped with chance ${p}. Survivors are divided by $1 - ${p}$, so $1$ becomes $${v}$.`, { p: { p, ev }, code: `d = nn.Dropout(${p})\nd.${ev ? 'eval' : 'train'}()\nprint(d(torch.ones(100)))` })
  }),
  s('tmode.4', 3, mc('A model contains only linear layers and ReLU. Does it matter if you forget model.eval() at test time?', [['No, those layers behave the same in both modes'], ['Yes, the weights would change', 'grad'], ['Yes, ReLU is random in training mode', 'concept'], ['Yes, the output shape would change', 'concept']], 'Which layers actually look at the training flag?', 'Linear and ReLU ignore the mode. Calling eval() is still a good habit, since someone may add dropout or batch norm later.')),
  s('nograd.1', 1, mc('Why wrap validation code in torch.no_grad()?', [['It saves memory and time by not recording operations'], ['It turns off dropout', 'mode'], ['It resets the gradients to zero', 'grad'], ['It makes the predictions more accurate', 'concept']], 'What does PyTorch normally store so that backward() can work?', 'Without gradients there is no need to keep intermediate values. The predictions themselves are the same.')),
  s('nograd.2', 2, mc('What does this print?', [['False'], ['True', 'concept'], ['None', 'concept'], ['It raises an error', 'concept']], 'Was the operation recorded?', 'Results created inside no_grad() are not connected to the graph, so y does not require a gradient, even though x does.', { code: 'x = torch.ones(2, requires_grad=True)\nwith torch.no_grad():\n    y = x * 3\nprint(y.requires_grad)' })),
  s('nograd.3', 3, mc('Which code is the best way to compute validation loss?', [['model.eval() together with torch.no_grad()'], ['Only torch.no_grad()', 'mode'], ['Only model.eval()', 'mode'], ['model.train() together with torch.no_grad()', 'mode']], 'One handles layer behavior and the other handles gradient recording. Do they overlap?', 'eval() fixes dropout and batch norm. no_grad() saves memory and time. They do different jobs, so use both.')),
  s('nograd.4', 3, mc('A manual update is written as below, without no_grad(). What happens?', [['PyTorch raises an error about changing a leaf tensor in place'], ['The update works as usual', 'concept'], ['w.grad is doubled', 'grad'], ['w becomes an integer', 'concept']], 'The weight is tracked by autograd. Is it allowed to change in place?', 'Autograd protects tracked tensors from in place changes. Put the update inside torch.no_grad(), which is what optimizers do for you.', { code: 'w = torch.ones(2, requires_grad=True)\n(w ** 2).sum().backward()\nw -= 0.1 * w.grad' })),

  // ---------------- optimizers ----------------
  s('sgd.1', 1, mc('What makes stochastic gradient descent (SGD) stochastic?', [['It uses a random batch instead of the whole dataset for each step'], ['It uses a random learning rate', 'concept'], ['It updates random weights only', 'concept'], ['It starts from zero weights', 'concept']], 'Where does the gradient estimate come from?', 'A batch gives a noisy but cheap estimate of the full gradient. On average it points the right way.')),
  g('sgd.2', 2, r => {
    const w = r.nz(-4, 5), gr = r.pick([-10, -5, 5, 10, 20]), h = r.pick([0.1, 0.2]), v = r6(w - h * gr)
    return num(R`Plain SGD: $w = ${N(w)}$, the gradient is $${gr}$ and the learning rate is $${h}$. What is $w$ after one step?`, v, 'Multiply the learning rate and the gradient, then step against the gradient.', R`$${N(w)} - ${h} \cdot ${P(gr)} = ${N(v)}$.`, { p: { w, gr, h }, wrong: [[r6(w + h * gr), 'sign'], [w - gr, 'term']] })
  }),
  g('sgd.3', 3, r => {
    const w = r.pick([1, 2, -1, -2, 3]), wd = r.pick([0.5, 1, 2]), gr = r.nz(-4, 4), h = 0.5, v = w - h * (gr + wd * w)
    return num(R`SGD with weight decay uses $g + \lambda w$ in place of the gradient $g$, where $\lambda$ is the decay strength. With $w = ${N(w)}$, $g = ${N(gr)}$, $\lambda = ${wd}$ and learning rate $0.5$, what is the new $w$?`, v, 'Build the adjusted gradient first, then take a normal step.', R`Adjusted gradient: $${N(gr)} ${S(wd * w)} = ${N(gr + wd * w)}$. Step: $${N(w)} - 0.5 \cdot ${P(gr + wd * w)} = ${N(v)}$. The extra part always pulls $w$ toward $0$.`, { p: { w, wd, gr }, wrong: [[w - h * gr, 'term'], [w + h * (gr + wd * w), 'sign'], [w - h * (gr - wd * w), 'sign']] })
  }),
  g('sgd.4', 3, r => {
    const k = r.pick([4, 9, 16, 25, 100]), v = r.pick([1, 2, 3, 6, 10])
    return num(R`The gradient noise from a batch has standard deviation $${v}$. You make the batch $${k}$ times larger. What is the new standard deviation?`, v / Math.sqrt(k), 'The variance falls with batch size. What does the standard deviation do?', R`The variance is divided by $${k}$, so the standard deviation is divided by $\sqrt{${k}} = ${Math.sqrt(k)}$, giving $${N(v / Math.sqrt(k))}$. Larger batches cost more than they gain in precision.`, { p: { k, v }, wrong: [[v / k, 'square'], [v * Math.sqrt(k), 'reverse']] })
  }),
  s('momentum.1', 1, mc('What does momentum add to SGD?', [['A running combination of past gradients'], ['A larger batch', 'concept'], ['A separate learning rate for each weight', 'concept'], ['Random noise', 'concept']], 'Think of a ball rolling down a hill.', 'Past gradients build up speed in directions that stay the same, and cancel out in directions that keep flipping.')),
  g('momentum.2', 2, r => {
    const v0 = r.nz(-6, 6) * 2, gr = r.nz(-5, 5), v = v0 / 2 + gr
    return num(R`Momentum updates the velocity as $v \leftarrow \beta v + g$, with gradient $g$. With $\beta = 0.5$, old velocity $${N(v0)}$ and $g = ${N(gr)}$, what is the new velocity?`, v, 'Shrink the old velocity, then add the new gradient.', R`$0.5 \cdot ${P(v0)} ${S(gr)} = ${N(v)}$. The weights then move by $-\eta v$, with learning rate $\eta$.`, { p: { v0, gr }, wrong: [[v0 + gr, 'term'], [(v0 + gr) / 2, 'order'], [v0 / 2 - gr, 'sign']] })
  }),
  g('momentum.3', 3, r => {
    const b = r.pick([0.5, 0.9, 0.8, 0.75]), gr = r.pick([1, 2, -1, 3])
    return num(R`With $v \leftarrow \beta v + g$ and a constant gradient $g = ${N(gr)}$, the velocity $v$ settles at a fixed value. What is it for $\beta = ${b}$?`, r6(gr / (1 - b)), 'At the fixed value, the update no longer changes v. Write that as an equation.', R`$v = ${b}v ${S(gr)}$ gives $${r6(1 - b)}v = ${N(gr)}$, so $v = ${N(r6(gr / (1 - b)))}$. Momentum speeds up steady directions by a factor of $\frac{1}{1 - \beta}$.`, { p: { b, gr }, wrong: [[gr, 'concept'], [r6(gr / b), 'formula'], [r6(gr * (1 + b)), 'early']] })
  }),
  s('momentum.4', 3, mc('The loss surface is a long narrow valley. How does momentum help?', [['Steps across the valley cancel out, steps along it add up'], ['It makes the valley round', 'concept'], ['It stops the training early', 'concept'], ['It removes the need for a learning rate', 'over']], 'Which part of the gradient keeps flipping its sign?', 'Across the valley the gradient switches sign each step, so the running sum stays small. Along the valley the sign stays the same, so speed builds up.')),
  s('adam.1', 1, mc('Adam keeps two running averages for each weight. What are they?', [['One of the gradients and one of the squared gradients'], ['One of the weights and one of the losses', 'concept'], ['One of the gradients and one of the learning rates', 'concept'], ['Two of the gradients from two batches', 'concept']], 'One gives direction. The other measures typical size.', 'The first average acts like momentum. The second is used to scale the step, so each weight gets its own effective step size.')),
  g('adam.2', 2, r => {
    const gr = r.nz(-9, 9) * r.pick([1, 10, 100]), h = r.pick([0.1, 0.01, 0.001])
    return num(R`On its very first step, Adam moves a weight by $-\eta \frac{\hat{m}}{\sqrt{\hat{v}}}$. After bias correction $\hat{m} = g$ and $\hat{v} = g^2$ for the gradient $g$. With $\eta = ${h}$ and $g = ${N(gr)}$, what is the change in the weight? (Ignore the tiny $\epsilon$.)`, gr > 0 ? -h : h, 'Simplify the fraction. What is left of the gradient?', R`$\frac{g}{\sqrt{g^2}}$ is only the sign of $g$, here $${gr > 0 ? 1 : -1}$. So the change is $${gr > 0 ? -h : h}$, no matter how large the gradient is.`, { p: { gr, h }, wrong: [[gr > 0 ? h : -h, 'sign'], [r6(-h * gr), 'concept']] })
  }),
  g('adam.3', 3, r => {
    const b = r.pick([0.9, 0.5, 0.8]), gr = r.pick([10, 20, -10, 30, 5]), m = r6((1 - b) * gr)
    return num(R`Adam averages gradients with $m \leftarrow \beta_1 m + (1 - \beta_1) g$, starting at $m = 0$. After the first gradient $g = ${gr}$ with $\beta_1 = ${b}$, it divides by $1 - \beta_1$. What is the corrected value?`, gr, 'Compute the first average. Then see what the division does.', R`$m = ${r6(1 - b)} \cdot ${P(gr)} = ${N(m)}$, which is too small because it started at $0$. Dividing by $${r6(1 - b)}$ gives back $${gr}$. That is bias correction.`, { p: { b, gr }, wrong: [[m, 'early'], [r6(b * gr), 'formula']] })
  }),
  s('adam.4', 3, mc('Two weights always get gradients of size 100 and 0.01. How do their Adam step sizes compare?', [['They are about the same'], ['The first is 10000 times larger', 'concept'], ['The second is 10000 times larger', 'reverse'], ['Both are zero', 'concept']], 'Each step is divided by the typical size of that gradient.', 'Adam divides by the root of the average squared gradient, which cancels the scale. Plain SGD would move the first weight 10000 times more.')),

  // ---------------- conv ----------------
  g('convop.1', 1, r => {
    const x = [r.int(0, 5), r.int(0, 5), r.int(0, 5), r.int(0, 5)], k = r.pick([[1, 1], [1, -1], [-1, 1], [2, 1], [1, 2]]), y = [0, 1, 2].map(i => x[i] * k[0] + x[i + 1] * k[1]), f = (a: number[]) => `$${V(a)}$`
    return mc(R`Slide the kernel $${V(k)}$ over $${V(x)}$ with stride 1 and no padding, multiplying and adding without flipping. What is the output?`, topts(f(y), [[f([0, 1, 2].map(i => x[i] * k[1] + x[i + 1] * k[0])), 'reverse'], [f(y.slice(0, 2)), 'index'], [f(y.map(t => -t || 0)), 'sign']], [[f([y[0] + 1, y[1], y[2]]), 'arith'], [f([y[0], y[1] + 1, y[2]]), 'arith'], [f([y[0], y[1], y[2] + 1]), 'arith']]), 'Take each pair of neighbors and dot it with the kernel.', R`The three windows give $${y.map(N).join(', ')}$. Deep learning libraries do not flip the kernel, and they still call it convolution.`, { p: { x, k } })
  }),
  g('convop.2', 2, r => {
    const e = () => r.int(0, 4), A = [[e(), e()], [e(), e()]], K = [[r.nz(-2, 2), r.nz(-2, 2)], [r.nz(-2, 2), r.nz(-2, 2)]], v = sum([0, 1].flatMap(i => [0, 1].map(j => A[i][j] * K[i][j])))
    return num(R`A $2 \times 2$ image patch is $${M(A)}$ and the kernel is $${M(K)}$. What single number does the convolution give here?`, v, 'Multiply matching positions and add everything. This is not a matrix product.', R`$${A.flatMap((w, i) => w.map((a, j) => `${a} \\cdot ${P(K[i][j])}`)).join(' + ')} = ${N(v)}$. It measures how well the patch matches the pattern in the kernel.`, { p: { A, K }, wrong: [[sum([0, 1].flatMap(i => [0, 1].map(j => A[i][j] * Math.abs(K[i][j])))), 'sign'], [A[0][0] * K[0][0] + A[0][1] * K[1][0], 'op']] })
  }),
  s('convop.3', 3, mc('You shift the input image by 3 pixels to the right. What happens to the output of a convolution with stride 1 (away from the edges)?', [['It shifts by 3 pixels to the right too'], ['It does not change at all', 'concept'], ['It becomes zero', 'concept'], ['It shifts to the left', 'reverse']], 'The same kernel is used at every position.', 'Because weights are shared across positions, a moved pattern gives the same response in a moved place. This is called translation equivariance. Not changing at all would be invariance.')),
  g('convop.4', 3, r => {
    const n = r.pick([10, 20, 32]), k = r.pick([3, 5])
    return mc(R`A $${n} \times ${n}$ image goes to an output with $${n}^2$ values. How many weights does one $${k} \times ${k}$ kernel need, compared with a fully connected layer (ignoring biases)?`, [[R`$${k * k}$ instead of $${n * n} \cdot ${n * n}$`], [R`$${k * k}$ instead of $${n * n}$`, 'term'], [R`$${n * n}$ instead of $${n * n} \cdot ${n * n}$`, 'concept'], [R`$${k}$ instead of $${n}$`, 'square']], 'A fully connected layer links every input to every output. A kernel is reused everywhere.', R`Weight sharing means one set of $${k * k}$ numbers serves all positions. A fully connected layer needs one weight per input and output pair.`, { p: { n, k } })
  }),
  s('ckern.1', 1, mc(R`Which pattern does the kernel $${M([[-1, 1], [-1, 1]])}$ respond to most strongly?`, [['A vertical edge, dark on the left and bright on the right'], ['A horizontal edge, dark on top and bright below', 'axis'], ['A flat bright area', 'concept'], ['A flat dark area', 'concept']], 'Which direction do the signs change in?', 'It subtracts the left column from the right column. A flat area gives 0, and a jump from left to right gives a large value.')),
  g('ckern.2', 2, r => {
    const cc = r.int(2, 9), k = r.pick([[[-1, 1], [-1, 1]], [[1, -1], [-1, 1]], [[1, 1], [1, 1]], [[-1, -1], [1, 1]], [[1, 0], [0, 1]], [[2, -1], [-1, 1]]]), v = sum(k.flat())
    return num(R`Every pixel of an image has the value $${cc}$. The kernel is $${M(k)}$. What is each output value (no padding)?`, v * cc, 'With equal pixels, only the sum of the kernel entries matters.', R`The kernel entries add to $${v}$, so the output is $${cc} \cdot ${P(v)} = ${N(v * cc)}$. ${v === 0 ? 'Kernels that add to 0 ignore flat areas and respond only to change.' : 'Kernels that do not add to 0 keep some of the brightness.'}`, { p: { cc, k }, wrong: [[4 * cc, 'sign'], [cc, 'concept']] })
  }),
  g('ckern.3', 3, r => {
    const n = r.int(2, 4)
    return num(R`You stack ${n} convolution layers with $3 \times 3$ kernels and stride 1. One output value depends on a square patch of the input. How wide is that patch?`, 2 * n + 1, 'Each extra layer lets you see one more pixel on every side.', R`The receptive field starts at $3$ and grows by $2$ per layer: $1 + 2 \cdot ${n} = ${2 * n + 1}$. So several small kernels can cover the same area as one large kernel.`, { p: { n }, wrong: [[3 * n, 'op'], [3 ** n, 'exp'], [3, 'concept']] })
  }),
  s('ckern.4', 3, mc(R`Compare two stacked $3 \times 3$ convolutions with one $5 \times 5$ convolution (one channel each, no biases). What is true?`, [[R`Same area seen, but $18$ weights instead of $25$`], [R`Same area seen, and more weights`, 'reverse'], ['The stack sees a smaller area', 'concept'], ['They have the same number of weights', 'concept']], 'Count the weights in each, and find how far the stack can see.', R`Two layers use $9 + 9 = 18$ weights and see $5 \times 5$ pixels. The stack also has room for an extra nonlinearity between the layers.`)),
  s('chan.1', 1, mc('A color image enters a convolution layer. How many channels does the input have, and what are they?', [['3: red, green and blue'], ['1: brightness', 'concept'], ['2: height and width', 'concept'], ['It depends on the image size', 'concept']], 'How many numbers describe one color pixel?', 'Each pixel holds 3 values, one per color. Later layers can have any number of channels, one for each learned kernel.')),
  g('chan.2', 2, r => {
    const i = r.pick([1, 3, 8, 16]), o = r.pick([4, 10, 32, 64]), k = r.pick([3, 5])
    return mc(R`A convolution has ${i} input channel${i > 1 ? 's' : ''}, ${o} output channels and kernel size ${k}. What is the shape of one of its kernels?`, topts(R`$${i} \times ${k} \times ${k}$`, [[R`$${k} \times ${k}$`, 'term'], [R`$${o} \times ${k} \times ${k}$`, 'shape'], [R`$${i} \times ${o}$`, 'concept']]), 'One kernel must look at every input channel at once.', R`Each output channel has its own kernel that covers all ${i} input channel${i > 1 ? 's' : ''}. There are ${o} such kernels.`, { p: { i, o, k } })
  }),
  g('chan.3', 3, r => {
    const x = [r.int(1, 5), r.int(1, 5), r.int(1, 5)], w = [r.nz(-2, 2), r.nz(-2, 2), r.nz(-2, 2)], v = sum(x.map((t, i) => t * w[i]))
    return num(R`A $1 \times 1$ convolution maps 3 channels to 1. At one pixel the channel values are $${V(x)}$ and the kernel weights are $${V(w)}$, with no bias. What is the output there?`, v, 'With a one pixel kernel, only the channels get mixed.', R`It is a dot product across channels: $${N(v)}$. A $1 \times 1$ convolution mixes channels at each pixel without looking at neighbors.`, { p: { x, w }, wrong: [[sum(x), 'term'], [sum(x.map((t, i) => t * Math.abs(w[i]))), 'sign']] })
  }),
  s('chan.4', 3, mc('A convolution layer has 16 input channels and 32 output channels. How is one output channel computed?', [['Each input channel is filtered with its own slice, and the 16 results are added'], ['One input channel is picked and filtered', 'term'], ['The 16 results are multiplied together', 'op'], ['The channels are averaged first, then filtered', 'concept']], 'Think of a kernel with depth 16.', 'A kernel spans all input channels. The sum over channels lets one output channel combine clues, such as an edge in one channel and a color in another.')),

  // ---------------- sizes ----------------
  g('pad.1', 1, r => {
    const n = r.pick([5, 8, 28, 32]), p = r.int(1, 3)
    return num(R`You add padding ${p} on every side of an image that is ${n} pixels wide. How wide is it now?`, n + 2 * p, 'Padding goes on both sides.', R`$${n} + 2 \cdot ${p} = ${n + 2 * p}$. The left and the right side each gain ${p}.`, { p: { n, p }, wrong: [[n + p, 'half'], [n + 4 * p, 'concept']] })
  }),
  g('pad.2', 2, r => {
    const k = r.pick([3, 5, 7, 9])
    return num(R`Which padding keeps the image size unchanged for kernel size ${k} and stride 1?`, (k - 1) / 2, 'Without padding, how many pixels are lost in total? Share them between two sides.', R`The size shrinks by $${k} - 1 = ${k - 1}$, so add $${(k - 1) / 2}$ on each side. This is called same padding.`, { p: { k }, wrong: [[k - 1, 'half'], [k, 'concept'], [1, 'over']] })
  }),
  s('pad.3', 3, mc('Besides keeping the size, why is padding useful?', [['Pixels at the edge get used about as often as the ones in the middle'], ['It adds learned parameters', 'concept'], ['It makes the image sharper', 'concept'], ['It lowers the number of channels', 'concept']], 'How many kernel positions touch a corner pixel without padding?', 'Without padding a corner pixel is seen by only one kernel position, so edge information fades. Padding lets the kernel center sit on edge pixels too.')),
  g('pad.4', 3, r => {
    const n = r.pick([28, 32]), l = r.int(2, 5), k = r.pick([3, 5])
    return num(R`An image of width ${n} goes through ${l} convolutions with kernel size ${k}, stride 1 and no padding. What is the final width?`, n - l * (k - 1), 'How much does one layer remove? Repeat for every layer.', R`Each layer removes $${k - 1}$ pixels, so the width is $${n} - ${l} \cdot ${k - 1} = ${n - l * (k - 1)}$.`, { p: { n, l, k }, wrong: [[n - k + 1, 'early'], [n - l * k, 'index']] })
  }),
  s('stride.1', 1, mc('What does stride 2 mean in a convolution?', [['The kernel moves 2 pixels at a time'], ['The kernel is 2 pixels wide', 'concept'], ['The convolution is applied twice', 'concept'], ['2 pixels are added at the edges', 'concept']], 'Think of the size of a step.', 'The kernel skips every second position, so the output has about half the width and half the height.')),
  g('stride.2', 2, r => {
    const st = r.pick([2, 3]), k = r.pick([2, 3]), m = r.int(3, 7), n = (m - 1) * st + k
    return num(R`An image of width ${n} is convolved with kernel size ${k}, stride ${st} and no padding. What is the output width?`, m, 'How far can the kernel travel, and in steps of what size? Then count the starting position.', R`$\frac{${n} - ${k}}{${st}} + 1 = ${m - 1} + 1 = ${m}$. The plus 1 counts the first position.`, { p: { n, k, st }, wrong: [[m - 1, 'index'], [n - k + 1, 'term']] })
  }),
  g('stride.3', 3, r => {
    const l = r.int(2, 4), n = 2 ** l * r.int(2, 7)
    return num(R`Each layer has stride 2 and padding chosen so that the width is cut exactly in half. An image of width ${n} goes through ${l} of these layers. What is the final width?`, n / 2 ** l, 'Halve once per layer.', R`Dividing by $2^${l} = ${2 ** l}$ gives $${n / 2 ** l}$. Strides multiply across layers, they do not add.`, { p: { n, l }, wrong: [[n / 2, 'early'], [n / (2 * l), 'exp']] })
  }),
  g('stride.4', 3, r => {
    const n = r.pick([6, 8, 10, 12]), k = 3, v = Math.floor((n - k) / 2) + 1
    return num(R`An image of width ${n} is convolved with kernel size 3, stride 2 and no padding. What is the output width in PyTorch?`, v, 'The travel distance is not a multiple of the stride. What happens to the leftover pixel?', R`$\frac{${n} - 3}{2} = ${N((n - 3) / 2)}$, which is rounded down to $${v - 1}$. Then add 1 to get $${v}$. The last pixel is never reached.`, { p: { n }, wrong: [[v + 1, 'arith'], [v - 1, 'index'], [n / 2, 'concept']] })
  }),
  g('pool.1', 1, r => {
    const x = [r.int(-3, 9), r.int(-3, 9), r.int(-3, 9), r.int(-3, 9)], m = r.bool()
    return num(R`What does ${m ? 'max' : 'average'} pooling give for the $2 \times 2$ patch $${M([x.slice(0, 2), x.slice(2)])}$?`, m ? Math.max(...x) : sum(x) / 4, m ? 'Which value survives?' : 'Add all four, then divide.', m ? R`Max pooling keeps the largest value, $${Math.max(...x)}$. It answers whether a feature appears anywhere in the patch.` : R`The values add to $${sum(x)}$, and dividing by $4$ gives $${N(sum(x) / 4)}$.`, { p: { x, m }, wrong: m ? [[sum(x), 'op'], [sum(x) / 4, 'concept']] : [[Math.max(...x), 'concept'], [sum(x), 'norm']] })
  }),
  g('pool.2', 2, r => {
    const cc = r.pick([8, 16, 32]), n = r.pick([14, 28, 32, 10])
    return mc(R`A feature map of shape $${cc} \times ${n} \times ${n}$ (channels, height, width) goes through $2 \times 2$ max pooling with stride 2. What comes out?`, [[R`$${cc} \times ${n / 2} \times ${n / 2}$`], [R`$${cc / 2} \times ${n / 2} \times ${n / 2}$`, 'axis'], [R`$${cc} \times ${n / 2} \times ${n}$`, 'term'], [R`$${cc} \times ${n - 2} \times ${n - 2}$`, 'op']], 'Pooling works on each channel separately.', R`Height and width are halved, and the ${cc} channels stay. Pooling never mixes channels.`, { p: { cc, n } })
  }),
  s('pool.3', 3, mc('How many learned parameters does a max pooling layer have?', [['0'], ['4, one per position in a 2 by 2 window', 'concept'], ['1', 'concept'], ['One per channel', 'concept']], 'Does it have anything to train?', 'It only picks the largest value. During the backward pass, the gradient goes to the position that won, and the others get 0.')),
  g('pool.4', 3, r => {
    const x = [r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4)][0], d = r.nz(-4, 5), i = x.indexOf(Math.max(...x)), f = (a: number[]) => `$${M([a.slice(0, 2), a.slice(2)])}$`, w = [0, 1, 2, 3].map(j => (j === i ? d : 0))
    return mc(R`Max pooling gets the patch $${M([x.slice(0, 2), x.slice(2)])}$. The gradient arriving at its output is $${N(d)}$. What gradient goes back to the patch?`, topts(f(w), [[f([d, d, d, d]), 'concept'], [f([0, 1, 2, 3].map(j => (j === x.indexOf(Math.min(...x)) ? d : 0))), 'reverse'], [f([0, 1, 2, 3].map(j => (j === i ? Math.max(...x) : 0))), 'concept'], [f(x), 'concept']]), 'Which input would change the output if you nudged it?', 'Only the largest entry affects the output, so it gets the whole gradient. The others get 0.', { p: { x, d } })
  }),
  g('outsize.1', 1, r => {
    const n = r.pick([8, 10, 28, 32]), k = r.pick([3, 5])
    return num(R`An image of width ${n} is convolved with kernel size ${k}, stride 1 and no padding. What is the output width?`, n - k + 1, 'In how many positions does the kernel fit?', R`$${n} - ${k} + 1 = ${n - k + 1}$. The kernel can start at pixel 1 up to pixel $${n - k + 1}$.`, { p: { n, k }, wrong: [[n - k, 'index'], [n, 'concept']] })
  }),
  g('outsize.2', 2, r => {
    const k = r.pick([3, 5]), p = r.int(1, 2), n = r.pick([7, 9, 11, 15, 31]), v = Math.floor((n + 2 * p - k) / 2) + 1
    return mc(R`The output width is $\left\lfloor \frac{n + 2p - k}{s} \right\rfloor + 1$ for width $n$, padding $p$, kernel size $k$ and stride $s$. What is it for $n = ${n}$, $p = ${p}$, $k = ${k}$, $s = 2$?`, nopts(v, [[v - 1, 'index'], [Math.floor((n + p - k) / 2) + 1, 'half'], [n + 2 * p - k + 1, 'term'], [Math.floor((n - k) / 2) + 1, 'term']]), 'Do the top first, then divide and round down. One more step follows.', R`The top is $${n} + ${2 * p} - ${k} = ${n + 2 * p - k}$. Half of it is $${v - 1}$, and adding 1 gives $${v}$.`, { p: { n, p, k } })
  }),
  g('outsize.3', 3, r => {
    const n = r.pick([28, 32, 16, 20]), k = r.pick([3, 5]), a = n - k + 1, b = Math.floor(a / 2)
    return num(R`Width ${n} goes through a convolution with kernel size ${k} (stride 1, no padding), then $2 \times 2$ max pooling with stride 2. What is the final width?`, b, 'Handle the two layers in order.', R`After the convolution: $${n} - ${k} + 1 = ${a}$. After pooling: $${a}$ divided by $2$ is $${b}$.`, { p: { n, k }, wrong: [[a, 'early'], [n / 2, 'term'], [n / 2 - k + 1, 'order']] })
  }),
  g('outsize.4', 3, r => {
    const [n, o, k] = r.pick([[32, 30, 3], [28, 24, 5], [10, 8, 3], [12, 6, 7], [20, 16, 5], [9, 3, 7]])
    return num(R`With stride 1 and no padding, an input of width ${n} gives an output of width ${o}. What is the kernel size?`, k, 'Undo the size formula. Be careful with the 1.', R`$${n} - k + 1 = ${o}$ gives $k = ${n} - ${o} + 1 = ${k}$.`, { p: { n, o }, wrong: [[k - 1, 'index'], [k - 2, 'sign']] })
  }),
  g('params.1', 1, r => {
    const o = r.int(2, 10), k = 3
    return num(R`A convolution has 1 input channel, ${o} output channels and $3 \times 3$ kernels, without biases. How many weights does it have?`, k * k * o, 'Count the weights in one kernel, then count the kernels.', R`Each kernel has $9$ weights and there are ${o} kernels: $9 \cdot ${o} = ${9 * o}$.`, { p: { o }, wrong: [[9, 'term'], [3 * o, 'square'], [10 * o, 'bias']] })
  }),
  g('params.2', 2, r => {
    const o = r.pick([4, 6, 8, 10]), k = 3, v = (3 * k * k + 1) * o
    return num(R`A convolution takes an RGB image (3 channels) and has ${o} output channels, $3 \times 3$ kernels and biases. How many parameters does it have?`, v, 'One kernel spans all input channels. Then add one bias per kernel.', R`Each kernel has $3 \cdot 9 = 27$ weights plus $1$ bias, so $28$. With ${o} kernels: $28 \cdot ${o} = ${v}$.`, { p: { o }, wrong: [[27 * o, 'bias'], [10 * o, 'term'], [28, 'early']] })
  }),
  g('params.3', 3, r => {
    const n = r.pick([32, 64, 128]), m = n * 2
    return mc(R`A convolution layer runs on ${n} by ${n} images. You switch to ${m} by ${m} images. How does its number of parameters change?`, [['It stays the same'], ['It doubles', 'concept'], ['It becomes 4 times as large', 'concept'], ['It is cut in half', 'reverse']], 'What does the parameter formula depend on?', 'The count depends on kernel size and channels, not on image size. The number of multiplications does grow, and a fully connected layer after it would need more weights.', { p: { n } })
  }),
  g('params.4', 3, r => {
    const i = r.pick([10, 20, 4]), o = r.pick([5, 10, 20]), k = r.pick([2, 3, 4, 5])
    return num(R`Both layers have ${i} input channels and ${o} output channels, without biases. How many times more weights does a $${k} \times ${k}$ convolution have than a $1 \times 1$ convolution?`, k * k, 'Channels are the same in both, so compare one kernel slice.', R`$${i} \cdot ${o} \cdot ${k * k}$ compared with $${i} \cdot ${o} \cdot 1$. The ratio is $${k * k}$, whatever the channels are.`, { p: { i, o, k }, wrong: [[k, 'square'], [k * k * i, 'concept']] })
  }),

  // ---------------- cnntorch ----------------
  s('cnnpt.1', 1, mc('What order of dimensions does nn.Conv2d expect for a batch of images?', [['Batch, channels, height, width'], ['Batch, height, width, channels', 'order'], ['Channels, batch, height, width', 'order'], ['Height, width, channels, batch', 'order']], 'Channels come early in PyTorch.', 'PyTorch uses (N, C, H, W). Image files are often stored as height, width, channels, so you may need permute.')),
  g('cnnpt.2', 1, r => {
    const i = r.pick([1, 3]), o = r.pick([8, 16, 32]), k = r.pick([3, 5]), o2 = o * 2
    return num('Which number should replace A so that this model works?', o, 'What does the first layer hand to the second one?', `The first layer outputs ${o} channels, so the next layer must accept ${o} input channels. ReLU does not change the shape.`, { p: { i, o, k }, wrong: [[i, 'shape'], [o2, 'shape']], code: `nn.Sequential(\n    nn.Conv2d(${i}, ${o}, ${k}),\n    nn.ReLU(),\n    nn.Conv2d(A, ${o2}, ${k}),\n)` })
  }),
  g('cnnpt.3', 2, r => {
    const i = r.pick([1, 3]), o = r.pick([2, 4, 5, 10]), v = (i * 9 + 1) * o
    return num(`How many parameters does nn.Conv2d(${i}, ${o}, 3) have?`, v, 'Weights per kernel, plus a bias, times the number of kernels.', R`Each of the ${o} kernels has $${i} \cdot 9 = ${i * 9}$ weights and $1$ bias. Total: $${i * 9 + 1} \cdot ${o} = ${v}$. Biases are on by default.`, { p: { i, o }, wrong: [[i * 9 * o, 'bias'], [i * 9 + 1, 'early'], [(9 + 1) * o, 'term']] })
  }),
  s('cnnpt.4', 2, mc('This image has shape (28, 28). Why does the call fail, and what fixes it?', [['The channel dimension is missing, add it with unsqueeze'], ['The image is too small, resize it', 'concept'], ['The kernel must be even', 'concept'], ['The image must be flattened first', 'concept']], 'Count the dimensions that a convolution expects.', 'Conv2d needs channels, height and width, usually with a batch dimension in front. x.unsqueeze(0).unsqueeze(0) gives (1, 1, 28, 28).', { code: 'conv = nn.Conv2d(1, 8, 3)\nx = torch.randn(28, 28)\nout = conv(x)' })),
  s('cnnpt.5', 3, mc('Training this model with nn.CrossEntropyLoss works poorly. What should be removed?', [['nn.Softmax, since the loss already applies it'], ['nn.Flatten, since the loss needs images', 'concept'], ['nn.ReLU, since the loss needs negatives', 'concept'], ['nn.Conv2d, since it has no weights', 'concept']], 'What does this loss function expect: probabilities or raw scores?', 'CrossEntropyLoss takes raw logits and applies log softmax inside. Applying softmax twice squeezes the outputs together and weakens the gradients.', { code: 'nn.Sequential(\n    nn.Conv2d(1, 8, 3),\n    nn.ReLU(),\n    nn.Flatten(),\n    nn.Linear(8 * 26 * 26, 10),\n    nn.Softmax(dim=1),\n)' })),
  g('cnnpt.6', 3, r => {
    const cc = r.pick([4, 8, 10]), n = r.pick([4, 5, 7]), o = r.pick([2, 3, 10])
    return num(`Before the last layer, the feature map of each image has shape (${cc}, ${n}, ${n}). Which number should replace A in nn.Sequential(nn.Flatten(), nn.Linear(A, ${o}))?`, cc * n * n, 'Flatten keeps the batch dimension and joins all the others.', R`$${cc} \cdot ${n} \cdot ${n} = ${cc * n * n}$ numbers per image. Global average pooling would shrink this to just $${cc}$.`, { p: { cc, n, o }, wrong: [[n * n, 'term'], [cc * n, 'term'], [cc, 'concept']] })
  }),
  g('trace.1', 1, r => {
    const b = r.pick([4, 8, 16, 64]), i = r.pick([1, 3]), o = r.pick([6, 12, 20]), n = r.pick([28, 32, 10])
    return mc(`What is the output shape of nn.Conv2d(${i}, ${o}, 3, padding=1) for an input of shape (${b}, ${i}, ${n}, ${n})?`, [[`(${b}, ${o}, ${n}, ${n})`], [`(${b}, ${o}, ${n - 2}, ${n - 2})`, 'term'], [`(${b}, ${i}, ${n}, ${n})`, 'concept'], [`(${b}, ${o}, ${n + 2}, ${n + 2})`, 'sign']], 'What does this padding do for a kernel of size 3? Which dimension follows the number of kernels?', `Padding 1 makes up for the 2 pixels a size 3 kernel removes, so the size stays ${n}. The channels become ${o}.`, { p: { b, i, o, n } })
  }),
  s('trace.2', 1, mc('What does nn.Flatten() do to a tensor of shape (32, 16, 5, 5)?', [['It becomes (32, 400)'], ['It becomes (12800,)', 'shape'], ['It becomes (32, 16, 25)', 'early'], ['It becomes (400, 32)', 'order']], 'The batch dimension is kept.', R`Everything after the first dimension is joined: $16 \cdot 5 \cdot 5 = 400$. The batch of 32 stays, so each image has its own row.`)),
  g('trace.3', 2, r => {
    const o = r.pick([8, 16]), n = r.pick([28, 32]), k = r.pick([3, 5]), a = (n - k + 1) / 2, i = r.pick([1, 3])
    return mc(`An image batch of shape (N, ${i}, ${n}, ${n}) goes through this code. What is the output shape?`, topts(`(N, ${o}, ${a}, ${a})`, [[`(N, ${o}, ${n - k + 1}, ${n - k + 1})`, 'early'], [`(N, ${i}, ${a}, ${a})`, 'concept'], [`(N, ${o}, ${n / 2}, ${n / 2})`, 'term']]), 'Trace one layer at a time: the convolution, then the pooling.', R`Convolution: $${n} - ${k} + 1 = ${n - k + 1}$, with ${o} channels. Pooling halves the size: $${a}$.`, { p: { i, o, n, k }, code: `nn.Sequential(\n    nn.Conv2d(${i}, ${o}, ${k}),\n    nn.ReLU(),\n    nn.MaxPool2d(2),\n)` })
  }),
  g('trace.4', 2, r => {
    const n = r.pick([32, 64, 16, 24]), l = r.int(2, 3), v = n / 2 ** l
    return num(`A CNN has ${l} blocks. Each block is a size 3 convolution with padding 1, followed by MaxPool2d(2). The input is ${n} pixels wide. How wide is the final feature map?`, v, 'Which part of a block changes the width?', R`The convolutions keep the width. Each pooling halves it, so $${n}$ becomes $${v}$ after ${l} blocks.`, { p: { n, l }, wrong: [[n, 'concept'], [n / 2, 'early'], [n - 2 * l, 'op']] })
  }),
  g('trace.5', 3, r => {
    const n = r.pick([16, 32, 8]), o = r.pick([4, 8, 10]), m = n / 4, v = o * m * m
    return num('The input has shape (N, 1, ' + n + ', ' + n + '). Which number should replace A?', v, 'Trace the width through both pooling layers. Then count all values per image.', R`The padded convolutions keep the width, and two poolings turn $${n}$ into $${m}$. Then $${o} \cdot ${m} \cdot ${m} = ${v}$.`, { p: { n, o }, wrong: [[m * m, 'term'], [o * n * n, 'term'], [o * m, 'term'], [o * (n / 2) ** 2, 'early']], code: `nn.Sequential(\n    nn.Conv2d(1, 4, 3, padding=1),\n    nn.MaxPool2d(2),\n    nn.Conv2d(4, ${o}, 3, padding=1),\n    nn.MaxPool2d(2),\n    nn.Flatten(),\n    nn.Linear(A, 2),\n)` })
  }),
  s('trace.6', 3, spot('The input to a CNN has shape (N, 3, 32, 32). Tap the first wrong line of this shape trace.', ['Conv2d(3, 16, 5) gives (N, 16, 28, 28)', 'MaxPool2d(2) gives (N, 16, 14, 14)', 'Conv2d(16, 32, 3) gives (N, 32, 14, 14)', 'Flatten gives (N, 6272)'], 2, 'Check whether padding was used.', R`With kernel size 3 and no padding, the width drops from $14$ to $12$. The shape is (N, 32, 12, 12), and flattening gives $4608$ values.`, { tag: 'term' })),
]

export const examples: Record<string, Example> = {
  loop: { q: 'What does each line of a training step do?', code: 'opt.zero_grad()\nloss = loss_fn(model(xb), yb)\nloss.backward()\nopt.step()', steps: ['zero_grad clears gradients from the last batch.', 'The second line predicts and measures the loss. backward computes new gradients.', 'step uses the gradients to change the weights.'] },
  tmode: { q: 'A model has dropout with p = 0.5. Predict the same input twice in each mode. What do you see?', steps: ['In training mode the two outputs usually differ, since different units are dropped.', 'In evaluation mode the two outputs are the same.', 'So call model.eval() before you make real predictions.'] },
  nograd: { q: 'What is different about y inside the block?', code: 'w = torch.ones(1, requires_grad=True)\nwith torch.no_grad():\n    y = w * 5', steps: ['The value of y is still 5.', 'The multiplication is not recorded.', 'So y.requires_grad is False and y.backward() would fail.'] },
  sgd: { q: R`$w = 1$, gradient $-4$, learning rate $0.5$. Take one SGD step.`, steps: [R`Step: $0.5 \cdot (-4) = -2$.`, R`Subtract it: $1 - (-2)$.`, R`The new weight is $3$. A negative gradient pushes the weight up.`] },
  momentum: { q: R`$\beta = 0.5$, start with velocity $0$, and the gradients are $4$ and then $4$. Find the velocity after each step.`, steps: [R`Step 1: $0.5 \cdot 0 + 4 = 4$.`, R`Step 2: $0.5 \cdot 4 + 4 = 6$.`, R`It keeps growing toward $\frac{4}{1 - 0.5} = 8$.`] },
  adam: { q: R`Compare the first Adam step for gradients $1000$ and $0.001$ with learning rate $0.01$.`, steps: ['On the first step Adam divides the gradient by its own size.', R`Both ratios are $1$.`, R`Both weights move by $-0.01$. Plain SGD would move them by $-10$ and $-0.00001$.`] },
  convop: { q: R`Slide $${V([1, 0, -1])}$ over $${V([5, 3, 2, 7])}$ without flipping.`, steps: [R`First window: $5 \cdot 1 + 3 \cdot 0 + 2 \cdot (-1) = 3$.`, R`Second window: $3 \cdot 1 + 2 \cdot 0 + 7 \cdot (-1) = -4$.`, R`Output: $${V([3, -4])}$.`] },
  ckern: { q: R`What does the kernel $${M([[1, 1], [-1, -1]])}$ detect?`, steps: ['The top row is added and the bottom row is subtracted.', 'Flat areas give 0, because the entries add to 0.', 'It responds to horizontal edges that are bright on top and dark below.'] },
  chan: { q: 'A convolution goes from 2 channels to 5 with kernel size 3. Describe the weights.', steps: [R`Each kernel has shape $2 \times 3 \times 3$, which is 18 weights.`, 'There are 5 kernels, one for each output channel.', 'The full weight tensor has shape (5, 2, 3, 3) in PyTorch.'] },
  pad: { q: 'An input of width 10 meets a kernel of size 5. Which padding keeps the width at 10?', steps: ['Without padding the width would be 6, so 4 pixels are lost.', 'Share them between two sides.', 'Padding 2 keeps the width at 10.'] },
  stride: { q: 'Find the output width for input 13, kernel 5, stride 4, no padding.', steps: [R`The kernel can travel $13 - 5 = 8$ pixels.`, R`That is $2$ steps of size $4$.`, R`Add the starting position: $3$.`] },
  pool: { q: R`Apply $2 \times 2$ max pooling with stride 2 to a $4 \times 4$ map with rows 1 2 5 0, 3 4 1 1, 0 0 2 2, 9 1 3 8.`, steps: ['Split the map into four 2 by 2 blocks.', 'The largest values are 4 and 5 on top, 9 and 8 below.', R`The output is $${M([[4, 5], [9, 8]])}$.`] },
  outsize: { q: 'Find the output width for input 14, kernel 4, padding 1, stride 2.', steps: [R`Top of the fraction: $14 + 2 - 4 = 12$.`, R`Divide by the stride: $6$.`, R`Add 1: $7$.`] },
  params: { q: 'Count the parameters of a convolution from 4 to 2 channels with 5 by 5 kernels and biases.', steps: [R`One kernel: $4 \cdot 25 = 100$ weights and $1$ bias.`, 'There are 2 kernels.', R`Total: $202$.`] },
  cnnpt: { q: 'Which layers does this small CNN need for (N, 1, 8, 8) images and 2 classes?', code: 'nn.Sequential(\n    nn.Conv2d(1, 4, 3),\n    nn.ReLU(),\n    nn.Flatten(),\n    nn.Linear(4 * 6 * 6, 2),\n)', steps: ['The convolution turns width 8 into 6 and makes 4 channels.', R`Flatten gives $4 \cdot 6 \cdot 6 = 144$ values per image.`, 'The last layer maps them to 2 raw scores, ready for CrossEntropyLoss.'] },
  trace: { q: 'Trace (N, 3, 20, 20) through Conv2d(3, 6, 5), MaxPool2d(2) and Flatten().', steps: [R`Convolution: $20 - 5 + 1 = 16$, so (N, 6, 16, 16).`, 'Pooling halves it: (N, 6, 8, 8).', R`Flatten: $6 \cdot 8 \cdot 8 = 384$, so (N, 384).`] },
}
