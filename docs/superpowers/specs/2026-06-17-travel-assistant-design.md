# 智能旅游助手系统 — 设计规格

- **日期**：2026-06-17
- **状态**：已确认，待编写实现计划
- **参考**：`docs/项目文档.md`、`docs/UI设计图/`（首页/详情页/对话/我的）

---

## 1. 项目概述

基于 AI 的移动端 H5 旅游规划平台。用户输入目的地/预算/天数，由大模型生成结构化的多日行程；另提供多轮 AI 旅游问答。两处都走流式响应（SSE）。

这是一个从零开始的全栈项目，包含两个独立 npm 工程：后端 `server/`（Express + LangChain）与前端 `travel-h5/`（Vue3 + Vant）。

### 本次实现范围

完整实现文档定义的全部功能：4 个页面 + 3 个后端接口 + 流式响应 + 错误处理。非一次性做"一部分"，而是端到端可跑通。

### 已确认的关键决策

| # | 决策点 | 结论 |
|---|---|---|
| 1 | 模型提供商 | 商汤 SenseNova（`sensenova-6.7-flash-lite`，OpenAI 兼容）。保留轻量 provider 抽象，未来换其他 OpenAI 兼容服务只改 `.env` |
| 2 | 「我的」页功能 | MVP 占位：收藏/历史记录/设置 点击提示"功能开发中"；实现「关于我们」弹窗 + 版本信息 v1.0.0 |
| 3 | AI 对话 | 多轮上下文：前端 Pinia 保存历史，每次请求带上当前会话全部历史；后端无状态（不用 session/DB） |
| 4 | 核心技术方案 | 方案 A：严格按文档用 LangChain.js（`@langchain/openai` 的 `ChatOpenAI`，baseURL 指商汤）；正则兜底提取 JSON，不用结构化输出/function-calling（对 flash-lite 模型更稳） |

---

## 2. 技术栈

**后端 `server/`**
- Node.js v24.12.0（ESM 模块）
- Express.js — Web 服务器
- LangChain.js — `@langchain/openai`、`@langchain/core`
- 大模型：商汤 SenseNova（OpenAI 兼容，`baseURL=https://token.sensenova.cn/v1`）
- SSE（Server-Sent Events）— 流式响应

**前端 `travel-h5/`**
- Vue 3 + Composition API（`<script setup>`）
- Vant UI 4.x — 移动端组件库
- Vue Router 4.x — 路由
- Pinia — 状态管理
- Vite — 构建工具
- 原生 Fetch + ReadableStream — SSE 流式读取（`EventSource` 仅支持 GET，不适用 POST 流式）

---

## 3. 整体架构

```
┌─────────────────────────────┐         SSE (POST)          ┌──────────────────────────────┐
│  travel-h5 (Vue3 + Vant)    │  ───────────────────────▶   │  server (Express + LangChain)│
│  :5174  (vite dev proxy)    │  ◀───────────────────────   │  :3000                       │
│                             │       data: {chunk/complete} │                              │
│  Pinia: chat / travel       │                             │  provider 抽象 ──▶ ChatOpenAI│
│  utils/sse.js (Fetch流式)   │                             │   (baseURL → 商汤 SenseNova) │
└─────────────────────────────┘                             └──────────────────────────────┘
```

- 前后端两个独立工程，Vite dev server 用 `proxy` 把 `/api` 转发到 `:3000`，开发期免 CORS。
- 流式走 **SSE over POST**：前端用 `fetch` + `ReadableStream` 手动按 `\n\n` 解析事件。

---

## 4. 目录结构

### 后端 `server/`
```
server/
├── src/
│   ├── routes/travel.js        # health / recommend / chat 路由 + 入参校验
│   ├── services/
│   │   ├── llm.js              # provider 抽象：构造 ChatOpenAI（商汤），换 provider 只动这里
│   │   └── travelService.js    # 推荐 + 对话业务：拼提示词、流式、JSON 提取校验
│   ├── utils/
│   │   ├── streamUtils.js      # SSE 写入助手（响应头、写 data 行、结束）
│   │   └── jsonExtract.js      # 三级正则提取 JSON + parse + 字段校验
│   ├── prompts/
│   │   └── travelPrompt.js     # 推荐提示词 + 对话 system 人设，集中管理
│   └── index.js                # Express 入口、CORS、路由挂载
├── .env / .env.example         # 商汤 baseURL / apiKey / model
├── package.json
└── README.md
```

### 前端 `travel-h5/`
```
travel-h5/
├── src/
│   ├── views/
│   │   ├── Home.vue            # 首页（表单 + 热门城市 + 快捷入口）
│   │   ├── Detail.vue          # 行程详情页
│   │   ├── Chat.vue            # AI 对话页
│   │   └── Profile.vue         # 我的页
│   ├── components/
│   │   ├── SpotItem.vue        # 单时段行程（景点名/时长|门票/描述）
│   │   ├── BudgetTable.vue     # 预算明细表
│   │   └── ChatBubble.vue      # 聊天气泡（AI/用户两种）
│   ├── stores/
│   │   ├── chat.js             # 多轮对话历史（role/content）
│   │   └── travel.js           # 当前行程（首页生成 → 详情页读取）
│   ├── router/index.js         # 4 个路由
│   ├── utils/
│   │   ├── request.js          # 普通 axios（非流式，如健康检查）
│   │   └── sse.js              # SSE 流式读取（fetch + ReadableStream）
│   ├── styles/common.css       # 公共样式
│   ├── App.vue                 # 根组件 + van-tabbar
│   └── main.js                 # 入口
├── .env                        # VITE_API_BASE
├── vite.config.js              # dev proxy /api → :3000
├── package.json
└── index.html
```

---

## 5. API 接口

所有接口前缀 `/api`。

### 5.1 健康检查
- `GET /api/health`
- 响应（JSON）：
  ```json
  { "success": true, "message": "服务运行正常", "timestamp": "ISO", "modelProvider": "商汤" }
  ```

### 5.2 智能推荐（流式 SSE）
- `POST /api/travel/recommend`
- 请求体：
  ```json
  { "city": "北京", "budget": 5000, "days": 3 }
  ```
- 入参校验（不通过返回 400 JSON，不进 SSE）：`city` 非空；`budget > 0`；`days` 为 `1–15` 的整数。
- 响应：SSE 流，事件格式：
  ```
  data: {"type":"chunk","content":"..."}      # 生成中，逐块
  data: {"type":"complete","data":{行程JSON}}  # 完成，结构化结果
  data: {"type":"error","message":"..."}       # 出错
  ```
- `complete.data` 的 JSON 结构：
  ```json
  {
    "success": true,
    "city": "北京",
    "days": 3,
    "totalBudget": 5000,
    "dailyItinerary": [
      {
        "day": 1, "date": "第1天",
        "morning":  { "spot": "", "duration": "", "ticket": "", "transportation": "", "description": "" },
        "afternoon":{ "spot": "", "duration": "", "ticket": "", "transportation": "", "description": "" },
        "evening":  { "spot": "", "duration": "", "ticket": "", "transportation": "", "description": "" }
      }
    ],
    "budgetBreakdown": { "accommodation": 0, "food": 0, "transportation": 0, "tickets": 0, "other": 0 },
    "tips": ["", ""],
    "warnings": ["", ""]
  }
  ```

### 5.3 AI 对话（流式 SSE，多轮）
- `POST /api/travel/chat`
- 请求体（**多轮**，相对文档的 `{message}` 做了扩展）：
  ```json
  { "messages": [ { "role": "user", "content": "北京有哪些必去的景点？" } ] }
  ```
- 入参校验：`messages` 为非空数组，每项含 `role`、`content`。前端默认把**当前会话的全部历史消息**发给后端（demo 场景消息量小，无需截断）；后端在历史最前自动拼接旅游助手 system 人设。
- 响应：SSE 流，事件同 5.2：
  ```
  data: {"type":"chunk","content":"..."}
  data: {"type":"complete","data":{"success":true,"reply":"..."}}
  data: {"type":"error","message":"..."}
  ```

---

## 6. 后端详细设计

### 6.1 分层与职责
```
routes/travel.js        ── 入参校验 + SSE 头 + 调 service + 写流（不碰业务细节）
services/travelService  ── 拼提示词 → 调模型 stream → 累加全文 → 提取校验 JSON
services/llm.js         ── provider 抽象：构造 ChatOpenAI，baseURL/key/model 全从 env 读
```

### 6.2 provider 抽象（`services/llm.js`）
```js
import { ChatOpenAI } from '@langchain/openai'

export function createChatModel() {
  return new ChatOpenAI({
    modelName: process.env.LLM_MODEL,                    // sensenova-6.7-flash-lite
    openAIApiKey: process.env.LLM_API_KEY,
    configuration: { baseURL: process.env.LLM_BASE_URL },// https://token.sensenova.cn/v1
    streaming: true,
    temperature: 0.7,
  })
}
```
未来换 DeepSeek 或其他 OpenAI 兼容服务：只改 `.env` 三个值；如需不同 SDK 再在本文件加分支，**调用方无感**。

### 6.3 service 流式骨架（回调式，路由层负责写 SSE）
```js
// streamRecommendation({city,budget,days}, {onChunk,onError})
const model = createChatModel()
const stream = await model.stream(buildRecommendPrompt({city,budget,days}))
let full = ''
for await (const chunk of stream) {        // LangChain .stream() → async iterable
  full += chunk.content
  onChunk?.(chunk.content)                  // 逐块回调给路由写 SSE
}
return { ok: true, data: extractAndValidateJson(full) }   // 三级正则提取 + parse + 校验
```
- `streamChat(messages, {onChunk,onError})` 结构相同，prompt 换成 system + messages，返回 `{ok:true, data:{success,reply:full}}`。

### 6.4 提示词（`prompts/travelPrompt.js`）
- **推荐提示词**：采用文档给出的完整提示词模板（要求输出指定 JSON 结构），通过模板注入 `${city}/${budget}/${days}`。
- **对话 system 人设**：例如"你是一位专业、热情的旅游助手，根据用户提问给出实用的旅游建议，回答简洁有条理。"

### 6.5 两种流式的前端渲染策略（关键设计点）
| 接口 | chunk 期间前端表现 | complete 后 |
|---|---|---|
| **recommend** | 加载态（`van-loading` + 循环提示"正在查询景点…/规划路线…"），**不渲染原始 JSON 文本** | 渲染结构化行程 → 跳详情页 |
| **chat** | `ChatBubble` 打字机实时渲染 | 最终化、存入多轮历史 |

> 推荐走"加载态→一次性渲染"（AI 输出是 JSON，打字机无意义）；对话走"打字机"（自然语言体验好）。

### 6.6 `.env`（`.env.example` 模板）
```
PORT=3000
LLM_BASE_URL=https://token.sensenova.cn/v1
LLM_API_KEY=你的商汤key
LLM_MODEL=sensenova-6.7-flash-lite
ALLOWED_ORIGIN=http://localhost:5174
```

### 6.7 错误处理
1. **入参校验**（路由层，前置）：不通过直接 **400 JSON**，不进 SSE。
2. **JSON 提取三级兜底**（`jsonExtract.js`）：
   - 一级 `/```json\n([\s\S]*?)\n```/`；二级 `/```\n([\s\S]*?)\n```/`；三级 `/\{[\s\S]*\}/`
   - 提取后 `JSON.parse`；失败再"清洗"（删注释、去尾逗号）重试；仍失败 → 返回 `{success:false}` 占位 + 原文，前端提示重试（不抛错中断）。
3. **模型/网络错误**：service 内 try/catch → `{ok:false,error}`；路由层据此**通过 SSE 推 `{type:"error",message}`** 再 `res.end()`（流已开，不能改 HTTP 状态码）。
4. **客户端中途断开**：路由监听 `req.on('close')`，break stream 迭代；service 用 `AbortSignal` 让模型流可中断，防泄漏。
5. **CORS**：dev 靠 Vite proxy 免配；后端兜底挂 `cors({origin: ALLOWED_ORIGIN})`。

---

## 7. 前端详细设计

### 7.1 路由 + 底部导航
```
/home    首页      ┐
/chat    对话      ├─ 显示 van-tabbar（首页/对话/我的）
/profile 我的      ┘
/detail  详情页     ── 子页面，隐藏 tabbar（从首页"开始规划"跳入）
```
默认重定向 `/` → `/home`。`van-tabbar` 通过 `route` 模式与路由联动。

### 7.2 各页面职责
| 页面 | 核心内容 | 关键交互 |
|---|---|---|
| **Home** | 顶部提示栏；表单(目的地`van-picker`/预算`van-field`/天数`van-stepper`)；快捷入口(AI对话/我的)；热门目的地 2×4 网格 | 填表→校验→`sse`调 recommend→**加载态**→complete 存 `travel` store→`/detail`；点热门城市自动填目的地 |
| **Detail** | 导航栏(返回+"XX行程规划"+"预算:¥X")；概览(目的地·N天+总预算)；每日卡片(`van-collapse`，每时段 `SpotItem`)；预算明细(`BudgetTable`)；温馨提示；底部"咨询AI助手" | 数据读 `travel` store；**store 为空(刷新/直进)→空状态"请先在首页生成行程"+回首页按钮**；底部按钮跳 `/chat` |
| **Chat** | 导航栏("AI旅游助手")；消息列表(`ChatBubble`)；快捷问题标签；底部输入框+发送 | 发送→加 `chat` store→`sse`调 chat(**带历史多轮**)→流式打字渲染 AI→存历史 |
| **Profile** | 渐变用户信息区(头像+"游客")；我的服务(收藏/历史/设置)；关于(关于我们/版本 v1.0.0) | 收藏/历史/设置→`toast("功能开发中")`；关于我们→`van-dialog`；严格采用文档的 Profile.vue 实现 |

热门目的地列表与推荐快捷问题采用文档提供的两组文案。

### 7.3 业务组件
- **SpotItem.vue** — 单时段：时段标题(橙点) + 景点名 + `时长 | 门票` + 描述；props 接 `morning/afternoon/evening` 对象与时段名。
- **BudgetTable.vue** — 预算明细表：住宿/餐饮/交通/门票/其他 + 合计行；props 接 `budgetBreakdown`。
- **ChatBubble.vue** — 气泡：AI(左+头像)/用户(右)两种样式 + 时间；支持"打字中"态。

### 7.4 Pinia stores
- **chat.js** — `messages:[{role,content}]`；`add(msg)`、`clear()`；发请求前把历史拼进 `messages` 实现多轮。
- **travel.js** — `currentItinerary`、`loading`、`error`；首页 complete 后写入，详情页读取。

### 7.5 SSE 客户端（`utils/sse.js`）
```js
export async function streamRequest(url, body, {onChunk,onComplete,onError,signal}) {
  const resp = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), signal})
  const reader = resp.body.getReader(); const dec = new TextDecoder(); let buf=''
  while(true){
    const {done,value}=await reader.read(); if(done)break
    buf+=dec.decode(value,{stream:true})
    let i; while((i=buf.indexOf('\n\n'))>=0){            // 按 SSE 事件边界切
      const evt=buf.slice(0,i); buf=buf.slice(i+2)
      const line=evt.split('\n').find(l=>l.startsWith('data:')); if(!line)continue
      const {type,content,data,message}=JSON.parse(line.slice(5))
      if(type==='chunk')onChunk?.(content)
      else if(type==='complete')onComplete?.(data)
      else if(type==='error')onError?.(message)
    }
  }
}
```
带 `AbortSignal`，离开页面/取消时可中断流。

### 7.6 配置
- `vite.config.js`：`server.proxy['/api'] → http://localhost:3000`。
- `.env`：`VITE_API_BASE=/api`。

---

## 8. 测试策略

demo 项目，遵循 YAGNI：**不引入单元测试框架**，靠手动 + Apifox 验证。

**后端（Apifox 测 SSE）**
1. `GET /api/health` 返回正常。
2. `POST /api/travel/recommend`（北京/5000/3）→ 看到流式 chunk + complete 含完整行程 JSON。
3. `POST /api/travel/chat` 带 `messages` → 流式回复 + 多轮上下文生效（问"那门票呢"能接上文）。

**前端（手动走查 4 页）**
4. 首页填表→加载态→详情页**字段全部对上**（概览/每日/预算/提示）。
5. 详情页直接刷新→空状态提示正确。
6. 对话页打字机 + 快捷问题 + 多轮记忆。
7. **错误路径**：断网、商汤 key 填错、模型返回坏 JSON → 都有友好提示而非白屏。
8. **边界**：预算填 0/负数、天数超 15、空消息发送 → 被 400 拦住。

**开发体验**
- 后端 `nodemon` 热重载；两个工程各自 `npm run dev` 联调。

---

## 9. 非目标（YAGNI，本期不做）

- 用户登录体系 / 后端数据库 / 收藏与历史的真实持久化（「我的」页相关项为占位）。
- UI 内实时切换模型（多模型支持体现为 `.env` 可切换）。
- 结构化输出 / function-calling（用正则兜底提取 JSON）。
- 单元测试框架。
- 生产部署 / 鉴权 / 限流 / 日志监控等运维能力。
