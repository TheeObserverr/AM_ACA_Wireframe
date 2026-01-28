<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getAssetById } from '../data/mockData'
import { UploadFilled, Back } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const assetId = computed(() => route.params.id)
const asset = computed(() => getAssetById(assetId.value))

const form = ref({
    defects: '',
    causedBy: '',
    impact: '',
    rectification: '',
    duration: '',
})

const onSubmit = () => {
    console.log('Form Submitted', form.value)
    ElMessage.success('Instruction Sent Successfully!')
    setTimeout(() => {
        router.push({ name: 'AssetDetail', params: { id: assetId.value } })
    }, 1500)
}

const goBack = () => {
    router.push({ name: 'AssetDetail', params: { id: assetId.value } })
}
</script>

<template>
  <div class="page-container" v-if="asset">
     <div class="header-section">
        <el-button @click="goBack" circle :icon="Back" class="back-btn" />
        <h2>Instruction Workflow</h2>
    </div>

    <!-- Scrollable Content Area -->
    <div class="scroll-content">
        <div class="workflow-container">
            
            <!-- STEP 1: LTA Request (Left) -->
            <div class="row left">
                <div class="step-card lta-card clickable" @click="router.push({ name: 'InstructionList' })">
                    <div class="card-header">
                        <h3>LTA</h3>
                        <span class="step-name">Request for Inspection</span>
                    </div>
                    <div class="card-content">
                        <div class="info-row">
                            <span class="label">Item:</span>
                            <span class="value">{{ asset.name }}</span>
                        </div>
                        <div class="info-row">
                            <span class="label">Asset Class:</span>
                            <span class="value">{{ asset.systemId }} - {{ asset.subSystem }}</span>
                        </div>
                        <div class="info-row">
                            <span class="label">Asset No:</span>
                            <span class="value">{{ asset.id }}</span>
                        </div>
                        <div class="info-row">
                            <span class="label">Metrics:</span>
                            <span class="value">ACA {{ asset.acaScore }} | FCA {{ asset.fcaScore }}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Arrow 1: Down-Right -->
            <div class="arrow-row right-tilt">
                <div class="arrow-line"></div>
                <div class="arrow-head"></div>
            </div>

            <!-- STEP 2: PTO Details (Right) -->
            <div class="row right">
                <div class="step-wrapper pto-wrapper">
                    <div class="step-card pto-card">
                        <div class="card-header">
                            <h3>PTO</h3>
                            <span class="step-name">Details of Defect</span>
                        </div>
                        <!-- Embedded Form -->
                        <div class="card-content form-content">
                            <el-form label-position="top" :model="form" size="small">
                                <el-form-item label="Actual Description of Defects">
                                    <el-input v-model="form.defects" type="textarea" rows="2" />
                                </el-form-item>
                                <div class="form-grid">
                                    <el-form-item label="Defect Caused by">
                                        <el-select v-model="form.causedBy" placeholder="Select" style="width: 100%">
                                            <el-option label="Wear and Tear" value="wear" />
                                            <el-option label="Vandalism" value="vandalism" />
                                        </el-select>
                                    </el-form-item>
                                    <el-form-item label="Potential Impact">
                                        <el-input v-model="form.impact" />
                                    </el-form-item>
                                </div>
                                <el-form-item label="Recommended Rectification Work/Duration">
                                    <el-input v-model="form.rectification" placeholder="Work description..." />
                                    <div style="margin-top: 4px"></div>
                                    <el-input v-model="form.duration" placeholder="Duration (e.g. 2 days)" />
                                </el-form-item>
                                <el-form-item label="Defect Photo">
                                    <el-button icon="UploadFilled" class="upload-btn">Upload Photo</el-button>
                                </el-form-item>
                                <div class="form-actions">
                                    <el-button type="primary" color="#faad14" class="submit-btn" @click="onSubmit">
                                        Submit
                                    </el-button>
                                </div>
                            </el-form>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Arrow 2: Down-Left -->
            <div class="arrow-row left-tilt">
                <div class="arrow-line"></div>
                <div class="arrow-head"></div>
            </div>

            <!-- STEP 3: LTA Comments (Left) -->
            <div class="row left">
                <div class="step-card lta-card pending">
                     <div class="card-header">
                        <h3>LTA</h3>
                        <span class="step-name">Comments</span>
                    </div>
                    <div class="card-content">
                        <p class="placeholder-text">Pending PTO submission...</p>
                    </div>
                </div>
            </div>

            <!-- Arrow 3: Down-Right -->
            <div class="arrow-row right-tilt">
                <div class="arrow-line"></div>
                <div class="arrow-head"></div>
            </div>

            <!-- STEP 4: PTO Rectification (Right) -->
            <div class="row right">
                <div class="step-card pto-card pending">
                    <div class="card-header">
                        <h3>PTO</h3>
                        <span class="step-name">Rectification of Defect</span>
                    </div>
                     <div class="card-content">
                        <div class="info-row"><span class="label">Rectified by:</span> -</div>
                        <div class="info-row"><span class="label">Date:</span> -</div>
                     </div>
                </div>
            </div>

            <!-- Arrow 4: Down-Left -->
            <div class="arrow-row left-tilt">
                <div class="arrow-line"></div>
                <div class="arrow-head"></div>
            </div>

            <!-- STEP 5: LTA Closure (Left) -->
            <div class="row left">
                <div class="step-card lta-card pending">
                    <div class="card-header">
                        <h3>LTA</h3>
                        <span class="step-name">Closure of ticket</span>
                    </div>
                </div>
            </div>

        </div>
    </div>
  </div>
</template>

<style scoped>
.page-container {
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden; /* Prevent body scroll */
    background-color: var(--bg-color);
}

.header-section {
    padding: 16px 24px;
    background: rgba(0,0,0,0.2);
    display: flex;
    align-items: center;
    gap: 16px;
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    z-index: 10;
}
.header-section h2 { margin: 0; color: #fff; font-size: 1.5rem; }
.back-btn { background: transparent; border: 1px solid rgba(255,255,255,0.3); color: #fff; }

/* Scrollable Area */
.scroll-content {
    flex: 1;
    overflow-y: auto;
    padding: 40px 20px;
}

.workflow-container {
    max-width: 900px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
}

/* Rows */
.row {
    display: flex;
    margin-bottom: 0;
}
.row.left { justify-content: flex-start; }
.row.right { justify-content: flex-end; }

/* Cards */
.step-card {
    width: 400px;
    border-radius: 12px;
    color: #fff;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    overflow: hidden;
    transition: transform 0.2s;
}
.step-card:hover { transform: translateY(-2px); }
.step-card.clickable { cursor: pointer; }

/* LTA Colors */
.lta-card { background: #0e5e8c; border: 1px solid #1472a8; }
.lta-card .card-header { background: rgba(0,0,0,0.2); border-bottom: 1px solid rgba(255,255,255,0.1); }
.lta-card h3 { color: #81d4fa; }

/* PTO Colors */
.pto-card { background: #8e24aa; border: 1px solid #ab47bc; }
.pto-card .card-header { background: rgba(0,0,0,0.2); border-bottom: 1px solid rgba(255,255,255,0.1); }
.pto-card h3 { color: #e1bee7; }

/* Pending State */
/* .step-card.pending kept solid as requested */

.card-header {
    padding: 12px 20px;
}
.card-header h3 { margin: 0; font-size: 1.2rem; font-weight: 900; letter-spacing: 1px; }
.step-name { display: block; font-size: 1rem; opacity: 0.9; margin-top: 2px; }

.card-content { padding: 16px 20px; }

.info-row {
    display: flex;
    justify-content: space-between;
    margin-bottom: 6px;
    font-size: 0.9rem;
    border-bottom: 1px solid rgba(255,255,255,0.1);
    padding-bottom: 4px;
}
.info-row:last-child { border-bottom: none; }
.info-row .label { opacity: 0.7; }
.info-row .value { font-weight: 500; text-align: right; }

/* Form Styles */
.form-content { background: rgba(255,255,255,0.95); }
:deep(.el-form-item__label) { line-height: 1.2; padding-bottom: 4px !important; color: #333 !important; font-size: 12px; }
.form-grid { display: flex; gap: 12px; }
.form-grid .el-form-item { flex: 1; }
.upload-btn { width: 100%; border: 1px dashed #ccc; color: #666; }
.form-actions { display: flex; justify-content: flex-end; margin-top: 12px; }
.submit-btn { width: 100%; font-weight: bold; color: #333; }

/* Lines */
.arrow-row {
    height: 0; /* Collapse height to allow overlap */
    display: flex;
    justify-content: center;
    position: relative;
    z-index: 0; /* Behind cards */
    margin-top: -20px; /* Pull up */
    margin-bottom: -20px; /* Pull down next element */
}
/* Orange Lines */
.arrow-line {
    position: absolute;
    width: 6px;
    background: #f57c00;
    top: -50px; /* Extend upwards behind top card */
    bottom: -50px; /* Extend downwards */
    border-radius: 4px; /* Soft ends */
}
/* No Arrow Heads needed per user request "just use orange lines" */
.arrow-head { display: none; }

/* Right Tilt (LTA to PTO) */
.right-tilt .arrow-line {
    width: 400px;
    height: 6px;
    top: auto;
    bottom: auto;
    left: 50%;
    transform: translate(-50%, 0) rotate(20deg);
}

/* Left Tilt (PTO to LTA) */
.left-tilt .arrow-line {
    width: 400px;
    height: 6px;
    top: auto;
    bottom: auto;
    left: 50%;
    transform: translate(-50%, 0) rotate(-20deg);
}

/* Cards z-index to sit above lines */
.step-card {
    position: relative;
    z-index: 2;
}

</style>
