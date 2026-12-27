import { apiRequest, ApiError } from './apiClient'
import {
  API_ENDPOINTS,
  API_TIMEOUT_MS,
  buildApiUrl,
  getApiBaseUrl,
  getHealthCheckPath,
} from './apiConfig'
import type { BackendHealthStatus, ScanRecord, ScanRequestPayload } from '@/types/scan'

interface HealthResponse {
  status?: string
  version?: string
  message?: string
}

/**
 * Checks whether the Flask backend is reachable at the configured base URL and health path.
 * Uses standard CORS fetch (never mode: 'no-cors') and never fakes an online state.
 * Default path /api/health is proposed and pending confirmation from the backend developer.
 */
export async function checkBackendHealth(
  overrideBaseUrl?: string,
  overrideHealthPath?: string,
): Promise<BackendHealthStatus> {
  const baseUrl = (overrideBaseUrl ?? getApiBaseUrl()).replace(/\/+$/, '')
  const rawPath = (overrideHealthPath ?? getHealthCheckPath()).trim()
  const healthPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`
  const url = buildApiUrl(healthPath, baseUrl)
  const started = performance.now()

  try {
    const data = await apiRequest<HealthResponse>(url, {
      method: 'GET',
      timeoutMs: API_TIMEOUT_MS.health,
      headers: { Accept: 'application/json' },
    })
    const latencyMs = Math.round(performance.now() - started)
    return {
      online: true,
      baseUrl,
      healthPath,
      checkedAt: new Date().toISOString(),
      latencyMs,
      version: data.version,
      message: data.message || 'Connected to IntentShield Flask API.',
    }
  } catch (err) {
    const message =
      err instanceof ApiError
        ? err.message
        : 'Backend is currently offline or unreachable.'
    return {
      online: false,
      baseUrl,
      healthPath,
      checkedAt: new Date().toISOString(),
      message,
    }
  }
}

/**
 * Submits a website URL (and optional screenshot) to the Flask backend:
 * POST /api/analyze
 * - Sends multipart/form-data when a screenshot file is attached.
 * - Sends application/json when scanning by URL only.
 *
 * IMPORTANT: Never returns fabricated/hardcoded AI results when the API fails.
 */
export async function analyzeWebsite(payload: ScanRequestPayload): Promise<ScanRecord> {
  const url = buildApiUrl(API_ENDPOINTS.analyze)

  let response: ScanRecord
  if (payload.screenshot) {
    const formData = new FormData()
    if (payload.mode) formData.append('mode', payload.mode)
    if (payload.url) formData.append('url', payload.url)
    formData.append('screenshot', payload.screenshot)
    formData.append('options', JSON.stringify(payload.options))

    response = await apiRequest<ScanRecord>(url, {
      method: 'POST',
      body: formData,
      timeoutMs: API_TIMEOUT_MS.analyze,
      headers: { Accept: 'application/json' },
    })
  } else {
    response = await apiRequest<ScanRecord>(url, {
      method: 'POST',
      body: JSON.stringify({
        mode: payload.mode ?? 'url_only',
        url: payload.url,
        options: payload.options,
      }),
      timeoutMs: API_TIMEOUT_MS.analyze,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    })
  }

  return {
    ...response,
    source: 'live_api',
  }
}

/**
 * Fetches previous scan records from the Flask backend: GET /api/scans
 */
export async function fetchScanHistory(): Promise<ScanRecord[]> {
  const url = buildApiUrl(API_ENDPOINTS.scans)
  const data = await apiRequest<ScanRecord[] | { scans: ScanRecord[] }>(url, {
    method: 'GET',
    timeoutMs: API_TIMEOUT_MS.list,
    headers: { Accept: 'application/json' },
  })
  const list = Array.isArray(data) ? data : Array.isArray(data.scans) ? data.scans : []
  return list.map((item) => ({ ...item, source: 'live_api' as const }))
}

/**
 * Fetches a single scan report by ID from the Flask backend: GET /api/scans/:id
 */
export async function fetchScanById(id: string): Promise<ScanRecord> {
  const url = buildApiUrl(API_ENDPOINTS.scanById(id))
  const data = await apiRequest<ScanRecord>(url, {
    method: 'GET',
    timeoutMs: API_TIMEOUT_MS.list,
    headers: { Accept: 'application/json' },
  })
  return { ...data, source: 'live_api' }
}

export const EXPECTED_FLASK_CONTRACT = {
  health: {
    method: 'GET',
    path: '/api/health',
    response: { status: 'ok', version: '1.0.0' },
  },
  analyze: {
    method: 'POST',
    path: '/api/analyze',
    contentTypes: ['application/json', 'multipart/form-data'],
    requestExample: {
      url: 'https://example.com/checkout',
      options: {
        visualInspection: true,
        textInspection: true,
        checkoutHeuristics: true,
      },
      screenshot: '(optional File field in multipart/form-data)',
    },
    responseFields: [
      'id',
      'url',
      'domain',
      'analyzedAt (ISO-8601)',
      'riskScore (0-100)',
      'riskLevel ("low" | "medium" | "high")',
      'summary',
      'categoriesDetected[]',
      'detections[] (id, category, title, severity, modality, location, evidence, whySuspicious, saferAction)',
      'visualAnalysis',
      'textAnalysis',
      'recommendedActions[]',
    ],
  },
  history: {
    method: 'GET',
    path: '/api/scans',
    response: 'ScanRecord[] or { scans: ScanRecord[] }',
  },
}
