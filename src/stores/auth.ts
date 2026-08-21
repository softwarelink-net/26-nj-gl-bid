import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AuthUser } from '@/types'
import { ROLE_LABELS } from '@/types'
import { apiRequest, clearSession, getStoredUser, getToken, setSession } from '@/utils/api'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(getToken())
  const user = ref<AuthUser | null>(getStoredUser())

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const roleLabel = computed(() => (user.value ? ROLE_LABELS[user.value.role] : ''))

  async function login(username: string, password: string) {
    const result = await apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    token.value = result.token
    user.value = result.user
    setSession(result.token, result.user)
    return result.user
  }

  function logout() {
    token.value = null
    user.value = null
    clearSession()
  }

  function hydrate() {
    token.value = getToken()
    user.value = getStoredUser()
  }

  return { token, user, isAuthenticated, roleLabel, login, logout, hydrate }
})
