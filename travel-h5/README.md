# 智能旅游助手 - 前端（H5）

基于 Vue3 + Vant 4 + Pinia 的移动端旅游规划应用。

## 启动

```bash
npm install
npm run dev
```

服务运行在 http://localhost:5174

需先启动后端（`../server`）。开发期 Vite proxy 自动转发 `/api` → http://localhost:3000，免 CORS。

## 功能页面

- `/home` 首页（城市/预算/天数表单 → 流式生成行程 → 跳详情）
- `/detail` 行程详情（每日行程卡片 + 预算明细 + 提示）
- `/chat` AI 多轮对话（流式打字机）
- `/profile` 我的（个人中心，MVP 占位）

## 构建

```bash
npm run build
```
