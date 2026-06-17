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
import { ref, reactive, onBeforeUnmount } from 'vue'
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
const abortRef = ref(null)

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
  const controller = new AbortController()
  abortRef.value = controller

  try {
    await streamRequest('/api/travel/recommend',
      { city: form.city, budget, days: form.days },
      {
        onComplete: (data) => { result = data },
        onError: (e) => { errorMsg = e.message },
        signal: controller.signal,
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

onBeforeUnmount(() => {
  abortRef.value?.abort()
})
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
