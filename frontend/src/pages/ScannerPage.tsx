import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe,
  ImagePlus,
  Layers,
  ScanSearch,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ServerOff,
  RotateCcw,
  Settings,
  FlaskConical,
  ArrowRight,
  Info,
  BookOpen,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScreenshotDropzone } from '@/components/common/ScreenshotDropzone'
import { useAppContext } from '@/context/AppContext'
import { ApiError } from '@/services/apiClient'
import { analyzeWebsite } from '@/services/scanService'
import { getApiBaseUrl } from '@/services/apiConfig'
import { cn, formatBytes, validateWebsiteUrl } from '@/lib/utils'
import type { ScanMode, ScanOptions } from '@/types/scan'

interface ScannerLocationState {
  prefillUrl?: string
  prefillFile?: File | null
  autoStart?: boolean
}

type ScanStage = 'idle' | 'validating' | 'submitting' | 'processing' | 'completed' | 'failed'

const SCAN_MODES: {
  id: ScanMode
  label: string
  desc: string
  icon: typeof Globe
}[] = [
  {
    id: 'url_only',
    label: 'Website URL',
    desc: 'Inspect live page content & structure',
    icon: Globe,
  },
  {
    id: 'screenshot_only',
    label: 'Screenshot Only',
    desc: 'Analyze an uploaded capture visually',
    icon: ImagePlus,
  },
  {
    id: 'combined',
    label: 'URL + Screenshot',
    desc: 'Submit both together when supported',
    icon: Layers,
  },
]

const EXPECTED_PIPELINE_STAGES = [
  'Validating input',
  'Acquiring website content',
  'Analyzing text patterns',
  'Inspecting visual elements',
  'Preparing evidence report',
]

function resolveEffectiveScanOptions(mode: ScanMode, prefs: ScanOptions) {
  const hasScreenshot = mode === 'screenshot_only' || mode === 'combined'
  const isScreenshotOnly = mode === 'screenshot_only'

  const visualEffective = hasScreenshot ? prefs.visualInspection : false
  const textEffective =
    isScreenshotOnly && !prefs.visualInspection ? false : prefs.textInspection
  const checkoutEffective =
    isScreenshotOnly && !prefs.visualInspection ? false : prefs.checkoutHeuristics

  const effective: ScanOptions = {
    textInspection: textEffective,
    visualInspection: visualEffective,
    checkoutHeuristics: checkoutEffective,
  }

  const statuses: {
    key: keyof ScanOptions
    label: string
    active: boolean
    reason: string
  }[] = [
    {
      key: 'textInspection',
      label: 'Text Analysis (NLP)',
      active: textEffective,
      reason: !prefs.textInspection
        ? 'Off'
        : isScreenshotOnly && !prefs.visualInspection
          ? 'Needs OCR'
          : 'On',
    },
    {
      key: 'visualInspection',
      label: 'Visual / OCR Analysis',
      active: visualEffective,
      reason: !prefs.visualInspection
        ? 'Off'
        : !hasScreenshot
          ? 'Screenshot only'
          : 'On',
    },
    {
      key: 'checkoutHeuristics',
      label: 'Checkout Heuristics',
      active: checkoutEffective,
      reason: !prefs.checkoutHeuristics
        ? 'Off'
        : isScreenshotOnly && !prefs.visualInspection
          ? 'Needs OCR'
          : 'On',
    },
  ]

  const activeCount = statuses.filter((item) => item.active).length

  return { effective, statuses, activeCount }
}

export function ScannerPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { preferences, addLiveScan, backendHealth } = useAppContext()

  const navState = (location.state as ScannerLocationState | null) ?? null
  const autoStartedRef = useRef(false)

  const initialMode: ScanMode =
    navState?.prefillUrl && navState?.prefillFile
      ? 'combined'
      : navState?.prefillFile
        ? 'screenshot_only'
        : 'url_only'

  const [scanMode, setScanMode] = useState<ScanMode>(initialMode)
  const [urlInput, setUrlInput] = useState(navState?.prefillUrl ?? '')
  const [urlError, setUrlError] = useState<string | null>(null)
  const [normalizedHint, setNormalizedHint] = useState<string | null>(null)
  const [screenshot, setScreenshot] = useState<File | null>(navState?.prefillFile ?? null)
  const [fileError, setFileError] = useState<string | null>(null)

  const [stage, setStage] = useState<ScanStage>('idle')
  const [submittedSummary, setSubmittedSummary] = useState<{
    mode: ScanMode
    url?: string
    fileName?: string
    fileSize?: string
  } | null>(null)
  const [apiError, setApiError] = useState<{
    title: string
    message: string
  } | null>(null)

  const needsUrl = scanMode === 'url_only' || scanMode === 'combined'
  const needsScreenshot = scanMode === 'screenshot_only' || scanMode === 'combined'

  const [optionsError, setOptionsError] = useState<string | null>(null)
  const {
    statuses: optionStatuses,
    activeCount: activeModuleCount,
  } = resolveEffectiveScanOptions(scanMode, preferences.defaultOptions)

  const isBusy = stage === 'validating' || stage === 'submitting' || stage === 'processing'

  const executeScan = async (
    targetMode: ScanMode,
    targetUrl: string | undefined,
    targetFile: File | null,
  ) => {
    const { effective: modeOptions } = resolveEffectiveScanOptions(
      targetMode,
      preferences.defaultOptions,
    )
    setStage('submitting')
    setApiError(null)
    setOptionsError(null)
    setSubmittedSummary({
      mode: targetMode,
      url: targetUrl,
      fileName: targetFile?.name,
      fileSize: targetFile ? formatBytes(targetFile.size) : undefined,
    })

    try {
      const requestPromise = analyzeWebsite({
        mode: targetMode,
        url: targetUrl,
        screenshot: targetFile,
        options: modeOptions,
      })
      setStage('processing')
      const result = await requestPromise

      if (!result || typeof result.id !== 'string' || !result.id.trim()) {
        setApiError({
          title: 'Invalid Backend Response',
          message:
            'The backend returned a response without a valid report identifier. Please confirm the API contract.',
        })
        setStage('failed')
        return
      }

      addLiveScan(result)
      setStage('completed')
      navigate(`/results/${encodeURIComponent(result.id)}`, { state: { report: result } })
    } catch (err) {
      if (err instanceof ApiError) {
        setApiError({
          title:
            err.code === 'network'
              ? 'Flask Backend Not Reachable'
              : err.code === 'unauthorized'
                ? 'Authentication Required'
                : err.code === 'timeout'
                  ? 'Scan Request Timed Out'
                  : 'Scan Failed',
          message: err.message,
        })
      } else {
        setApiError({
          title: 'Scan Could Not Be Completed',
          message: 'An unexpected error occurred while contacting the analysis service.',
        })
      }
      setStage('failed')
    }
  }

  useEffect(() => {
    if (navState?.autoStart && navState.prefillUrl && !autoStartedRef.current) {
      autoStartedRef.current = true
      const validated = validateWebsiteUrl(navState.prefillUrl)
      if (validated.valid && validated.normalizedUrl) {
        void executeScan(initialMode, validated.normalizedUrl, navState.prefillFile ?? null)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isBusy) return
    setStage('validating')
    setApiError(null)

    let validatedUrl: string | undefined
    let hasValidationError = false

    if (needsUrl) {
      const result = validateWebsiteUrl(urlInput)
      if (!result.valid || !result.normalizedUrl) {
        setUrlError(result.error ?? 'Enter a valid http:// or https:// website URL.')
        setNormalizedHint(null)
        hasValidationError = true
      } else {
        setUrlError(null)
        setNormalizedHint(result.wasAutoPrefixed ? `Normalized to ${result.normalizedUrl}` : null)
        validatedUrl = result.normalizedUrl
      }
    } else {
      setUrlError(null)
      setNormalizedHint(null)
    }

    if (needsScreenshot) {
      if (fileError) {
        hasValidationError = true
      } else if (!screenshot) {
        setFileError('Please upload a PNG, JPG, JPEG, or WEBP screenshot (max 5 MB).')
        hasValidationError = true
      }
    }

    if (activeModuleCount === 0) {
      setOptionsError(
        scanMode === 'screenshot_only' && !preferences.defaultOptions.visualInspection
          ? 'Enable Visual / OCR Analysis in Scan Preferences to analyze a screenshot.'
          : 'No scan modules are active for this mode. Enable at least one module in Scan Preferences.',
      )
      hasValidationError = true
    } else {
      setOptionsError(null)
    }

    if (hasValidationError) {
      setStage('idle')
      return
    }

    void executeScan(scanMode, validatedUrl, needsScreenshot ? screenshot : null)
  }

  const handleClear = () => {
    if (isBusy) return
    setUrlInput('')
    setUrlError(null)
    setNormalizedHint(null)
    setScreenshot(null)
    setFileError(null)
    setOptionsError(null)
    setApiError(null)
    setSubmittedSummary(null)
    setStage('idle')
  }

  const submitLabel =
    scanMode === 'screenshot_only'
      ? 'Analyze Screenshot'
      : scanMode === 'combined'
        ? 'Scan URL & Screenshot'
        : 'Scan Website'

  return (
    <div className="space-y-5">
      {/* Informational Indicator Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[#DFD6F2] bg-white/75 px-4 py-3 text-[13.5px] text-aurora-ink-soft backdrop-blur-md">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-aurora-violet" />
        <span>
          Automated findings are <strong className="font-semibold text-aurora-ink">indicators</strong>{' '}
          to support consumer judgment—not legal proof of fraud. Review every alert alongside its
          supporting evidence.
        </span>
      </div>

      <div className="grid gap-5 xl:grid-cols-12">
        {/* Main Scanner Column */}
        <form onSubmit={handleSubmit} noValidate className="space-y-5 xl:col-span-8">
          {/* Scan Mode Selection Card */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Scan Mode</CardTitle>
                  <CardDescription>
                    Screenshot analysis and live website analysis may surface different evidence.
                  </CardDescription>
                </div>
                <Badge variant={backendHealth?.online ? 'mint' : 'neutral'} className="text-xs">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      backendHealth?.online ? 'bg-[#2E8B6E]' : 'bg-[#9E92B5]',
                    )}
                  />
                  <span>{backendHealth?.online ? 'API Online' : 'API Offline'}</span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Scan mode">
                {SCAN_MODES.map((mode) => {
                  const Icon = mode.icon
                  const selected = scanMode === mode.id
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isBusy}
                      onClick={() => {
                        setScanMode(mode.id)
                        setUrlError(null)
                        setOptionsError(null)
                        setApiError(null)
                      }}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition-all duration-200 aurora-focus disabled:opacity-60',
                        selected
                          ? 'border-aurora-violet/40 bg-aurora-violet-soft/80 shadow-aurora-soft'
                          : 'border-[#E2DAF2] bg-white/70 hover:bg-white',
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-xl transition-colors',
                          selected
                            ? 'bg-aurora-violet text-white shadow-sm'
                            : 'bg-[#F3EFFB] text-aurora-ink-soft',
                        )}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-aurora-ink">{mode.label}</p>
                        <p className="mt-0.5 text-[12.5px] leading-snug text-aurora-ink-soft">
                          {mode.desc}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-[#EAE4F6] bg-[#F8F6FC]/85 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-aurora-ink-muted">
                    Scan Preferences
                  </span>
                  {optionStatuses.map((item) => (
                    <Badge
                      key={item.key}
                      variant={item.active ? 'default' : 'neutral'}
                      className="text-[11.5px] font-medium"
                    >
                      {item.label}: {item.reason}
                    </Badge>
                  ))}
                </div>
                <Link
                  to="/settings?tab=scanner"
                  className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-semibold text-aurora-violet hover:underline"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </Link>
              </div>

              {optionsError && (
                <p
                  role="alert"
                  className="mt-2.5 flex items-start gap-1.5 text-[13px] font-medium text-[#9B2D47]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {optionsError}{' '}
                    <Link to="/settings?tab=scanner" className="underline">
                      Open Scan Preferences
                    </Link>
                  </span>
                </p>
              )}
            </CardContent>
          </Card>

          {/* Separate Website URL Scanner Card */}
          {needsUrl && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-[18px] w-[18px] text-aurora-violet" />
                  <span>Website URL Scanner</span>
                </CardTitle>
                <CardDescription>
                  Enter an HTTP or HTTPS website address. Scanning starts only when you submit.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Label htmlFor="scanner-url-input" className="text-[14px] font-semibold text-aurora-ink">
                  Website URL
                </Label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
                  <Input
                    id="scanner-url-input"
                    type="url"
                    value={urlInput}
                    disabled={isBusy}
                    onChange={(e) => {
                      setUrlInput(e.target.value)
                      if (urlError) setUrlError(null)
                      if (normalizedHint) setNormalizedHint(null)
                    }}
                    placeholder="https://example-store.com"
                    aria-invalid={Boolean(urlError)}
                    className={cn(
                      'h-10 rounded-lg pl-10 pr-4 font-mono text-[13.5px]',
                      urlError &&
                        'border-aurora-rose/55 focus-visible:border-aurora-rose/70 focus-visible:ring-aurora-rose/15',
                    )}
                  />
                </div>
                {urlError ? (
                  <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{urlError}</span>
                  </p>
                ) : normalizedHint ? (
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#1D634C]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{normalizedHint}</span>
                  </p>
                ) : (
                  <p className="text-[12.5px] text-aurora-ink-muted">
                    Client-side checks validate URL syntax only. SSRF protection and safe fetching
                    must be enforced by the Flask backend.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* Separate Screenshot Upload Card */}
          {needsScreenshot && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2">
                  <ImagePlus className="h-[18px] w-[18px] text-aurora-violet" />
                  <span>Screenshot Upload</span>
                </CardTitle>
                <CardDescription>
                  Attach a checkout, pricing, or modal screenshot (PNG, JPG, JPEG, or WEBP · max 5
                  MB). Backend validation is also required.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScreenshotDropzone
                  file={screenshot}
                  onChange={(file) => {
                    setScreenshot(file)
                    if (file && fileError) setFileError(null)
                  }}
                  error={fileError}
                  onError={setFileError}
                />
              </CardContent>
            </Card>
          )}

          {/* Submit Action Bar */}
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.09em] text-aurora-ink-muted">
                  Target Endpoint (Pending Backend Confirmation)
                </p>
                <p className="truncate font-mono text-[13px] font-medium text-aurora-ink-soft">
                  POST {getApiBaseUrl()}/api/analyze
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 px-5 text-[14px]"
                  disabled={isBusy}
                  onClick={handleClear}
                >
                  Clear
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={isBusy}
                  className="h-11 min-w-[190px] px-6 text-[14.5px] font-semibold"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {stage === 'validating'
                          ? 'Validating…'
                          : stage === 'submitting'
                            ? 'Submitting…'
                            : 'Processing…'}
                      </span>
                    </>
                  ) : (
                    <>
                      <ScanSearch className="h-4 w-4" />
                      <span>{submitLabel}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>

          {/* Honest Loading State (NO fake percentages or fabricated completion) */}
          <AnimatePresence mode="wait">
            {isBusy && (
              <motion.div
                key="loading-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                role="status"
                aria-live="polite"
                className="glass-panel space-y-4 p-6"
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-aurora-violet text-white shadow-sm">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </span>
                  <div>
                    <h3 className="text-[16px] font-semibold text-aurora-ink">
                      {stage === 'validating'
                        ? 'Validating inputs…'
                        : stage === 'submitting'
                          ? 'Submitting scan request…'
                          : 'Waiting for backend processing…'}
                    </h3>
                    <p className="text-[13.5px] text-aurora-ink-soft">
                      Status: <span className="font-mono font-medium uppercase">{stage}</span> — no
                      simulated progress or fabricated results are displayed.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#E5DDF5] bg-[#F6F3FC]/80 p-4">
                  <p className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.09em] text-aurora-ink-muted">
                    Expected backend pipeline stages
                  </p>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {EXPECTED_PIPELINE_STAGES.map((label) => (
                      <li
                        key={label}
                        className="flex items-center gap-2 text-[13.5px] text-aurora-ink-soft"
                      >
                        <span className="h-2 w-2 rounded-full bg-aurora-violet/45" />
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

            {stage === 'completed' && (
              <motion.div
                key="completed-panel"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                role="status"
                className="glass-panel flex items-center gap-3 border-aurora-mint/30 bg-aurora-mint-soft/70 p-4 text-[14px] text-[#1A4D3D]"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#227259]" />
                <span>Scan completed. Opening analysis report…</span>
              </motion.div>
            )}

            {stage === 'failed' && apiError && (
              <motion.div
                key="error-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                role="alert"
                className="glass-panel space-y-4 border-aurora-amber/35 bg-white/92 p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-aurora-amber/30 bg-aurora-amber-soft text-[#8C5609]">
                    <ServerOff className="h-5 w-5" />
                  </span>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[17px] font-semibold text-aurora-ink">
                        {apiError.title}
                      </h3>
                      <Badge variant="amber">No scan completed</Badge>
                    </div>
                    <p className="text-[14px] leading-relaxed text-aurora-ink-soft">
                      {apiError.message}
                    </p>
                    <p className="text-[13px] text-aurora-ink-muted">
                      You remain on the Website Scanner page. No fabricated risk score or detection
                      evidence has been generated.
                    </p>
                  </div>
                </div>

                {submittedSummary && (
                  <div className="glass-subtle space-y-1.5 p-3.5 text-[13px] text-aurora-ink-soft">
                    {submittedSummary.url && (
                      <p className="truncate">
                        <strong className="font-semibold text-aurora-ink">URL:</strong>{' '}
                        <span className="font-mono">{submittedSummary.url}</span>
                      </p>
                    )}
                    {submittedSummary.fileName && (
                      <p className="truncate">
                        <strong className="font-semibold text-aurora-ink">Screenshot:</strong>{' '}
                        {submittedSummary.fileName} ({submittedSummary.fileSize})
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    type="button"
                    onClick={() => {
                      if (submittedSummary) {
                        void executeScan(
                          submittedSummary.mode,
                          submittedSummary.url,
                          needsScreenshot ? screenshot : null,
                        )
                      }
                    }}
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Retry Request</span>
                  </Button>
                  <Link to="/settings?tab=api">
                    <Button type="button" variant="outline">
                      <Settings className="h-4 w-4" />
                      <span>Backend Settings</span>
                    </Button>
                  </Link>
                  <Link to="/results/demo-stayhaven-booking">
                    <Button type="button" variant="secondary">
                      <FlaskConical className="h-4 w-4" />
                      <span>View Sample Report Format</span>
                    </Button>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Focused Right Column */}
        <aside className="space-y-5 xl:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#227259]" />
                <span>Submission Tips</span>
              </CardTitle>
              <CardDescription>How to gather clearer evidence for review</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13.5px] leading-relaxed text-aurora-ink-soft">
              <div className="glass-subtle p-4">
                <p className="font-semibold text-aurora-ink">Capture the checkout step</p>
                <p className="mt-1">
                  Unexpected fees, urgency banners, and pre-checked extras usually appear right
                  before payment.
                </p>
              </div>
              <div className="glass-subtle p-4">
                <p className="font-semibold text-aurora-ink">Screenshots complement URLs</p>
                <p className="mt-1">
                  Live URL extraction captures DOM structure, while screenshots preserve visual
                  contrast, dialogs, and overlays as seen by the shopper.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-aurora-violet-soft text-aurora-violet">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-[15px] font-semibold text-aurora-ink">
                    Learn how analysis works
                  </p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-aurora-ink-soft">
                    Review the 4-stage AI pipeline, Risk Score vs. Confidence guide, and the 6
                    dark-pattern categories.
                  </p>
                </div>
              </div>
              <Link to="/how-it-works" className="inline-block">
                <Button variant="outline" size="sm" className="h-9 px-4 text-[13px]">
                  <span>How It Works</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  )
}
