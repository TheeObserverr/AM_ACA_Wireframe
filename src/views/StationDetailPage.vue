<template>
  <div class="detail-page">
    <div class="detail-header">
      <button class="back-btn" @click="$router.push('/')">← Back to Map</button>
      <div class="location-info">
        <h1>{{ locationName }}</h1>
        <div class="location-meta">
          <span class="loc-type-badge">{{ locType === 'station' ? 'Station' : 'Tunnel Segment' }}</span>
          <span
            v-for="lId in locationLineIds"
            :key="lId"
            class="line-badge"
            :style="{ background: LINE_MAP[lId]?.color }"
          >{{ LINE_MAP[lId]?.name }}</span>
        </div>
      </div>
      <div class="header-filters">
        <el-select v-model="filters.assetType" placeholder="All Types" clearable style="width: 180px" @change="onTypeChange">
          <el-option label="All Types" value="" />
          <el-option label="Infrastructure Asset (IA)" value="IA" />
          <el-option label="Operation Asset (OA)" value="OA" />
        </el-select>
        <el-select v-model="filters.system" placeholder="All Systems" clearable style="width: 160px" @change="onSystemChange">
          <el-option v-for="s in activeSystems" :key="s.system" :label="s.system" :value="s.system" />
        </el-select>
        <el-select v-model="filters.subSystem" placeholder="All Sub-Systems" clearable style="width: 160px" :disabled="!filters.system">
          <el-option v-for="sub in availableSubs" :key="sub" :label="sub" :value="sub" />
        </el-select>
      </div>
    </div>

    <!-- Stats Row -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-val">{{ filteredAssets.length }}</div>
        <div class="stat-lbl">Total Assets</div>
      </div>
      <div class="stat-card fail-card">
        <div class="stat-val fail-text">{{ failingAssets.length }}</div>
        <div class="stat-lbl">Failing</div>
      </div>
      <div class="stat-card pass-card">
        <div class="stat-val pass-text">{{ filteredAssets.length - failingAssets.length }}</div>
        <div class="stat-lbl">Passing</div>
      </div>
      <div class="stat-card">
        <div class="fail-bar-wrap">
          <div class="fail-bar">
            <div class="fail-bar-fill" :style="{ width: failPct + '%' }"></div>
          </div>
          <span class="fail-pct">{{ failPct }}% fail</span>
        </div>
      </div>
    </div>

    <!-- Two Sections: IA and OA -->
    <div class="assets-sections">

      <!-- IA Assets Section -->
      <div v-if="showIA" class="asset-section">
        <div class="section-title">
          <span class="type-badge ia-badge">IA</span>
          Infrastructure Assets
          <span class="count-badge">{{ failingIA.length }} failing / {{ filteredIA.length }} total</span>
        </div>
        <div v-if="failingIA.length === 0" class="all-pass">✓ All Infrastructure Assets passing</div>
        <div v-else class="asset-table-wrap">
          <table class="asset-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>System</th>
                <th>Sub-System</th>
                <th>Description</th>
                <th>Physical Score</th>
                <th>Defect / Reliability</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in failingIA" :key="a.id">
                <td>
                  <div class="asset-name-cell">
                    <span class="asset-id">{{ a.id }}</span>
                    <span class="asset-nm">{{ a.name }}</span>
                  </div>
                </td>
                <td>{{ a.system }}</td>
                <td>{{ a.subSystem }}</td>
                <td class="desc-cell">{{ a.description || a.subSystem + ' infrastructure component' }}</td>
                <td>
                  <span class="score-chip" :class="a.physicalScore > a.physicalBaseline ? 'fail-chip' : 'pass-chip'">
                    {{ a.physicalScore }} / {{ a.physicalBaseline }}
                    <span v-if="a.physicalScore > a.physicalBaseline"> ↑</span>
                  </span>
                </td>
                <td>
                  <span class="score-chip" :class="a.defectScore > a.defectBaseline ? 'fail-chip' : 'pass-chip'">
                    {{ a.defectScore }} / {{ a.defectBaseline }}
                    <span v-if="a.defectScore > a.defectBaseline"> ↑</span>
                  </span>
                </td>
                <td><span class="status-badge fail-badge">FAIL</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- OA Assets Section -->
      <div v-if="showOA" class="asset-section">
        <div class="section-title">
          <span class="type-badge oa-badge">OA</span>
          Operation Assets
          <span class="count-badge">{{ failingOA.length }} failing / {{ filteredOA.length }} total</span>
        </div>
        <div v-if="failingOA.length === 0" class="all-pass">✓ All Operation Assets passing</div>
        <div v-else class="asset-table-wrap">
          <table class="asset-table">
            <thead>
              <tr>
                <th>Asset</th>
                <th>System</th>
                <th>Sub-System</th>
                <th>Description</th>
                <th>Physical Score</th>
                <th>Functional Score</th>
                <th>Reliability Score</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="a in failingOA" :key="a.id">
                <td>
                  <div class="asset-name-cell">
                    <span class="asset-id">{{ a.id }}</span>
                    <span class="asset-nm">{{ a.name }}</span>
                  </div>
                </td>
                <td>{{ a.system }}</td>
                <td>{{ a.subSystem }}</td>
                <td class="desc-cell">{{ a.description || a.subSystem + ' operational asset' }}</td>
                <td>
                  <span class="score-chip" :class="a.physicalScore > a.physicalBaseline ? 'fail-chip' : 'pass-chip'">
                    {{ a.physicalScore }} / {{ a.physicalBaseline }}
                  </span>
                </td>
                <td>
                  <span class="score-chip" :class="a.functionalScore > a.functionalBaseline ? 'fail-chip' : 'pass-chip'">
                    {{ a.functionalScore }} / {{ a.functionalBaseline }}
                  </span>
                </td>
                <td>
                  <span class="score-chip" :class="a.reliabilityScore > a.reliabilityBaseline ? 'fail-chip' : 'pass-chip'">
                    {{ a.reliabilityScore }} / {{ a.reliabilityBaseline }}
                  </span>
                </td>
                <td><span class="status-badge fail-badge">FAIL</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRoute } from 'vue-router'
import { STATION_MAP, LINE_MAP, SEGMENTS } from '../data/mrtData.js'
import { ASSETS_BY_LOCATION, IA_SYSTEMS, OA_SYSTEMS } from '../data/assetData.js'

const route = useRoute()
const locType = computed(() => route.params.locType)
const locId   = computed(() => route.params.locId)

const filters = reactive({ assetType: '', system: '', subSystem: '' })

const locationName = computed(() => {
  if (locType.value === 'station') {
    return STATION_MAP[locId.value]?.name || locId.value
  } else {
    const seg = SEGMENTS.find(s => s.id === locId.value)
    if (!seg) return locId.value
    const from = STATION_MAP[seg.fromId]?.name || seg.fromId
    const to   = STATION_MAP[seg.toId]?.name || seg.toId
    return `${from} → ${to}`
  }
})

const locationLineIds = computed(() => {
  if (locType.value === 'station') {
    return STATION_MAP[locId.value]?.lineIds || []
  } else {
    const seg = SEGMENTS.find(s => s.id === locId.value)
    return seg ? [seg.lineId] : []
  }
})

const allSystems = computed(() => [...IA_SYSTEMS, ...OA_SYSTEMS])

const activeSystems = computed(() => {
  if (filters.assetType === 'IA') return IA_SYSTEMS
  if (filters.assetType === 'OA') return OA_SYSTEMS
  return allSystems.value
})

const availableSubs = computed(() => {
  const sys = allSystems.value.find(s => s.system === filters.system)
  return sys ? sys.subSystems : []
})

function onTypeChange() { filters.system = ''; filters.subSystem = '' }
function onSystemChange() { filters.subSystem = '' }

const allLocationAssets = computed(() => ASSETS_BY_LOCATION[locId.value] || [])

const filteredAssets = computed(() => {
  return allLocationAssets.value.filter(a => {
    if (filters.assetType && a.type !== filters.assetType) return false
    if (filters.system && a.system !== filters.system) return false
    if (filters.subSystem && a.subSystem !== filters.subSystem) return false
    return true
  })
})

const failingAssets = computed(() => filteredAssets.value.filter(a => a.passFail === 'Fail'))
const filteredIA = computed(() => filteredAssets.value.filter(a => a.type === 'IA'))
const filteredOA = computed(() => filteredAssets.value.filter(a => a.type === 'OA'))
const failingIA  = computed(() => failingAssets.value.filter(a => a.type === 'IA'))
const failingOA  = computed(() => failingAssets.value.filter(a => a.type === 'OA'))

const showIA = computed(() => !filters.assetType || filters.assetType === 'IA')
const showOA = computed(() => !filters.assetType || filters.assetType === 'OA')

const failPct = computed(() => {
  if (!filteredAssets.value.length) return 0
  return Math.round(failingAssets.value.length / filteredAssets.value.length * 100)
})
</script>

<style scoped>
.detail-page {
  height: 100%;
  overflow-y: auto;
  background: #0d1b2a;
  padding: 20px 24px;
}

.detail-header {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.back-btn {
  background: none;
  border: 1px solid #2a3a52;
  color: #778da9;
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
}
.back-btn:hover { background: #1b263b; color: #e0e1dd; }

.location-info { flex: 1; }
.location-info h1 { font-size: 20px; font-weight: 700; color: #e0e1dd; margin-bottom: 6px; }
.location-meta { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.loc-type-badge {
  font-size: 11px; padding: 2px 8px; border-radius: 4px;
  background: #2a3a52; color: #778da9;
}
.line-badge {
  font-size: 11px; padding: 2px 8px; border-radius: 4px;
  font-weight: 700; color: #fff;
}

.header-filters { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

.stats-row {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.stat-card {
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 8px;
  padding: 12px 20px;
  min-width: 120px;
}
.fail-card { border-color: #FF4D4F44; }
.pass-card { border-color: #52C41A44; }
.stat-val { font-size: 28px; font-weight: 700; color: #e0e1dd; }
.stat-lbl { font-size: 12px; color: #778da9; }
.fail-text { color: #FF4D4F !important; }
.pass-text { color: #52C41A !important; }

.fail-bar-wrap { display: flex; flex-direction: column; gap: 4px; min-width: 140px; padding: 4px 0; }
.fail-bar { height: 8px; background: #52C41A33; border-radius: 4px; overflow: hidden; }
.fail-bar-fill { height: 100%; background: #FF4D4F; border-radius: 4px; }
.fail-pct { font-size: 12px; color: #778da9; }

.assets-sections { display: flex; flex-direction: column; gap: 20px; }

.asset-section {
  background: #1b263b;
  border: 1px solid #2a3a52;
  border-radius: 10px;
  padding: 16px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 700;
  color: #e0e1dd;
  margin-bottom: 14px;
}

.type-badge {
  font-size: 12px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
}
.ia-badge { background: #1a3a4a; color: #0099aa; border: 1px solid #0099aa44; }
.oa-badge { background: #2a1a3a; color: #9d5b25; border: 1px solid #9d5b2544; }

.count-badge {
  font-size: 12px;
  font-weight: 400;
  color: #778da9;
  margin-left: auto;
}

.all-pass {
  font-size: 13px;
  color: #52C41A;
  padding: 12px;
  text-align: center;
}

.asset-table-wrap { overflow-x: auto; }

.asset-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.asset-table th {
  text-align: left;
  padding: 8px 10px;
  color: #778da9;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  border-bottom: 1px solid #2a3a52;
  white-space: nowrap;
}
.asset-table td {
  padding: 10px;
  border-bottom: 1px solid #1b263b;
  color: #e0e1dd;
  vertical-align: middle;
}
.asset-table tr:hover td { background: #2a3a52; }

.asset-name-cell { display: flex; flex-direction: column; gap: 2px; }
.asset-id { font-size: 10px; color: #778da9; }
.asset-nm { font-size: 13px; font-weight: 600; }

.desc-cell { font-size: 12px; color: #778da9; max-width: 180px; }

.score-chip {
  display: inline-block;
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 4px;
  white-space: nowrap;
}
.fail-chip { background: #FF4D4F22; color: #FF4D4F; border: 1px solid #FF4D4F44; }
.pass-chip { background: #52C41A22; color: #52C41A; border: 1px solid #52C41A44; }

.status-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 4px;
  text-transform: uppercase;
}
.fail-badge { background: #FF4D4F22; color: #FF4D4F; border: 1px solid #FF4D4F44; }
</style>
