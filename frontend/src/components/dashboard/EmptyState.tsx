import React from 'react'
import { type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  onAction?: () => void
  actionLabel?: string
  compact?: boolean
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  onAction,
  actionLabel,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center',
        compact ? 'px-4 py-7' : 'px-5 py-10',
        className,
      )}
    >
      <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4DFEF] bg-[#F7F5FC] text-aurora-ink-soft">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
      </span>
      <p className="text-[14px] font-semibold text-aurora-ink">{title}</p>
      <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-aurora-ink-muted">
        {description}
      </p>
      {action ? (
        <div className="mt-3.5">{action}</div>
      ) : (
        onAction &&
        actionLabel && (
          <Button variant="outline" size="sm" className="mt-3.5" onClick={onAction}>
            {actionLabel}
          </Button>
        )
      )}
    </div>
  )
}
