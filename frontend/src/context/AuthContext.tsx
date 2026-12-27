import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { registerUnauthorizedHandler } from '@/services/apiClient'
import {
  fetchCurrentSession,
  loginWithCredentials,
  logoutSession,
  registerAccount,
} from '@/services/authService'
import type { AuthStatus, AuthUser, LoginPayload, RegisterPayload } from '@/types/auth'

const DEV_PREVIEW_KEY = 'intentshield.dev_preview'

interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  backendAuthReachable: boolean
  sessionExpired: boolean
  /** Strictly true ONLY during local Vite development when user enters UI preview without auth. */
  isDevPreview: boolean
  enterDevPreview: () => void
  exitDevPreview: () => void
  clearSessionExpired: () => void
  refreshSession: () => Promise<void>
  login: (payload: LoginPayload) => Promise<AuthUser>
  register: (payload: RegisterPayload) => Promise<{
    user?: AuthUser
    requiresVerification: boolean
    message: string
  }>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readInitialDevPreview(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    return window.sessionStorage.getItem(DEV_PREVIEW_KEY) === '1'
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [backendAuthReachable, setBackendAuthReachable] = useState(false)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [devPreviewState, setDevPreviewState] = useState<boolean>(readInitialDevPreview)
  const devPreviewRef = React.useRef(devPreviewState)
  devPreviewRef.current = devPreviewState

  const isDevPreview = import.meta.env.DEV && !user && devPreviewState

  const enterDevPreview = useCallback(() => {
    if (!import.meta.env.DEV) return
    setDevPreviewState(true)
    try {
      window.sessionStorage.setItem(DEV_PREVIEW_KEY, '1')
    } catch {
      // Ignore sessionStorage errors
    }
  }, [])

  const exitDevPreview = useCallback(() => {
    setDevPreviewState(false)
    try {
      window.sessionStorage.removeItem(DEV_PREVIEW_KEY)
    } catch {
      // Ignore sessionStorage errors
    }
  }, [])

  const refreshSession = useCallback(async () => {
    setStatus((prev) =>
      prev === 'unauthenticated' && import.meta.env.DEV && devPreviewRef.current
        ? prev
        : 'checking',
    )
    const result = await fetchCurrentSession()
    setBackendAuthReachable(result.backendReachable)
    if (result.user) {
      setUser(result.user)
      setStatus('authenticated')
      setSessionExpired(false)
      exitDevPreview()
    } else {
      setUser(null)
      setStatus('unauthenticated')
    }
  }, [exitDevPreview])

  useEffect(() => {
    void refreshSession()
  }, [refreshSession])

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser((current) => {
        if (current) {
          setSessionExpired(true)
        }
        return null
      })
      setStatus('unauthenticated')
    })
    return () => registerUnauthorizedHandler(null)
  }, [])

  const login = useCallback(
    async (payload: LoginPayload) => {
      const loggedInUser = await loginWithCredentials(payload)
      setUser(loggedInUser)
      setBackendAuthReachable(true)
      setSessionExpired(false)
      exitDevPreview()
      setStatus('authenticated')
      return loggedInUser
    },
    [exitDevPreview],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const result = await registerAccount(payload)
      setBackendAuthReachable(true)
      if (result.user && !result.requiresVerification) {
        setUser(result.user)
        setSessionExpired(false)
        exitDevPreview()
        setStatus('authenticated')
      }
      return result
    },
    [exitDevPreview],
  )

  const logout = useCallback(async () => {
    try {
      await logoutSession()
    } catch {
      // Even if network fails, clear client state so the user leaves protected views
    } finally {
      setUser(null)
      setSessionExpired(false)
      exitDevPreview()
      setStatus('unauthenticated')
    }
  }, [exitDevPreview])

  const clearSessionExpired = useCallback(() => setSessionExpired(false), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      backendAuthReachable,
      sessionExpired,
      isDevPreview,
      enterDevPreview,
      exitDevPreview,
      clearSessionExpired,
      refreshSession,
      login,
      register,
      logout,
    }),
    [
      user,
      status,
      backendAuthReachable,
      sessionExpired,
      isDevPreview,
      enterDevPreview,
      exitDevPreview,
      clearSessionExpired,
      refreshSession,
      login,
      register,
      logout,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
