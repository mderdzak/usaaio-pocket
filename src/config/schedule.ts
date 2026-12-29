/**
 * THE TOPIC SCHEDULE. Edit the numbers to move a topic to another plan day.
 * Day 1 is DEFAULT_DAY_1. Each person can also shift topics for themselves in Settings.
 *
 * Note: the Daily Set is built from this file, so editing it changes future Daily Sets for everyone.
 */
export const DEFAULT_DAY_1 = '2026-11-30'

export const SCHEDULE: Record<string, number> = {
  // Linear algebra
  vectors: 2,
  matmul: 3,
  systems: 4,
  eigen: 8,
  eigdecomp: 9,
  orthogonal: 11,
  svd: 13,
  // Calculus and optimization
  partials: 15,
  matcalc: 17,
  descent: 18,
  lagrange: 19,
  chainrule: 20,
  // Probability and statistics
  bayes: 22,
  randomvars: 23,
  distributions: 25,
  estimation: 27,
  // Python data tools
  numpy: 28,
  plotting: 29,
  // Classical machine learning
  linreg: 30,
  regular: 31,
  logistic: 34,
  svm: 36,
  kernels: 37,
  knn: 38,
  trees: 39,
  ensembles: 40,
  evaluation: 42,
  kmeans: 43,
  pca: 44,
  // Deep learning
  mlp: 50,
  forward: 51,
  backprop: 52,
  softmaxgrad: 53,
  normdrop: 54,
  // PyTorch and CNNs
  tensors: 57,
  modules: 58,
  dataloader: 59,
  training: 60,
  optimizers: 61,
  conv: 64,
  sizes: 65,
  cnntorch: 66,
}
