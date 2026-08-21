<template>
  <div class="mx-auto w-full max-w-md">
    <div class="overflow-hidden rounded-2xl border border-white/50 bg-white/85 shadow-panel backdrop-blur">
      <div class="bg-gradient-to-r from-gulou-crimson to-gulou-navy px-6 py-5 text-white">
        <h2 class="font-display text-xl font-bold">医护身份认证</h2>
        <p class="mt-1 text-sm text-red-100/90">JWT + D1 动态鉴权 · 四级 RBAC 路由拦截</p>
      </div>
      <form class="space-y-4 p-6" @submit.prevent="onSubmit">
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">登录账号</label>
          <input
            v-model="username"
            type="text"
            autocomplete="username"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none ring-gulou-navy focus:ring-2"
            placeholder="admin / rrt_expert / doctor / leader"
          />
        </div>
        <div>
          <label class="mb-1 block text-sm font-medium text-slate-700">密码</label>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            class="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none ring-gulou-navy focus:ring-2"
            placeholder="请输入演示密码"
          />
        </div>
        <p v-if="error" class="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{{ error }}</p>
        <button
          type="submit"
          class="w-full rounded-lg bg-gradient-to-r from-gulou-crimson to-gulou-navy py-2.5 font-semibold text-white shadow hover:opacity-95 disabled:opacity-60"
          :disabled="loading"
        >
          {{ loading ? '鉴权中…' : '进入高危管控平台' }}
        </button>
      </form>
      <div class="border-t border-slate-100 bg-slate-50 px-6 py-4 text-xs text-slate-600">
        <p class="mb-2 font-medium text-slate-800">演示账号速查</p>
        <ul class="space-y-1">
          <li>质控超管 admin / Admin@2026</li>
          <li>RRT队长 rrt_expert / Rrt@2026</li>
          <li>病区主治 doctor / Doctor@2026</li>
          <li>业务院长 leader / Leader@2026</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('admin')
const password = ref('Admin@2026')
const loading = ref(false)
const error = ref('')

async function onSubmit() {
  loading.value = true
  error.value = ''
  try {
    await auth.login(username.value.trim(), password.value)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    await router.replace(redirect)
  } catch (e) {
    // Local demo fallback when Worker is offline
    const demoMap: Record<string, { password: string; user: import('@/types').AuthUser }> = {
      admin: {
        password: 'Admin@2026',
        user: {
          id: 'u-01',
          username: 'admin',
          fullName: '系统管理员',
          departmentName: '医务处质控办公室',
          role: 'ROLE_SUPER_ADMIN',
          doctorBadgeNo: 'GL-ADM-001',
        },
      },
      rrt_expert: {
        password: 'Rrt@2026',
        user: {
          id: 'u-02',
          username: 'rrt_expert',
          fullName: '张主任医师',
          departmentName: '重症医学科(ICU)/RRT总指挥',
          role: 'ROLE_RRT_LEADER',
          doctorBadgeNo: 'GL-RRT-1008',
        },
      },
      doctor: {
        password: 'Doctor@2026',
        user: {
          id: 'u-03',
          username: 'doctor',
          fullName: '李主治',
          departmentName: '心血管内科二病区',
          role: 'ROLE_CLINICAL_DOCTOR',
          doctorBadgeNo: 'GL-DOC-2016',
        },
      },
      leader: {
        password: 'Leader@2026',
        user: {
          id: 'u-04',
          username: 'leader',
          fullName: '分管医疗院长',
          departmentName: '南京鼓楼医院院领导班子',
          role: 'ROLE_DECISION_MAKER',
          doctorBadgeNo: 'GL-LEAD-001',
        },
      },
    }
    const hit = demoMap[username.value.trim()]
    if (hit && hit.password === password.value) {
      const { setSession } = await import('@/utils/api')
      const token = `demo.${btoa(hit.user.username)}.${Date.now()}`
      setSession(token, hit.user)
      auth.hydrate()
      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
      await router.replace(redirect)
    } else {
      error.value = e instanceof Error ? e.message : '登录失败'
    }
  } finally {
    loading.value = false
  }
}
</script>
