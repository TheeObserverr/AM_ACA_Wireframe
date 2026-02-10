<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { LINES, getAssetsByLine, SYSTEMS } from '../data/mockData'
import { VideoPlay, Search } from '@element-plus/icons-vue'
import AssetListTable from '../components/AssetListTable.vue'

const route = useRoute()
const router = useRouter()
const chartContainer = ref(null)
let chartInstance = null

const lineId = computed(() => route.params.id)
const line = computed(() => LINES.find(l => l.id === lineId.value))
// Line Navigation
const visibleLine = ref(lineId.value)
watch(lineId, (newVal) => { visibleLine.value = newVal })
const handleLineChange = (val) => {
    router.push({ name: 'LineDetail', params: { id: val } })
}

const assets = computed(() => getAssetsByLine(lineId.value))

// Navigation & Tab State
const activeTab = ref('line')

// Filters
const filterSystem = ref('')
const filterSubSystem = ref('')
const filterCriticality = ref('')
const filterStatus = ref('')
const filterValidation = ref('')

// Filter Options (computed from current line assets)
const systemOptions = computed(() => {
    const unique = new Set(assets.value.map(a => a.systemId))
    return SYSTEMS.filter(s => unique.has(s.id)).map(s => ({ label: s.name, value: s.id }))
})

const subSystemOptions = computed(() => {
    if (!filterSystem.value) return []
    const system = SYSTEMS.find(s => s.id === filterSystem.value)
    return system ? system.subs.map(sub => ({ label: sub, value: sub })) : []
})

const criticalityOptions = [
    { label: 'High', value: 'High' },
    { label: 'Normal', value: 'Normal' }
]

// Selection State
const selectedAssets = ref([])
const handleSelectionChange = (val) => {
    selectedAssets.value = val
}

// Filtered Assets
const filteredAssets = computed(() => {
    return assets.value.filter(asset => {
        if (filterSystem.value && asset.systemId !== filterSystem.value) return false
        if (filterSubSystem.value && asset.subSystem !== filterSubSystem.value) return false
        if (filterCriticality.value && asset.criticality !== filterCriticality.value) return false
        if (filterStatus.value && asset.status !== filterStatus.value) return false
        if (filterValidation.value && asset.passFail !== filterValidation.value) return false
        return true
    })
})

// 1. Stacked Bar Chart Data Aggregation
const systemStackData = computed(() => {
  return SYSTEMS.map(sys => {
    const sysAssets = filteredAssets.value.filter(a => a.systemId === sys.id)
    if (sysAssets.length === 0) return null 
    
    return {
      name: sys.name,
      red: sysAssets.filter(a => a.status === 'Severe Overdue').length,
      amber: sysAssets.filter(a => a.status === 'Minor Overdue').length,
      green: sysAssets.filter(a => a.status === 'On Track').length
    }
  }).filter(Boolean) // Remove systems with no assets
})

const renderBarChart = () => {
  const categories = systemStackData.value.map(s => s.name)
  const redData = systemStackData.value.map(s => s.red)
  const amberData = systemStackData.value.map(s => s.amber)
  const greenData = systemStackData.value.map(s => s.green)

  const option = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { textStyle: { color: '#e0e1dd' }, bottom: 0 },
    grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
    xAxis: { 
        type: 'value', 
        axisLabel: { color: '#778da9' }, 
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } } 
    },
    yAxis: { 
        type: 'category', 
        data: categories, 
        axisLabel: { color: '#e0e1dd' } 
    },
    series: [
      { name: 'Severe Overdue (>25%)', type: 'bar', stack: 'total', data: redData, itemStyle: { color: '#ef4444' } },
      { name: 'Minor Overdue (0-25%)', type: 'bar', stack: 'total', data: amberData, itemStyle: { color: '#f59e0b' } },
      { name: 'On Track (<=0%)', type: 'bar', stack: 'total', data: greenData, itemStyle: { color: '#10b981' } }
    ]
  }
  chartInstance.setOption(option, true)
  chartInstance.off('click')
}

// 2. Scatter Plot Data & Render
const renderScatterChart = () => {
    const data = assets.value.map(asset => {
        return {
            value: [asset.baseline, asset.acaScore],
            name: asset.name,
            status: asset.status,
            id: asset.id
        }
    })

    const option = {
        backgroundColor: 'rgba(255,255,255,0.02)',
        tooltip: {
            formatter: (params) => {
                const p = params.data
                return `<b>${p.name}</b><br/>Baseline: ${p.value[0]}<br/>Actual: ${p.value[1]}<br/>Status: ${p.status}`
            }
        },
        grid: { left: '8%', right: '10%', bottom: '15%', top: '10%', containLabel: true },
        xAxis: { 
            name: 'Base Score (1-5)', 
            type: 'value', 
            min: 1, 
            max: 5, 
            nameLocation: 'middle',
            nameGap: 30,
            splitLine: { show: false }, 
            axisLine: { lineStyle: { color: '#778da9' } },
            axisLabel: { color: '#e0e1dd' },
            nameTextStyle: { color: '#e0e1dd' }
        },
        yAxis: { 
            name: 'Actual Score (1-10)', 
            type: 'value', 
            min: 1, 
            max: 10,
            nameLocation: 'middle',
            nameGap: 40,
            nameRotate: 90,
            splitLine: { show: false }, 
            axisLine: { lineStyle: { color: '#778da9' } },
            axisLabel: { color: '#e0e1dd' },
            nameTextStyle: { color: '#e0e1dd' }
        },
        series: [
            {
                type: 'scatter',
                data: data,
                symbolSize: 12,
                itemStyle: {
                      color: (params) => {
                          const status = params.data.status
                          if (status === 'Severe Overdue') return '#ef4444'
                          if (status === 'Minor Overdue') return '#f59e0b'
                          return '#10b981'
                      },
                    shadowBlur: 5, shadowColor: 'rgba(0,0,0,0.3)',
                    borderColor: '#fff', borderWidth: 1
                },
                markLine: {
                    animation: false,
                    silent: true,
                    lineStyle: { type: 'solid', color: '#0d4e8c', width: 2 },
                    data: [
                         // Quadrant Lines (Simulated Center Axes)
                         { xAxis: 3, lineStyle: { color: '#0d4e8c' } }, // Center of 1-5
                         { yAxis: 5.5, lineStyle: { color: '#0d4e8c' } } // Center of 1-10
                    ]
                }
            }
        ]
    }
    chartInstance.setOption(option, true)
    
    chartInstance.on('click', (params) => {
        if (params.data && params.data.id) {
            router.push({ name: 'AssetDetail', params: { id: params.data.id } })
        }
    })
}

// Main Draw Function
const updateChart = () => {
    if (!chartContainer.value) return
    if (!chartInstance) chartInstance = echarts.init(chartContainer.value)
    
    chartInstance.clear() // Clear previous chart
    
    if (activeTab.value === 'line') {
        renderBarChart()
    } else {
        renderScatterChart()
    }
}

onMounted(() => {
    updateChart()
    if (chartContainer.value) {
        const resizeObserver = new ResizeObserver(() => {
            chartInstance?.resize()
        })
        resizeObserver.observe(chartContainer.value)
    }
})

watch([lineId, activeTab], () => {
    nextTick(() => {
        updateChart()
        chartInstance?.resize()
    })
})

const navigateToAsset = (row) => {
    router.push({ name: 'AssetDetail', params: { id: row.id } })
}

const getStatusType = (status) => {
    if (status === 'Severe Overdue') return 'danger'
    if (status === 'Minor Overdue') return 'warning'
    return 'success'
}
</script>

<template>
  <div class="page-container" v-if="line">
    <div class="split-layout">
        <!-- LEFT PANE: Asset List -->
        <div class="left-pane table-section">
            <div class="section-header">
                <h3>Asset List</h3>
                <el-input 
                    placeholder="Search..." 
                    prefix-icon="Search"
                    class="search-input"
                    style="width: 200px;"
                />
            </div>

            <!-- Filters Area -->
            <div class="filters-row">
                 <el-select v-model="visibleLine" placeholder="Line" style="width: 100px" @change="handleLineChange">
                     <el-option v-for="l in LINES" :key="l.id" :label="l.name" :value="l.id">
                         <span :style="{ color: l.color, fontWeight: 'bold' }">{{ l.code }}</span>
                         <span style="color: #8492a6; font-size: 13px; margin-left:8px">{{ l.name }}</span>
                     </el-option>
                 </el-select>
                 <el-select v-model="filterSystem" placeholder="System" clearable style="width: 120px">
                     <el-option v-for="opt in systemOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
                 </el-select>
                 <el-select v-model="filterSubSystem" placeholder="Sub System" clearable style="width: 130px" :disabled="!filterSystem">
                     <el-option v-for="opt in subSystemOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
                 </el-select>
                 <el-select v-model="filterCriticality" placeholder="Criticality" clearable size="small" style="width: 110px">
                      <el-option label="High" value="High" />
                      <el-option label="Normal" value="Normal" />
                 </el-select>
                 <el-select v-model="filterStatus" placeholder="Status" clearable size="small" style="width: 150px">
                      <el-option label="Severe Overdue" value="Severe Overdue" />
                      <el-option label="Minor Overdue" value="Minor Overdue" />
                      <el-option label="On Track" value="On Track" />
                 </el-select>
                 <el-select v-model="filterValidation" placeholder="Val." clearable size="small" style="width: 90px">
                      <el-option label="Pass" value="Pass" />
                      <el-option label="Fail" value="Fail" />
                 </el-select>
            </div>
            
            <div class="table-wrapper">
                <AssetListTable :assets="filteredAssets" @row-click="navigateToAsset" @selection-change="handleSelectionChange" />
            </div>
        </div>

        <!-- RIGHT PANE: Chart Area & Controls -->
        <div class="right-pane">
             <!-- Controls Header inside Right Pane (Only View Toggle Now) -->
             <div class="controls-header">
                <el-radio-group v-model="activeTab" size="default">
                    <el-radio-button label="line">Line System</el-radio-button>
                    <el-radio-button label="scatter">Scatter Plot</el-radio-button>
                </el-radio-group>
             </div>

             <!-- Dynamic Chart Area -->
             <div class="chart-section">
                  <div ref="chartContainer" class="chart-container"></div>
             </div>
        </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
    height: 100%;
    overflow: hidden;
    padding: 16px;
    display: flex;
    flex-direction: column;
}

.split-layout {
    display: flex;
    gap: 16px;
    height: 100%;
    overflow: hidden;
    max-width: 1600px;
    margin: 0 auto;
    width: 100%;
}

.left-pane {
    flex: 1; /* Equal 50/50 split or close to it, effectively making table larger than 40% */
    width: 50%; /* Explicit width helps flex shrink calculation */
    background: #fff;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 16px;
    min-width: 0; /* Prevent flex overflow */
}

.right-pane {
    flex: 1;
    width: 50%; /* Explicit width helps flex shrink calculation */
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0; /* Prevent flex overflow */
}

.filters-row {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
    flex-wrap: wrap; /* Handle small screens */
}

.controls-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 0 12px 0; /* Minimized padding since it's just toggle now */
}

.filters {
    display: none; /* Removed */
}

.chart-section {
    flex: 1;
    background: var(--card-bg); /* Dark container for Chart */
    border-radius: 8px;
    padding: 16px;
    position: relative;
    overflow: hidden;
    min-width: 0; /* Prevent flex overflow */
    /* Ensure internal text is readable on dark bg */
    color: #e0e1dd;
}
.chart-container {
    width: 100%;
    height: 100%;
}

/* Table Styles - Override for light theme inside dark app */
.table-section {
    color: #333;
}
.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}
.section-header h3 {
    margin: 0;
    font-size: 1.1rem;
}

.table-wrapper {
    flex: 1;
    overflow: auto;
}

:deep(.el-table) {
    --el-table-header-bg-color: #f5f7fa;
    --el-table-row-hover-bg-color: #e6f7ff;
}

.asset-name-cell {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
}
.asset-name-cell .id {
    font-size: 0.75rem;
    color: #999;
}

@media (max-width: 1024px) {
    .split-layout {
        flex-direction: column;
        overflow: auto; /* Allow scrolling when stacked */
    }
    .left-pane, .right-pane {
        width: 100%;
        min-height: 500px; /* Ensure height when stacked */
        flex: none; /* Disable flex grow/shrink logic when stacked */
    }
    .page-container {
        overflow: auto; /* Allow page scrolling */
    }
}
</style>
