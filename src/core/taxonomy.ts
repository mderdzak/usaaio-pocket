import { SCHEDULE } from '../config/schedule'

export interface Subtopic { id: string; name: string; topic: string }
export interface Topic { id: string; name: string; unit: string; section: string; day: number; subs: Subtopic[] }
export interface Unit { id: string; name: string; section: string; topics: Topic[] }
export interface Section { id: string; name: string; units: Unit[] }

type Raw = [string, string, [string, string, [string, string][]][]]
const raw: [string, string, Raw[]][] = [
  ['math', 'Math', [
    ['linalg', 'Linear algebra', [
      ['vectors', 'Vectors', [['dot', 'Dot product'], ['norms', 'L1 and L2 norms'], ['cosine', 'Cosine similarity']]],
      ['matmul', 'Matrix multiplication', [['matprod', 'Matrix multiplication'], ['affine', 'Affine maps'], ['matshapes', 'Matrix shapes']]],
      ['systems', 'Rank, inverse and Ax = b', [['rank', 'Rank'], ['inverse', 'Inverse'], ['det', 'Determinant'], ['indep', 'Linear independence'], ['axb', 'Solving Ax = b']]],
      ['eigen', 'Eigenvalues and eigenvectors', [['eigval', 'Eigenvalues'], ['eigvec', 'Eigenvectors']]],
      ['eigdecomp', 'Eigendecomposition and definiteness', [['eigdec', 'Eigendecomposition'], ['symm', 'Symmetric matrices'], ['posdef', 'Positive definite matrices']]],
      ['orthogonal', 'Orthogonality and projections', [['orth', 'Orthogonality'], ['proj', 'Projections']]],
      ['svd', 'SVD and low rank approximation', [['svdc', 'SVD'], ['lowrank', 'Low rank approximation']]],
    ]],
    ['calc', 'Calculus and optimization', [
      ['partials', 'Partial derivatives and gradients', [['partial', 'Partial derivatives'], ['grad', 'Gradients'], ['dirder', 'Directional derivatives']]],
      ['matcalc', 'Matrix calculus and Hessian', [['mcalc', 'Matrix calculus'], ['hess', 'Hessian']]],
      ['descent', 'Gradient descent and convexity', [['gd', 'Gradient descent'], ['lr', 'Learning rates'], ['convex', 'Convexity']]],
      ['lagrange', 'Lagrange multipliers and duality', [['lagr', 'Lagrange multipliers'], ['dual', 'Duality basics']]],
      ['chainrule', 'Chain rule and Jacobians', [['mchain', 'Multivariable chain rule'], ['jac', 'Jacobians']]],
    ]],
    ['prob', 'Probability and statistics', [
      ['bayes', 'Probability and Bayes', [['prules', 'Probability rules'], ['cond', 'Conditional probability'], ['bayesr', "Bayes' rule"]]],
      ['randomvars', 'Random variables', [['rv', 'Random variables'], ['expect', 'Expectation'], ['var', 'Variance'], ['cov', 'Covariance']]],
      ['distributions', 'Distributions and counting', [['bern', 'Bernoulli'], ['binom', 'Binomial'], ['unif', 'Uniform'], ['gauss', 'Gaussian'], ['perm', 'Permutations'], ['comb', 'Combinations']]],
      ['estimation', 'Estimation and Hoeffding', [['mle', 'MLE'], ['map', 'MAP'], ['hoef', "Hoeffding's inequality"]]],
    ]],
  ]],
  ['ai', 'AI', [
    ['ml', 'Classical machine learning', [
      ['linreg', 'Linear regression', [['lreg', 'Linear regression'], ['mse', 'MSE'], ['normaleq', 'Normal equation']]],
      ['regular', 'Regression training and regularization', [['gdreg', 'Gradient descent for regression'], ['scaling', 'Feature scaling'], ['poly', 'Polynomial features'], ['ridge', 'Ridge'], ['lasso', 'Lasso']]],
      ['logistic', 'Logistic regression and losses', [['logreg', 'Logistic regression'], ['xent', 'Cross entropy'], ['mae', 'MAE'], ['hinge', 'Hinge loss']]],
      ['svm', 'Support vector machines', [['margin', 'SVM margin'], ['soft', 'Soft margin'], ['cparam', 'The C parameter']]],
      ['kernels', 'SVM dual and kernels', [['svmdual', 'SVM dual'], ['kern', 'Kernels']]],
      ['knn', 'kNN and dimensionality', [['knnc', 'kNN'], ['curse', 'Curse of dimensionality']]],
      ['trees', 'Decision trees', [['tree', 'Decision trees'], ['entropy', 'Entropy'], ['gini', 'Gini'], ['infogain', 'Information gain']]],
      ['ensembles', 'Ensembles', [['bag', 'Bagging'], ['forest', 'Random forests'], ['boost', 'Boosting']]],
      ['evaluation', 'Evaluation', [['biasvar', 'Bias and variance'], ['cv', 'Cross validation'], ['precision', 'Precision'], ['recall', 'Recall'], ['f1', 'F1'], ['auc', 'ROC AUC']]],
      ['kmeans', 'k means clustering', [['km', 'k means'], ['kmpp', 'k means++']]],
      ['pca', 'PCA', [['pcac', 'PCA'], ['explvar', 'Explained variance']]],
    ]],
    ['dl', 'Deep learning', [
      ['mlp', 'MLPs and activations', [['mlps', 'MLPs'], ['relu', 'ReLU'], ['sigmoid', 'Sigmoid'], ['tanh', 'Tanh'], ['softmax', 'Softmax']]],
      ['forward', 'Forward pass', [['fwd', 'Forward pass']]],
      ['backprop', 'Backpropagation', [['bp', 'Backpropagation']]],
      ['softmaxgrad', 'Softmax gradient and initialization', [['smce', 'Softmax with cross entropy gradient'], ['init', 'Weight initialization']]],
      ['normdrop', 'Batch norm and dropout', [['bn', 'Batch norm'], ['drop', 'Dropout'], ['traineval', 'Train versus eval behavior']]],
    ]],
    ['torch', 'PyTorch and CNNs', [
      ['tensors', 'Tensors and autograd', [['tens', 'Tensors'], ['tshape', 'Tensor shapes'], ['autograd', 'Autograd']]],
      ['modules', 'Building modules', [['nnmod', 'nn.Module'], ['nnlin', 'nn.Linear'], ['nnseq', 'nn.Sequential']]],
      ['dataloader', 'Datasets and loaders', [['dset', 'Dataset'], ['dload', 'DataLoader']]],
      ['training', 'Training loops', [['loop', 'Training loop order'], ['tmode', 'train() versus eval()'], ['nograd', 'no_grad()']]],
      ['optimizers', 'Optimizers', [['sgd', 'SGD'], ['momentum', 'Momentum'], ['adam', 'Adam']]],
      ['conv', 'Convolution', [['convop', 'Convolution'], ['ckern', 'Convolution kernels'], ['chan', 'Channels']]],
      ['sizes', 'CNN sizes and parameters', [['pad', 'Padding'], ['stride', 'Stride'], ['pool', 'Pooling'], ['outsize', 'Output size'], ['params', 'Parameter counts']]],
      ['cnntorch', 'CNNs in PyTorch', [['cnnpt', 'CNNs in PyTorch'], ['trace', 'Tracing shapes']]],
    ]],
  ]],
  ['python', 'Python', [
    ['pydata', 'Python data tools', [
      ['numpy', 'NumPy and pandas', [['broadcast', 'NumPy broadcasting'], ['axisred', 'NumPy axis reductions'], ['masks', 'NumPy boolean masks'], ['pandas', 'pandas']]],
      ['plotting', 'Plotting and scikit-learn', [['mpl', 'matplotlib'], ['sns', 'seaborn'], ['sk', 'scikit-learn API']]],
    ]],
  ]],
]

export const SECTIONS: Section[] = raw.map(([sid, sname, units]) => ({
  id: sid, name: sname,
  units: units.map(([uid, uname, topics]) => ({
    id: uid, name: uname, section: sid,
    topics: topics.map(([tid, tname, subs]) => ({
      id: tid, name: tname, unit: uid, section: sid, day: SCHEDULE[tid],
      subs: subs.map(([id, name]) => ({ id, name, topic: tid })),
    })),
  })),
}))
export const UNITS = SECTIONS.flatMap(s => s.units)
export const TOPICS = UNITS.flatMap(u => u.topics)
export const SUBTOPICS = TOPICS.flatMap(t => t.subs)
export const topicById = new Map(TOPICS.map(t => [t.id, t]))
export const subById = new Map(SUBTOPICS.map(s => [s.id, s]))
export const unitById = new Map(UNITS.map(u => [u.id, u]))
export const sectionById = new Map(SECTIONS.map(s => [s.id, s]))
