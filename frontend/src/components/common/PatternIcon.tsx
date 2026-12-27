import {
  Clock,
  Flame,
  Receipt,
  Lock,
  LogOut,
  CheckSquare,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PatternCategoryId } from '@/types/scan'

export const PATTERN_ICONS: Record<PatternCategoryId, LucideIcon> = {
  fake_urgency: Clock,
  false_scarcity: Flame,
  hidden_costs: Receipt,
  forced_actions: Lock,
  difficult_cancellation: LogOut,
  preselected_addons: CheckSquare,
}

export const PATTERN_COLORS: Record<
  PatternCategoryId,
  { hex: string; softBg: string; text: string; border: string; tactic: string }
> = {
  fake_urgency: {
    hex: '#B13855',
    softBg: 'bg-aurora-rose-soft',
    text: 'text-[#9B2D47]',
    border: 'border-aurora-rose/25',
    tactic: 'Time pressure',
  },
  false_scarcity: {
    hex: '#A96B0E',
    softBg: 'bg-aurora-amber-soft',
    text: 'text-[#8C5609]',
    border: 'border-aurora-amber/25',
    tactic: 'Demand claim',
  },
  hidden_costs: {
    hex: '#92365E',
    softBg: 'bg-[#F8ECF2]',
    text: 'text-[#7F2A50]',
    border: 'border-[#A84A73]/25',
    tactic: 'Drip pricing',
  },
  forced_actions: {
    hex: '#5B46B5',
    softBg: 'bg-aurora-violet-soft',
    text: 'text-[#473594]',
    border: 'border-aurora-violet/25',
    tactic: 'Access gate',
  },
  difficult_cancellation: {
    hex: '#6753B8',
    softBg: 'bg-[#F0ECFB]',
    text: 'text-[#4C3B96]',
    border: 'border-[#7A68C8]/25',
    tactic: 'Exit friction',
  },
  preselected_addons: {
    hex: '#227259',
    softBg: 'bg-aurora-mint-soft',
    text: 'text-[#1D634C]',
    border: 'border-aurora-mint/25',
    tactic: 'Default bias',
  },
}

interface PatternIconTileProps {
  category: PatternCategoryId
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function PatternIconTile({ category, size = 'md', className }: PatternIconTileProps) {
  const Icon = PATTERN_ICONS[category]
  const palette = PATTERN_COLORS[category]
  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-xl [&_svg]:h-[18px] [&_svg]:w-[18px]'
      : size === 'lg'
        ? 'h-12 w-12 rounded-2xl [&_svg]:h-[22px] [&_svg]:w-[22px]'
        : 'h-10 w-10 rounded-xl [&_svg]:h-5 [&_svg]:w-5'

  return (
    <div
      className={cn(
        'inline-flex shrink-0 items-center justify-center border',
        palette.softBg,
        palette.text,
        palette.border,
        dims,
        className,
      )}
    >
      <Icon strokeWidth={2} />
    </div>
  )
}
