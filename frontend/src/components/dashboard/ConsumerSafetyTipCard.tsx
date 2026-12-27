import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Lightbulb } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const SAFETY_TIPS = [
  {
    title: 'Check the final payable total',
    body: 'Compare the all-in amount—including platform, convenience, and delivery fees—before confirming payment.',
  },
  {
    title: 'Review pre-selected checkboxes',
    body: 'Look closely at checkout add-ons such as protection plans, warranties, or donations before paying.',
  },
  {
    title: 'Read cancellation terms first',
    body: 'Check renewal dates and cancellation steps before starting a free or discounted subscription trial.',
  },
  {
    title: 'Question rushed countdowns',
    body: 'Verify written promotion dates and terms rather than relying on ticking banners to make fast purchases.',
  },
  {
    title: 'Decline unnecessary opt-ins',
    body: 'Keep marketing permissions and account sharing optional whenever guest checkout or dismiss controls exist.',
  },
]

const ROTATE_INTERVAL_MS = 9000

export function ConsumerSafetyTipCard() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % SAFETY_TIPS.length)
    }, ROTATE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [paused])

  const tip = SAFETY_TIPS[index]

  const goPrev = () => setIndex((prev) => (prev - 1 + SAFETY_TIPS.length) % SAFETY_TIPS.length)
  const goNext = () => setIndex((prev) => (prev + 1) % SAFETY_TIPS.length)

  return (
    <Card
      className="p-5 sm:px-6"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-aurora-mint-soft text-[#1D634C]">
            <Lightbulb className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 text-[13.5px] leading-relaxed" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold text-aurora-ink">Consumer Safety Tip</p>
              <span className="text-[12px] font-medium text-aurora-ink-muted">
                {index + 1} / {SAFETY_TIPS.length}
              </span>
            </div>
            <p className="mt-0.5 text-aurora-ink-soft">
              <strong className="font-medium text-aurora-ink">{tip.title}:</strong> {tip.body}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-1" role="group" aria-label="Safety tip navigation">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous safety tip"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DFD8F0] bg-white/80 text-aurora-ink-soft transition-colors hover:bg-aurora-violet-soft hover:text-aurora-violet"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1 px-1">
              {SAFETY_TIPS.map((item, i) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`View safety tip ${i + 1}: ${item.title}`}
                  aria-current={i === index ? 'true' : undefined}
                  className={cn(
                    'h-1.5 rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aurora-violet/40',
                    i === index ? 'w-4 bg-aurora-violet' : 'w-1.5 bg-[#D4C9EB] hover:bg-[#ABA0CC]',
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next safety tip"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DFD8F0] bg-white/80 text-aurora-ink-soft transition-colors hover:bg-aurora-violet-soft hover:text-aurora-violet"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Link
            to="/how-it-works"
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-aurora-violet hover:underline"
          >
            <span>Explore guide</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Card>
  )
}
