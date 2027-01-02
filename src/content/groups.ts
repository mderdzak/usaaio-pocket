import type { Maker } from './group-problems'

/**
 * FORMULA GROUPS. This is the only file to edit for a new group: the screens, the rotation and the links read everything from here.
 *
 * To add a group, copy a block, give it the next number and give each concept a new id. Never reuse or rename an id, because saved
 * progress is kept under it. `problem` names the generator in group-problems.ts that makes the numbers. A new kind of problem
 * needs a new generator there, and a second method to check it in tests/unit/groups-problems.test.ts.
 *
 * Text may hold $inline math$. Use no dashes in sentences.
 */
export interface Concept {
  id: string
  /** Shown alone on the recall screen, so it must not give the formula away. */
  name: string
  /** One line of math each. */
  tex: string[]
  vars: [symbol: string, meaning: string][]
  /** One sentence on why it works. */
  why: string
  mistakes: string[]
  problem: Maker
}
export interface Group { n: number; concepts: Concept[] }
const R = String.raw

export const GROUPS: Group[] = [
  {
    n: 1,
    concepts: [
      {
        id: 'projection', name: 'Projection of $b$ onto $a$', problem: 'projection',
        tex: [R`\text{proj} = \frac{a \cdot b}{a \cdot a} \, a`],
        vars: [['b', 'the vector being projected'], ['a', 'the vector that gives the direction'], [R`\text{proj}`, 'the part of $b$ that lies along $a$, which is a vector']],
        why: 'What is left of $b$ after taking the projection away must be perpendicular to $a$, and only this multiple of $a$ makes that true.',
        mistakes: ['Leaving the answer as a number instead of a vector along $a$.'],
      },
      {
        id: 'directional', name: R`Directional derivative of $f$ in the direction of $d$`, problem: 'directional',
        tex: [R`D_u f = \nabla f \cdot u`, R`u = \frac{d}{\|d\|}`],
        vars: [[R`\nabla f`, 'the gradient of $f$ at the point'], ['d', 'the direction you are given, of any length'], ['u', 'the same direction with length 1'], ['D_u f', 'how fast $f$ changes per unit of distance along $u$']],
        why: 'A tiny step along $u$ changes each coordinate by its entry of $u$, and the dot product with the gradient adds up what those changes do to $f$.',
        mistakes: ['Not making the direction length 1.'],
      },
      {
        id: 'descent', name: 'Gradient descent update', problem: 'descent',
        tex: [R`x_{\text{new}} = x - \eta \, f'(x)`],
        vars: [['x', 'where you are now'], [R`x_{\text{new}}`, 'where you are after one step'], [R`\eta`, 'the learning rate, a positive number'], ["f'(x)", 'the slope of $f$ at $x$']],
        why: 'The slope points uphill, so moving against it goes downhill as long as the step is small enough.',
        mistakes: ['A sign slip: adding the step instead of subtracting it.', R`Giving one endpoint when the question asks for the full range of $\eta$.`],
      },
      {
        id: 'lagrange', name: 'Lagrange condition', problem: 'lagrange',
        tex: [R`\nabla f = \lambda \nabla g`, R`g(x, y) = c`],
        vars: [['f', 'the function you maximize or minimize'], ['g(x, y) = c', 'the constraint'], [R`\lambda`, 'the multiplier, a number you solve for'], [R`\nabla f, \nabla g`, 'the two gradients at the best point']],
        why: 'At the best point no step along the constraint can improve $f$, so the gradient of $f$ must line up with the gradient of $g$.',
        mistakes: ['Giving $x$ and $y$ when the question asks for the maximum value.'],
      },
    ],
  },
  {
    n: 2,
    concepts: [
      {
        id: 'matgrad', name: R`Gradients of $a^T x$, $x^T A x$ and $\|Ax - b\|^2$`, problem: 'matgrad',
        tex: [R`\nabla (a^T x) = a`, R`\nabla (x^T A x) = (A + A^T) x`, R`\nabla \|Ax - b\|^2 = 2 A^T (Ax - b)`],
        vars: [['x', 'the vector of variables'], ['a, b', 'fixed vectors'], ['A', 'a fixed matrix'], ['A^T', 'its transpose, with rows and columns swapped'], ['(A + A^T)x', 'becomes $2Ax$ when $A$ is symmetric']],
        why: 'Each entry of the gradient is how fast the output changes with one entry of $x$, and writing those sums together gives these products.',
        mistakes: [R`For $\|Ax - b\|^2$: forgetting the 2 or the transpose, or a sign slip in $Ax - b$.`, 'Using $2Ax$ when $A$ is not symmetric.'],
      },
      {
        id: 'jacobian', name: 'Jacobian shape and the chain rule for Jacobians', problem: 'jacobian',
        tex: [R`F : \mathbb{R}^n \to \mathbb{R}^m \text{ has an } m \times n \text{ Jacobian}`, R`J_{F \circ G}(x) = J_F(G(x)) \, J_G(x)`],
        vars: [['n', 'the number of inputs of $F$, which gives the columns'], ['m', 'the number of outputs of $F$, which gives the rows'], ['J_F', 'the matrix of all partial derivatives of $F$'], [R`F \circ G`, 'do $G$ first, then $F$']],
        why: 'Close to a point each function acts like its Jacobian matrix, and doing $G$ first and then $F$ multiplies them with $G$ on the right.',
        mistakes: ['Multiplying in the wrong order.', 'Giving the wrong shape, such as inputs by outputs.'],
      },
      {
        id: 'logistic', name: 'Logistic regression: the sigmoid, and the gradient of the cross entropy loss for one example', problem: 'logistic',
        tex: [R`\sigma(z) = \frac{1}{1 + e^{-z}}`, R`\nabla_w L = (\sigma(w^T x) - y) \, x`],
        vars: [['x', 'the inputs of one example'], ['y', 'its label, 0 or 1'], ['w', 'the weights'], ['z', 'any number, here $w^T x$'], [R`\sigma`, 'the sigmoid, which turns a number into a probability'], ['L', 'the cross entropy loss of this example']],
        why: 'The slope of the sigmoid cancels against the slope of the log loss, so only the error times the input is left.',
        mistakes: [R`Using $y - \sigma$ instead of $\sigma - y$.`, 'Forgetting to multiply by $x$.'],
      },
      {
        id: 'posdef', name: R`Positive definite test for a symmetric $2 \times 2$ matrix`, problem: 'posdef',
        tex: [R`\text{trace}(A) > 0`, R`\det(A) > 0`],
        vars: [['A', R`a symmetric $2 \times 2$ matrix`], [R`\text{trace}(A)`, 'the sum of the two diagonal entries'], [R`\det(A)`, 'the product of the diagonal entries minus the product of the other two']],
        why: 'The trace is the sum of the two eigenvalues and the determinant is their product, so both are positive exactly when both eigenvalues are positive.',
        mistakes: ['Checking only the determinant.'],
      },
    ],
  },
  {
    n: 3,
    concepts: [
      {
        id: 'variance', name: 'Variance of $aX + bY$ for independent $X$ and $Y$', problem: 'variance',
        tex: [R`\begin{aligned} &\text{Var}(aX + bY) \\ &\quad = a^2 \, \text{Var}(X) + b^2 \, \text{Var}(Y) \end{aligned}`],
        vars: [['X, Y', 'independent random variables'], ['a, b', 'fixed numbers, which may be negative'], [R`\text{Var}`, 'the variance, the average squared distance from the mean']],
        why: 'Variance measures squared distance, so a factor comes out squared, and independence removes the term that mixes $X$ and $Y$.',
        mistakes: ['Subtracting when there is a minus sign.', 'Not squaring the numbers in front.'],
      },
      {
        id: 'binomial', name: 'Binomial probability of exactly $k$ successes', problem: 'binomial',
        tex: [R`P(k) = \binom{n}{k} \, p^k \, (1 - p)^{n - k}`],
        vars: [['n', 'the number of independent tries'], ['k', 'the number of successes'], ['p', 'the chance of success on each try'], [R`\binom{n}{k}`, 'the number of ways to choose which $k$ tries succeed, also written $C(n, k)$']],
        why: 'Every order with $k$ successes has the same probability, and $C(n, k)$ counts those orders.',
        mistakes: ['Forgetting $C(n, k)$.'],
      },
      {
        id: 'map', name: R`MAP estimate for a coin with a $\text{Beta}(a, b)$ prior`, problem: 'map',
        tex: [R`\hat{p} = \frac{k + a - 1}{n + a + b - 2}`],
        vars: [[R`\hat{p}`, 'the most likely chance of heads after seeing the flips'], ['k', 'the number of heads'], ['n', 'the number of flips'], ['a, b', 'the two numbers of the Beta prior']],
        why: 'The prior acts like $a - 1$ extra heads and $b - 1$ extra tails, so the estimate is the share of heads after adding them.',
        mistakes: ['Forgetting the minus 1 on top or the minus 2 at the bottom.'],
      },
      {
        id: 'hoeffding', name: 'Hoeffding bound for independent samples between 0 and 1', problem: 'hoeffding',
        tex: [R`P(|\bar{x} - \mu| \ge \varepsilon) \le 2 e^{-2 n \varepsilon^2}`],
        vars: [[R`\bar{x}`, 'the average of the samples'], [R`\mu`, 'the true mean'], [R`\varepsilon`, 'the error you allow'], ['n', 'the number of samples']],
        why: 'Independent samples that stay between 0 and 1 rarely all lean the same way, and the 2 in front covers errors on both sides.',
        mistakes: ['Forgetting the 2 in front.', 'Rounding $n$ down instead of up.'],
      },
    ],
  },
]
