<script setup>
import { ref, computed, inject } from 'vue'
import { MOCK_WORK_ORDERS, LINES, SYSTEMS } from '../data/mockData'
import { Search, Document, Warning, CircleCheck, Download, MoreFilled, List, Filter } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const searchQuery = ref('')
const filterLine = ref('')
const filterSystem = ref('')
const filterSubSystem = ref('')
const filterFrequency = ref('')
const filterStatus = ref('')
const filterRemarks = ref('')
const filterOverdue = ref('') // New filter
const filterTimeframe = ref('1 Year') // New timeframe filter

const timeframeOptions = [
    { label: '6 Months', value: '6 Months', days: 182 },
    { label: '1 Year', value: '1 Year', days: 365 },
    { label: '2 Years', value: '2 Years', days: 730 },
    { label: '3 Years', value: '3 Years', days: 1095 },
    { label: '4 Years', value: '4 Years', days: 1460 },
    { label: '5 Years', value: '5 Years', days: 1825 },
    { label: '10 Years', value: '10 Years', days: 3650 }
]

const selectedDate = inject('globalDate', ref(new Date())) // Inject global date

const showSubmitDialog = ref(false)
const selectedRows = ref([])
const submitForm = ref({
    description: '',
    email: []
})

const emailOptions = [
    { value: 'manager@example.com', label: 'Manager' },
    { value: 'planning@example.com', label: 'Planning Dept' },
    { value: 'technician@example.com', label: 'Lead Technician' }
]

const handleSelectionChange = (val) => {
    selectedRows.value = val
}

const openSubmitDialog = () => {
    if (selectedRows.value.length === 0) {
        ElMessage.warning('Please select at least one work order to submit.')
        return
    }
    showSubmitDialog.value = true
}

const performSubmit = () => {
    if (!submitForm.value.description) {
         ElMessage.error('Please enter a description')
         return
    }
    if (!submitForm.value.email || submitForm.value.email.length === 0) {
         ElMessage.error('Please select at least one email')
         return
    }
    // Simulate submission
    console.log('Submitting', selectedRows.value.length, 'orders', submitForm.value)
    ElMessage.success(`Successfully submitted ${selectedRows.value.length} work orders.`)
    showSubmitDialog.value = false
    submitForm.value = { description: '', email: [] }
}


const frequencyOptions = computed(() => {
    const freqs = new Set(MOCK_WORK_ORDERS.map(wo => wo.frequency))
    // Add requested Yearly options
    const yearly = Array.from({length: 10}, (_, i) => `${i + 1} Year`)
    yearly.forEach(y => freqs.add(y))
    return Array.from(freqs)
})

const subSystemOptions = computed(() => {
    if (!filterSystem.value) return []
    const system = SYSTEMS.find(s => s.id === filterSystem.value)
    return system ? system.subs : []
})

const filteredOrders = computed(() => {
    return MOCK_WORK_ORDERS.filter(wo => {
        if (filterLine.value) {
             const lineObj = LINES.find(l => l.id === filterLine.value)
             if (lineObj && wo.line !== lineObj.name) return false
        }
        
        if (filterSystem.value) {
            const sysObj = SYSTEMS.find(s => s.id === filterSystem.value)
             if (sysObj && wo.system !== sysObj.name) return false
        }

        if (filterSubSystem.value && wo.subSystem !== filterSubSystem.value) return false

        if (filterFrequency.value && wo.frequency !== filterFrequency.value) return false

        if (filterStatus.value && wo.status !== filterStatus.value) return false

        if (filterRemarks.value) {
             const hasRem = wo.remarks && wo.remarks.trim() !== ''
             if (filterRemarks.value === 'Empty' && hasRem) return false
             if (filterRemarks.value === 'Filled' && !hasRem) return false
        }
        
        if (searchQuery.value) {
            const q = searchQuery.value.toLowerCase()
            return wo.assetName.toLowerCase().includes(q) || wo.id.toLowerCase().includes(q)
        }
        return true
    }).map(wo => {
        const val = parseFloat(wo.overdue)
        let dynamicStatus = 'On Track'
        if (val > 25) dynamicStatus = 'Severe Overdue'
        else if (val > 0) dynamicStatus = 'Minor Overdue'
        else dynamicStatus = 'On Track'

        // Calculate Days Overdue
        // Format: MM/DD/YYYY
        // Frequency: "30 Days" -> 30
        const lastMaint = new Date(wo.lastMaint)
        let freqDays = 30
        if (wo.frequency.toLowerCase().includes('year')) {
            freqDays = (parseInt(wo.frequency) || 1) * 365
        } else {
            freqDays = parseInt(wo.frequency) || 30
        }
        
        // Calculate 25% Threshold
        const thresholdDays = Math.round(freqDays * 0.25)

        const nextDue = new Date(lastMaint.getTime() + freqDays * 24 * 60 * 60 * 1000)
        
        const refDate = selectedDate.value || new Date()
        const diffTime = refDate - nextDue
        const daysOverdue = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) 
        
        // Calculate Expected vs Missed Maintenance
        const timeObj = timeframeOptions.find(t => t.value === filterTimeframe.value) || timeframeOptions[1]
        const timeframeDays = timeObj.days
        const expected = Math.floor(timeframeDays / freqDays)
        
        // Generate a deterministic "missed" count based on ID string
        let baseMissed = 0
        if (expected > 0) {
            const hash = wo.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
            baseMissed = hash % (expected + 1) // 0 to expected
            
            // Adjust to be realistic: Most are on track
            if (dynamicStatus === 'On Track') {
                baseMissed = Math.min(baseMissed, Math.floor(expected * 0.1)) // Max 10% missed
            } else if (dynamicStatus === 'Minor Overdue') {
                baseMissed = Math.max(1, Math.min(baseMissed, Math.floor(expected * 0.3))) // At least 1, max 30% missed
            } else {
                baseMissed = Math.max(1, Math.min(baseMissed, Math.floor(expected * 0.8))) // At least 1, max 80% missed
            }
            if (baseMissed > expected) baseMissed = expected
        }
        
        const completed = expected - baseMissed

        return { 
             ...wo, 
             status: dynamicStatus, 
             daysOverdue: daysOverdue, 
             thresholdDays: thresholdDays,
             expected: expected,
             missed: baseMissed,
             completed: completed
        }
    }).filter(wo => {
        // Post-calculation filters (Overdue Days)
        if (filterOverdue.value === '> 3 Months') {
            return wo.daysOverdue > 90
        }
        return true
    })
})


const kpiCounts = computed(() => {
    const counts = { total: 0, critical: 0, warning: 0, notice: 0, onTrack: 0 }
    counts.total = MOCK_WORK_ORDERS.length
    
    MOCK_WORK_ORDERS.forEach(wo => {
        const val = parseFloat(wo.overdue)
        if (val > 25) counts.critical++
        else if (val > 0) counts.warning++
        else counts.onTrack++
    })
    return counts
})

const getStatusColor = (status) => {
    switch (status) {
        case 'Severe Overdue': return '#ef4444' // Red-500
        case 'Minor Overdue': return '#f59e0b' // Amber-500
        case 'On Track': return '#10b981' // Emerald-500
        default: return '#9ca3af'
    }
}

const sortFrequency = (a, b) => {
    const getDays = (str) => parseInt(str) || 0
    return getDays(a.frequency) - getDays(b.frequency)
}

const sortDate = (a, b) => {
    return new Date(a.lastMaint) - new Date(b.lastMaint)
}

const sortAdherence = (a, b) => {
    // Sort by compliance ratio: completed / expected
    const ratioA = a.expected > 0 ? (a.completed / a.expected) : 1;
    const ratioB = b.expected > 0 ? (b.completed / b.expected) : 1;
    return ratioA - ratioB;
}
</script>

<template>
  <div class="wo-page">
      <!-- Header -->
      <div class="page-header">
          <div>
              <h1 class="page-title">Work Order Tracking</h1>
              <p class="page-subtitle">Monitor maintenance schedules and optimize asset uptime.</p>
          </div>
          <el-button type="primary" class="export-btn" @click="openSubmitDialog" :disabled="selectedRows.length === 0">
              Submit Selected
          </el-button>
      </div>

      <!-- KPI Cards -->
      <div class="kpi-grid">
           <div class="kpi-card">
              <div class="kpi-header">
                  <span>TOTAL WO</span>
                  <div class="icon-box blue"><el-icon><Document /></el-icon></div>
              </div>
              <div class="kpi-val">{{ kpiCounts.total }}</div>
              <div class="kpi-sub">All Active Orders</div>
          </div>
          <div class="kpi-card">
              <div class="kpi-header">
                  <span>SEVERE OVERDUE</span>
                  <div class="icon-box red"><el-icon><Warning /></el-icon></div>
              </div>
              <div class="kpi-val">{{ kpiCounts.critical }}</div>
              <div class="kpi-sub">> 25% Overdue</div>
          </div>
          <div class="kpi-card">
              <div class="kpi-header">
                  <span>MINOR OVERDUE</span>
                  <div class="icon-box amber"><el-icon><Warning /></el-icon></div>
              </div>
              <div class="kpi-val">{{ kpiCounts.warning }}</div>
              <div class="kpi-sub">0-25% Overdue</div>
          </div>


          <div class="kpi-card">
              <div class="kpi-header">
                  <span>ON TRACK</span>
                  <div class="icon-box green"><el-icon><CircleCheck /></el-icon></div>
              </div>
              <div class="kpi-val">{{ kpiCounts.onTrack }}</div>
              <div class="kpi-sub">< 0% Overdue</div>
          </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
          <el-select v-model="filterLine" placeholder="Line" class="dark-select" clearable size="large" style="width: 180px">
                <el-option v-for="l in LINES" :key="l.id" :label="l.name" :value="l.id" />
          </el-select>
          <el-select v-model="filterSystem" placeholder="System" class="dark-select" clearable size="large" style="width: 200px">
                <el-option v-for="s in SYSTEMS" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
          <el-select v-model="filterSubSystem" placeholder="Sub System" class="dark-select" clearable size="large" style="width: 220px" :disabled="!filterSystem">
                <el-option v-for="sub in subSystemOptions" :key="sub" :label="sub" :value="sub" />
          </el-select>
          <el-select v-model="filterFrequency" placeholder="Frequency" class="dark-select" clearable size="large" style="width: 180px">
                <el-option v-for="f in frequencyOptions" :key="f" :label="f" :value="f" />
          </el-select>
          <el-select v-model="filterStatus" placeholder="Status" class="dark-select" clearable size="large" style="width: 150px">
                <el-option label="Severe Overdue" value="Severe Overdue" />
                <el-option label="Minor Overdue" value="Minor Overdue" />
                <el-option label="On Track" value="On Track" />
          </el-select>
          <el-select v-model="filterRemarks" placeholder="Remarks" class="dark-select" clearable size="large" style="width: 150px">
                <el-option label="Has Remarks" value="Filled" />
                <el-option label="Empty" value="Empty" />
          </el-select>
          <el-select v-model="filterOverdue" placeholder="Overdue" class="dark-select" clearable size="large" style="width: 150px">
                <el-option label="> 3 Months" value="> 3 Months" />
          </el-select>
          <el-select v-model="filterTimeframe" placeholder="Timeframe" class="dark-select" size="large" style="width: 150px">
                <el-option v-for="t in timeframeOptions" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
          <el-input v-model="searchQuery" placeholder="Search assets..." class="dark-search" :prefix-icon="Search" size="large" style="min-width: 200px; flex: 1;" />
            <el-table 
                :data="filteredOrders" 
                style="width: 100%"
                class="dark-themed-table"
                header-row-class-name="dark-table-header"
                row-class-name="dark-table-row"
                @selection-change="handleSelectionChange"
            >
                <el-table-column type="selection" width="55" />
                <el-table-column label="Asset" width="220" sortable prop="assetId">
                    <template #default="scope">
                          <div class="cell-main">{{ scope.row.assetId }}</div>
                          <div class="cell-sub">{{ scope.row.assetName }}</div>
                    </template>
                </el-table-column>
                <el-table-column label="WO ID" width="160" sortable prop="id">
                     <template #default="scope">
                          <div class="cell-main">{{ scope.row.id }}</div>
                          <div class="cell-sub">{{ scope.row.description }}</div>
                     </template>
                </el-table-column>
                <el-table-column label="Location" width="180" sortable prop="location">
                     <template #default="scope">
                          <div class="cell-main">{{ scope.row.location }}</div>
                          <div class="cell-sub">{{ scope.row.line }}</div>
                    </template>
                </el-table-column>
                <el-table-column label="System" width="180" sortable prop="system">
                     <template #default="scope">
                          <div class="cell-main">{{ scope.row.system }}</div>
                    </template>
                </el-table-column>
                <el-table-column prop="subSystem" label="Sub System" width="150" sortable />
                <el-table-column prop="frequency" label="Frequency" width="120" sortable :sort-method="sortFrequency" />
                <el-table-column prop="remarks" label="Remarks" min-width="150" sortable>
                     <template #default="scope">
                        <span :class="{'italic-placeholder': !scope.row.remarks}">{{ scope.row.remarks || '-' }}</span>
                     </template>
                </el-table-column>
                <el-table-column prop="lastMaint" label="Last Maint." width="120" sortable :sort-method="sortDate" />
                <el-table-column prop="daysOverdue" label="Days Overdue" width="140" sortable>
                    <template #default="scope">
                        <div class="days-cell">
                             <span :class="{'text-red': scope.row.daysOverdue > 0, 'text-green': scope.row.daysOverdue <= 0}">
                                {{ scope.row.daysOverdue > 0 ? '+' + scope.row.daysOverdue : scope.row.daysOverdue }} days
                            </span>
                            <span class="threshold-sub">25% thresh: {{ scope.row.thresholdDays }} days</span>
                        </div>
                    </template>
                </el-table-column>
                <el-table-column label="Maint. Adherence" width="160" sortable :sort-method="sortAdherence">
                    <template #default="scope">
                        <div class="adherence-cell">
                             <div class="adherence-top" :class="{'text-red': scope.row.missed > 0, 'text-green': scope.row.missed === 0}">
                                {{ scope.row.missed }} Uncompleted
                             </div>
                             <div class="adherence-sub">
                                {{ scope.row.completed }}/{{ scope.row.expected }} (Total)
                             </div>
                        </div>
                    </template>
                </el-table-column>
                <el-table-column label="Status" min-width="150" sortable prop="status">
                    <template #default="scope">
                          <div class="status-cell">
                              <span class="status-badge" :style="{ backgroundColor: getStatusColor(scope.row.status) + '22', color: getStatusColor(scope.row.status) }">
                                  {{ scope.row.status }}
                              </span>
                              <span class="overdue-text" v-if="scope.row.overdue > 0">{{ scope.row.overdue }}% Overdue</span>
                          </div>
                    </template>
                </el-table-column>
                <el-table-column align="right" width="80">
                    <template #default>
                        <el-button link class="action-btn"><el-icon><MoreFilled /></el-icon></el-button>
                    </template>
                </el-table-column>
            </el-table>
      </div>

        <!-- Submit Dialog -->
        <el-dialog v-model="showSubmitDialog" title="Submit Work Orders" width="500px" destroy-on-close>
            <div class="dialog-content">
                <p>You are about to submit {{ selectedRows.length }} work orders.</p>
                
                <el-form label-position="top">
                    <el-form-item label="Description / Notes">
                        <el-input v-model="submitForm.description" type="textarea" rows="4" placeholder="Enter submission details..." />
                    </el-form-item>
                    <el-form-item label="Notify Email">
                        <el-select v-model="submitForm.email" placeholder="Select or type email" multiple collapse-tags allow-create filterable default-first-option style="width: 100%">
                             <el-option v-for="item in emailOptions" :key="item.value" :label="item.label" :value="item.value" />
                        </el-select>
                    </el-form-item>
                </el-form>
            </div>
            <template #footer>
                <el-button @click="showSubmitDialog = false">Cancel</el-button>
                <el-button type="primary" @click="performSubmit">Confirm Submit</el-button>
            </template>
        </el-dialog>
  </div>
</template>

<style scoped>
.wo-page {
    background-color: #0b1120; /* Dark Background */
    min-height: 100vh;
    padding: 32px;
    color: #e2e8f0;
    font-family: 'Inter', sans-serif;
}

/* Header */
.page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 40px;
}
.page-title {
    font-size: 2rem;
    font-weight: 700;
    margin: 0 0 8px 0;
    color: #fff;
}
.page-subtitle {
    color: #94a3b8;
    margin: 0;
}
.export-btn {
    background-color: #3b82f6;
    border: none;
    border-radius: 20px;
    padding: 10px 20px;
    font-weight: 600;
}

/* KPI Grid */
.kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
    margin-bottom: 40px;
}
.kpi-card {
    background-color: #1e293b;
    border: 1px solid #334155;
    border-radius: 12px;
    padding: 24px;
}
.kpi-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: #94a3b8;
    font-size: 0.8rem;
    font-weight: 600;
    margin-bottom: 16px;
}
.icon-box {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
}
.icon-box.blue { background: rgba(59, 130, 246, 0.1); color: #3b82f6; }
.icon-box.red { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
.icon-box.amber { background: rgba(245, 158, 11, 0.1); color: #f59e0b; }
.icon-box.green { background: rgba(16, 185, 129, 0.1); color: #10b981; }

.kpi-val { font-size: 2.5rem; font-weight: 700; color: #fff; line-height: 1; margin-bottom: 8px; }
.kpi-sub { font-size: 0.85rem; color: #64748b; }

/* Filter Bar */
.filter-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-bottom: 24px;
}

/* Table Styling Overrides for Dark Theme */
.dark-themed-table {
    background-color: transparent !important;
    --el-table-tr-bg-color: transparent;
    --el-table-header-bg-color: transparent;
    --el-table-border-color: #334155;
    --el-table-text-color: #e2e8f0;
    --el-table-header-text-color: #64748b;
    --el-table-row-hover-bg-color: #1e293b;
}

:deep(.el-table__inner-wrapper::before) { display: none; } /* Remove bottom border */
:deep(.el-table th.el-table__cell) { border-bottom: 1px solid #334155 !important; }
:deep(.el-table td.el-table__cell) { border-bottom: 1px solid #1e293b !important; }

.cell-main { font-weight: 600; color: #fff; margin-bottom: 4px; }
.cell-sub { font-size: 0.85rem; color: #64748b; }

.status-cell { display: flex; flex-direction: column; gap: 4px; }
.status-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 12px;
    font-size: 0.75rem;
    font-weight: 600;
    width: fit-content;
}
.overdue-text { font-size: 0.8rem; color: #cbd5e1; }

.action-btn { color: #94a3b8; font-size: 1.2rem; }
.action-btn:hover { color: #fff; }
.italic-placeholder { color: #64748b; font-style: italic; }

/* Styling Overrides for Element Plus in Dark Mode context */
:deep(.el-input__wrapper), :deep(.el-select__wrapper) {
    background-color: #0f172a !important;
    box-shadow: 0 0 0 1px #334155 inset !important;
    border-radius: 20px !important;
}
:deep(.el-input__inner) { color: #fff !important; }
:deep(.el-select__selected-item) { color: #fff !important; }
.text-red { color: #ef4444; font-weight: 600; }
.text-green { color: #10b981; font-weight: 600; }
.days-cell { display: flex; flex-direction: column; line-height: 1.2; }
.threshold-sub { font-size: 0.75rem; color: #64748b; margin-top: 2px; }

.adherence-cell { display: flex; flex-direction: column; align-items: center; line-height: 1.2; }
.adherence-top { font-weight: 600; font-size: 0.9rem; }
.adherence-sub { font-size: 0.8rem; color: #64748b; margin-top: 2px; }
</style>
