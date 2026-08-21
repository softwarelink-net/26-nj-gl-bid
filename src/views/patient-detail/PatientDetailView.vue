<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center gap-3">
      <label class="text-sm text-slate-600">选择患者</label>
      <select
        v-model="patientId"
        class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none ring-gulou-navy focus:ring-2"
        @change="load"
      >
        <option v-for="p in clinical.patients" :key="p.id" :value="p.id">
          {{ p.wardName }} {{ p.bedNo }} · {{ p.patientName }}
        </option>
      </select>
    </div>

    <div v-if="detail" class="grid gap-4 xl:grid-cols-3">
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1">
        <div class="mb-3 flex items-start justify-between gap-2">
          <div>
            <h3 class="text-xl font-semibold">{{ detail.patient.patientName }}</h3>
            <p class="text-sm text-slate-500">{{ detail.patient.inpatientNo }} · {{ detail.patient.idCard }}</p>
          </div>
          <span class="rounded-md px-2 py-1 text-xs font-bold text-white" :class="riskBadge">
            {{ RISK_LABELS[detail.patient.riskLevel] }}
          </span>
        </div>
        <p class="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{{ detail.patient.admissionDiagnosis }}</p>
        <div class="mt-4 space-y-2">
          <h4 class="text-sm font-semibold text-slate-800">MEWS 评分分解</h4>
          <div v-for="item in detail.mewsBreakdown" :key="item.item" class="flex items-center justify-between text-sm">
            <span class="text-slate-600">{{ item.item }}</span>
            <span class="font-semibold text-gulou-crimson">{{ item.score }} 分</span>
          </div>
          <div class="border-t pt-2 text-sm font-bold">合计 MEWS：{{ detail.patient.mewsScore }}</div>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
        <h4 class="mb-3 font-semibold text-slate-900">连续体征 / 检验恶化斜率时序</h4>
        <div ref="vitalsChartRef" class="h-80 w-full" />
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-1">
        <h4 class="mb-3 font-semibold text-slate-900">VTE 风险雷达</h4>
        <div ref="vteChartRef" class="h-72 w-full" />
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
        <h4 class="mb-3 font-semibold text-slate-900">检验危急值时序比对（乳酸 / 肌酐）</h4>
        <div ref="labChartRef" class="h-72 w-full" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import * as echarts from 'echarts'
import { useClinicalStore } from '@/stores/clinical'
import { RISK_LABELS } from '@/types'

const clinical = useClinicalStore()
const route = useRoute()
const patientId = ref('')
const detail = ref<Awaited<ReturnType<typeof clinical.fetchPatientVitals>> | null>(null)

const vitalsChartRef = ref<HTMLDivElement | null>(null)
const vteChartRef = ref<HTMLDivElement | null>(null)
const labChartRef = ref<HTMLDivElement | null>(null)
let charts: echarts.ECharts[] = []

const riskBadge = computed(() => {
  const level = detail.value?.patient.riskLevel
  if (level === 'RED_EXTREME') return 'bg-red-600'
  if (level === 'ORANGE_HIGH') return 'bg-orange-500'
  return 'bg-amber-500'
})

async function load() {
  if (!patientId.value) return
  detail.value = await clinical.fetchPatientVitals(patientId.value)
  await nextTick()
  renderCharts()
}

function disposeCharts() {
  charts.forEach((c) => c.dispose())
  charts = []
}

function renderCharts() {
  disposeCharts()
  if (!detail.value) return
  const times = detail.value.vitals.map((v) => v.time)

  if (vitalsChartRef.value) {
    const c = echarts.init(vitalsChartRef.value)
    c.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['心率', '收缩压', '舒张压', '血氧'] },
      grid: { left: 40, right: 24, top: 40, bottom: 30 },
      xAxis: { type: 'category', data: times },
      yAxis: [{ type: 'value', name: 'HR/BP' }, { type: 'value', name: 'SpO₂%', min: 80, max: 100 }],
      series: [
        { name: '心率', type: 'line', smooth: true, data: detail.value.vitals.map((v) => v.hr), itemStyle: { color: '#b91c1c' } },
        { name: '收缩压', type: 'line', smooth: true, data: detail.value.vitals.map((v) => v.sbp), itemStyle: { color: '#1e3a8a' } },
        { name: '舒张压', type: 'line', smooth: true, data: detail.value.vitals.map((v) => v.dbp), itemStyle: { color: '#64748b' } },
        { name: '血氧', type: 'line', yAxisIndex: 1, smooth: true, data: detail.value.vitals.map((v) => v.spo2), itemStyle: { color: '#059669' } },
      ],
    })
    charts.push(c)
  }

  if (vteChartRef.value) {
    const c = echarts.init(vteChartRef.value)
    c.setOption({
      radar: {
        indicator: detail.value.vteRadar.map((i) => ({ name: i.name, max: 5 })),
      },
      series: [
        {
          type: 'radar',
          data: [{ value: detail.value.vteRadar.map((i) => i.value), name: 'VTE', areaStyle: { color: 'rgba(185,28,28,0.25)' } }],
        },
      ],
    })
    charts.push(c)
  }

  if (labChartRef.value) {
    const c = echarts.init(labChartRef.value)
    c.setOption({
      tooltip: { trigger: 'axis' },
      legend: { data: ['乳酸 mmol/L', '肌酐 μmol/L'] },
      grid: { left: 40, right: 40, top: 40, bottom: 30 },
      xAxis: { type: 'category', data: times },
      yAxis: [{ type: 'value' }, { type: 'value' }],
      series: [
        { name: '乳酸 mmol/L', type: 'line', data: detail.value.vitals.map((v) => v.lactate), itemStyle: { color: '#ea580c' } },
        { name: '肌酐 μmol/L', type: 'bar', yAxisIndex: 1, data: detail.value.vitals.map((v) => v.creatinine), itemStyle: { color: '#1e3a8a' } },
      ],
    })
    charts.push(c)
  }
}

onMounted(async () => {
  if (!clinical.patients.length) await clinical.fetchPatients()
  const fromRoute = typeof route.params.id === 'string' ? route.params.id : ''
  patientId.value = fromRoute || clinical.patients[0]?.id || 'p-01'
  await load()
  window.addEventListener('resize', renderCharts)
})

watch(
  () => route.params.id,
  async (id) => {
    if (typeof id === 'string' && id) {
      patientId.value = id
      await load()
    }
  },
)

onUnmounted(() => {
  window.removeEventListener('resize', renderCharts)
  disposeCharts()
})
</script>
