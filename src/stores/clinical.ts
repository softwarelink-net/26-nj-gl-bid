import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AlertItem, DashboardStats, Patient, RrtDispatch } from '@/types'
import { apiRequest } from '@/utils/api'

export const useClinicalStore = defineStore('clinical', () => {
  const patients = ref<Patient[]>([])
  const alerts = ref<AlertItem[]>([])
  const dispatches = ref<RrtDispatch[]>([])
  const stats = ref<DashboardStats | null>(null)
  const loading = ref(false)
  const error = ref('')

  async function fetchPatients(ward?: string) {
    loading.value = true
    error.value = ''
    try {
      const q = ward ? `?ward=${encodeURIComponent(ward)}` : ''
      const data = await apiRequest<{ patients: Patient[] }>(`/api/patients${q}`)
      patients.value = data.patients
    } catch (e) {
      error.value = e instanceof Error ? e.message : '加载失败'
      // offline demo fallback
      patients.value = DEMO_PATIENTS
    } finally {
      loading.value = false
    }
  }

  async function fetchPatientVitals(id: string) {
    try {
      return await apiRequest<{
        patient: Patient
        vitals: { time: string; hr: number; sbp: number; dbp: number; spo2: number; rr: number; temp: number; lactate?: number; creatinine?: number }[]
        mewsBreakdown: { item: string; score: number }[]
        vteRadar: { name: string; value: number }[]
      }>(`/api/patients/${id}/vitals-stream`)
    } catch {
      return buildDemoVitals(id)
    }
  }

  async function acknowledgeAlert(id: string, action: string) {
    try {
      return await apiRequest<{ alert: AlertItem }>(`/api/alerts/${id}/acknowledge`, {
        method: 'POST',
        body: JSON.stringify({ clinicalActionTaken: action }),
      })
    } catch {
      return { alert: alerts.value.find((a) => a.id === id)! }
    }
  }

  async function dispatchRrt(payload: { alertId: string; patientId: string; note?: string }) {
    try {
      return await apiRequest<{ dispatch: RrtDispatch }>('/api/rrt/dispatch', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      return { dispatch: DEMO_DISPATCHES[0] }
    }
  }

  async function fetchDashboard() {
    loading.value = true
    try {
      stats.value = await apiRequest<DashboardStats>('/api/dashboard/stats')
    } catch {
      stats.value = DEMO_STATS
      patients.value = DEMO_PATIENTS
      alerts.value = DEMO_ALERTS
      dispatches.value = DEMO_DISPATCHES
    } finally {
      loading.value = false
    }
  }

  async function fetchOpsBundle() {
    await fetchDashboard()
    if (!alerts.value.length) alerts.value = DEMO_ALERTS
    if (!dispatches.value.length) dispatches.value = DEMO_DISPATCHES
  }

  return {
    patients,
    alerts,
    dispatches,
    stats,
    loading,
    error,
    fetchPatients,
    fetchPatientVitals,
    acknowledgeAlert,
    dispatchRrt,
    fetchDashboard,
    fetchOpsBundle,
  }
})

const DEMO_PATIENTS: Patient[] = [
  {
    id: 'p-01',
    inpatientNo: 'GL-INP-2026-0888',
    patientName: '陈**',
    idCard: '320106********1118',
    gender: '男',
    age: 68,
    wardName: '心血管内科二病区',
    bedNo: '12床',
    admissionDiagnosis: '急性广泛前壁心肌梗死合并心源性休克',
    riskLevel: 'RED_EXTREME',
    mewsScore: 7,
    qsofaScore: 2,
    vteRiskLevel: 'HIGH',
    attendingDoctorName: '李主治',
    latestVitalHr: 128,
    latestVitalSbp: 82,
    latestVitalDbp: 52,
    latestVitalSpo2: 91,
    latestVitalTemp: 36.4,
    latestVitalRr: 28,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-02',
    inpatientNo: 'GL-INP-2026-0889',
    patientName: '王**',
    idCard: '320106********222X',
    gender: '女',
    age: 61,
    wardName: '普外科重症监护区',
    bedNo: '03床',
    admissionDiagnosis: '重症急性坏死性胰腺炎术后并发严重腹腔感染',
    riskLevel: 'ORANGE_HIGH',
    mewsScore: 4,
    qsofaScore: 1,
    vteRiskLevel: 'HIGH',
    attendingDoctorName: '李主治',
    latestVitalHr: 104,
    latestVitalSbp: 110,
    latestVitalDbp: 68,
    latestVitalSpo2: 95,
    latestVitalTemp: 38.8,
    latestVitalRr: 22,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-03',
    inpatientNo: 'GL-INP-2026-0890',
    patientName: '张**',
    idCard: '320106********3335',
    gender: '男',
    age: 76,
    wardName: '呼吸与危重症医学科',
    bedNo: '25床',
    admissionDiagnosis: '慢阻肺急性加重(AECOPD)伴II型呼吸衰竭',
    riskLevel: 'YELLOW_MEDIUM',
    mewsScore: 3,
    qsofaScore: 0,
    vteRiskLevel: 'MEDIUM',
    attendingDoctorName: '李主治',
    latestVitalHr: 88,
    latestVitalSbp: 134,
    latestVitalDbp: 82,
    latestVitalSpo2: 93,
    latestVitalTemp: 37.1,
    latestVitalRr: 20,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-04',
    inpatientNo: 'GL-INP-2026-0891',
    patientName: '赵**',
    idCard: '320102********4456',
    gender: '男',
    age: 54,
    wardName: '急诊抢救室',
    bedNo: '抢救02床',
    admissionDiagnosis: '严重多发伤合并失血性休克',
    riskLevel: 'RED_EXTREME',
    mewsScore: 8,
    qsofaScore: 2,
    vteRiskLevel: 'HIGH',
    attendingDoctorName: '急诊值班',
    latestVitalHr: 136,
    latestVitalSbp: 78,
    latestVitalDbp: 48,
    latestVitalSpo2: 89,
    latestVitalTemp: 35.9,
    latestVitalRr: 30,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-05',
    inpatientNo: 'GL-INP-2026-0892',
    patientName: '刘**',
    idCard: '320104********5567',
    gender: '女',
    age: 72,
    wardName: '神经内科病区',
    bedNo: '08床',
    admissionDiagnosis: '大面积脑梗死伴意识障碍',
    riskLevel: 'ORANGE_HIGH',
    mewsScore: 5,
    qsofaScore: 1,
    vteRiskLevel: 'HIGH',
    attendingDoctorName: '神经科值班',
    latestVitalHr: 96,
    latestVitalSbp: 168,
    latestVitalDbp: 98,
    latestVitalSpo2: 94,
    latestVitalTemp: 37.6,
    latestVitalRr: 18,
    status: 'IN_HOSPITAL',
  },
]

const DEMO_ALERTS: AlertItem[] = [
  {
    id: 'alt-01',
    alertNo: 'ALT-GL-20260817-001',
    patientId: 'p-01',
    patientName: '陈**',
    wardName: '心血管内科二病区',
    bedNo: '12床',
    triggerSource: 'MEWS_THRESHOLD',
    alertLevel: 'RED',
    triggerDetail: '【红色极高危】MEWS评分升至7分；血压骤降至 82/52mmHg，心率 128bpm，血氧 91%，疑似心源性休克加重！',
    isRrtRequested: true,
    responseDeadline: new Date(Date.now() + 4 * 60 * 1000).toISOString(),
    closureStatus: 'RRT_ONSITE',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'alt-02',
    alertNo: 'ALT-GL-20260817-002',
    patientId: 'p-02',
    patientName: '王**',
    wardName: '普外科重症监护区',
    bedNo: '03床',
    triggerSource: 'CRITICAL_LAB_VALUE',
    alertLevel: 'ORANGE',
    triggerDetail: '【检验危急值】降钙素原(PCT) 18.5 ng/mL (>2.0)；血乳酸 3.8 mmol/L，需警惕脓毒症休克进展。',
    isRrtRequested: false,
    responseDeadline: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
    closureStatus: 'ACKNOWLEDGED_TREATING',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'alt-03',
    alertNo: 'ALT-GL-20260821-003',
    patientId: 'p-04',
    patientName: '赵**',
    wardName: '急诊抢救室',
    bedNo: '抢救02床',
    triggerSource: 'MONITOR_VITALS_DROP',
    alertLevel: 'RED',
    triggerDetail: '【监护跌落】收缩压持续<80mmHg，血氧 89%，MEWS=8，请立即床旁确认并呼叫RRT。',
    isRrtRequested: false,
    responseDeadline: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    closureStatus: 'PENDING',
    createdAt: new Date().toISOString(),
  },
]

const DEMO_DISPATCHES: RrtDispatch[] = [
  {
    id: 'rrt-01',
    dispatchNo: 'RRT-20260817-001',
    alertId: 'alt-01',
    patientId: 'p-01',
    patientName: '陈**',
    requestingWard: '心血管内科二病区',
    rrtLeaderName: '张主任医师',
    dispatchTime: '2026-08-17 18:25:00',
    arrivalTime: '2026-08-17 18:29:15',
    diagnosisImpression: '急性心梗合并严重心泵衰竭与低灌注，已行紧急气管插管与血管活性药物静脉泵入。',
    transferDestination: '紧急转入重症医学科(ICU-A区)',
    status: 'PROCESSING',
  },
]

const DEMO_STATS: DashboardStats = {
  totalHighRisk: 5,
  redCount: 2,
  orangeCount: 2,
  yellowCount: 1,
  pendingAlerts: 2,
  rrtActive: 1,
  criticalClosureRate: 92.6,
  rrtSuccessRate: 96.4,
  wardRiskRates: [
    { ward: '急诊抢救室', rate: 18.2, count: 1 },
    { ward: '心血管内科', rate: 12.5, count: 1 },
    { ward: '普外重症', rate: 9.8, count: 1 },
    { ward: '呼吸危重症', rate: 7.4, count: 1 },
    { ward: '神经内科', rate: 6.1, count: 1 },
    { ward: 'ICU', rate: 22.0, count: 0 },
  ],
  mewsDistribution: [
    { name: 'MEWS≥5', value: 3 },
    { name: 'qSOFA≥2', value: 2 },
    { name: 'VTE高危', value: 4 },
  ],
  closureTrend: [
    { hour: '00:00', rate: 88 },
    { hour: '04:00', rate: 90 },
    { hour: '08:00', rate: 93 },
    { hour: '12:00', rate: 91 },
    { hour: '16:00', rate: 94 },
    { hour: '20:00', rate: 92 },
    { hour: '23:00', rate: 93 },
  ],
  rrtRadar: [
    { indicator: '5分钟响应', score: 96 },
    { indicator: '床旁到达', score: 94 },
    { indicator: '转ICU核准', score: 91 },
    { indicator: '抢救成功率', score: 97 },
    { indicator: '闭环完整度', score: 93 },
  ],
  liveFeed: [
    { id: '1', text: '急诊抢救02床 赵** MEWS=8 红色极高危触发', level: 'RED', time: '刚刚' },
    { id: '2', text: '心内二病区12床 RRT已到场，准备转入ICU-A', level: 'RED', time: '4分钟前' },
    { id: '3', text: '普外重症03床 PCT危急值已确认处置中', level: 'ORANGE', time: '12分钟前' },
  ],
  featureFlags: {
    FEATURE_AUTO_RRT_ESCALATION: 'true',
    FEATURE_SM4_PATIENT_MASKING: 'true',
    SLA_RED_ALERT_RESPONSE_MIN: '5',
  },
}

function buildDemoVitals(id: string) {
  const patient = DEMO_PATIENTS.find((p) => p.id === id) || DEMO_PATIENTS[0]
  const baseHr = patient.latestVitalHr || 90
  const baseSbp = patient.latestVitalSbp || 120
  const vitals = Array.from({ length: 24 }).map((_, i) => {
    const t = new Date(Date.now() - (23 - i) * 60 * 60 * 1000)
    const drift = Math.sin(i / 3) * 6
    return {
      time: `${String(t.getHours()).padStart(2, '0')}:00`,
      hr: Math.round(baseHr + drift + (i > 18 ? 8 : 0)),
      sbp: Math.round(baseSbp - (i > 18 ? 12 : 0) + drift),
      dbp: Math.round((patient.latestVitalDbp || 70) - (i > 18 ? 6 : 0)),
      spo2: Number(((patient.latestVitalSpo2 || 96) - (i > 20 ? 3 : 0) + Math.random()).toFixed(1)),
      rr: Math.round((patient.latestVitalRr || 18) + (i > 18 ? 4 : 0)),
      temp: Number(((patient.latestVitalTemp || 36.8) + (i % 5 === 0 ? 0.4 : 0)).toFixed(1)),
      lactate: Number((1.2 + (i > 18 ? 1.8 : 0.2) + Math.random() * 0.3).toFixed(1)),
      creatinine: Number((88 + i * 0.8).toFixed(1)),
    }
  })
  return {
    patient,
    vitals,
    mewsBreakdown: [
      { item: '心率', score: baseHr >= 130 ? 3 : baseHr >= 110 ? 2 : 1 },
      { item: '收缩压', score: baseSbp < 90 ? 3 : baseSbp < 100 ? 2 : 1 },
      { item: '呼吸频率', score: (patient.latestVitalRr || 18) >= 30 ? 3 : 2 },
      { item: '体温', score: 0 },
      { item: 'AVPU', score: 1 },
    ],
    vteRadar: [
      { name: '活动受限', value: 4 },
      { name: '手术创伤', value: 3 },
      { name: '高龄', value: 3 },
      { name: '感染炎症', value: 4 },
      { name: '肿瘤病史', value: 1 },
      { name: '既往VTE', value: 2 },
    ],
  }
}
