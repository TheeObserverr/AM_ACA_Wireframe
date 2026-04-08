<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LINES, STATIONS, SEGMENTS, LINE_STATION_ORDER } from '../data/mrtData.js'
import { ASSETS_BY_LOCATION, IA_SYSTEMS, OA_SYSTEMS } from '../data/assetData.js'

const router = useRouter()
const route  = useRoute()

// ─── Refs ──────────────────────────────────────────────
const mapContainer = ref(null)
let map = null
const segmentLayers = {}   // segId → L.Polyline
const stationLayers  = {}  // stId  → L.CircleMarker

// ─── Filters ───────────────────────────────────────────
const filterAssetType = ref('Both')
const filterLine      = ref('')
const filterSystem    = ref('')
const filterSubSystem = ref('')
const sidebarOpen     = ref(true)

// ─── Sidebar: Line health stats (uses filterAssetType) ─
const lineStats = computed(() => {
  return LINES.map(line => {
    const stationArr = LINE_STATION_ORDER[line.id] || []
    const stationIds = new Set(stationArr)
    const segmentIds = new Set()
    for (let i = 0; i < stationArr.length - 1; i++) {
      segmentIds.add(`${stationArr[i]}-${stationArr[i + 1]}`)
    }
    let assets = []
    for (const locId of [...stationIds, ...segmentIds]) {
      assets.push(...(ASSETS_BY_LOCATION[locId] || []))
    }
    if (filterAssetType.value !== 'Both') assets = assets.filter(a => a.type === filterAssetType.value)
    const failing = assets.filter(a => a.passFail === 'Fail')
    const iaFail  = failing.filter(a => a.type === 'IA').length
    const oaFail  = failing.filter(a => a.type === 'OA').length
    const passRate = assets.length > 0 ? Math.round(((assets.length - failing.length) / assets.length) * 100) : 0
    return { line, passRate, iaFail, oaFail, totalAssets: assets.length, failCount: failing.length }
  })
})

const globalSummary = computed(() => {
  let all = []
  for (const assets of Object.values(ASSETS_BY_LOCATION)) all.push(...assets)
  if (filterAssetType.value !== 'Both') all = all.filter(a => a.type === filterAssetType.value)
  const failing  = all.filter(a => a.passFail === 'Fail').length
  const passRate = all.length > 0 ? Math.round((all.length - failing) / all.length * 100) : 100
  return { total: all.length, failing, passRate }
})

function selectLineFromSidebar(lineId) {
  filterLine.value = filterLine.value === lineId ? '' : lineId
  onLineChange()
}

const allSystems = computed(() => [...IA_SYSTEMS, ...OA_SYSTEMS])
const activeSystems = computed(() => {
  if (filterAssetType.value === 'IA') return IA_SYSTEMS
  if (filterAssetType.value === 'OA') return OA_SYSTEMS
  return allSystems.value
})
const availableSubs = computed(() => {
  const s = allSystems.value.find(s => s.system === filterSystem.value)
  return s ? s.subSystems : []
})

// ─── Tooltip State ─────────────────────────────────────
const hoveredItem  = ref(null)   // { type:'station'|'segment', id }
const tooltipPos   = ref({ x: 0, y: 0 })
const showTooltip  = ref(false)

// ─── Marker Mode ───────────────────────────────────────
const markerMode = ref('status')   // 'status' | 'pie'
function toggleMarkerMode() {
  markerMode.value = markerMode.value === 'status' ? 'pie' : 'status'
  redrawStations()
}

// ─── Helpers ───────────────────────────────────────────
function getLineColor(lineId) {
  return LINES.find(l => l.id === lineId)?.color || '#778da9'
}
function getLineCode(lineId) {
  return LINES.find(l => l.id === lineId)?.code || lineId.toUpperCase()
}

/** Filter assets for a location, respecting current filter state */
function getFilteredAssets(locationId) {
  let assets = ASSETS_BY_LOCATION[locationId] || []
  if (filterAssetType.value && filterAssetType.value !== 'Both')
    assets = assets.filter(a => a.type === filterAssetType.value)
  if (filterSystem.value)
    assets = assets.filter(a => a.system === filterSystem.value)
  if (filterSubSystem.value)
    assets = assets.filter(a => a.subSystem === filterSubSystem.value)
  return assets
}

/** Red if any filtered asset fails, green if all pass, grey if none */
function locationStatusColor(locationId) {
  const assets = getFilteredAssets(locationId)
  if (!assets.length) return '#415a77'
  return assets.some(a => a.passFail === 'Fail') ? '#FF4D4F' : '#52c41a'
}

/** Whether a location belongs to the filtered line (or no line filter) */
function locationMatchesLine(locationId, type) {
  if (!filterLine.value) return true
  if (type === 'station') {
    const st = STATIONS[locationId]
    return st ? st.lineIds.includes(filterLine.value) : false
  } else {
    const seg = SEGMENTS.find(s => s.id === locationId)
    return seg ? seg.lineId === filterLine.value : false
  }
}

// ─── Tooltip Data ──────────────────────────────────────
const tooltipData = computed(() => {
  if (!hoveredItem.value) return null
  const { type, id } = hoveredItem.value

  const assets      = getFilteredAssets(id)
  const failing     = assets.filter(a => a.passFail === 'Fail')
  const total       = assets.length
  const failCount   = failing.length
  const failPct     = total > 0 ? Math.round(failCount / total * 100) : 0

  let name = id
  let lineIds = []

  if (type === 'station') {
    const st = STATIONS[id]
    if (st) { name = st.name; lineIds = st.lineIds }
  } else {
    const seg = SEGMENTS.find(s => s.id === id)
    if (seg) {
      const from = STATIONS[seg.fromId]?.name || seg.fromId
      const to   = STATIONS[seg.toId]?.name   || seg.toId
      name = `${from} → ${to}`
      lineIds = [seg.lineId]
    }
  }

  return { name, lineIds, total, failCount, failPct, failingAssets: failing }
})

// ─── Tooltip positioning ───────────────────────────────
function updateTooltipPos(e) {
  const raw = e.originalEvent || e
  const x = raw.clientX
  const y = raw.clientY
  const vw = window.innerWidth
  const vh = window.innerHeight
  // Flip left if near right edge, flip up if near bottom
  const tx = (x + 320 > vw) ? x - 310 : x + 16
  const ty = (y + 340 > vh) ? y - 330 : y - 10
  tooltipPos.value = { x: tx, y: ty }
}

// ─── Map Initialisation ────────────────────────────────
onMounted(async () => {
  // Wait for the DOM to paint so the container has real pixel dimensions
  await nextTick()

  map = L.map(mapContainer.value, {
    center:       [1.352, 103.820],
    zoom:         12,
    zoomControl:  true,
    preferCanvas: true,
  })

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    maxZoom: 19,
  }).addTo(map)

  drawSegments()
  drawStations()

  // Force Leaflet to recalculate container size after everything is painted
  setTimeout(() => { map && map.invalidateSize() }, 100)

  // Honour line filter from query param
  if (route.query.line) {
    filterLine.value = route.query.line
    applyLineFilter()
  }
})

onUnmounted(() => {
  if (map) { map.remove(); map = null }
})

// ─── Draw Layers ───────────────────────────────────────
function drawSegments() {
  SEGMENTS.forEach(seg => {
    const fromSt = STATIONS[seg.fromId]
    const toSt   = STATIONS[seg.toId]
    if (!fromSt || !toSt) return

    const lineColor = getLineColor(seg.lineId)
    const pl = L.polyline([fromSt.coords, toSt.coords], {
      color:   lineColor,
      weight:  4,
      opacity: 0.82,
      lineCap: 'round',
    })

    pl.on('mouseover', e => { onSegmentHover(seg.id, e) })
    pl.on('mousemove', e => { updateTooltipPos(e) })
    pl.on('mouseout',  () => { onFeatureLeave(seg.id, 'segment') })
    pl.on('click',     () => { onFeatureClick('segment', seg.id) })

    pl.addTo(map)
    segmentLayers[seg.id] = pl
  })
}

/** Generate an SVG pie-chart DivIcon for a station */
function makePieIcon(stId, size = 16) {
  const assets = getFilteredAssets(stId)
  const total  = assets.length
  const fail   = assets.filter(a => a.passFail === 'Fail').length
  const r      = (size - 2) / 2   // inner radius, leaving 1px border space
  const cx = size / 2, cy = size / 2

  let inner
  if (total === 0) {
    inner = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#415a77"/>`
  } else if (fail === 0) {
    inner = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#52c41a"/>`
  } else if (fail === total) {
    inner = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FF4D4F"/>`
  } else {
    const angle = 2 * Math.PI * fail / total
    const x1 = cx + r * Math.cos(-Math.PI / 2)
    const y1 = cy + r * Math.sin(-Math.PI / 2)
    const x2 = cx + r * Math.cos(-Math.PI / 2 + angle)
    const y2 = cy + r * Math.sin(-Math.PI / 2 + angle)
    const la  = fail / total > 0.5 ? 1 : 0
    inner = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#52c41a"/>
      <path d="M${cx},${cy} L${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${la},1 ${x2.toFixed(2)},${y2.toFixed(2)} Z" fill="#FF4D4F"/>`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    ${inner}
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="1.5"/>
  </svg>`

  return L.divIcon({ html: svg, className: 'pie-marker', iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
}

function attachStationEvents(stId, marker) {
  marker.on('mouseover', e => { onStationHover(stId, e) })
  marker.on('mousemove', e => { updateTooltipPos(e) })
  marker.on('mouseout',  () => { onFeatureLeave(stId, 'station') })
  marker.on('click',     () => { onFeatureClick('station', stId) })
}

function drawStations() {
  Object.values(STATIONS).forEach(st => {
    let marker
    if (markerMode.value === 'pie') {
      marker = L.marker(st.coords, { icon: makePieIcon(st.id) })
    } else {
      marker = L.circleMarker(st.coords, {
        radius: 7, fillColor: locationStatusColor(st.id),
        color: '#fff', weight: 1.5, opacity: 1, fillOpacity: 1,
      })
    }
    attachStationEvents(st.id, marker)
    marker.addTo(map)
    stationLayers[st.id] = marker
  })
}

function redrawStations() {
  if (!map) return
  Object.values(stationLayers).forEach(m => m.remove())
  Object.keys(stationLayers).forEach(k => delete stationLayers[k])
  drawStations()
  // Re-apply any active line filter opacity
  if (filterLine.value) applyLineFilter()
}

// ─── Hover Handlers ────────────────────────────────────
function onSegmentHover(segId, e) {
  hoveredItem.value = { type: 'segment', id: segId }
  showTooltip.value = true
  updateTooltipPos(e)

  const statusColor = locationStatusColor(segId)
  segmentLayers[segId]?.setStyle({ color: statusColor, weight: 7, opacity: 1 })
}

function onStationHover(stId, e) {
  hoveredItem.value = { type: 'station', id: stId }
  showTooltip.value = true
  updateTooltipPos(e)

  if (markerMode.value === 'pie') {
    stationLayers[stId]?.setIcon(makePieIcon(stId, 24))
  } else {
    const statusColor = locationStatusColor(stId)
    stationLayers[stId]?.setStyle({ fillColor: statusColor, radius: 12, weight: 3, color: '#fff' })
  }
}

function onFeatureLeave(id, type) {
  showTooltip.value  = false
  hoveredItem.value  = null

  if (type === 'segment') {
    const seg = SEGMENTS.find(s => s.id === id)
    if (seg) {
      const onLine = locationMatchesLine(id, 'segment')
      if (filterLine.value && onLine) {
        // Line filter active and this segment is on the filtered line → restore to status colour
        const statusColor = locationStatusColor(id)
        segmentLayers[id]?.setStyle({ color: statusColor, weight: 5, opacity: 1 })
      } else {
        // No filter or segment is off the selected line → restore to line colour (dimmed if off-line)
        const lineColor = getLineColor(seg.lineId)
        segmentLayers[id]?.setStyle({ color: lineColor, weight: 4, opacity: onLine ? 0.82 : 0.12 })
      }
    }
  } else {
    const st = STATIONS[id]
    if (st) {
      const onLine = locationMatchesLine(id, 'station')
      if (markerMode.value === 'pie') {
        stationLayers[id]?.setIcon(makePieIcon(id, 16))
        stationLayers[id]?.setOpacity(onLine ? 1 : 0.25)
      } else {
        const statusColor = locationStatusColor(id)
        stationLayers[id]?.setStyle({ fillColor: statusColor, radius: 7, weight: 1.5, fillOpacity: onLine ? 1 : 0.25 })
      }
    }
  }
}

// ─── Click Handler ─────────────────────────────────────
function onFeatureClick(locType, locId) {
  if (filterLine.value) {
    // Line filter active → go straight to asset detail
    router.push({ name: 'StationDetail', params: { locType, locId } })
  } else {
    // No line filter → go to overview landing page
    router.push({ name: 'Landing' })
  }
}

// ─── Filter Reactions ──────────────────────────────────
function onLineChange() {
  filterSystem.value    = ''
  filterSubSystem.value = ''
  applyLineFilter()
}
function onSystemChange() {
  filterSubSystem.value = ''
  refreshColors()
}
function onTypeChange() {
  filterSystem.value    = ''
  filterSubSystem.value = ''
  refreshColors()
}

/** Dim features not on the selected line. Stations always keep status colour. */
function applyLineFilter() {
  const hovId = hoveredItem.value?.id

  Object.entries(segmentLayers).forEach(([segId, pl]) => {
    if (segId === hovId) return   // don't disturb the currently hovered segment
    const seg = SEGMENTS.find(s => s.id === segId)
    if (!seg) return
    const onLine = !filterLine.value || seg.lineId === filterLine.value
    if (onLine && filterLine.value) {
      // Line is selected — show each segment's own status colour
      const statusColor = locationStatusColor(segId)
      pl.setStyle({ color: statusColor, weight: 5, opacity: 1 })
    } else {
      // No filter, or this segment is on a different line — show line colour (dimmed if off-line)
      const lineColor = getLineColor(seg.lineId)
      pl.setStyle({ color: lineColor, weight: 4, opacity: onLine ? 0.82 : 0.12 })
    }
  })

  Object.entries(stationLayers).forEach(([stId, cm]) => {
    if (stId === hovId) return
    const st = STATIONS[stId]
    if (!st) return
    const onLine = !filterLine.value || st.lineIds.includes(filterLine.value)
    if (markerMode.value === 'pie') {
      cm.setIcon(makePieIcon(stId, 16))
      cm.setOpacity(onLine ? 1 : 0.18)
    } else {
      const statusColor = locationStatusColor(stId)
      cm.setStyle({ fillColor: statusColor, radius: 7, fillOpacity: onLine ? 1 : 0.18, weight: onLine ? 1.5 : 0.5 })
    }
  })
  // Pan to line extent if selected
  if (filterLine.value && map) {
    const lineBounds = []
    Object.values(STATIONS).forEach(st => {
      if (st.lineIds.includes(filterLine.value)) lineBounds.push(st.coords)
    })
    if (lineBounds.length > 0) {
      map.fitBounds(L.latLngBounds(lineBounds), { padding: [50, 50], maxZoom: 14 })
    }
  }
}

/** Re-colour stations and (if a line is filtered) segments
 *  when asset-type / system / sub-system filter changes. */
function refreshColors() {
  const hovId = hoveredItem.value?.id

  // Always refresh station colours/icons
  Object.entries(stationLayers).forEach(([stId, cm]) => {
    if (stId === hovId) return
    const onLine = !filterLine.value || (STATIONS[stId]?.lineIds.includes(filterLine.value))
    if (markerMode.value === 'pie') {
      cm.setIcon(makePieIcon(stId, 16))
      cm.setOpacity(onLine ? 1 : 0.18)
    } else {
      const statusColor = locationStatusColor(stId)
      cm.setStyle({ fillColor: statusColor, radius: 7, fillOpacity: onLine ? 1 : 0.18 })
    }
  })

  // If a line is filtered, refresh those segments too (status may have changed)
  if (filterLine.value) {
    Object.entries(segmentLayers).forEach(([segId, pl]) => {
      if (segId === hovId) return
      const seg = SEGMENTS.find(s => s.id === segId)
      if (!seg || seg.lineId !== filterLine.value) return
      const statusColor = locationStatusColor(segId)
      pl.setStyle({ color: statusColor, weight: 5, opacity: 1 })
    })
  }
}

// Watch for filter changes
watch(filterLine, applyLineFilter)
watch([filterAssetType, filterSystem, filterSubSystem], refreshColors)

// After the sidebar CSS transition (0.2s), tell Leaflet to remeasure the map container
watch(sidebarOpen, () => {
  setTimeout(() => { map && map.invalidateSize() }, 220)
})
</script>

<template>
  <div class="map-page">

    <!-- ── Top Filter Bar ────────────────────────────── -->
    <div class="filter-bar">
      <div class="fb-group">
        <label class="fb-label">Asset Type</label>
        <el-select
          v-model="filterAssetType" size="small" style="width:100px"
          @change="onTypeChange"
        >
          <el-option label="All" value="Both" />
          <el-option label="IA" value="IA" />
          <el-option label="OA" value="OA" />
        </el-select>
      </div>

      <div class="fb-divider"></div>

      <div class="fb-group">
        <label class="fb-label">Line</label>
        <el-select
          v-model="filterLine" clearable placeholder="All Lines" size="small"
          style="width:140px" @change="onLineChange"
        >
          <el-option v-for="l in LINES" :key="l.id" :label="l.name" :value="l.id">
            <div style="display:flex;align-items:center;gap:6px">
              <span :style="{ background:l.color, color:'#fff', padding:'1px 5px', borderRadius:'3px', fontSize:'10px', fontWeight:700 }">{{ l.code }}</span>
              <span style="font-size:12px">{{ l.name }}</span>
            </div>
          </el-option>
        </el-select>
      </div>

      <div class="fb-group">
        <label class="fb-label">System</label>
        <el-select
          v-model="filterSystem" clearable placeholder="All Systems" size="small"
          style="width:160px" @change="onSystemChange"
        >
          <el-option v-for="s in activeSystems" :key="s.system" :label="s.system" :value="s.system" />
        </el-select>
      </div>

      <div class="fb-group">
        <label class="fb-label">Sub-System</label>
        <el-select
          v-model="filterSubSystem" clearable placeholder="All Sub-Systems" size="small"
          style="width:180px" :disabled="!filterSystem" @change="refreshColors"
        >
          <el-option v-for="sub in availableSubs" :key="sub" :label="sub" :value="sub" />
        </el-select>
      </div>

      <!-- Marker mode toggle -->
      <button :class="['marker-mode-btn', { active: markerMode === 'pie' }]" @click="toggleMarkerMode" title="Toggle pie chart markers">
        <span v-if="markerMode === 'status'">🥧 Pie View</span>
        <span v-else>🔴 Status View</span>
      </button>

      <!-- Legend pushed to right -->
      <div class="fb-legend">
        <div class="fb-leg-item"><div class="fb-leg-dot" style="background:#FF4D4F"></div>Failing</div>
        <div class="fb-leg-item"><div class="fb-leg-dot" style="background:#52c41a"></div>Passing</div>
        <div class="fb-leg-item"><div class="fb-leg-dot" style="background:#415a77"></div>No data</div>
        <span class="fb-leg-note">Hover segments to reveal status</span>
      </div>
    </div>

    <!-- ── Map Row (sidebar + map) ───────────────────── -->
    <div class="map-row">

      <!-- ── Left Overview Sidebar ─────────────────── -->
      <div :class="['overview-sidebar', { 'sidebar-collapsed': !sidebarOpen }]">

        <div v-show="sidebarOpen" class="sidebar-inner">
          <!-- Header -->
          <div class="sb-header">
            <div class="sb-title">Asset Overview</div>
          </div>

          <!-- Global KPIs: Total + Failing only -->
          <div class="sb-kpi-grid">
            <div class="sb-kpi">
              <div class="sb-kpi-val">{{ globalSummary.total.toLocaleString() }}</div>
              <div class="sb-kpi-lbl">Total Assets</div>
            </div>
            <div class="sb-kpi danger">
              <div class="sb-kpi-val">{{ globalSummary.failing.toLocaleString() }}</div>
              <div class="sb-kpi-lbl">Failing</div>
            </div>
          </div>

          <!-- Line Health Cards -->
          <div class="sb-section-title">Line Health</div>
          <div class="sb-line-list">
            <div
              v-for="ls in lineStats" :key="ls.line.id"
              class="sb-line-card"
              :class="{ 'sb-line-active': filterLine === ls.line.id }"
              @click="selectLineFromSidebar(ls.line.id)"
            >
              <div class="sb-line-top">
                <span class="sb-line-badge" :style="{ background: ls.line.color }">{{ ls.line.code }}</span>
                <span class="sb-line-name">{{ ls.line.name }}</span>
                <div class="sb-fail-block">
                  <span class="sb-fail-num">{{ ls.failCount }}</span>
                  <span class="sb-fail-lbl">failed</span>
                </div>
                <button
                  class="sb-line-detail-btn"
                  :title="`View ${ls.line.name} asset list`"
                  @click.stop="router.push({ name: 'LineDetail', params: { id: ls.line.id } })"
                >→</button>
              </div>
              <div class="sb-line-counts">
                <span class="sb-total-assets">{{ ls.totalAssets }} assets</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Collapse / expand tab on right edge -->
        <button class="sidebar-tab" @click="sidebarOpen = !sidebarOpen" :title="sidebarOpen ? 'Collapse' : 'Expand'">
          {{ sidebarOpen ? '◀' : '▶' }}
        </button>
      </div>

      <!-- ── Map ─────────────────────────────────────── -->
      <div ref="mapContainer" class="map-container"></div>

    </div>

    <!-- ── Hover Tooltip ─────────────────────────────── -->
    <Teleport to="body">
      <div
        v-if="showTooltip && tooltipData"
        class="map-tooltip"
        :style="{ left: tooltipPos.x + 'px', top: tooltipPos.y + 'px' }"
        @mouseenter="showTooltip = false"
      >
        <!-- Header -->
        <div class="tt-header">
          <span class="tt-name">{{ tooltipData.name }}</span>
          <div class="tt-lines">
            <span
              v-for="lId in tooltipData.lineIds" :key="lId"
              class="tt-line-badge"
              :style="{ background: getLineColor(lId) }"
            >{{ getLineCode(lId) }}</span>
          </div>
        </div>

        <!-- Counts -->
        <div class="tt-stats">
          <span class="tt-total">{{ tooltipData.total }} assets</span>
          <span class="tt-fail-count" v-if="tooltipData.failCount > 0">
            {{ tooltipData.failCount }} failing
          </span>
          <span class="tt-pass-all" v-else>All passing ✓</span>
        </div>

        <!-- Bar -->
        <div class="tt-bar">
          <div class="tt-bar-fail" :style="{ width: tooltipData.failPct + '%' }"></div>
          <div class="tt-bar-pass" :style="{ width: (100 - tooltipData.failPct) + '%' }"></div>
        </div>
        <div class="tt-bar-labels">
          <span style="color:#FF4D4F" v-if="tooltipData.failCount">{{ tooltipData.failPct }}% fail</span>
          <span style="color:#52c41a">{{ 100 - tooltipData.failPct }}% pass</span>
        </div>

        <!-- Failing Assets — only the bad ones -->
        <template v-if="tooltipData.failingAssets.length > 0">
          <div class="tt-section-title">Failing Assets</div>
          <div
            v-for="asset in tooltipData.failingAssets.slice(0, 5)"
            :key="asset.id"
            class="tt-asset"
          >
            <div class="tt-asset-top">
              <span :class="['tt-type-badge', asset.type === 'IA' ? 'ia' : 'oa']">{{ asset.type }}</span>
              <span class="tt-asset-name">{{ asset.name }}</span>
            </div>
            <div class="tt-asset-desc">{{ asset.description }}</div>

            <!-- IA: 2 scores — Physical + Defect/Reliability -->
            <div v-if="asset.type === 'IA'" class="tt-scores">
              <span :class="['tt-score-chip', asset.physicalScore > asset.physicalBaseline ? 'chip-fail' : 'chip-pass']">
                Physical {{ asset.physicalScore }}/{{ asset.physicalBaseline }}
                <span v-if="asset.physicalScore > asset.physicalBaseline"> ↑</span>
              </span>
              <span :class="['tt-score-chip', asset.defectScore > asset.defectBaseline ? 'chip-fail' : 'chip-pass']">
                Defect/Rel {{ asset.defectScore }}/{{ asset.defectBaseline }}
                <span v-if="asset.defectScore > asset.defectBaseline"> ↑</span>
              </span>
            </div>

            <!-- OA: 3 scores — Physical + Functional + Reliability -->
            <div v-else class="tt-scores">
              <span :class="['tt-score-chip', asset.physicalScore > asset.physicalBaseline ? 'chip-fail' : 'chip-pass']">
                Physical {{ asset.physicalScore }}/{{ asset.physicalBaseline }}
                <span v-if="asset.physicalScore > asset.physicalBaseline"> ↑</span>
              </span>
              <span :class="['tt-score-chip', asset.functionalScore > asset.functionalBaseline ? 'chip-fail' : 'chip-pass']">
                Functional {{ asset.functionalScore }}/{{ asset.functionalBaseline }}
                <span v-if="asset.functionalScore > asset.functionalBaseline"> ↑</span>
              </span>
              <span :class="['tt-score-chip', asset.reliabilityScore > asset.reliabilityBaseline ? 'chip-fail' : 'chip-pass']">
                Reliability {{ asset.reliabilityScore }}/{{ asset.reliabilityBaseline }}
                <span v-if="asset.reliabilityScore > asset.reliabilityBaseline"> ↑</span>
              </span>
            </div>
          </div>

          <div v-if="tooltipData.failingAssets.length > 5" class="tt-more">
            +{{ tooltipData.failingAssets.length - 5 }} more failing assets
          </div>
        </template>

        <div v-else class="tt-all-pass">✓ All filtered assets are passing</div>

        <!-- Click hint -->
        <div class="tt-click-hint">
          {{ filterLine ? 'Click → Asset Detail' : 'Click → Overview' }}
        </div>
      </div>
    </Teleport>

  </div>
</template>

<style scoped>
/* ── Page Layout (column) ───────────────────────────── */
.map-page {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Top Filter Bar ──────────────────────────────────── */
.filter-bar {
  flex-shrink: 0;
  height: 48px;
  background: #0d1b2a;
  border-bottom: 1px solid #243b55;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px;
  z-index: 600;
}
.fb-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.fb-label {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.7px;
  color: #415a77;
  white-space: nowrap;
}
.fb-divider {
  width: 1px;
  height: 24px;
  background: #243b55;
  margin: 0 4px;
  flex-shrink: 0;
}
.fb-hint {
  font-size: 0.68rem;
  color: #415a77;
  white-space: nowrap;
}
.fb-hint.active { color: #52c41a; }

/* Legend inline at right of filter bar */
.fb-legend {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 12px;
  border-left: 1px solid #243b55;
}
.fb-leg-item {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.65rem;
  color: #778da9;
  white-space: nowrap;
}
.fb-leg-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.fb-leg-note {
  font-size: 0.6rem;
  color: #2a3a52;
  padding-left: 8px;
  border-left: 1px solid #1a2a3a;
}

/* ── Map Row ─────────────────────────────────────────── */
.map-row {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}

/* ── Left Overview Sidebar ───────────────────────────── */
.overview-sidebar {
  width: 290px;
  flex-shrink: 0;
  background: #0d1b2a;
  border-right: 1px solid #243b55;
  display: flex;
  flex-direction: row;
  transition: width 0.2s;
  overflow: hidden;
  z-index: 600;  /* above the map */
  box-shadow: 2px 0 12px rgba(0,0,0,0.4);
}
.overview-sidebar.sidebar-collapsed {
  width: 28px;
}

.sidebar-inner {
  flex: 1;
  min-width: 0;
  overflow: hidden;          /* no scroll — everything must fit */
  padding: 10px 10px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* Collapse / expand tab — right edge of sidebar */
.sidebar-tab {
  width: 28px;
  flex-shrink: 0;
  background: #152232;
  border: none;
  border-left: 1px solid #243b55;
  color: #778da9;
  cursor: pointer;
  font-size: 0.7rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
}
.sidebar-tab:hover {
  background: #1e3248;
  color: #e0e1dd;
}

/* ── Sidebar Header ─────────────────────────────────── */
.sb-header {
  padding-bottom: 8px;
  border-bottom: 1px solid #243b55;
  flex-shrink: 0;
}
.sb-title {
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #778da9;
}

/* ── KPI Grid ───────────────────────────────────────── */
.sb-kpi-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  flex-shrink: 0;
}
.sb-kpi {
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 6px;
  padding: 6px 8px;
  text-align: center;
}
.sb-kpi.danger { border-color: #7f1d1d; background: #1c0a0a; }
.sb-kpi-val {
  font-size: 1.1rem;
  font-weight: 700;
  color: #e0e1dd;
  line-height: 1.2;
}
.sb-kpi.danger .sb-kpi-val { color: #FF4D4F; }
.sb-kpi-lbl {
  font-size: 0.58rem;
  color: #415a77;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-top: 1px;
}

/* ── Section title ──────────────────────────────────── */
.sb-section-title {
  font-size: 0.63rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #415a77;
  flex-shrink: 0;
}

/* ── Line Cards ─────────────────────────────────────── */
.sb-line-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-height: 0;
}
.sb-line-card {
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 6px;
  padding: 6px 8px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;           /* distribute height evenly across cards */
  min-height: 0;
  justify-content: center;
}
.sb-line-card:hover { border-color: #415a77; background: #1e3248; }
.sb-line-card.sb-line-active { border-color: #3b82f6; background: #0f2744; }

.sb-line-top {
  display: flex;
  align-items: center;
  gap: 5px;
}
.sb-line-badge {
  font-size: 0.58rem;
  font-weight: 700;
  color: #fff;
  border-radius: 3px;
  padding: 1px 4px;
  letter-spacing: 0.4px;
  flex-shrink: 0;
}
.sb-line-name {
  font-size: 0.7rem;
  font-weight: 600;
  color: #ccd6f6;
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sb-line-detail-btn {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  border: 1px solid #2a3a52;
  background: #0d1b2a;
  color: #415a77;
  font-size: 0.7rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.sb-line-detail-btn:hover {
  background: #1e3a5f;
  border-color: #3b82f6;
  color: #93c5fd;
}

.sb-fail-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  margin-right: 4px;
}
.sb-fail-num {
  font-size: 1.1rem;
  font-weight: 700;
  color: #FF4D4F;
  line-height: 1;
}
.sb-fail-lbl {
  font-size: 0.52rem;
  font-weight: 600;
  color: #ff7875;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  line-height: 1.2;
}

.sb-line-counts {
  display: flex;
  align-items: center;
}
.sb-total-assets {
  font-size: 0.62rem;
  font-weight: 600;
  color: #ffffff;
}

/* ── Map Container ──────────────────────────────────── */
.map-container {
  flex: 1;
  min-width: 0;
  min-height: 0;
  position: relative;
}

/* Hide default Leaflet attribution */
:deep(.leaflet-control-attribution) {
  font-size: 9px;
  background: rgba(0,0,0,0.4) !important;
  color: #555 !important;
}
:deep(.leaflet-control-attribution a) { color: #555 !important; }

/* Marker mode toggle button */
.marker-mode-btn {
  padding: 4px 10px;
  border: 1px solid #2a3a52;
  border-radius: 6px;
  background: #0d1b2a;
  color: #c8d6e5;
  font-size: 0.72rem;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s;
}
.marker-mode-btn:hover { background: #1a2d42; border-color: #415a77; }
.marker-mode-btn.active { background: #1e3a5f; border-color: #3b82f6; color: #93c5fd; }

/* Remove default Leaflet marker styles for pie markers */
:deep(.pie-marker) { background: none !important; border: none !important; }
</style>

<!-- Global styles for the tooltip (Teleported to body, so NOT scoped) -->
<style>
.map-tooltip {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  background: #0d1b2a;
  border: 1px solid #243b55;
  border-radius: 10px;
  padding: 12px 14px;
  width: 300px;
  max-height: 440px;
  overflow-y: auto;
  box-shadow: 0 8px 32px rgba(0,0,0,0.6);
  font-family: 'Inter', sans-serif;
}

.tt-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.tt-name {
  font-size: 0.92rem;
  font-weight: 700;
  color: #e0e1dd;
  line-height: 1.2;
}
.tt-lines {
  display: flex;
  gap: 3px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.tt-line-badge {
  font-size: 10px;
  font-weight: 700;
  color: #fff;
  padding: 1px 5px;
  border-radius: 3px;
}

.tt-stats {
  display: flex;
  justify-content: space-between;
  font-size: 0.75rem;
  margin-bottom: 5px;
}
.tt-total { color: #778da9; }
.tt-fail-count { color: #FF4D4F; font-weight: 700; }
.tt-pass-all { color: #52c41a; font-weight: 600; }

.tt-bar {
  height: 6px;
  border-radius: 3px;
  background: #243b55;
  display: flex;
  overflow: hidden;
  margin-bottom: 3px;
}
.tt-bar-fail { background: #FF4D4F; transition: width 0.2s; }
.tt-bar-pass { background: #52c41a; transition: width 0.2s; }

.tt-bar-labels {
  display: flex;
  justify-content: space-between;
  font-size: 0.66rem;
  margin-bottom: 10px;
  color: #778da9;
}

/* Assets */
.tt-section-title {
  font-size: 0.65rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #FF4D4F;
  margin-bottom: 6px;
  padding-top: 6px;
  border-top: 1px solid #243b55;
}

.tt-asset {
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 6px;
  padding: 7px 9px;
  margin-bottom: 5px;
}
.tt-asset-top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}
.tt-type-badge {
  font-size: 9px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: 3px;
  flex-shrink: 0;
}
.tt-type-badge.ia {
  background: #1a0533;
  color: #a78bfa;
  border: 1px solid #5b21b644;
}
.tt-type-badge.oa {
  background: #0a2a28;
  color: #2dd4bf;
  border: 1px solid #0d9488;
}
.tt-asset-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: #e0e1dd;
  line-height: 1.2;
}
.tt-asset-desc {
  font-size: 0.65rem;
  color: #415a77;
  margin-bottom: 5px;
  line-height: 1.4;
}

.tt-scores {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tt-score-chip {
  font-size: 0.68rem;
  padding: 2px 6px;
  border-radius: 4px;
  white-space: nowrap;
  font-weight: 600;
}
.chip-fail {
  background: #FF4D4F22;
  color: #FF4D4F;
  border: 1px solid #FF4D4F44;
}
.chip-pass {
  background: #52c41a22;
  color: #52c41a;
  border: 1px solid #52c41a44;
}

.tt-all-pass {
  font-size: 0.75rem;
  color: #52c41a;
  text-align: center;
  padding: 8px 0 4px;
}

.tt-more {
  font-size: 0.68rem;
  color: #415a77;
  text-align: center;
  padding: 3px 0;
}

.tt-click-hint {
  font-size: 0.65rem;
  color: #2471a3;
  text-align: right;
  padding-top: 6px;
  border-top: 1px solid #243b55;
  margin-top: 6px;
}
</style>
