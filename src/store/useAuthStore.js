import { create } from 'zustand'
import { apiFetch, setAccessToken, clearTokens } from '../api'

const useAuthStore = create((set) => ({
  token: localStorage.getItem('refreshToken') ? 'active' : null,
  user: null,

  login: async (username, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: '登录失败' }))
      throw new Error(err.message)
    }
    const data = await res.json()
    setAccessToken(data.accessToken)
    localStorage.setItem('refreshToken', data.refreshToken)
    set({ token: 'active', user: data.user })
    return data
  },

  logout: async () => {
    const refreshToken = localStorage.getItem('refreshToken')
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
    } catch {}
    clearTokens()
    set({ token: null, user: null })
  },

  checkAuth: async () => {
    try {
      const user = await apiFetch('/api/auth/me')
      set({ user })
      return true
    } catch {
      clearTokens()
      set({ token: null, user: null })
      return false
    }
  },

  onAuthExpired: () => {
    clearTokens()
    set({ token: null, user: null })
  },
}))

if (typeof window !== 'undefined') {
  window.addEventListener('auth:expired', () => {
    useAuthStore.getState().onAuthExpired()
  })
}

export default useAuthStore
