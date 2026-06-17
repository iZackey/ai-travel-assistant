<template>
  <div class="spot-item">
    <div class="spot-period">
      <span class="dot" :style="{ background: color }"></span>
      <span class="period-label" :style="{ color }">{{ period }}</span>
    </div>
    <div class="spot-name">{{ spot.spot }}</div>
    <div class="spot-meta">{{ spot.duration }}<span v-if="spot.ticket"> | {{ spot.ticket }}</span></div>
    <div class="spot-desc">{{ spot.description }}</div>
  </div>
</template>

<script setup>
defineProps({
  period: { type: String, required: true },
  spot: { type: Object, required: true },
  color: { type: String, default: '#FF9500' },
})
</script>

<style scoped>
.spot-item { padding: 10px 0; }
.spot-period { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; }
.dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
.spot-name { font-size: 16px; font-weight: 600; margin-top: 6px; color: #333; }
.spot-meta { font-size: 12px; color: #999; margin-top: 4px; }
.spot-desc { font-size: 14px; color: #666; line-height: 1.6; margin-top: 6px; }
</style>
