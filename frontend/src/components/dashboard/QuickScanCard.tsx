import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Globe,
  ScanSearch,
  AlertCircle,
  ExternalLink,
  ImagePlus,
  ChevronDown,
  ChevronUp,
  Loader2,
  ServerOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScreenshotDropzone } from '@/components/common/ScreenshotDropzone'
import { useAppContext } from '@/context/AppContext'
import { ApiError } from '@/services/apiClient'
import { analyzeWebsite } from '@/services/scanService'
import { cn, validateWebsiteUrl } from '@/lib/utils'

interface QuickScanCardProps {
  backendOnline?: boolean
}

export function QuickScanCard({ backendOnline }: QuickScanCardProps) {
  const navigate = useNavigate()
  const { preferences, addLiveScan } = useAppContext()

  const [urlInput, setUrlInput] = useState('')
  const [urlError, setUrlError] = useState<string | null>(null)
  const [showUpload, setShowUpload] = useState(false)
  const [screenshot, setScreenshot] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [scanError, setScanError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting || fileError) return
    setScanError(null)

    const result = validateWebsiteUrl(urlInput)
    if (!result.valid || !result.normalizedUrl) {
      setUrlError(result.error ?? 'Enter a valid http:// or https:// website URL.')
      return
    }
    setUrlError(null)

    setSubmitting(true)
    try {
      const scanRecord = await analyzeWebsite({
        url: result.normalizedUrl,
        screenshot,
        options: preferences.defaultOptions,
      })
      addLiveScan(scanRecord)
      navigate(`/results/${scanRecord.id}`)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'network') {
          setScanError(
            'Backend is offline. Scan was not executed—no fake result was generated.',
          )
        } else if (err.code === 'unauthorized') {
          setScanError('Please sign in to run a website scan.')
        } else {
          setScanError(err.message)
        }
      } else {
        setScanError('Unable to complete the scan right now. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="flex flex-col justify-between border-t-2 border-t-[#5643ad] lg:col-span-7">
      <CardHeader className="border-b border-[#EFEBF7] bg-[#FAF9FD]">
        <CardTitle className="flex items-center gap-2 text-[16px]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEEAF8] text-[#5643ad]">
            <ScanSearch className="h-4 w-4" />
          </span>
          <span>Quick Website Scan</span>
        </CardTitle>
        <CardDescription>
          Submit a website URL and optional screenshot (PNG, JPG, JPEG, or WEBP · max 5 MB).
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="relative">
            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aurora-ink-muted" />
            <Input
              type="url"
              value={urlInput}
              disabled={submitting}
              onChange={(e) => {
                setUrlInput(e.target.value)
                if (urlError) setUrlError(null)
                if (scanError) setScanError(null)
              }}
              placeholder="https://example-store.com/checkout"
              aria-label="Website URL to scan"
              aria-invalid={Boolean(urlError)}
              className={cn(
                'h-10 rounded-lg pl-9 text-[13.5px]',
                urlError && 'border-aurora-rose/55 focus-visible:border-aurora-rose/70',
              )}
            />
          </div>

          {urlError ? (
            <p
              role="alert"
              className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{urlError}</span>
            </p>
          ) : (
            <p className="text-[12.5px] text-aurora-ink-muted">
              Accepts <span className="font-mono">http://</span> or{' '}
              <span className="font-mono">https://</span> URLs.
              {backendOnline === false && ' Backend is currently offline.'}
            </p>
          )}

          {/* Optional Screenshot Attachment */}
          <div className="space-y-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setShowUpload((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13px] font-semibold text-aurora-violet-deep transition-colors hover:bg-aurora-violet-soft/80 disabled:opacity-50"
            >
              <ImagePlus className="h-4 w-4" />
              <span>
                {screenshot
                  ? `Screenshot: ${screenshot.name}`
                  : 'Attach screenshot (PNG, JPG, WEBP)'}
              </span>
              {showUpload ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showUpload && (
              <ScreenshotDropzone
                file={screenshot}
                onChange={(file) => {
                  setScreenshot(file)
                  if (scanError) setScanError(null)
                }}
                compact
                error={fileError}
                onError={setFileError}
              />
            )}
          </div>

          {scanError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-aurora-amber/30 bg-aurora-amber-soft/80 px-3 py-2.5 text-[13px] text-[#7A4A06]"
            >
              <ServerOff className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={submitting || Boolean(fileError)}
            className="h-11 w-full text-[14.5px] font-semibold"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Scanning…</span>
              </>
            ) : (
              <>
                <span>Scan Website</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>

        <div className="flex items-center justify-between border-t border-[#ECE6F7] pt-3.5 text-[13px]">
          <span className="text-aurora-ink-soft">Need advanced options?</span>
          <Link
            to="/scanner"
            state={{ prefillUrl: urlInput.trim() || undefined, prefillFile: screenshot }}
            className="inline-flex items-center gap-1 font-semibold text-aurora-violet hover:underline"
          >
            <span>Open full scanner</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
