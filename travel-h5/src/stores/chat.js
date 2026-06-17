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
