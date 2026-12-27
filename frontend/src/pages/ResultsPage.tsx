import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  Info,
  Lightbulb,
  Loader2,
  ScanSearch,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { RiskGauge } from '@/components/common/RiskGauge'
import { RiskBadge, SourceBadge } from '@/components/common/RiskBadge'
import { PatternIconTile } from '@/components/common/PatternIcon'
import { useAppContext } from '@/context/AppContext'
import { getPatternDefinition } from '@/data/darkPatterns'
import { fetchScanById } from '@/services/scanService'
import { cn, formatDateTime, getRiskMeta } from '@/lib/utils'
import type { PatternDetection, ScanRecord } from '@/types/scan'

function DetectionCard({ detection }: { detection: PatternDetection }) {
  const def = getPatternDefinition(detection.category)
  const riskMeta = getRiskMeta(detection.severity)

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card overflow-hidden p-5 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <PatternIconTile category={detection.category} size="md" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-semibold text-aurora-ink">{detection.title}</h4>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-aurora-ink-soft">
              <span className="font-semibold text-aurora-ink">{def.name}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 capitalize">
                {detection.modality === 'visual' ? (
                  <Eye className="h-3.5 w-3.5 text-aurora-violet" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[#227259]" />
                )}
                {detection.modality} analysis
              </span>
              {typeof detection.confidence === 'number' && (
                <>
                  <span>·</span>
                  <span className="font-mono">{detection.confidence}% confidence</span>
                </>
              )}
            </div>
          </div>
        </div>
        <RiskBadge level={detection.severity} className="self-start" />
      </div>

      {/* Supporting Evidence Box */}
      <div className="rounded-2xl border border-[#DFD6F2] bg-[#F5F2FB] p-4 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-aurora-ink-soft">
          <span>Supporting Evidence</span>
          <span className="font-normal normal-case tracking-normal text-aurora-ink-muted">{detection.location}</span>
        </div>
        <blockquote className="text-[15px] font-medium leading-relaxed text-aurora-ink">
          {detection.evidence}
        </blockquote>
        {detection.evidenceNote && (
          <p className="text-[13px] text-aurora-ink-soft">{detection.evidenceNote}</p>
        )}
      </div>

      {/* Why Suspicious + Recommended Action */}
      <div className="grid gap-3.5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E5DEF4] bg-white/85 p-4 space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-aurora-ink">
            <Info className={cn('h-4 w-4', riskMeta.textClass)} />
            Why this is suspicious
          </p>
          <p className="text-[14px] leading-relaxed text-aurora-ink-soft">
            {detection.whySuspicious}
          </p>
        </div>

        <div className="rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/70 p-4 space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#1D634C]">
            <Lightbulb className="h-4 w-4" />
            Recommended safer action
          </p>
          <p className="text-[14px] leading-relaxed text-[#1A4D3D]">{detection.saferAction}</p>
        </div>
      </div>
    </motion.article>
  )
}

export function ResultsPage() {
  const { scanId } = useParams<{ scanId: string }>()
  const location = useLocation()
  const navReport = (location.state as { report?: ScanRecord } | null)?.report ?? null
  const { findScanById } = useAppContext()

  const [scan, setScan] = useState<ScanRecord | null>(() =>
    navReport && navReport.id === scanId ? navReport : scanId ? findScanById(scanId) ?? null : null,
  )
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!scanId) {
      setScan(null)
      return
    }
    const localMatch = findScanById(scanId)
    if (localMatch) {
      setScan(localMatch)
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    fetchScanById(scanId)
      .then((remote) => {
        if (!cancelled) setScan(remote)
      })
      .catch(() => {
        if (!cancelled) setScan(null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [scanId, findScanById])

  if (loading) {
    return (
      <Card className="flex flex-col items-center justify-center py-20 text-center">
        <Loader2 className="mb-3 h-7 w-7 animate-spin text-aurora-violet" />
        <p className="text-sm font-medium text-aurora-ink">Loading analysis report…</p>
      </Card>
    )
  }

  if (!scan) {
    return (
      <Card className="mx-auto max-w-xl py-16 text-center">
        <CardContent className="flex flex-col items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-aurora-violet-soft text-aurora-violet">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-semibold text-aurora-ink">Report not found</h2>
          <p className="max-w-sm text-sm text-aurora-ink-soft">
            We couldn’t locate a scan record with ID{' '}
            <span className="font-mono text-xs">{scanId}</span>. It may have been cleared or lives
            on an offline backend.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            <Link to="/history">
              <Button variant="outline">Back to History</Button>
            </Link>
            <Link to="/scanner">
              <Button>
                <ScanSearch className="h-4 w-4" />
                <span>Start New Scan</span>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    )
  }

  const visualDetections = scan.detections.filter((d) => d.modality === 'visual')
  const textDetections = scan.detections.filter((d) => d.modality === 'text')

  const handleCopySummary = async () => {
    const lines = [
      `IntentShield Report (${scan.source === 'demo' ? 'DEMO SAMPLE' : 'LIVE SCAN'})`,
      `URL: ${scan.url}`,
      `Risk Score: ${scan.riskScore}/100 (${scan.riskLevel.toUpperCase()})`,
      `Detected Patterns: ${
        scan.categoriesDetected.length
          ? scan.categoriesDetected.map((c) => getPatternDefinition(c).name).join(', ')
          : 'None'
      }`,
      `Summary: ${scan.summary}`,
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API may be restricted
    }
  }

  const computedConfidence =
    typeof scan.detectionConfidence === 'number'
      ? Math.round(scan.detectionConfidence)
      : (() => {
          const vals = scan.detections
            .map((d) => d.confidence)
            .filter((v): v is number => typeof v === 'number')
          if (vals.length === 0) return null
          return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
        })()

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(scan, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intentshield-${scan.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportTextReport = () => {
    const lines = [
      `IntentShield Analysis Report`,
      `Report ID: ${scan.id}`,
      `Source: ${scan.source === 'demo' ? 'ILLUSTRATIVE DEMO DATA' : 'LIVE API'}`,
      `Website: ${scan.url}`,
      `Scan Date: ${formatDateTime(scan.analyzedAt)}`,
      `Overall Risk Score: ${scan.riskScore}/100 (${scan.riskLevel.toUpperCase()})`,
      `Detection Confidence: ${computedConfidence !== null ? `${computedConfidence}%` : 'Not provided'}`,
      ``,
      `Note: Flagged patterns are consumer-risk indicators, not legal proof of fraud.`,
      ``,
      `Summary: ${scan.summary}`,
      ``,
      `Findings (${scan.detections.length}):`,
      ...scan.detections.map(
        (d, i) =>
          `${i + 1}. [${d.severity.toUpperCase()}] ${d.title} (${d.modality})\n   Evidence: ${d.evidence}\n   Why suspicious: ${d.whySuspicious}\n   Safer action: ${d.saferAction}`,
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `intentshield-${scan.id}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-aurora-ink-soft transition-colors hover:text-aurora-violet"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Detection History</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCopySummary}>
            {copied ? <Check className="h-3.5 w-3.5 text-aurora-mint" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Summary'}</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportTextReport}>
            <FileText className="h-3.5 w-3.5" />
            <span>Download TXT</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </Button>
          <Link to="/scanner">
            <Button size="sm">
              <ScanSearch className="h-3.5 w-3.5" />
              <span>Scan Another</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Explicit Honesty Banner for Demo Reports */}
      {scan.source === 'demo' && (
        <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-[#C7BBE7] bg-[#F6F2FD]/85 px-4 py-3 text-xs text-[#54467C] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 sm:items-center">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" />
            <span>
              <strong className="font-semibold">Sample Demo Report:</strong>{' '}
              {scan.disclaimer ??
                'This report uses illustrative demo data to showcase IntentShield’s explainable results layout.'}
            </span>
          </div>
          <Badge variant="demo" className="self-start sm:self-center">
            Not a live scan
          </Badge>
        </div>
      )}

      {/* Hero Risk Overview Card */}
      <Card className="overflow-hidden p-6 sm:p-7">
        <div className="grid gap-7 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col items-center justify-center lg:col-span-4 lg:border-r lg:border-[#ECE7F6] lg:pr-6">
            <RiskGauge score={scan.riskScore} level={scan.riskLevel} size={212} />
            <RiskBadge level={scan.riskLevel} className="mt-2" />
            <div className="mt-3 rounded-xl border border-[#E5DDF5] bg-[#F6F3FC]/85 px-3.5 py-2 text-center text-[12.5px]">
              <span className="text-aurora-ink-muted">Detection Confidence: </span>
              <span className="font-mono font-semibold text-aurora-ink">
                {computedConfidence !== null ? `${computedConfidence}%` : 'Not provided'}
              </span>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <SourceBadge source={scan.source} />
              <span className="text-xs text-aurora-ink-muted">
                {formatDateTime(scan.analyzedAt)}
              </span>
              <Badge variant="neutral" className="font-mono text-[11px]">
                ID: {scan.id}
              </Badge>
              {scan.hasScreenshot && (
                <Badge variant="neutral" className="text-[11px]">
                  <ImageIcon className="h-3 w-3" />
                  <span>{scan.screenshotName ?? 'Screenshot included'}</span>
                </Badge>
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-xl font-bold tracking-tight text-aurora-ink sm:text-2xl">
                {scan.pageTitle ?? scan.domain}
              </h2>
              <div className="flex items-center gap-1.5 font-mono text-xs text-aurora-ink-muted break-all">
                <span>{scan.url}</span>
                {scan.source === 'live_api' && (
                  <a
                    href={scan.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 text-aurora-violet hover:text-aurora-violet-deep"
                    aria-label="Open scanned URL in new tab"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            <p className="text-sm leading-relaxed text-aurora-ink-soft">{scan.summary}</p>
            <p className="text-[12.5px] text-aurora-ink-muted">
              Note: Detected dark-pattern indicators highlight consumer-risk cues—they do not by
              themselves prove a website is fraudulent.
            </p>

            {/* Detected Category Chips */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-aurora-ink-muted">
                Detected Dark Pattern Categories ({scan.categoriesDetected.length})
              </p>
              {scan.categoriesDetected.length === 0 ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-aurora-mint/25 bg-aurora-mint-soft px-3 py-1 text-xs font-medium text-aurora-mint">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>No deceptive patterns flagged in this report</span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {scan.categoriesDetected.map((cat) => (
                    <div
                      key={cat}
                      className="inline-flex items-center gap-2 rounded-full border border-[#E4DDF3] bg-white/80 py-1 pl-1.5 pr-3 text-xs font-medium text-aurora-ink shadow-sm"
                    >
                      <PatternIconTile category={cat} size="sm" className="h-6 w-6 rounded-full [&_svg]:h-3.5 [&_svg]:w-3.5" />
                      <span>{getPatternDefinition(cat).name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Separate Visual vs. Text Analysis Overview Cards */}
      <section className="grid gap-5 md:grid-cols-2">
        {[
          {
            data: scan.visualAnalysis,
            title: 'Visual UI Analysis',
            subtitle: 'Layout hierarchy, contrast, defaults & overlays',
            icon: Eye,
            accentClass: 'bg-aurora-violet-soft text-aurora-violet border-aurora-violet/15',
            barClass: 'bg-aurora-violet',
          },
          {
            data: scan.textAnalysis,
            title: 'Text & Copy Analysis',
            subtitle: 'Urgency cues, scarcity claims & renewal phrasing',
            icon: FileText,
            accentClass: 'bg-aurora-mint-soft text-aurora-mint border-aurora-mint/20',
            barClass: 'bg-aurora-mint',
          },
        ].map(({ data, title, subtitle, icon: Icon, accentClass, barClass }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border',
                    accentClass,
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <CardTitle>{title}</CardTitle>
                  <CardDescription className="text-xs">{subtitle}</CardDescription>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono text-xl font-bold text-aurora-ink">
                  {data.score ?? '—'}
                </span>
                <p className="text-[11px] text-aurora-ink-muted">
                  {data.findingsCount} finding{data.findingsCount === 1 ? '' : 's'}
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {typeof data.score === 'number' && (
                <Progress value={data.score} indicatorClassName={barClass} />
              )}
              <p className="text-[14px] leading-relaxed text-aurora-ink-soft">{data.summary}</p>
              {data.signals.length > 0 && (
                <ul className="space-y-2 pt-1">
                  {data.signals.map((sig) => (
                    <li key={sig} className="flex items-start gap-2.5 text-[13.5px] text-aurora-ink-soft">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-aurora-violet/70" />
                      <span>{sig}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Evidence Breakdown Tabs */}
      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-aurora-ink">
              Evidence & Explanations
            </h3>
            <p className="text-xs text-aurora-ink-muted">
              Every flagged pattern includes supporting evidence, why it is manipulative, and a safer next step.
            </p>
          </div>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="all">All Evidence ({scan.detections.length})</TabsTrigger>
            <TabsTrigger value="visual">
              <Eye className="h-3.5 w-3.5" />
              Visual ({visualDetections.length})
            </TabsTrigger>
            <TabsTrigger value="text">
              <FileText className="h-3.5 w-3.5" />
              Text ({textDetections.length})
            </TabsTrigger>
          </TabsList>

          {(['all', 'visual', 'text'] as const).map((tab) => {
            const list =
              tab === 'all'
                ? scan.detections
                : tab === 'visual'
                  ? visualDetections
                  : textDetections
            return (
              <TabsContent key={tab} value={tab} className="space-y-4">
                {list.length === 0 ? (
                  <Card className="p-8 text-center">
                    <ShieldCheck className="mx-auto mb-2.5 h-8 w-8 text-aurora-mint" />
                    <p className="text-sm font-semibold text-aurora-ink">
                      No {tab === 'all' ? '' : `${tab} `}patterns flagged
                    </p>
                    <p className="mt-1 text-xs text-aurora-ink-muted">
                      This analysis section did not surface deceptive cues for this record.
                    </p>
                  </Card>
                ) : (
                  list.map((det) => <DetectionCard key={det.id} detection={det} />)
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      </section>

      {/* Recommended Safer Actions Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-aurora-mint" />
            <span>Recommended Safer Actions</span>
          </CardTitle>
          <CardDescription>
            Practical steps consumers can take before proceeding on this page
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 md:grid-cols-2">
            {scan.recommendedActions.map((action, idx) => (
              <li
                key={action}
                className="flex items-start gap-3 rounded-2xl border border-aurora-mint/20 bg-aurora-mint-soft/45 p-3.5 text-sm text-[#215241]"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-aurora-mint shadow-sm">
                  {idx + 1}
                </span>
                <span className="text-[14px] leading-relaxed">{action}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
