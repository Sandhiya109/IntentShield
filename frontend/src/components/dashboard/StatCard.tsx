import { type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: number
  description: string
  icon: LucideIcon
  tone: 'violet' | 'rose' | 'amber' | 'mint'
  isDemo?: boolean
  index?: number
}

const TONE_CLASSES: Record<StatCardProps['tone'], { dot: string; icon: string }> = {
  violet: { dot: 'bg-[#5643ad]', icon: 'text-[#5643ad]' },
  rose: { dot: 'bg-[#B13855]', icon: 'text-[#B13855]' },
  amber: { dot: 'bg-[#C48324]', icon: 'text-[#A96B0E]' },
  mint: { dot: 'bg-[#2E8B6E]', icon: 'text-[#227259]' },
}

export function StatCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
  isDemo = false,
}: StatCardProps) {
  const palette = TONE_CLASSES[tone]

  return (
    <article className="flex h-full flex-col justify-between gap-2.5 bg-white px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn('h-2 w-2 shrink-0 rounded-full', palette.dot)}
            aria-hidden="true"
          />
          <p className="truncate text-[12.5px] font-medium text-aurora-ink-soft">{label}</p>
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#ECE7F5] bg-[#FAF9FD]">
          <Icon className={cn('h-3.5 w-3.5', palette.icon)} strokeWidth={1.9} />
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-[30px] font-semibold leading-none tracking-tight text-aurora-ink tabular-nums">
          {value}
        </span>
        {isDemo && (
          <Badge variant="demo" className="px-1.5 py-0 text-[10px] font-semibold">
            DEMO
          </Badge>
        )}
      </div>

      <p className="text-[12px] leading-snug text-aurora-ink-muted">{description}</p>
    </article>
  )
}
