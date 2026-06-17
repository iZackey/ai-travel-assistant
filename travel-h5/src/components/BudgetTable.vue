<template>
  <div class="budget-table">
    <van-cell v-for="row in rows" :key="row.key" :title="row.label">
      <template #value>¥{{ breakdown[row.key] ?? 0 }}</template>
    </van-cell>
    <van-cell title="合计">
      <template #value><span class="total">¥{{ total }}</span></template>
    </van-cell>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  breakdown: { type: Object, required: true },
})

const rows = [
  { key: 'accommodation', label: '住宿' },
  { key: 'food', label: '餐饮' },
  { key: 'transportation', label: '交通' },
  { key: 'tickets', label: '门票' },
  { key: 'other', label: '其他' },
]

const total = computed(() =>
  rows.reduce((sum, r) => sum + (Number(props.breakdown[r.key]) || 0), 0)
)
</script>

<style scoped>
.budget-table { margin-top: 4px; }
.total { color: #FF9500; font-weight: 600; }
</style>
