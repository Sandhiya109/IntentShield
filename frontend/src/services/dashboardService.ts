import { apiRequest } from './apiClient'
import { API_ENDPOINTS, API_TIMEOUT_MS, buildApiUrl } from './apiConfig'
import type { RiskLevel, ScanRecord } from '@/types/scan'

export interface DashboardRiskCounts {
  high: number
  medium: number
  low: number
}

export interface DashboardSummary {
  totalScanned: number
  riskCounts: DashboardRiskCounts
  recentScans: ScanRecord[]
}

interface RawDashboardSummary {
  totalScanned?: number
  total_scanned?: number
  riskCounts?: Partial<DashboardRiskCounts>
  risk_counts?: Partial<DashboardRiskCounts>
  recentScans?: ScanRecord[]
  recent_scans?: ScanRecord[]
}

/**
 * Fetches authenticated user dashboard summary from GET /api/dashboard/summary.
 * Supports camelCase or snake_case Flask responses.
 * NEVER fabricates mock statistics when the backend is unavailable.
 */
export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const url = buildApiUrl(API_ENDPOINTS.dashboardSummary)
  const data = await apiRequest<RawDashboardSummary>(url, {
    method: 'GET',
    timeoutMs: API_TIMEOUT_MS.list,
    headers: { Accept: 'application/json' },
  })

  const rawCounts = data.riskCounts ?? data.risk_counts ?? {}
  const rawRecent = data.recentScans ?? data.recent_scans ?? []

  const recentScans = Array.isArray(rawRecent)
    ? rawRecent.map((item) => ({ ...item, source: 'live_api' as const }))
    : []

  const high = Number(rawCounts.high ?? 0) || 0
  const medium = Number(rawCounts.medium ?? 0) || 0
  const low = Number(rawCounts.low ?? 0) || 0
  const totalScanned =
    Number(data.totalScanned ?? data.total_scanned ?? high + medium + low) || 0

  return {
    totalScanned,
    riskCounts: { high, medium, low },
    recentScans,
  }
}

export function computeRiskDistribution(counts: DashboardRiskCounts) {
  return [
    { name: 'High Risk', key: 'high' as RiskLevel, value: counts.high, color: '#B13855' },
    { name: 'Medium Risk', key: 'medium' as RiskLevel, value: counts.medium, color: '#C48324' },
    { name: 'Low Risk', key: 'low' as RiskLevel, value: counts.low, color: '#2E8B6E' },
  ]
}
