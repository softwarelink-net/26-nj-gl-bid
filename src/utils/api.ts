import type { AuthUser, UserRole } from '@/types'

const TOKEN_KEY = 'njgl_token'
const USER_KEY = 'njgl_user'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession(token: string, user: AuthUser) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function hasRoleAccess(userRole: UserRole | undefined, allowed?: UserRole[]): boolean {
  if (!allowed || allowed.length === 0) return true
  if (!userRole) return false
  if (userRole === 'ROLE_SUPER_ADMIN') return true
  return allowed.includes(userRole)
}

const API_BASE = import.meta.env.VITE_API_BASE || ''

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers || {})
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || `请求失败 (${res.status})`)
  }
  return data as T
}
