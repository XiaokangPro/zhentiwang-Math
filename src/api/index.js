let accessToken = null
let refreshPromise = null

export function setAccessToken(token) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function clearTokens() {
  accessToken = null
  localStorage.removeItem('refreshToken')
}

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('refreshToken')
  if (!refreshToken) {
    clearTokens()
    throw new Error('无 refreshToken')
  }

  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!res.ok) {
    clearTokens()
    throw new Error('刷新令牌失败')
  }

  const data = await res.json()
  accessToken = data.accessToken
  localStorage.setItem('refreshToken', data.refreshToken)
  return data.accessToken
}

async function silentRefresh() {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

export async function apiFetch(path, options = {}) {
  const makeRequest = (token) => {
    const headers = { ...options.headers }
    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json'
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return fetch(`${path}`, { ...options, headers })
  }

  let res = await makeRequest(accessToken)

  if (res.status === 401 && localStorage.getItem('refreshToken')) {
    try {
      const newToken = await silentRefresh()
      res = await makeRequest(newToken)
    } catch {
      window.dispatchEvent(new CustomEvent('auth:expired'))
      throw new Error('登录已过期，请重新登录')
    }
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({ message: '请求失败' }))
    throw new Error(data.message || '请求失败')
  }

  return res.json()
}
