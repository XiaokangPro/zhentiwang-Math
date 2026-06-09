# 小康带你砍真题

考研数学真题刷题平台，覆盖 2015–2026 年全部数学一真题（2015–2020 每年 23 题，2021–2026 每年 22 题，共 226 道），支持知识点筛选、组卷刷题、做题状态追踪与学习进度统计。

## 功能

### 知识大纲树（左侧栏）
按章节组织的高等数学考点目录：
- 点击节点 → 高亮对应题目（绿色呼吸方块标识）
- hover 显示「刷题」按钮 → 按考点组卷，动画汇聚后弹出刷题窗口
- 固定视口高度，内容可独立滚动
- 涵盖：函数极限连续、导数微分、中值定理、不定积分、定积分、多元函数微积分、常微分方程、无穷级数

### 题目矩阵（主区域）
以「年份 × 题号」网格展示全部真题（12 年 × 22/23 题），按列均分布局，每格高度自适应图片大小，右侧 5% 不对称留白。

- 点击年份标题 → 触发组卷动画（列选中 → 移动到中心 → 弹窗弹出）
- 点击单题 → 查看题目详情
- 颜色标记掌握程度：🟢 熟练 / 🟡 不熟 / 🔴 不会
- 不同年份列等高，短列底部白色填充

### 组卷动画
- 年份组卷：绿色方块覆盖整列 → 保持原大小滑动到中心 → 淡出 → 弹窗从极小柔和弹出
- 考点组卷：散落的题目被绿色方块选中 → 方块向中心汇聚排列 → 弹窗弹出

### 题目详情弹窗
- 原题扫描图片完整展示（宽屏优化 max-w-5xl）
- LaTeX 数学公式渲染（KaTeX）
- Bilibili 视频讲解嵌入
- 一键标记掌握程度 + 笔记评论

### 进度统计（底部面板）
基于 Recharts 的可视化统计，按年份展示各状态题数分布，高度 45vh。

### 管理后台
- 题目 CRUD（图片上传为主、支持 LaTeX 解答）
- 批量文件夹导入：选择文件夹自动识别文件名中年份题号，一键批量上传
- 批量文本导入：支持 JSON/CSV 格式
- 状态自动判断（有图片 = 已录入）

### 页面布局
- 整页可上下滚动
- 顶部标题栏 sticky 常驻
- 左侧大纲固定高度，独立滚动
- 绿色主题配色（#448670）

## 技术栈

| 类别 | 技术 |
|------|------|
| UI 框架 | React 18 |
| 构建工具 | Vite 5 |
| 样式 | Tailwind CSS 3 |
| 状态管理 | Zustand 4 |
| 数学渲染 | KaTeX + react-katex |
| 图表 | Recharts 2 |
| 后端 | Node.js + Express + SQLite |
| 认证 | JWT（access + refresh token） |
| 文件上传 | Multer（单张/批量） |

## 快速开始

```bash
# 前端
npm install
npm run dev

# 后端
cd server
npm install
node db/init.js   # 首次初始化数据库
node index.js
```

默认访问 http://localhost:5173，后端运行在 http://localhost:3001

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/questions | 获取所有题目 |
| GET | /api/questions?year=2024 | 按年份筛选 |
| PUT | /api/questions/:id | 更新题目 |
| POST | /api/questions | 创建题目 |
| DELETE | /api/questions/:id | 删除题目 |
| POST | /api/questions/batch | 批量文本导入 |
| POST | /api/questions/batch/preview | 导入预览 |
| POST | /api/questions/batch-images | 批量图片导入 |
| POST | /api/upload | 单张图片上传 |
| POST | /api/upload/batch | 批量图片上传（最多50张） |
| POST | /api/auth/login | 管理员登录 |
| GET | /api/progress/:deviceId | 获取用户进度 |

## 项目结构

```
src/
├── api/
│   └── index.js                # API 请求封装（含 token 自动刷新）
├── components/
│   ├── OutlineTree.jsx         # 知识大纲树 + 刷题按钮
│   ├── QuestionMatrix.jsx      # 年份×题号矩阵（flex均分，自适应高度）
│   ├── QuestionModal.jsx       # 单题详情弹窗
│   ├── QuizModal.jsx           # 组卷刷题弹窗 + 状态机动画
│   ├── LatexContent.jsx        # LaTeX 渲染组件
│   ├── ProgressDashboard.jsx   # 进度统计图表
│   └── VideoPlayer.jsx         # B站视频播放
├── pages/
│   ├── HomePage.jsx            # 主页（可滚动布局）
│   ├── LoginPage.jsx           # 登录页
│   └── admin/                  # 管理后台
│       ├── BatchImportModal.jsx  # 批量导入（文件夹/文本双模式）
│       ├── DashboardPage.jsx     # 仪表盘
│       └── QuestionEditPage.jsx  # 题目编辑
├── store/
│   ├── useStore.js             # 全局状态（题目、进度、组卷）
│   └── useAuthStore.js         # 认证状态
├── data/
│   └── questions.js            # 考点大纲 & 年份配置
├── App.jsx
└── main.jsx

server/
├── index.js                    # Express 入口
├── db/                         # SQLite 连接 & 初始化
├── routes/                     # API 路由（题目、进度、上传、认证）
├── middleware/                 # JWT 认证中间件
└── uploads/                    # 上传文件存储
```
