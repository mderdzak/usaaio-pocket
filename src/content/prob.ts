import { g, s, mc, num, tf, spot, ord, N, P, S, C, sum, nopts, fr, type Example, type Item } from './dsl'
const R = String.raw
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1))
const ch = (n: number, k: number) => fact(n) / fact(k) / fact(n - k)

export const items: Item[] = [
  // ---------------- bayes ----------------
  g('prules.1', 1, r => {
    const a = r.int(2, 6), b = r.int(2, 9 - a), i = r.int(1, Math.min(a, b) - 1 || 1), t = a + b - i
    return mc(R`$P(A) = ${N(a / 10)}$, $P(B) = ${N(b / 10)}$ and $P(A \text{ and } B) = ${N(i / 10)}$. What is $P(A \text{ or } B)$?`, nopts(t / 10, [[(a + b) / 10, 'term'], [(a + b + i) / 10, 'sign'], [a * b / 100, 'op'], [1 - t / 10, 'reverse']]),
      'Add the two, then fix what was counted twice.', R`$${N(a / 10)} + ${N(b / 10)} - ${N(i / 10)} = ${N(t / 10)}$. The overlap sits inside both events, so subtract it once.`, { p: { a, b, i } })
  }),
  g('prules.2', 2, r => {
    const n = r.int(2, 4), q = r.pick([2, 3]), nn = q === 3 ? Math.min(n, 3) : n, a = 1 - (1 - 1 / q) ** nn
    return mc(R`An event has chance $${N(1 / q)}$ on each of ${nn} independent tries. What is the chance it happens at least once?`, nopts(a, [[1 - a, 'early'], [(1 / q) ** nn, 'concept'], [Math.min(nn / q, 1), 'op'], [1 / q, 'concept']]),
      'It is easier to find the chance that it never happens.', R`Never happening has chance $\left(${N(1 - 1 / q)}\right)^${nn} = ${N(1 - a)}$. So at least once is $1 - ${N(1 - a)} = ${N(a)}$. Remember the final subtraction.`, { p: { n: nn, q } })
  }),
  g('prules.3', 3, r => {
    const a = r.pick([2, 3, 4]), b = r.pick([2, 3, 5]), v = 1 / a + 1 / b - 1 / (a * b)
    return mc(R`$A$ and $B$ are independent, with $P(A) = ${N(1 / a)}$ and $P(B) = ${N(1 / b)}$. What is $P(A \text{ or } B)$?`, nopts(v, [[1 / a + 1 / b, 'term'], [1 / (a * b), 'concept'], [1 - v, 'reverse'], [1 / a + 1 / b - 2 / (a * b), 'concept']]),
      'Independence gives you the overlap. Then use the or rule.', R`The overlap is $${N(1 / a)} \cdot ${N(1 / b)} = ${N(1 / (a * b))}$. So the answer is $${N(1 / a)} + ${N(1 / b)} - ${N(1 / (a * b))} = ${N(v)}$.`, { p: { a, b } })
  }),
  s('prules.4', 3, mc(R`$A$ and $B$ are disjoint (they cannot both happen), and both have positive probability. Are they independent?`, [['No, one happening rules out the other'], ['Yes, disjoint events never affect each other', 'concept'], ['Yes, because their probabilities add', 'concept'], ['It depends on the probabilities', 'concept']],
    'If you learn that one happened, what do you now know about the other?', R`$P(A \text{ and } B) = 0$, but independence would need $P(A)P(B) > 0$. Knowing $A$ happened drops the chance of $B$ to zero.`)),
  g('cond.1', 1, r => {
    const b = r.int(3, 8), i = r.int(1, b - 1), a = r.int(i, 9)
    return mc(R`$P(A \text{ and } B) = ${N(i / 10)}$, $P(B) = ${N(b / 10)}$ and $P(A) = ${N(a / 10)}$. What is $P(A \mid B)$, the chance of $A$ given $B$?`, nopts(i / b, [[i / a, 'reverse'], [i / 10, 'norm'], [i * b / 100, 'op'], [a / 10, 'concept']]),
      'You only care about the world where B happened. Divide by its size.', R`$P(A \mid B) = \frac{P(A \text{ and } B)}{P(B)} = ${N(i / b)}$. Conditioning shrinks the world to $B$.`, { p: { i, b } })
  }),
  g('cond.2', 2, r => {
    const w = r.int(2, 5), b = r.int(2, 5), n = w + b, v = w * (w - 1) / (n * (n - 1))
    return mc(R`A bag has ${w} red and ${b} blue balls. You draw two without putting any back. What is the chance both are red?`, nopts(v, [[(w / n) ** 2, 'concept'], [w / n, 'early'], [(w - 1) / (n - 1), 'early'], [2 * w / n, 'op']]),
      'After the first red ball leaves, how has the bag changed?', R`The first is red with chance $${N(w / n)}$. Then ${w - 1} red remain among ${n - 1}, so multiply by $${N((w - 1) / (n - 1))}$ to get $${N(v)}$.`, { p: { w, b } })
  }),
  g('cond.3', 3, r => {
    const t = r.int(7, 10), k = t - 1, all: [number, number][] = []; for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) if (i + j === t) all.push([i, j])
    const has = all.filter(([i, j]) => i === 6 || j === 6).length
    return mc(R`You roll two fair dice and learn that the sum is ${t}. What is the chance that at least one die shows 6?`, nopts(has / all.length, [[11 / 36, 'concept'], [has / 36, 'norm'], [1 / all.length, 'half'], [1 / 6, 'concept']]),
      'List the rolls that give this sum. That list is your whole world now.', R`There are ${all.length} equally likely rolls with sum ${t}, and ${has} of them contain a 6. That gives $${N(has / all.length)}$. The other rolls no longer matter.`, { p: { t: k + 1 } })
  }),
  s('cond.4', 3, mc(R`A family has two children, each equally likely to be a boy or a girl. You learn that at least one is a girl. What is the chance both are girls?`, [[R`$\frac{1}{3}$`], [R`$\frac{1}{2}$`, 'concept'], [R`$\frac{1}{4}$`, 'norm'], [R`$\frac{2}{3}$`, 'reverse']],
    'List the four equally likely families and cross out the impossible ones.', R`GG, GB and BG remain, and all three are equally likely. Only one is GG, so the chance is $\frac{1}{3}$.`)),
  s('bayesr.1', 1, mc(R`$H$ is a hypothesis and $E$ is evidence. Which formula is Bayes' rule for $P(H \mid E)$?`, [[R`$\frac{P(E \mid H)\,P(H)}{P(E)}$`], [R`$\frac{P(E \mid H)\,P(E)}{P(H)}$`, 'reverse'], [R`$P(E \mid H)\,P(H)$`, 'norm'], [R`$\frac{P(E \mid H)}{P(E)}$`, 'base']],
    'It uses the likelihood, the prior and a normalizer.', R`Likelihood times prior gives the joint chance of $H$ and $E$. Dividing by $P(E)$ turns it into a chance inside the world where $E$ happened.`)),
  g('bayesr.2', 2, r => {
    const pr = r.pick([[1, 10], [1, 5], [1, 4]]), n = 100, sick = n * pr[0] / pr[1], tp = r.pick([0.8, 1, 0.6]), fp = r.pick([0.2, 0.1, 0.4]), A = sick * tp
    const well = n - sick, B0 = Math.round(well * fp * 1e6) / 1e6, v = A / (A + B0)
    return mc(R`$P(H) = ${N(pr[0] / pr[1])}$, $P(E \mid H) = ${N(tp)}$ and $P(E \mid \text{not } H) = ${N(fp)}$. What is $P(H \mid E)$?`, nopts(v, [[tp, 'base'], [A / 100, 'norm'], [1 - v, 'reverse'], [tp / (tp + fp), 'base']]),
      'Imagine 100 cases. Count how many show the evidence with and without the hypothesis.', R`Of 100 cases, ${N(sick) === String(sick) ? sick : N(sick)} have $H$ and $${N(A)}$ of those show $E$. Of the other $${N(well)}$, $${N(B0)}$ show $E$. So the chance is $${N(A)}$ out of $${N(A + B0)}$, which is $${N(v)}$.`, { p: { pr: pr[0] / pr[1], tp, fp } })
  }),
  g('bayesr.3', 3, r => {
    const k = r.pick([1, 2, 3]), n = 2 ** k, v = n / (n + 1), W = ['', 'once', 'twice', 'three times'][k]
    return mc(R`One coin is fair and one has two heads. You pick a coin at random and flip it ${W}. ${k === 1 ? 'It lands heads' : 'Every flip is heads'}. What is the chance you picked the two headed coin?`, nopts(v, [[1 / 2, 'base'], [1 - v, 'reverse'], [(n - 1) / n, 'concept'], [1, 'over']]),
      'Compare how likely the flips are under each coin.', R`The two headed coin gives this result with chance $1$, the fair coin with chance $${N(1 / n)}$. The priors are equal, so the answer is $1$ divided by $1 + ${N(1 / n)}$, which is $${N(v)}$.`, { p: { k } })
  }),
  s('bayesr.4', 3, mc('A disease affects 1 in 1000 people. A test catches every case, and wrongly flags 1 in 100 healthy people. You test positive. About how likely is it that you have the disease?', [['About 1 in 11'], ['About 99 in 100', 'base'], ['About 1 in 2', 'base'], ['About 1 in 1000', 'concept']],
    'Imagine testing 1000 people and count all the positives.', 'Among 1000 people, 1 is sick and tests positive, and about 10 healthy people are flagged too. So about 1 of 11 positives is real. Rare conditions make false alarms dominate.')),

  // ---------------- randomvars ----------------
  g('rv.1', 1, r => {
    const a = r.int(1, 5), b = r.int(1, 8 - a), c = 10 - a - b
    return mc(R`$X$ takes values $0, 1, 2$ with $P(X=0) = ${N(a / 10)}$ and $P(X=1) = ${N(b / 10)}$. What is $P(X = 2)$?`, nopts(c / 10, [[(a + b) / 10, 'early'], [1 / 3, 'concept'], [a * b / 100, 'op'], [2 / 10, 'concept']]), 'All the probabilities together must make a whole.', R`Probabilities add to $1$, so $P(X=2) = 1 - ${N(a / 10)} - ${N(b / 10)} = ${N(c / 10)}$.`, { p: { a, b } })
  }),
  g('rv.2', 2, r => {
    const w = [r.int(1, 3), r.int(1, 4), r.int(1, 3)], t = sum(w), k = r.int(0, 1), v = sum(w.slice(0, k + 1)) / t
    return mc(R`$X$ takes values $0, 1, 2$ with probabilities proportional to $${w.join(', ')}$. What is $P(X \leq ${k})$?`, nopts(v, [[1 - v, 'reverse'], [w[k] / t, 'term'], [sum(w.slice(0, k + 1)) / 10, 'norm'], [(k + 1) / 3, 'concept']]),
      'Turn the weights into probabilities by dividing by their total. Then add the values that count.', R`The weights add to ${t}. The values up to ${k} have total weight ${sum(w.slice(0, k + 1))}, so the chance is $${N(v)}$.`, { p: { w, k } })
  }),
  s('rv.3', 3, mc(R`$X$ is a continuous random variable with density $f(x)$. Which statement is true?`, [[R`$f(x)$ can be larger than $1$ at some points`], [R`$f(x)$ is the probability that $X = x$`, 'concept'], [R`$f(x)$ can be negative if the total area is $1$`, 'sign'], [R`$P(X = x)$ is positive wherever $f(x) > 0$`, 'concept']],
    'Think of a uniform variable on a very short interval.', R`On an interval of length $\frac{1}{2}$ the uniform density is $2$. Probability is area under the density, so a single point has probability $0$.`)),
  g('rv.4', 3, r => {
    const b = r.int(2, 4), t = b * b, a = r.int(1, b - 1)
    return mc(R`$X$ has distribution function $F(x) = P(X \leq x) = \frac{x^2}{${t}}$ for $0 \leq x \leq ${b}$. What is $P(X > ${a})$?`, nopts(1 - a * a / t, [[a * a / t, 'reverse'], [1 - a / b, 'square'], [a / b, 'square'], [2 * a / t, 'concept']]),
      'The function gives the chance of being at most a value. You want the opposite.', R`$F(${a}) = ${N(a * a / t)}$ is the chance of being at most ${a}. The rest is $1 - ${N(a * a / t)} = ${N(1 - a * a / t)}$.`, { p: { a, b } })
  }),
  g('expect.1', 1, r => {
    const a = r.int(-4, 4), b = a + 2 * r.int(1, 4), q = r.pick([2, 4]), v = b / q + a * (1 - 1 / q)
    return num(R`$X$ equals $${N(b)}$ with probability $${N(1 / q)}$ and $${N(a)}$ otherwise. What is $E[X]$, the expected value?`, v, 'Weight each value by its chance, then add.', R`$${N(b)} \cdot ${N(1 / q)} + ${P(a)} \cdot ${N(1 - 1 / q)} = ${N(v)}$. It is the long run average.`, { p: { a, b, q }, wrong: [[(a + b) / 2, 'concept'], [b / q, 'term']] })
  }),
  g('expect.2', 2, r => {
    const m = r.nz(-5, 6), a = r.nz(-4, 4), b = r.nz(-6, 6)
    return num(R`$E[X] = ${N(m)}$. What is $E[${C(a, 'X')} ${S(b)}]$?`, a * m + b, 'Expectation passes through scaling and shifting.', R`$E[aX + b] = aE[X] + b$, so $${P(a)} \cdot ${P(m)} ${S(b)} = ${N(a * m + b)}$.`, { p: { m, a, b }, wrong: [[a * m, 'term'], [a * m - b, 'sign'], [a * a * m, 'concept']] })
  }),
  g('expect.3', 3, r => {
    const n = r.pick([6, 8, 10, 12, 20]), k = r.pick([2, 3, 4, 5])
    return num(R`${n} people put their hats in a box and each takes one at random. ${k} of them are your friends. What is the expected number of friends who get their own hat?`, k / n, 'Look at one friend at a time and add expectations. Independence is not needed.', R`Each person has chance $\frac{1}{${n}}$ of getting their own hat. Adding this for ${k} friends gives $${fr(k, n)}$. Expectations add even when the events affect each other.`, { p: { n, k }, wrong: [[1 / n, 'early'], [1, 'concept'], [k / 2, 'concept']] })
  }),
  g('expect.4', 3, r => {
    const a = r.int(1, 3), b = a + r.int(1, 3), v = (a * a + b * b) / 2
    return num(R`$X$ is $${a}$ or $${-b}$, each with probability $\frac{1}{2}$. What is $E[X^2]$?`, v, 'Square the values first, then average.', R`The squares are $${a * a}$ and $${b * b}$, with average $${N(v)}$. Squaring after averaging would give $${N(((a - b) / 2) ** 2)}$, which is a different quantity.`, { p: { a, b }, wrong: [[((a - b) / 2) ** 2, 'order'], [(a * a - b * b) / 2, 'sign']] })
  }),
  g('var.1', 1, r => {
    const m = r.int(-3, 5), v = r.int(1, 9)
    return num(R`$E[X] = ${N(m)}$ and $E[X^2] = ${m * m + v}$. What is the variance of $X$?`, v, 'Take the average square and subtract the square of the average.', R`$\text{Var}(X) = E[X^2] - (E[X])^2 = ${m * m + v} - ${m * m} = ${v}$.`, { p: { m, s: m * m + v }, wrong: [[m * m + v - m, 'square'], [2 * m * m + v, 'sign']] })
  }),
  g('var.2', 2, r => {
    const v = r.int(1, 6), a = r.pick([-3, -2, 2, 3, 4]), b = r.nz(-5, 5)
    return num(R`$\text{Var}(X) = ${v}$. What is $\text{Var}(${C(a, 'X')} ${S(b)})$?`, a * a * v, 'Shifting does not change spread. Scaling changes it by a square.', R`The shift does nothing, and scaling by $${N(a)}$ multiplies the variance by $${a * a}$. So it is $${a * a * v}$. Variance is never negative.`, { p: { v, a, b }, wrong: [[a * v, 'square'], [a * a * v + b, 'concept'], [a * v + b, 'concept']] })
  }),
  g('var.3', 3, r => {
    const a = r.int(1, 6), b = r.int(1, 6), c = r.bool()
    return num(R`$X$ and $Y$ are independent with $\text{Var}(X) = ${a}$ and $\text{Var}(Y) = ${b}$. What is $\text{Var}(X ${c ? '-' : '+'} Y)$?`, a + b, 'Uncertainty from independent sources piles up. Think about what squaring does to a minus sign.', R`For independent variables the variances add, and the coefficient of $Y$ is squared. So it is $${a} + ${b} = ${a + b}$${c ? ', even though the variables are subtracted' : ''}.`, { p: { a, b, c }, wrong: [[a - b, 'sign'], [a * b, 'op'], [a * a + b * b, 'square']] })
  }),
  g('var.4', 3, r => {
    const n = r.pick([4, 9, 16, 25]), sd = r.pick([6, 12, 10, 20, 30, 2]), k = Math.sqrt(n)
    return mc(R`${n} independent measurements each have standard deviation $${sd}$. What is the standard deviation of their average?`, nopts(sd / k, [[sd / n, 'square'], [sd, 'concept'], [sd * k, 'reverse'], [sd * sd / n, 'early']]),
      'Variance of an average shrinks with the number of measurements. Then go back to standard deviation.', R`The variance is $\frac{${sd * sd}}{${n}}$. Its square root is $\frac{${sd}}{${k}}${N(sd / k) === R`\frac{${sd}}{${k}}` ? '' : ` = ${N(sd / k)}`}$. Averaging helps only with the square root of the count.`, { p: { n, sd } })
  }),
  g('cov.1', 1, r => {
    const x = r.nz(-3, 4), y = r.nz(-3, 4), c = r.nz(-5, 5)
    return num(R`$E[X] = ${N(x)}$, $E[Y] = ${N(y)}$ and $E[XY] = ${N(x * y + c)}$. What is $\text{Cov}(X, Y)$?`, c, 'Average of the product minus product of the averages.', R`$E[XY] - E[X]E[Y] = ${N(x * y + c)} - ${P(x * y)} = ${N(c)}$. ${c > 0 ? 'Positive means they tend to rise together.' : 'Negative means one tends to rise when the other falls.'}`, { p: { x, y, e: x * y + c }, wrong: [[2 * x * y + c, 'sign'], [-c, 'sign']] })
  }),
  s('cov.2', 2, tf(R`If $\text{Cov}(X, Y) = 0$, then $X$ and $Y$ must be independent.`, false, 'Try a variable and its own square.', R`Let $X$ be $-1, 0, 1$ with equal chance and $Y = X^2$. The covariance is $0$, yet $Y$ is fixed by $X$. Zero covariance only rules out a linear relationship.`, { tag: 'over' })),
  g('cov.3', 3, r => {
    const a = r.int(1, 6), b = r.int(1, 6), c = r.nz(-1, 1) * r.int(1, Math.max(1, Math.floor(Math.sqrt(a * b)))), m = r.bool(), v = a + b + (m ? -2 : 2) * c
    return num(R`$\text{Var}(X) = ${a}$, $\text{Var}(Y) = ${b}$ and $\text{Cov}(X, Y) = ${N(c)}$. What is $\text{Var}(X ${m ? '-' : '+'} Y)$?`, v, 'Expand it like a squared bracket, with covariance in the middle.', R`$\text{Var}(X) + \text{Var}(Y) ${m ? '-' : '+'} 2\,\text{Cov}(X,Y) = ${a} + ${b} ${m ? '-' : '+'} 2 \cdot ${P(c)} = ${N(v)}$.`, { p: { a, b, c, m }, wrong: [[a + b, 'term'], [a + b + (m ? -1 : 1) * c, 'half'], [a + b - (m ? -2 : 2) * c, 'sign']] })
  }),
  g('cov.4', 3, r => {
    const a = r.int(2, 5), b = r.int(2, 5), c = r.nz(-1, 1) * r.int(1, a * b - 1)
    return mc(R`$\text{Var}(X) = ${a * a}$, $\text{Var}(Y) = ${b * b}$ and $\text{Cov}(X, Y) = ${N(c)}$. What is the correlation of $X$ and $Y$?`, nopts(c / (a * b), [[c / (a * a * b * b), 'square'], [-c / (a * b), 'sign'], [c / (a + b), 'op'], [c, 'norm']]),
      'Divide the covariance by both standard deviations, not by the variances.', R`The standard deviations are $${a}$ and $${b}$, so the correlation is $${N(c / (a * b))}$. This rescaling keeps it between $-1$ and $1$.`, { p: { a, b, c } })
  }),

  // ---------------- distributions ----------------
  g('bern.1', 1, r => {
    const k = r.int(1, 9)
    return mc(R`$X$ is Bernoulli: it is $1$ with probability $p = ${N(k / 10)}$ and $0$ otherwise. What is $E[X]$?`, nopts(k / 10, [[1 - k / 10, 'reverse'], [k * (10 - k) / 100, 'concept'], [1 / 2, 'concept'], [1, 'concept']]), 'Weight the two values by their chances.', R`$1 \cdot p + 0 \cdot (1 - p) = p = ${N(k / 10)}$.`, { p: { k } })
  }),
  g('bern.2', 2, r => {
    const q = r.pick([2, 3, 4, 5]), a = r.int(1, q - 1), p = a / q
    return mc(R`$X$ is Bernoulli with $p = ${N(p)}$. What is $\text{Var}(X)$?`, nopts(p * (1 - p), [[p, 'concept'], [p * p, 'concept'], [Math.sqrt(p * (1 - p)) === 0.5 ? 0.5 : 1 - p, 'early'], [2 * p * (1 - p), 'half']]), 'Multiply the chance of 1 by the chance of 0.', R`$p(1 - p) = ${N(p)} \cdot ${N(1 - p)} = ${N(p * (1 - p))}$. It follows from $E[X^2] = p$, since $1^2 = 1$ and $0^2 = 0$.`, { p: { p } })
  }),
  s('bern.3', 3, mc(R`For which $p$ is the variance of a Bernoulli variable largest?`, [[R`$p = \frac{1}{2}$`], [R`$p = 1$`, 'concept'], [R`$p = 0$`, 'concept'], [R`$p = \frac{1}{4}$, the value of the variance`, 'concept']], 'Find the peak of p times one minus p.', R`$p - p^2$ has slope $1 - 2p$, which is zero at $p = \frac{1}{2}$. A fair coin is the hardest to predict. The variance there is $\frac{1}{4}$.`)),
  s('bern.4', 3, mc(R`A label $y$ is $0$ or $1$ and $p = P(y = 1)$. Which single formula gives $P(y)$ for both cases?`, [[R`$p^y (1 - p)^{1 - y}$`], [R`$p^{1 - y} (1 - p)^{y}$`, 'reverse'], [R`$yp + y(1 - p)$`, 'concept'], [R`$p^y + (1 - p)^{1 - y}$`, 'op']], 'Test each formula with y equal to 1 and then 0.', R`At $y = 1$ it gives $p$, and at $y = 0$ it gives $1 - p$. Taking minus the log of it gives binary cross entropy.`)),
  g('binom.1', 1, r => {
    const n = r.pick([10, 20, 30, 40, 50]), k = r.pick([1, 2, 3, 4, 5, 6])
    return num(R`$X$ is the number of successes in ${n} independent tries, each with success chance $${N(k / 10)}$. What is $E[X]$?`, n * k / 10, 'Multiply the number of tries by the chance of each.', R`The mean of a binomial is $np = ${n} \cdot ${N(k / 10)} = ${n * k / 10}$. Each try adds $p$ on average.`, { p: { n, k }, wrong: [[n * k * (10 - k) / 100, 'concept'], [n - n * k / 10, 'reverse']] })
  }),
  g('binom.2', 2, r => {
    const n = r.int(3, 5), k = r.int(1, n - 1), v = ch(n, k) / 2 ** n
    return mc(R`You flip a fair coin ${n} times. What is the chance of exactly ${k} heads?`, nopts(v, [[1 / 2 ** n, 'term'], [k / n, 'concept'], [k / 2 ** n === v ? 1 / n : k / 2 ** n, 'formula'], [1 / 2, 'concept']]), 'Count the orders that work, then divide by all possible outcomes.', R`There are $\binom{${n}}{${k}} = ${ch(n, k)}$ ways to place the heads, out of $2^{${n}} = ${2 ** n}$ outcomes. That is $${N(v)}$.`, { p: { n, k } })
  }),
  g('binom.3', 3, r => {
    const [n, a, q] = r.pick([[100, 1, 2], [36, 1, 2], [64, 1, 2], [100, 1, 5], [25, 1, 5], [75, 1, 4], [48, 1, 4], [18, 1, 3], [72, 1, 3]]), p = a / q, sd = Math.sqrt(n * p * (1 - p))
    return num(R`$X$ is binomial with $n = ${n}$ tries and success chance $p = ${N(p)}$. What is its standard deviation?`, Math.round(sd * 1e9) / 1e9, 'Find the variance first, then do one more step.', R`The variance is $np(1-p) = ${n} \cdot ${N(p)} \cdot ${N(1 - p)} = ${N(n * p * (1 - p))}$. The standard deviation is its square root, $${N(sd)}$.`, { p: { n, p }, wrong: [[n * p * (1 - p), 'early'], [n * p, 'concept']] })
  }),
  s('binom.4', 3, mc('Which situation is NOT binomial?', [['Drawing 5 cards from a deck without putting any back and counting aces'], ['Flipping a biased coin 20 times and counting heads', 'concept'], ['Rolling a die 10 times and counting sixes', 'concept'], ['Drawing 5 cards, putting each one back, and counting aces', 'concept']], 'A binomial needs the same success chance on every independent try.', 'Without putting cards back, each draw changes the chances for the next one. The tries are not independent, so it is not binomial.')),
  g('unif.1', 1, r => {
    const a = r.int(-4, 4), b = a + r.int(2, 9)
    return num(R`$X$ is uniform on the interval from $${N(a)}$ to $${N(b)}$. What is $E[X]$?`, (a + b) / 2, 'By symmetry, where is the balance point?', R`Every part of the interval is equally likely, so the mean is the midpoint: $\frac{${N(a)} ${S(b)}}{2} = ${N((a + b) / 2)}$.`, { p: { a, b }, wrong: [[(b - a) / 2, 'sign'], [a + b, 'half']] })
  }),
  g('unif.2', 2, r => {
    const L = r.int(4, 10), a = r.int(0, 3), c = a + r.int(1, L - 2), d = Math.min(a + L, c + r.int(1, 3))
    return mc(R`$X$ is uniform on the interval from $${a}$ to $${a + L}$. What is $P(${c} \leq X \leq ${d})$?`, nopts((d - c) / L, [[(d - c) / (a + L), 'norm'], [d / (a + L), 'concept'], [1 / L, 'term'], [(d - c + 1) / (L + 1), 'index']]), 'Compare the length you want with the full length.', R`The wanted piece has length ${d - c} and the interval has length ${L}, so the chance is $${N((d - c) / L)}$. For a continuous variable we compare lengths, not counts.`, { p: { a, L, c, d } })
  }),
  g('unif.3', 3, r => {
    const L = r.pick([6, 12, 3, 2, 1, 18]), a = r.int(-2, 4)
    return mc(R`$X$ is uniform on an interval from $${N(a)}$ to $${N(a + L)}$. The variance is $\frac{(b - a)^2}{12}$, where $a$ and $b$ are the ends. What is $\text{Var}(${2}X)$?`, nopts(4 * L * L / 12, [[L * L / 12, 'early'], [2 * L * L / 12, 'square'], [L / 12, 'square'], [L, 'concept']]), 'Find the variance of X, then account for the scaling.', R`$\text{Var}(X) = \frac{${L * L}}{12}${N(L * L / 12) !== R`\frac{${L * L}}{12}` ? ` = ${N(L * L / 12)}` : ''}$. Doubling $X$ multiplies the variance by $4$, giving $${N(L * L / 3)}$.`, { p: { a, L } })
  }),
  g('unif.4', 3, r => {
    const n = r.int(2, 4), q = r.pick([2, 3]), nn = q === 3 ? Math.min(3, n) : n, v = 1 / q ** nn
    return mc(R`${nn} independent numbers are uniform between $0$ and $1$. What is the chance that all of them are below $${N(1 / q)}$?`, nopts(v, [[1 / q, 'early'], [1 - v, 'reverse'], [nn / q > 1 ? 1 / (nn * q) : nn / q, 'op'], [1 / (nn * q), 'op']]), 'Find the chance for one number, then combine independent events.', R`One number is below $${N(1 / q)}$ with chance $${N(1 / q)}$. All ${nn} together: $\left(${N(1 / q)}\right)^${nn} = ${N(v)}$. This is also the chance that the largest one is below $${N(1 / q)}$.`, { p: { n: nn, q } })
  }),
  g('gauss.1', 1, r => {
    const m = r.int(-5, 20), sd = r.int(1, 5), z = r.pick([-3, -2, -1, 1, 2, 3])
    return num(R`$X$ is Gaussian with mean $${N(m)}$ and standard deviation $${sd}$. What is the z score of $x = ${N(m + z * sd)}$?`, z, 'How many standard deviations away from the mean is it, and on which side?', R`$z = \frac{x - \mu}{\sigma}$ with mean $\mu$ and standard deviation $\sigma$. That is $${N(z * sd)}$ divided by $${sd}$, which is $${N(z)}$.`, { p: { m, sd, x: m + z * sd }, wrong: [[-z, 'sign'], [z * sd, 'norm']] })
  }),
  g('gauss.2', 2, r => {
    const m = r.pick([50, 60, 100, 20]), sd = r.pick([2, 5, 10]), k = r.int(1, 2), t = k === 1 ? 68 : 95
    return mc(R`Scores are Gaussian with mean $${m}$ and standard deviation $${sd}$. About what percent lie between $${m - k * sd}$ and $${m + k * sd}$?`, [[`About ${t}%`], [`About ${k === 1 ? 95 : 68}%`, 'concept'], [`About ${k === 1 ? 34 : 47.5}%`, 'half'], ['About 99.7%', 'concept']], 'Count how many standard deviations wide the range is on each side.', R`The range reaches ${k} standard deviation${k > 1 ? 's' : ''} to each side. The usual rule is 68, 95 and 99.7 percent for 1, 2 and 3.`, { p: { m, sd, lo: m - k * sd, hi: m + k * sd } })
  }),
  g('gauss.3', 3, r => {
    const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [4, 3, 5]]), m = r.int(1, 6), n = r.int(1, 6), sub = r.bool()
    return num(R`$X$ and $Y$ are independent Gaussians with standard deviations $${a}$ and $${b}$, and means $${m}$ and $${n}$. What is the standard deviation of $X ${sub ? '-' : '+'} Y$?`, c, 'Variances add, not standard deviations. Then go back.', R`The variance is $${a * a} + ${b * b} = ${c * c}$, so the standard deviation is $${c}$. The means play no role in the spread.`, { p: { a, b }, wrong: [[a + b, 'square'], [c * c, 'early'], [Math.abs(a - b), 'sign']] })
  }),
  s('gauss.4', 3, mc(R`In the Gaussian density, the exponent is $-\frac{(x - \mu)^2}{2\sigma^2}$, with mean $\mu$ and standard deviation $\sigma$. Maximizing the likelihood of data under this model is the same as minimizing what?`, [['The sum of squared errors'], ['The sum of absolute errors', 'concept'], ['The number of wrong labels', 'concept'], ['The sum of the data', 'concept']],
    'Take the log and keep only the part that depends on the mean.', R`The log turns products into sums, leaving $-\frac{1}{2\sigma^2}\sum (x_i - \mu)^2$. Maximizing it means making the squared errors small. That is why MSE matches Gaussian noise.`)),
  g('perm.1', 1, r => {
    const n = r.int(3, 5)
    return num(R`In how many orders can ${n} different books stand on a shelf?`, fact(n), 'How many choices are there for each spot, one after another?', R`${n} choices for the first spot, then one fewer each time: $${Array.from({ length: n }, (_, i) => n - i).join(' \\cdot ')} = ${fact(n)}$.`, { p: { n }, wrong: [[n * n, 'concept'], [n ** n, 'concept'], [n, 'concept']] })
  }),
  g('perm.2', 2, r => {
    const n = r.int(4, 10), v = n * (n - 1)
    return mc(R`From ${n} runners, in how many ways can first and second place be filled?`, nopts(v, [[v / 2, 'order'], [n * n, 'concept'], [2 * n, 'op'], [2 * n - 1, 'op']]), 'Does swapping the two runners give a different result?', R`There are ${n} choices for first and then ${n - 1} for second: $${v}$. First and second are different, so order matters and we do not divide by 2.`, { p: { n } })
  }),
  g('perm.3', 3, r => {
    const [w, c] = r.pick([['NOON', [2, 2]], ['LOOP', [2]], ['MOON', [2]], ['DADDY', [3]], ['EERIE', [3]], ['LEVEL', [2, 2]], ['SEES', [2, 2]]] as [string, number[]][]), n = w.length, d = c.map(fact).reduce((a, b) => a * b, 1)
    return num(R`How many different arrangements do the letters of ${w} have?`, fact(n) / d, 'Start as if all letters were different, then fix the repeats.', R`${n} letters give $${n}! = ${fact(n)}$ orders. Repeated letters can swap without changing the word, so divide by $${d}$ to get $${fact(n) / d}$.`, { p: { w }, wrong: [[fact(n), 'early'], [fact(n) / 2 === fact(n) / d ? fact(n) / 4 : fact(n) / 2, 'term']] })
  }),
  g('perm.4', 3, r => {
    const n = r.int(3, 5), v = 2 * fact(n - 1)
    return num(R`${n} friends stand in a line. Ana and Ben insist on standing next to each other. How many lines are possible?`, v, 'Glue the two together into one block. Then remember what can happen inside the block.', R`Treat the pair as one block, giving $${n - 1}! = ${fact(n - 1)}$ orders. Inside the block they can swap, so multiply by $2$ to get $${v}$.`, { p: { n }, wrong: [[fact(n - 1), 'half'], [fact(n), 'concept']] })
  }),
  g('comb.1', 1, r => {
    const n = r.int(4, 9)
    return num(R`How many pairs can be chosen from ${n} people, if order does not matter?`, ch(n, 2), 'Count ordered pairs first, then notice each pair was counted twice.', R`$\binom{${n}}{2} = \frac{${n} \cdot ${n - 1}}{2} = ${ch(n, 2)}$. Dividing by 2 removes the double count.`, { p: { n }, wrong: [[n * (n - 1), 'half'], [n * n / 2, 'index'], [2 * n, 'op']] })
  }),
  g('comb.2', 2, r => {
    const n = r.int(5, 7), v = ch(n, 3)
    return mc(R`In how many ways can you choose 3 toppings from ${n}, if order does not matter?`, nopts(v, [[n * (n - 1) * (n - 2), 'order'], [ch(n, 2) === v ? 3 * n : ch(n, 2), 'index'], [n * (n - 1) * (n - 2) / 3, 'formula'], [3 * n, 'op']]), 'Count ordered choices, then divide by the number of ways to order 3 things.', R`$\frac{${n} \cdot ${n - 1} \cdot ${n - 2}}{3 \cdot 2 \cdot 1} = ${v}$. Each group of 3 shows up in $6$ orders, so divide by $6$.`, { p: { n } })
  }),
  g('comb.3', 3, r => {
    const a = r.int(3, 5), b = r.int(2, 4), v = ch(a, 2) * b
    return num(R`A team needs 2 coders and 1 designer, chosen from ${a} coders and ${b} designers. How many teams are possible?`, v, 'Handle the two roles separately, then combine the counts.', R`There are $\binom{${a}}{2} = ${ch(a, 2)}$ ways to pick coders and ${b} ways to pick a designer. Independent choices multiply: $${v}$.`, { p: { a, b }, wrong: [[ch(a, 2) + b, 'op'], [a * (a - 1) * b, 'half'], [ch(a + b, 3), 'concept']] })
  }),
  g('comb.4', 3, r => {
    const n = r.int(3, 6)
    return num(R`A dataset has ${n} features. How many different nonempty subsets of features could you train on?`, 2 ** n - 1, 'Each feature is either in or out. Then check the word nonempty.', R`Each feature has 2 options, so there are $2^{${n}} = ${2 ** n}$ subsets. Removing the empty one leaves $${2 ** n - 1}$.`, { p: { n }, wrong: [[2 ** n, 'early'], [fact(n), 'concept'], [n * n, 'exp']] })
  }),

  // ---------------- estimation ----------------
  g('mle.1', 1, r => {
    const n = r.pick([5, 8, 10, 12, 20]), k = r.int(1, n - 1)
    return mc(R`A coin lands heads ${k} times in ${n} flips. What is the maximum likelihood estimate of the chance of heads?`, nopts(k / n, [[1 - k / n, 'reverse'], [1 / 2, 'concept'], [(k + 1) / (n + 2), 'concept'], [k / (n - k), 'norm']]), 'Which chance makes the seen data most likely?', R`The likelihood $p^{${k}}(1-p)^{${n - k}}$ peaks at the observed fraction, $${N(k / n)}$. MLE uses only the data, with no prior belief.`, { p: { k, n } })
  }),
  g('mle.2', 2, r => {
    const m = r.int(2, 8), a = r.nz(-2, 2), b = r.nz(-2, 2), x = [m + a, m + b, m - a - b]
    return num(R`Data $${x.map(N).join(', ')}$ come from a Gaussian with unknown mean. What is the MLE of the mean?`, m, 'The estimate that minimizes squared error is a familiar average.', R`Maximizing a Gaussian likelihood means minimizing squared errors, and the sample mean does that: $\frac{${sum(x)}}{3} = ${m}$.`, { p: { x }, wrong: [[sum(x), 'early'], [x.slice().sort((p, q) => p - q)[1], 'concept']] })
  }),
  s('mle.3', 3, ord(R`Order the steps for finding the MLE of a parameter $\theta$ from independent data.`, [R`Write the likelihood as a product over data points`, 'Take the log to turn the product into a sum', R`Differentiate with respect to $\theta$`, R`Set the derivative to zero and solve for $\theta$`], 'You simplify before you differentiate.', 'The log keeps the maximum in the same place but makes the derivative much easier, because products become sums.')),
  g('mle.4', 3, r => {
    const x = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3), m = Math.max(...x)
    return num(R`Data $${x.join(', ')}$ come from a uniform distribution between $0$ and an unknown $\theta$. What is the MLE of $\theta$?`, m, 'A smaller interval gives a higher density. How small can it get while still covering the data?', R`The likelihood is $\frac{1}{\theta^3}$ if $\theta$ covers every point, and $0$ otherwise. It wants $\theta$ as small as allowed, which is the largest point, $${m}$. Setting a derivative to zero fails here.`, { p: { x }, wrong: [[sum(x) / 3, 'concept'], [2 * sum(x) / 3, 'concept'], [sum(x), 'op']] })
  }),
  s('map.1', 1, mc('What does MAP estimation use that MLE does not?', [['A prior belief about the parameter'], ['The likelihood of the data', 'concept'], ['A test set', 'concept'], ['The gradient of the loss', 'concept']], 'Think about what Bayes adds to the likelihood.', 'MAP maximizes likelihood times prior. With a flat prior the two methods give the same answer.')),
  g('map.2', 2, r => {
    const k = r.int(1, 6), n = k + r.int(1, 5), a = r.int(2, 4), b = r.int(2, 4), v = (k + a - 1) / (n + a + b - 2)
    return mc(R`You see ${k} heads in ${n} flips. Your prior acts like ${a - 1} extra head${a > 2 ? 's' : ''} and ${b - 1} extra tail${b > 2 ? 's' : ''}. What is the MAP estimate of the chance of heads?`, nopts(v, [[k / n, 'term'], [(k + a - 1) / n, 'norm'], [(a - 1) / (a + b - 2), 'concept'], [1 - v, 'reverse']]), 'Add the pretend flips to the real ones, then take the fraction of heads.', R`Total heads: ${k + a - 1}. Total flips: ${n + a + b - 2}. The estimate is $${N(v)}$, pulled from the data value $${N(k / n)}$ toward the prior.`, { p: { k, n, h: a - 1, t: b - 1 } })
  }),
  s('map.3', 3, mc(R`Linear regression with Gaussian noise and a Gaussian prior centered at zero on the weights gives which method as its MAP estimate?`, [['Ridge regression'], ['Lasso regression', 'concept'], ['Plain least squares', 'term'], ['Logistic regression', 'concept']], 'Take minus the log of the prior and see what penalty appears.', R`Minus the log of a Gaussian prior is a squared penalty on the weights, which is ridge. A Laplace prior gives an absolute value penalty, which is lasso.`)),
  s('map.4', 3, mc('You collect more and more data while keeping the same prior (which allows every parameter value). What happens to the MAP estimate?', [['It gets closer to the MLE'], ['It gets closer to the prior mean', 'reverse'], ['It stays halfway between prior and data', 'concept'], ['It becomes random', 'concept']], 'Compare how fast the likelihood grows with how the prior behaves.', 'The log likelihood has one term per data point, while the prior adds only one fixed term. With enough data the likelihood wins.')),
  s('hoef.1', 1, mc(R`Hoeffding's inequality bounds the chance that a sample mean is far from the true mean. What does it require?`, [['Independent samples with bounded values'], ['Samples from a Gaussian', 'concept'], ['A known variance', 'concept'], ['At least 30 samples', 'over']], 'Think about which condition keeps any single sample from being extreme.', 'It works for any distribution as long as the values stay in a known range and are independent. That is what makes it so useful for test error.')),
  g('hoef.2', 2, r => {
    const n = r.pick([50, 100, 200, 500]), e = r.pick([0.1, 0.2]), k = Math.round(2 * n * e * e * 1e6) / 1e6
    return num(R`For values between $0$ and $1$, the bound is $2e^{-2n\varepsilon^2}$, with $n$ samples and error size $\varepsilon$. It has the form $2e^{-k}$. For $n = ${n}$ and $\varepsilon = ${e}$, what is $k$?`, k, 'Square the error size first, then multiply.', R`$\varepsilon^2 = ${Math.round(e * e * 100) / 100}$, so $k = 2 \cdot ${n} \cdot ${Math.round(e * e * 100) / 100} = ${N(k)}$.`, { p: { n, e }, wrong: [[2 * n * e, 'square'], [k / 2, 'half']] })
  }),
  g('hoef.3', 3, r => {
    const m = r.int(3, 7), e = r.pick([0.05, 0.1, 0.2]), lo = Math.round((m / 10 - e) * 100) / 100, hi = Math.round((m / 10 + e) * 100) / 100, d = r.pick([90, 95, 99])
    const f = (a: number, b: number) => `From ${+a.toFixed(2)} to ${+b.toFixed(2)}`
    return mc(R`A Hoeffding bound says that with ${d}% confidence, the sample mean is within $\varepsilon = ${e}$ of the true mean. The sample mean is $${m / 10}$. What range do you report for the true mean?`, [[f(lo, hi)], [`Just ${e}`, 'early'], [f(m / 10 - e / 2, m / 10 + e / 2), 'half'], [f(m / 10, hi), 'term']], 'You already have the error size. One more step turns it into a range.', R`The true mean lies within $\varepsilon$ on both sides, so the range is $${m / 10} - ${e}$ to $${m / 10} + ${e}$. Stopping at $\varepsilon$ gives a width, not an answer about the mean.`, { p: { m: m / 10, e } })
  }),
  g('hoef.4', 3, r => {
    const n = r.pick([100, 200, 250, 500, 1000]), k = r.pick([2, 3, 10])
    return num(R`The Hoeffding error size $\varepsilon$ is proportional to $\frac{1}{\sqrt{n}}$, with $n$ samples. You have ${n} samples. How many do you need to make $\varepsilon$ ${k} times smaller?`, n * k * k, 'To shrink a square root, think about what must happen inside it.', R`Dividing $\varepsilon$ by ${k} needs $\sqrt{n}$ to grow ${k} times, so $n$ grows $${k * k}$ times: $${n * k * k}$. Precision is expensive.`, { p: { n, k }, wrong: [[n * k, 'square'], [n * k * 2, 'formula']] })
  }),
  s('hoef.5', 3, spot(R`Building a range for a true mean from $n$ samples between $0$ and $1$, with failure chance $\delta$. Tap the first wrong line.`, [R`Set $2e^{-2n\varepsilon^2} = \delta$`, R`So $2n\varepsilon^2 = \ln\frac{2}{\delta}$`, R`So $\varepsilon = \sqrt{\frac{1}{2n}\ln\frac{2}{\delta}}$`, R`So the true mean is $\varepsilon$`], 3, 'Ask what the error size actually measures.', R`$\varepsilon$ is only the distance allowed. The final range is $\bar{x} - \varepsilon$ to $\bar{x} + \varepsilon$, where $\bar{x}$ is the sample mean.`, { tag: 'early' })),
]

export const examples: Record<string, Example> = {
  prules: { q: 'You roll a fair die 2 times. What is the chance of at least one 6?', steps: [R`No 6 on one roll has chance $\frac{5}{6}$.`, R`No 6 on both rolls: $\frac{5}{6} \cdot \frac{5}{6} = \frac{25}{36}$.`, R`At least one 6: $1 - \frac{25}{36} = \frac{11}{36}$.`] },
  cond: { q: 'A card is a face card (J, Q or K). What is the chance it is a king?', steps: ['The world is now only the 12 face cards.', 'Four of them are kings.', R`The chance is $\frac{4}{12} = \frac{1}{3}$.`] },
  bayesr: { q: R`20 percent of emails are spam. The word "free" is in 50 percent of spam and 10 percent of other mail. An email has "free". How likely is spam?`, steps: ['Imagine 100 emails: 20 spam and 80 normal.', 'With the word: 10 spam and 8 normal.', R`The chance of spam is $\frac{10}{18} = \frac{5}{9}$.`] },
  rv: { q: R`$X$ takes values $1, 2, 3$ with weights $1, 1, 2$. Find $P(X \geq 2)$.`, steps: [R`The weights add to $4$, so the probabilities are $\frac{1}{4}, \frac{1}{4}, \frac{1}{2}$.`, R`Add the ones that count: $\frac{1}{4} + \frac{1}{2}$.`, R`The answer is $\frac{3}{4}$.`] },
  expect: { q: 'You roll a fair die and win double the number shown, minus 1. What is the expected win?', steps: [R`The expected roll is $\frac{7}{2}$.`, R`Double it: $7$.`, R`Subtract $1$: the expected win is $6$.`] },
  var: { q: R`$X$ is $1$ or $5$ with equal chance. Find $\text{Var}(X)$.`, steps: [R`The mean is $3$.`, R`Each value is $2$ away, so the squared distance is $4$ both times.`, R`The variance is the average squared distance, $4$.`] },
  cov: { q: R`$\text{Var}(X) = 2$, $\text{Var}(Y) = 5$, $\text{Cov}(X, Y) = 1$. Find $\text{Var}(X + Y)$.`, steps: [R`Expand like a square: $\text{Var}(X) + \text{Var}(Y) + 2\text{Cov}(X, Y)$.`, R`Plug in: $2 + 5 + 2$.`, R`The answer is $9$.`] },
  bern: { q: R`$X$ is Bernoulli with $p = \frac{1}{10}$. Find its mean and variance.`, steps: [R`The mean is $p = \frac{1}{10}$.`, R`The variance is $p(1 - p) = \frac{1}{10} \cdot \frac{9}{10}$.`, R`That is $\frac{9}{100}$.`] },
  binom: { q: 'A fair coin is flipped 3 times. What is the chance of exactly 2 heads?', steps: ['The single tail can be in any of 3 spots, so 3 outcomes work.', R`There are $2^3 = 8$ outcomes.`, R`The chance is $\frac{3}{8}$.`] },
  unif: { q: R`$X$ is uniform from $2$ to $8$. Find $P(X > 5)$ and $E[X]$.`, steps: [R`The interval has length $6$ and the part above $5$ has length $3$.`, R`$P(X > 5) = \frac{1}{2}$.`, R`The mean is the midpoint, $5$.`] },
  gauss: { q: 'Heights are Gaussian with mean 170 and standard deviation 10. About what percent are above 190?', steps: [R`$190$ is $2$ standard deviations above the mean.`, 'About 95 percent lie within 2, so 5 percent lie outside.', 'Half of that is on the high side: about 2.5 percent.'] },
  perm: { q: 'How many arrangements do the letters of BOOK have?', steps: [R`Four letters give $4! = 24$ orders.`, 'The two O letters can swap without changing anything.', R`Divide by $2$: there are $12$.`] },
  comb: { q: 'How many ways are there to choose 2 boys from 4 and 2 girls from 3?', steps: [R`Boys: $\binom{4}{2} = 6$.`, R`Girls: $\binom{3}{2} = 3$.`, R`Multiply: $18$.`] },
  mle: { q: 'A coin gives 7 heads in 10 flips. What is the MLE of the chance of heads?', steps: [R`The log likelihood is $7\ln p + 3\ln(1-p)$.`, R`Its slope is zero when $\frac{7}{p} = \frac{3}{1-p}$.`, R`Solving gives $p = \frac{7}{10}$, the observed fraction.`] },
  map: { q: 'You see 1 head in 1 flip. Your prior acts like 1 extra head and 1 extra tail. What are the MLE and the MAP estimate?', steps: [R`The MLE is $1$, which claims tails is impossible.`, 'With the pretend flips there are 2 heads in 3 flips.', R`The MAP estimate is $\frac{2}{3}$, which is more careful.`] },
  hoef: { q: R`With 95% confidence the error size is $\varepsilon = 0.03$, and the test accuracy is $0.90$. What do you conclude?`, steps: ['The error size is only the allowed distance.', 'Subtract it and add it to the measured accuracy.', 'The true accuracy is between 0.87 and 0.93 with 95% confidence.'] },
}
