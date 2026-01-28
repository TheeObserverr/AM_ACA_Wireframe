<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { MOCK_ASSETS } from '../data/mockData'
import { Search, VideoPlay, UploadFilled } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const searchQuery = ref('')
const sortProp = ref('')
const sortOrder = ref('')

// Drawer State
const showDrawer = ref(false)
const selectedAsset = ref(null)

// Form State (matching InstructionPage)
const form = ref({
    defects: '',
    causedBy: '',
    impact: '',
    rectification: '',
    duration: '',
})

const filteredAssets = computed(() => {
    // Filter by ACA Score > 6 first
    let result = MOCK_ASSETS.filter(a => a.acaScore > 6)
    
    if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase()
        result = result.filter(a => 
            a.name.toLowerCase().includes(query) || 
            a.id.toLowerCase().includes(query) ||
            a.systemId.toLowerCase().includes(query)
        )
    }
    return result
})

const handleSortChange = ({ prop, order }) => {
    sortProp.value = prop
    sortOrder.value = order
}

const getStatusColor = (status) => {
    if (status === 'Critical') return '#ef4444'
    if (status === 'Warning') return '#f59e0b'
    return '#52c41a' // On Track
}

const getReviewStatusColor = (status) => {
    if (status === 'Pending') return '#ff4d4f'
    if (status === 'Complete' || status === 'Done') return '#52c41a'
    return '#999'
}

const handleRowClick = (row) => {
    selectedAsset.value = row
    showDrawer.value = true
    // Reset form
    form.value = {
        defects: '',
        causedBy: '',
        impact: '',
        rectification: '',
        duration: '',
    }
}

const handleSubmit = () => {
    // In a real app, this would submit to API
    console.log('Form Submitted for', selectedAsset.value?.id, form.value)
    ElMessage.success('Instruction Details Submitted Successfully')
    showDrawer.value = false
}
</script>

<template>
<div class="page-container">
    <div class="page-header">
        <h1>SBST Instructions View</h1>
    </div>
    <div class="content-wrapper">
        <div class="header">
            <h2>Asset List</h2>
            <div class="search-wrapper">
                <el-input 
                    v-model="searchQuery" 
                    placeholder="Search name, ID, or system..." 
                    prefix-icon="Search"
                    class="search-input"
                />
            </div>
        </div>

        <div class="table-container">
            <el-table 
                :data="filteredAssets" 
                style="width: 100%" 
                @row-click="handleRowClick"
                @sort-change="handleSortChange"
                :default-sort="{ prop: 'acaScore', order: 'descending' }"
                highlight-current-row
                class="clickable-rows"
            >
                 <el-table-column label="" width="50">
                    <template #default>
                        <el-icon><VideoPlay /></el-icon>
                    </template>
                </el-table-column>

                <el-table-column label="Asset Name" prop="name" min-width="200" sortable>
                    <template #default="{ row }">
                        <div class="cell-content">
                            <span class="main-text">{{ row.name }}</span>
                            <span class="sub-text">{{ row.id }}</span>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="System" prop="systemId" min-width="150" sortable>
                    <template #default="{ row }">
                        <div class="cell-content">
                            <span class="main-text">{{ row.systemId }}</span>
                            <span class="sub-text">{{ row.subSystem }}</span>
                        </div>
                    </template>
                </el-table-column>

                <el-table-column label="Commissioned" prop="commissionDate" width="140" sortable />

                <el-table-column label="Age (Yrs)" prop="age" width="100" sortable align="center" />
                
                <el-table-column label="FCA" prop="fcaScore" width="70" sortable align="center" />
                <el-table-column label="PCA" prop="pcaScore" width="70" sortable align="center" />
                <el-table-column label="RRA" prop="rraScore" width="70" sortable align="center" />

                <el-table-column label="ACA Score" prop="acaScore" width="120" sortable align="center">
                    <template #default="{ row }">
                        <span style="font-weight: bold">{{ row.acaScore }}</span>
                    </template>
                </el-table-column>

                 <el-table-column label="Baseline" prop="baseline" width="110" sortable align="center" />

                <el-table-column label="Status" prop="status" width="120" sortable align="center">
                    <template #default="{ row }">
                        <span class="status-badge" :style="{ color: '#fff', background: getStatusColor(row.status) }">
                            {{ row.status }}
                        </span>
                    </template>
                </el-table-column>

                <el-table-column label="Review" prop="reviewStatus" width="120" align="center">
                    <template #default="{ row }">
                         <span :style="{ color: getReviewStatusColor(row.reviewStatus), fontWeight: 'bold' }">
                            {{ row.reviewStatus || '' }}
                         </span>
                    </template>
                </el-table-column>

            </el-table>
        </div>
    </div>

    <!-- Details Drawer -->
    <el-drawer
        v-model="showDrawer"
        :title="selectedAsset ? selectedAsset.name : 'Instruction Details'"
        direction="rtl"
        size="600px"
        :destroy-on-close="true"
    >
        <template #default>
            <div class="drawer-content" v-if="selectedAsset">
                <!-- Asset Summary Card -->
                <div class="asset-info-card">
                    <div class="info-row">
                        <span class="label">Asset ID:</span>
                        <span class="val">{{ selectedAsset.id }}</span>
                    </div>
                    <div class="info-row">
                        <span class="label">System:</span>
                        <span class="val">{{ selectedAsset.systemId }} / {{ selectedAsset.subSystem }}</span>
                    </div>
                     <div class="info-row">
                        <span class="label">Condition:</span>
                        <span class="val" :style="{ color: getStatusColor(selectedAsset.status), fontWeight: 'bold' }">
                            ACA {{ selectedAsset.acaScore }} ({{ selectedAsset.status }})
                        </span>
                    </div>
                </div>

                <div class="form-section">
                    <h3>Defect Details</h3>
                    <el-form label-position="top" :model="form" class="instruction-form">
                        <el-form-item label="Description of Defects">
                            <el-input 
                                v-model="form.defects" 
                                type="textarea" 
                                rows="4" 
                                placeholder="Describe the defect in detail..." 
                            />
                        </el-form-item>
                        
                        <div class="form-grid">
                            <el-form-item label="Caused By">
                                <el-select v-model="form.causedBy" placeholder="Select Cause" style="width: 100%">
                                    <el-option label="Wear and Tear" value="wear" />
                                    <el-option label="Vandalism" value="vandalism" />
                                    <el-option label="Accidental Damage" value="accidental" />
                                    <el-option label="Environmental Issue" value="environmental" />
                                </el-select>
                            </el-form-item>
                             <el-form-item label="Potential Impact">
                                <el-input v-model="form.impact" placeholder="e.g. Service Delay" />
                            </el-form-item>
                        </div>

                        <el-form-item label="Recommended Rectification">
                            <el-input v-model="form.rectification" placeholder="Proposed solution..." />
                        </el-form-item>

                        <div class="form-grid">
                             <el-form-item label="Estimated Duration">
                                <el-input v-model="form.duration" placeholder="e.g. 2 days" />
                            </el-form-item>
                             <el-form-item label="Evidence">
                                 <el-button icon="UploadFilled" class="upload-btn">Upload Photo</el-button>
                            </el-form-item>
                        </div>
                    </el-form>
                </div>
            </div>
        </template>
        <template #footer>
            <div class="drawer-footer">
                <el-button @click="showDrawer = false">Cancel</el-button>
                <el-button type="primary" color="#faad14" @click="handleSubmit">Submit Instruction</el-button>
            </div>
        </template>
    </el-drawer>
</div>
</template>

<style scoped>
.page-container {
    padding: 0;
    height: 100%;
    background-color: #0b1c31; /* Dark blue background from image */
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.page-header {
    padding: 24px;
    background: transparent;
}
.page-header h1 {
    margin: 0;
    color: #fff;
    font-size: 1.8rem;
    font-weight: 500;
}

.content-wrapper {
    background: #fff;
    border-radius: 8px;
    margin: 0 24px 24px 24px;
    padding: 24px;
    flex: 1;
    display: flex;
    flex-direction: column;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    overflow: hidden;
}

.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
}
.header h2 {
    margin: 0;
    color: #333;
    font-size: 1.5rem;
}

.search-input {
    width: 300px;
    border-radius: 20px;
}
:deep(.el-input__wrapper) {
    border-radius: 20px;
}

.table-container {
    flex: 1;
    overflow: auto;
}

.cell-content {
    display: flex;
    flex-direction: column;
    line-height: 1.3;
}
.main-text { font-weight: 500; color: #333; }
.sub-text { font-size: 12px; color: #888; }

.status-badge {
    background: transparent !important;
    padding: 4px 12px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: bold;
}

/* Cursor pointer on rows */
:deep(.clickable-rows tbody tr) {
    cursor: pointer;
}

/* Drawer Styles */
.asset-info-card {
    background: #f5f7fa;
    padding: 16px;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
    margin-bottom: 24px;
}
.info-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 8px;
    font-size: 14px;
}
.info-row:last-child { margin-bottom: 0; }
.info-row .label { color: #606266; }
.info-row .val { color: #303133; font-weight: 500; }

.form-section h3 {
    margin-top: 0;
    margin-bottom: 20px;
    font-weight: 600;
    color: #303133;
    border-left: 4px solid #faad14;
    padding-left: 12px;
}

.form-grid {
    display: flex;
    gap: 16px;
}
.form-grid .el-form-item {
    flex: 1;
}
.upload-btn {
    width: 100%;
    border: 1px dashed #dcdfe6;
}

.drawer-footer {
    display: flex;
    justify-content: flex-end;
}
</style>
