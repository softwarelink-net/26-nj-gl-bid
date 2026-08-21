export interface Env {
  Allworld: D1Database
  ASSETS?: Fetcher
  STORAGE?: R2Bucket
  SITES?: R2Bucket
  /** @deprecated prefer STORAGE */
  ASSETS_BUCKET?: R2Bucket
  SITES_BUCKET?: R2Bucket
  SITE_SLUG: string
  PROJECT_SLUG?: string
  ROOT_DOMAIN?: string
  JWT_SECRET: string
  R2_SITE_PREFIX?: string
  TABLE_PREFIX?: string
  SITE_HOST?: string
  REPO_NAME?: string
  DEPLOYMENT_HOST?: string
}

export interface JwtPayload {
  sub: string
  username: string
  role: string
  fullName: string
  exp: number
}

export function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
      ...headers,
    },
  })
}

export function corsPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    },
  })
}

function b64url(data: ArrayBuffer | string): string {
  let binary: string
  if (typeof data === 'string') {
    const bytes = new TextEncoder().encode(data)
    binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  } else {
    binary = String.fromCharCode(...new Uint8Array(data))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(str: string): string {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4))
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export async function signJwt(payload: Omit<JwtPayload, 'exp'>, secret: string, ttlSec = 86400): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' }
  const body: JwtPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec }
  const enc = new TextEncoder()
  const h = b64url(JSON.stringify(header))
  const p = b64url(JSON.stringify(body))
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${h}.${p}`))
  return `${h}.${p}.${b64url(sig)}`
}

export async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  try {
    const [h, p, s] = token.split('.')
    if (!h || !p || !s) return null
    const enc = new TextEncoder()
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const sigBinary = b64urlDecode(s)
    const sigBytes = new Uint8Array(sigBinary.length)
    for (let i = 0; i < sigBinary.length; i++) sigBytes[i] = sigBinary.charCodeAt(i)
    const ok = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(`${h}.${p}`))
    if (!ok) return null
    const payload = JSON.parse(b64urlDecode(p)) as JwtPayload
    if (payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

/** Demo password map aligned with README accounts */
export const DEMO_PASSWORDS: Record<string, string> = {
  admin: 'Admin@2026',
  rrt_expert: 'Rrt@2026',
  doctor: 'Doctor@2026',
  leader: 'Leader@2026',
}

export function maskName(name: string): string {
  if (!name) return name
  return name.length <= 1 ? '*' : `${name[0]}**`
}

export function maskIdCard(id: string): string {
  if (!id || id.length < 8) return '********'
  return `${id.slice(0, 6)}********${id.slice(-4)}`
}

export async function writeAudit(
  db: D1Database,
  row: {
    userId?: string
    username?: string
    action: string
    patientNo?: string
    ip?: string
    uri: string
    status: number
  },
) {
  try {
    await db
      .prepare(
        `INSERT INTO njgl_audit_logs (id, user_id, username, action_name, target_patient_no, ip_address, request_uri, status_code)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        `aud-${crypto.randomUUID()}`,
        row.userId || null,
        row.username || null,
        row.action,
        row.patientNo || null,
        row.ip || null,
        row.uri,
        row.status,
      )
      .run()
  } catch {
    // local demo without migrated DB should not break API
  }
}
