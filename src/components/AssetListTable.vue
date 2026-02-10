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
    >
        <el-table-column type="selection" width="40" />
        <el-table-column label="" width="40">
        <template #default>
            <el-icon><VideoPlay /></el-icon>
        </template>
        </el-table-column>
        <el-table-column prop="name" label="Asset" sortable min-width="140">
            <template #default="scope">
                <div class="asset-name-cell">
                    <span class="name">{{ scope.row.name }}</span>
                    <span class="id">{{ scope.row.id }}</span>
                </div>
            </template>
        </el-table-column>
        <el-table-column prop="systemId" label="System" width="100" show-overflow-tooltip>
             <template #default="scope">
                 {{ scope.row.name.split(' ')[0] }}
             </template>
        </el-table-column>
        <el-table-column prop="subSystem" label="SubSys" width="90" show-overflow-tooltip />
        <el-table-column prop="commissionDate" label="Comm. Date" width="100" sortable />
        <el-table-column label="Useful Life" width="80">
            <template #default="scope">{{ scope.row.usefulLife }} Years</template>
        </el-table-column>
        <el-table-column prop="baseline" label="Base" width="60" align="center" />
        <el-table-column prop="criticality" label="Crit" width="60">
                <template #default="scope">
                    <span :style="{ color: scope.row.criticality === 'High' ? 'red' : 'inherit', fontWeight: scope.row.criticality === 'High' ? 'bold' : 'normal' }">
                        {{ scope.row.criticality ? scope.row.criticality.charAt(0) : '' }}
                    </span>
                </template>
        </el-table-column>
        <!-- For FCA, PCA, RRA, ACA: Highlight RED if Value > Baseline -->
        <el-table-column prop="fcaScore" label="FCA" sortable width="55">
            <template #default="scope">
                <span :style="getScoreStyle(scope.row.fcaScore, scope.row.fcaBaseline)">{{ scope.row.fcaScore }}</span>
            </template>
        </el-table-column>
        <el-table-column prop="pcaScore" label="PCA" sortable width="55">
            <template #default="scope">
                <span :style="getScoreStyle(scope.row.pcaScore, scope.row.pcaBaseline)">{{ scope.row.pcaScore }}</span>
            </template>
        </el-table-column>
        <el-table-column prop="rraScore" label="RRA" sortable width="55">
            <template #default="scope">
                <span :style="getScoreStyle(scope.row.rraScore, scope.row.rraBaseline)">{{ scope.row.rraScore }}</span>
            </template>
        </el-table-column>
        <el-table-column prop="acaScore" label="ACA" sortable width="70">
            <template #default="scope">
                <span :style="getScoreStyle(scope.row.acaScore, scope.row.baseline)">
                    <strong>{{ scope.row.acaScore }}</strong>
                </span>
            </template>
        </el-table-column>
        <el-table-column prop="passFail" label="Val." width="70" sortable align="center">
            <template #default="scope">
                <span :style="{ color: getPassFailColor(scope.row.passFail), fontWeight: 'bold' }">
                    {{ scope.row.passFail }}
                </span>
            </template>
        </el-table-column>
        <el-table-column prop="status" label="Stat" sortable width="130">
            <template #default="scope">
                <el-tag :type="getStatusType(scope.row.status)" effect="dark" size="small">
                    {{ scope.row.status }}
                </el-tag>
            </template>
        </el-table-column>
        <el-table-column prop="reviewStatus" label="Review" width="90">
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
</style>
