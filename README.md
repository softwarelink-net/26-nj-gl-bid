# 南京鼓楼医院高危病人筛查与管理系统 (JSZC-320100-JZCG-G2026-0273)

> 部署域名 (Host): [https://26-nj-gl-bid.softwarelink.net/](https://26-nj-gl-bid.softwarelink.net/)  
> 项目仓库 (Repo): [https://github.com/softwarelink-net/26-nj-gl-bid](https://github.com/softwarelink-net/26-nj-gl-bid)

![控制台预览](docs/assets/dashboard-preview.png)

---

## 部署与运行说明

### 环境要求
- Node.js >= 18.0.0
- npm >= 9.0.0 或 pnpm >= 8.0.0
- Cloudflare Wrangler CLI >= 3.0.0

### 安装依赖
```bash
npm install
```

### 本地运行
```bash
# 启动前端本地开发服务器
npm run dev

# 启动本地 Cloudflare Worker 模拟环境
npx wrangler dev
```

### 演示账号一览
| 账号名称 | 登录账号 | 默认密码 | 角色权限 |
| :--- | :--- | :--- | :--- |
| 质控超管 | `admin` | `Admin@2026` | `ROLE_SUPER_ADMIN` (医务处/质控办超管) |
| RRT 队长 | `rrt_expert` | `Rrt@2026`   | `ROLE_RRT_LEADER` (快速反应团队专家) |
| 病区主治 | `doctor` | `Doctor@2026`| `ROLE_CLINICAL_DOCTOR` (病区临床主管医生) |
| 业务院长 | `leader` | `Leader@2026` | `ROLE_DECISION_MAKER` (决策研判领导) |

### 生产构建与部署到 Cloudflare
```bash
# 1. 前端生产构建打包
npm run build

# 2. 部署共享 Cloudflare Worker (allworld)
npm run deploy:worker

# 3. 同步前端静态构建产物至 R2 存储桶 (路径严格隔离，绝不影响其他共享站点)
npm run upload:r2
```

### 常用脚本一览
- `npm run dev`: 本地启动 Vite 开发服务
- `npm run build`: 前端生产构建并输出到 dist 目录
- `npm run lint`: 检查与修复 TypeScript / Vue 代码格式
- `npm run db:migrate`: 执行 Cloudflare D1 数据库结构迁移
- `npm run db:seed`: 注入南京鼓楼医院高危病人业务演示种子数据

### 目录结构
```text
26-nj-gl-bid/
├── docs/
│   └── assets/
│       └── dashboard-preview.png
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   │   └── GlobalStickyBanner.vue
│   │   └── layout/
│   ├── layouts/
│   │   ├── AuthLayout.vue
│   │   └── MainLayout.vue
│   ├── router/
│   │   └── index.ts
│   ├── stores/
│   ├── views/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── monitoring/
│   │   ├── patient-detail/
│   │   ├── rrt-dispatch/
│   │   └── system/
│   ├── App.vue
│   └── main.ts
├── worker/
│   ├── index.ts
│   ├── router.ts
│   └── handlers/
├── schema.sql
├── wrangler.toml
├── package.json
└── README.md
```

---

## 招标公告全文

### 1. 标题
南京鼓楼医院高危病人筛查与管理系统采购公告

### 2. 项目发包方
南京鼓楼医院

### 3. 项目编号
JSZC-320100-JZCG-G2026-0273

### 4. 项目发布时间
2026-08-17 18:22

### 5. 关键词
南京鼓楼医院, 高危病人筛查, 医疗风险防范, 医院信息化管理系统, JSZC-320100-JZCG-G2026-0273, 医疗质量安全, 江苏政府采购

### 6. 摘要
南京鼓楼医院公开招标高危病人筛查与管理系统，预算金额70万元，最高限价65万元，采购代理机构为南京市公共资源交易中心。项目旨在强化急诊和住院高危病人质量安全管控，规范高危病人诊疗全流程，有效防范医疗风险。合同履行期限为合同签订后90天内完成开发及验收，投标文件提交截止时间为2026年9月8日14:00。

### 7. 技术要点
- **急诊与住院多源体征/检验危急值流式接入**：秒级获取患者心率、血压、血氧及关键生化指标异动。
- **MEWS/qSOFA/VTE 多量表临床辅助决策算法**：自动计算恶化风险分级，杜绝警报疲劳。
- **高危预警-快速反应团队(RRT)联动闭环**：支持 5 分钟超时督办、多学科床旁会诊与绿色转科流转。
- **信创国密脱敏与极简 Serverless 架构**：敏感就诊信息国密 SM4 动态脱敏，基于 Cloudflare Workers + D1 实现低成本零运维。

### 8. 技术创新性
- **顶级三甲医院全院级医疗安全数字孪生驾驶舱**：宏观呈现各病区高危发生率、SLA 抢救达标率与危重症转归轨迹。
- **共享 Worker 独立隔离架构**：严格保证独立 R2 桶与 D1 表前缀，确保单站点更新绝不干扰平台其他业务站点。

---

## 免责声明

1. **数据来源与合规性**：本系统展示的所有招标信息、项目背景及采购需求均来源于公开招投标平台（如中国招标投标公共服务平台、中国建设银行龙集采平台等）。系统仅用于技术方案演示、架构原型验证与演示搭建，不涉及任何商业非法抓取或数据篡改。
2. **技术实现路径**：本系统前端基于 Vue 3 + Tailwind CSS 构建，后端基于 Cloudflare Workers 极简无服务器架构，数据存储采用 Cloudflare D1 关系型数据库，完整符合分布式高可用与银企对接安全标准。
3. **保密承诺**：开发团队严格遵守保密义务，系统内示例数据均经过伪化脱敏处理（Anonymized），不包含真实患者医疗健康信息（PHI）或建行敏感金融交易数据。
4. **知识产权与巧合声明**：本系统中涉及的商标、机构名称（中国建设银行、川北医学院附属医院等）归各自合法持有人所有。演示代码与系统架构若与实际投产系统存在相似之处，纯属技术通用设计之巧合。
5. **免责条款**：本演示系统不具备实际金融扣款功能，不承担因非授权使用、不可抗力或第三方平台接口变更所导致的任何法律责任与经济损失。
