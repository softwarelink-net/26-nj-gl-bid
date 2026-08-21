import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { getStoredUser, getToken, hasRoleAccess } from '@/utils/api'
import type { UserRole } from '@/types'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: { requiresAuth: false, title: '登录 - 南京鼓楼医院高危病人筛查与管理系统' },
      },
    ],
  },
  {
    path: '/tender',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'tender',
        component: () => import('@/views/tender/TenderView.vue'),
        meta: {
          requiresAuth: false,
          title: '2026南京鼓楼医院高危病人筛查与管理系统招标公告',
        },
      },
    ],
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: {
          title: '医疗质量与高危安全态势大屏',
          roles: ['ROLE_SUPER_ADMIN', 'ROLE_DECISION_MAKER', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] as UserRole[],
          breadcrumb: '领导驾驶舱',
        },
      },
      {
        path: 'monitoring',
        name: 'monitoring',
        component: () => import('@/views/monitoring/MonitoringView.vue'),
        meta: {
          title: '全院病区高危病人监护大厅',
          roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] as UserRole[],
          breadcrumb: '高危监护大厅',
        },
      },
      {
        path: 'patient-detail/:id?',
        name: 'patient-detail',
        component: () => import('@/views/patient-detail/PatientDetailView.vue'),
        meta: {
          title: '患者病情全景与趋势分析',
          roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] as UserRole[],
          breadcrumb: '患者详情',
        },
      },
      {
        path: 'rrt-dispatch',
        name: 'rrt-dispatch',
        component: () => import('@/views/rrt-dispatch/RrtDispatchView.vue'),
        meta: {
          title: 'RRT快速反应调度中心',
          roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] as UserRole[],
          breadcrumb: 'RRT调度台',
        },
      },
      {
        path: 'system',
        name: 'system',
        component: () => import('@/views/system/SystemView.vue'),
        meta: {
          title: '系统总控与隐私安全审计',
          roles: ['ROLE_SUPER_ADMIN'] as UserRole[],
          breadcrumb: '系统总控',
        },
      },
      {
        path: 'forbidden',
        name: 'forbidden',
        component: () => import('@/views/auth/ForbiddenView.vue'),
        meta: { title: '403 无访问权限', breadcrumb: '权限不足' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to, _from, next) => {
  const isPublic = to.matched.some((r) => r.meta.requiresAuth === false)
  const token = getToken()
  const user = getStoredUser()

  if (to.meta.title) {
    document.title = String(to.meta.title)
  }

  if (!isPublic && (!token || !user)) {
    next({ path: '/login', query: { redirect: to.fullPath } })
    return
  }

  if (to.path === '/login' && token && user) {
    next('/dashboard')
    return
  }

  const roles = to.meta.roles as UserRole[] | undefined
  if (roles && user && !hasRoleAccess(user.role, roles)) {
    next({ name: 'forbidden' })
    return
  }

  next()
})

export default router
