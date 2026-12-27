import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ScanSearch, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RiskBadge, SourceBadge } from '@/components/common/RiskBadge'
import { TableRowsSkeleton } from '@/components/common/DashboardSkeletons'
import { EmptyState } from './EmptyState'
import { getPatternDefinition } from '@/data/darkPatterns'
import { formatDateTime } from '@/lib/utils'
import type { RiskLevel, ScanRecord } from '@/types/scan'

interface RecentScansTableProps {
  scans: ScanRecord[]
  loading?: boolean
}

export function RecentScansTable({ scans, loading = false }: RecentScansTableProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all')

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return scans.filter((scan) => {
      if (riskFilter !== 'all' && scan.riskLevel !== riskFilter) return false
      if (!q) return true
      return (
        scan.domain.toLowerCase().includes(q) ||
        scan.url.toLowerCase().includes(q) ||
        scan.categoriesDetected.some((c) => getPatternDefinition(c).name.toLowerCase().includes(q))
      )
    })
  }, [scans, searchQuery, riskFilter])

  const resetFilters = () => {
    setSearchQuery('')
    setRiskFilter('all')
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Recent Website Scans</CardTitle>
          <CardDescription>Review completed scans and open detailed evidence reports</CardDescription>
        </div>
        <Link to="/history" className="shrink-0">
          <Button variant="outline" size="sm" className="h-9 px-3.5 text-[13px]">
            <span>View All History</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardHeader>

      <div className="flex flex-col gap-2.5 border-y border-[#ECE6F7] bg-[#F8F6FC]/70 px-5 py-3 sm:flex-row sm:items-center sm:px-6">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-aurora-ink-muted" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by website domain or URL…"
            aria-label="Search recent website scans"
            className="h-9 rounded-xl pl-9 text-[13.5px]"
          />
        </div>
        <div className="w-full sm:w-44">
          <Select value={riskFilter} onValueChange={(v) => setRiskFilter(v as 'all' | RiskLevel)}>
            <SelectTrigger aria-label="Filter by risk level" className="h-9 rounded-xl text-[13.5px]">
              <SelectValue placeholder="All risk levels" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All risk levels</SelectItem>
              <SelectItem value="high">High Risk</SelectItem>
              <SelectItem value="medium">Medium Risk</SelectItem>
              <SelectItem value="low">Low Risk</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <CardContent className="p-0">
        {loading ? (
          <div className="p-4">
            <TableRowsSkeleton rows={4} />
          </div>
        ) : scans.length === 0 ? (
          <EmptyState
            icon={ScanSearch}
            title="No websites scanned yet"
            description="Your analyzed websites will appear here once you run a scan with the Flask backend connected."
            action={
              <Link to="/scanner">
                <Button size="sm" className="h-9 px-4">
                  <span>Open Website Scanner</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            compact
            icon={Search}
            title="No matching scans"
            description="No records match your current search term or risk filter."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ECE6F7] bg-white/50 text-[12px] font-semibold uppercase tracking-[0.08em] text-aurora-ink-soft">
                    <th className="py-3 pl-6 pr-4">Website</th>
                    <th className="px-4 py-3">Scan Date</th>
                    <th className="px-4 py-3">Risk Score</th>
                    <th className="px-4 py-3">Risk Level</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="py-3 pl-4 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBF8]">
                  {filtered.slice(0, 6).map((scan) => (
                    <tr key={scan.id} className="transition-colors hover:bg-white/75">
                      <td className="max-w-[280px] py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-mono text-[13.5px] font-semibold text-aurora-ink">
                            {scan.domain}
                          </span>
                          {scan.source === 'demo' && <SourceBadge source="demo" label="DEMO" />}
                        </div>
                        <p className="truncate text-[12.5px] text-aurora-ink-muted">{scan.url}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[13.5px] text-aurora-ink-soft">
                        {formatDateTime(scan.analyzedAt)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[14px] font-semibold text-aurora-ink tabular-nums">
                        {scan.riskScore}/100
                      </td>
                      <td className="px-4 py-3.5">
                        <RiskBadge level={scan.riskLevel} />
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="mint" className="text-[11.5px]">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Completed</span>
                        </Badge>
                      </td>
                      <td className="py-3.5 pl-4 pr-6 text-right">
                        <Link to={`/results/${scan.id}`}>
                          <Button variant="outline" size="sm" className="h-8 text-[12.5px]">
                            View Report
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Stack */}
            <div className="space-y-3 p-4 md:hidden">
              {filtered.slice(0, 6).map((scan) => (
                <div
                  key={scan.id}
                  className="space-y-2.5 rounded-2xl border border-[#EAE3F6] bg-white/80 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[13.5px] font-semibold text-aurora-ink">
                        {scan.domain}
                      </p>
                      <p className="text-[12px] text-aurora-ink-muted">
                        {formatDateTime(scan.analyzedAt)}
                      </p>
                    </div>
                    {scan.source === 'demo' && <SourceBadge source="demo" label="DEMO" />}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <RiskBadge level={scan.riskLevel} score={scan.riskScore} />
                    <Link to={`/results/${scan.id}`}>
                      <Button variant="outline" size="sm" className="h-8 text-[12.5px]">
                        View Report
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
