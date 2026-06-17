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
    if (signal?.aborted) return { ok: false, aborted: true, error: 'aborted', raw: full }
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
    if (signal?.aborted) return { ok: false, aborted: true, error: 'aborted', raw: full }
    onError?.(e.message)
    return { ok: false, error: e.message, raw: full }
  }
}
