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
