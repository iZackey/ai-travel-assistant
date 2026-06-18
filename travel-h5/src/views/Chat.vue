<template>
  <div class="chat">
    <van-nav-bar fixed title="AI 旅游助手" left-arrow @click-left="$router.back()" />

    <div class="msg-list" ref="listRef">
      <div v-if="chatStore.messages.length === 0" class="welcome">
        👋 你好，我是 AI 旅游助手，有什么旅游问题尽管问我～
      </div>
      <ChatBubble v-for="(m, i) in chatStore.messages" :key="i" :role="m.role" :content="m.content" :time="m.time"
        :typing="m.typing" />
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
import { ref, nextTick, onBeforeUnmount } from 'vue'
import { showToast } from 'vant'
import { streamRequest } from '../utils/sse.js'
import { useChatStore } from '../stores/chat.js'
import ChatBubble from '../components/ChatBubble.vue'

const chatStore = useChatStore()
const input = ref('')
const sending = ref(false)
const listRef = ref(null)
const abortRef = ref(null)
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
  const controller = new AbortController()
  abortRef.value = controller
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
    signal: controller.signal,
  })

  chatStore.messages[aiIdx].typing = false
  if (errorMsg) {
    showToast(errorMsg)
    if (!chatStore.messages[aiIdx].content) chatStore.messages.splice(aiIdx, 1)
  }
  sending.value = false
  scrollToBottom()
}

onBeforeUnmount(() => {
  abortRef.value?.abort()
})
</script>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f5f5;
  padding-bottom: 118px;
  padding-top: 48px;
}

.msg-list {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.welcome {
  text-align: center;
  color: #999;
  font-size: 14px;
  padding: 40px 20px;
}

.quick-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  background: #fff;
}

.tag {
  padding: 5px 12px;
  border-radius: 6px;
  background: #e6f0ff;
  color: #333;
  font-size: 13px;
  cursor: pointer;
}

.input-bar {
  display: flex;
  gap: 8px;
  padding: 8px 12px;
  background: #fff;
  border-top: 1px solid #eee;
  position: fixed;
  bottom: 50px;
  left: 0;
  right: 0;
}

.input {
  flex: 1;
}

.send {
  flex-shrink: 0;
}
</style>
