<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { LINES, getAssetsByLine, SYSTEMS } from '../data/mockData'
// AssetListTable replaced by inline IA/OA split tables

const route  = useRoute()
const router = useRouter()

// ── Chart element refs ──────────────────────────────────────
const barChartEl     = ref(null)
const scatterChartEl = ref(null)
const detailChartEl  = ref(null)
let barChart     = null
let scatterChart = null
let detailChart  = null

// ── Line navigation ─────────────────────────────────────────
const lineId      = computed(() => route.params.id)
const line        = computed(() => LINES.find(l => l.id === lineId.value))
const visibleLine = ref(lineId.value)
watch(lineId, val => { visibleLine.value = val })
const handleLineChange = val => router.push({ name: 'LineDetail', params: { id: val } })

// ── Assets & filters ────────────────────────────────────────
const assets = computed(() => getAssetsByLine(lineId.value))

const filterAssetType  = ref('Both')
const filterSystem     = ref('')
const filterSubSystem  = ref('')
const filterValidation = ref('')

const systemOptions = computed(() => {
  const unique = new Set(assets.value.map(a => a.systemId))
  return SYSTEMS.filter(s => unique.has(s.id)).map(s => ({ label: s.name, value: s.id }))
})
const subSystemOptions = computed(() => {
  if (!filterSystem.value) return []
  const sys = SYSTEMS.find(s => s.id === filterSystem.value)
  return sys ? sys.subs.map(sub => ({ label: sub, value: sub })) : []
})
const filteredAssets = computed(() => assets.value.filter(a => {
  if (filterAssetType.value !== 'Both' && a.assetType !== filterAssetType.value) return false
  if (filterSystem.value    && a.systemId  !== filterSystem.value)    return false
  if (filterSubSystem.value && a.subSystem !== filterSubSystem.value) return false
  if (filterValidation.value && a.passFail !== filterValidation.value) return false
  return true
}))

const oaAssets = computed(() => filteredAssets.value.filter(a => a.assetType === 'OA'))
const iaCount  = computed(() => iaAssets.value.length)

// ── Left pane IA/OA tab ─────────────────────────────────────
const activeTab = ref('OA')   // 'OA' | 'IA'
const iaAssets  = computed(() => filteredAssets.value.filter(a => a.assetType === 'IA'))

// Column-level filter option helpers (derived from the current asset slice)
const makeFilters = (arr, key) => [...new Set(arr.map(a => a[key]).filter(Boolean))].sort().map(v => ({ text: v, value: v }))
const oaSubSysFilters = computed(() => makeFilters(oaAssets.value, 'subSystem'))
const oaCritFilters   = computed(() => makeFilters(oaAssets.value, 'criticality'))
const oaResultFilters = computed(() => makeFilters(oaAssets.value, 'passFail'))
const iaSubSysFilters = computed(() => makeFilters(iaAssets.value, 'subSystem'))
const iaCritFilters   = computed(() => makeFilters(iaAssets.value, 'criticality'))
const iaResultFilters = computed(() => makeFilters(iaAssets.value, 'passFail'))
const colFilter = (key) => (val, row) => row[key] === val

// ── Right pane state ────────────────────────────────────────
const rightPaneOpen = ref(true)
const selectedAsset = ref(null)   // null = chart view, asset object = detail view
const chartTab      = ref('bar')  // 'bar' | 'scatter'
const scatterScore  = ref('all')  // 'all' | 'pca' | 'fca' | 'rra'

// ── Asset selection / navigation ───────────────────────────
const handleAssetClick = row => {
  selectedAsset.value = row
  if (!rightPaneOpen.value) rightPaneOpen.value = true  // auto-expand if collapsed
}
const backToChart      = ()  => { selectedAsset.value = null }
const sendInstruction  = ()  => router.push({ name: 'Instruction', params: { id: selectedAsset.value?.id } })

// ── Bar chart ───────────────────────────────────────────────
const systemStackData = computed(() =>
  SYSTEMS.map(sys => {
    const s = filteredAssets.value.filter(a => a.systemId === sys.id)
    if (!s.length) return null
    return {
      name:      sys.name,
      failCount: s.filter(a => a.passFail === 'Fail').length,
      passCount: s.filter(a => a.passFail === 'Pass').length,
    }
  }).filter(Boolean)
)

const renderBarChart = () => {
  if (!barChart) return
  const cats = systemStackData.value.map(s => s.name)
  barChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { textStyle: { color: '#e0e1dd' }, bottom: 0 },
    grid: { left: '3%', right: '4%', bottom: '10%', containLabel: true },
    xAxis: { type: 'value', axisLabel: { color: '#778da9' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,0.1)' } } },
    yAxis: { type: 'category', data: cats, axisLabel: { color: '#e0e1dd' } },
    series: [
      { name: 'Fail', type: 'bar', stack: 'total', data: systemStackData.value.map(s => s.failCount), itemStyle: { color: '#ef4444' } },
      { name: 'Pass', type: 'bar', stack: 'total', data: systemStackData.value.map(s => s.passCount), itemStyle: { color: '#10b981' } },
    ],
  }, true)
  barChart.off('click')
}

// ── Scatter chart (OA assets only) ─────────────────────────
const renderScatterChart = () => {
  if (!scatterChart) return
  const makeSeries = (label, getter) => ({
    name: label,
    type: 'scatter',
    symbolSize: 10,
    itemStyle: {
      color: p => Number(p.value[1]) > Number(p.value[0]) ? '#ef4444' : '#10b981',
      shadowBlur: 4, shadowColor: 'rgba(0,0,0,0.3)',
      borderColor: '#fff', borderWidth: 1,
    },
    emphasis: { scale: 1.5 },
    data: oaAssets.value.map(a => {
      const [b, v] = getter(a)
      return { name: a.name, value: [b, v], id: a.id, assetName: a.name }
    }),
  })

  const series = []
  if (scatterScore.value === 'pca' || scatterScore.value === 'all')
    series.push(makeSeries('Physical (PCA)',    a => [a.pcaBaseline, Number(a.pcaScore)]))
  if (scatterScore.value === 'fca' || scatterScore.value === 'all')
    series.push(makeSeries('Functional (FCA)', a => [a.fcaBaseline, Number(a.fcaScore)]))
  if (scatterScore.value === 'rra' || scatterScore.value === 'all')
    series.push(makeSeries('Reliability (RRA)', a => [a.rraBaseline, Number(a.rraScore)]))

  scatterChart.setOption({
    backgroundColor: 'rgba(255,255,255,0.02)',
    tooltip: {
      backgroundColor: 'rgba(0,0,0,0.8)',
      textStyle: { color: '#fff' },
      formatter: p => `<b>${p.data.assetName}</b><br/>${p.seriesName}<br/>Base: ${p.value[0]} | Actual: ${p.value[1]}`,
    },
    legend: { textStyle: { color: '#e0e1dd' }, bottom: 0 },
    grid: { left: '8%', right: '10%', bottom: '15%', top: '10%', containLabel: true },
    xAxis: { name: 'Base Score',   type: 'value', min: 1, max: 5,  splitLine: { show: false }, axisLine: { lineStyle: { color: '#778da9' } }, axisLabel: { color: '#e0e1dd' }, nameTextStyle: { color: '#e0e1dd' } },
    yAxis: { name: 'Actual Score', type: 'value', min: 0, max: 10, splitLine: { show: false }, axisLine: { lineStyle: { color: '#778da9' } }, axisLabel: { color: '#e0e1dd' }, nameTextStyle: { color: '#e0e1dd' } },
    series,
  }, true)

  scatterChart.off('click')
  scatterChart.on('click', params => {
    if (params.data?.id) {
      const a = filteredAssets.value.find(x => x.id === params.data.id)
      if (a) selectedAsset.value = a
    }
  })
}

// ── Detail chart type ─────────────────────────────────────
const detailChartType = ref('all')  // 'all' | 'pca' | 'fca' | 'rra'
const chartTypeTabs = computed(() => {
  if (selectedAsset.value?.assetType === 'IA')
    return [['all','All'], ['pca','Physical (PCA)'], ['defect','Defect Score']]
  return [['all','All'], ['pca','Physical (PCA)'], ['fca','Functional (FCA)'], ['rra','Reliability (RRA)']]
})

// ── Degradation curve helpers ──────────────────────────────
function idSeed(assetId) {
  return assetId.split('').reduce((s, c, i) => s + c.charCodeAt(0) * (i + 1), 0)
}
function sRand(seed) {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

/** Generate one score's degradation curve with seeded variety */
function buildCurve(asset, scoreKey, baselineKey) {
  const score    = Number(asset[scoreKey])
  const baseline = Number(asset[baselineKey])
  const age      = asset.age || 12
  const maxAge   = Math.min(asset.usefulLife || 30, 50)
  const startYear = parseInt(asset.commissionDate?.split('/').pop()) || 2005
  const STEP = 2

  const seed = idSeed(asset.id) + (scoreKey === 'pca' ? 0 : scoreKey === 'fca' ? 137 : 271)
  const pattern    = Math.floor(sRand(seed)     * 5)   // 0-4 different shapes
  const hasFailure = sRand(seed + 1) < 0.38
  const failAge    = hasFailure ? Math.max(2, Math.floor(sRand(seed + 2) * age * 0.45)) : null
  const failScore  = hasFailure ? +Math.min(10, score * (1.35 + sRand(seed + 3) * 0.8)).toFixed(2) : null

  const yearsX = [], baselineData = [], actualData = []

  for (let i = 0; i <= maxAge; i += STEP) {
    const yr = startYear + i
    yearsX.push(String(yr))

    // Baseline: polynomial — gently rises over life; IA capped at 4, OA capped at 5
    const baselineCap = asset.assetType === 'IA' ? 4 : 5
    const bNoise = sRand(seed + i + 400) * 0.06
    baselineData.push(+Math.min(baselineCap, baseline * Math.pow(i / (age || 1), 1.15) + bNoise).toFixed(2))

    if (i <= age) {
      const p = i / (age || 1)
      let v
      switch (pattern) {
        case 0: v = score * Math.pow(p, 1.05) + sRand(seed+i*3)*0.2; break        // smooth rise
        case 1: v = score * Math.pow(p, 0.65) + sRand(seed+i*3)*0.25; break       // concave — fast early
        case 2: v = score * (0.55 + 0.45 * Math.pow(p, 0.45)) + sRand(seed+i*3)*0.2; break // early plateau
        case 3: v = score * p + Math.sin(p * Math.PI * 2.5) * 0.5 + sRand(seed+i*3)*0.15; break // wavy
        case 4: v = p < 0.5                                                        // step change
          ? score * 0.28 * (p / 0.5) + sRand(seed+i*3)*0.1
          : score * (0.28 + 0.72 * ((p - 0.5) / 0.5)) + sRand(seed+i*3)*0.2; break
        default: v = score * p
      }
      // Apply failure spike
      if (hasFailure && failAge !== null && i >= failAge && i < failAge + STEP) {
        v = failScore
      } else if (hasFailure && failAge !== null && i >= failAge + STEP && i < failAge + STEP * 4) {
        // Recovery ramp after failure
        const recov = (i - failAge - STEP) / (STEP * 3)
        v = failScore - (failScore - v) * Math.min(1, recov * 1.2)
      }
      actualData.push(+Math.max(0, Math.min(10, v)).toFixed(2))
    } else {
      actualData.push(null)
    }
  }

  // Linear regression (best fit over actual data)
  const pts = actualData.map((v, i) => v !== null ? [i * STEP, v] : null).filter(Boolean)
  let bestFitData = []
  if (pts.length > 1) {
    const n = pts.length
    const sx  = pts.reduce((s,[x])=>s+x,0), sy  = pts.reduce((s,[,y])=>s+y,0)
    const sxy = pts.reduce((s,[x,y])=>s+x*y,0), sxx = pts.reduce((s,[x])=>s+x*x,0)
    const m = (n*sxy - sx*sy) / (n*sxx - sx*sx)
    const b = (sy - m*sx) / n
    bestFitData = yearsX.map((_,i) => +Math.max(0, Math.min(10, m*i*STEP + b)).toFixed(2))
  }

  // Special points
  const ageIdx      = Math.min(Math.floor(age / STEP), baselineData.length - 1)
  const basePoint   = [String(startYear + age), baselineData[ageIdx]]
  const actualPoint = [String(startYear + age), actualData[ageIdx]]
  const failPoint   = (hasFailure && failAge !== null)
    ? [String(startYear + failAge), failScore]
    : null

  // Updated point — end of recovery ramp after failure (where actual resumes normal trend)
  const updatedAge  = hasFailure && failAge !== null ? failAge + STEP * 4 : null
  const updatedIdx  = updatedAge !== null ? Math.min(Math.floor(updatedAge / STEP), actualData.length - 1) : null
  const updatedPoint= updatedIdx !== null && actualData[updatedIdx] !== null
    ? [String(startYear + updatedAge), actualData[updatedIdx]]
    : null

  return { yearsX, baselineData, actualData, bestFitData, basePoint, actualPoint, failPoint, updatedPoint }
}

/** Build one score's series group (3 lines + 3 markPoints) */
function scoreSeries(asset, scoreKey, baselineKey, scoreLabel, colors) {
  const { yearsX, baselineData, actualData, bestFitData, basePoint, actualPoint, failPoint, updatedPoint } = buildCurve(asset, scoreKey, baselineKey)
  const markPoints = [
    { name: 'Base Point',   coord: basePoint,   symbol: 'diamond', symbolSize: 11, itemStyle: { color: colors.base },   label: { formatter: 'Base',   fontSize: 9, color: colors.base } },
    { name: 'Actual Point', coord: actualPoint, symbol: 'circle',  symbolSize: 11, itemStyle: { color: colors.actual }, label: { formatter: 'Actual', fontSize: 9, color: colors.actual } },
  ]
  if (failPoint) markPoints.push(
    { name: 'Fail Point', coord: failPoint, symbol: 'triangle', symbolSize: 13, itemStyle: { color: '#ff0000' }, label: { formatter: '!', fontSize: 10, color: '#ff0000' } }
  )
  if (updatedPoint) markPoints.push(
    { name: 'Updated Point', coord: updatedPoint, symbol: 'pin', symbolSize: 16, itemStyle: { color: '#22c55e' }, label: { formatter: 'Updated', fontSize: 9, color: '#22c55e', position: 'bottom' } }
  )
  return [
    { name: `${scoreLabel} Baseline`, type: 'line', data: baselineData, smooth: true,
      itemStyle: { color: colors.base }, lineStyle: { color: colors.base, width: 2 }, symbol: 'none',
      markArea: { silent: true, z: 0, data: [
        [{ yAxis: 0, itemStyle: { color: 'rgba(82,196,26,0.07)'  } }, { yAxis: 5  }],
        [{ yAxis: 5, itemStyle: { color: 'rgba(250,173,20,0.07)' } }, { yAxis: 7.5}],
        [{ yAxis: 7.5,itemStyle:{ color: 'rgba(255,77,79,0.07)'  } }, { yAxis: 10 }],
      ]} },
    { name: `${scoreLabel} Actual`, type: 'line', data: actualData, smooth: true,
      itemStyle: { color: colors.actual }, lineStyle: { color: colors.actual, width: 2.5 }, symbolSize: 5,
      markPoint: { data: markPoints, label: { position: 'top', fontSize: 9 } } },
    { name: `${scoreLabel} Best Fit`, type: 'line', data: bestFitData, smooth: false,
      itemStyle: { color: colors.fit }, lineStyle: { color: colors.fit, type: 'dotted', width: 2 }, symbol: 'none' },
  ]
}

// ── Inline degradation chart ────────────────────────────────
const renderDetailChart = () => {
  if (!detailChartEl.value || !selectedAsset.value) return
  if (detailChart) { detailChart.dispose(); detailChart = null }
  detailChart = echarts.init(detailChartEl.value)

  const a    = selectedAsset.value
  const type = detailChartType.value

  // Determine which scores to show
  const slots = []
  if (type === 'pca' || type === 'all')
    slots.push({ key: 'pcaScore', bKey: 'pcaBaseline', label: 'Physical', colors: { base:'#16a34a', actual:'#dc2626', fit:'#ea580c' } })
  if (a.assetType === 'OA') {
    if (type === 'fca' || type === 'all')
      slots.push({ key: 'fcaScore', bKey: 'fcaBaseline', label: 'Functional', colors: { base:'#0369a1', actual:'#7c3aed', fit:'#a21caf' } })
    if (type === 'rra' || type === 'all')
      slots.push({ key: 'rraScore', bKey: 'rraBaseline', label: 'Reliability', colors: { base:'#b45309', actual:'#0891b2', fit:'#0e7490' } })
  } else {
    // IA: Defect Score instead of FCA/RRA
    if (type === 'defect' || type === 'all')
      slots.push({ key: 'defectScore', bKey: 'defectBaseline', label: 'Defect', colors: { base:'#b45309', actual:'#0891b2', fit:'#0e7490' } })
  }

  // Build all series from first slot's yearsX (all share the same time axis)
  const firstCurve = buildCurve(a, slots[0].key, slots[0].bKey)
  const yearsX = firstCurve.yearsX

  let allSeries = []
  for (const s of slots) allSeries.push(...scoreSeries(a, s.key, s.bKey, s.label, s.colors))

  // Pass/fail threshold line — IA: 4, OA: 5
  const threshold = a.assetType === 'IA' ? 4 : 5
  allSeries.push({
    name: `Pass Threshold (${threshold})`,
    type: 'line',
    data: yearsX.map(() => threshold),
    symbol: 'none',
    lineStyle: { color: '#f59e0b', type: 'dashed', width: 1.5 },
    itemStyle: { color: '#f59e0b' },
    tooltip: { show: false },
  })

  const legendNames = allSeries.map(s => s.name)

  detailChart.setOption({
    backgroundColor: '#f0f7ff',
    tooltip: { trigger: 'axis', confine: true },
    legend: { bottom: 2, data: legendNames, textStyle: { fontSize: 10, color: '#334155' }, type: 'scroll' },
    grid: { left: '4%', right: '3%', bottom: '22%', top: '8%', containLabel: true },
    xAxis: { type: 'category', boundaryGap: false, data: yearsX, name: 'Year',
      axisLabel: { fontSize: 10, rotate: 30 }, nameTextStyle: { fontSize: 10 } },
    yAxis: { type: 'value', name: 'Score', max: 10, min: 0,
      axisLabel: { fontSize: 10 }, nameTextStyle: { fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(100,120,150,0.15)' } } },
    series: allSeries,
  })
  new ResizeObserver(() => detailChart?.resize()).observe(detailChartEl.value)
}

// ── Hover highlight (for bar/scatter chart when row is hovered) ─
const handleRowHover = row => {
  if (selectedAsset.value) return
  const chart = chartTab.value === 'bar' ? barChart : scatterChart
  if (!chart) return
  chart.dispatchAction(row
    ? { type: 'highlight', seriesIndex: [0, 1, 2], name: row.name }
    : { type: 'downplay',  seriesIndex: [0, 1, 2] })
}

// ── Score cell helpers for inline tables ────────────────────
const cellClass = (score, baseline) =>
  score !== null && baseline !== null && Number(score) > Number(baseline) ? 'score-fail' : 'score-pass'

const critColor = (c) => c === 'High' ? '#ef4444' : c === 'Medium' ? '#f59e0b' : '#10b981'

// ── Score helpers ───────────────────────────────────────────
const scoreClass      = (score, baseline) =>
  score !== null && Number(score) > Number(baseline) ? 'fail' : 'pass'
const getStatusColor  = s =>
  s === 'Severe Overdue' ? '#ef4444' : '#10b981'

// ── Watchers ────────────────────────────────────────────────
watch([chartTab, filteredAssets], () => nextTick(() => {
  if (chartTab.value === 'bar') renderBarChart()
  else                          renderScatterChart()
}))
watch(scatterScore, () => nextTick(renderScatterChart))

watch(selectedAsset, async val => {
  if (!val) {
    await nextTick()
    setTimeout(() => {
      if (chartTab.value === 'bar') barChart?.resize()
      else                          scatterChart?.resize()
    }, 50)
    return
  }
  await nextTick()
  renderDetailChart()
})

watch(detailChartType, () => nextTick(renderDetailChart))

watch(rightPaneOpen, () =>
  setTimeout(() => { barChart?.resize(); scatterChart?.resize(); detailChart?.resize() }, 220)
)

// ── Lifecycle ───────────────────────────────────────────────
onMounted(() => nextTick(() => {
  if (barChartEl.value) {
    barChart = echarts.init(barChartEl.value)
    renderBarChart()
    new ResizeObserver(() => barChart?.resize()).observe(barChartEl.value)
  }
  if (scatterChartEl.value) {
    scatterChart = echarts.init(scatterChartEl.value)
    new ResizeObserver(() => scatterChart?.resize()).observe(scatterChartEl.value)
  }
}))
onUnmounted(() => { barChart?.dispose(); scatterChart?.dispose(); detailChart?.dispose() })
</script>

<template>
  <div class="page-container" v-if="line">
    <div class="split-layout">

      <!-- ── LEFT PANE: persistent asset list ─────────── -->
      <div class="left-pane">
        <div class="lp-header">
          <el-select v-model="visibleLine" style="width:120px" size="small" @change="handleLineChange">
            <el-option v-for="l in LINES" :key="l.id" :label="l.name" :value="l.id">
              <span :style="{ color: l.color, fontWeight: 'bold' }">{{ l.code }}</span>
              <span style="color:#8492a6; font-size:13px; margin-left:8px">{{ l.name }}</span>
            </el-option>
          </el-select>
          <span class="asset-count">{{ filteredAssets.length }} assets</span>
        </div>

        <div class="filters-row">
          <el-select v-model="filterSystem" placeholder="System" clearable size="small" style="width:130px"
            @change="filterSubSystem = ''">
            <el-option v-for="o in systemOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
          <el-select v-model="filterSubSystem" placeholder="Sub-System" clearable size="small" style="width:130px"
            :disabled="!filterSystem">
            <el-option v-for="o in subSystemOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
          <el-select v-model="filterValidation" placeholder="Result" clearable size="small" style="width:90px">
            <el-option label="Pass" value="Pass" />
            <el-option label="Fail" value="Fail" />
          </el-select>
        </div>

        <!-- IA / OA Tab Headers -->
        <div class="asset-tabs">
          <button :class="['at-tab', { active: activeTab === 'OA' }]" @click="activeTab = 'OA'">
            OA Assets
            <span class="tab-count">{{ oaAssets.length }}</span>
          </button>
          <button :class="['at-tab', { active: activeTab === 'IA' }]" @click="activeTab = 'IA'">
            IA Assets
            <span class="tab-count">{{ iaAssets.length }}</span>
          </button>
        </div>

        <!-- Weight legend -->
        <div class="weight-legend">
          <template v-if="activeTab === 'OA'">
            <span>Overall = <b>PCA 35%</b> + <b>FCA 35%</b> + <b>RRA 30%</b></span>
          </template>
          <template v-else>
            <span>Overall = <b>Physical 60%</b> + <b>Defect 40%</b></span>
          </template>
        </div>

        <div class="table-wrapper">

          <!-- ── OA Table ── -->
          <el-table
            v-if="activeTab === 'OA'"
            :data="oaAssets"
            size="small"
            highlight-current-row
            style="width:100%"
            @row-click="handleAssetClick"
            @row-mouseenter="handleRowHover"
            @row-mouseleave="() => handleRowHover(null)"
          >
            <!-- Always visible: identity + scores + updated scores -->
            <el-table-column label="Asset" min-width="130" show-overflow-tooltip fixed="left">
              <template #default="{ row }">
                <span class="asset-name-cell">{{ row.name }}</span>
                <div class="asset-sub-cell">{{ row.id }}</div>
              </template>
            </el-table-column>
            <el-table-column label="System" width="100" show-overflow-tooltip>
              <template #default="{ row }">{{ row.systemName }}</template>
            </el-table-column>
            <el-table-column label="SubSys" width="90" show-overflow-tooltip
              :filters="oaSubSysFilters" :filter-method="colFilter('subSystem')">
              <template #default="{ row }">{{ row.subSystem }}</template>
            </el-table-column>
            <el-table-column label="Physical" width="92" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', cellClass(row.pcaScore, row.pcaBaseline)]">{{ row.pcaScore }}</span>
                  <span class="base-sep">/ {{ row.pcaBaseline }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="Functional" width="96" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', cellClass(row.fcaScore, row.fcaBaseline)]">{{ row.fcaScore }}</span>
                  <span class="base-sep">/ {{ row.fcaBaseline }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="Reliability" width="96" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', cellClass(row.rraScore, row.rraBaseline)]">{{ row.rraScore }}</span>
                  <span class="base-sep">/ {{ row.rraBaseline }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="Overall" width="92" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', 'overall', cellClass(row.overallScore, row.overallBaseline)]">{{ row.overallScore }}</span>
                  <span class="base-sep">/ {{ row.overallBaseline }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="ACA" width="62" align="center"
              :filters="oaResultFilters" :filter-method="colFilter('passFail')">
              <template #default="{ row }">
                <el-tag :type="row.passFail === 'Fail' ? 'danger' : 'success'" size="small" effect="dark">
                  {{ row.passFail }}
                </el-tag>
              </template>
            </el-table-column>
            <!-- Updated scores — shown for failed assets that have been reassessed -->
            <el-table-column label="Phys. Upd." width="82" align="center">
              <template #default="{ row }">
                <span v-if="row.pcaUpdatedScore" class="sc score-pass updated-score">{{ row.pcaUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>
            <el-table-column label="Func. Upd." width="82" align="center">
              <template #default="{ row }">
                <span v-if="row.fcaUpdatedScore" class="sc score-pass updated-score">{{ row.fcaUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>
            <el-table-column label="Rel. Upd." width="78" align="center">
              <template #default="{ row }">
                <span v-if="row.rraUpdatedScore" class="sc score-pass updated-score">{{ row.rraUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>
            <el-table-column label="Overall Upd." width="90" align="center">
              <template #default="{ row }">
                <span v-if="row.overallUpdatedScore" class="sc score-pass updated-score overall">{{ row.overallUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>

            <!-- Detail columns: only shown when right pane is collapsed -->
            <el-table-column v-if="!rightPaneOpen" label="Crit." width="70" align="center"
              :filters="oaCritFilters" :filter-method="colFilter('criticality')">
              <template #default="{ row }">
                <span :style="{ color: critColor(row.criticality), fontWeight: 600, fontSize: '0.7rem' }">
                  {{ row.criticality }}
                </span>
              </template>
            </el-table-column>
            <el-table-column v-if="!rightPaneOpen" prop="commissionDate" label="Comm." width="88" sortable />
            <el-table-column v-if="!rightPaneOpen" prop="age" label="Age" width="54" align="center" sortable />
            <el-table-column v-if="!rightPaneOpen" prop="usefulLife" label="Life" width="50" align="center" />
            <el-table-column v-if="!rightPaneOpen" prop="rectificationDate" label="Rect. Date" width="92" align="center" />
          </el-table>

          <!-- ── IA Table ── -->
          <el-table
            v-if="activeTab === 'IA'"
            :data="iaAssets"
            size="small"
            highlight-current-row
            style="width:100%"
            @row-click="handleAssetClick"
            @row-mouseenter="handleRowHover"
            @row-mouseleave="() => handleRowHover(null)"
          >
            <!-- Always visible: identity + scores + updated scores -->
            <el-table-column label="Asset" min-width="130" show-overflow-tooltip fixed="left">
              <template #default="{ row }">
                <span class="asset-name-cell">{{ row.name }}</span>
                <div class="asset-sub-cell">{{ row.id }}</div>
              </template>
            </el-table-column>
            <el-table-column label="System" width="100" show-overflow-tooltip>
              <template #default="{ row }">{{ row.systemName }}</template>
            </el-table-column>
            <el-table-column label="SubSys" width="90" show-overflow-tooltip
              :filters="iaSubSysFilters" :filter-method="colFilter('subSystem')">
              <template #default="{ row }">{{ row.subSystem }}</template>
            </el-table-column>
            <el-table-column label="Physical" width="82" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', cellClass(row.pcaScore, 4)]">{{ row.pcaScore }}</span>
                  <span class="base-sep">/ 4</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="Defect" width="82" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', cellClass(row.defectScore, 4)]">{{ row.defectScore }}</span>
                  <span class="base-sep">/ 4</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="Overall" width="82" align="center">
              <template #default="{ row }">
                <div class="score-base-cell">
                  <span :class="['sc', 'overall', cellClass(row.overallScore, 4)]">{{ row.overallScore }}</span>
                  <span class="base-sep">/ 4</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="ACA" width="62" align="center"
              :filters="iaResultFilters" :filter-method="colFilter('passFail')">
              <template #default="{ row }">
                <el-tag :type="row.passFail === 'Fail' ? 'danger' : 'success'" size="small" effect="dark">
                  {{ row.passFail }}
                </el-tag>
              </template>
            </el-table-column>
            <!-- Updated scores for IA -->
            <el-table-column label="Phys. Upd." width="82" align="center">
              <template #default="{ row }">
                <span v-if="row.pcaUpdatedScore" class="sc score-pass updated-score">{{ row.pcaUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>
            <el-table-column label="Defect Upd." width="86" align="center">
              <template #default="{ row }">
                <span v-if="row.defectUpdatedScore" class="sc score-pass updated-score">{{ row.defectUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>
            <el-table-column label="Overall Upd." width="90" align="center">
              <template #default="{ row }">
                <span v-if="row.overallUpdatedScore" class="sc score-pass updated-score overall">{{ row.overallUpdatedScore }}</span>
                <span v-else class="na-dash">—</span>
              </template>
            </el-table-column>

            <!-- Detail columns: only shown when right pane is collapsed -->
            <el-table-column v-if="!rightPaneOpen" label="Crit." width="70" align="center"
              :filters="iaCritFilters" :filter-method="colFilter('criticality')">
              <template #default="{ row }">
                <span :style="{ color: critColor(row.criticality), fontWeight: 600, fontSize: '0.7rem' }">
                  {{ row.criticality }}
                </span>
              </template>
            </el-table-column>
            <el-table-column v-if="!rightPaneOpen" prop="commissionDate" label="Comm." width="88" sortable />
            <el-table-column v-if="!rightPaneOpen" prop="age" label="Age" width="54" align="center" sortable />
            <el-table-column v-if="!rightPaneOpen" prop="usefulLife" label="Life" width="50" align="center" />
            <el-table-column v-if="!rightPaneOpen" prop="rectificationDate" label="Rect. Date" width="92" align="center" />
          </el-table>

        </div>
      </div>

      <!-- ── RIGHT PANE: collapsible chart / detail ───── -->
      <div :class="['right-pane', { collapsed: !rightPaneOpen }]">

        <!-- Collapse tab on left edge -->
        <button class="rpane-tab" @click="rightPaneOpen = !rightPaneOpen"
          :title="rightPaneOpen ? 'Collapse panel' : 'Expand panel'">
          {{ rightPaneOpen ? '▶' : '◀' }}
        </button>

        <div v-show="rightPaneOpen" class="rpane-body">

          <!-- ══ CHART VIEW ══ -->
          <template v-if="!selectedAsset">
            <div class="rpane-header">
              <el-radio-group v-model="chartTab" size="small">
                <el-radio-button label="bar">System Overview</el-radio-button>
                <el-radio-button label="scatter">Scatter Plot (OA only)</el-radio-button>
              </el-radio-group>

              <!-- IA notice -->
              <div v-if="chartTab === 'scatter' && iaCount > 0" class="ia-notice">
                ⓘ {{ iaCount }} IA asset{{ iaCount > 1 ? 's' : '' }} excluded — IA has no scatter calculation
              </div>

              <!-- Scatter score selector -->
              <div v-if="chartTab === 'scatter'" class="scatter-btns">
                <button v-for="[key, label] in [['all','All'],['pca','Physical (PCA)'],['fca','Functional (FCA)'],['rra','Reliability (RRA)']]"
                  :key="key"
                  :class="['sc-btn', { active: scatterScore === key }]"
                  @click="scatterScore = key"
                >{{ label }}</button>
              </div>
            </div>

            <div class="chart-area">
              <div v-show="chartTab === 'bar'"     ref="barChartEl"     class="chart-canvas" />
              <div v-show="chartTab === 'scatter'" ref="scatterChartEl" class="chart-canvas" />
            </div>
          </template>

          <!-- ══ ASSET DETAIL VIEW ══ -->
          <template v-else>
            <div class="detail-top">
              <button class="back-btn" @click="backToChart">← Back to Chart</button>
              <button class="instr-btn" @click="sendInstruction">Send Instruction</button>
            </div>

            <div class="asset-info">
              <!-- Header row -->
              <div class="ai-header">
                <div class="ai-title-block">
                  <span class="asset-name">{{ selectedAsset.name }}</span>
                  <span :class="['type-badge', selectedAsset.assetType === 'IA' ? 'ia' : 'oa']">
                    {{ selectedAsset.assetType }}
                  </span>
                  <el-tag
                    :type="selectedAsset.passFail === 'Fail' ? 'danger' : 'success'"
                    size="small" effect="dark" style="margin-left:2px"
                  >{{ selectedAsset.passFail }}</el-tag>
                </div>
                <span class="meta-id">{{ selectedAsset.id }}</span>
              </div>

              <!-- Details grid: 2 label/value columns, rows flow top-to-bottom -->
              <div class="ai-grid">
                <!-- Row 1 -->
                <span class="ai-label">Line</span>
                <span class="ai-val">{{ selectedAsset.lineId?.toUpperCase() }}</span>
                <span class="ai-label">Commissioned</span>
                <span class="ai-val">{{ selectedAsset.commissionDate }}</span>
                <!-- Row 2 -->
                <span class="ai-label">System</span>
                <span class="ai-val">{{ selectedAsset.systemId }}</span>
                <span class="ai-label">Age</span>
                <span class="ai-val">{{ selectedAsset.age }} yrs</span>
                <!-- Row 3 -->
                <span class="ai-label">Sub-System</span>
                <span class="ai-val">{{ selectedAsset.subSystem }}</span>
                <span class="ai-label">Useful Life</span>
                <span class="ai-val">{{ selectedAsset.usefulLife }} yrs</span>
                <!-- Row 4 -->
                <span class="ai-label">Location</span>
                <span class="ai-val">{{ selectedAsset.location }}</span>
                <span class="ai-label">Audit Interval</span>
                <span class="ai-val">{{ selectedAsset.auditInterval }} yrs</span>
                <!-- Row 5 -->
                <span class="ai-label">Criticality</span>
                <span :class="['ai-val', selectedAsset.criticality === 'High' ? 'crit-high' : 'crit-normal']">
                  {{ selectedAsset.criticality }}
                </span>
                <span class="ai-label">Rectification</span>
                <span :class="['ai-val', selectedAsset.rectificationStatus === 'Fail' ? 'rect-fail' : 'rect-pass']">
                  {{ selectedAsset.rectificationStatus }}
                </span>
                <!-- Row 6 -->
                <span class="ai-label">Status</span>
                <span class="ai-val" :style="{ color: getStatusColor(selectedAsset.status) }">
                  {{ selectedAsset.status }}
                </span>
                <span class="ai-label">Rect. Date</span>
                <span class="ai-val">{{ selectedAsset.rectificationDate || '—' }}</span>
              </div>
            </div>

            <!-- Score Cards -->
            <div class="score-cards">
              <!-- Physical — both types -->
              <div class="score-card">
                <div class="sc-name">Physical <span class="sc-abbr">(PCA)</span></div>
                <div :class="['sc-val', scoreClass(selectedAsset.pcaScore, selectedAsset.pcaBaseline)]">{{ selectedAsset.pcaScore }}</div>
                <div class="sc-base">Baseline: {{ selectedAsset.pcaBaseline }}</div>
              </div>

              <!-- OA: Functional + Reliability -->
              <template v-if="selectedAsset.assetType === 'OA'">
                <div class="score-card">
                  <div class="sc-name">Functional <span class="sc-abbr">(FCA)</span></div>
                  <div :class="['sc-val', scoreClass(selectedAsset.fcaScore, selectedAsset.fcaBaseline)]">{{ selectedAsset.fcaScore }}</div>
                  <div class="sc-base">Baseline: {{ selectedAsset.fcaBaseline }}</div>
                </div>
                <div class="score-card">
                  <div class="sc-name">Reliability <span class="sc-abbr">(RRA)</span></div>
                  <div :class="['sc-val', scoreClass(selectedAsset.rraScore, selectedAsset.rraBaseline)]">{{ selectedAsset.rraScore }}</div>
                  <div class="sc-base">Baseline: {{ selectedAsset.rraBaseline }}</div>
                </div>
              </template>

              <!-- IA: Defect Score -->
              <div v-else class="score-card">
                <div class="sc-name">Defect Score</div>
                <div :class="['sc-val', scoreClass(selectedAsset.defectScore, selectedAsset.defectBaseline)]">{{ selectedAsset.defectScore }}</div>
                <div class="sc-base">Baseline: {{ selectedAsset.defectBaseline }}</div>
              </div>

              <!-- Overall — both types -->
              <div class="score-card overall-card">
                <div class="sc-name">
                  Overall
                  <span class="sc-abbr">({{ selectedAsset.assetType === 'IA' ? '60/40' : '35/35/30' }})</span>
                </div>
                <div :class="['sc-val', scoreClass(selectedAsset.overallScore, selectedAsset.overallBaseline)]">{{ selectedAsset.overallScore }}</div>
                <div class="sc-base">Baseline: {{ selectedAsset.overallBaseline }}</div>
              </div>
            </div>

            <!-- Degradation curve type tabs -->
            <div class="detail-chart-tabs">
              <button
                v-for="[key, label] in chartTypeTabs"
                :key="key"
                :class="['dc-btn', { active: detailChartType === key }]"
                @click="detailChartType = key"
              >{{ label }}</button>
            </div>

            <div class="detail-chart-area">
              <div ref="detailChartEl" class="chart-canvas" />
            </div>
          </template>

        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.page-container {
  height: 100%;
  overflow: hidden;
  padding: 14px;
  display: flex;
  flex-direction: column;
}

.split-layout {
  display: flex;
  gap: 12px;
  height: 100%;
  overflow: hidden;
}

/* ── Left pane ─────────────────────────────────────── */
.left-pane {
  flex: 1;
  min-width: 0;
  background: #fff;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 14px;
}
.lp-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.asset-count {
  font-size: 0.75rem;
  color: #94a3b8;
}
.filters-row {
  display: flex;
  gap: 6px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
/* IA / OA tab strip */
.asset-tabs {
  display: flex;
  gap: 0;
  flex-shrink: 0;
  border-bottom: 2px solid #e4e7ed;
  margin-bottom: 0;
}
.at-tab {
  padding: 7px 18px;
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  margin-bottom: -2px;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 7px;
  transition: color 0.15s, border-color 0.15s;
}
.at-tab:hover { color: #409eff; }
.at-tab.active { color: #409eff; border-bottom-color: #409eff; }
.tab-count {
  background: #f0f2f5;
  color: #606266;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 9px;
}
.at-tab.active .tab-count { background: #ecf5ff; color: #409eff; }

/* Weightage legend */
.weight-legend {
  font-size: 0.7rem;
  color: #909399;
  background: #f9fafb;
  border-bottom: 1px solid #ebeef5;
  padding: 4px 12px;
  flex-shrink: 0;
}
.weight-legend b { color: #606266; }

/* Inline table score cells */
.asset-name-cell {
  font-size: 0.78rem;
  font-weight: 600;
  color: #303133;
}
.asset-sub-cell {
  font-size: 0.65rem;
  color: #909399;
}
.score-cell {
  font-size: 0.8rem;
  font-weight: 700;
}
.score-cell.score-fail { color: #ef4444; }
.score-cell.score-pass { color: #10b981; }
.score-cell.overall { font-size: 0.85rem; }

/* score / baseline layout */
.score-base-cell {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
}
.sc { font-size: 0.8rem; font-weight: 700; }
.sc.score-fail { color: #ef4444; }
.sc.score-pass { color: #10b981; }
.sc.overall    { font-size: 0.85rem; }
.base-sep {
  font-size: 0.7rem;
  color: #94a3b8;
  font-weight: 400;
}
.updated-score {
  background: rgba(16, 185, 129, 0.12);
  border-radius: 3px;
  padding: 0 4px;
}
.na-dash {
  color: #415a77;
  font-size: 0.75rem;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

/* ── Right pane ────────────────────────────────────── */
.right-pane {
  width: 52%;
  flex-shrink: 0;
  display: flex;
  flex-direction: row;
  background: var(--card-bg, #0d1b2a);
  border-radius: 8px;
  overflow: hidden;
  transition: width 0.2s;
}
.right-pane.collapsed {
  width: 28px;
  background: transparent;
  border-radius: 4px;
}

.rpane-tab {
  width: 28px;
  flex-shrink: 0;
  background: #152232;
  border: none;
  border-right: 1px solid #243b55;
  color: #778da9;
  cursor: pointer;
  font-size: 0.7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
  border-radius: 8px 0 0 8px;
}
.rpane-tab:hover { background: #1e3248; color: #e0e1dd; }
.right-pane.collapsed .rpane-tab { border-radius: 4px; border-right: none; }

.rpane-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 14px;
  gap: 10px;
  color: #e0e1dd;
}

/* ── Chart view ────────────────────────────────────── */
.rpane-header {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ia-notice {
  font-size: 0.72rem;
  color: #8b5cf6;
  background: rgba(139,92,246,0.1);
  border: 1px solid rgba(139,92,246,0.3);
  border-radius: 5px;
  padding: 5px 10px;
}
.scatter-btns {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}
.sc-btn {
  padding: 3px 10px;
  border: 1px solid #2a3a52;
  background: transparent;
  color: #778da9;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 600;
  transition: all 0.15s;
}
.sc-btn:hover { background: #1b263b; color: #e0e1dd; }
.sc-btn.active { background: #415a77; color: #fff; border-color: #415a77; }

.chart-area {
  flex: 1;
  min-height: 0;
  position: relative;
}
.chart-canvas {
  width: 100%;
  height: 100%;
}

/* ── Asset detail view ─────────────────────────────── */
.detail-top {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.back-btn {
  background: transparent;
  border: 1px solid #2a3a52;
  color: #778da9;
  padding: 5px 12px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 600;
  transition: all 0.15s;
}
.back-btn:hover { background: #1b263b; color: #e0e1dd; border-color: #415a77; }
.instr-btn {
  margin-left: auto;
  background: #722ed1;
  border: none;
  color: #fff;
  padding: 5px 14px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 600;
  transition: background 0.15s;
}
.instr-btn:hover { background: #531dab; }

/* ── Asset info panel ──────────────────────────────── */
.asset-info {
  flex-shrink: 0;
  background: #132032;
  border: 1px solid #1e3248;
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ai-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ai-title-block {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.asset-name {
  font-size: 0.95rem;
  font-weight: 700;
  color: #e0e1dd;
}
.meta-id {
  font-size: 0.68rem;
  color: #415a77;
  font-family: monospace;
}
.ai-grid {
  display: grid;
  /* Two side-by-side label/value groups */
  grid-template-columns: max-content 1fr max-content 1fr;
  row-gap: 5px;
  column-gap: 10px;
}
.ai-label {
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: #415a77;
  font-weight: 700;
  white-space: nowrap;
  padding-right: 4px;
  border-right: 1px solid #1e3248;
  display: flex;
  align-items: center;
}
.ai-val {
  font-size: 0.76rem;
  color: #c8d6e5;
  font-weight: 500;
  padding-left: 6px;
  display: flex;
  align-items: center;
}
.crit-high   { color: #f97316 !important; }
.crit-normal { color: #94a3b8 !important; }
.rect-fail   { color: #ef4444 !important; }
.rect-pass   { color: #10b981 !important; }
.type-badge {
  font-size: 0.62rem;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 3px;
}
.type-badge.ia { background: #3b0764; color: #c084fc; }
.type-badge.oa { background: #042f2e; color: #2dd4bf; }

/* Score cards */
.score-cards {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.score-card {
  flex: 1;
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 8px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 4px;
}
.ia-note-card {
  border-color: #3b0764;
  background: #120822;
  opacity: 0.7;
}
.overall-card {
  border-color: #2d4a6e;
  background: #0f2035;
}
.sc-name {
  font-size: 0.62rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #778da9;
  line-height: 1.3;
}
.sc-abbr {
  font-size: 0.58rem;
  color: #415a77;
  font-weight: 400;
}
.sc-val {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1;
}
.sc-val.fail { color: #ef4444; }
.sc-val.pass { color: #10b981; }
.sc-na {
  font-size: 1.1rem;
  font-weight: 700;
  color: #415a77;
}
.sc-base {
  font-size: 0.6rem;
  color: #415a77;
}

/* Degradation chart type tabs */
.detail-chart-tabs {
  display: flex;
  gap: 5px;
  flex-shrink: 0;
  flex-wrap: wrap;
}
.dc-btn {
  padding: 3px 11px;
  border: 1px solid #2a3a52;
  background: transparent;
  color: #778da9;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 600;
  transition: all 0.15s;
}
.dc-btn:hover { background: #1b263b; color: #e0e1dd; }
.dc-btn.active { background: #415a77; color: #fff; border-color: #415a77; }

.detail-chart-area {
  flex: 1;
  min-height: 0;
}
</style>
