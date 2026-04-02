import { createRouter, createWebHistory } from 'vue-router'
import MapPage         from '../views/MapPage.vue'
import LandingPage     from '../views/LandingPage.vue'
import LineDetailPage  from '../views/LineDetailPage.vue'
import ScatterPlotPage from '../views/ScatterPlotPage.vue'
import AssetDetailPage from '../views/AssetDetailPage.vue'
import InstructionPage from '../views/InstructionPage.vue'

const routes = [
  // ── Entry point: Singapore MRT maintenance map ─────────────────
  { path: '/',                           component: MapPage,                                                    name: 'Map'           },

  // ── MRT map detail pages ────────────────────────────────────────
  { path: '/station/:locType/:locId',    component: () => import('../views/StationDetailPage.vue'),             name: 'StationDetail' },

  // ── Line / Asset detail pages (existing) ────────────────────────
  { path: '/overview',                   component: LandingPage,                                                name: 'Landing'       },
  { path: '/line/:id',                   component: LineDetailPage,                                             name: 'LineDetail'    },
  { path: '/line/:id/scatter',           component: ScatterPlotPage,                                            name: 'ScatterPlot'   },
  { path: '/asset/:id',                  component: AssetDetailPage,                                            name: 'AssetDetail'   },
  { path: '/instruction/:id',            component: InstructionPage,                                            name: 'Instruction'   },
  { path: '/instructions',               component: () => import('../views/InstructionListPage.vue'),           name: 'InstructionList' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
