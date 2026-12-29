import { g, s, mc, num, S, topts, type Example, type Item } from './dsl'
const R = String.raw
const sh = (...d: number[]) => `(${d.join(', ')})`

export const items: Item[] = [
  // ---------------- tensors ----------------
  s('tens.1', 1, mc('What does this print?', [['torch.float32'], ['torch.int64', 'concept'], ['torch.float64', 'concept'], ['It raises an error', 'concept']], 'Look at how the numbers are written.', 'Numbers with a decimal point become 32 bit floats by default in PyTorch. Whole numbers would become int64.', { code: 'import torch\nx = torch.tensor([1.0, 2.0])\nprint(x.dtype)' })),
  g('tens.2', 2, r => {
    const a = [r.int(1, 5), r.int(1, 5)], b = [r.int(1, 5), r.int(1, 5)], f = (x: number[]) => `tensor([${x.join(', ')}])`, d = a[0] * b[0] + a[1] * b[1]
    return mc('What does this print?', topts(f([a[0] * b[0], a[1] * b[1]]), [[`tensor(${d})`, 'op'], [f([a[0] + b[0], a[1] + b[1]]), 'op'], [f(a.concat(b)), 'concept']], [[f([d, d]), 'op']]), 'The star works on matching entries.', R`$*$ multiplies entry by entry. The dot product would be written with @ and would give one number.`, { p: { a, b }, code: `a = torch.tensor([${a.join(', ')}])\nb = torch.tensor([${b.join(', ')}])\nprint(a * b)` })
  }),
  s('tens.3', 3, mc('What does this print?', [['tensor([9, 2, 3])'], ['tensor([1, 2, 3])', 'concept'], ['tensor([9, 9, 9])', 'concept'], ['It raises an error', 'concept']], 'Does view copy the numbers, or look at the same memory?', 'A view shares memory with the original tensor, so a change through one shows up in the other. Use clone() to get an independent copy.', { code: 'a = torch.tensor([1, 2, 3])\nb = a.view(3)\nb[0] = 9\nprint(a)' })),
  s('tens.4', 3, mc('This line fails. What is the bug?', [['The model is on the GPU and the data is on the CPU'], ['x has too many features', 'shape'], ['randn makes integers', 'concept'], ['cuda() needs a loss first', 'order']], 'Where does each of the two things live?', 'Both must be on the same device. Move the batch with x.to("cuda") before calling the model.', { code: 'model = nn.Linear(4, 2).cuda()\nx = torch.randn(8, 4)\nout = model(x)' })),
  g('tshape.1', 1, r => {
    const [a, b, c] = [r.int(2, 5), r.int(2, 6), r.int(2, 6)]
    return num(`A tensor has shape ${sh(a, b, c)}. How many numbers does it hold?`, a * b * c, 'Combine the sizes of all dimensions.', R`$${a} \cdot ${b} \cdot ${c} = ${a * b * c}$. Any reshape must keep this count.`, { p: { d: [a, b, c] }, wrong: [[a + b + c, 'op'], [a * b, 'term']] })
  }),
  g('tshape.2', 2, r => {
    const a = r.pick([2, 3, 4]), b = r.pick([4, 8, 12]), k = r.pick([2, 4]), m = a * b / k
    return mc('What does this print?', topts(`torch.Size([${k}, ${m}])`, [[`torch.Size([${k}, ${b}])`, 'concept'], [`torch.Size([${m}, ${k}])`, 'shape'], [`torch.Size([${k}, -1])`, 'concept']], [['It raises an error', 'concept'], [`torch.Size([1, ${a * b}])`, 'shape'], [`torch.Size([${a}, ${b * 2}])`, 'concept']]), 'The special size means: work it out from the total count.', R`There are $${a} \cdot ${b} = ${a * b}$ numbers. With ${k} rows, the $-1$ becomes $${m}$.`, { p: { a, b, k }, code: `x = torch.zeros(${a}, ${b})\ny = x.reshape(${k}, -1)\nprint(y.shape)` })
  }),
  g('tshape.3', 3, r => {
    const [a, b, c] = r.sample([2, 3, 4, 5, 6, 7], 3), k = r.int(0, 2), ks = [['x.permute(2, 0, 1)', [c, a, b]], ['x.transpose(0, 1)', [b, a, c]], ['x.permute(1, 2, 0)', [b, c, a]]] as [string, number[]][], f = (d: number[]) => `torch.Size([${d.join(', ')}])`
    return mc('What does this print?', topts(f(ks[k][1]), [[f([a, b, c]), 'concept'], [f([c, b, a]), 'order'], [f(ks[(k + 1) % 3][1]), 'order']], [[f([a, c, b]), 'order']]), 'Each argument says which old dimension goes in that place.', `The old sizes are ${a}, ${b}, ${c} for dimensions 0, 1, 2. ${k === 1 ? 'transpose swaps the two named dimensions.' : 'permute lists the old dimensions in their new order.'} Unlike reshape, this really moves the axes.`, { p: { d: [a, b, c], k }, code: `x = torch.zeros(${a}, ${b}, ${c})\ny = ${ks[k][0]}\nprint(y.shape)` })
  }),
  g('tshape.4', 3, r => {
    const [a, b] = r.sample([3, 4, 5, 6, 8], 2), k = r.int(0, 3), o: [string, string][] = [[`(${a}, ${b})`, `(${b},)`], [`(${a}, 1)`, `(1, ${b})`], [`(${a}, ${b})`, `(${a}, 1)`], [`(${a}, ${b})`, `(${a},)`]], bad = k === 3
    return mc(`Two tensors have shapes ${o[k][0]} and ${o[k][1]}. What is the shape of their sum?`, bad ? [['It raises an error'], [`(${a}, ${b})`, 'shape'], [`(${a},)`, 'shape'], [`(${b}, ${a})`, 'shape']] : [[`(${a}, ${b})`], ['It raises an error', 'shape'], [`(${b}, ${a})`, 'shape'], [`(${a + (k === 1 ? 1 : a)}, ${b})`, 'op']], 'Line the shapes up from the right. Sizes must match, or one of them must be 1.', bad ? `From the right, ${b} meets ${a}. They differ and neither is 1, so broadcasting fails. A shape of (${a}, 1) would work.` : 'From the right, each pair of sizes matches or contains a 1, or is missing. Sizes of 1 are stretched to fit.', { p: { a, b, k } })
  }),
  g('autograd.1', 1, r => {
    const x = r.int(1, 6), k = r.int(1, 5)
    return num('What value does x.grad hold after this code?', 2 * x + k, 'Write the slope of y by hand, then plug in x.', R`$y = x^2 ${S(k)}x$ has slope $2x ${S(k)}$, which is $${2 * x + k}$ at $x = ${x}$. backward() stores it in x.grad.`, { p: { x, k }, wrong: [[x * x + k * x, 'concept'], [2 * x, 'term']], code: `x = torch.tensor(${x}., requires_grad=True)\ny = x**2 + ${k} * x\ny.backward()` })
  }),
  g('autograd.2', 2, r => {
    const k = r.int(2, 6)
    return num('What value does x.grad hold after this code?', 2 * k, 'What does backward do with a gradient that is already stored?', R`Each call adds $${k}$ to x.grad, so after two calls it holds $${2 * k}$. Gradients accumulate until you reset them.`, { p: { k }, wrong: [[k, 'grad'], [k * k, 'op']], code: `x = torch.tensor(1., requires_grad=True)\n(${k} * x).backward()\n(${k} * x).backward()` })
  }),
  s('autograd.3', 3, mc('What does this print?', [['None'], ['tensor(6.)', 'concept'], ['tensor(3.)', 'concept'], ['tensor(0.)', 'concept']], 'Follow which tensor the loss is really connected to.', 'detach() returns a tensor cut off from the graph. The loss depends on w only through z, so gradients reach w, but nothing flows back to x and its grad stays None.', { code: 'x = torch.tensor(3., requires_grad=True)\nw = torch.tensor(2., requires_grad=True)\nz = x.detach()\n(w * z).backward()\nprint(x.grad)' })),
  s('autograd.4', 3, mc('Calling y.backward() here raises an error. Why?', [['y is not a single number'], ['x must hold integers', 'concept'], ['x * 2 has no derivative', 'concept'], ['backward() needs an optimizer', 'concept']], 'What shape does y have?', 'backward() without arguments needs a scalar, such as a loss. Use y.sum().backward() or y.mean().backward().', { code: 'x = torch.ones(3, requires_grad=True)\ny = x * 2\ny.backward()' })),

  // ---------------- modules ----------------
  s('nnmod.1', 1, mc('Which method of an nn.Module subclass describes how the output is computed from the input?', [['forward'], ['__init__', 'api'], ['backward', 'api'], ['parameters', 'api']], 'You write this one, but you never call it by name.', 'You define forward and call the model like a function, model(x). PyTorch works out the backward pass for you.')),
  s('nnmod.2', 2, mc('This model fails when it is created. What is missing?', [['super().__init__() at the start of __init__'], ['A backward method', 'concept'], ['An optimizer inside the class', 'concept'], ['A return in __init__', 'concept']], 'The parent class has to set itself up first.', 'nn.Module needs its own setup before you can attach layers to it. Without that call, setting self.fc raises an error.', { code: 'class Net(nn.Module):\n    def __init__(self):\n        self.fc = nn.Linear(4, 2)\n    def forward(self, x):\n        return self.fc(x)' })),
  s('nnmod.3', 3, mc('How many parameters does this model give to the optimizer through model.parameters()?', [['0'], ['20', 'concept'], ['16', 'bias'], ['It raises an error', 'concept']], 'How does PyTorch find the layers inside a module?', 'Layers inside a plain Python list are not registered, so their parameters are invisible to the optimizer. Use nn.ModuleList instead.', { code: 'class Net(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.fs = [nn.Linear(4, 4)]\n\nmodel = Net()' })),
  s('nnmod.4', 3, mc('Why call model(x) instead of model.forward(x)?', [['model(x) also runs hooks and other built in steps'], ['model.forward(x) skips the bias', 'concept'], ['model.forward(x) returns no gradients', 'over'], ['They have different formulas', 'concept']], 'The call goes through a wrapper method. What might the wrapper do?', 'model(x) uses __call__, which runs registered hooks around forward. Calling forward directly often gives the same numbers but silently skips hooks.')),
  g('nnlin.1', 1, r => {
    const b = r.pick([16, 32, 64]), i = r.int(3, 9), o = r.pick([2, 10, 12])
    return mc('What does this print?', [[`torch.Size([${b}, ${o}])`], [`torch.Size([${b}, ${i}])`, 'concept'], [`torch.Size([${i}, ${o}])`, 'concept'], [`torch.Size([${o}, ${b}])`, 'shape']], 'The first dimension is the batch. Which dimension does the layer change?', `nn.Linear(${i}, ${o}) maps the last dimension from ${i} to ${o}. The batch size ${b} stays.`, { p: { b, i, o }, code: `layer = nn.Linear(${i}, ${o})\nx = torch.randn(${b}, ${i})\nprint(layer(x).shape)` })
  }),
  g('nnlin.2', 2, r => {
    const i = r.int(3, 12), o = r.int(2, 10), b = r.bool()
    return num(`How many parameters does nn.Linear(${i}, ${o}${b ? '' : ', bias=False'}) have?`, i * o + (b ? o : 0), 'Count the weights, then check for biases.', b ? R`$${i} \cdot ${o} = ${i * o}$ weights plus $${o}$ biases, one per output, gives $${i * o + o}$.` : R`Only the $${i} \cdot ${o} = ${i * o}$ weights. The bias is turned off.`, { p: { i, o, b }, wrong: [[b ? i * o : i * o + o, 'bias'], [i * o + i, 'shape']] })
  }),
  g('nnlin.3', 3, r => {
    const i = r.int(3, 9); let o = r.int(2, 8); if (o === i) o = i + 1
    return mc('What does this print?', [[`torch.Size([${o}, ${i}])`], [`torch.Size([${i}, ${o}])`, 'shape'], [`torch.Size([${i}])`, 'concept'], [`torch.Size([${o}])`, 'bias']], 'Each row of the weight matrix produces one output.', R`The weight matrix is stored as (outputs, inputs), here (${o}, ${i}). The layer computes $xW^T + b$ for rows $x$, with weights $W$ and bias $b$.`, { p: { i, o }, code: `layer = nn.Linear(${i}, ${o})\nprint(layer.weight.shape)` })
  }),
  g('nnlin.4', 3, r => {
    const [b, t, i, o] = [r.pick([2, 8, 16]), r.pick([5, 10, 20]), r.pick([3, 4, 6]), r.pick([7, 9, 12])]
    return mc(`x has shape (${b}, ${t}, ${i}). What is the shape of nn.Linear(${i}, ${o})(x)?`, [[`(${b}, ${t}, ${o})`], [`(${b}, ${o})`, 'shape'], [`(${b}, ${o}, ${i})`, 'axis'], ['It raises an error', 'concept']], 'Linear works on one particular dimension and leaves all others alone.', `Only the last dimension changes, from ${i} to ${o}. The same weights are used at all ${b} times ${t} positions.`, { p: { b, t, i, o } })
  }),
  g('nnseq.1', 1, r => {
    const [i, h, o] = [r.int(3, 9), r.pick([16, 32, 64]), r.pick([2, 3, 10])]
    return num('Which number should replace A so that this model works?', h, 'The output size of one layer must equal the input size of the next linear layer.', `The first layer outputs ${h} features and ReLU keeps the shape, so the next layer needs ${h} inputs.`, { p: { i, h, o }, wrong: [[i, 'shape'], [o, 'shape']], code: `model = nn.Sequential(\n    nn.Linear(${i}, ${h}),\n    nn.ReLU(),\n    nn.Linear(A, ${o}),\n)` })
  }),
  g('nnseq.2', 2, r => {
    const [i, h, o] = [r.int(2, 5), r.int(3, 8), r.int(1, 3)], v = i * h + h + h * o + o
    return num('How many parameters does this model have?', v, 'Which layers have weights at all? Do not forget biases.', R`First layer: $${i} \cdot ${h} + ${h} = ${i * h + h}$. Last layer: $${h} \cdot ${o} + ${o} = ${h * o + o}$. ReLU has none. Total: $${v}$.`, { p: { i, h, o }, wrong: [[i * h + h * o, 'bias'], [i * h + h, 'early']], code: `model = nn.Sequential(\n    nn.Linear(${i}, ${h}),\n    nn.ReLU(),\n    nn.Linear(${h}, ${o}),\n)` })
  }),
  s('nnseq.3', 3, mc('This model runs, but two of its layers could be replaced by one with no loss. Which part is the problem?', [['Two linear layers in a row with nothing between them'], ['ReLU after a linear layer', 'concept'], ['The last layer has only 1 output', 'concept'], ['There is no dropout', 'concept']], 'Which neighbors collapse into a single matrix?', 'Two linear layers without an activation equal one linear layer. Put an activation between them to make the depth useful.', { code: 'model = nn.Sequential(\n    nn.Linear(8, 16),\n    nn.Linear(16, 16),\n    nn.ReLU(),\n    nn.Linear(16, 1),\n)' })),
  s('nnseq.4', 3, mc('You need a block that adds its input to its output (a skip connection). Can plain nn.Sequential do this alone?', [['No, it only passes data straight through, so write a forward method'], ['Yes, it adds the input by default', 'concept'], ['Yes, if the layers have the same size', 'concept'], ['No, PyTorch cannot add tensors inside a model', 'over']], 'How many things does each layer in a sequence receive?', 'Sequential gives each layer only the output of the one before. For x + f(x) you need the original x again, so define your own module.')),

  // ---------------- dataloader ----------------
  s('dset.1', 1, mc('Which two methods must a custom map style Dataset define (besides __init__)?', [['__len__ and __getitem__'], ['forward and backward', 'api'], ['fit and transform', 'api'], ['__iter__ and step', 'api']], 'The loader needs to know how many samples exist and how to fetch one.', 'With the length and a way to get item i, a DataLoader can shuffle the indices and build batches.')),
  g('dset.2', 1, r => {
    const a = [r.int(1, 9), r.int(1, 9), r.int(1, 9), r.int(1, 9)], i = r.int(0, 3)
    return num(`What is ds[${i}] for this dataset?`, a[i] * 2, 'Python starts counting at 0. Then follow what the method returns.', R`Index ${i} is the value $${a[i]}$, and the method doubles it: $${2 * a[i]}$.`, { p: { a, i }, wrong: [[a[i], 'early'], [2 * a[Math.max(0, i - 1)], 'index']], code: `class D(Dataset):\n    def __init__(self):\n        self.a = [${a.join(', ')}]\n    def __len__(self):\n        return 4\n    def __getitem__(self, i):\n        return self.a[i] * 2\n\nds = D()` })
  }),
  g('dset.3', 2, r => {
    const n = r.pick([100, 200, 500, 1000]), q = r.pick([0.8, 0.9, 0.7, 0.75])
    return num(`You split a dataset of ${n} samples with ${Math.round(q * 100)} percent for training and the rest for validation. What is the length of the validation set?`, Math.round(n * (1 - q)), 'Find the share that is left over.', R`Training gets $${Math.round(n * q)}$, so validation gets $${n} - ${Math.round(n * q)} = ${Math.round(n * (1 - q))}$.`, { p: { n, q }, wrong: [[Math.round(n * q), 'reverse']] })
  }),
  g('dset.4', 2, r => {
    const n = r.pick([60, 100, 150]), f = r.pick([4, 8, 13]), i = r.int(0, 9)
    return mc(`What does ds[${i}] return?`, [[`A tuple: x with shape (${f},) and y with shape ()`], [`A tuple: x with shape (${n}, ${f}) and y with shape (${n},)`, 'concept'], [`One tensor with shape (${f + 1},)`, 'concept'], [`A tuple: x with shape (1, ${f}) and y with shape (1,)`, 'shape']], 'One index picks one row from each tensor.', `TensorDataset pairs up the rows. One sample has ${f} features and a single label, with no batch dimension yet. The DataLoader adds that.`, { p: { n, f }, code: `X = torch.randn(${n}, ${f})\ny = torch.zeros(${n})\nds = TensorDataset(X, y)` })
  }),
  s('dset.5', 3, mc('This dataset has a bug that hurts training. What is it?', [['Features and labels are read from different rows'], ['__len__ is wrong', 'concept'], ['Datasets cannot return two things', 'concept'], ['The index must be a tensor', 'concept']], 'Compare the two indices in the return line.', 'The label comes from row i minus 1, so every sample gets the wrong label. No error appears, since index $-1$ is valid in Python. Silent bugs like this are worth checking for.', { code: 'def __len__(self):\n    return len(self.X)\n\ndef __getitem__(self, i):\n    return self.X[i], self.y[i - 1]' })),
  s('dset.6', 3, mc('Where should random image augmentation (such as flips) go, so that each epoch sees different versions?', [['Inside __getitem__ of the training dataset'], ['Once in __init__, saving the results', 'concept'], ['Inside __len__', 'concept'], ['In the test dataset', 'mode']], 'Which method runs again every time a sample is loaded?', '__getitem__ runs for every sample in every epoch, so the random choice is made fresh each time. Work in __init__ happens only once.')),
  g('dload.1', 1, r => {
    const b = r.pick([10, 20, 25, 50]), k = r.int(4, 20), n = b * k
    return num(`A dataset has ${n} samples and the batch size is ${b}. How many batches make one epoch?`, k, 'One epoch sees every sample once.', R`$\frac{${n}}{${b}} = ${k}$ batches, so there are ${k} optimizer steps per epoch.`, { p: { n, b }, wrong: [[n, 'concept'], [k + 1, 'index']] })
  }),
  s('dload.2', 1, mc('Which DataLoader setting is usual for training data, but not needed for validation data?', [['shuffle=True'], ['batch_size=1', 'concept'], ['drop_last=True in both', 'concept'], ['num_workers=0', 'concept']], 'What should change from epoch to epoch in training?', 'Shuffling keeps batches varied, so updates do not follow the order of the file. Validation only measures, so order does not matter.')),
  g('dload.3', 2, r => {
    const b = r.pick([8, 16, 32, 10]), k = r.int(2, 6), e = r.int(1, b - 1), n = b * k + e, d = r.bool()
    return num(`A dataset has ${n} samples. How many batches does DataLoader(ds, batch_size=${b}${d ? ', drop_last=True' : ''}) give per epoch?`, d ? k : k + 1, 'Some samples are left over at the end. What happens to them here?', d ? R`$${k} \cdot ${b} = ${k * b}$, which leaves ${e} samples. drop_last throws the small batch away, so there are ${k} batches.` : R`$${k} \cdot ${b} = ${k * b}$, which leaves ${e} samples. They form one smaller batch, so there are ${k + 1} batches.`, { p: { n, b, d }, wrong: [[d ? k + 1 : k, 'index']] })
  }),
  g('dload.4', 2, r => {
    const b = r.pick([8, 16, 32, 64]), f = r.pick([4, 10, 20]), n = b * r.int(3, 9)
    return mc('What does this print?', [[`torch.Size([${b}, ${f}])`], [`torch.Size([${n}, ${f}])`, 'concept'], [`torch.Size([${f}])`, 'shape'], [`torch.Size([${n / b}, ${b}, ${f}])`, 'concept']], 'The loop gives one batch at a time.', `The loader stacks ${b} samples along a new first dimension, giving (batch, features).`, { p: { b, f, n }, code: `# X has shape (${n}, ${f})\nds = TensorDataset(X, y)\ndl = DataLoader(ds, batch_size=${b})\nxb, yb = next(iter(dl))\nprint(xb.shape)` })
  }),
  g('dload.5', 3, r => {
    const b = r.pick([10, 20, 50]), k = r.int(3, 9), e = r.pick([1, b / 2, b - 1]), n = b * k + e
    return num(`A dataset has ${n} samples and the loader uses batch_size=${b} with default settings. How many samples are in the last batch?`, e, 'Take out as many full batches as you can.', R`${k} full batches use $${k * b}$ samples. The remaining $${n} - ${k * b} = ${e}$ form the last batch. If you average losses per batch, this small batch counts too much.`, { p: { n, b }, wrong: [[b, 'concept'], [b - e, 'reverse']] })
  }),
  s('dload.6', 3, mc('The training data is sorted by class: all cats, then all dogs. You forget shuffle=True. What happens?', [['Each batch has one class, so the model keeps swinging toward the latest class'], ['Nothing, order never matters for SGD', 'over'], ['The loader raises an error', 'concept'], ['The model sees only cats', 'concept']], 'What does a gradient from a batch with only cats tell the model?', 'Batches no longer look like the whole dataset. Long runs of one class push the model to always predict that class, and then the next run pushes it back.')),
]

export const examples: Record<string, Example> = {
  tens: { q: 'What does this print?', code: 'a = torch.tensor([1, 2, 3])\nprint(a + 10)', steps: ['10 is a single number, so it is added to every entry.', 'The result is tensor([11, 12, 13]).', 'All values are whole numbers, so the type stays int64.'] },
  tshape: { q: 'x has shape (2, 3, 4). What shapes do x.reshape(6, 4) and x.permute(2, 1, 0) have?', steps: ['The total count is 24, and 6 times 4 is 24, so reshape works: (6, 4).', 'permute puts old dimension 2 first, then 1, then 0.', 'The result is (4, 3, 2).'] },
  autograd: { q: 'What is x.grad after this code?', code: 'x = torch.tensor(2., requires_grad=True)\ny = 3 * x**2\ny.backward()', steps: [R`The slope of $3x^2$ is $6x$.`, R`At $x = 2$ it is $12$.`, 'x.grad holds tensor(12.). Another backward would add to it.'] },
  nnmod: { q: 'What are the parts of this module?', code: 'class Net(nn.Module):\n    def __init__(self):\n        super().__init__()\n        self.fc = nn.Linear(2, 1)\n    def forward(self, x):\n        return self.fc(x)', steps: ['super().__init__() sets up the parent class.', 'Setting self.fc registers the layer, so its 3 parameters are found.', 'forward says how to compute the output. You call it as Net()(x).'] },
  nnlin: { q: 'What happens in nn.Linear(6, 2) with a batch of shape (5, 6)?', steps: ['The last dimension, 6, matches the input size.', 'The output has shape (5, 2).', R`The layer has $6 \cdot 2 + 2 = 14$ parameters.`] },
  nnseq: { q: 'Trace a batch of shape (4, 10) through Sequential(Linear(10, 8), ReLU(), Linear(8, 3)).', steps: ['Linear(10, 8): (4, 8).', 'ReLU keeps the shape: (4, 8).', 'Linear(8, 3): (4, 3).'] },
  dset: { q: 'What does ds[1] return, and what is len(ds)?', code: 'class D(Dataset):\n    def __len__(self):\n        return 3\n    def __getitem__(self, i):\n        return i * i', steps: ['len(ds) calls __len__ and gives 3.', 'ds[1] calls __getitem__ with i equal to 1.', 'It returns 1. The valid items are 0, 1 and 4.'] },
  dload: { q: 'A dataset has 70 samples and the batch size is 32. Describe one epoch.', steps: ['Two full batches use 64 samples.', 'The last 6 samples form a smaller third batch.', 'With drop_last=True there would be only 2 batches.'] },
}
