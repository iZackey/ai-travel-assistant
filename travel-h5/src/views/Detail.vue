<template>
  <div class="detail">
    <van-nav-bar :title="(itinerary?.city || '行程') + '行程规划'" left-arrow @click-left="$router.back()">
      <template #right>
        <span v-if="itinerary" class="budget-tip">预算: ¥{{ itinerary.totalBudget ?? '-' }}</span>
      </template>
    </van-nav-bar>

    <template v-if="itinerary">
      <div class="overview card">
        <div class="title">{{ itinerary.city }} · {{ itinerary.days ?? '-' }}天行程</div>
        <div class="budget">预算: ¥{{ itinerary.totalBudget ?? '-' }}</div>
      </div>

      <van-collapse v-if="itinerary.dailyItinerary && itinerary.dailyItinerary.length" v-model="activeNames" class="day-collapse">
        <van-collapse-item v-for="day in itinerary.dailyItinerary" :key="day.day" :title="day.date || ('第' + day.day + '天')" :name="day.day">
          <SpotItem v-if="day.morning" period="上午" :spot="day.morning" color="#FF9500" />
          <SpotItem v-if="day.afternoon" period="下午" :spot="day.afternoon" color="#3F8CFF" />
          <SpotItem v-if="day.evening" period="晚上" :spot="day.evening" color="#9B59B6" />
        </van-collapse-item>
      </van-collapse>

      <div class="card">
        <div class="card-title">预算明细</div>
        <BudgetTable :breakdown="itinerary.budgetBreakdown || {}" />
      </div>

      <div class="card" v-if="itinerary.tips && itinerary.tips.length">
        <div class="card-title">温馨提示</div>
        <div v-for="(t, i) in itinerary.tips" :key="'t' + i" class="li">• {{ t }}</div>
      </div>

      <div class="card" v-if="itinerary.warnings && itinerary.warnings.length">
        <div class="card-title">注意事项</div>
        <div v-for="(w, i) in itinerary.warnings" :key="'w' + i" class="li warn">⚠ {{ w }}</div>
      </div>

      <div class="footer">
        <van-button type="primary" block round @click="$router.push('/chat')">咨询 AI 助手</van-button>
      </div>
    </template>

    <div v-else class="empty">
      <van-empty description="请先在首页生成行程">
        <van-button type="primary" round @click="$router.push('/home')">去首页</van-button>
      </van-empty>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useTravelStore } from '../stores/travel.js'
import SpotItem from '../components/SpotItem.vue'
import BudgetTable from '../components/BudgetTable.vue'

const travelStore = useTravelStore()
const itinerary = computed(() => travelStore.currentItinerary)
// 默认展开第一天
const activeNames = ref([1])
</script>

<style scoped>
.overview { display: flex; justify-content: space-between; align-items: center; }
.overview .title { font-size: 18px; font-weight: 700; }
.overview .budget { color: #FF9500; font-weight: 600; }
.day-collapse { margin: 12px 10px 0; border-radius: 12px; overflow: hidden; }
.li { font-size: 14px; color: #666; line-height: 1.8; }
.li.warn { color: #d97706; }
.footer { padding: 16px; }
.empty { padding-top: 40px; }
</style>
