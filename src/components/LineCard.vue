<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({
  line: {
    type: Object,
    required: true
  },
  stats: {
    type: Object,
    required: true
  }
})

const router = useRouter()

const navigateToLine = () => {
  router.push({ name: 'LineDetail', params: { id: props.line.id } })
}

const cardColor = computed(() => {
    // Return a class or style based on line color if needed
    // For now using the passed color for text accent
    return props.line.color
})
</script>

<template>
  <div class="line-card" @click="navigateToLine">
    <div class="card-header">
      <h2 :style="{ color: line.color }">{{ line.name }}</h2>
    </div>
    
    <div class="card-body">
      <div class="main-stat">
        <div class="stat-group center-group">
            <span class="stat-number red-text">{{ stats.red }}</span>
            <span class="stat-value grey-text" style="font-size: 1.2rem; align-self: center;">({{ stats.redPct }}%)</span>
        </div>
      </div>
      
      <div class="sub-stats">
        <div class="stat-item">
          <span class="stat-label">Green</span>
          <div class="stat-group">
             <span class="stat-value green-text">{{ stats.green }}</span>
             <span class="stat-value grey-text">({{ stats.greenPct }}%)</span>
          </div>
        </div>
        <div class="stat-item">
          <span class="stat-label">Total</span>
          <span class="stat-value">{{ stats.total }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.line-card {
  background: var(--card-bg);
  border-radius: 12px;
  padding: 24px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 180px;
}

.line-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 10px 15px rgba(0, 0, 0, 0.3);
  background: #23304a;
}

.card-header h2 {
  margin: 0;
  font-size: 2rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.card-body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.main-stat {
  display: flex;
  justify-content: center;
  align-items: center;
}

.stat-number {
  font-size: 3.5rem;
  font-weight: 900;
  line-height: 1;
}

.pct-symbol {
  font-size: 2rem;
  vertical-align: super;
  margin-left: 4px;
}

.sub-stats {
  display: flex;
  justify-content: space-between;
  width: 100%;
  border-top: 1px solid rgba(255,255,255,0.1);
  padding-top: 16px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-label {
  font-size: 0.8rem;
  color: var(--text-secondary);
  text-transform: uppercase;
}

.stat-value {
  font-size: 1.1rem;
  font-weight: bold;
}
.stat-group {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.center-group {
    justify-content: center;
    align-items: center;
}

.grey-text {
  color: #64748b;
  font-size: 0.9rem;
  font-weight: 500;
}
</style>
