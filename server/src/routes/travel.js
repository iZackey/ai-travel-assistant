import { Router } from 'express'
import { setSSEHeaders, writeSSE, endSSE } from '../utils/streamUtils.js'
import { streamRecommendation, streamChat } from '../services/travelService.js'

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
  // 监听 res（非 req）的 close：Express 5 + Node 22 下 req.close 会在请求体读完后立即触发，
  // 从而误中断流式；res.close 才代表客户端真正断连。
  res.on('close', () => controller.abort())

  const result = await streamRecommendation(req.body, {
    onChunk: (c) => writeSSE(res, { type: 'chunk', content: c }),
    onError: (m) => writeSSE(res, { type: 'error', message: m }),
    signal: controller.signal,
  })

  if (result.ok) writeSSE(res, { type: 'complete', data: result.data })
  else if (!result.aborted) writeSSE(res, { type: 'error', message: result.error })
  endSSE(res)
})

// AI 对话（SSE 流式，多轮）
router.post('/travel/chat', async (req, res) => {
  const err = validateChat(req.body || {})
  if (err) return res.status(400).json({ success: false, message: err })

  setSSEHeaders(res)
  const controller = new AbortController()
  res.on('close', () => controller.abort())

  const result = await streamChat(req.body.messages, {
    onChunk: (c) => writeSSE(res, { type: 'chunk', content: c }),
    onError: (m) => writeSSE(res, { type: 'error', message: m }),
    signal: controller.signal,
  })

  if (result.ok) writeSSE(res, { type: 'complete', data: result.data })
  else if (!result.aborted) writeSSE(res, { type: 'error', message: result.error })
  endSSE(res)
})

export default router
