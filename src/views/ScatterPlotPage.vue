<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { LINES, getAssetsByLine } from '../data/mockData'

const route = useRoute()
const router = useRouter()
const chartContainer = ref(null)
let chartInstance = null

const lineId = computed(() => route.params.id)
const line = computed(() => LINES.find(l => l.id === lineId.value))
const assets = computed(() => getAssetsByLine(lineId.value))

const initChart = () => {
    if (!chartContainer.value) return
    if (chartInstance) chartInstance.dispose()
    chartInstance = echarts.init(chartContainer.value)

    const data = assets.value.map(asset => {
        return {
            value: [asset.baseline, asset.acaScore],
            name: asset.name,
            status: asset.status,
            id: asset.id
        }
    })

    const option = {
        backgroundColor: '#ebfafa', // Light blue background from wireframe
        tooltip: {
            formatter: (params) => {
                const p = params.data
                return `<b>${p.name}</b><br/>Baseline: ${p.value[0]}<br/>Actual: ${p.value[1]}<br/>Status: ${p.status}`
            }
        },
        grid: {
            left: '5%',
            right: '5%',
            bottom: '5%',
            top: '10%',
            containLabel: true
        },
        xAxis: {
            name: 'Base Score (1-5)',
            type: 'value',
            min: 1,
            max: 5,
            splitLine: { show: false },
            axisLine: { lineStyle: { color: '#4aa' } }
        },
        yAxis: {
            name: 'Actual Score',
            type: 'value',
            min: 0,
            max: 10,
            splitLine: { show: false },
            axisLine: { lineStyle: { color: '#4aa' } }
        },
        // Quadrant Lines
        graphic: [
            {
                type: 'line',
                shape: { x1: 'center', y1: 0, x2: 'center', y2: '100%' }, // Vertical
                style: { stroke: '#0d4e8c', lineWidth: 2 }
            },
            {
                type: 'line',
                shape: { x1: 0, y1: 'center', x2: '100%', y2: 'center' }, // Horizontal
                style: { stroke: '#0d4e8c', lineWidth: 2 }
            }
        ],
        series: [
            {
                type: 'scatter',
                data: data,
                symbolSize: 15,
                param: data, // Pass full data for click handler
                itemStyle: {
                    color: (params) => {
                        const status = params.data.status
                        if (status === 'Critical') return '#f5222d'
                        if (status === 'Warning') return '#faad14'
                        return '#52c41a'
                    },
                    shadowBlur: 5,
                    shadowColor: 'rgba(0,0,0,0.3)'
                }
            }
        ]
    }

    chartInstance.setOption(option)
    
    chartInstance.on('click', (params) => {
        if (params.data && params.data.id) {
            router.push({ name: 'AssetDetail', params: { id: params.data.id } })
        }
    })
}

onMounted(() => {
    initChart()
    window.addEventListener('resize', () => chartInstance?.resize())
})

watch(lineId, () => initChart())

// Reuse controls logic
const activeTab = ref('scatter')
const handleTabClick = (tab) => {
    if (tab.name === 'line') {
        router.push({ name: 'LineDetail', params: { id: lineId.value } })
    }
}
</script>

<template>
  <div class="page-container" v-if="line">
    <!-- Header Controls (Consistent with LineDetail) -->
    <div class="controls-header">
       <el-radio-group v-model="activeTab" @change="handleTabClick" size="large">
          <el-radio-button label="line" name="line">Line System</el-radio-button>
          <el-radio-button label="scatter">Scatter Plot</el-radio-button>
       </el-radio-group>
       
       <h2 class="page-title">Correlation Analysis</h2>
    </div>

    <div class="scatter-container-wrapper">
        <div ref="chartContainer" class="chart-container"></div>
        
        <!-- Axis Labels Overlay for better UX -->
        <div class="axis-label x-axis">Base Score</div>
        <div class="axis-label y-axis">Actual Score</div>
    </div>
  </div>
</template>

<style scoped>
.controls-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
}

.page-title {
    margin: 0;
    color: var(--text-primary);
}

.scatter-container-wrapper {
    position: relative;
    background: #ebfafa; /* Light blue similar to wireframe */
    border-radius: 16px;
    height: 600px;
    width: 100%;
    padding: 20px;
    box-shadow: inset 0 0 20px rgba(0,0,0,0.05);
}

.chart-container {
    width: 100%;
    height: 100%;
}

.axis-label {
    position: absolute;
    background: #003a8c;
    color: white;
    padding: 4px 12px;
    border-radius: 4px;
    font-weight: bold;
    font-size: 0.9rem;
    pointer-events: none;
}

.x-axis {
    bottom: 20px;
    right: 20px;
}

.y-axis {
    top: 20px;
    left: 50%; /* Approx center? No, usually Y axis label is top left or rotated. Wireframe has it Top-Right-ish? No, top of Y axis. */
    transform: translateX(-50%);
}
</style>
