const STORAGE_KEY = 'intentshield.backend_url'
const HEALTH_PATH_STORAGE_KEY = 'intentshield.health_path'

export const DEFAULT_API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ||
  'http://localhost:5000'

/**
 * Default proposed health-check path (pending confirmation from the Flask backend developer).
 */
export const DEFAULT_HEALTH_CHECK_PATH = '/api/health'

export const API_ENDPOINTS = {
  health: '/api/health',
  dashboardSummary: '/api/dashboard/summary',
  analyze: '/api/analyze',
  scans: '/api/scans',
  scanById: (id: string) => `/api/scans/${encodeURIComponent(id)}`,
  auth: {
    csrf: '/api/auth/csrf',
    me: '/api/auth/me',
    login: '/api/auth/login',
    register: '/api/auth/register',
    logout: '/api/auth/logout',
    forgotPassword: '/api/auth/forgot-password',
    resetPassword: '/api/auth/reset-password',
    verifyEmail: '/api/auth/verify-email',
    resendVerification: '/api/auth/resend-verification',
    changePassword: '/api/auth/change-password',
  },
} as const

export const API_TIMEOUT_MS = {
  health: 5000,
  auth: 12000,
  analyze: 45000,
  list: 10000,
} as const

export function getApiBaseUrl(): string {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored && stored.trim()) {
      return stored.trim().replace(/\/+$/, '')
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_API_BASE_URL
}

export function setApiBaseUrl(url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '')
    if (!cleaned || cleaned === DEFAULT_API_BASE_URL) {
      window.localStorage.removeItem(STORAGE_KEY)
    } else {
      window.localStorage.setItem(STORAGE_KEY, cleaned)
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getHealthCheckPath(): string {
  try {
    const stored = window.localStorage.getItem(HEALTH_PATH_STORAGE_KEY)
    if (stored && stored.trim().startsWith('/')) {
      return stored.trim()
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_HEALTH_CHECK_PATH
}

export function setHealthCheckPath(path: string): void {
  try {
    const cleaned = path.trim()
    if (!cleaned || cleaned === DEFAULT_HEALTH_CHECK_PATH) {
      window.localStorage.removeItem(HEALTH_PATH_STORAGE_KEY)
    } else {
      const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`
      window.localStorage.setItem(HEALTH_PATH_STORAGE_KEY, normalized)
    }
  } catch {
    // Ignore storage access errors
  }
}

export function buildApiUrl(path: string, overrideBase?: string): string {
  const base = (overrideBase ?? getApiBaseUrl()).replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${base}${normalizedPath}`
}
