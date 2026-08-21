<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">全院病区高危病人动态监护大厅</h3>
        <p class="text-sm text-slate-500">按科室树形呈现 · 红/橙/黄三色风险呼吸灯 · 床位号一键穿透</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="w in wards"
          :key="w"
          type="button"
          class="rounded-full px-3 py-1 text-xs"
          :class="activeWard === w ? 'bg-gulou-crimson text-white' : 'bg-white text-slate-600 border border-slate-200'"
          @click="activeWard = w"
        >
          {{ w }}
        </button>
      </div>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="p in filtered"
        :key="p.id"
        class="group relative overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-panel"
        :class="cardBorder(p.riskLevel)"
      >
        <div class="absolute right-3 top-3 flex items-center gap-2">
          <span class="h-3 w-3 rounded-full animate-breathe" :class="dotClass(p.riskLevel)" />
          <span class="rounded-md px-2 py-0.5 text-[11px] font-bold text-white" :class="badgeClass(p.riskLevel)">
            {{ RISK_LABELS[p.riskLevel] }}
          </span>
        </div>
        <div class="pr-28">
          <div class="text-xs text-slate-500">{{ p.wardName }} · {{ p.bedNo }}</div>
          <h4 class="mt-1 text-lg font-semibold text-slate-900">
            {{ p.patientName }}
            <span class="ml-2 text-sm font-normal text-slate-500">{{ p.gender }} / {{ p.age }}岁</span>
          </h4>
          <p class="mt-1 line-clamp-2 text-sm text-slate-600">{{ p.admissionDiagnosis }}</p>
        </div>
        <div class="mt-4 grid grid-cols-3 gap-2 text-center">
          <div class="rounded-lg bg-red-50 py-2">
            <div class="text-[10px] text-red-600">MEWS</div>
            <div class="text-lg font-bold text-red-700">{{ p.mewsScore }}</div>
          </div>
          <div class="rounded-lg bg-orange-50 py-2">
            <div class="text-[10px] text-orange-600">qSOFA</div>
            <div class="text-lg font-bold text-orange-700">{{ p.qsofaScore }}</div>
          </div>
          <div class="rounded-lg bg-blue-50 py-2">
            <div class="text-[10px] text-blue-600">VTE</div>
            <div class="text-sm font-bold text-blue-700">{{ p.vteRiskLevel }}</div>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
          <span>HR {{ p.latestVitalHr }}</span>
          <span>BP {{ p.latestVitalSbp }}/{{ p.latestVitalDbp }}</span>
          <span>SpO₂ {{ p.latestVitalSpo2 }}%</span>
          <span>RR {{ p.latestVitalRr }}</span>
        </div>
        <div class="mt-4 flex items-center justify-between">
          <span class="text-xs text-slate-400">住院号 {{ p.inpatientNo }}</span>
          <RouterLink
            :to="`/patient-detail/${p.id}`"
            class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white group-hover:bg-gulou-crimson"
          >
            床位穿透
          </RouterLink>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useClinicalStore } from '@/stores/clinical'
import { RISK_LABELS, type RiskLevel } from '@/types'

const clinical = useClinicalStore()
const activeWard = ref('全部病区')

const wards = computed(() => {
  const set = new Set(clinical.patients.map((p) => p.wardName))
  return ['全部病区', ...Array.from(set)]
})

const filtered = computed(() => {
  if (activeWard.value === '全部病区') return clinical.patients
  return clinical.patients.filter((p) => p.wardName === activeWard.value)
})

function cardBorder(level: RiskLevel) {
  if (level === 'RED_EXTREME') return 'border-red-300 animate-pulseGlow'
  if (level === 'ORANGE_HIGH') return 'border-orange-300'
  return 'border-amber-200'
}

function badgeClass(level: RiskLevel) {
  if (level === 'RED_EXTREME') return 'bg-red-600'
  if (level === 'ORANGE_HIGH') return 'bg-orange-500'
  return 'bg-amber-500'
}

function dotClass(level: RiskLevel) {
  if (level === 'RED_EXTREME') return 'bg-red-500'
  if (level === 'ORANGE_HIGH') return 'bg-orange-500'
  return 'bg-amber-400'
}

onMounted(() => clinical.fetchPatients())
</script>
