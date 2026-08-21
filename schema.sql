-- 南京鼓楼医院高危病人筛查与管理系统 D1 Schema
-- 表前缀: njgl_ | 绑定: Allworld | Worker: allworld

-- 1. 用户与医护/RRT专家人员表 (Users)
CREATE TABLE IF NOT EXISTS njgl_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    department_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('ROLE_SUPER_ADMIN', 'ROLE_RRT_LEADER', 'ROLE_CLINICAL_DOCTOR', 'ROLE_DECISION_MAKER')),
    phone TEXT,
    doctor_badge_no TEXT NOT NULL UNIQUE,
    status INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2. 系统全局配置与 Feature Flags (System Configs)
CREATE TABLE IF NOT EXISTS njgl_system_configs (
    config_key TEXT PRIMARY KEY,
    config_value TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. 在院高危患者全景档案主表 (High-Risk Inpatients)
CREATE TABLE IF NOT EXISTS njgl_patients (
    id TEXT PRIMARY KEY,
    inpatient_no TEXT NOT NULL UNIQUE,
    patient_name TEXT NOT NULL,
    id_card TEXT NOT NULL,
    gender TEXT NOT NULL,
    age INTEGER NOT NULL,
    ward_name TEXT NOT NULL,
    bed_no TEXT NOT NULL,
    admission_diagnosis TEXT NOT NULL,
    risk_level TEXT NOT NULL CHECK(risk_level IN ('RED_EXTREME', 'ORANGE_HIGH', 'YELLOW_MEDIUM')),
    mews_score INTEGER DEFAULT 0,
    qsofa_score INTEGER DEFAULT 0,
    vte_risk_level TEXT DEFAULT 'HIGH',
    attending_doctor_id TEXT NOT NULL,
    attending_doctor_name TEXT NOT NULL,
    latest_vital_hr INTEGER,
    latest_vital_sbp INTEGER,
    latest_vital_dbp INTEGER,
    latest_vital_spo2 REAL,
    latest_vital_temp REAL,
    latest_vital_rr INTEGER,
    status TEXT DEFAULT 'IN_HOSPITAL' CHECK(status IN ('IN_HOSPITAL', 'TRANSFERRED_ICU', 'DISCHARGED', 'DECEASED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(attending_doctor_id) REFERENCES njgl_users(id)
);

-- 4. 高危预警与危急值流水表 (Risk Triggers & Critical Alerts)
CREATE TABLE IF NOT EXISTS njgl_alerts (
    id TEXT PRIMARY KEY,
    alert_no TEXT NOT NULL UNIQUE,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    ward_name TEXT NOT NULL,
    bed_no TEXT NOT NULL,
    trigger_source TEXT NOT NULL CHECK(trigger_source IN ('MEWS_THRESHOLD', 'CRITICAL_LAB_VALUE', 'MONITOR_VITALS_DROP', 'CLINICAL_COMPLAINT')),
    alert_level TEXT NOT NULL CHECK(alert_level IN ('RED', 'ORANGE', 'YELLOW')),
    trigger_detail TEXT NOT NULL,
    is_rrt_requested INTEGER DEFAULT 0,
    response_deadline DATETIME NOT NULL,
    responded_at DATETIME,
    handler_doctor_name TEXT,
    clinical_action_taken TEXT,
    closure_status TEXT DEFAULT 'PENDING' CHECK(closure_status IN ('PENDING', 'ACKNOWLEDGED_TREATING', 'RRT_ONSITE', 'CLOSED_SAFE')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(patient_id) REFERENCES njgl_patients(id)
);

-- 5. 快速反应团队(RRT)调度与多学科抢救记录表 (RRT Dispatch & Consultations)
CREATE TABLE IF NOT EXISTS njgl_rrt_dispatches (
    id TEXT PRIMARY KEY,
    dispatch_no TEXT NOT NULL UNIQUE,
    alert_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    requesting_ward TEXT NOT NULL,
    rrt_leader_id TEXT NOT NULL,
    rrt_leader_name TEXT NOT NULL,
    dispatch_time DATETIME NOT NULL,
    arrival_time DATETIME,
    diagnosis_impression TEXT,
    transfer_destination TEXT,
    status TEXT DEFAULT 'PROCESSING' CHECK(status IN ('DISPATCHED', 'PROCESSING', 'COMPLETED')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(alert_id) REFERENCES njgl_alerts(id),
    FOREIGN KEY(patient_id) REFERENCES njgl_patients(id)
);

-- 6. 信创安全与患者健康隐私审计日志表 (Security Audit Logs)
CREATE TABLE IF NOT EXISTS njgl_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    username TEXT,
    action_name TEXT NOT NULL,
    target_patient_no TEXT,
    ip_address TEXT,
    request_uri TEXT,
    status_code INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 种子数据初始化 (Seed Data)
-- ==============================================================================

INSERT OR REPLACE INTO njgl_users (id, username, password_hash, full_name, department_name, role, phone, doctor_badge_no) VALUES
('u-01', 'admin', 'e10adc3949ba59abbe56e057f20f883e', '系统管理员', '医务处质控办公室', 'ROLE_SUPER_ADMIN', '025-83105006', 'GL-ADM-001'),
('u-02', 'rrt_expert', 'e10adc3949ba59abbe56e057f20f883e', '张主任医师', '重症医学科(ICU)/RRT总指挥', 'ROLE_RRT_LEADER', '025-83105008', 'GL-RRT-1008'),
('u-03', 'doctor', 'e10adc3949ba59abbe56e057f20f883e', '李主治', '心血管内科二病区', 'ROLE_CLINICAL_DOCTOR', '025-83105009', 'GL-DOC-2016'),
('u-04', 'leader', 'e10adc3949ba59abbe56e057f20f883e', '分管医疗院长', '南京鼓楼医院院领导班子', 'ROLE_DECISION_MAKER', '025-83105000', 'GL-LEAD-001');

INSERT OR REPLACE INTO njgl_system_configs (config_key, config_value, category, description) VALUES
('FEATURE_AUTO_RRT_ESCALATION', 'true', 'FEATURE_FLAG', 'MEWS评分>=7或发生严重危急值超过5分钟未响应是否自动升级呼叫RRT专家'),
('FEATURE_SM4_PATIENT_MASKING', 'true', 'SECURITY', '是否启用高危患者身份证、手机号及详细家庭隐私国密 SM4 动态脱敏'),
('SLA_RED_ALERT_RESPONSE_MIN', '5', 'SLA', '红色极高危警报主管医护床旁确认响应法定标准时限（分钟）');

INSERT OR REPLACE INTO njgl_patients (id, inpatient_no, patient_name, id_card, gender, age, ward_name, bed_no, admission_diagnosis, risk_level, mews_score, qsofa_score, vte_risk_level, attending_doctor_id, attending_doctor_name, latest_vital_hr, latest_vital_sbp, latest_vital_dbp, latest_vital_spo2, latest_vital_temp, latest_vital_rr) VALUES
('p-01', 'GL-INP-2026-0888', '陈建国', '320106195803121118', '男', 68, '心血管内科二病区', '12床', '急性广泛前壁心肌梗死合并心源性休克', 'RED_EXTREME', 7, 2, 'HIGH', 'u-03', '李主治', 128, 82, 52, 91.0, 36.4, 28),
('p-02', 'GL-INP-2026-0889', '王秀英', '32010619651120222X', '女', 61, '普外科重症监护区', '03床', '重症急性坏死性胰腺炎术后并发严重腹腔感染', 'ORANGE_HIGH', 4, 1, 'HIGH', 'u-03', '李主治', 104, 110, 68, 95.0, 38.8, 22),
('p-03', 'GL-INP-2026-0890', '张德明', '320106195007183335', '男', 76, '呼吸与危重症医学科', '25床', '慢阻肺急性加重(AECOPD)伴II型呼吸衰竭', 'YELLOW_MEDIUM', 3, 0, 'MEDIUM', 'u-03', '李主治', 88, 134, 82, 93.0, 37.1, 20);

INSERT OR REPLACE INTO njgl_alerts (id, alert_no, patient_id, patient_name, ward_name, bed_no, trigger_source, alert_level, trigger_detail, is_rrt_requested, response_deadline, closure_status) VALUES
('alt-01', 'ALT-GL-20260817-001', 'p-01', '陈建国', '心血管内科二病区', '12床', 'MEWS_THRESHOLD', 'RED', '【红色极高危】MEWS评分升至7分；血压骤降至 82/52mmHg，心率 128bpm，血氧 91%，疑似心源性休克加重！', 1, '2026-08-17 18:30:00', 'RRT_ONSITE'),
('alt-02', 'ALT-GL-20260817-002', 'p-02', '王秀英', '普外科重症监护区', '03床', 'CRITICAL_LAB_VALUE', 'ORANGE', '【检验危急值】降钙素原(PCT) 18.5 ng/mL (>2.0)；血乳酸 3.8 mmol/L，需警惕脓毒症休克进展。', 0, '2026-08-17 18:45:00', 'ACKNOWLEDGED_TREATING');

INSERT OR REPLACE INTO njgl_rrt_dispatches (id, dispatch_no, alert_id, patient_id, patient_name, requesting_ward, rrt_leader_id, rrt_leader_name, dispatch_time, arrival_time, diagnosis_impression, transfer_destination, status) VALUES
('rrt-01', 'RRT-20260817-001', 'alt-01', 'p-01', '陈建国', '心血管内科二病区', 'u-02', '张主任医师', '2026-08-17 18:25:00', '2026-08-17 18:29:15', '急性心梗合并严重心泵衰竭与低灌注，已行紧急气管插管与血管活性药物静脉泵入。', '紧急转入重症医学科(ICU-A区)', 'PROCESSING');
