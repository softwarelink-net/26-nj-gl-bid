<template>
  <article class="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-panel backdrop-blur">
    <header class="border-b border-slate-100 bg-gradient-to-r from-red-50 via-white to-blue-50 px-6 py-6 sm:px-8">
      <p class="text-xs font-semibold uppercase tracking-[0.18em] text-gulou-crimson">江苏政府采购 · 公开招标</p>
      <h2 class="mt-2 font-display text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
        南京鼓楼医院高危病人筛查与管理系统采购公告
      </h2>
      <p class="mt-2 text-sm text-slate-600">项目编号：JSZC-320100-JZCG-G2026-0273 · 发布时间：2026-08-17 18:22</p>
    </header>

    <div class="space-y-6 px-6 py-6 sm:px-8">
      <section v-for="block in sections" :key="block.title">
        <h3 class="mb-2 border-l-4 border-gulou-crimson pl-3 font-semibold text-slate-900">{{ block.title }}</h3>
        <div class="rounded-xl bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700 whitespace-pre-line">{{ block.body }}</div>
      </section>

      <section>
        <h3 class="mb-2 border-l-4 border-gulou-navy pl-3 font-semibold text-slate-900">7. 技术要点</h3>
        <ul class="list-disc space-y-2 rounded-xl bg-slate-50 px-8 py-4 text-sm leading-7 text-slate-700">
          <li v-for="item in techPoints" :key="item">{{ item }}</li>
        </ul>
      </section>

      <section>
        <h3 class="mb-2 border-l-4 border-gulou-navy pl-3 font-semibold text-slate-900">8. 技术创新性</h3>
        <ul class="list-disc space-y-2 rounded-xl bg-slate-50 px-8 py-4 text-sm leading-7 text-slate-700">
          <li v-for="item in innovations" :key="item">{{ item }}</li>
        </ul>
      </section>

      <section class="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
        <h3 class="font-semibold text-gulou-navy">苏采云投标指引</h3>
        <p class="mt-2 text-sm leading-7 text-slate-700">
          请登录江苏省政府采购“苏采云”系统，按项目编号 <strong>JSZC-320100-JZCG-G2026-0273</strong> 检索本项目，
          在投标截止时间 <strong>2026年9月8日14:00</strong> 前提交电子投标文件。预算金额70万元，最高限价65万元，
          合同履行期限为合同签订后90天内完成开发及验收。采购代理机构：南京市公共资源交易中心。
        </p>
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
const sections = [
  { title: '1. 标题', body: '南京鼓楼医院高危病人筛查与管理系统采购公告' },
  { title: '2. 项目发包方', body: '南京鼓楼医院' },
  { title: '3. 项目编号', body: 'JSZC-320100-JZCG-G2026-0273' },
  { title: '4. 项目发布时间', body: '2026-08-17 18:22' },
  {
    title: '5. 关键词',
    body: '南京鼓楼医院, 高危病人筛查, 医疗风险防范, 医院信息化管理系统, JSZC-320100-JZCG-G2026-0273, 医疗质量安全, 江苏政府采购',
  },
  {
    title: '6. 摘要',
    body: '南京鼓楼医院公开招标高危病人筛查与管理系统，预算金额70万元，最高限价65万元，采购代理机构为南京市公共资源交易中心。项目旨在强化急诊和住院高危病人质量安全管控，规范高危病人诊疗全流程，有效防范医疗风险。合同履行期限为合同签订后90天内完成开发及验收，投标文件提交截止时间为2026年9月8日14:00。',
  },
]

const techPoints = [
  '急诊与住院多源体征/检验危急值流式接入：秒级获取患者心率、血压、血氧及关键生化指标异动。',
  'MEWS/qSOFA/VTE 多量表临床辅助决策算法：自动计算恶化风险分级，杜绝警报疲劳。',
  '高危预警-快速反应团队(RRT)联动闭环：支持 5 分钟超时督办、多学科床旁会诊与绿色转科流转。',
  '信创国密脱敏与极简 Serverless 架构：敏感就诊信息国密 SM4 动态脱敏，基于 Cloudflare Workers + D1 实现低成本零运维。',
]

const innovations = [
  '顶级三甲医院全院级医疗安全数字孪生驾驶舱：宏观呈现各病区高危发生率、SLA 抢救达标率与危重症转归轨迹。',
  '共享 Worker 独立隔离架构：严格保证独立 R2 桶与 D1 表前缀，确保单站点更新绝不干扰平台其他业务站点。',
]
</script>
