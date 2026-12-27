import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Globe,
  ShieldAlert,
  AlertTriangle,
  ShieldCheck,
  ServerOff,
  RotateCcw,
  FlaskConical,
  TrendingUp,
  Layers,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { SummaryCardsSkeleton } from '@/components/common/DashboardSkeletons'
import { StatCard } from '@/components/dashboard/StatCard'
import { RiskDistributionChart } from '@/components/dashboard/RiskDistributionChart'
import { QuickScanCard } from '@/components/dashboard/QuickScanCard'
import { RecentScansTable } from '@/components/dashboard/RecentScansTable'
import { ConsumerSafetyTipCard } from '@/components/dashboard/ConsumerSafetyTipCard'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { getPatternDefinition } from '@/data/darkPatterns'
import { formatShortDate } from '@/lib/utils'
import { useAppContext } from '@/context/AppContext'
import {
  computeRiskDistribution,
  fetchDashboardSummary,
  type DashboardSummary,
} from '@/services/dashboardService'

export function OverviewPage() {
  const { allVisibleScans, preferences, updatePreferences, backendHealth, refreshHealth } =
    useAppContext()

  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [remoteSummary, setRemoteSummary] = useState<DashboardSummary | null>(null)

  const loadSummary = useCallback(async () => {
    setLoading(true)
    setApiError(null)
    try {
      const data = await fetchDashboardSummary()
      setRemoteSummary(data)
    } catch {
      setRemoteSummary(null)
      setApiError(
        'Unable to reach the Flask dashboard API. Displaying zero and empty states until the backend connects.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  const usingDemoData = !remoteSummary && preferences.showDemoData

  const scansSource = useMemo(() => {
    if (remoteSummary) return remoteSummary.recentScans
    return allVisibleScans
  }, [remoteSummary, allVisibleScans])

  const counts = useMemo(() => {
    if (remoteSummary) {
      return {
        total: remoteSummary.totalScanned,
        high: remoteSummary.riskCounts.high,
        medium: remoteSummary.riskCounts.medium,
        low: remoteSummary.riskCounts.low,
      }
    }
    return {
      total: scansSource.length,
      high: scansSource.filter((s) => s.riskLevel === 'high').length,
      medium: scansSource.filter((s) => s.riskLevel === 'medium').length,
      low: scansSource.filter((s) => s.riskLevel === 'low').length,
    }
  }, [remoteSummary, scansSource])

  const riskDistribution = useMemo(
    () => computeRiskDistribution({ high: counts.high, medium: counts.medium, low: counts.low }),
    [counts.high, counts.medium, counts.low],
  )

  const topPattern = useMemo(() => {
    const map = new Map<string, number>()
    for (const scan of scansSource) {
      for (const cat of scan.categoriesDetected) {
        map.set(cat, (map.get(cat) ?? 0) + 1)
      }
    }
    const sorted = Array.from(map.entries()).sort((a, b) => b[1] - a[1])
    if (sorted.length === 0) return null
    const [id, count] = sorted[0]
    const def = getPatternDefinition(id as typeof scansSource[number]['categoriesDetected'][number])
    return { name: def.name, tagline: def.tagline, count }
  }, [scansSource])

  // Real trend series computed strictly from actual scansSource timestamps (never fabricated)
  const riskTrendSeries = useMemo(() => {
    if (scansSource.length === 0) return []
    const byDate = new Map<string, { label: string; scoreSum: number; count: number }>()
    const ordered = [...scansSource].sort(
      (a, b) => new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime(),
    )
    for (const scan of ordered) {
      const key = scan.analyzedAt.slice(0, 10)
      const current = byDate.get(key) ?? {
        label: formatShortDate(scan.analyzedAt),
        scoreSum: 0,
        count: 0,
      }
      current.scoreSum += scan.riskScore
      current.count += 1
      byDate.set(key, current)
    }
    return Array.from(byDate.values()).map((d) => ({
      date: d.label,
      avgScore: Math.round(d.scoreSum / d.count),
      scans: d.count,
    }))
  }, [scansSource])

  return (
    <div className="space-y-5">
      {/* Unobtrusive Backend Offline Notice */}
      {apiError && !loading && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2DCEF] bg-[#F8F6FC] px-3.5 py-2 text-[12.5px] text-aurora-ink-soft"
        >
          <div className="flex items-center gap-2">
            <ServerOff className="h-3.5 w-3.5 shrink-0 text-aurora-violet" />
            <span>
              <strong className="font-semibold text-aurora-ink">Backend offline</strong> — metrics
              show zero until the Flask API connects.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 px-2.5 text-[12px]"
            onClick={() => {
              void refreshHealth()
              void loadSummary()
            }}
          >
            <RotateCcw className="h-3 w-3" />
            <span>Retry</span>
          </Button>
        </div>
      )}

      {/* Explicit DEMO DATA Banner (only when opted in) */}
      {usingDemoData && (
        <div className="flex flex-col gap-2 rounded-2xl border border-aurora-amber/30 bg-aurora-amber-soft/75 px-4 py-3 text-[13.5px] text-[#7A4A06] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 shrink-0" />
            <span>
              <strong className="font-semibold">DEMO DATA:</strong> Includes fictional{' '}
              <span className="font-mono">.example</span> preview records for UI testing—not real
              AI scan results.
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 self-start px-2.5 text-[12.5px] font-semibold text-[#7A4A06] hover:bg-white/60 sm:self-auto"
            onClick={() => updatePreferences({ showDemoData: false })}
          >
            Hide demo data
          </Button>
        </div>
      )}

      {/* Compact Segmented KPI Telemetry Strip */}
      {loading ? (
        <SummaryCardsSkeleton />
      ) : (
        <section
          className="grid grid-cols-1 divide-y divide-[#EAE5F3] overflow-hidden rounded-xl border border-[#E4DFEF] bg-white shadow-sm sm:grid-cols-2 sm:divide-x xl:grid-cols-4 xl:divide-y-0"
          aria-label="Scan summary"
        >
          <StatCard
            index={0}
            label="Total Websites Scanned"
            value={counts.total}
            description={counts.total === 0 ? 'No completed reviews yet' : 'Completed website & screenshot reviews'}
            icon={Globe}
            tone="violet"
            isDemo={usingDemoData}
          />
          <StatCard
            index={1}
            label="High Risk"
            value={counts.high}
            description="Elevated potentially deceptive indicators"
            icon={ShieldAlert}
            tone="rose"
            isDemo={usingDemoData}
          />
          <StatCard
            index={2}
            label="Medium Risk"
            value={counts.medium}
            description="Signals warranting closer review"
            icon={AlertTriangle}
            tone="amber"
            isDemo={usingDemoData}
          />
          <StatCard
            index={3}
            label="Low Risk"
            value={counts.low}
            description="Few or no warning indicators"
            icon={ShieldCheck}
            tone="mint"
            isDemo={usingDemoData}
          />
        </section>
      )}

      {/* Primary Action: Quick Website Scan + Risk Distribution */}
      <section className="grid gap-5 lg:grid-cols-12">
        <QuickScanCard backendOnline={backendHealth?.online} />
        <RiskDistributionChart
          data={riskDistribution}
          total={counts.total}
          loading={loading}
          isDemo={usingDemoData}
        />
      </section>

      {/* Risk Trends Over Time + Most Frequently Detected Pattern */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>Risk Trend Over Time</CardTitle>
              <CardDescription>Average risk score computed from recorded scans</CardDescription>
            </div>
            {usingDemoData && <Badge variant="demo">DEMO DATA</Badge>}
          </CardHeader>
          <CardContent>
            {riskTrendSeries.length === 0 ? (
              <EmptyState
                compact
                icon={TrendingUp}
                title="No trend data yet"
                description="Historical risk trends appear when real scan records exist."
                className="min-h-[164px] rounded-lg border border-dashed border-[#E2DCEF] bg-[#FAF9FD]"
              />
            ) : (
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={riskTrendSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendViolet" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6854C4" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#6854C4" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 4" stroke="rgba(93, 76, 174, 0.12)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#5D5673', fontSize: 12.5 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#5D5673', fontSize: 12.5 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: 'rgba(255, 255, 255, 0.97)',
                        border: '1px solid rgba(209, 198, 236, 0.95)',
                        borderRadius: '12px',
                        fontSize: '13px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="avgScore"
                      name="Avg Risk Score"
                      stroke="#6854C4"
                      strokeWidth={2.2}
                      fill="url(#trendViolet)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader>
            <CardTitle>Most Frequent Pattern</CardTitle>
            <CardDescription>Top recurring indicator in current records</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-center">
            {topPattern ? (
              <div className="space-y-3 rounded-2xl border border-[#DFD6F2] bg-[#F5F2FB] p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[16px] font-bold text-aurora-ink">{topPattern.name}</span>
                  <Badge variant="default">
                    {topPattern.count} scan{topPattern.count === 1 ? '' : 's'}
                  </Badge>
                </div>
                <p className="text-[13.5px] leading-relaxed text-aurora-ink-soft">
                  {topPattern.tagline}
                </p>
                {usingDemoData && (
                  <p className="text-[11.5px] font-medium text-[#7A4A06]">
                    Computed from DEMO DATA only.
                  </p>
                )}
              </div>
            ) : (
              <EmptyState
                compact
                icon={Layers}
                title="No pattern frequency yet"
                description="Recurring indicators appear once real scans are recorded."
                className="rounded-lg border border-dashed border-[#E2DCEF] bg-[#FAF9FD]"
              />
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent Website Scans Table */}
      <RecentScansTable scans={scansSource} loading={loading} />

      {/* Rotating Consumer Safety Tip */}
      <ConsumerSafetyTipCard />
    </div>
  )
}
