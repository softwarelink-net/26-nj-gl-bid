<template>
  <div class="page-shell relative overflow-hidden">
    <div class="pointer-events-none absolute inset-0">
      <div class="absolute -left-24 top-10 h-72 w-72 rounded-full bg-gulou-crimson/20 blur-3xl" />
      <div class="absolute right-0 top-32 h-80 w-80 rounded-full bg-gulou-navy/25 blur-3xl" />
      <div
        class="absolute inset-0 opacity-[0.07]"
        style="background-image: linear-gradient(#1e3a8a 1px, transparent 1px), linear-gradient(90deg, #1e3a8a 1px, transparent 1px); background-size: 48px 48px;"
      />
    </div>
    <div class="relative z-10 mx-auto flex min-h-[calc(100vh-40px)] max-w-6xl flex-col px-4 py-8 sm:px-6">
      <div class="mb-8 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-gulou-crimson to-gulou-navy text-lg font-bold text-white shadow-panel">
            鼓
          </div>
          <div>
            <h1 class="font-display text-xl font-bold tracking-wide text-slate-900 sm:text-2xl">南京鼓楼医院</h1>
            <p class="text-sm text-slate-600">高危病人筛查与管理系统 · JSZC-320100-JZCG-G2026-0273</p>
          </div>
        </div>
        <RouterLink
          v-if="showTenderLink"
          to="/tender"
          class="rounded-lg border border-white/40 bg-white/70 px-3 py-2 text-sm text-gulou-navy backdrop-blur transition hover:bg-white"
        >
          招标公告
        </RouterLink>
        <RouterLink
          v-else
          to="/login"
          class="rounded-lg border border-white/40 bg-white/70 px-3 py-2 text-sm text-gulou-crimson backdrop-blur transition hover:bg-white"
        >
          进入系统
        </RouterLink>
      </div>
      <RouterView />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, RouterLink, RouterView } from 'vue-router'

const route = useRoute()
const showTenderLink = computed(() => route.name !== 'tender')
</script>
