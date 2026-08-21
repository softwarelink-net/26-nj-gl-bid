<template>
  <div class="space-y-5">
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard label="在院高危病人" :value="stats?.totalHighRisk ?? 0" hint="全院动态在册" tone="navy" />
      <KpiCard label="红标极高危" :value="stats?.redCount ?? 0" hint="需 RRT/ICU 联动" tone="red" />
      <KpiCard label="危急值闭环率" :value="`${stats?.criticalClosureRate ?? 0}%`" hint="24h 处置达标" tone="green" />
      <KpiCard label="RRT 救治成功率" :value="`${stats?.rrtSuccessRate ?? 0}%`" hint="SLA 综合达标" tone="orange" />
    </div>

    <div class="grid gap-4 xl:grid-cols-3">
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-2">
        <h3 class="mb-2 font-semibold">各病区高危发生率</h3>
        <div ref="wardChartRef" class="h-72" />
      </section>
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 class="mb-2 font-semibold">MEWS / Sepsis / VTE 预警占比</h3>
        <div ref="pieChartRef" class="h-72" />
      </section>
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:col-span-2">
        <h3 class="mb-2 font-semibold">24 小时危急值处置闭环率走势</h3>
        <div ref="trendChartRef" class="h-72" />
      </section>
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 class="mb-2 font-semibold">RRT 救治成功率雷达</h3>
        <div ref="radarChartRef" class="h-72" />
      </section>
    </div>

    <div class="grid gap-4 lg:grid-cols-3">
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
        <h3 class="mb-3 font-semibold">实时红色极高危 / RRT 到场滚动通知</h3>
        <div class="max-h-56 space-y-2 overflow-auto">
          <div
            v-for="item in stats?.liveFeed || []"
            :key="item.id"
            class="flex items-start gap-3 rounded-xl border px-3 py-2"
            :class="item.level === 'RED' ? 'border-red-200 bg-red-50' : 'border-orange-200 bg-orange-50'"
          >
            <span class="mt-1 h-2.5 w-2.5 shrink-0 rounded-full animate-breathe" :class="item.level === 'RED' ? 'bg-red-500' : 'bg-orange-500'" />
            <div class="min-w-0 flex-1">
              <p class="text-sm text-slate-800">{{ item.text }}</p>
              <p class="text-xs text-slate-500">{{ item.time }}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 class="mb-3 font-semibold">Feature Flags 动态开关</h3>
        <div class="space-y-3">
          <label
            v-for="(val, key) in flags"
            :key="key"
            class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm"
          >
            <span class="pr-3 text-slate-700">{{ flagLabel(String(key)) }}</span>
            <input
              v-if="String(key).startsWith('FEATURE_')"
              type="checkbox"
              class="h-4 w-4"
              :checked="val === 'true'"
              @change="toggleFlag(String(key))"
            />
            <span v-else class="font-semibold text-gulou-navy">{{ val }} 分钟</span>
          </label>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { useClinicalStore } from '@/stores/clinical'

const KpiCard = defineComponent({
  name: 'KpiCard',
  props: {
    label: String,
    value: [String, Number],
    hint: String,
    tone: String,
  },
  setup(props) {
    const tones: Record<string, string> = {
      red: 'from-red-600 to-red-800',
      navy: 'from-blue-800 to-indigo-900',
      green: 'from-emerald-600 to-teal-800',
      orange: 'from-orange-500 to-amber-700',
    }
    return () =>
      h('div', { class: `rounded-2xl bg-gradient-to-br ${tones[props.tone || 'navy']} p-4 text-white shadow-sm` }, [
        h('div', { class: 'text-xs text-white/80' }, props.label),
        h('div', { class: 'mt-1 text-3xl font-bold' }, String(props.value)),
        h('div', { class: 'mt-1 text-xs text-white/70' }, props.hint),
      ])
  },
})

const clinical = useClinicalStore()
const stats = computed(() => clinical.stats)
const flags = reactive<Record<string, string>>({})

const wardChartRef = ref<HTMLDivElement | null>(null)
const pieChartRef = ref<HTMLDivElement | null>(null)
const trendChartRef = ref<HTMLDivElement | null>(null)
const radarChartRef = ref<HTMLDivElement | null>(null)
let charts: echarts.ECharts[] = []

function flagLabel(key: string) {
  if (key === 'FEATURE_AUTO_RRT_ESCALATION') return '自动 RRT 升级'
  if (key === 'FEATURE_SM4_PATIENT_MASKING') return '国密 SM4 脱敏'
  if (key === 'SLA_RED_ALERT_RESPONSE_MIN') return '红标响应 SLA'
  return key
}

function toggleFlag(key: string) {
  flags[key] = flags[key] === 'true' ? 'false' : 'true'
  if (clinical.stats) clinical.stats.featureFlags[key] = flags[key]
}

function dispose() {
  charts.forEach((c) => c.dispose())
  charts = []
}

function render() {
  dispose()
  if (!stats.value) return

  if (wardChartRef.value) {
    const c = echarts.init(wardChartRef.value)
    c.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 48, right: 16, top: 24, bottom: 40 },
      xAxis: { type: 'category', data: stats.value.wardRiskRates.map((w) => w.ward), axisLabel: { rotate: 20 } },
      yAxis: { type: 'value', name: '%' },
      series: [
        {
          type: 'bar',
          data: stats.value.wardRiskRates.map((w) => w.rate),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#b91c1c' },
              { offset: 1, color: '#1e3a8a' },
            ]),
          },
        },
      ],
    })
    charts.push(c)
  }

  if (pieChartRef.value) {
    const c = echarts.init(pieChartRef.value)
    c.setOption({
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['42%', '68%'],
          data: stats.value.mewsDistribution,
          label: { formatter: '{b}\n{d}%' },
          color: ['#b91c1c', '#ea580c', '#1e3a8a'],
        },
      ],
    })
    charts.push(c)
  }

  if (trendChartRef.value) {
    const c = echarts.init(trendChartRef.value)
    c.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 24, bottom: 30 },
      xAxis: { type: 'category', data: stats.value.closureTrend.map((i) => i.hour) },
      yAxis: { type: 'value', min: 80, max: 100, name: '%' },
      series: [
        {
          type: 'line',
          smooth: true,
          areaStyle: { color: 'rgba(30,58,138,0.15)' },
          data: stats.value.closureTrend.map((i) => i.rate),
          itemStyle: { color: '#1e3a8a' },
        },
      ],
    })
    charts.push(c)
  }

  if (radarChartRef.value) {
    const c = echarts.init(radarChartRef.value)
    c.setOption({
      radar: {
        indicator: stats.value.rrtRadar.map((i) => ({ name: i.indicator, max: 100 })),
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              value: stats.value.rrtRadar.map((i) => i.score),
              areaStyle: { color: 'rgba(185,28,28,0.25)' },
              lineStyle: { color: '#b91c1c' },
            },
          ],
        },
      ],
    })
    charts.push(c)
  }
}

onMounted(async () => {
  await clinical.fetchDashboard()
  Object.assign(flags, clinical.stats?.featureFlags || {})
  await nextTick()
  render()
  window.addEventListener('resize', render)
})

watch(stats, async () => {
  Object.assign(flags, clinical.stats?.featureFlags || {})
  await nextTick()
  render()
})

onUnmounted(() => {
  window.removeEventListener('resize', render)
  dispose()
})
</script>
