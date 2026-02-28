<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { LINES, getAssetsByLine, SYSTEMS } from '../data/mockData'
import { Search } from '@element-plus/icons-vue'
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

// Tabs
const activeTab = ref('line') // line, fca, pca, rra, all

// Filters
const filterSystem = ref('')
const filterSubSystem = ref('')
const filterCriticality = ref('')
const filterStatus = ref('')
const filterValidation = ref('')

// Filter Options
const systemOptions = computed(() => {
    const unique = new Set(assets.value.map(a => a.systemId))
    return SYSTEMS.filter(s => unique.has(s.id)).map(s => ({ label: s.name, value: s.id }))
})

const subSystemOptions = computed(() => {
    if (!filterSystem.value) return []
    const system = SYSTEMS.find(s => s.id === filterSystem.value)
    return system ? system.subs.map(sub => ({ label: sub, value: sub })) : []
})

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

const navigateToAsset = (row) => {
    router.push({ name: 'AssetDetail', params: { id: row.id } })
}

const systemStackData = computed(() => {
  return SYSTEMS.map(sys => {
    const sysAssets = filteredAssets.value.filter(a => a.systemId === sys.id)
    if (sysAssets.length === 0) return null 
    
    return {
      name: sys.name,
      failCount: sysAssets.filter(a => a.passFail === 'Fail').length,
      passCount: sysAssets.filter(a => a.passFail === 'Pass').length
    }
  }).filter(Boolean) // Remove systems with no assets
})

// Chart Logic
const renderChart = () => {
    if (!chartInstance) return

    chartInstance.clear()

    if (activeTab.value === 'line') {
        const categories = systemStackData.value.map(s => s.name)
        const failData = systemStackData.value.map(s => s.failCount)
        const passData = systemStackData.value.map(s => s.passCount)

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
                { name: 'Fail', type: 'bar', stack: 'total', data: failData, itemStyle: { color: '#ef4444' } },
                { name: 'Pass', type: 'bar', stack: 'total', data: passData, itemStyle: { color: '#10b981' } }
            ]
        }
        chartInstance.setOption(option, true)
        chartInstance.off('click')
        return
    }

    const seriesList = []
    
    const makeSeries = (name, dataGetter) => {
        return {
            name: name,
            type: 'scatter',
            symbolSize: 12,
            itemStyle: {
                // Color based on Pass/Fail (Actual > Base = Fail/Red)
                color: (params) => {
                    const base = params.value[0]
                    const actual = params.value[1]
                    if (actual > base) return '#ef4444' // Red
                    return '#10b981' // Green
                },
                shadowBlur: 5, shadowColor: 'rgba(0,0,0,0.3)',
                borderColor: '#fff', borderWidth: 1
            },
            // Emphasize style for hover glow
            emphasis: {
                focus: 'series',
                itemStyle: {
                    borderColor: '#fff',
                    borderWidth: 2,
                    shadowBlur: 15,
                    shadowColor: 'rgba(0,0,0,0.5)'
                },
                scale: 1.5
            },
            data: filteredAssets.value.map(a => {
                const vals = dataGetter(a)
                return {
                    name: a.name, // Used for highlighting
                    value: vals,  // [Base, Actual]
                    id: a.id,
                    assetName: a.name
                }
            })
        }
    }

    if (activeTab.value === 'fca' || activeTab.value === 'all') {
        seriesList.push(makeSeries('FCA', a => [a.fcaBaseline, a.fcaScore]))
    }
    if (activeTab.value === 'pca' || activeTab.value === 'all') {
        seriesList.push(makeSeries('PCA', a => [a.pcaBaseline, a.pcaScore]))
    }
    if (activeTab.value === 'rra' || activeTab.value === 'all') {
        seriesList.push(makeSeries('RRA', a => [a.rraBaseline, a.rraScore]))
    }

    const option = {
        backgroundColor: 'rgba(255,255,255,0.02)',
        tooltip: {
            backgroundColor: 'rgba(0,0,0,0.8)',
            textStyle: { color: '#fff' },
            formatter: (params) => {
                const p = params.data
                return `<b>${p.assetName}</b><br/>${params.seriesName}<br/>Base: ${p.value[0]} | Actual: ${p.value[1]}`
            }
        },
        legend: { textStyle: { color: '#e0e1dd' }, bottom: 0 },
        grid: { left: '8%', right: '10%', bottom: '15%', top: '10%', containLabel: true },
        xAxis: { 
            name: 'Base Score', 
            type: 'value', 
            min: 1, max: 5,
            splitLine: { show: false }, 
            axisLine: { lineStyle: { color: '#778da9' } },
            axisLabel: { color: '#e0e1dd' },
            nameTextStyle: { color: '#e0e1dd' }
        },
        yAxis: { 
            name: 'Actual Score', 
            type: 'value', 
            min: 0, max: 10,
            splitLine: { show: false }, 
            axisLine: { lineStyle: { color: '#778da9' } },
            axisLabel: { color: '#e0e1dd' },
            nameTextStyle: { color: '#e0e1dd' }
        },
        series: seriesList
    }
    
    chartInstance.setOption(option, true) // True = not merge, clear old series
    
    chartInstance.on('click', (params) => {
        if (params.data && params.data.id) {
            router.push({ name: 'AssetDetail', params: { id: params.data.id } })
        }
    })
}

// Hover Interaction
const handleRowHover = (row) => {
    if (!chartInstance) return
    
    if (row) {
        // Highlight logic: dispatch highlight based on name
        chartInstance.dispatchAction({
            type: 'highlight',
            seriesIndex: [0, 1, 2], // Try highlighting in all series
            name: row.name
        })
    } else {
        chartInstance.dispatchAction({
            type: 'downplay',
             seriesIndex: [0, 1, 2]
        })
    }
}

// Watchers
watch([activeTab, filteredAssets], () => {
    nextTick(() => {
        renderChart()
    })
})

onMounted(() => {
    if (chartContainer.value) {
        chartInstance = echarts.init(chartContainer.value)
        renderChart()
        
        const resizeObserver = new ResizeObserver(() => {
            chartInstance?.resize()
        })
        resizeObserver.observe(chartContainer.value)
    }
})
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
                <AssetListTable 
                    :assets="filteredAssets" 
                    @row-click="navigateToAsset" 
                    @row-hover="handleRowHover"
                />
            </div>
        </div>

        <!-- RIGHT PANE: Chart Area & Controls -->
        <div class="right-pane">
             <!-- Controls Header inside Right Pane -->
             <div class="controls-header">
                <el-radio-group v-model="activeTab" size="default">
                    <el-radio-button label="line">Line System</el-radio-button>
                    <el-radio-button label="all">All</el-radio-button>
                    <el-radio-button label="fca">FCA</el-radio-button>
                    <el-radio-button label="pca">PCA</el-radio-button>
                    <el-radio-button label="rra">RRA</el-radio-button>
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
    flex: 1; /* Equal 50/50 split */
    width: 50%;
    background: #fff;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 16px;
    min-width: 0;
}

.right-pane {
    flex: 1;
    width: 50%;
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
}

.filters-row {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
    flex-wrap: wrap;
}

.controls-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 0 12px 0;
}

.chart-section {
    flex: 1;
    background: var(--card-bg); /* Dark container for Chart */
    border-radius: 8px;
    padding: 16px;
    position: relative;
    overflow: hidden;
    min-width: 0;
    color: #e0e1dd;
}
.chart-container {
    width: 100%;
    height: 100%;
}

/* Table Styles */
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

@media (max-width: 1024px) {
    .split-layout {
        flex-direction: column;
        overflow: auto;
    }
    .left-pane, .right-pane {
        width: 100%;
        min-height: 500px;
        flex: none;
    }
    .page-container {
        overflow: auto;
    }
}
</style>
