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
