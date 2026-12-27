export interface AuthUser {
  id: string
  fullName: string
  email: string
  emailVerified: boolean
  role?: 'consumer' | 'analyst' | 'admin'
  createdAt?: string
  lastLoginAt?: string
}

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'

export interface LoginPayload {
  email: string
  password: string
  /** Sent to backend so it may issue a longer-lived HttpOnly cookie only if explicitly supported. */
  rememberMe?: boolean
}

export interface RegisterPayload {
  fullName: string
  email: string
  password: string
  acceptTerms: boolean
}

export interface ForgotPasswordPayload {
  email: string
}

export interface ResetPasswordPayload {
  token: string
  password: string
}

export interface VerifyEmailPayload {
  token: string
}

export interface AuthActionResult {
  success: boolean
  message: string
  requiresVerification?: boolean
}

export interface SessionResponse {
  authenticated: boolean
  user: AuthUser | null
  csrfToken?: string
}
