<script setup>
import { computed } from 'vue'
import { LINES, MOCK_ASSETS } from '../data/mockData'
import LineCard from '../components/LineCard.vue'

// Calculate stats for each line
const lineStats = computed(() => {
  const stats = {}
  
  LINES.forEach(line => {
    const assets = MOCK_ASSETS.filter(a => a.lineId === line.id)
    const total = assets.length
    const red = assets.filter(a => a.status === 'Severe Overdue').length
    const green = assets.filter(a => a.status === 'On Track').length
    
    // Calculate Percentages
    const redPct = total > 0 ? Math.round((red / total) * 100) : 0
    const greenPct = total > 0 ? Math.round((green / total) * 100) : 0

    stats[line.id] = {
      total: total,
      red: red,
      green: green,
      redPct: redPct,
      greenPct: greenPct
    }
  })
  
  return stats
})
</script>

<template>
  <div class="page-container landing-page">
    <div class="dashboard-header">
      <h2>Asset Condition Overview</h2>
      <div class="legend">
        <div class="legend-item"><span class="dot red"></span> Severe Overdue (Count)</div>
        <div class="legend-item"><span class="dot green"></span> On Track (Count)</div>
      </div>
    </div>
    
    <div class="lines-grid">
      <LineCard 
        v-for="line in LINES" 
        :key="line.id" 
        :line="line"
        :stats="lineStats[line.id]"
      />
    </div>
  </div>
</template>

<style scoped>
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
}

.dashboard-header h2 {
  font-size: 1.5rem;
  font-weight: 600;
  color: var(--text-primary);
  border-left: 4px solid var(--accent-color);
  padding-left: 16px;
}

.legend {
  display: flex;
  gap: 16px;
  background: rgba(0,0,0,0.2);
  padding: 8px 16px;
  border-radius: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  color: var(--text-secondary);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot.red { background: var(--danger-color); }
.dot.green { background: var(--success-color); }

.lines-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}
</style>
