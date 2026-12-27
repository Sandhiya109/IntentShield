import { Check, Circle } from 'lucide-react'
import { evaluatePasswordStrength } from '@/lib/validation'
import { cn } from '@/lib/utils'

interface PasswordStrengthMeterProps {
  password: string
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const result = evaluatePasswordStrength(password)
  const hasInput = password.length > 0

  const items = [
    { ok: result.checks.length, label: 'At least 10 characters' },
    { ok: result.checks.upper && result.checks.lower, label: 'Upper & lower case' },
    { ok: result.checks.number, label: 'Contains a number' },
    { ok: result.checks.symbol, label: 'Special symbol (!@#)' },
  ]

  return (
    <div className="glass-subtle space-y-2.5 p-3.5" aria-live="polite">
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-medium text-aurora-ink-soft">
          {hasInput ? 'Password strength' : 'Password requirements'}
        </span>
        {hasInput && <span className={cn('font-semibold', result.textClass)}>{result.label}</span>}
      </div>

      {hasInput && (
        <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
          {[1, 2, 3, 4].map((seg) => (
            <span
              key={seg}
              className={cn(
                'h-1.5 rounded-full transition-colors duration-300',
                result.score >= seg ? result.colorClass : 'bg-[#E3DCF2]',
              )}
            />
          ))}
        </div>
      )}

      <ul className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item.label}
            className={cn(
              'inline-flex items-center gap-1.5 text-[12.5px]',
              item.ok ? 'font-medium text-[#1D634C]' : 'text-aurora-ink-muted',
            )}
          >
            {item.ok ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-[#227259]" />
            ) : (
              <Circle className="h-3 w-3 shrink-0" />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
