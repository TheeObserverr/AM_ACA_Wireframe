import { createRouter, createWebHistory } from 'vue-router'
import LandingPage from '../views/LandingPage.vue'
import LineDetailPage from '../views/LineDetailPage.vue'
import ScatterPlotPage from '../views/ScatterPlotPage.vue'
import AssetDetailPage from '../views/AssetDetailPage.vue'
import InstructionPage from '../views/InstructionPage.vue'

const routes = [
  { path: '/', component: LandingPage, name: 'Landing' },
  { path: '/line/:id', component: LineDetailPage, name: 'LineDetail' },
  { path: '/line/:id/scatter', component: ScatterPlotPage, name: 'ScatterPlot' },
  { path: '/asset/:id', component: AssetDetailPage, name: 'AssetDetail' },
  { path: '/instruction/:id', component: InstructionPage, name: 'Instruction' },
  { path: '/instructions', component: () => import('../views/InstructionListPage.vue'), name: 'InstructionList' },
  { path: '/work-orders', component: () => import('../views/WorkOrderPage.vue'), name: 'WorkOrder' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
