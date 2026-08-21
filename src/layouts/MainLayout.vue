<template>
  <div class="page-shell flex bg-slate-100/80">
    <aside
      class="relative hidden w-64 shrink-0 flex-col overflow-hidden text-white lg:flex"
      style="background: linear-gradient(180deg, #7f1d1d 0%, #991b1b 35%, #1e3a8a 100%);"
    >
      <div class="border-b border-white/10 px-5 py-5">
        <div class="mb-1 text-xs uppercase tracking-[0.2em] text-red-100/80">Gulou High-Risk CDSS</div>
        <div class="font-display text-lg font-bold leading-snug">高危病人闭环管控平台</div>
        <div class="mt-1 text-xs text-blue-100/80">南京鼓楼医院 · 医务处质控办</div>
      </div>
      <nav class="flex-1 space-y-1 px-3 py-4">
        <RouterLink
          v-for="item in visibleMenus"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
          :class="isActive(item.to) ? 'bg-white/20 font-semibold shadow-inner' : 'hover:bg-white/10'"
        >
          <span class="inline-flex h-7 w-7 items-center justify-center rounded-md bg-white/15 text-xs">{{ item.icon }}</span>
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="border-t border-white/10 p-4 text-xs text-white/70">
        Host: 26-nj-gl-bid.softwarelink.net
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-10 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div>
            <div class="text-xs text-slate-500">南京鼓楼医院 / {{ breadcrumb }}</div>
            <h2 class="text-lg font-semibold text-slate-900">{{ pageTitle }}</h2>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusPill label="红标极高危" :value="redCount" tone="red" />
            <StatusPill label="RRT待响应" :value="rrtPending" tone="navy" />
            <StatusPill label="危急值未闭环" :value="openCritical" tone="orange" />
            <div class="ml-1 hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm md:flex">
              <span class="font-medium text-slate-800">{{ auth.user?.fullName }}</span>
              <span class="text-xs text-slate-500">{{ auth.roleLabel }}</span>
            </div>
            <button
              type="button"
              class="rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700"
              @click="onLogout"
            >
              退出
            </button>
          </div>
        </div>
        <div class="flex gap-1 overflow-x-auto border-t border-slate-100 px-2 py-2 lg:hidden">
          <RouterLink
            v-for="item in visibleMenus"
            :key="item.to"
            :to="item.to"
            class="whitespace-nowrap rounded-full px-3 py-1 text-xs"
            :class="isActive(item.to) ? 'bg-gulou-crimson text-white' : 'bg-white text-slate-600'"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </header>

      <main class="flex-1 overflow-auto p-4 sm:p-6">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink, RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useClinicalStore } from '@/stores/clinical'
import { hasRoleAccess } from '@/utils/api'
import type { UserRole } from '@/types'

const StatusPill = defineComponent({
  name: 'StatusPill',
  props: {
    label: { type: String, required: true },
    value: { type: Number, required: true },
    tone: { type: String, required: true },
  },
  setup(props) {
    const toneMap: Record<string, string> = {
      red: 'bg-red-50 text-red-700 border-red-200',
      navy: 'bg-blue-50 text-blue-800 border-blue-200',
      orange: 'bg-orange-50 text-orange-700 border-orange-200',
    }
    return () =>
      h(
        'div',
        {
          class: `inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${toneMap[props.tone] || ''}`,
        },
        [h('span', { class: 'opacity-80' }, props.label), h('strong', { class: 'text-sm' }, String(props.value))],
      )
  },
})

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const clinical = useClinicalStore()

const menus: { to: string; label: string; icon: string; roles?: UserRole[] }[] = [
  { to: '/dashboard', label: '态势大屏', icon: '屏', roles: ['ROLE_SUPER_ADMIN', 'ROLE_DECISION_MAKER', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] },
  { to: '/monitoring', label: '监护大厅', icon: '监', roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] },
  { to: '/rrt-dispatch', label: 'RRT调度', icon: '急', roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] },
  { to: '/patient-detail', label: '患者全景', icon: '患', roles: ['ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR'] },
  { to: '/system', label: '系统总控', icon: '控', roles: ['ROLE_SUPER_ADMIN'] },
]

const visibleMenus = computed(() =>
  menus.filter((m) => hasRoleAccess(auth.user?.role, m.roles)),
)

const breadcrumb = computed(() => String(route.meta.breadcrumb || '工作台'))
const pageTitle = computed(() => String(route.meta.title || '高危病人管理系统'))

const redCount = computed(() => clinical.stats?.redCount ?? clinical.patients.filter((p) => p.riskLevel === 'RED_EXTREME').length)
const rrtPending = computed(() => clinical.stats?.rrtActive ?? clinical.dispatches.filter((d) => d.status !== 'COMPLETED').length)
const openCritical = computed(() => clinical.stats?.pendingAlerts ?? clinical.alerts.filter((a) => a.closureStatus === 'PENDING').length)

function isActive(path: string) {
  return route.path === path || route.path.startsWith(path + '/')
}

function onLogout() {
  auth.logout()
  router.push('/login')
}

onMounted(() => {
  clinical.fetchOpsBundle()
  if (!clinical.patients.length) clinical.fetchPatients()
})
</script>
