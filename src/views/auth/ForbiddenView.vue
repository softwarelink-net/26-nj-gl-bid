<template>
  <div class="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-panel">
    <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-2xl font-bold text-amber-700">
      403
    </div>
    <h2 class="text-xl font-semibold text-slate-900">无访问权限</h2>
    <p class="mt-2 text-sm text-slate-600">当前角色无权访问该模块，请联系医务处质控办开通权限，或切换演示账号。</p>
    <RouterLink to="/dashboard" class="mt-6 inline-block rounded-lg bg-gulou-navy px-4 py-2 text-sm text-white">
      返回态势大屏
    </RouterLink>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'
</script>
