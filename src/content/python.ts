import { g, s, mc, num, ord, topts, sum, type Example, type Item } from './dsl'
const R = String.raw
const arr = (a: number[]) => `[${a.join(' ')}]`
const lst = (a: (number | number[])[]): string => `[${a.map(x => (Array.isArray(x) ? lst(x) : x)).join(', ')}]`

export const items: Item[] = [
  // ---------------- numpy ----------------
  g('broadcast.1', 1, r => {
    const a = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], k = r.int(2, 5), m = r.bool(), y = a.map(x => (m ? x * k : x + k))
    return mc('What does this print?', topts(arr(y), [[arr(a.map((x, i) => (i === 0 ? (m ? x * k : x + k) : x))), 'concept'], [arr([...a, k]), 'concept'], [arr(a.map(x => (m ? x + k : x * k))), 'op']], [['It raises an error', 'shape']]), 'The single number is stretched to match the array.', `NumPy applies the operation to every entry, as if ${k} were repeated 3 times. A plain Python list would behave differently.`, { p: { a, k, m }, code: `import numpy as np\na = np.array(${lst(a)})\nprint(a ${m ? '*' : '+'} ${k})` })
  }),
  g('broadcast.2', 2, r => {
    const [a, b] = r.sample([2, 3, 4, 5, 6, 7], 2)
    return mc('What does this print?', [[`(${a}, ${b})`], [`(${b}, ${a})`, 'order'], [`(${a}, 1)`, 'concept'], ['It raises an error', 'shape']], 'Line up the shapes from the right. A size of 1 can stretch.', `The shapes (${a}, 1) and (${b},) line up as (${a}, 1) and (1, ${b}). Both sizes of 1 stretch, which gives (${a}, ${b}).`, { p: { a, b }, code: `x = np.zeros((${a}, 1))\ny = np.zeros(${b})\nprint((x + y).shape)` })
  }),
  g('broadcast.3', 3, r => {
    const [a, b] = r.sample([3, 4, 5, 6], 2)
    return mc(`X has shape (${a}, ${b}), with one row per sample. You want to subtract each row's own mean. Which code works?`, [['X - X.mean(axis=1, keepdims=True)'], ['X - X.mean(axis=1)', 'shape'], ['X - X.mean(axis=0)', 'axis'], ['X - X.mean()', 'axis']], 'What shape must the means have to stretch across the columns?', `Row means need shape (${a}, 1). Without keepdims the shape is (${a},), which does not line up with ${b} columns. Using axis=0 would subtract column means.`, { p: { a, b } })
  }),
  g('broadcast.4', 3, r => {
    const a = [r.int(1, 5), r.int(1, 5)], b = [r.int(1, 5) * 10, r.int(1, 5) * 10]
    return mc('What does this print?', topts(lst([[a[0] + b[0], a[0] + b[1]], [a[1] + b[0], a[1] + b[1]]]), [[lst([a[0] + b[0], a[1] + b[1]]), 'shape'], [lst([[a[0] + b[0], a[1] + b[0]], [a[0] + b[1], a[1] + b[1]]]), 'order'], ['It raises an error', 'shape']], [[lst([[a[0] + b[0]], [a[1] + b[1]]]), 'shape'], [lst([[...a], [...b]]), 'concept']]), 'One array is a column and the other is a row. What do they make together?', `The column (2, 1) and the row (2,) stretch to a 2 by 2 table. Entry (i, j) is a[i] plus b[j].`, { p: { a, b }, code: `a = np.array(${lst(a)})\nb = np.array(${lst(b)})\nc = a[:, None] + b\nprint(c.tolist())` })
  }),
  g('axisred.1', 1, r => {
    const A = [[r.int(1, 9), r.int(1, 9)], [r.int(1, 9), r.int(1, 9)]], c = [A[0][0] + A[1][0], A[0][1] + A[1][1]], w = A.map(sum)
    return mc('What does this print?', topts(arr(c), [[arr(w), 'axis'], [String(sum(c)), 'axis'], [arr(c.map(x => x + 1)), 'arith']], [[arr([c[1], c[0]]), 'order'], [arr(A[0]), 'concept']]), 'The named axis is the one that disappears.', 'axis=0 runs down the rows, so you get one sum per column.', { p: { A }, code: `A = np.array(${lst(A)})\nprint(A.sum(axis=0))` })
  }),
  g('axisred.2', 2, r => {
    const [a, b, c] = r.sample([2, 3, 4, 5, 6, 7], 3), k = r.int(0, 2), d = [a, b, c], o = d.filter((_, i) => i !== k)
    return mc('What does this print?', topts(`(${o.join(', ')})`, [[`(${d.filter((_, i) => i !== (k + 1) % 3).join(', ')})`, 'axis'], [`(${d[k]},)`, 'reverse'], [`(${d.filter((_, i) => i !== (k + 2) % 3).join(', ')})`, 'axis']]), 'Cross out the axis that is averaged away.', `Axis ${k} has size ${d[k]} and is removed. The others stay in order: (${o.join(', ')}).`, { p: { d, k }, code: `x = np.zeros((${d.join(', ')}))\nprint(x.mean(axis=${k}).shape)` })
  }),
  g('axisred.3', 3, r => {
    const w = [r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3), r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3)], y = w.map(x => x.indexOf(Math.max(...x)))
    return mc('Each row holds the scores of one sample. What does this print?', topts(arr(y), [[arr(w.map(x => Math.max(...x))), 'concept'], [arr(y.map(x => x + 1)), 'index'], [arr([0, 1, 2].map(j => (w[0][j] >= w[1][j] ? 0 : 1))), 'axis']], [[arr([y[1], y[0]]), 'order']]), 'It returns positions, not values, and counting starts at 0.', 'argmax with axis=1 looks along each row and returns the column index of the largest score. That is the predicted class of each sample.', { p: { w }, code: `S = np.array([${lst(w[0])},\n              ${lst(w[1])}])\nprint(S.argmax(axis=1))` })
  }),
  g('axisred.4', 3, r => {
    const n = r.pick([50, 100, 200]), d = r.int(3, 8)
    return mc(`X has shape (${n}, ${d}): ${n} samples with ${d} features. Which code gives the mean of each feature, and what shape does it have?`, [[`X.mean(axis=0), shape (${d},)`], [`X.mean(axis=1), shape (${n},)`, 'axis'], [`X.mean(axis=1), shape (${d},)`, 'axis'], [`X.mean(axis=0), shape (${n},)`, 'shape']], 'You want to average over samples. Which axis holds the samples?', `Averaging over the ${n} samples removes axis 0 and leaves one number per feature.`, { p: { n, d } })
  }),
  g('masks.1', 1, r => {
    const a = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4), s0 = a.slice().sort((x, y) => x - y), t = s0[1], y = a.filter(x => x > t)
    return mc('What does this print?', topts(arr(y), [[`[${a.map(x => (x > t ? 'True' : 'False')).join(' ')}]`, 'early'], [arr(a.filter(x => x >= t)), 'index'], [arr(a.filter(x => x <= t)), 'reverse']]), 'The comparison makes a mask of True and False. What does indexing with it keep?', `Only the values greater than ${t} are kept, in their original order. ${t} itself is not greater than ${t}.`, { p: { a, t }, code: `a = np.array(${lst(a)})\nprint(a[a > ${t}])` })
  }),
  g('masks.2', 2, r => {
    const a = Array.from({ length: 5 }, () => r.int(-5, 9)), t = r.int(0, 3), v = a.filter(x => x > t).length
    return num('What does this print?', v, 'True counts as 1 and False as 0.', R`The sum counts how many entries are greater than $${t}$: ${v}. Taking the mean of the mask would give the fraction instead.`, { p: { a, t }, wrong: [[sum(a.filter(x => x > t)), 'concept'], [5 - v, 'reverse']], code: `a = np.array(${lst(a)})\nprint((a > ${t}).sum())` })
  }),
  s('masks.3', 3, mc('This line raises an error. What is the fix?', [['Use a[(a > 2) & (a < 8)]'], ['Use a[a > 2, a < 8]', 'concept'], ['Use a[2 < a < 8]', 'concept'], ['Use a[(a > 2) + 8]', 'concept']], 'Python keywords do not work on whole arrays. Which symbol does?', 'and asks for one single truth value, which an array does not have. The & symbol compares entry by entry, and the parentheses are needed because & binds first.', { code: 'a = np.array([1, 5, 9])\nprint(a[a > 2 and a < 8])' })),
  g('masks.4', 3, r => {
    const a = Array.from({ length: 4 }, () => r.nz(-6, 6)); if (a.every(x => x > 0)) a[1] = -a[1]
    const y = a.map(x => (x < 0 ? 0 : x))
    return mc('What does this print?', topts(arr(y), [[arr(a), 'concept'], [arr(a.map(Math.abs)), 'concept'], [arr(a.filter(x => x >= 0)), 'concept']], [[arr(a.map(x => (x < 0 ? x : 0))), 'reverse']]), 'Assigning through a mask changes the original array.', 'Entries below 0 are replaced by 0 in place, and the length stays the same. This is ReLU written with a mask.', { p: { a }, code: `a = np.array(${lst(a)})\na[a < 0] = 0\nprint(a)` })
  }),
  s('pandas.1', 1, mc('df is a pandas DataFrame with columns age and city. Which code selects the rows where age is above 30?', [["df[df['age'] > 30]"], ["df['age' > 30]", 'api'], ["df['age'] > 30", 'early'], ["df.age(30)", 'api']], 'Build a True and False column first, then index with it.', 'The comparison gives one True or False per row, and indexing with it keeps the True rows. The comparison alone returns only the mask.')),
  g('pandas.2', 2, r => {
    const a = [r.int(1, 9), r.int(1, 9)], b = r.int(1, 9)
    return num("What is the value of out['x']?", a[0] + a[1], 'Put rows with the same label together, then add.', R`The two rows with team x have $${a[0]}$ and $${a[1]}$, which add to $${a[0] + a[1]}$. The row for y goes into its own group.`, { p: { a, b }, wrong: [[a[0] + a[1] + b, 'concept'], [(a[0] + a[1]) / 2, 'api'], [b, 'concept']], code: `df = pd.DataFrame({\n    'team': ['x', 'y', 'x'],\n    'pts': [${a[0]}, ${b}, ${a[1]}]})\ng = df.groupby('team')\nout = g['pts'].sum()` })
  }),
  g('pandas.3', 3, r => {
    const m = r.int(2, 6), d = r.int(1, 2), a = [m - d, m + d]
    return num('What value fills the gap?', m, 'pandas skips missing values when it takes a mean.', R`The mean of the known values is $\frac{${a[0]} + ${a[1]}}{2} = ${m}$. The missing entry is not counted as 0, so the divisor is 2, not 3.`, { p: { a }, wrong: [[2 * m / 3, 'concept'], [0, 'concept']], code: `s = pd.Series([${a[0]}, None, ${a[1]}])\ns = s.fillna(s.mean())` })
  }),
  s('pandas.4', 3, mc("A DataFrame was filtered, so its index is now 2, 5, 7. What do df.iloc[0] and df.loc[5] return?", [['The first row, and the row labeled 5'], ['The row labeled 0, and the row labeled 5', 'api'], ['The first row, and the sixth row', 'api'], ['Both raise errors', 'concept']], 'One counts positions and the other uses labels.', 'iloc uses integer positions, so 0 is the first remaining row. loc uses index labels, so 5 is the row that kept the label 5.')),

  // ---------------- plotting ----------------
  s('mpl.1', 1, mc('You want to see whether two numeric features are related. Which matplotlib call fits best?', [['plt.scatter(x, y)'], ['plt.hist(x)', 'api'], ['plt.pie(x)', 'api'], ['plt.title("x and y")', 'api']], 'You need one dot per sample.', 'A scatter plot shows each pair of values as a point, so trends and clusters are visible. A histogram shows only one feature.')),
  s('mpl.2', 2, mc('What does this code draw?', [['Two lines in one plot, with a legend'], ['Two separate plots', 'concept'], ['Only the second line', 'concept'], ['Dots with no lines', 'api']], 'Is a new figure created between the two calls?', 'Both plot calls draw on the same axes. The label texts appear because legend() is called.', { code: "plt.plot(train_loss, label='train')\nplt.plot(val_loss, label='val')\nplt.legend()\nplt.show()" })),
  g('mpl.3', 3, r => {
    const a = r.int(1, 3), b = r.int(2, 4)
    return mc('What is axs.shape after this code?', topts(`(${a === 1 ? `${b},` : `${a}, ${b}`})`, [[`(${b}, ${a})`, 'order'], [`(${a * b},)`, 'shape'], a === 1 ? [`(1, ${b})`, 'shape'] : ['()', 'concept']], [['()', 'concept'], [`(${a}, ${b}, 2)`, 'shape']]), 'Rows come first, then columns. What happens when there is only one row?', a === 1 ? `With a single row, matplotlib squeezes the array to one dimension, so you write axs[0], not axs[0, 0].` : `There are ${a} rows and ${b} columns of axes, so you write axs[row, column].`, { p: { a, b }, code: `fig, axs = plt.subplots(${a}, ${b})` })
  }),
  s('mpl.4', 3, mc('A plot shows training loss falling and validation loss falling, then rising after epoch 12. What should you conclude?', [['Overfitting starts near epoch 12, so stop there'], ['The model is underfitting until the end', 'reverse'], ['The learning rate is zero', 'concept'], ['The validation set is too easy', 'concept']], 'Which curve tells you about new data?', 'After epoch 12 the model still improves on training data but gets worse on new data. Early stopping keeps the weights from the lowest validation loss.')),
  s('sns.1', 1, mc('What is seaborn mainly used for?', [['Statistical plots, built on top of matplotlib'], ['Training neural networks', 'concept'], ['Reading files from the web', 'concept'], ['Multiplying matrices', 'concept']], 'It is a helper for one part of data work: looking at data.', 'seaborn draws common statistical plots from a DataFrame with short code. Since it uses matplotlib, functions such as plt.title still work.')),
  s('sns.2', 2, mc("You have a DataFrame df with columns height, weight and sex. How do you color the points by sex?", [["sns.scatterplot(df, x='height', y='weight', hue='sex')"], ["sns.scatterplot(df, x='height', y='sex')", 'concept'], ["sns.histplot(df, x='sex')", 'api'], ["sns.scatterplot(df, color='sex')", 'api']], 'seaborn has a special argument that maps a column to color.', 'hue takes a column name and gives each group its own color and legend entry. color sets one fixed color for everything.')),
  s('sns.3', 3, mc('Which seaborn plot shows the correlation between every pair of features at a glance?', [['sns.heatmap(df.corr())'], ['sns.boxplot(df)', 'api'], ['sns.lineplot(df)', 'api'], ['sns.countplot(df)', 'api']], 'You need to display a matrix of numbers as colors.', 'df.corr() gives a square matrix with values from $-1$ to $1$, and a heatmap colors each cell. Two features with correlation near $1$ or $-1$ carry almost the same information.')),
  s('sns.4', 3, mc('In a box plot, the box runs from the first quartile to the third quartile. What share of the data is inside the box?', [['About half'], ['About a quarter', 'half'], ['About 95 percent', 'concept'], ['All of it', 'concept']], 'What share lies below each of the two edges?', 'One quarter lies below the first quartile and one quarter lies above the third. The remaining half is in the box, and the line inside is the median.')),
  s('sk.1', 1, mc('Which method trains a scikit-learn model?', [['fit'], ['predict', 'api'], ['transform', 'api'], ['train', 'api']], 'It takes the features and the targets.', 'Every scikit-learn model learns with fit(X, y) and then answers with predict(X). There is no method called train.')),
  s('sk.2', 2, ord('Put this scikit-learn workflow in order.', ['X_tr, X_te, y_tr, y_te = train_test_split(X, y)', 'scaler.fit(X_tr)', 'Z_tr = scaler.transform(X_tr)', 'model.fit(Z_tr, y_tr)', 'model.score(scaler.transform(X_te), y_te)'], 'The test set must stay untouched until the end.', 'Split first, so the scaler never sees test data. The test set is transformed with the training statistics and used only for the final score.')),
  s('sk.3', 3, mc('What is the mistake in this code?', [['The scaler is fitted again on the test data'], ['The model must be fitted on the test data', 'concept'], ['X_te should not be scaled at all', 'concept'], ['fit_transform cannot be used on training data', 'api']], 'Which data should decide the mean and standard deviation?', 'fit_transform on the test set learns new statistics from it. Use transform there, so that both sets are scaled the same way.', { code: 'sc = StandardScaler()\nZ_tr = sc.fit_transform(X_tr)\nmodel.fit(Z_tr, y_tr)\nZ_te = sc.fit_transform(X_te)\nmodel.score(Z_te, y_te)' })),
  g('sk.4', 3, r => {
    const n = r.pick([100, 200, 400]), t = r.pick([0.2, 0.25, 0.1]), d = r.int(3, 9), k = Math.round(n * t)
    return mc(`X has shape (${n}, ${d}). What is the shape of X_te?`, [[`(${k}, ${d})`], [`(${n - k}, ${d})`, 'reverse'], [`(${n}, ${Math.max(1, Math.round(d * t))})`, 'axis'], [`(${k},)`, 'shape']], 'The split takes away rows, not columns.', `The test share is ${t}, so ${k} of the ${n} rows go to the test set. All ${d} feature columns stay.`, { p: { n, t, d }, code: `X_tr, X_te = train_test_split(\n    X, test_size=${t})` })
  }),
]

export const examples: Record<string, Example> = {
  broadcast: { q: 'What is the shape of A + b if A has shape (4, 3) and b has shape (3,)?', steps: ['Line up from the right: 3 matches 3.', 'b has no more dimensions, so it is stretched over the 4 rows.', 'The result has shape (4, 3), and b is added to each row.'] },
  axisred: { q: 'A = np.array([[1, 5], [2, 8]]). What is A.max(axis=1)?', steps: ['axis=1 runs along each row and removes the columns.', 'Row 1 has maximum 5 and row 2 has maximum 8.', 'The result is [5 8].'] },
  masks: { q: 'What does this print?', code: 'a = np.array([3, 8, 4, 7])\nprint(a[a % 2 == 0])', steps: ['The mask asks which entries are even.', 'It is [False True True False].', 'The result is [8 4].'] },
  pandas: { q: 'What is the mean score per class?', code: "df = pd.DataFrame({\n    'cls': ['a', 'a', 'b'],\n    's': [4, 6, 9]})\nm = df.groupby('cls')['s'].mean()", steps: ['Rows with class a have scores 4 and 6, with mean 5.', 'Class b has one score, 9.', "So m['a'] is 5.0 and m['b'] is 9.0."] },
  mpl: { q: 'Which lines give a histogram of ages with a label on the x axis?', code: "plt.hist(ages, bins=10)\nplt.xlabel('age')\nplt.show()", steps: ['hist counts how many values fall in each of 10 bins.', 'xlabel names the horizontal axis.', 'The height of each bar is a count of people.'] },
  sns: { q: 'How do you compare the spread of scores across groups?', code: "sns.boxplot(df, x='group', y='score')", steps: ['x takes the column with the groups, y the numbers.', 'Each group gets a box from the first to the third quartile.', 'The line inside each box is the median.'] },
  sk: { q: 'What does this pipeline do on fit and on predict?', code: 'p = make_pipeline(\n    StandardScaler(), Ridge())\np.fit(X_tr, y_tr)\np.predict(X_te)', steps: ['fit learns the scaling from the training data, then fits ridge on scaled data.', 'predict reuses the same scaling on the test data.', 'Nothing about the test set leaks into training.'] },
}
