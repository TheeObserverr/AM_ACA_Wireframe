<script setup>
import { ref, provide } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Menu, House, List, DataLine, Setting, Document } from '@element-plus/icons-vue'

const router = useRouter()
const showNav = ref(false)

const globalDate = ref(new Date('2026-02-01')) // Default to Feb 2026
provide('globalDate', globalDate)

const navigateTo = (name) => {
    router.push({ name })
    showNav.value = false
}
</script>

<template>
  <div class="app-layout">
    <header class="app-header">
      <div class="brand">
        <!-- Menu Toggle -->
        <el-button link @click="showNav = true" class="menu-btn">
             <el-icon :size="24" color="#fff"><Menu /></el-icon>
        </el-button>

        <div class="logo-circle"></div>
        <div class="logo-text">
          <h1>OLIVE</h1>
          <span>Data Unified, Insights Ignited</span>
        </div>
      </div>
      <div class="header-right">
        <el-button v-if="$route.path !== '/'" link @click="router.go(-1)">
          <el-icon><ArrowLeft /></el-icon> Back
        </el-button>
        
        <!-- Date Selector Pill -->
        <div class="date-selector-pill">
             <div class="pill-icon"><el-icon><List /></el-icon></div>
             <el-date-picker 
                  v-model="globalDate" 
                  type="month" 
                  format="MMM YYYY"
                  :clearable="false"
                  class="pill-picker"
                  popper-class="dark-picker"
              />
        </div>
      </div>
    </header>

    <main class="main-content">
      <router-view />
    </main>

    <!-- Navigation Drawer -->
    <el-drawer
        v-model="showNav"
        direction="ltr"
        size="280px"
        :with-header="false"
        class="nav-drawer"
    >
        <div class="nav-content">
            <div class="nav-header">
                <h2>MENU</h2>
            </div>
            <div class="nav-links">
                <div class="nav-item" @click="navigateTo('Landing')">
                    <el-icon><House /></el-icon>
                    <span>Dashboard</span>
                </div>
                 <div class="nav-item" @click="navigateTo('LineDetail', { id: 'ewl' })">
                    <el-icon><DataLine /></el-icon>
                    <span>Line Details (EWL)</span>
                </div>
                <div class="nav-item" @click="navigateTo('InstructionList')">
                    <el-icon><List /></el-icon>
                    <span>SBST Instructions</span>
                </div>
                 <div class="nav-item" @click="navigateTo('WorkOrder')">
                    <el-icon><Document /></el-icon>
                    <span>Work Orders</span>
                </div>
                 <div class="nav-item disabled">
                    <el-icon><Setting /></el-icon>
                    <span>Settings</span>
                </div>
            </div>
        </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background-color: var(--bg-color);
}

.app-header {
  height: 64px;
  background: linear-gradient(90deg, #102a43 0%, #0d1b2a 100%);
  border-bottom: 2px solid #243b55;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
}

.brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.menu-btn {
    margin-right: 8px;
    padding: 4px;
}
.menu-btn:hover {
    background: rgba(255,255,255,0.1);
    border-radius: 4px;
}

.logo-circle {
  width: 32px;
  height: 32px;
  background: radial-gradient(circle at 30% 30%, #a0d911, #5b8c00);
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(160, 217, 17, 0.4);
}

.logo-text h1 {
  margin: 0;
  font-size: 1.5rem;
  letter-spacing: 2px;
  background: linear-gradient(to right, #fff, #a0d911);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.logo-text span {
  display: block;
  font-size: 0.6rem;
  color: #8c8c8c;
  letter-spacing: 1px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

/* Date Selector Pill (Ported Styles) */
.date-selector-pill {
    background-color: #0f172a;
    border: 1px solid #3b82f6;
    border-radius: 999px;
    padding: 4px 16px;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
}
.pill-icon {
    color: #3b82f6;
    display: flex;
    align-items: center;
}
:deep(.pill-picker .el-input__wrapper) {
    background-color: transparent !important;
    box-shadow: none !important;
    padding: 0 !important;
}
:deep(.pill-picker .el-input__prefix) { display: none; }
:deep(.pill-picker .el-input__inner) {
    color: #3b82f6 !important;
    font-weight: 600;
    font-size: 0.9rem;
    text-align: center;
    width: 80px;
    cursor: pointer;
    border: none;
    height: 100%;
}


.main-content {
  flex: 1;
  overflow-y: auto;
  position: relative;
}

/* Nav Drawer Styles */
:deep(.el-drawer.nav-drawer) {
    background-color: #001529 !important;
}

.nav-content {
    height: 100%;
    background: #001529; /* Dark Sidebar */
    color: #fff;
    display: flex;
    flex-direction: column;
}
.nav-header {
    padding: 24px;
    border-bottom: 1px solid rgba(255,255,255,0.1);
}
.nav-header h2 { margin: 0; letter-spacing: 2px; color: #a0d911; }

.nav-links {
    padding: 16px 0;
}
.nav-item {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px 24px;
    cursor: pointer;
    transition: background 0.2s;
    color: #e0e0e0;
}
.nav-item:hover {
    background: #1890ff;
    color: #fff;
}
.nav-item.disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
.nav-item .el-icon { font-size: 1.2rem; }
.nav-item span { font-size: 1rem; font-weight: 500; }
</style>
