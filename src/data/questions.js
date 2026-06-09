export const EXAM_YEARS = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]

export function getQuestionsCount(year) {
  return year >= 2021 ? 22 : 23
}

export const MAX_QUESTIONS = 23

export const outlineData = [
  {
    id: 'calculus',
    label: '高等数学',
    children: [
      {
        id: 'func-limit-cont',
        label: '第一章 函数、极限、连续',
        children: [
          { id: 'func-concept', label: '函数的概念与性质' },
          { id: 'limit-concept', label: '极限的概念与性质' },
          { id: 'limit-seq', label: '数列极限' },
          { id: 'limit-func', label: '函数极限' },
          { id: 'limit-calc', label: '极限的计算' },
          { id: 'limit-inf', label: '无穷小与无穷大' },
          { id: 'continuity', label: '函数的连续性' },
        ],
      },
      {
        id: 'derivative-diff',
        label: '第二章 导数与微分',
        children: [
          { id: 'derivative-def', label: '导数的概念' },
          { id: 'derivative-rule', label: '求导法则与公式' },
          { id: 'higher-derivative', label: '高阶导数' },
          { id: 'implicit-param', label: '隐函数与参数方程求导' },
          { id: 'differential', label: '微分及其应用' },
        ],
      },
      {
        id: 'mean-value-app',
        label: '第三章 微分中值定理与导数应用',
        children: [
          { id: 'mean-value', label: '微分中值定理' },
          { id: 'lhopital', label: '洛必达法则' },
          { id: 'taylor', label: '泰勒公式' },
          { id: 'monotone-extreme', label: '单调性与极值' },
          { id: 'convexity-inflection', label: '凹凸性与拐点' },
          { id: 'curve-sketch', label: '函数图形描绘' },
        ],
      },
      {
        id: 'integral-indef',
        label: '第四章 不定积分',
        children: [
          { id: 'indef-concept', label: '不定积分概念与性质' },
          { id: 'substitution', label: '换元积分法' },
          { id: 'integration-by-parts', label: '分部积分法' },
          { id: 'rational-integral', label: '有理函数积分' },
        ],
      },
      {
        id: 'integral-def',
        label: '第五章 定积分及其应用',
        children: [
          { id: 'def-integral-concept', label: '定积分的概念与性质' },
          { id: 'fundamental-thm', label: '微积分基本定理' },
          { id: 'def-integral-calc', label: '定积分计算' },
          { id: 'improper-integral', label: '反常积分' },
          { id: 'integral-app-area', label: '平面图形面积' },
          { id: 'integral-app-volume', label: '旋转体体积' },
          { id: 'integral-app-arc', label: '弧长与侧面积' },
        ],
      },
      {
        id: 'ode',
        label: '第六章 常微分方程',
        children: [
          { id: 'ode-separable', label: '可分离变量方程' },
          { id: 'ode-first-linear', label: '一阶线性微分方程' },
          { id: 'ode-bernoulli', label: '伯努利方程' },
          { id: 'ode-second-const', label: '二阶常系数线性方程' },
          { id: 'ode-euler', label: '欧拉方程' },
        ],
      },
      {
        id: 'multivar',
        label: '第七章 多元函数微分学',
        children: [
          { id: 'partial-derivative', label: '偏导数与全微分' },
          { id: 'multivar-composite', label: '多元复合函数求导' },
          { id: 'multivar-implicit', label: '隐函数求导' },
          { id: 'multivar-extreme', label: '多元函数极值' },
          { id: 'lagrange', label: '拉格朗日乘数法' },
        ],
      },
      {
        id: 'multi-integral',
        label: '第八章 重积分',
        children: [
          { id: 'double-integral', label: '二重积分' },
          { id: 'triple-integral', label: '三重积分' },
        ],
      },
      {
        id: 'line-surface',
        label: '第九章 曲线积分与曲面积分',
        children: [
          { id: 'line-integral-1', label: '第一类曲线积分' },
          { id: 'line-integral-2', label: '第二类曲线积分' },
          { id: 'green-formula', label: '格林公式' },
          { id: 'surface-integral', label: '曲面积分' },
          { id: 'gauss-stokes', label: '高斯与斯托克斯公式' },
        ],
      },
      {
        id: 'series',
        label: '第十章 无穷级数',
        children: [
          { id: 'series-concept', label: '级数的概念与性质' },
          { id: 'series-positive', label: '正项级数审敛法' },
          { id: 'series-general', label: '一般项级数' },
          { id: 'power-series', label: '幂级数' },
          { id: 'fourier-series', label: '傅里叶级数' },
        ],
      },
    ],
  },
  {
    id: 'linear-algebra',
    label: '线性代数',
    children: [
      {
        id: 'det',
        label: '第一章 行列式',
        children: [
          { id: 'det-concept', label: '行列式的定义与性质' },
          { id: 'det-calc', label: '行列式计算' },
          { id: 'det-special', label: '特殊行列式' },
        ],
      },
      {
        id: 'matrix',
        label: '第二章 矩阵',
        children: [
          { id: 'matrix-ops', label: '矩阵运算' },
          { id: 'matrix-inverse', label: '逆矩阵' },
          { id: 'elementary-ops', label: '初等变换与初等矩阵' },
          { id: 'matrix-rank', label: '矩阵的秩' },
        ],
      },
      {
        id: 'vector',
        label: '第三章 向量',
        children: [
          { id: 'linear-dep', label: '线性相关与线性无关' },
          { id: 'vector-rank', label: '向量组的秩与极大无关组' },
        ],
      },
      {
        id: 'linear-eq',
        label: '第四章 线性方程组',
        children: [
          { id: 'eq-solvability', label: '方程组的有解判定' },
          { id: 'eq-solution-struct', label: '解的结构' },
          { id: 'eq-homo', label: '齐次方程组' },
          { id: 'eq-nonhomo', label: '非齐次方程组' },
        ],
      },
      {
        id: 'eigen',
        label: '第五章 特征值与特征向量',
        children: [
          { id: 'eigen-calc', label: '特征值与特征向量求解' },
          { id: 'similar-diag', label: '相似对角化' },
          { id: 'real-symmetric', label: '实对称矩阵' },
        ],
      },
      {
        id: 'quadratic-form',
        label: '第六章 二次型',
        children: [
          { id: 'qf-standard', label: '化标准形' },
          { id: 'qf-positive-def', label: '正定二次型' },
        ],
      },
    ],
  },
  {
    id: 'probability',
    label: '概率论与数理统计',
    children: [
      {
        id: 'prob-event',
        label: '第一章 随机事件与概率',
        children: [
          { id: 'event-ops', label: '事件的关系与运算' },
          { id: 'prob-axiom', label: '概率的公理化定义' },
          { id: 'cond-prob', label: '条件概率与独立性' },
          { id: 'total-bayes', label: '全概率公式与贝叶斯' },
        ],
      },
      {
        id: 'rv-1d',
        label: '第二章 一维随机变量',
        children: [
          { id: 'rv-dist-func', label: '分布函数与概率密度' },
          { id: 'rv-common-dist', label: '常见分布' },
          { id: 'rv-func-dist', label: '随机变量函数的分布' },
        ],
      },
      {
        id: 'rv-2d',
        label: '第三章 多维随机变量',
        children: [
          { id: 'joint-dist', label: '联合分布' },
          { id: 'marginal-dist', label: '边缘分布' },
          { id: 'conditional-dist', label: '条件分布' },
          { id: 'independence', label: '随机变量的独立性' },
        ],
      },
      {
        id: 'numeric-char',
        label: '第四章 数字特征',
        children: [
          { id: 'expectation', label: '数学期望' },
          { id: 'variance', label: '方差' },
          { id: 'covariance', label: '协方差与相关系数' },
        ],
      },
      {
        id: 'law-of-large',
        label: '第五章 大数定律与中心极限定理',
        children: [
          { id: 'lln', label: '大数定律' },
          { id: 'clt', label: '中心极限定理' },
        ],
      },
      {
        id: 'stat-inference',
        label: '第六章 数理统计',
        children: [
          { id: 'sampling-dist', label: '抽样分布' },
          { id: 'point-estimate', label: '点估计' },
          { id: 'interval-estimate', label: '区间估计' },
          { id: 'hypothesis-test', label: '假设检验' },
        ],
      },
    ],
  },
]

export const questions = []
