import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'bg-aurora-violet-soft text-aurora-violet-deep border-aurora-violet/15',
        neutral: 'bg-white/90 text-aurora-ink-soft border-[#D9D0EE]',
        mint: 'bg-aurora-mint-soft text-[#1F6A52] border-aurora-mint/25',
        amber: 'bg-aurora-amber-soft text-[#8F590A] border-aurora-amber/25',
        rose: 'bg-aurora-rose-soft text-[#9E2F49] border-aurora-rose/25',
        demo: 'bg-[#F3EEFC] text-[#51417E] border-dashed border-[#B7A6E2]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
