import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  ArrowRight,
  RotateCcw,
  Trash2,
  ScanSearch,
  History as HistoryIcon,
  Image as ImageIcon,
  Calendar,
  Download,
  GitCompare,
  Check,
  ServerOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { DemoNoticeBanner } from '@/components/common/DemoNoticeBanner'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { RiskBadge, SourceBadge } from '@/components/common/RiskBadge'
import { useAppContext } from '@/context/AppContext'
import { DARK_PATTERNS, getPatternDefinition } from '@/data/darkPatterns'
import { cn, formatDateTime, getRiskMeta } from '@/lib/utils'
import type { DataSourceType, PatternCategoryId, RiskLevel, ScanRecord } from '@/types/scan'

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest'
type DateRangeKey = 'all' | '7d' | '30d' | '90d'

export function HistoryPage() {
  const {
    allVisibleScans,
    liveScans,
    deleteLiveScan,
    clearLiveScans,
    preferences,
    backendHealth,
    checkingHealth,
    refreshHealth,
  } = useAppContext()

  const [query, setQuery] = useState('')
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | PatternCategoryId>('all')
  const [dateRange, setDateRange] = useState<DateRangeKey>('all')
  const [sourceFilter, setSourceFilter] = useState<'all' | DataSourceType>('all')
  const [sortBy, setSortBy] = useState<SortKey>('newest')

  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ScanRecord | null>(null)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const now = Date.now()
    const maxAgeMs =
      dateRange === '7d'
        ? 7 * 86400000
        : dateRange === '30d'
          ? 30 * 86400000
          : dateRange === '90d'
            ? 90 * 86400000
            : null

    const matches = allVisibleScans.filter((scan) => {
      if (riskFilter !== 'all' && scan.riskLevel !== riskFilter) return false
      if (sourceFilter !== 'all' && scan.source !== sourceFilter) return false
      if (categoryFilter !== 'all' && !scan.categoriesDetected.includes(categoryFilter)) {
        return false
      }
      if (maxAgeMs !== null) {
        const ts = new Date(scan.analyzedAt).getTime()
        if (!Number.isNaN(ts) && now - ts > maxAgeMs) return false
      }
      if (!q) return true
      const categoryNames = scan.categoriesDetected
        .map((c) => getPatternDefinition(c).name.toLowerCase())
        .join(' ')
      return (
        scan.url.toLowerCase().includes(q) ||
        scan.domain.toLowerCase().includes(q) ||
        scan.id.toLowerCase().includes(q) ||
        (scan.pageTitle?.toLowerCase().includes(q) ?? false) ||
        categoryNames.includes(q)
      )
    })

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.analyzedAt).getTime() - new Date(b.analyzedAt).getTime()
        case 'highest':
          return b.riskScore - a.riskScore
        case 'lowest':
          return a.riskScore - b.riskScore
        case 'newest':
        default:
          return new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime()
      }
    })
  }, [allVisibleScans, query, riskFilter, categoryFilter, dateRange, sourceFilter, sortBy])

  const hasActiveFilters =
    query.trim() !== '' ||
    riskFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateRange !== 'all' ||
    sourceFilter !== 'all' ||
    sortBy !== 'newest'

  const resetFilters = () => {
    setQuery('')
    setRiskFilter('all')
    setCategoryFilter('all')
    setDateRange('all')
    setSourceFilter('all')
    setSortBy('newest')
  }

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const compareScans = useMemo(
    () =>
      compareIds
        .map((id) => allVisibleScans.find((s) => s.id === id))
        .filter((s): s is ScanRecord => Boolean(s)),
    [compareIds, allVisibleScans],
  )

  const handleExportFiltered = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intentshield-history-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      {/* Header Strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral" className="text-xs">
            {filtered.length} of {allVisibleScans.length} records shown
          </Badge>
          <Badge variant={backendHealth?.online ? 'mint' : 'neutral'} className="text-xs">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                backendHealth?.online ? 'bg-[#2E8B6E]' : 'bg-[#9E92B5]',
              )}
              aria-hidden="true"
            />
            <span>{backendHealth?.online ? 'API Online' : 'API Offline'}</span>
          </Badge>
          {compareIds.length > 0 && (
            <Badge variant="default" className="text-xs">
              {compareIds.length}/2 selected to compare
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compareScans.length === 2 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <GitCompare className="h-3.5 w-3.5" />
              <span>Compare Selected</span>
            </Button>
          )}
          {filtered.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleExportFiltered}>
              <Download className="h-3.5 w-3.5" />
              <span>Export JSON</span>
            </Button>
          )}
          {liveScans.length > 0 && (
            <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Trash2 className="h-3.5 w-3.5 text-[#9B2D47]" />
                  <span>Clear Local Cache</span>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Clear locally cached live scans?</DialogTitle>
                  <DialogDescription>
                    This removes {liveScans.length} locally cached live scan
                    {liveScans.length === 1 ? '' : 's'} from this browser. Server-side records in
                    Flask are not affected.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={() => setClearDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      clearLiveScans()
                      setCompareIds([])
                      setClearDialogOpen(false)
                    }}
                  >
                    Clear Cache
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Link to="/scanner">
            <Button size="sm">
              <ScanSearch className="h-3.5 w-3.5" />
              <span>New Scan</span>
            </Button>
          </Link>
        </div>
      </div>

      {preferences.showDemoData && <DemoNoticeBanner />}

      {/* Search & Filter Toolbar */}
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-aurora-ink-muted" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search URL, domain, or pattern…"
              aria-label="Search scan history"
              className="h-10 pl-10"
            />
          </div>

          <div className="md:col-span-2">
            <Select value={riskFilter} onValueChange={(v) => setRiskFilter(v as 'all' | RiskLevel)}>
              <SelectTrigger aria-label="Filter by risk level">
                <SelectValue placeholder="Risk" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All risks</SelectItem>
                <SelectItem value="high">High Risk</SelectItem>
                <SelectItem value="medium">Medium Risk</SelectItem>
                <SelectItem value="low">Low Risk</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              value={categoryFilter}
              onValueChange={(v) => setCategoryFilter(v as 'all' | PatternCategoryId)}
            >
              <SelectTrigger aria-label="Filter by pattern category">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All patterns</SelectItem>
                {DARK_PATTERNS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as DateRangeKey)}>
              <SelectTrigger aria-label="Filter by date range">
                <SelectValue placeholder="Date range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
              <SelectTrigger aria-label="Sort scan history">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest First</SelectItem>
                <SelectItem value="oldest">Oldest First</SelectItem>
                <SelectItem value="highest">Highest Risk</SelectItem>
                <SelectItem value="lowest">Lowest Risk</SelectItem>
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={resetFilters}
                aria-label="Reset filters"
                className="shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Results Area */}
      {allVisibleScans.length === 0 ? (
        backendHealth && !backendHealth.online ? (
          <Card>
            <EmptyState
              icon={ServerOff}
              title="Unable to load detection history"
              description="The Flask backend is currently offline, so saved scan records could not be retrieved. No records are missing or fabricated."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={checkingHealth}
                    onClick={() => void refreshHealth()}
                  >
                    <RotateCcw className={cn('h-3.5 w-3.5', checkingHealth && 'animate-spin')} />
                    <span>Retry Connection</span>
                  </Button>
                  <Link to="/scanner">
                    <Button size="sm">
                      <ScanSearch className="h-3.5 w-3.5" />
                      <span>Open Website Scanner</span>
                    </Button>
                  </Link>
                </div>
              }
            />
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon={HistoryIcon}
              title="No detection history yet"
              description="You have not completed any website or screenshot scans yet."
              action={
                <Link to="/scanner">
                  <Button size="sm">
                    <ScanSearch className="h-3.5 w-3.5" />
                    <span>Open Website Scanner</span>
                  </Button>
                </Link>
              }
            />
          </Card>
        )
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            compact
            icon={Search}
            title="No matching scans"
            description="No records match your current search or filter settings."
            actionLabel="Reset filters"
            onAction={resetFilters}
          />
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E3DCF2] bg-[#F6F3FC]/80 text-[12px] font-semibold uppercase tracking-[0.09em] text-aurora-ink-soft">
                    <th className="py-3.5 pl-5 pr-2 w-12">Compare</th>
                    <th className="px-4 py-3.5">Website URL</th>
                    <th className="px-4 py-3.5">Date & Time</th>
                    <th className="px-4 py-3.5">Patterns Flagged</th>
                    <th className="px-4 py-3.5">Risk Level</th>
                    <th className="px-4 py-3.5">Source</th>
                    <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EBF8]">
                  {filtered.map((scan) => {
                    const riskMeta = getRiskMeta(scan.riskLevel)
                    const isSelected = compareIds.includes(scan.id)
                    return (
                      <tr key={scan.id} className="group transition-colors hover:bg-white/75">
                        <td className="py-4 pl-5 pr-2">
                          <button
                            type="button"
                            onClick={() => toggleCompare(scan.id)}
                            aria-label={`Select ${scan.domain} to compare`}
                            aria-pressed={isSelected}
                            className={cn(
                              'flex h-5 w-5 items-center justify-center rounded-md border transition-colors',
                              isSelected
                                ? 'border-aurora-violet bg-aurora-violet text-white'
                                : 'border-[#C6BBE0] bg-white hover:border-aurora-violet',
                            )}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                        <td className="max-w-[300px] px-4 py-4">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-mono text-[13.5px] font-semibold text-aurora-ink">
                              {scan.domain}
                            </span>
                            {scan.hasScreenshot && (
                              <ImageIcon
                                className="h-4 w-4 shrink-0 text-aurora-ink-soft"
                                aria-label="Screenshot attached"
                              />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-[12.5px] text-aurora-ink-soft">
                            {scan.url}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-[13px] text-aurora-ink-soft">
                          {formatDateTime(scan.analyzedAt)}
                        </td>
                        <td className="px-4 py-4">
                          {scan.categoriesDetected.length === 0 ? (
                            <span className="text-xs font-medium text-[#1D634C]">None</span>
                          ) : (
                            <div className="flex max-w-[220px] flex-wrap gap-1">
                              {scan.categoriesDetected.slice(0, 2).map((cat) => (
                                <span
                                  key={cat}
                                  className="rounded-full bg-[#F3EFFB] px-2 py-0.5 text-[11px] font-medium text-aurora-ink-soft"
                                >
                                  {getPatternDefinition(cat).shortName}
                                </span>
                              ))}
                              {scan.categoriesDetected.length > 2 && (
                                <span className="px-1.5 py-0.5 text-[11px] text-aurora-ink-muted">
                                  +{scan.categoriesDetected.length - 2}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="min-w-[126px] space-y-1.5">
                            <RiskBadge level={scan.riskLevel} score={scan.riskScore} />
                            <div className="h-1 w-24 overflow-hidden rounded-full bg-[#EFEBF7]">
                              <div
                                className={cn('h-full rounded-full', riskMeta.barClass)}
                                style={{ width: `${scan.riskScore}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <SourceBadge
                            source={scan.source}
                            label={scan.source === 'demo' ? 'DEMO' : 'Live'}
                          />
                        </td>
                        <td className="py-4 pl-4 pr-6 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link to={`/results/${scan.id}`}>
                              <Button variant="outline" size="sm" className="h-8">
                                <span>View</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            </Link>
                            {scan.source === 'live_api' && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-aurora-ink-muted hover:bg-aurora-rose-soft hover:text-[#9B2D47]"
                                aria-label={`Delete scan ${scan.domain}`}
                                onClick={() => setDeleteTarget(scan)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile / Tablet Floating Cards */}
          <div className="grid gap-3.5 md:grid-cols-2 lg:hidden">
            {filtered.map((scan) => (
              <div key={scan.id} className="glass-card-hover h-full space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13.5px] font-semibold text-aurora-ink">
                      {scan.domain}
                    </p>
                    <p className="mt-0.5 truncate text-[12.5px] text-aurora-ink-soft">{scan.url}</p>
                  </div>
                  <SourceBadge
                    source={scan.source}
                    label={scan.source === 'demo' ? 'DEMO' : 'Live'}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <RiskBadge level={scan.riskLevel} score={scan.riskScore} />
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-aurora-ink-muted">
                    <Calendar className="h-3 w-3" />
                    {formatDateTime(scan.analyzedAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Link to={`/results/${scan.id}`}>
                    <Button variant="outline" size="sm" className="h-8">
                      View Report
                    </Button>
                  </Link>
                  {scan.source === 'live_api' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-[#9B2D47] hover:bg-aurora-rose-soft"
                      onClick={() => setDeleteTarget(scan)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Delete Individual Record Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete scan record?</DialogTitle>
            <DialogDescription>
              This removes the locally cached record for{' '}
              <span className="font-mono font-semibold text-aurora-ink">
                {deleteTarget?.domain}
              </span>
              . Backend database deletion requires the Flask delete endpoint.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteTarget) {
                  deleteLiveScan(deleteTarget.id)
                  setCompareIds((prev) => prev.filter((id) => id !== deleteTarget.id))
                }
                setDeleteTarget(null)
              }}
            >
              Delete Record
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Side-by-Side Compare Scans Dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Compare Scans</DialogTitle>
            <DialogDescription>
              Side-by-side comparison of risk score, modalities, and flagged indicators.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            {compareScans.map((scan) => (
              <div key={scan.id} className="glass-subtle space-y-3 p-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[13px] font-semibold text-aurora-ink">
                      {scan.domain}
                    </span>
                    <SourceBadge source={scan.source} label={scan.source === 'demo' ? 'DEMO' : 'Live'} />
                  </div>
                  <p className="text-[12px] text-aurora-ink-muted">
                    {formatDateTime(scan.analyzedAt)}
                  </p>
                </div>
                <RiskBadge level={scan.riskLevel} score={scan.riskScore} />
                <div className="space-y-1 text-[13px] text-aurora-ink-soft">
                  <p>
                    <strong className="text-aurora-ink">Visual score:</strong>{' '}
                    {scan.visualAnalysis.score ?? '—'}
                  </p>
                  <p>
                    <strong className="text-aurora-ink">Text score:</strong>{' '}
                    {scan.textAnalysis.score ?? '—'}
                  </p>
                  <p>
                    <strong className="text-aurora-ink">Findings:</strong> {scan.detections.length}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {scan.categoriesDetected.length === 0 ? (
                    <span className="text-[12px] font-medium text-[#1D634C]">No flags</span>
                  ) : (
                    scan.categoriesDetected.map((cat) => (
                      <Badge key={cat} variant="neutral" className="text-[11px]">
                        {getPatternDefinition(cat).shortName}
                      </Badge>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
