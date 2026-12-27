import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ChartSkeleton } from '@/components/common/DashboardSkeletons'
import type { RiskLevel } from '@/types/scan'

export interface RiskDistributionItem {
  name: string
  key: RiskLevel
  value: number
  color: string
}

interface RiskDistributionChartProps {
  data: RiskDistributionItem[]
  total: number
  loading?: boolean
  isDemo?: boolean
}

export function RiskDistributionChart({
  data,
  total,
  loading = false,
  isDemo = false,
}: RiskDistributionChartProps) {
  return (
    <Card className="flex flex-col justify-between lg:col-span-5">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle>Risk Distribution</CardTitle>
          <CardDescription>Share of analyzed websites by risk severity</CardDescription>
        </div>
        {isDemo && (
          <Badge variant="demo" className="shrink-0">
            DEMO DATA
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        {loading ? (
          <ChartSkeleton />
        ) : total === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-[#E2DCEF] bg-[#FAF9FD] px-5 py-7 text-center">
            <div className="relative h-24 w-24 shrink-0" aria-hidden="true">
              <svg viewBox="0 0 100 100" className="h-full w-full">
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="#DDD6EC"
                  strokeWidth="10"
                  strokeDasharray="6 5"
                />
                <circle cx="50" cy="50" r="24" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="space-y-1">
              <p className="text-[13.5px] font-semibold text-aurora-ink">No scan records yet</p>
              <p className="max-w-[240px] text-[12px] leading-relaxed text-aurora-ink-muted">
                Risk breakdown appears once real scans return from the backend.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-[204px] w-[204px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {data.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255, 255, 255, 0.97)',
                      border: '1px solid rgba(209, 198, 236, 0.95)',
                      borderRadius: '12px',
                      fontSize: '13px',
                      color: '#171426',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-aurora-ink tabular-nums">{total}</span>
                <span className="text-[12px] font-medium text-aurora-ink-soft">Total Scans</span>
              </div>
            </div>

            <ul className="w-full flex-1 space-y-2.5" aria-label="Risk distribution legend">
              {data.map((item) => {
                const pct = total > 0 ? Math.round((item.value / total) * 100) : 0
                return (
                  <li key={item.key} className="glass-subtle px-4 py-3">
                    <div className="flex items-center justify-between text-[13.5px]">
                      <span className="inline-flex items-center gap-2 font-semibold text-aurora-ink">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.name}
                      </span>
                      <span className="font-mono font-semibold text-aurora-ink">
                        {item.value}{' '}
                        <span className="font-sans font-normal text-aurora-ink-soft">({pct}%)</span>
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
