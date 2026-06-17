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
