# 智能旅游助手 - 后端

基于 Express + LangChain + 商汤 SenseNova 的旅游规划 API，提供行程推荐与 AI 对话，均走 SSE 流式。

## 启动

```bash
npm install
cp .env.example .env   # 填入商汤 LLM_API_KEY
npm run dev
```

服务运行在 http://localhost:3000

## 接口

- `GET  /api/health` — 健康检查
- `POST /api/travel/recommend` — 行程规划（SSE 流式），body: `{city, budget, days}`
- `POST /api/travel/chat` — AI 对话（SSE 流式，多轮），body: `{messages:[{role, content}]}`

SSE 事件：`data: {"type":"chunk","content":"..."}` / `data: {"type":"complete","data":{...}}` / `data: {"type":"error","message":"..."}`

## 测试

```bash
npm test   # jsonExtract 单元测试（node:test）
```

## 配置（.env）

```
PORT=3000
LLM_BASE_URL=https://token.sensenova.cn/v1
LLM_API_KEY=你的商汤密钥
LLM_MODEL=sensenova-6.7-flash-lite
ALLOWED_ORIGIN=http://localhost:5174
```
