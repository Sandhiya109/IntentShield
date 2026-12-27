import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aurora-violet/35 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'aurora-btn-primary',
        secondary:
          'bg-aurora-violet-soft/90 text-aurora-violet-deep border border-aurora-violet/15 hover:bg-aurora-violet-soft hover:border-aurora-violet/25',
        outline:
          'bg-white/75 backdrop-blur-sm border border-[#DFD8F0] text-aurora-ink hover:bg-white hover:border-aurora-violet/30 shadow-sm',
        ghost: 'text-aurora-ink-soft hover:bg-aurora-violet-soft/70 hover:text-aurora-ink',
        mint: 'bg-aurora-mint-soft text-aurora-mint border border-aurora-mint/20 hover:bg-[#d8efe4]',
        destructive:
          'bg-aurora-rose-soft text-aurora-rose border border-aurora-rose/20 hover:bg-[#f7dee4]',
        link: 'text-aurora-violet underline-offset-4 hover:underline p-0 h-auto',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 rounded-lg px-2.5 text-xs',
        lg: 'h-10 rounded-lg px-5 text-[14px] font-semibold',
        icon: 'h-9 w-9 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
