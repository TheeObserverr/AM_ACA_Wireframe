<script setup>
import { computed } from 'vue'
import { VideoPlay } from '@element-plus/icons-vue'

const props = defineProps({
    assets: {
        type: Array,
        required: true
    }
})

const emit = defineEmits(['row-click', 'selection-change'])

const handleRowClick = (row) => emit('row-click', row)
const handleSelectionChange = (val) => emit('selection-change', val)

// Derive unique filter values from the current asset list
const typeFilters        = computed(() => [...new Set(props.assets.map(a => a.assetType))].map(v => ({ text: v, value: v })))
const systemFilters      = computed(() => [...new Set(props.assets.map(a => a.name.split(' ')[0]))].map(v => ({ text: v, value: v })))
const subSysFilters      = computed(() => [...new Set(props.assets.map(a => a.subSystem).filter(Boolean))].sort().map(v => ({ text: v, value: v })))
const critFilters        = computed(() => [...new Set(props.assets.map(a => a.criticality).filter(Boolean))].map(v => ({ text: v, value: v })))
const acaFilters         = computed(() => [...new Set(props.assets.map(a => a.passFail).filter(Boolean))].map(v => ({ text: v, value: v })))
const defectFilters      = computed(() => [...new Set(props.assets.map(a => a.rectificationStatus).filter(Boolean))].map(v => ({ text: v, value: v })))
const statusFilters      = computed(() => [...new Set(props.assets.map(a => a.status).filter(Boolean))].map(v => ({ text: v, value: v })))

const filterMethod = (key) => (value, row) => row[key] === value
const filterByFirst = (value, row) => row.name.split(' ')[0] === value

const getPassFailColor = (val) => val === 'Fail' ? '#ef4444' : '#10b981'
const isScoreFail = (score, baseline) => parseFloat(score) > parseFloat(baseline)
const getScoreStyle = (score, baseline) => isScoreFail(score, baseline) ? { color: '#ef4444', fontWeight: 'bold' } : {}

const statusColor = (s) => {
    if (s === 'Severe Overdue') return '#ef4444'
    if (s === 'Minor Overdue') return '#f59e0b'
    return '#10b981'
}
</script>

<template>
    <el-table
        :data="assets"
        height="100%"
        style="width: 100%;"
        :row-class-name="'asset-row'"
        @row-click="handleRowClick"
        @selection-change="handleSelectionChange"
        @cell-mouse-enter="(row) => $emit('row-hover', row)"
        @cell-mouse-leave="() => $emit('row-hover', null)"
    >
        <el-table-column type="selection" width="40" />

        <el-table-column label="" width="36">
            <template #default>
                <el-icon><VideoPlay /></el-icon>
            </template>
        </el-table-column>

        <!-- Type (IA / OA) -->
        <el-table-column
            label="Type" width="56" align="center"
            :filters="typeFilters"
            :filter-method="filterMethod('assetType')"
        >
            <template #default="scope">
                <span :class="['type-badge', scope.row.assetType === 'IA' ? 'ia' : 'oa']">
                    {{ scope.row.assetType }}
                </span>
            </template>
        </el-table-column>

        <!-- Asset ID -->
        <el-table-column prop="name" label="Asset ID" sortable min-width="170" show-overflow-tooltip>
            <template #default="scope">
                <div class="asset-name-cell">
                    <span class="id">{{ scope.row.id }}</span>
                    <span class="name">{{ scope.row.name }}</span>
                </div>
            </template>
        </el-table-column>

        <!-- Location -->
        <el-table-column prop="location" label="Location" width="82" align="center" show-overflow-tooltip>
            <template #default><span style="color:#94a3b8">GBD</span></template>
        </el-table-column>

        <!-- System -->
        <el-table-column
            prop="systemId" label="System" width="100" show-overflow-tooltip
            :filters="systemFilters"
            :filter-method="filterByFirst"
        >
            <template #default="scope">{{ scope.row.name.split(' ')[0] }}</template>
        </el-table-column>

        <!-- Sub-System -->
        <el-table-column
            prop="subSystem" label="SubSys" width="90" show-overflow-tooltip
            :filters="subSysFilters"
            :filter-method="filterMethod('subSystem')"
        />

        <!-- Criticality -->
        <el-table-column
            prop="criticality" label="Crit" width="56" align="center"
            :filters="critFilters"
            :filter-method="filterMethod('criticality')"
        >
            <template #default="scope">
                <span :style="{ color: scope.row.criticality === 'High' ? '#ef4444' : 'inherit', fontWeight: scope.row.criticality === 'High' ? 'bold' : 'normal' }">
                    {{ scope.row.criticality?.charAt(0) }}
                </span>
            </template>
        </el-table-column>

        <!-- Commissioned Date -->
        <el-table-column prop="commissionDate" label="Comm. Date" width="100" sortable />

        <!-- Age -->
        <el-table-column prop="age" label="Age (yr)" width="76" align="center" sortable />

        <!-- Useful Life -->
        <el-table-column label="Life (yr)" width="72" align="center">
            <template #default="scope">{{ scope.row.usefulLife }}</template>
        </el-table-column>

        <!-- Audit Interval -->
        <el-table-column prop="auditInterval" label="Audit (yr)" width="80" align="center" sortable />

        <!-- Maintenance Status -->
        <el-table-column
            label="Maint. Status" width="120" align="center"
            :filters="statusFilters"
            :filter-method="filterMethod('status')"
        >
            <template #default="scope">
                <span :style="{ color: statusColor(scope.row.status), fontWeight: 600, fontSize: '0.7rem' }">
                    {{ scope.row.status }}
                </span>
            </template>
        </el-table-column>

        <!-- Score Columns -->
        <el-table-column label="Physical (PCA)" width="108" align="center">
            <template #default="scope">
                <div class="score-cell">
                    <span :style="getScoreStyle(scope.row.pcaScore, scope.row.pcaBaseline)">{{ scope.row.pcaScore }}</span>
                    <span class="base-text">/ {{ scope.row.pcaBaseline }}</span>
                </div>
            </template>
        </el-table-column>

        <el-table-column label="Functional (FCA)" width="116" align="center">
            <template #default="scope">
                <div class="score-cell" v-if="scope.row.fcaScore !== null">
                    <span :style="getScoreStyle(scope.row.fcaScore, scope.row.fcaBaseline)">{{ scope.row.fcaScore }}</span>
                    <span class="base-text">/ {{ scope.row.fcaBaseline }}</span>
                </div>
                <span v-else class="na-text">IA — N/A</span>
            </template>
        </el-table-column>

        <el-table-column label="Reliability (RRA)" width="116" align="center">
            <template #default="scope">
                <div class="score-cell">
                    <span :style="getScoreStyle(scope.row.rraScore, scope.row.rraBaseline)">{{ scope.row.rraScore }}</span>
                    <span class="base-text">/ {{ scope.row.rraBaseline }}</span>
                </div>
            </template>
        </el-table-column>

        <!-- ACA Result -->
        <el-table-column
            prop="passFail" label="ACA Result" width="100" sortable align="center"
            :filters="acaFilters"
            :filter-method="filterMethod('passFail')"
        >
            <template #default="scope">
                <span :style="{ color: getPassFailColor(scope.row.passFail), fontWeight: 'bold' }">
                    {{ scope.row.passFail }}
                </span>
            </template>
        </el-table-column>

        <!-- Defect Status -->
        <el-table-column
            label="Defect Status" width="112" align="center"
            :filters="defectFilters"
            :filter-method="filterMethod('rectificationStatus')"
        >
            <template #default="scope">
                <span :style="{ color: scope.row.rectificationStatus === 'Fail' ? '#ef4444' : '#10b981', fontWeight: 'bold' }">
                    {{ scope.row.rectificationStatus }}
                </span>
            </template>
        </el-table-column>

        <el-table-column prop="rectificationDate" label="Rect. Date" width="100" align="center" />

        <!-- Review -->
        <el-table-column prop="reviewStatus" label="Review" width="90" align="center">
            <template #default="scope">
                <el-tag v-if="scope.row.reviewStatus"
                    :type="scope.row.reviewStatus === 'Pending' ? 'warning' : 'success'"
                    size="small" variant="light" effect="plain"
                    style="border: none; font-weight: 500;"
                >
                    {{ scope.row.reviewStatus === 'Pending' ? 'Pending' : 'Done' }}
                </el-tag>
            </template>
        </el-table-column>
    </el-table>
</template>

<style scoped>
:deep(.el-table) {
    --el-table-header-bg-color: #f5f7fa;
    --el-table-row-hover-bg-color: #e6f7ff;
    color: #333;
}
:deep(.el-table .el-table__column-filter-trigger) {
    margin-left: 2px;
}

.asset-name-cell {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
}
.asset-name-cell .id {
    font-size: 0.72rem;
    color: #999;
}
.score-cell {
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: 2px;
}
.base-text {
    font-size: 0.73rem;
    color: #94a3b8;
}
.na-text {
    font-size: 0.7rem;
    color: #94a3b8;
    font-style: italic;
}
.type-badge {
    font-size: 0.62rem;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 3px;
    white-space: nowrap;
}
.type-badge.ia { background: #ede9fe; color: #6d28d9; }
.type-badge.oa { background: #ccfbf1; color: #0d9488; }
</style>
