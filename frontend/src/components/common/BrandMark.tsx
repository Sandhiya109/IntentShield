import { cn } from '@/lib/utils'

interface BrandMarkProps {
  compact?: boolean
  className?: string
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn('inline-flex items-center gap-3 select-none', className)}>
      <div
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-aurora-soft"
        style={{
          background: 'linear-gradient(135deg, #8675DD 0%, #634FC0 58%, #4A987F 100%)',
        }}
      >
        <svg
          viewBox="0 0 28 28"
          fill="none"
          className="h-5 w-5 text-white"
          aria-hidden="true"
        >
          <path
            d="M14 3.5L23 7.2V14.4C23 19.8 19.2 24.1 14 25.8C8.8 24.1 5 19.8 5 14.4V7.2L14 3.5Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M10.2 14.3L12.9 17L18.1 11.7"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30"
          aria-hidden="true"
        />
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-aurora-ink">
              IntentShield
            </span>
          </div>
          <p className="text-[11px] font-medium text-aurora-ink-muted tracking-wide">
            Consumer Protection AI
          </p>
        </div>
      )}
    </div>
  )
}
