import { apiRequest, ApiError, setCsrfToken } from './apiClient'
import { API_ENDPOINTS, API_TIMEOUT_MS, buildApiUrl } from './apiConfig'
import type {
  AuthActionResult,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  SessionResponse,
  VerifyEmailPayload,
} from '@/types/auth'

/**
 * Fetches a fresh CSRF token from the Flask backend and stores it in memory only.
 * Gracefully returns null if the backend is offline.
 */
export async function fetchCsrfToken(): Promise<string | null> {
  try {
    const data = await apiRequest<{ csrfToken: string }>(
      buildApiUrl(API_ENDPOINTS.auth.csrf),
      {
        method: 'GET',
        timeoutMs: API_TIMEOUT_MS.auth,
        skipUnauthorizedHook: true,
      },
    )
    if (data?.csrfToken) {
      setCsrfToken(data.csrfToken)
      return data.csrfToken
    }
    return null
  } catch {
    return null
  }
}

/**
 * Checks current server-side session via HttpOnly cookie.
 * Never fabricates a logged-in user if the backend is offline or returns 401.
 */
export async function fetchCurrentSession(): Promise<{
  user: AuthUser | null
  backendReachable: boolean
}> {
  try {
    const data = await apiRequest<SessionResponse>(
      buildApiUrl(API_ENDPOINTS.auth.me),
      {
        method: 'GET',
        timeoutMs: API_TIMEOUT_MS.auth,
        skipUnauthorizedHook: true,
      },
    )
    if (data.csrfToken) {
      setCsrfToken(data.csrfToken)
    }
    return {
      user: data.authenticated && data.user ? data.user : null,
      backendReachable: true,
    }
  } catch (err) {
    if (err instanceof ApiError && err.code === 'unauthorized') {
      return { user: null, backendReachable: true }
    }
    return { user: null, backendReachable: false }
  }
}

/**
 * Authenticates via POST /api/auth/login.
 * Backend must verify password hash (Argon2id/bcrypt), enforce rate limiting,
 * and issue HttpOnly + Secure + SameSite cookies.
 */
export async function loginWithCredentials(payload: LoginPayload): Promise<AuthUser> {
  await fetchCsrfToken()
  const data = await apiRequest<{ user: AuthUser; csrfToken?: string }>(
    buildApiUrl(API_ENDPOINTS.auth.login),
    {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        rememberMe: Boolean(payload.rememberMe),
      }),
    },
  )
  if (data.csrfToken) {
    setCsrfToken(data.csrfToken)
  }
  return data.user
}

/**
 * Registers a new user via POST /api/auth/register.
 * Password is sent over HTTPS only in production and never stored client-side.
 */
export async function registerAccount(payload: RegisterPayload): Promise<{
  user?: AuthUser
  requiresVerification: boolean
  message: string
}> {
  await fetchCsrfToken()
  const data = await apiRequest<{
    user?: AuthUser
    requiresVerification?: boolean
    message?: string
    csrfToken?: string
  }>(buildApiUrl(API_ENDPOINTS.auth.register), {
    method: 'POST',
    timeoutMs: API_TIMEOUT_MS.auth,
    skipUnauthorizedHook: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      acceptTerms: payload.acceptTerms,
    }),
  })
  if (data.csrfToken) {
    setCsrfToken(data.csrfToken)
  }
  return {
    user: data.user,
    requiresVerification: Boolean(data.requiresVerification),
    message:
      data.message ||
      (data.requiresVerification
        ? 'Account created. Check your email to verify your address before signing in.'
        : 'Account created successfully.'),
  }
}

export async function logoutSession(): Promise<void> {
  try {
    await apiRequest<void>(buildApiUrl(API_ENDPOINTS.auth.logout), {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
    })
  } finally {
    setCsrfToken(null)
  }
}

/**
 * Requests a password reset link. Always displays a non-enumerating success message
 * when accepted by the server.
 */
export async function requestPasswordReset(
  payload: ForgotPasswordPayload,
): Promise<AuthActionResult> {
  await fetchCsrfToken()
  const data = await apiRequest<{ message?: string }>(
    buildApiUrl(API_ENDPOINTS.auth.forgotPassword),
    {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: payload.email.trim().toLowerCase() }),
    },
  )
  return {
    success: true,
    message:
      data.message ||
      'If an account exists for that email address, a password reset link has been sent.',
  }
}

export async function confirmPasswordReset(
  payload: ResetPasswordPayload,
): Promise<AuthActionResult> {
  await fetchCsrfToken()
  const data = await apiRequest<{ message?: string }>(
    buildApiUrl(API_ENDPOINTS.auth.resetPassword),
    {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: payload.token, password: payload.password }),
    },
  )
  return {
    success: true,
    message: data.message || 'Your password has been updated. You can now sign in.',
  }
}

export async function verifyEmailToken(payload: VerifyEmailPayload): Promise<AuthActionResult> {
  await fetchCsrfToken()
  const data = await apiRequest<{ message?: string }>(
    buildApiUrl(API_ENDPOINTS.auth.verifyEmail),
    {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: payload.token }),
    },
  )
  return {
    success: true,
    message: data.message || 'Your email address has been verified.',
  }
}

export async function resendVerificationEmail(email: string): Promise<AuthActionResult> {
  await fetchCsrfToken()
  const data = await apiRequest<{ message?: string }>(
    buildApiUrl(API_ENDPOINTS.auth.resendVerification),
    {
      method: 'POST',
      timeoutMs: API_TIMEOUT_MS.auth,
      skipUnauthorizedHook: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    },
  )
  return {
    success: true,
    message:
      data.message ||
      'If your account requires verification, a new confirmation link has been sent.',
  }
}

/**
 * Returns a safe, user-facing error message that avoids leaking sensitive account details.
 */
export function toSafeAuthErrorMessage(
  err: unknown,
  context: 'login' | 'register' | 'forgot' | 'reset' | 'verify',
): string {
  if (err instanceof ApiError) {
    if (err.code === 'network') {
      return 'The authentication service is currently unreachable. Start the Flask backend server to sign in or create an account.'
    }
    if (err.code === 'timeout') {
      return 'The request timed out. Please try again in a moment.'
    }
    if (err.status === 429) {
      return 'Too many attempts. Please wait a few minutes before trying again.'
    }
    if (context === 'login' && (err.status === 401 || err.status === 403 || err.status === 400)) {
      return 'Invalid email or password. Please check your credentials and try again.'
    }
    if (context === 'register' && err.status === 409) {
      return 'We could not complete registration with that email address. Try signing in or resetting your password.'
    }
    if (context === 'reset' && (err.status === 400 || err.status === 404 || err.status === 410)) {
      return 'This reset link is invalid or has expired. Please request a new password reset link.'
    }
    if (context === 'verify' && (err.status === 400 || err.status === 404 || err.status === 410)) {
      return 'This verification link is invalid or has expired. You can request a new email below.'
    }
    return err.message || 'Unable to process your request right now.'
  }
  return 'An unexpected error occurred. Please try again.'
}
