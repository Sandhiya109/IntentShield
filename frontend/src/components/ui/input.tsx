import * as React from 'react'
import { cn } from '@/lib/utils'

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-[#D7CFE8] bg-white px-3 py-2 text-[14px] text-aurora-ink shadow-sm transition-colors placeholder:text-[#756D8A] focus-visible:outline-none focus-visible:border-aurora-violet focus-visible:ring-2 focus-visible:ring-aurora-violet/15 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  },
)
Input.displayName = 'Input'

export { Input }
