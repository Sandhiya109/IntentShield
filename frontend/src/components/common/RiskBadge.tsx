import { FlaskConical, ShieldCheck, AlertTriangle, ShieldAlert, Radio } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn, getRiskMeta } from '@/lib/utils'
import type { DataSourceType, RiskLevel } from '@/types/scan'

interface RiskBadgeProps {
  level: RiskLevel
  score?: number
  className?: string
}

export function RiskBadge({ level, score, className }: RiskBadgeProps) {
  const meta = getRiskMeta(level)
  const variant = level === 'high' ? 'rose' : level === 'medium' ? 'amber' : 'mint'
  const Icon = level === 'high' ? ShieldAlert : level === 'medium' ? AlertTriangle : ShieldCheck

  return (
    <Badge variant={variant} className={cn('font-semibold', className)}>
      <Icon className="h-3.5 w-3.5" />
      <span>{meta.label}</span>
      {typeof score === 'number' && (
        <span className="ml-0.5 rounded-full bg-white/70 px-1.5 py-0 font-mono text-[11px] font-medium">
          {score}
        </span>
      )}
    </Badge>
  )
}

interface SourceBadgeProps {
  source: DataSourceType
  label?: string
  className?: string
}

export function SourceBadge({ source, label, className }: SourceBadgeProps) {
  if (source === 'demo') {
    return (
      <Badge variant="demo" className={cn('text-[11px]', className)}>
        <FlaskConical className="h-3 w-3" />
        <span>{label ?? 'Demo Data'}</span>
      </Badge>
    )
  }

  return (
    <Badge variant="mint" className={cn('text-[11px]', className)}>
      <Radio className="h-3 w-3" />
      <span>{label ?? 'Live Scan'}</span>
    </Badge>
  )
}
