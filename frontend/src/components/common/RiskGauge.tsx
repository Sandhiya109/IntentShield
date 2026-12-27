import { PolarAngleAxis, RadialBar, RadialBarChart, ResponsiveContainer } from 'recharts'
import { getRiskMeta } from '@/lib/utils'
import type { RiskLevel } from '@/types/scan'

interface RiskGaugeProps {
  score: number
  level: RiskLevel
  size?: number
  subtitle?: string
}

export function RiskGauge({ score, level, size = 210, subtitle }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)))
  const meta = getRiskMeta(level)
  const data = [{ name: 'Risk', value: clamped, fill: meta.color }]

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      aria-label={`Overall risk score ${clamped} out of 100, ${meta.label}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="72%"
          outerRadius="94%"
          barSize={14}
          data={data}
          startAngle={220}
          endAngle={-40}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            background={{ fill: 'rgba(104, 84, 196, 0.10)' }}
            dataKey="value"
            cornerRadius={12}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-aurora-ink-muted">
          Risk Score
        </span>
        <span
          className="mt-0.5 text-5xl font-bold tracking-tight tabular-nums"
          style={{ color: meta.color }}
        >
          {clamped}
        </span>
        <span className="mt-0.5 text-xs font-medium text-aurora-ink-soft">
          {subtitle ?? 'out of 100'}
        </span>
      </div>
    </div>
  )
}
