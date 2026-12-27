import React, { useEffect, useRef, useState } from 'react'
import { ImagePlus, RefreshCw, Trash2, AlertCircle, CheckCircle2, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn, formatBytes, validateScreenshotFile } from '@/lib/utils'

interface ScreenshotDropzoneProps {
  file: File | null
  onChange: (file: File | null) => void
  compact?: boolean
  error?: string | null
  onError?: (msg: string | null) => void
}

export function ScreenshotDropzone({
  file,
  onChange,
  compact = false,
  error: externalError,
  onError,
}: ScreenshotDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const displayError = externalError ?? localError

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null)
      setDimensions(null)
      return
    }
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)

    const img = new Image()
    img.onload = () => {
      setDimensions({ w: img.naturalWidth, h: img.naturalHeight })
    }
    img.src = objectUrl

    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  const handleFile = (candidate: File | undefined) => {
    if (!candidate) return
    const result = validateScreenshotFile(candidate)
    if (!result.valid) {
      const msg = result.error ?? 'Invalid screenshot file.'
      setLocalError(msg)
      onError?.(msg)
      return
    }
    setLocalError(null)
    onError?.(null)
    onChange(candidate)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragging(false)
    const dropped = e.dataTransfer.files?.[0]
    handleFile(dropped)
  }

  const clearFile = () => {
    setLocalError(null)
    onError?.(null)
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-2.5">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        aria-label="Upload website screenshot"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragEnter={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(e) => {
            e.preventDefault()
            setDragging(false)
          }}
          onDrop={handleDrop}
          className={cn(
            'group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all duration-200 aurora-focus',
            compact ? 'px-4 py-5' : 'px-6 py-9',
            dragging
              ? 'border-aurora-violet bg-aurora-violet-soft/75 scale-[1.005]'
              : displayError
                ? 'border-aurora-rose/50 bg-aurora-rose-soft/40 hover:bg-aurora-rose-soft/50'
                : 'border-[#C7BBE3] bg-white/70 hover:border-aurora-violet/60 hover:bg-white/92',
          )}
        >
          <div
            className={cn(
              'mb-3 flex items-center justify-center rounded-2xl border transition-transform duration-200 group-hover:-translate-y-0.5',
              compact ? 'h-10 w-10' : 'h-14 w-14',
              dragging
                ? 'bg-aurora-violet text-white border-aurora-violet'
                : 'bg-aurora-violet-soft text-aurora-violet border-aurora-violet/20',
            )}
          >
            <ImagePlus className={compact ? 'h-5 w-5' : 'h-6 w-6'} strokeWidth={1.9} />
          </div>
          <p className={cn('font-semibold text-aurora-ink', compact ? 'text-sm' : 'text-[15px]')}>
            {dragging ? 'Drop screenshot to attach' : 'Drag and drop a screenshot here'}
          </p>
          <p className="mt-1 text-[13px] text-aurora-ink-soft">
            PNG, JPG, JPEG, or WEBP · Max 5 MB
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 h-8 px-3.5 text-[12.5px]"
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
          >
            Browse files
          </Button>
        </div>
      ) : (
        <div className="glass-subtle overflow-hidden p-3.5 sm:p-4">
          <div
            className={cn(
              'flex gap-4',
              compact ? 'flex-col sm:flex-row sm:items-center' : 'flex-col sm:flex-row sm:items-center',
            )}
          >
            {previewUrl && (
              <div
                className={cn(
                  'relative shrink-0 overflow-hidden rounded-xl border border-white bg-white shadow-aurora-soft',
                  compact ? 'h-24 w-full sm:h-20 sm:w-32' : 'h-40 w-full sm:h-28 sm:w-44',
                )}
              >
                <img
                  src={previewUrl}
                  alt={`Preview of ${file.name}`}
                  className="h-full w-full object-cover object-top"
                />
                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#171426]/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                  <Eye className="h-3 w-3" />
                  Preview
                </span>
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="mint" className="text-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Screenshot Ready</span>
                </Badge>
                <Badge variant="neutral" className="text-[11px] font-mono">
                  {file.type.replace('image/', '').toUpperCase()}
                </Badge>
              </div>
              <p className="truncate font-mono text-[13px] font-semibold text-aurora-ink">
                {file.name}
              </p>
              <p className="text-[13px] text-aurora-ink-soft">
                {formatBytes(file.size)}
                {dimensions ? ` · ${dimensions.w} × ${dimensions.h} px` : ''}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 px-3 text-[13px]"
                onClick={() => inputRef.current?.click()}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Replace</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="h-9 px-3 text-[13px]"
                onClick={clearFile}
                aria-label="Remove screenshot"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {displayError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-aurora-rose/25 bg-aurora-rose-soft/80 px-3.5 py-2.5 text-[13px] font-medium text-[#9B2D47]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{displayError}</span>
        </div>
      )}
    </div>
  )
}
