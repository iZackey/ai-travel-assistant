# 智能旅游助手

基于 AI 大语言模型的个性化旅游规划全栈应用，为用户提供智能行程推荐与实时旅游问答服务。

## 功能介绍

### 🗺️ 智能行程规划
根据用户输入的**目的地城市**、**预算金额**和**旅行天数**，调用大语言模型生成结构化的详细行程安排，包括：
- 每日上午/下午/晚上的景点推荐与活动安排
- 每个景点的游览时长、门票价格、交通方式和详细介绍
- 预算明细分配（住宿、餐饮、交通、门票、其他）
- 温馨提示与注意事项

### 运行截图

<img src="./docs/images/ScreenShot_2026-06-22_154201_482.png" alt="运行截图1" width="350px">
<img src="./docs/images/ScreenShot_2026-06-22_154355_044.png" alt="运行截图2" width="350px">
<img src="./docs/images/ScreenShot_2026-06-22_155037_620.png" alt="运行截图3" width="350px">


### 💬 AI 旅游对话
支持多轮实时对话，用户可以就旅游相关问题随时咨询 AI 助手，获得即时回复。

### ⚡ 流式响应
采用 SSE (Server-Sent Events) 技术实现流式数据传输，AI 生成的内容实时逐字展示，配合打字机动画效果，大幅提升用户体验。

### 📱 移动端适配
基于 Vue3 + Vant 构建的纯移动端应用，完美适配各种手机屏幕尺寸。

## 项目架构

```
旅游推荐全栈项目/
├── server/                # 后端服务 (Express + LangChain)
│   ├── src/
│   │   ├── index.js       # Express 主入口
│   │   ├── routes/        # API 路由层
│   │   │   └── travel.js  # 行程推荐 / AI 对话 / 健康检查
│   │   ├── services/      # 业务逻辑层
│   │   │   ├── travelService.js  # 流式推荐 & 对话服务
│   │   │   └── llm.js            # LLM 客户端工厂
│   │   ├── prompts/       # 提示词工程
│   │   │   └── travelPrompt.js   # 行程规划 & 对话系统提示词
│   │   └── utils/         # 工具函数
│   │       ├── streamUtils.js    # SSE 响应封装
│   │       └── jsonExtract.js    # LLM 文本中的 JSON 提取
│   └── tests/             # 单元测试
├── travel-h5/             # 前端移动端 (Vue3 + Vant)
│   └── src/
│       ├── views/         # 页面组件
│       │   ├── Home.vue       # 首页 — 行程表单输入
│       │   ├── Detail.vue     # 详情页 — 行程结果展示
│       │   ├── Chat.vue       # 对话页 — AI 多轮聊天
│       │   └── Profile.vue    # 个人页 — 个人中心 (MVP)
│       ├── components/    # 业务组件
│       │   ├── SpotItem.vue     # 景点卡片
│       │   ├── BudgetTable.vue  # 预算明细表
│       │   └── ChatBubble.vue   # 聊天气泡
│       ├── stores/        # Pinia 状态管理
│       ├── router/        # Vue Router 路由配置
│       ├── utils/         # Axios 请求封装 & SSE 客户端
│       └── styles/        # 全局样式
└── docs/                  # 项目文档 & UI 设计图
```

### 架构图

```
┌──────────────┐     SSE 流式请求      ┌──────────────┐     OpenAI 兼容 API   ┌──────────────┐
│   travel-h5   │ ───────────────────► │   server     │ ───────────────────► │  大语言模型    │
│  (Vue3 + Vant)│ ◄─────────────────── │ (Express)    │ ◄──────────────────── │ (SenseNova)  │
└──────────────┘    SSE 流式响应       └──────────────┘     流式 Token       └──────────────┘
                            │
                            ▼
                    ┌──────────────┐
                    │  LangChain   │
                    │  提示词工程   │
                    └──────────────┘
```

### 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| **后端框架** | Express.js | 5.x |
| **LLM 框架** | LangChain.js | @langchain/core ^1.1, @langchain/openai ^1.4 |
| **大模型** | 商汤 SenseNova (OpenAI 兼容) | sensenova-6.7-flash-lite |
| **流式通信** | SSE (Server-Sent Events) | — |
| **前端框架** | Vue 3 | 3.5 |
| **UI 组件库** | Vant | 4.x |
| **状态管理** | Pinia | 3.x |
| **路由** | Vue Router | 5.x |
| **HTTP 客户端** | Axios | 1.x |
| **构建工具** | Vite | 8.x |
| **运行时** | Node.js | v24.12.0 |

### API 接口

| 方法 | 路径 | 说明 | 请求体 |
|------|------|------|--------|
| GET | `/api/health` | 健康检查 | — |
| POST | `/api/travel/recommend` | 生成行程规划 (SSE 流式) | `{ city, budget, days }` |
| POST | `/api/travel/chat` | AI 多轮对话 (SSE 流式) | `{ messages: [{ role, content }] }` |

**SSE 事件类型：**
- `chunk` — 流式内容片段
- `complete` — 流式完成，携带完整数据
- `error` — 发生错误

## 快速开始

### 环境要求

- Node.js >= 18 (推荐 v24 LTS)

### 1. 启动后端服务

```bash
cd server
npm install
cp .env.example .env    # 编辑 .env 填入 API 密钥
npm run dev
```

后端运行在 `http://localhost:3000`

### 2. 启动前端服务

```bash
cd travel-h5
npm install
npm run dev
```

前端运行在 `http://localhost:5174`

开发环境下 Vite 会自动将 `/api` 请求代理到后端 `http://localhost:3000`。

### 3. 构建生产版本

```bash
# 前端构建
cd travel-h5
npm run build

# 后端测试
cd server
npm test
```

## 页面路由

| 路由 | 页面 | 功能 |
|------|------|------|
| `/home` | 首页 | 选择城市、预算、天数，生成行程 |
| `/detail` | 行程详情 | 展示每日行程、预算明细、提示信息 |
| `/chat` | AI 对话 | 多轮旅游咨询问答 |
| `/profile` | 我的 | 个人中心 (MVP 占位) |

## 数据流

```
用户填写表单 (城市/预算/天数)
  → 前端 POST /api/travel/recommend
  → 后端构建 LangChain Prompt
  → 调用大模型 (SenseNova API)，流式返回 Token
  → 后端通过 SSE 转发流式数据
  → 前端逐块渲染打字机效果
  → 流式完成后解析 JSON，跳转详情页
  → 用户在详情页浏览行程结果
  → 点击"咨询 AI"进入对话页，进行多轮问答
```

## 项目特色

1. **AI 驱动** — 基于 LangChain + 大语言模型，智能理解用户需求并生成个性化行程
2. **流式体验** — SSE 流式传输 + 打字机动画，告别漫长等待
3. **模块化设计** — 前后端分离，职责清晰，便于维护和扩展
4. **多模型支持** — 通过环境变量即可切换不同的大模型提供商
5. **移动端优先** — Vant UI 组件库 + 响应式布局，专为手机场景打造
