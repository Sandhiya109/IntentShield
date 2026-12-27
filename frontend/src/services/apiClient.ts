export type ApiErrorCode = 'network' | 'timeout' | 'http' | 'invalid_response' | 'unauthorized'

export class ApiError extends Error {
  public readonly code: ApiErrorCode
  public readonly status?: number
  public readonly details?: unknown

  constructor(message: string, code: ApiErrorCode, status?: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

/**
 * In-memory CSRF token holder (never persisted to localStorage).
 * Backend supplies this token via GET /api/auth/csrf or session/auth responses
 * and validates it alongside the HttpOnly SameSite session cookie.
 */
let csrfToken: string | null = null

export function setCsrfToken(token: string | null): void {
  csrfToken = token
}

export function getCsrfToken(): string | null {
  return csrfToken
}

type UnauthorizedHandler = () => void
let onUnauthorized: UnauthorizedHandler | null = null

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

interface RequestOptions extends Omit<RequestInit, 'signal'> {
  timeoutMs?: number
  skipUnauthorizedHook?: boolean
}

export async function apiRequest<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const {
    timeoutMs = 15000,
    headers,
    skipUnauthorizedHook = false,
    method = 'GET',
    ...fetchOptions
  } = options
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)

  const mergedHeaders = new Headers(headers)
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json')
  }
  if (MUTATING_METHODS.has(method.toUpperCase()) && csrfToken && !mergedHeaders.has('X-CSRF-Token')) {
    mergedHeaders.set('X-CSRF-Token', csrfToken)
  }

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      method,
      headers: mergedHeaders,
      // Required so the browser sends HttpOnly, Secure, SameSite session cookies
      credentials: 'include',
      signal: controller.signal,
    })

    const headerToken = response.headers.get('X-CSRF-Token')
    if (headerToken) {
      csrfToken = headerToken
    }

    const contentType = response.headers.get('content-type') || ''
    const isJson = contentType.includes('application/json')

    if (!response.ok) {
      let message = `Request failed with status ${response.status}.`
      let details: unknown
      if (isJson) {
        try {
          const body = (await response.json()) as { error?: string; message?: string }
          details = body
          message = body.error || body.message || message
        } catch {
          // Keep default status message
        }
      }

      if (response.status === 401) {
        if (!skipUnauthorizedHook && onUnauthorized) {
          onUnauthorized()
        }
        throw new ApiError(message, 'unauthorized', 401, details)
      }

      throw new ApiError(message, 'http', response.status, details)
    }

    if (response.status === 204) {
      return undefined as T
    }

    if (!isJson) {
      throw new ApiError(
        'Received an unexpected non-JSON response from the backend API.',
        'invalid_response',
        response.status,
      )
    }

    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(
        'The backend request timed out before returning a response.',
        'timeout',
      )
    }
    throw new ApiError(
      'Unable to reach the IntentShield Flask backend. Ensure the server is running and CORS allows credentials.',
      'network',
    )
  } finally {
    window.clearTimeout(timer)
  }
}
