import type { Env, JwtPayload } from '../utils'
import { DEMO_PASSWORDS, json, maskIdCard, maskName, signJwt, writeAudit } from '../utils'

const FALLBACK_USERS = [
  {
    id: 'u-01',
    username: 'admin',
    full_name: '系统管理员',
    department_name: '医务处质控办公室',
    role: 'ROLE_SUPER_ADMIN',
    doctor_badge_no: 'GL-ADM-001',
  },
  {
    id: 'u-02',
    username: 'rrt_expert',
    full_name: '张主任医师',
    department_name: '重症医学科(ICU)/RRT总指挥',
    role: 'ROLE_RRT_LEADER',
    doctor_badge_no: 'GL-RRT-1008',
  },
  {
    id: 'u-03',
    username: 'doctor',
    full_name: '李主治',
    department_name: '心血管内科二病区',
    role: 'ROLE_CLINICAL_DOCTOR',
    doctor_badge_no: 'GL-DOC-2016',
  },
  {
    id: 'u-04',
    username: 'leader',
    full_name: '分管医疗院长',
    department_name: '南京鼓楼医院院领导班子',
    role: 'ROLE_DECISION_MAKER',
    doctor_badge_no: 'GL-LEAD-001',
  },
]

export async function handleLogin(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { username?: string; password?: string }
  const username = (body.username || '').trim()
  const password = body.password || ''

  if (!username || !password) {
    return json({ message: '账号或密码不能为空' }, 400)
  }

  if (DEMO_PASSWORDS[username] !== password) {
    await writeAudit(env.Allworld, {
      username,
      action: 'LOGIN_FAILED',
      uri: '/api/auth/login',
      status: 401,
      ip: request.headers.get('CF-Connecting-IP') || undefined,
    })
    return json({ message: '账号或密码错误' }, 401)
  }

  let user = FALLBACK_USERS.find((u) => u.username === username)
  try {
    const row = await env.Allworld.prepare(
      `SELECT id, username, full_name, department_name, role, doctor_badge_no, status
       FROM njgl_users WHERE username = ? LIMIT 1`,
    )
      .bind(username)
      .first<{
        id: string
        username: string
        full_name: string
        department_name: string
        role: string
        doctor_badge_no: string
        status: number
      }>()
    if (row && row.status !== 0) user = row
  } catch {
    // use fallback
  }

  if (!user) return json({ message: '用户不存在' }, 401)

  const token = await signJwt(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      fullName: user.full_name,
    },
    env.JWT_SECRET,
  )

  await writeAudit(env.Allworld, {
    userId: user.id,
    username: user.username,
    action: 'LOGIN_SUCCESS',
    uri: '/api/auth/login',
    status: 200,
    ip: request.headers.get('CF-Connecting-IP') || undefined,
  })

  return json({
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      departmentName: user.department_name,
      role: user.role,
      doctorBadgeNo: user.doctor_badge_no,
    },
  })
}

const FALLBACK_PATIENTS = [
  {
    id: 'p-01',
    inpatient_no: 'GL-INP-2026-0888',
    patient_name: '陈建国',
    id_card: '320106195803121118',
    gender: '男',
    age: 68,
    ward_name: '心血管内科二病区',
    bed_no: '12床',
    admission_diagnosis: '急性广泛前壁心肌梗死合并心源性休克',
    risk_level: 'RED_EXTREME',
    mews_score: 7,
    qsofa_score: 2,
    vte_risk_level: 'HIGH',
    attending_doctor_name: '李主治',
    latest_vital_hr: 128,
    latest_vital_sbp: 82,
    latest_vital_dbp: 52,
    latest_vital_spo2: 91.0,
    latest_vital_temp: 36.4,
    latest_vital_rr: 28,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-02',
    inpatient_no: 'GL-INP-2026-0889',
    patient_name: '王秀英',
    id_card: '32010619651120222X',
    gender: '女',
    age: 61,
    ward_name: '普外科重症监护区',
    bed_no: '03床',
    admission_diagnosis: '重症急性坏死性胰腺炎术后并发严重腹腔感染',
    risk_level: 'ORANGE_HIGH',
    mews_score: 4,
    qsofa_score: 1,
    vte_risk_level: 'HIGH',
    attending_doctor_name: '李主治',
    latest_vital_hr: 104,
    latest_vital_sbp: 110,
    latest_vital_dbp: 68,
    latest_vital_spo2: 95.0,
    latest_vital_temp: 38.8,
    latest_vital_rr: 22,
    status: 'IN_HOSPITAL',
  },
  {
    id: 'p-03',
    inpatient_no: 'GL-INP-2026-0890',
    patient_name: '张德明',
    id_card: '320106195007183335',
    gender: '男',
    age: 76,
    ward_name: '呼吸与危重症医学科',
    bed_no: '25床',
    admission_diagnosis: '慢阻肺急性加重(AECOPD)伴II型呼吸衰竭',
    risk_level: 'YELLOW_MEDIUM',
    mews_score: 3,
    qsofa_score: 0,
    vte_risk_level: 'MEDIUM',
    attending_doctor_name: '李主治',
    latest_vital_hr: 88,
    latest_vital_sbp: 134,
    latest_vital_dbp: 82,
    latest_vital_spo2: 93.0,
    latest_vital_temp: 37.1,
    latest_vital_rr: 20,
    status: 'IN_HOSPITAL',
  },
]

function mapPatient(row: (typeof FALLBACK_PATIENTS)[0], mask = true) {
  return {
    id: row.id,
    inpatientNo: row.inpatient_no,
    patientName: mask ? maskName(row.patient_name) : row.patient_name,
    idCard: mask ? maskIdCard(row.id_card) : row.id_card,
    gender: row.gender,
    age: row.age,
    wardName: row.ward_name,
    bedNo: row.bed_no,
    admissionDiagnosis: row.admission_diagnosis,
    riskLevel: row.risk_level,
    mewsScore: row.mews_score,
    qsofaScore: row.qsofa_score,
    vteRiskLevel: row.vte_risk_level,
    attendingDoctorName: row.attending_doctor_name,
    latestVitalHr: row.latest_vital_hr,
    latestVitalSbp: row.latest_vital_sbp,
    latestVitalDbp: row.latest_vital_dbp,
    latestVitalSpo2: row.latest_vital_spo2,
    latestVitalTemp: row.latest_vital_temp,
    latestVitalRr: row.latest_vital_rr,
    status: row.status,
  }
}

export async function handlePatients(request: Request, env: Env, auth: JwtPayload): Promise<Response> {
  const url = new URL(request.url)
  const ward = url.searchParams.get('ward')
  let rows = FALLBACK_PATIENTS
  try {
    const stmt = ward
      ? env.Allworld.prepare(`SELECT * FROM njgl_patients WHERE status = 'IN_HOSPITAL' AND ward_name = ?`).bind(ward)
      : env.Allworld.prepare(`SELECT * FROM njgl_patients WHERE status = 'IN_HOSPITAL'`)
    const result = await stmt.all<(typeof FALLBACK_PATIENTS)[0]>()
    if (result.results?.length) rows = result.results
  } catch {
    // fallback
  }

  await writeAudit(env.Allworld, {
    userId: auth.sub,
    username: auth.username,
    action: 'LIST_PATIENTS',
    uri: '/api/patients',
    status: 200,
  })

  return json({ patients: rows.map((r) => mapPatient(r, true)) })
}

export async function handleVitalsStream(
  _request: Request,
  env: Env,
  auth: JwtPayload,
  id: string,
): Promise<Response> {
  let row = FALLBACK_PATIENTS.find((p) => p.id === id) || FALLBACK_PATIENTS[0]
  try {
    const found = await env.Allworld.prepare(`SELECT * FROM njgl_patients WHERE id = ?`)
      .bind(id)
      .first<(typeof FALLBACK_PATIENTS)[0]>()
    if (found) row = found
  } catch {
    // fallback
  }

  const baseHr = row.latest_vital_hr || 90
  const baseSbp = row.latest_vital_sbp || 120
  const vitals = Array.from({ length: 24 }).map((_, i) => {
    const hour = String((i + new Date().getHours()) % 24).padStart(2, '0')
    const drift = Math.sin(i / 3) * 6
    return {
      time: `${hour}:00`,
      hr: Math.round(baseHr + drift + (i > 18 ? 8 : 0)),
      sbp: Math.round(baseSbp - (i > 18 ? 12 : 0) + drift),
      dbp: Math.round((row.latest_vital_dbp || 70) - (i > 18 ? 6 : 0)),
      spo2: Number(((row.latest_vital_spo2 || 96) - (i > 20 ? 3 : 0)).toFixed(1)),
      rr: Math.round((row.latest_vital_rr || 18) + (i > 18 ? 4 : 0)),
      temp: Number(((row.latest_vital_temp || 36.8) + (i % 5 === 0 ? 0.4 : 0)).toFixed(1)),
      lactate: Number((1.2 + (i > 18 ? 1.8 : 0.2)).toFixed(1)),
      creatinine: Number((88 + i * 0.8).toFixed(1)),
    }
  })

  await writeAudit(env.Allworld, {
    userId: auth.sub,
    username: auth.username,
    action: 'VIEW_VITALS_STREAM',
    patientNo: row.inpatient_no,
    uri: `/api/patients/${id}/vitals-stream`,
    status: 200,
  })

  return json({
    patient: mapPatient(row, true),
    vitals,
    mewsBreakdown: [
      { item: '心率', score: baseHr >= 130 ? 3 : baseHr >= 110 ? 2 : 1 },
      { item: '收缩压', score: baseSbp < 90 ? 3 : baseSbp < 100 ? 2 : 1 },
      { item: '呼吸频率', score: (row.latest_vital_rr || 18) >= 30 ? 3 : 2 },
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
  })
}

export async function handleAcknowledge(
  request: Request,
  env: Env,
  auth: JwtPayload,
  id: string,
): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as { clinicalActionTaken?: string }
  const action = body.clinicalActionTaken || '床旁确认并强化监护'
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19)

  try {
    await env.Allworld.prepare(
      `UPDATE njgl_alerts
       SET closure_status = 'ACKNOWLEDGED_TREATING',
           responded_at = ?,
           handler_doctor_name = ?,
           clinical_action_taken = ?
       WHERE id = ?`,
    )
      .bind(now, auth.fullName, action, id)
      .run()
  } catch {
    // ignore when local DB missing
  }

  await writeAudit(env.Allworld, {
    userId: auth.sub,
    username: auth.username,
    action: 'ACKNOWLEDGE_ALERT',
    uri: `/api/alerts/${id}/acknowledge`,
    status: 200,
  })

  return json({
    alert: {
      id,
      clinicalActionTaken: action,
      closureStatus: 'ACKNOWLEDGED_TREATING',
      handlerDoctorName: auth.fullName,
      respondedAt: now,
    },
  })
}

export async function handleRrtDispatch(request: Request, env: Env, auth: JwtPayload): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as {
    alertId?: string
    patientId?: string
    note?: string
  }
  const dispatchNo = `RRT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 900 + 100)}`
  const id = `rrt-${crypto.randomUUID().slice(0, 8)}`
  const dispatchTime = new Date().toISOString().replace('T', ' ').slice(0, 19)

  try {
    await env.Allworld.prepare(
      `INSERT INTO njgl_rrt_dispatches
       (id, dispatch_no, alert_id, patient_id, patient_name, requesting_ward, rrt_leader_id, rrt_leader_name, dispatch_time, diagnosis_impression, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'DISPATCHED')`,
    )
      .bind(
        id,
        dispatchNo,
        body.alertId || 'alt-01',
        body.patientId || 'p-01',
        '高危患者',
        '申请病区',
        auth.sub,
        auth.fullName,
        dispatchTime,
        body.note || '紧急床旁会诊',
      )
      .run()

    if (body.alertId) {
      await env.Allworld.prepare(`UPDATE njgl_alerts SET is_rrt_requested = 1, closure_status = 'RRT_ONSITE' WHERE id = ?`)
        .bind(body.alertId)
        .run()
    }
  } catch {
    // fallback response still returned
  }

  await writeAudit(env.Allworld, {
    userId: auth.sub,
    username: auth.username,
    action: 'RRT_DISPATCH',
    uri: '/api/rrt/dispatch',
    status: 200,
  })

  return json({
    dispatch: {
      id,
      dispatchNo,
      alertId: body.alertId || 'alt-01',
      patientId: body.patientId || 'p-01',
      patientName: '高危患者',
      requestingWard: '申请病区',
      rrtLeaderName: auth.fullName,
      dispatchTime,
      arrivalTime: null,
      diagnosisImpression: body.note || '紧急床旁会诊',
      transferDestination: null,
      status: 'DISPATCHED',
    },
  })
}

export async function handleDashboardStats(env: Env, auth: JwtPayload): Promise<Response> {
  let featureFlags: Record<string, string> = {
    FEATURE_AUTO_RRT_ESCALATION: 'true',
    FEATURE_SM4_PATIENT_MASKING: 'true',
    SLA_RED_ALERT_RESPONSE_MIN: '5',
  }

  try {
    const configs = await env.Allworld.prepare(`SELECT config_key, config_value FROM njgl_system_configs`).all<{
      config_key: string
      config_value: string
    }>()
    if (configs.results?.length) {
      featureFlags = Object.fromEntries(configs.results.map((c) => [c.config_key, c.config_value]))
    }
  } catch {
    // fallback flags
  }

  await writeAudit(env.Allworld, {
    userId: auth.sub,
    username: auth.username,
    action: 'DASHBOARD_STATS',
    uri: '/api/dashboard/stats',
    status: 200,
  })

  return json({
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
    featureFlags,
  })
}
