import { Link } from 'react-router-dom'
import { FlaskConical } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DemoNoticeBannerProps {
  message?: string
  showSettingsLink?: boolean
  className?: string
}

export function DemoNoticeBanner({
  message = 'Charts and sample reports on this page use fictional .example records until the Flask AI backend is connected.',
  showSettingsLink = false,
  className,
}: DemoNoticeBannerProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-2xl border border-dashed border-[#B7A6E2] bg-white/75 px-4 py-3 text-[13.5px] text-aurora-ink-soft sm:flex-row sm:items-center sm:justify-between backdrop-blur-md',
        className,
      )}
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-aurora-violet sm:mt-0" />
        <span>
          <strong className="font-semibold text-aurora-ink">Illustrative Demo Data:</strong>{' '}
          {message}
        </span>
      </div>
      {showSettingsLink && (
        <Link
          to="/settings?tab=privacy"
          className="shrink-0 font-semibold text-aurora-violet hover:underline"
        >
          Privacy & Data
        </Link>
      )}
    </div>
  )
}
