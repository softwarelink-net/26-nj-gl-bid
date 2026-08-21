<template>
  <div class="space-y-5">
    <div class="grid gap-4 lg:grid-cols-3">
      <section class="rounded-2xl border border-red-200 bg-gradient-to-br from-red-600 to-red-800 p-5 text-white shadow-panel lg:col-span-1">
        <div class="text-sm text-red-100">红色极高危 SLA 倒计时</div>
        <div class="mt-2 font-display text-5xl font-bold tabular-nums">{{ countdownText }}</div>
        <p class="mt-3 text-sm text-red-100/90">法定响应时限 5 分钟 · 超时自动升级 RRT（Feature Flag 可控）</p>
        <div class="mt-4 rounded-xl bg-white/10 p-3 text-sm">
          <div class="font-semibold">{{ activeAlert?.alertNo || '暂无待响应红标' }}</div>
          <p class="mt-1 text-red-50/90">{{ activeAlert?.triggerDetail || '当前无 PENDING 红色警报' }}</p>
        </div>
      </section>

      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <h3 class="mb-3 font-semibold text-slate-900">预警确认与床旁处置闭环</h3>
        <div class="space-y-3">
          <article
            v-for="alert in clinical.alerts"
            :key="alert.id"
            class="rounded-xl border p-4"
            :class="alert.alertLevel === 'RED' ? 'border-red-200 bg-red-50/50' : 'border-orange-200 bg-orange-50/40'"
          >
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div class="text-sm font-semibold text-slate-900">
                  {{ alert.patientName }} · {{ alert.wardName }} {{ alert.bedNo }}
                </div>
                <div class="mt-1 text-xs text-slate-500">{{ alert.alertNo }} · {{ alert.triggerSource }} · {{ alert.closureStatus }}</div>
                <p class="mt-2 text-sm text-slate-700">{{ alert.triggerDetail }}</p>
              </div>
              <span class="rounded px-2 py-0.5 text-xs font-bold text-white" :class="alert.alertLevel === 'RED' ? 'bg-red-600' : 'bg-orange-500'">
                {{ alert.alertLevel }}
              </span>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <input
                v-model="actions[alert.id]"
                class="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                placeholder="录入处置：补液 / 多巴胺 / 床旁心电图…"
              />
              <button
                type="button"
                class="rounded-lg bg-gulou-navy px-3 py-1.5 text-sm text-white"
                @click="onAck(alert.id)"
              >
                床旁确认
              </button>
              <button
                type="button"
                class="rounded-lg bg-gulou-crimson px-3 py-1.5 text-sm text-white"
                @click="onRrt(alert)"
              >
                一键呼叫 RRT
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 class="font-semibold text-slate-900">RRT 调度与抢救医嘱包</h3>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="pack in orderPacks"
            :key="pack"
            type="button"
            class="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs hover:border-gulou-crimson hover:text-gulou-crimson"
            @click="selectedPack = pack"
          >
            {{ pack }}
          </button>
        </div>
      </div>
      <p v-if="selectedPack" class="mb-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
        已选择医嘱包：<strong>{{ selectedPack }}</strong>（演示下发，不对接真实 HIS）
      </p>
      <div class="overflow-x-auto">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-slate-600">
            <tr>
              <th class="px-3 py-2">调度单号</th>
              <th class="px-3 py-2">患者</th>
              <th class="px-3 py-2">申请病区</th>
              <th class="px-3 py-2">队长</th>
              <th class="px-3 py-2">到达时间</th>
              <th class="px-3 py-2">转归</th>
              <th class="px-3 py-2">状态</th>
              <th class="px-3 py-2">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in clinical.dispatches" :key="d.id" class="border-b border-slate-100">
              <td class="px-3 py-2 font-medium">{{ d.dispatchNo }}</td>
              <td class="px-3 py-2">{{ d.patientName }}</td>
              <td class="px-3 py-2">{{ d.requestingWard }}</td>
              <td class="px-3 py-2">{{ d.rrtLeaderName }}</td>
              <td class="px-3 py-2">{{ d.arrivalTime || '—' }}</td>
              <td class="px-3 py-2">{{ d.transferDestination || '原地强化监护' }}</td>
              <td class="px-3 py-2">
                <span class="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">{{ d.status }}</span>
              </td>
              <td class="px-3 py-2">
                <button
                  type="button"
                  class="text-xs font-medium text-gulou-crimson hover:underline"
                  @click="checkIn(d.id)"
                >
                  到达打卡
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="toast" class="mt-3 text-sm text-emerald-700">{{ toast }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useClinicalStore } from '@/stores/clinical'
import type { AlertItem } from '@/types'

const clinical = useClinicalStore()
const actions = reactive<Record<string, string>>({})
const toast = ref('')
const selectedPack = ref('')
const now = ref(Date.now())
let timer: number | undefined

const orderPacks = [
  '心源性休克抢救包',
  '脓毒症 Bundle',
  '气道紧急建立包',
  '血管活性药物泵入包',
]

const activeAlert = computed(() =>
  clinical.alerts.find((a) => a.alertLevel === 'RED' && a.closureStatus === 'PENDING') ||
  clinical.alerts.find((a) => a.alertLevel === 'RED') ||
  clinical.alerts[0],
)

const countdownText = computed(() => {
  if (!activeAlert.value) return '05:00'
  const deadline = new Date(activeAlert.value.responseDeadline).getTime()
  const remain = Math.max(0, deadline - now.value)
  const m = Math.floor(remain / 60000)
  const s = Math.floor((remain % 60000) / 1000)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
})

async function onAck(id: string) {
  const action = actions[id] || '床旁确认并启动强化监护'
  await clinical.acknowledgeAlert(id, action)
  const target = clinical.alerts.find((a) => a.id === id)
  if (target) {
    target.closureStatus = 'ACKNOWLEDGED_TREATING'
    target.clinicalActionTaken = action
  }
  toast.value = `预警 ${id} 已确认处置`
}

async function onRrt(alert: AlertItem) {
  const { dispatch } = await clinical.dispatchRrt({
    alertId: alert.id,
    patientId: alert.patientId,
    note: selectedPack.value || '紧急床旁会诊',
  })
  alert.isRrtRequested = true
  if (!clinical.dispatches.find((d) => d.id === dispatch.id)) {
    clinical.dispatches.unshift(dispatch)
  }
  toast.value = `已发起 RRT 呼叫：${dispatch.dispatchNo}`
}

function checkIn(id: string) {
  const d = clinical.dispatches.find((x) => x.id === id)
  if (!d) return
  d.arrivalTime = new Date().toLocaleString('zh-CN', { hour12: false })
  d.status = 'PROCESSING'
  toast.value = `RRT 专家已到达打卡：${d.dispatchNo}`
}

onMounted(async () => {
  await clinical.fetchOpsBundle()
  if (!clinical.alerts.length) await clinical.fetchDashboard()
  timer = window.setInterval(() => {
    now.value = Date.now()
  }, 1000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})
</script>
