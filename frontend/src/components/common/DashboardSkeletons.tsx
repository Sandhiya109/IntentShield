import { cn } from '@/lib/utils'

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-xl bg-[#EAE4F6]/80', className)}
    />
  )
}

export function SummaryCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading summary metrics">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="glass-card p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 flex-1">
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-9 w-16" />
            </div>
            <SkeletonBlock className="h-11 w-11 rounded-2xl" />
          </div>
          <SkeletonBlock className="h-3.5 w-40" />
        </div>
      ))}
    </div>
  )
}

export function ChartSkeleton() {
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row" aria-label="Loading risk chart">
      <SkeletonBlock className="h-[196px] w-[196px] rounded-full shrink-0" />
      <div className="w-full flex-1 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2 rounded-2xl bg-[#F4F1FB]/80 p-3.5">
            <div className="flex justify-between">
              <SkeletonBlock className="h-4 w-24" />
              <SkeletonBlock className="h-4 w-12" />
            </div>
            <SkeletonBlock className="h-2 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TableRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-2" aria-label="Loading recent scans">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/60 p-4"
        >
          <div className="space-y-1.5 flex-1 min-w-[180px]">
            <SkeletonBlock className="h-4 w-44" />
            <SkeletonBlock className="h-3 w-64 max-w-full" />
          </div>
          <SkeletonBlock className="h-4 w-24" />
          <SkeletonBlock className="h-6 w-20 rounded-full" />
          <SkeletonBlock className="h-8 w-24 rounded-xl" />
        </div>
      ))}
    </div>
  )
}
