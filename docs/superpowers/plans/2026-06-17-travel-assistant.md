# 智能旅游助手 实现计划

> **面向 AI 代理的工作者：** 必需子技能：使用 superpowers:subagent-driven-development（推荐）或 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框（`- [ ]`）语法来跟踪进度。

**目标：** 从零搭建一个移动端 H5 旅游规划全栈应用——用户输入目的地/预算/天数由商汤大模型生成结构化行程，并提供多轮 AI 问答，两处都走 SSE 流式。

**架构：** 两个独立 npm 工程。后端 `server/`（Express + LangChain，ChatOpenAI 的 baseURL 指商汤，SSE 流式 + 正则兜底提取 JSON）；前端 `travel-h5/`（Vue3 + Vant + Pinia，fetch+ReadableStream 解析 SSE）。开发期 Vite proxy 转发 `/api` 到 `:3000`。

**技术栈：** Node.js v24(ESM) · Express · @langchain/openai · 商汤 SenseNova(sensenova-6.7-flash-lite) · Vue3 · Vant4 · Pinia · Vue Router · Vite

**设计规格：** `docs/superpowers/specs/2026-06-17-travel-assistant-design.md`

**验证策略说明：** 规格已决策"不引入单元测试框架"。本计划对**纯逻辑函数**（JSON 提取）使用 Node.js 内置 `node:test`（零外部依赖，不算引入框架）做 TDD；对**集成与 UI**用"启动服务 + curl/Apifox + 手动走查"验证，每个任务都给出可执行的验证步骤与预期。

**全局约定：**
- 项目根目录：`项目代码/`（含 `docs/`、`server/`、`travel-h5/`）。所有命令在项目根执行。
- 后端端口 `3000`，前端端口 `5174`。
- 命令为 Git Bash (POSIX) 语法。

---

## 文件结构清单

### 后端 `server/`
| 文件 | 职责 |
|---|---|
| `server/package.json` | 依赖、`type:module`、scripts(dev/start/test) |
| `server/.gitignore` | 排除 node_modules/.env |
| `server/.env.example` | 配置模板（商汤 baseURL/key/model） |
| `server/.env` | 实际配置（用户填 key，不入库） |
| `server/src/index.js` | Express 入口：dotenv、cors、json、挂载 `/api` 路由 |
| `server/src/routes/travel.js` | health/recommend/chat 路由 + 入参校验 + SSE 写流 + 断开处理 |
| `server/src/services/llm.js` | provider 抽象：`createChatModel()`（商汤，换 provider 只动这里） |
| `server/src/services/travelService.js` | `streamRecommendation` / `streamChat`：拼提示词→流式→提取校验 |
| `server/src/utils/streamUtils.js` | `setSSEHeaders` / `writeSSE` / `endSSE` |
| `server/src/utils/jsonExtract.js` | 三级正则提取 + parse + 清洗 + `validateItinerary` |
| `server/src/prompts/travelPrompt.js` | `buildRecommendPrompt` + `CHAT_SYSTEM_PROMPT` |
| `server/tests/jsonExtract.test.js` | jsonExtract 的 node:test 用例 |
| `server/README.md` | 后端运行说明 |

### 前端 `travel-h5/`
| 文件 | 职责 |
|---|---|
| `travel-h5/package.json` | 依赖（vite 生成 + vant/pinia/vue-router/axios） |
| `travel-h5/vite.config.js` | vue 插件、port 5174、proxy `/api`→:3000 |
| `travel-h5/.env` | `VITE_API_BASE=/api` |
| `travel-h5/index.html` | HTML 模板（vite 生成，调标题） |
| `travel-h5/src/main.js` | 挂载 Pinia/Router/Vant、全局样式 |
| `travel-h5/src/App.vue` | router-view + 条件 van-tabbar |
| `travel-h5/src/router/index.js` | 4 路由 + redirect + meta.showTabbar |
| `travel-h5/src/styles/common.css` | 公共样式（背景色/卡片） |
| `travel-h5/src/utils/request.js` | axios 实例（健康检查等非流式） |
| `travel-h5/src/utils/sse.js` | `streamRequest`：fetch+ReadableStream 解析 SSE |
| `travel-h5/src/stores/chat.js` | 多轮对话历史（add/clear/history） |
| `travel-h5/src/stores/travel.js` | 当前行程（setItinerary/loading/error） |
| `travel-h5/src/components/SpotItem.vue` | 单时段行程展示 |
| `travel-h5/src/components/BudgetTable.vue` | 预算明细表 + 合计 |
| `travel-h5/src/components/ChatBubble.vue` | 聊天气泡（AI/用户/打字中） |
| `travel-h5/src/views/Home.vue` | 表单+热门城市+快捷入口+生成跳转 |
| `travel-h5/src/views/Detail.vue` | 行程渲染+预算+提示+空状态 |
| `travel-h5/src/views/Chat.vue` | 多轮对话+打字机 |
| `travel-h5/src/views/Profile.vue` | 我的页（按文档代码） |

---

## 任务 1：项目 Git 初始化 + 后端工程骨架 + 健康检查

**目标：** 建立 git、后端 `server/` 工程，装好依赖，跑通 Express + `/api/health`。

**文件：**
- 创建：`server/package.json`、`server/.gitignore`、`server/.env.example`、`server/.env`、`server/src/index.js`、`server/src/routes/travel.js`、`.gitignore`(根)

- [ ] **步骤 1：初始化 git（项目根）**

运行：
```bash
cd "项目代码"
git init
```
预期：`Initialized empty Git repository ...`

- [ ] **步骤 2：创建根 `.gitignore`**

创建 `.gitignore`（项目根）：
```
node_modules/
dist/
.env
*.log
.DS_Store
```

- [ ] **步骤 3：初始化后端工程目录与 package.json**

运行：
```bash
cd "项目代码"
mkdir -p server/src/routes server/src/services server/src/utils server/src/prompts server/tests
```

创建 `server/package.json`：
```json
{
  "name": "travel-server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "nodemon src/index.js",
    "start": "node src/index.js",
    "test": "node --test"
  }
}
```

- [ ] **步骤 4：创建 server/.gitignore**

创建 `server/.gitignore`：
```
node_modules/
.env
```

- [ ] **步骤 5：安装后端依赖**

运行：
```bash
cd "项目代码/server"
npm install express cors dotenv
npm install @langchain/openai @langchain/core
npm install -D nodemon
```
预期：依赖装入 `server/node_modules/`，`package.json` 自动补 `dependencies`/`devDependencies`。

- [ ] **步骤 6：创建环境变量文件**

创建 `server/.env.example`：
```
PORT=3000
LLM_BASE_URL=https://token.sensenova.cn/v1
LLM_API_KEY=填入你的商汤API密钥
LLM_MODEL=sensenova-6.7-flash-lite
ALLOWED_ORIGIN=http://localhost:5174
```

复制为实际配置（用户填真实 key）：
```bash
cd "项目代码/server"
cp .env.example .env
```
然后编辑 `server/.env`，把 `LLM_API_KEY` 改成真实商汤密钥。

- [ ] **步骤 7：创建 health 路由**

创建 `server/src/routes/travel.js`：
```js
import { Router } from 'express'

const router = Router()

// 健康检查
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString(),
    modelProvider: '商汤',
  })
})

export default router
```

- [ ] **步骤 8：创建 Express 入口**

创建 `server/src/index.js`：
```js
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import travelRouter from './routes/travel.js'

const app = express()

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }))
app.use(express.json())

app.use('/api', travelRouter)

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`✅ 服务运行在 http://localhost:${PORT}`)
})
```

- [ ] **步骤 9：启动并验证健康检查**

运行（后台或新终端）：
```bash
cd "项目代码/server"
npm run dev
```
预期：打印 `✅ 服务运行在 http://localhost:3000`。

另开终端验证：
```bash
curl http://localhost:3000/api/health
```
预期：返回 JSON，含 `"success":true,"modelProvider":"商汤"`。HTTP 200。

- [ ] **步骤 10：Commit**

```bash
cd "项目代码"
git add .gitignore server/package.json server/package-lock.json server/.gitignore server/.env.example server/src
git commit -m "feat(server): 初始化后端工程骨架与健康检查接口"
```

---

## 任务 2：JSON 提取工具（TDD · node:test）

**目标：** 用 TDD 实现 `jsonExtract.js`——从大模型返回文本中鲁棒提取并校验行程 JSON。

**文件：**
- 创建：`server/tests/jsonExtract.test.js`、`server/src/utils/jsonExtract.js`

- [ ] **步骤 1：编写失败的测试**

创建 `server/tests/jsonExtract.test.js`：
```js
import test from 'node:test'
import assert from 'node:assert/strict'
import { extractJson, validateItinerary } from '../src/utils/jsonExtract.js'

test('从 ```json 代码块提取', () => {
  const text = '好的\n```json\n{"city":"北京","days":3}\n```\n再见'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.city, '北京')
})

test('从裸 JSON 文本提取', () => {
  const text = '{"city":"上海","days":2}'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.city, '上海')
})

test('尾逗号自动清洗', () => {
  const text = '```json\n{"a":1,}\n```'
  const r = extractJson(text)
  assert.equal(r.success, true)
  assert.equal(r.data.a, 1)
})

test('无法解析返回 success:false', () => {
  const text = '```json\n{不是合法json}\n```'
  const r = extractJson(text)
  assert.equal(r.success, false)
  assert.ok(r.error)
})

test('validateItinerary 校验 dailyItinerary', () => {
  assert.equal(validateItinerary({ dailyItinerary: [{ day: 1 }] }), true)
  assert.equal(validateItinerary({ city: '北京' }), false)
  assert.equal(validateItinerary(null), false)
})
```

- [ ] **步骤 2：运行测试验证失败**

运行：
```bash
cd "项目代码/server"
npm test
```
预期：FAIL，报错 `Cannot find module .../jsonExtract.js`。

- [ ] **步骤 3：编写最少实现代码**

创建 `server/src/utils/jsonExtract.js`：
```js
// 三级正则：先 ```json 块，再 ``` 块，最后裸 {}
const PATTERNS = [
  /```json\s*([\s\S]*?)```/,
  /```\s*([\s\S]*?)```/,
  /\{[\s\S]*\}/,
]

// 从模型文本中提取并解析 JSON
export function extractJson(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { success: false, error: '文本为空', raw: text || '' }
  }

  let raw = null
  for (const re of PATTERNS) {
    const m = text.match(re)
    if (m) {
      raw = m[1] != null ? m[1].trim() : m[0].trim()
      break
    }
  }
  if (!raw) {
    return { success: false, error: '未找到 JSON 内容', raw: text }
  }

  // 一级：直接解析
  try {
    return { success: true, data: JSON.parse(raw) }
  } catch (_) {
    // 二级：清洗尾逗号后重试
    try {
      const cleaned = raw.replace(/,\s*([}\]])/g, '$1')
      return { success: true, data: JSON.parse(cleaned) }
    } catch (e) {
      return { success: false, error: 'JSON 解析失败: ' + e.message, raw }
    }
  }
}

// 行程结构校验：必须有 dailyItinerary 数组
export function validateItinerary(data) {
  if (!data || typeof data !== 'object') return false
  if (!Array.isArray(data.dailyItinerary)) return false
  return true
}
```

- [ ] **步骤 4：运行测试验证通过**

运行：
```bash
cd "项目代码/server"
npm test
```
预期：5 个用例全部 PASS。

- [ ] **步骤 5：Commit**

```bash
cd "项目代码"
git add server/src/utils/jsonExtract.js server/tests/jsonExtract.test.js
git commit -m "feat(server): JSON 三级提取与行程校验工具（含测试）"
```

---

## 任务 3：SSE 工具 + Provider 抽象 + 提示词

**目标：** 搭好流式写入、商汤模型构造、提示词三块"零件"，供 service 组装。

**文件：**
- 创建：`server/src/utils/streamUtils.js`、`server/src/services/llm.js`、`server/src/prompts/travelPrompt.js`

- [ ] **步骤 1：创建 SSE 写入工具**

创建 `server/src/utils/streamUtils.js`：
```js
// 设置 SSE 响应头
export function setSSEHeaders(res) {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  if (typeof res.flushHeaders === 'function') res.flushHeaders()
}

// 写一条 SSE 事件：data: <json>\n\n
export function writeSSE(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`)
}

// 结束流
export function endSSE(res) {
  res.end()
}
```

- [ ] **步骤 2：创建 Provider 抽象（商汤）**

创建 `server/src/services/llm.js`：
```js
import { ChatOpenAI } from '@langchain/openai'

// 构造大模型实例。商汤走 OpenAI 兼容协议，baseURL 指商汤。
// 未来换 DeepSeek 等其他 OpenAI 兼容服务：只改 .env 三个值即可。
export function createChatModel() {
  if (!process.env.LLM_API_KEY) {
    throw new Error('LLM_API_KEY 未配置，请检查 server/.env')
  }
  return new ChatOpenAI({
    modelName: process.env.LLM_MODEL || 'sensenova-6.7-flash-lite',
    openAIApiKey: process.env.LLM_API_KEY,
    configuration: { baseURL: process.env.LLM_BASE_URL },
    streaming: true,
    temperature: 0.7,
  })
}
```

- [ ] **步骤 3：创建提示词**

创建 `server/src/prompts/travelPrompt.js`：
```js
// 行程推荐提示词（输出指定 JSON 结构）
export function buildRecommendPrompt({ city, budget, days }) {
  return `你是一个专业的旅游规划师，擅长根据用户的需求生成详细的旅行行程。

请根据以下信息为用户生成一份详细的旅游规划：
- 目的地城市：${city}
- 预算：${budget}元
- 旅行天数：${days}天

要求：
1. 每天的行程安排（上午、下午、晚上）
2. 每个景点的详细介绍
3. 交通建议
4. 预算分配明细
5. 注意事项

请以JSON格式输出，结构如下：
{
  "success": true,
  "city": "城市名",
  "days": 天数,
  "totalBudget": 总预算,
  "dailyItinerary": [
    {
      "day": 1,
      "date": "第1天",
      "morning": { "spot": "景点名称", "duration": "游览时长", "ticket": "门票价格", "transportation": "交通方式", "description": "景点介绍" },
      "afternoon": { "spot": "景点名称", "duration": "游览时长", "ticket": "门票价格", "transportation": "交通方式", "description": "景点介绍" },
      "evening": { "spot": "活动名称", "duration": "活动时长", "ticket": "费用", "transportation": "交通方式", "description": "活动介绍" }
    }
  ],
  "budgetBreakdown": { "accommodation": 住宿费用, "food": 餐饮费用, "transportation": 交通费用, "tickets": 门票费用, "other": 其他费用 },
  "tips": ["提示1", "提示2", "提示3"],
  "warnings": ["注意事项1", "注意事项2"]
}

请确保JSON格式正确，可以被解析。只输出 JSON，不要输出其他内容。`
}

// 对话 system 人设
export const CHAT_SYSTEM_PROMPT =
  '你是一位专业、热情的旅游助手。根据用户的提问给出实用、准确的旅游建议，回答简洁有条理。'
```

- [ ] **步骤 4：冒烟验证（模块可加载）**

运行：
```bash
cd "项目代码/server"
node -e "import('./src/services/llm.js').then(m => console.log(typeof m.createChatModel))"
```
预期：打印 `function`（不报错，dotenv 未跑也无妨，构造在调用时才发生）。

- [ ] **步骤 5：Commit**

```bash
cd "项目代码"
git add server/src/utils/streamUtils.js server/src/services/llm.js server/src/prompts/travelPrompt.js
git commit -m "feat(server): SSE工具、商汤Provider抽象与提示词"
```

---

## 任务 4：travelService + recommend/chat 路由

**目标：** 实现 service 流式逻辑，挂上 recommend/chat 两个 SSE 路由，端到端验证（需真实商汤 key）。

**文件：**
- 创建：`server/src/services/travelService.js`
- 修改：`server/src/routes/travel.js`（追加 recommend/chat）

- [ ] **步骤 1：创建 travelService**

创建 `server/src/services/travelService.js`：
```js
import { createChatModel } from './llm.js'
import { buildRecommendPrompt, CHAT_SYSTEM_PROMPT } from '../prompts/travelPrompt.js'
import { extractJson, validateItinerary } from '../utils/jsonExtract.js'

// 取 chunk 的字符串内容
function pieceOf(chunk) {
  return typeof chunk?.content === 'string' ? chunk.content : ''
}

// 流式推荐：拼提示词 → 流式 → 累加 → 提取校验 JSON
export async function streamRecommendation({ city, budget, days }, { onChunk, onError, signal } = {}) {
  const model = createChatModel()
  let full = ''
  try {
    const stream = await model.stream(buildRecommendPrompt({ city, budget, days }), { signal })
    for await (const chunk of stream) {
      if (signal?.aborted) break
      const piece = pieceOf(chunk)
      full += piece
      onChunk?.(piece)
    }
    const parsed = extractJson(full)
    if (!parsed.success || !validateItinerary(parsed.data)) {
      return { ok: false, error: parsed.error || '行程结构校验失败，请重试', raw: full }
    }
    return { ok: true, data: parsed.data }
  } catch (e) {
    onError?.(e.message)
    return { ok: false, error: e.message, raw: full }
  }
}

// 流式多轮对话：system + 历史 → 流式 → 拼接回复
export async function streamChat(messages, { onChunk, onError, signal } = {}) {
  const model = createChatModel()
  const langchainMessages = [
    { role: 'system', content: CHAT_SYSTEM_PROMPT },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ]
  let full = ''
  try {
    const stream = await model.stream(langchainMessages, { signal })
    for await (const chunk of stream) {
      if (signal?.aborted) break
      const piece = pieceOf(chunk)
      full += piece
      onChunk?.(piece)
    }
    return { ok: true, data: { success: true, reply: full } }
  } catch (e) {
    onError?.(e.message)
    return { ok: false, error: e.message, raw: full }
  }
}
```

- [ ] **步骤 2：在路由中追加 recommend/chat**

修改 `server/src/routes/travel.js`，在 `export default router` 之前追加：
```js
import { setSSEHeaders, writeSSE, endSSE } from '../utils/streamUtils.js'
import { streamRecommendation, streamChat } from '../services/travelService.js'

// 入参校验
function validateRecommend({ city, budget, days }) {
  if (!city || typeof city !== 'string') return '目的地不能为空'
  if (!Number.isFinite(Number(budget)) || Number(budget) <= 0) return '预算必须为正数'
  if (!Number.isInteger(Number(days)) || Number(days) < 1 || Number(days) > 15) return '天数必须是 1-15 的整数'
  return null
}

function validateChat({ messages }) {
  if (!Array.isArray(messages) || messages.length === 0) return '消息不能为空'
  for (const m of messages) {
    if (!m.role || typeof m.content !== 'string') return '每条消息需含 role 和 content'
  }
  return null
}

// 智能推荐（SSE 流式）
router.post('/travel/recommend', async (req, res) => {
  const err = validateRecommend(req.body || {})
  if (err) return res.status(400).json({ success: false, message: err })

  setSSEHeaders(res)
  const controller = new AbortController()
  req.on('close', () => controller.abort())

  const result = await streamRecommendation(req.body, {
    onChunk: (c) => writeSSE(res, { type: 'chunk', content: c }),
    onError: (m) => writeSSE(res, { type: 'error', message: m }),
    signal: controller.signal,
  })

  if (result.ok) writeSSE(res, { type: 'complete', data: result.data })
  else writeSSE(res, { type: 'error', message: result.error })
  endSSE(res)
})

// AI 对话（SSE 流式，多轮）
router.post('/travel/chat', async (req, res) => {
  const err = validateChat(req.body || {})
  if (err) return res.status(400).json({ success: false, message: err })

  setSSEHeaders(res)
  const controller = new AbortController()
  req.on('close', () => controller.abort())

  const result = await streamChat(req.body.messages, {
    onChunk: (c) => writeSSE(res, { type: 'chunk', content: c }),
    onError: (m) => writeSSE(res, { type: 'error', message: m }),
    signal: controller.signal,
  })

  if (result.ok) writeSSE(res, { type: 'complete', data: result.data })
  else writeSSE(res, { type: 'error', message: result.error })
  endSSE(res)
})
```

- [ ] **步骤 3：重启服务，验证入参校验**

后端终端会自动 nodemon 重启。验证非法入参（应返回 400，非流式）：
```bash
curl -i -X POST http://localhost:3000/api/travel/recommend -H "Content-Type: application/json" -d "{\"city\":\"\",\"budget\":0,\"days\":99}"
```
预期：HTTP 400，JSON 含 `"message":"天数必须是 1-15 的整数"`。

- [ ] **步骤 4：验证 recommend 流式（需真实 key）**

确认 `server/.env` 已填真实商汤密钥，然后：
```bash
curl -N -X POST http://localhost:3000/api/travel/recommend -H "Content-Type: application/json" -d "{\"city\":\"北京\",\"budget\":3000,\"days\":2}"
```
预期：逐块输出多行 `data: {"type":"chunk",...}`，最后 `data: {"type":"complete","data":{"success":true,"dailyItinerary":[...],...}}`。

- [ ] **步骤 5：验证 chat 多轮流式**

```bash
curl -N -X POST http://localhost:3000/api/travel/chat -H "Content-Type: application/json" -d "{\"messages\":[{\"role\":\"user\",\"content\":\"北京有哪些必去的景点？\"}]}"
```
预期：逐块 `chunk` + 最后 `complete` 含 `reply`。

> 若暂无 key 或想脱离后端测试前端：可在 Apifox 中配置 SSE 请求验证；前端任务阶段也会用真实接口联调。

- [ ] **步骤 6：Commit**

```bash
cd "项目代码"
git add server/src/services/travelService.js server/src/routes/travel.js
git commit -m "feat(server): 推荐与对话流式service及路由"
```

---

## 任务 5：前端工程初始化 + 骨架

**目标：** 用 Vite 创建 `travel-h5/`，装依赖，配 proxy，搭好 main/App/router/样式/request，首页能打开（页面内容暂占位）。

**文件：**
- 创建：`travel-h5/`（vite 生成）、改 `vite.config.js`、`.env`、`src/main.js`、`src/App.vue`、`src/router/index.js`、`src/styles/common.css`、`src/utils/request.js`
- 删除：vite 默认生成的 `src/components/HelloWorld.vue`、`src/style.css`、`src/assets/`

- [ ] **步骤 1：用 Vite 创建工程**

运行：
```bash
cd "项目代码"
npm create vite@latest travel-h5 -- --template vue
```
预期：生成 `travel-h5/`，含 Vue3 模板。

- [ ] **步骤 2：安装前端依赖**

运行：
```bash
cd "项目代码/travel-h5"
npm install
npm install vant pinia vue-router axios
```
预期：依赖装入。

- [ ] **步骤 3：清理 vite 默认文件**

运行：
```bash
cd "项目代码/travel-h5"
rm -f src/components/HelloWorld.vue src/style.css
rm -rf src/assets
```

- [ ] **步骤 4：配置 Vite（端口 + proxy）**

覆盖 `travel-h5/vite.config.js`：
```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5174,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
```

- [ ] **步骤 5：创建 .env**

创建 `travel-h5/.env`：
```
VITE_API_BASE=/api
```

- [ ] **步骤 6：创建公共样式**

创建 `travel-h5/src/styles/common.css`：
```css
:root {
  --primary: #3f8cff;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #f5f5f5;
  color: #333;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif;
  font-size: 14px;
}
.card {
  background: #fff;
  margin: 12px 10px 0;
  border-radius: 12px;
  padding: 14px;
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}
```

- [ ] **步骤 7：创建 axios 工具**

创建 `travel-h5/src/utils/request.js`：
```js
import axios from 'axios'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 10000,
})

export default request
```

- [ ] **步骤 8：创建路由（4 页面 + tabbar 控制）**

创建 `travel-h5/src/router/index.js`：
```js
import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/home' },
  { path: '/home', name: 'home', component: () => import('../views/Home.vue'), meta: { showTabbar: true } },
  { path: '/detail', name: 'detail', component: () => import('../views/Detail.vue'), meta: { showTabbar: false } },
  { path: '/chat', name: 'chat', component: () => import('../views/Chat.vue'), meta: { showTabbar: true } },
  { path: '/profile', name: 'profile', component: () => import('../views/Profile.vue'), meta: { showTabbar: true } },
]

const router = createRouter({ history: createWebHistory(), routes })
export default router
```

> 注意：4 个 views 尚未创建，本步骤后会因 import 报错。步骤 9–10 先放占位 App/main，本任务的验证在任务 9–12 各页面完成后才能跑通首页。若想立即验证骨架，可临时把 Home 路由 component 改成一个内联组件，验证通过后再还原——但不强制。

- [ ] **步骤 9：创建 App.vue**

覆盖 `travel-h5/src/App.vue`：
```vue
<template>
  <router-view />
  <van-tabbar v-if="$route.meta.showTabbar" route>
    <van-tabbar-item replace to="/home" icon="home-o">首页</van-tabbar-item>
    <van-tabbar-item replace to="/chat" icon="chat-o">对话</van-tabbar-item>
    <van-tabbar-item replace to="/profile" icon="user-o">我的</van-tabbar-item>
  </van-tabbar>
</template>
```

- [ ] **步骤 10：创建 main.js**

覆盖 `travel-h5/src/main.js`：
```js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Vant from 'vant'
import 'vant/lib/index.css'
import App from './App.vue'
import router from './router'
import './styles/common.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(Vant)
app.mount('#app')
```

- [ ] **步骤 11：调整 index.html 标题**

修改 `travel-h5/index.html`，把 `<title>` 改为 `智能旅游助手`。

- [ ] **步骤 12：Commit**

```bash
cd "项目代码"
git add travel-h5
git commit -m "feat(web): 初始化前端工程、proxy、路由与全局骨架"
```

> 验证（启动访问）放到任务 9 首页完成后统一进行，避免因缺页面报错。

---

## 任务 6：SSE 客户端 + Pinia stores

**目标：** 实现前端流式读取工具与两个状态仓库。

**文件：**
- 创建：`travel-h5/src/utils/sse.js`、`travel-h5/src/stores/chat.js`、`travel-h5/src/stores/travel.js`

- [ ] **步骤 1：创建 SSE 客户端**

创建 `travel-h5/src/utils/sse.js`：
```js
// POST + SSE 流式读取：fetch + ReadableStream，按 \n\n 切事件
export async function streamRequest(url, body, { onChunk, onComplete, onError, signal } = {}) {
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      onError?.(new Error('请求失败(' + resp.status + '): ' + txt))
      return
    }

    const reader = resp.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })

      let i
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const evt = buf.slice(0, i)
        buf = buf.slice(i + 2)
        const line = evt.split('\n').find((l) => l.startsWith('data:'))
        if (!line) continue
        let msg
        try {
          msg = JSON.parse(line.slice(5).trim())
        } catch {
          continue
        }
        if (msg.type === 'chunk') onChunk?.(msg.content)
        else if (msg.type === 'complete') { onComplete?.(msg.data); return }
        else if (msg.type === 'error') { onError?.(new Error(msg.message)); return }
      }
    }
  } catch (e) {
    if (e.name === 'AbortError') return
    onError?.(e)
  }
}
```

- [ ] **步骤 2：创建 chat store**

创建 `travel-h5/src/stores/chat.js`：
```js
import { defineStore } from 'pinia'

export const useChatStore = defineStore('chat', {
  state: () => ({
    // [{ role: 'user'|'assistant', content, time, typing? }]
    messages: [],
  }),
  actions: {
    add(message) {
      this.messages.push(message)
    },
    clear() {
      this.messages = []
    },
    // 供后端使用的历史：过滤掉空内容（如流式占位气泡）
    history() {
      return this.messages
        .filter((m) => m.content && String(m.content).trim())
        .map((m) => ({ role: m.role, content: m.content }))
    },
  },
})
```

- [ ] **步骤 3：创建 travel store**

创建 `travel-h5/src/stores/travel.js`：
```js
import { defineStore } from 'pinia'

export const useTravelStore = defineStore('travel', {
  state: () => ({
    currentItinerary: null, // complete 返回的行程 JSON
    loading: false,
    error: null,
  }),
  actions: {
    setItinerary(data) {
      this.currentItinerary = data
      this.error = null
    },
    setLoading(v) {
      this.loading = v
    },
    setError(e) {
      this.error = e
    },
  },
})
```

- [ ] **步骤 4：Commit**

```bash
cd "项目代码"
git add travel-h5/src/utils/sse.js travel-h5/src/stores
git commit -m "feat(web): SSE客户端与chat/travel状态仓库"
```

---

## 任务 7：业务组件（SpotItem / BudgetTable / ChatBubble）

**目标：** 实现三个纯展示组件，供页面复用。

**文件：**
- 创建：`travel-h5/src/components/SpotItem.vue`、`BudgetTable.vue`、`ChatBubble.vue`

- [ ] **步骤 1：创建 SpotItem.vue**

创建 `travel-h5/src/components/SpotItem.vue`：
```vue
<template>
  <div class="spot-item">
    <div class="spot-period">
      <span class="dot" :style="{ background: color }"></span>
      <span class="period-label" :style="{ color }">{{ period }}</span>
    </div>
    <div class="spot-name">{{ spot.spot }}</div>
    <div class="spot-meta">{{ spot.duration }}<span v-if="spot.ticket"> | {{ spot.ticket }}</span></div>
    <div class="spot-desc">{{ spot.description }}</div>
  </div>
</template>

<script setup>
defineProps({
  period: { type: String, required: true },
  spot: { type: Object, required: true },
  color: { type: String, default: '#FF9500' },
})
</script>

<style scoped>
.spot-item { padding: 10px 0; }
.spot-period { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.spot-name { font-size: 16px; font-weight: 600; margin-top: 6px; color: #333; }
.spot-meta { font-size: 12px; color: #999; margin-top: 4px; }
.spot-desc { font-size: 14px; color: #666; line-height: 1.6; margin-top: 6px; }
</style>
```

- [ ] **步骤 2：创建 BudgetTable.vue**

创建 `travel-h5/src/components/BudgetTable.vue`：
```vue
<template>
  <div class="budget-table">
    <van-cell v-for="row in rows" :key="row.key" :title="row.label">
      <template #value>¥{{ breakdown[row.key] ?? 0 }}</template>
    </van-cell>
    <van-cell title="合计">
      <template #value><span class="total">¥{{ total }}</span></template>
    </van-cell>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  breakdown: { type: Object, required: true },
})

const rows = [
  { key: 'accommodation', label: '住宿' },
  { key: 'food', label: '餐饮' },
  { key: 'transportation', label: '交通' },
  { key: 'tickets', label: '门票' },
  { key: 'other', label: '其他' },
]

const total = computed(() =>
  rows.reduce((sum, r) => sum + (Number(props.breakdown[r.key]) || 0), 0)
)
</script>

<style scoped>
.budget-table { margin-top: 4px; }
.total { color: #FF9500; font-weight: 600; }
</style>
```

- [ ] **步骤 3：创建 ChatBubble.vue**

创建 `travel-h5/src/components/ChatBubble.vue`：
```vue
<template>
  <div class="bubble-wrap" :class="role">
    <van-image v-if="role === 'assistant'" round :src="avatar" class="avatar" />
    <div class="bubble">
      <div class="content">{{ content }}<span v-if="typing" class="cursor">▋</span></div>
      <div v-if="time" class="time">{{ time }}</div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  role: { type: String, required: true }, // 'user' | 'assistant'
  content: { type: String, default: '' },
  time: { type: String, default: '' },
  typing: { type: Boolean, default: false },
})

const avatar = 'https://img.yzcdn.cn/vant/cat.jpeg'
</script>

<style scoped>
.bubble-wrap { display: flex; margin: 12px 0; padding: 0 12px; }
.bubble-wrap.user { justify-content: flex-end; }
.bubble-wrap.assistant { justify-content: flex-start; }
.avatar { width: 32px; height: 32px; flex-shrink: 0; margin-right: 8px; background: #e6f0ff; }
.bubble { max-width: 75%; padding: 10px 14px; border-radius: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
.assistant .bubble { background: #fff; border-radius: 4px 12px 12px 12px; }
.user .bubble { background: #e6f0ff; border-radius: 12px 4px 12px 12px; }
.content { font-size: 14px; color: #333; line-height: 1.6; word-break: break-word; white-space: pre-wrap; }
.time { font-size: 11px; color: #bbb; margin-top: 4px; text-align: right; }
.cursor { animation: blink 1s step-start infinite; }
@keyframes blink { 50% { opacity: 0; } }
</style>
```

- [ ] **步骤 4：Commit**

```bash
cd "项目代码"
git add travel-h5/src/components
git commit -m "feat(web): SpotItem/BudgetTable/ChatBubble 组件"
```

---

## 任务 8：首页 Home.vue

**目标：** 表单（目的地/预算/天数）+ 热门城市 + 快捷入口，点击"开始规划"流式请求并跳详情页。

**文件：**
- 创建：`travel-h5/src/views/Home.vue`

- [ ] **步骤 1：创建 Home.vue**

创建 `travel-h5/src/views/Home.vue`：
```vue
<template>
  <div class="home">
    <van-nav-bar title="智能旅游助手" />

    <div class="tip-bar">
      <van-icon name="info-o" class="tip-icon" />
      <span>基于 AI 的智能景点介绍与行程规划系统</span>
    </div>

    <div class="card">
      <div class="card-title">规划你的旅程</div>
      <van-field label="目的地" :model-value="form.city" readonly is-link
        placeholder="请选择目的地" @click="showCityPicker = true" />
      <van-field label="预算(元)" v-model="form.budget" type="number" placeholder="请输入预算金额" />
      <van-field label="天数">
        <template #input>
          <van-stepper v-model="form.days" min="1" max="15" />
        </template>
      </van-field>
      <van-button type="primary" block round class="submit" :loading="loading" @click="onSubmit">
        开始规划
      </van-button>
    </div>

    <div class="card">
      <div class="card-title">快捷入口</div>
      <van-grid :column-num="2" :border="false">
        <van-grid-item icon="chat-o" text="AI 对话" @click="$router.push('/chat')" />
        <van-grid-item icon="user-o" text="我的" @click="$router.push('/profile')" />
      </van-grid>
    </div>

    <div class="card">
      <div class="card-title">热门目的地</div>
      <div class="city-grid">
        <span v-for="c in cities" :key="c" class="city-tag" :class="{ active: form.city === c }" @click="form.city = c">
          {{ c }}
        </span>
      </div>
    </div>

    <van-popup v-model:show="showCityPicker" position="bottom">
      <van-picker :columns="cityColumns" @confirm="onPickCity" @cancel="showCityPicker = false" />
    </van-popup>

    <van-overlay :show="loading" class="loading-overlay">
      <div class="loading-box">
        <van-loading type="spinner" color="#3F8CFF" />
        <div class="loading-text">{{ loadingText }}</div>
      </div>
    </van-overlay>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { streamRequest } from '../utils/sse.js'
import { useTravelStore } from '../stores/travel.js'

const router = useRouter()
const travelStore = useTravelStore()

const cities = ['北京', '上海', '广州', '深圳', '成都', '杭州', '西安', '重庆', '南京', '武汉', '苏州', '长沙']
const cityColumns = cities
const form = reactive({ city: '北京', budget: '', days: 3 })
const showCityPicker = ref(false)
const loading = ref(false)
const loadingText = ref('正在为您规划行程，请稍候...')

function onPickCity({ selectedValues }) {
  form.city = Array.isArray(selectedValues) ? (selectedValues[0] || '北京') : selectedValues
  showCityPicker.value = false
}

async function onSubmit() {
  if (!form.city) return showToast('请选择目的地')
  const budget = Number(form.budget)
  if (!budget || budget <= 0) return showToast('请输入有效预算')

  loading.value = true
  travelStore.setLoading(true)
  let errorMsg = null
  let result = null

  try {
    await streamRequest('/api/travel/recommend',
      { city: form.city, budget, days: form.days },
      {
        onComplete: (data) => { result = data },
        onError: (e) => { errorMsg = e.message },
      }
    )
    if (errorMsg) { showToast(errorMsg); return }
    if (!result) { showToast('未收到行程结果，请重试'); return }
    travelStore.setItinerary(result)
    router.push('/detail')
  } finally {
    loading.value = false
    travelStore.setLoading(false)
  }
}
</script>

<style scoped>
.tip-bar {
  display: flex; align-items: center; gap: 6px;
  background: #fff3e0; color: #8a5a00;
  padding: 10px 14px; font-size: 13px;
}
.tip-icon { font-size: 16px; }
.submit { margin-top: 16px; }
.city-grid { display: flex; flex-wrap: wrap; gap: 10px; }
.city-tag {
  padding: 6px 14px; border-radius: 8px; background: #f0f0f0;
  font-size: 14px; color: #333; cursor: pointer;
}
.city-tag.active { background: var(--primary); color: #fff; font-weight: 600; }
.loading-overlay { display: flex; align-items: center; justify-content: center; }
.loading-box { display: flex; flex-direction: column; align-items: center; gap: 12px; }
.loading-text { color: #fff; font-size: 14px; }
</style>
```

- [ ] **步骤 2：启动前后端，验证首页打开**

确保后端在跑（任务 1/4）。启动前端：
```bash
cd "项目代码/travel-h5"
npm run dev
```
浏览器访问 `http://localhost:5174/home`。
预期：显示导航栏、提示栏、表单（目的地默认"北京"、天数 3）、快捷入口、热门城市网格、底部 tabbar。无控制台报错。

- [ ] **步骤 3：验证"开始规划"端到端（需后端+真实key）**

填预算（如 3000）、天数 2，点"开始规划"。
预期：出现加载遮罩；完成后自动跳转到 `/detail`（详情页将在任务 9 完成，本步先确认请求发出、跳转触发、控制台无报错）。

- [ ] **步骤 4：Commit**

```bash
cd "项目代码"
git add travel-h5/src/views/Home.vue
git commit -m "feat(web): 首页表单与行程生成跳转"
```

---

## 任务 9：详情页 Detail.vue

**目标：** 从 travel store 读行程，渲染概览/每日卡片/预算/提示；store 为空显示空状态。

**文件：**
- 创建：`travel-h5/src/views/Detail.vue`

- [ ] **步骤 1：创建 Detail.vue**

创建 `travel-h5/src/views/Detail.vue`：
```vue
<template>
  <div class="detail">
    <van-nav-bar :title="(itinerary?.city || '行程') + '行程规划'" left-arrow @click-left="$router.back()">
      <template #right>
        <span v-if="itinerary" class="budget-tip">预算: ¥{{ itinerary.totalBudget }}</span>
      </template>
    </van-nav-bar>

    <template v-if="itinerary">
      <div class="overview card">
        <div class="title">{{ itinerary.city }} · {{ itinerary.days }}天行程</div>
        <div class="budget">预算: ¥{{ itinerary.totalBudget }}</div>
      </div>

      <van-collapse v-model="activeNames" class="day-collapse">
        <van-collapse-item v-for="day in itinerary.dailyItinerary" :key="day.day" :title="day.date || ('第' + day.day + '天')" :name="day.day">
          <SpotItem v-if="day.morning" period="上午" :spot="day.morning" color="#FF9500" />
          <SpotItem v-if="day.afternoon" period="下午" :spot="day.afternoon" color="#3F8CFF" />
          <SpotItem v-if="day.evening" period="晚上" :spot="day.evening" color="#9B59B6" />
        </van-collapse-item>
      </van-collapse>

      <div class="card">
        <div class="card-title">预算明细</div>
        <BudgetTable :breakdown="itinerary.budgetBreakdown || {}" />
      </div>

      <div class="card" v-if="itinerary.tips && itinerary.tips.length">
        <div class="card-title">温馨提示</div>
        <div v-for="(t, i) in itinerary.tips" :key="'t' + i" class="li">• {{ t }}</div>
      </div>

      <div class="card" v-if="itinerary.warnings && itinerary.warnings.length">
        <div class="card-title">注意事项</div>
        <div v-for="(w, i) in itinerary.warnings" :key="'w' + i" class="li warn">⚠ {{ w }}</div>
      </div>

      <div class="footer">
        <van-button type="primary" block round @click="$router.push('/chat')">咨询 AI 助手</van-button>
      </div>
    </template>

    <div v-else class="empty">
      <van-empty description="请先在首页生成行程">
        <van-button type="primary" round @click="$router.push('/home')">去首页</van-button>
      </van-empty>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useTravelStore } from '../stores/travel.js'
import SpotItem from '../components/SpotItem.vue'
import BudgetTable from '../components/BudgetTable.vue'

const travelStore = useTravelStore()
const itinerary = computed(() => travelStore.currentItinerary)
// 默认展开第一天
const activeNames = ref([1])
</script>

<style scoped>
.overview { display: flex; justify-content: space-between; align-items: center; }
.overview .title { font-size: 18px; font-weight: 700; }
.overview .budget { color: #FF9500; font-weight: 600; }
.day-collapse { margin: 12px 10px 0; border-radius: 12px; overflow: hidden; }
.li { font-size: 14px; color: #666; line-height: 1.8; }
.li.warn { color: #d97706; }
.footer { padding: 16px; }
.empty { padding-top: 40px; }
</style>
```

- [ ] **步骤 2：验证完整推荐流程**

前端已在跑。从首页点"开始规划"，生成完成后跳详情页。
预期：详情页显示城市·N天行程、预算、可折叠的每日卡片（上午/下午/晚上各时段用 SpotItem）、预算明细表（含合计）、温馨提示/注意事项、底部"咨询 AI 助手"按钮。字段与生成 JSON 对应。

- [ ] **步骤 3：验证空状态**

直接访问 `http://localhost:5174/detail`（先刷新页面清空 store）。
预期：显示空状态"请先在首页生成行程" + "去首页"按钮，点击回首页。

- [ ] **步骤 4：Commit**

```bash
cd "项目代码"
git add travel-h5/src/views/Detail.vue
git commit -m "feat(web): 行程详情页渲染与空状态"
```

---

## 任务 10：对话页 Chat.vue

**目标：** 多轮 AI 对话，流式打字机渲染，快捷问题。

**文件：**
- 创建：`travel-h5/src/views/Chat.vue`

- [ ] **步骤 1：创建 Chat.vue**

创建 `travel-h5/src/views/Chat.vue`：
```vue
<template>
  <div class="chat">
    <van-nav-bar title="AI 旅游助手" left-arrow @click-left="$router.back()" />

    <div class="msg-list" ref="listRef">
      <div v-if="chatStore.messages.length === 0" class="welcome">
        👋 你好，我是 AI 旅游助手，有什么旅游问题尽管问我～
      </div>
      <ChatBubble
        v-for="(m, i) in chatStore.messages"
        :key="i"
        :role="m.role"
        :content="m.content"
        :time="m.time"
        :typing="m.typing"
      />
    </div>

    <div class="quick-tags">
      <span v-for="q in quickQuestions" :key="q" class="tag" @click="send(q)">{{ q }}</span>
    </div>

    <div class="input-bar">
      <van-field v-model="input" placeholder="输入您的问题..." class="input" @keyup.enter="send()" />
      <van-button type="primary" round class="send" :disabled="!input.trim() || sending" @click="send()">
        发送
      </van-button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { showToast } from 'vant'
import { streamRequest } from '../utils/sse.js'
import { useChatStore } from '../stores/chat.js'
import ChatBubble from '../components/ChatBubble.vue'

const chatStore = useChatStore()
const input = ref('')
const sending = ref(false)
const listRef = ref(null)
const quickQuestions = ['北京有哪些必去的景点？', '上海美食推荐', '成都三日游攻略', '如何选择旅行保险？']

function now() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}

async function scrollToBottom() {
  await nextTick()
  if (listRef.value) listRef.value.scrollTop = listRef.value.scrollHeight
}

async function send(text) {
  const content = (text != null ? text : input.value).trim()
  if (!content || sending.value) return

  input.value = ''
  sending.value = true

  // 1. 先记录用户消息
  chatStore.add({ role: 'user', content, time: now() })
  // 2. 取历史（此刻不含 AI 占位）
  const history = chatStore.history()
  // 3. 加 AI 占位气泡
  const aiIdx = chatStore.messages.length
  chatStore.add({ role: 'assistant', content: '', time: now(), typing: true })
  await scrollToBottom()

  let errorMsg = null
  await streamRequest('/api/travel/chat', { messages: history }, {
    onChunk: (c) => {
      chatStore.messages[aiIdx].content += c
      scrollToBottom()
    },
    onComplete: (data) => {
      if (data && data.reply) chatStore.messages[aiIdx].content = data.reply
      chatStore.messages[aiIdx].typing = false
    },
    onError: (e) => { errorMsg = e.message },
  })

  chatStore.messages[aiIdx].typing = false
  if (errorMsg) {
    showToast(errorMsg)
    if (!chatStore.messages[aiIdx].content) chatStore.messages.splice(aiIdx, 1)
  }
  sending.value = false
  scrollToBottom()
}
</script>

<style scoped>
.chat { display: flex; flex-direction: column; height: 100vh; background: #f5f5f5; }
.msg-list { flex: 1; overflow-y: auto; padding: 12px 0; }
.welcome { text-align: center; color: #999; font-size: 14px; padding: 40px 20px; }
.quick-tags { display: flex; flex-wrap: wrap; gap: 8px; padding: 8px 12px; background: #fff; }
.tag { padding: 5px 12px; border-radius: 6px; background: #e6f0ff; color: #333; font-size: 13px; cursor: pointer; }
.input-bar { display: flex; gap: 8px; padding: 8px 12px; background: #fff; border-top: 1px solid #eee; }
.input { flex: 1; }
.send { flex-shrink: 0; }
</style>
```

- [ ] **步骤 2：验证单轮对话**

前端在跑。访问 `/chat`，输入"北京有哪些必去的景点？"并发送。
预期：用户气泡出现在右侧；左侧出现 AI 气泡并以打字机效果逐字增长；完成后停止闪烁。

- [ ] **步骤 3：验证多轮上下文**

接着输入"那门票大概多少钱？"（指代上文景点）。
预期：AI 回复能承接上文景点话题（说明历史已带入）。

- [ ] **步骤 4：验证快捷问题**

点击底部快捷问题标签。
预期：自动作为消息发送并得到流式回复。

- [ ] **步骤 5：Commit**

```bash
cd "项目代码"
git add travel-h5/src/views/Chat.vue
git commit -m "feat(web): AI多轮对话页与流式打字机"
```

---

## 任务 11：我的页 Profile.vue

**目标：** 按文档实现个人中心（用户信息区 + 服务菜单占位 + 关于）。

**文件：**
- 创建：`travel-h5/src/views/Profile.vue`

- [ ] **步骤 1：创建 Profile.vue**

创建 `travel-h5/src/views/Profile.vue`：
```vue
<template>
  <div class="profile-container">
    <van-nav-bar title="我的" />

    <!-- 用户信息区域 -->
    <div class="user-info">
      <van-image :src="userAvatar" round class="avatar" />
      <div class="user-details">
        <h2 class="user-name">{{ userName }}</h2>
        <p class="user-desc">欢迎使用智能旅游助手</p>
      </div>
    </div>

    <!-- 功能菜单 -->
    <div class="menu-section">
      <h3 class="menu-title">我的服务</h3>
      <van-cell-group>
        <van-cell title="我的收藏" is-link icon="star-o" @click="showToast('功能开发中')" />
        <van-cell title="历史记录" is-link icon="clock-o" @click="showToast('功能开发中')" />
        <van-cell title="设置" is-link icon="setting-o" @click="showToast('功能开发中')" />
      </van-cell-group>
    </div>

    <!-- 关于我们 -->
    <div class="menu-section">
      <h3 class="menu-title">关于</h3>
      <van-cell-group>
        <van-cell title="关于我们" is-link @click="aboutDialogVisible = true" />
        <van-cell title="版本信息" value="v1.0.0" />
      </van-cell-group>
    </div>

    <!-- 关于我们对话框 -->
    <van-dialog v-model:show="aboutDialogVisible" title="关于我们" show-cancel-button>
      <div class="about-content">
        <p>智能旅游助手 v1.0.0</p>
        <p class="mt-2">基于 AI 技术的智能旅游规划平台</p>
        <p class="mt-2">为您提供个性化的旅游行程推荐和实时旅游咨询服务</p>
        <p class="mt-4 text-center">© 2024 智能旅游助手</p>
      </div>
    </van-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { showToast } from 'vant'

const userAvatar = 'https://img.yzcdn.cn/vant/cat.jpeg'
const userName = '游客'
const aboutDialogVisible = ref(false)
</script>

<style scoped>
.profile-container { padding-bottom: 60px; }
.user-info {
  display: flex; align-items: center; padding: 30px 20px;
  background: linear-gradient(135deg, #1989fa 0%, #36cbcb 100%); color: white;
}
.avatar { width: 80px; height: 80px; border: 3px solid rgba(255,255,255,0.3); }
.user-details { margin-left: 20px; }
.user-name { font-size: 20px; font-weight: 600; margin: 0 0 5px; }
.user-desc { font-size: 14px; opacity: 0.9; margin: 0; }
.menu-section { background: #fff; border-radius: 12px; margin: 15px 10px 0; overflow: hidden; }
.menu-title { font-size: 14px; color: #646566; padding: 12px 15px; margin: 0; border-bottom: 1px solid #f0f0f0; }
.about-content { text-align: center; line-height: 1.6; padding: 10px; }
.mt-2 { margin-top: 8px; }
.mt-4 { margin-top: 16px; }
.text-center { text-align: center; }
</style>
```

- [ ] **步骤 2：验证我的页**

访问 `/profile`（或点底部 tab"我的"）。
预期：渐变蓝用户信息区（头像+"游客"+简介）；点收藏/历史/设置弹出"功能开发中" toast；点"关于我们"弹出对话框；版本信息显示 v1.0.0。

- [ ] **步骤 3：Commit**

```bash
cd "项目代码"
git add travel-h5/src/views/Profile.vue
git commit -m "feat(web): 我的页（个人中心，MVP占位）"
```

---

## 任务 12：端到端联调与错误/边界验证

**目标：** 跑通完整链路，覆盖错误路径与边界，确保无白屏。

**文件：**
- 创建：`server/README.md`、`travel-h5/README.md`（运行说明，可选但推荐）

- [ ] **步骤 1：创建后端 README**

创建 `server/README.md`：
````markdown
# 智能旅游助手 - 后端

## 启动
```bash
npm install
cp .env.example .env   # 填入商汤 LLM_API_KEY
npm run dev
```
服务运行在 http://localhost:3000

## 接口
- `GET  /api/health` 健康检查
- `POST /api/travel/recommend` 行程规划（SSE 流式），body: `{city,budget,days}`
- `POST /api/travel/chat` AI 对话（SSE 流式），body: `{messages:[{role,content}]}`

## 测试
```bash
npm test   # jsonExtract 单元测试（node:test）
```
````

- [ ] **步骤 2：确认两端服务都在运行**

后端：`cd server && npm run dev`（:3000）。前端：`cd travel-h5 && npm run dev`（:5174）。
确认 `curl http://localhost:3000/api/health` 正常。

- [ ] **步骤 3：完整主流程验证**

在 `http://localhost:5174/home`：选"北京"、预算 3000、天数 2，点"开始规划"。
预期：加载态 → 自动跳详情页 → 每日行程/预算明细/提示全部正确渲染 → 点"咨询 AI 助手"进对话页 → 多轮问答正常。

- [ ] **步骤 4：错误路径验证**

- 把 `server/.env` 的 `LLM_API_KEY` 改成无效值，重启后端，再点"开始规划"：预期前端 toast 提示错误（非白屏）。验证后改回真实 key。
- 在详情页直接刷新（`/detail`）：预期显示空状态。
- 生成过程中关闭页面：后端日志无未捕获异常（req.on('close') 中止流）。

- [ ] **步骤 5：边界验证**

- 首页预算留空或填 0：点"开始规划"被前端 `showToast` 拦截，不发请求。
- 天数 stepper 限制在 1–15，无法越界。
- 对话页空输入：发送按钮禁用。

- [ ] **步骤 6：Commit**

```bash
cd "项目代码"
git add server/README.md travel-h5/README.md 2>/dev/null || git add server/README.md
git commit -m "docs: 联调验证完成与运行说明"
```

---

## 自检（计划作者执行）

**1. 规格覆盖度** — 逐条对照规格章节：
- 概述/范围 → 任务 1–12 全覆盖 ✅
- 关键决策（商汤/provider 抽象）→ 任务 3 `llm.js` ✅；多轮 → 任务 4 `streamChat` + 任务 10 ✅；MVP 占位 → 任务 11 ✅；方案 A LangChain → 任务 3/4 ✅
- 目录结构 → 任务 1/5 建立全部文件 ✅
- API 三接口 → 任务 1 health、任务 4 recommend/chat ✅
- 后端 provider/service/流式/错误兜底 → 任务 2/3/4 ✅
- 前端路由/页面/组件/stores/sse → 任务 5/6/7/8/9/10/11 ✅
- 两种流式渲染策略（recommend 加载态 / chat 打字机）→ 任务 8 加载遮罩 + 任务 10 打字机 ✅
- 错误处理（校验/JSON 三级/中断/CORS）→ 任务 2/4 ✅
- 测试策略 → 任务 2 node:test + 任务 4/8/9/10/12 手动/Apifox ✅
- 非目标 → 计划未引入登录/DB/单测框架，符合 ✅

**2. 占位符扫描** — 无 "TODO/待定/类似任务N/添加适当错误处理" 等模式，每个代码步骤含完整代码。✅

**3. 类型/命名一致性** — 抽查：
- `streamRecommendation` / `streamChat`（任务 4 定义）↔ 任务 4 路由调用一致 ✅
- `setSSEHeaders` / `writeSSE` / `endSSE`（任务 3）↔ 任务 4 路由一致 ✅
- `extractJson` / `validateItinerary`（任务 2）↔ 任务 4 service 一致 ✅
- `streamRequest(url,body,{onChunk,onComplete,onError,signal})`（任务 6）↔ 任务 8/10 调用一致 ✅
- store action `setItinerary/setLoading`（任务 6）↔ 任务 8 调用一致 ✅；`chatStore.history()/add()`（任务 6）↔ 任务 10 一致 ✅
- SSE 事件 `{type:'chunk'|'complete'|'error'}` 前后端一致（任务 4 写入 ↔ 任务 6 解析）✅
- 行程字段 `dailyItinerary/budgetBreakdown/tips/warnings`（任务 2 校验 ↔ 任务 9 渲染 ↔ 提示词 任务 3）一致 ✅

未发现遗漏或矛盾。
