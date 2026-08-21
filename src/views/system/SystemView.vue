<template>
  <div class="space-y-5">
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 class="font-semibold text-slate-900">系统总控与患者健康隐私安全审计</h3>
      <p class="mt-1 text-sm text-slate-500">国密 SM4 动态脱敏 · Feature Flags · 防篡改操作审计日志（演示）</p>
      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <div class="rounded-xl bg-slate-50 p-4">
          <div class="text-xs text-slate-500">脱敏样例 · 姓名</div>
          <div class="mt-1 font-mono text-lg">陈**</div>
        </div>
        <div class="rounded-xl bg-slate-50 p-4">
          <div class="text-xs text-slate-500">脱敏样例 · 身份证</div>
          <div class="mt-1 font-mono text-lg">320106********1118</div>
        </div>
        <div class="rounded-xl bg-slate-50 p-4">
          <div class="text-xs text-slate-500">脱敏样例 · 住院号</div>
          <div class="mt-1 font-mono text-lg">GL-INP-****-0888</div>
        </div>
      </div>
    </section>

    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 class="mb-3 font-semibold">近期审计日志</h3>
      <div class="overflow-x-auto">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b bg-slate-50 text-slate-600">
            <tr>
              <th class="px-3 py-2">时间</th>
              <th class="px-3 py-2">操作者</th>
              <th class="px-3 py-2">动作</th>
              <th class="px-3 py-2">目标患者</th>
              <th class="px-3 py-2">URI</th>
              <th class="px-3 py-2">状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="border-b border-slate-100">
              <td class="px-3 py-2">{{ log.time }}</td>
              <td class="px-3 py-2">{{ log.user }}</td>
              <td class="px-3 py-2">{{ log.action }}</td>
              <td class="px-3 py-2">{{ log.patient }}</td>
              <td class="px-3 py-2 font-mono text-xs">{{ log.uri }}</td>
              <td class="px-3 py-2">{{ log.status }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const logs = [
  { id: '1', time: '2026-08-21 18:22:01', user: 'admin', action: 'LOGIN_SUCCESS', patient: '—', uri: '/api/auth/login', status: 200 },
  { id: '2', time: '2026-08-21 18:22:18', user: 'doctor', action: 'VIEW_PATIENT_PHI', patient: 'GL-INP-2026-0888', uri: '/api/patients/p-01', status: 200 },
  { id: '3', time: '2026-08-21 18:23:05', user: 'rrt_expert', action: 'RRT_DISPATCH', patient: 'GL-INP-2026-0888', uri: '/api/rrt/dispatch', status: 200 },
  { id: '4', time: '2026-08-21 18:24:40', user: 'leader', action: 'EXPORT_DASHBOARD', patient: '—', uri: '/api/dashboard/stats', status: 200 },
]
</script>
