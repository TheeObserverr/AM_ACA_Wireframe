<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowLeft, Menu, House, List, DataLine, Setting, Document } from '@element-plus/icons-vue'

const router = useRouter()
const showNav = ref(false)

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
        <div class="date-badge">DATE: 20 JAN 2026</div>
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
                <!-- Assuming first line is usually default or we can link a placeholder -->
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

.date-badge {
  background: #003a8c;
  padding: 4px 12px;
  border-radius: 4px;
  color: #fff;
  font-weight: bold;
  font-size: 0.9rem;
  box-shadow: 0 0 5px #003a8c;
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
