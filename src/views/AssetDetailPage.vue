<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { getAssetById, getAssetsByLine, SYSTEMS } from '../data/mockData'
import { Back, Search } from '@element-plus/icons-vue'
import AssetListTable from '../components/AssetListTable.vue'

const route = useRoute()
const router = useRouter()
const chartContainer = ref(null)
let chartInstance = null

const assetId = computed(() => route.params.id)
const asset = computed(() => getAssetById(assetId.value))

// Master List Data (Similar to LineDetail)
const lineAssets = computed(() => asset.value ? getAssetsByLine(asset.value.lineId) : [])

// Filters (Duplicated logic for standalone robustness)
const filterSystem = ref('')
const filterSubSystem = ref('')
const filterCriticality = ref('')
const filterStatus = ref('')
const filterValidation = ref('')
const searchQuery = ref('')

const systemOptions = computed(() => {
    if (!lineAssets.value.length) return []
    const unique = new Set(lineAssets.value.map(a => a.systemId))
    return SYSTEMS.filter(s => unique.has(s.id)).map(s => ({ label: s.name, value: s.id }))
})

const subSystemOptions = computed(() => {
    if (!filterSystem.value) return []
    const system = SYSTEMS.find(s => s.id === filterSystem.value)
    return system ? system.subs.map(sub => ({ label: sub, value: sub })) : []
})

const filteredAssets = computed(() => {
    return lineAssets.value.filter(a => {
        if (filterSystem.value && a.systemId !== filterSystem.value) return false
        if (filterSubSystem.value && a.subSystem !== filterSubSystem.value) return false
        if (filterCriticality.value && a.criticality !== filterCriticality.value) return false
        if (filterStatus.value && a.status !== filterStatus.value) return false
        if (filterValidation.value && a.passFail !== filterValidation.value) return false
        if (searchQuery.value) {
            const query = searchQuery.value.toLowerCase()
            return a.name.toLowerCase().includes(query) || a.id.toLowerCase().includes(query)
        }
        return true
    })
})

const navigateToAsset = (row) => {
    router.push({ name: 'AssetDetail', params: { id: row.id } })
}

// Chart Logic (Degradation)
const initChart = () => {
    if (!chartContainer.value || !asset.value) return
    if (chartInstance) chartInstance.dispose()
    chartInstance = echarts.init(chartContainer.value)

    const age = asset.value.age
    const startYear = new Date(asset.value.commissionDate).getFullYear()
    const currentYear = new Date().getFullYear()
    
    // Project up to Useful Life or 50 years max
    const maxProjectionAge = Math.min(asset.value.usefulLife, 50)
    
    // Generate years every 3 years
    const yearsX = []
    const baselineData = []
    const actualData = []
    
    // Linear Regression Prep
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0, count = 0
    
    // Generate data points
    for (let i = 0; i <= maxProjectionAge; i += 3) {
        const year = startYear + i
        yearsX.push(year)
        
        // Baseline Curve (Simulated)
        const baseVal = Math.min(10, (asset.value.baseline / Math.pow(age || 1, 1.2)) * Math.pow(i, 1.2)).toFixed(2)
        baselineData.push(baseVal)

        // Actual Curve (Only up to current age)
        if (i <= age) {
             const actVal = Math.min(10, (asset.value.acaScore / Math.pow(age || 1, 1.5)) * Math.pow(i, 1.5)).toFixed(2)
             actualData.push(actVal)
             
             // Accumulate for Regression
             const yVal = parseFloat(actVal)
             sumX += i
             sumY += yVal
             sumXY += (i * yVal)
             sumXX += (i * i)
             count++
        } else {
            actualData.push(null)
        }
    }
    
    // Calculate Linear Regression (Best Fit / Best Lift)
    // y = mx + c
    let slope = 0
    let intercept = 0
    let bestFitData = []

    if (count > 1) {
        slope = (count * sumXY - sumX * sumY) / (count * sumXX - sumX * sumX)
        intercept = (sumY - slope * sumX) / count
        
        // Generate Best Fit line for ALL points
        bestFitData = yearsX.map((_, idx) => {
            const x = idx * 3 // Since yearsX is stepped by 3, restore x value
            let val = slope * x + intercept
            // Clamp to valid range if needed, or let it project
            val = Math.max(0, Math.min(10, val))
            return val.toFixed(2)
        })
    }

    const series = [
        { 
            name: 'Actual', 
            type: 'line', 
            data: actualData, 
            smooth: true, 
            itemStyle: { color: '#d32f2f' },
            lineStyle: { width: 3 },
            symbolSize: 8,
            markArea: {
                silent: true,
                data: [
                    [{ yAxis: 0, itemStyle: { color: 'rgba(82, 196, 26, 0.1)' } }, { yAxis: 6 }], // Green
                    [{ yAxis: 6, itemStyle: { color: 'rgba(250, 173, 20, 0.1)' } }, { yAxis: 8 }], // Amber
                    [{ yAxis: 8, itemStyle: { color: 'rgba(255, 77, 79, 0.1)' } }, { yAxis: 10 }] // Red
                ]
            }
        },
        { 
            name: 'Base Line', 
            type: 'line', 
            data: baselineData, 
            smooth: true, 
            itemStyle: { color: '#1B5E20' },
            lineStyle: { width: 3, type: 'solid' }
        },
        {
            name: 'Best Lift',
            type: 'line',
            data: bestFitData,
            smooth: false,
            itemStyle: { color: '#ff0000' },
            lineStyle: { type: 'dotted', width: 2 },
            symbol: 'none'
        }
    ]

    const option = {
        backgroundColor: '#ebfafa',
        title: { text: 'Degradation Curve', left: 'center', textStyle: { color: '#0d4e8c' } },
        tooltip: { trigger: 'axis' },
        legend: { bottom: 10, data: ['Actual', 'Base Line', 'Best Lift'] },
        grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
        xAxis: { type: 'category', boundaryGap: false, data: yearsX, name: 'Year' },
        yAxis: { type: 'value', name: 'Score', max: 10, min: 0 },
        series: series
    }
    chartInstance.setOption(option)
}

onMounted(() => {
    initChart()
    window.addEventListener('resize', () => chartInstance?.resize())
})

watch(assetId, () => {
    initChart()
}, { flush: 'post' })

const sendInstruction = () => {
    router.push({ name: 'Instruction', params: { id: assetId.value } })
}

const getScoreColor = (score) => {
    if (score > 8) return '#ff4d4f'
    if (score >= 6) return '#faad14'
    return '#52c41a'
}

const getStatusColor = (status) => {
    if (status === 'Severe Overdue') return '#ef4444'
    if (status === 'Minor Overdue') return '#f59e0b'
    return '#10b981'
}
</script>

<template>
  <div class="page-container" v-if="asset">
    <div class="split-layout">
        <!-- LEFT PANE: Asset List (Context) -->
        <div class="left-pane table-section">
             <div class="section-header">
                <h3>Line Assets</h3>
                <el-input 
                    v-model="searchQuery"
                    placeholder="Search..." 
                    prefix-icon="Search"
                    class="search-input"
                    style="width: 200px;"
                />
             </div>
             <!-- Filters -->
             <div class="filters-row">
                 <el-select v-model="filterSystem" placeholder="System" clearable size="small" style="width: 120px">
                     <el-option v-for="opt in systemOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
                 </el-select>
                 <el-select v-model="filterSubSystem" placeholder="Sub System" clearable size="small" style="width: 130px" :disabled="!filterSystem">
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
                 <AssetListTable :assets="filteredAssets" @row-click="navigateToAsset" />
             </div>
        </div>

        <!-- RIGHT PANE: Detail View -->
        <div class="right-pane">
            <div class="asset-header">
                <div class="header-left">
                    <h2>{{ asset.name }}</h2>
                    <span class="sub-text">{{ asset.id }} | {{ asset.systemId }} | {{ asset.subSystem }} | {{ asset.criticality }}</span>
                </div>
                <div class="header-right">
                    <el-button type="primary" size="large" color="#722ed1" @click="sendInstruction">
                        Send Instruction
                    </el-button>
                </div>
            </div>

            <!-- Content Split inside Right Pane (Chart vs Cards) -->
             <div class="detail-content">
                <div class="score-cards">
                    <div class="score-card">
                        <h3>ACA</h3>
                        <div class="score-val" :style="{ color: getStatusColor(asset.status) }">{{ asset.acaScore }}</div>
                        <div class="score-baseline">Baseline: {{ asset.baseline }}</div>
                    </div>
                    <div class="score-card">
                        <h3>FCA</h3>
                        <div class="score-val" :style="{ color: getScoreColor(asset.fcaScore) }">{{ asset.fcaScore }}</div>
                        <div class="score-baseline">Baseline: {{ asset.fcaBaseline }}</div>
                    </div>
                    <div class="score-card">
                        <h3>PCA</h3>
                        <div class="score-val" :style="{ color: getScoreColor(asset.pcaScore) }">{{ asset.pcaScore }}</div>
                        <div class="score-baseline">Baseline: {{ asset.pcaBaseline }}</div>
                    </div>
                    <div class="score-card">
                        <h3>RRA</h3>
                        <div class="score-val" :style="{ color: getScoreColor(asset.rraScore) }">{{ asset.rraScore }}</div>
                        <div class="score-baseline">Baseline: {{ asset.rraBaseline }}</div>
                    </div>
                </div>

                <div class="chart-wrapper">
                    <div ref="chartContainer" class="chart-container"></div>
                </div>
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
}

.split-layout {
    display: flex;
    gap: 16px;
    height: 100%;
}

.left-pane {
    flex: 1; /* Standard 50/50 split */
    display: flex;
    flex-direction: column;
    background: #fff;
    border-radius: 8px;
    padding: 16px;
    color: #333;
    overflow: hidden;
}

.right-pane {
    flex: 1; /* Standard 50/50 split */
    display: flex;
    flex-direction: column;
    gap: 16px;
    overflow-y: auto; /* Allow scroll if content is tall */
}

.filters-row {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
    flex-wrap: wrap;
}

.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
}

.table-wrapper {
    flex: 1;
    overflow: auto;
}

/* Header */
.asset-header {
    background: linear-gradient(to right, rgba(255,255,255,0.05), transparent);
    padding: 16px;
    border-radius: 8px;
    border-left: 4px solid var(--accent-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.header-left h2 { margin: 0 0 8px 0; color: var(--text-primary); }
.sub-text { color: var(--text-secondary); }

/* Detail Content Grid */
.detail-content {
    display: flex;
    flex-direction: column; /* Stack Cards above Chart */
    gap: 16px;
    height: 100%; /* Fill remaining */
}

/* Score Cards Row */
.score-cards {
    display: flex;
    gap: 16px;
    justify-content: space-between;
}

.score-card {
    flex: 1; /* Equal width */
    background: #d9e8f5;
    border-radius: 8px;
    border: 2px solid #003a8c;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 12px;
    height: 100px; /* Fixed height for consistent look */
    position: relative;
}
.score-card h3 { margin: 0; color: #333; font-size: 0.9rem; margin-bottom: 4px; }
.score-val { font-size: 2.5rem; font-weight: bold; line-height: 1; margin-bottom: 4px; }
.score-baseline { 
    font-size: 0.75rem; 
    color: #888; 
    font-weight: 500; 
    position: absolute;
    bottom: 8px;
    right: 12px;
}



.chart-wrapper {
    flex: 1; /* Take remaining height */
    background: #ebfafa;
    border-radius: 12px;
    padding: 20px;
}
.chart-container { width: 100%; height: 100%; }
</style>
