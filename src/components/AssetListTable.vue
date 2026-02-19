<script setup>
import { VideoPlay } from '@element-plus/icons-vue'

defineProps({
    assets: {
        type: Array,
        required: true
    }
})

const emit = defineEmits(['row-click', 'selection-change'])

const handleRowClick = (row) => {
    emit('row-click', row)
}

const handleSelectionChange = (val) => {
    emit('selection-change', val)
}

const getStatusType = (status) => {
    if (status === 'Severe Overdue') return 'danger'
    if (status === 'Minor Overdue') return 'warning'
    return 'success'
}

const getPassFailColor = (val) => {
    return val === 'Fail' ? '#ef4444' : '#10b981'
}

// Check if score > baseline (Fail condition)
const isScoreFail = (score, baseline) => {
    return parseFloat(score) > parseFloat(baseline)
}

// Get style for cell
const getScoreStyle = (score, baseline) => {
    if (isScoreFail(score, baseline)) {
        return { color: '#ef4444', fontWeight: 'bold' }
    }
    return {}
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
        <el-table-column label="" width="40">
        <template #default>
            <el-icon><VideoPlay /></el-icon>
        </template>
        </el-table-column>
        <el-table-column prop="name" label="Asset ID" sortable min-width="180" show-overflow-tooltip>
            <template #default="scope">
                <div class="asset-name-cell">
                    <span class="id">{{ scope.row.id }}</span>
                    <span class="name">{{ scope.row.name }}</span>
                </div>
            </template>
        </el-table-column>
        <el-table-column prop="location" label="Location" width="90" align="center">
            <!-- Mock Location -->
            <template #default>GBD</template>
        </el-table-column>
        <el-table-column prop="systemId" label="System" width="100" show-overflow-tooltip>
             <template #default="scope">
                 {{ scope.row.name.split(' ')[0] }}
             </template>
        </el-table-column>
        <el-table-column prop="subSystem" label="SubSys" width="90" show-overflow-tooltip />
        <el-table-column prop="commissionDate" label="Comm. Date" width="100" sortable />
        <el-table-column label="Life" width="60" align="center">
            <template #default="scope">{{ scope.row.usefulLife }}</template>
        </el-table-column>
        <el-table-column prop="criticality" label="Crit" width="60" align="center">
                <template #default="scope">
                    <span :style="{ color: scope.row.criticality === 'High' ? 'red' : 'inherit', fontWeight: scope.row.criticality === 'High' ? 'bold' : 'normal' }">
                        {{ scope.row.criticality ? scope.row.criticality.charAt(0) : '' }}
                    </span>
                </template>
        </el-table-column>
        
        <!-- Score Columns: Score / Base -->
        <el-table-column label="FCA" width="70" align="center">
            <template #default="scope">
                <div class="score-cell">
                    <span :style="getScoreStyle(scope.row.fcaScore, scope.row.fcaBaseline)">{{ scope.row.fcaScore }}</span>
                    <span class="base-text">/ {{ scope.row.fcaBaseline }}</span>
                </div>
            </template>
        </el-table-column>
        <el-table-column label="PCA" width="70" align="center">
             <template #default="scope">
                <div class="score-cell">
                    <span :style="getScoreStyle(scope.row.pcaScore, scope.row.pcaBaseline)">{{ scope.row.pcaScore }}</span>
                    <span class="base-text">/ {{ scope.row.pcaBaseline }}</span>
                </div>
            </template>
        </el-table-column>
        <el-table-column label="RRA" width="70" align="center">
             <template #default="scope">
                <div class="score-cell">
                    <span :style="getScoreStyle(scope.row.rraScore, scope.row.rraBaseline)">{{ scope.row.rraScore }}</span>
                    <span class="base-text">/ {{ scope.row.rraBaseline }}</span>
                </div>
            </template>
        </el-table-column>

        <el-table-column prop="passFail" label="ACA Result" width="100" sortable align="center">
            <template #default="scope">
                <span :style="{ color: getPassFailColor(scope.row.passFail), fontWeight: 'bold' }">
                    {{ scope.row.passFail }}
                </span>
            </template>
        </el-table-column>

        <el-table-column label="Defect Status" width="110" align="center">
             <template #default="scope">
                <span :style="{ color: scope.row.rectificationStatus === 'Fail' ? '#ef4444' : '#10b981', fontWeight: 'bold' }">
                    {{ scope.row.rectificationStatus }}
                </span>
            </template>
        </el-table-column>
        
        <el-table-column prop="rectificationDate" label="Rect. Date" width="100" align="center" />

        <el-table-column prop="reviewStatus" label="Review" width="90" align="center">
            <template #default="scope">
                <el-tag v-if="scope.row.reviewStatus" :type="scope.row.reviewStatus === 'Pending' ? 'warning' : 'success'" size="small" variant="light" effect="plain" style="border: none; font-weight: 500;">
                    {{ scope.row.reviewStatus === 'Pending' ? 'Pending' : 'Done' }}
                </el-tag>
            </template>
        </el-table-column>
    </el-table>
</template>

<style scoped>
/* Copied styles from LineDetailPage */
:deep(.el-table) {
    --el-table-header-bg-color: #f5f7fa;
    --el-table-row-hover-bg-color: #e6f7ff;
    color: #333;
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
.score-cell {
    display: flex;
    justify-content: center;
    align-items: baseline;
    gap: 2px;
}
.base-text {
    font-size: 0.75rem;
    color: #94a3b8;
}
</style>
