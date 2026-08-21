export type UserRole =
  | 'ROLE_SUPER_ADMIN'
  | 'ROLE_RRT_LEADER'
  | 'ROLE_CLINICAL_DOCTOR'
  | 'ROLE_DECISION_MAKER'

export type RiskLevel = 'RED_EXTREME' | 'ORANGE_HIGH' | 'YELLOW_MEDIUM'

export interface AuthUser {
  id: string
  username: string
  fullName: string
  departmentName: string
  role: UserRole
  doctorBadgeNo: string
}

export interface Patient {
  id: string
  inpatientNo: string
  patientName: string
  idCard: string
  gender: string
  age: number
  wardName: string
  bedNo: string
  admissionDiagnosis: string
  riskLevel: RiskLevel
  mewsScore: number
  qsofaScore: number
  vteRiskLevel: string
  attendingDoctorName: string
  latestVitalHr: number | null
  latestVitalSbp: number | null
  latestVitalDbp: number | null
  latestVitalSpo2: number | null
  latestVitalTemp: number | null
  latestVitalRr: number | null
  status: string
}

export interface AlertItem {
  id: string
  alertNo: string
  patientId: string
  patientName: string
  wardName: string
  bedNo: string
  triggerSource: string
  alertLevel: 'RED' | 'ORANGE' | 'YELLOW'
  triggerDetail: string
  isRrtRequested: boolean
  responseDeadline: string
  respondedAt?: string | null
  handlerDoctorName?: string | null
  clinicalActionTaken?: string | null
  closureStatus: string
  createdAt: string
}

export interface RrtDispatch {
  id: string
  dispatchNo: string
  alertId: string
  patientId: string
  patientName: string
  requestingWard: string
  rrtLeaderName: string
  dispatchTime: string
  arrivalTime?: string | null
  diagnosisImpression?: string | null
  transferDestination?: string | null
  status: string
}

export interface DashboardStats {
  totalHighRisk: number
  redCount: number
  orangeCount: number
  yellowCount: number
  pendingAlerts: number
  rrtActive: number
  criticalClosureRate: number
  rrtSuccessRate: number
  wardRiskRates: { ward: string; rate: number; count: number }[]
  mewsDistribution: { name: string; value: number }[]
  closureTrend: { hour: string; rate: number }[]
  rrtRadar: { indicator: string; score: number }[]
  liveFeed: { id: string; text: string; level: string; time: string }[]
  featureFlags: Record<string, string>
}

export const ROLE_LABELS: Record<UserRole, string> = {
  ROLE_SUPER_ADMIN: '医务处/质控办超管',
  ROLE_RRT_LEADER: 'RRT队长/ICU专家',
  ROLE_CLINICAL_DOCTOR: '病区临床主管医生',
  ROLE_DECISION_MAKER: '决策研判领导',
}

export const RISK_LABELS: Record<RiskLevel, string> = {
  RED_EXTREME: '红标极高危',
  ORANGE_HIGH: '橙标高危',
  YELLOW_MEDIUM: '黄标中危',
}
