import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Globe,
  Eye,
  FileText,
  ShieldCheck,
  ArrowRight,
  Lightbulb,
  Layers,
  ScanText,
  Scale,
  ServerOff,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PatternIconTile, PATTERN_COLORS } from '@/components/common/PatternIcon'
import { DARK_PATTERNS } from '@/data/darkPatterns'
import { useAppContext } from '@/context/AppContext'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

interface PipelineStage {
  step: string
  title: string
  icon: typeof Globe
  tint: string
  summary: string
  points: string[]
  note: string
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'Website Inspection Process',
    icon: Globe,
    tint: 'bg-aurora-violet-soft text-aurora-violet-deep border-aurora-violet/20',
    summary:
      'Collects a submitted website URL and optional user-uploaded screenshot so text and layout signals can be prepared for backend analysis.',
    points: [
      'Client-side URL format validation (scheme and domain syntax)',
      'Backend webpage content extraction and DOM structure capture',
      'Optional PNG, JPG, or WEBP screenshot validation and preview before upload',
    ],
    note: 'Security boundary: Frontend URL validation is for usability only. SSRF protection, DNS checks, and blocking private/internal network ranges must be enforced by the Flask backend.',
  },
  {
    step: '02',
    title: 'Text Analysis (NLP)',
    icon: FileText,
    tint: 'bg-aurora-mint-soft text-[#1D634C] border-aurora-mint/25',
    summary:
      'Inspects extracted headings, banners, pricing disclosures, button labels, and tooltips for language patterns linked to consumer pressure.',
    points: [
      'Flags suspicious urgency, scarcity, hidden-fee hints, and confirmshaming phrasing',
      'Requires quoted supporting text evidence for every flagged observation',
      'Avoids treating ordinary promotions or honest limited-time offers as deceptive by default',
    ],
    note: 'Planned AI module: NLP scoring runs inside the team’s Python ai_engine once connected via the Flask API.',
  },
  {
    step: '03',
    title: 'Visual / OCR Analysis',
    icon: ScanText,
    tint: 'bg-[#F5ECF6] text-[#6B3E8C] border-[#B694CC]/25',
    summary:
      'Examines visual cues in uploaded screenshots or rendered pages to surface deceptive patterns that plain text extraction can miss.',
    points: [
      'OCR extraction for text embedded inside offer banners, badges, and modal images',
      'Button prominence and visual hierarchy checks (e.g., retention vs. cancellation links)',
      'Preselected add-on checkboxes and collapsed or low-contrast fee disclosures',
    ],
    note: 'Status: Screenshot upload, preview, and file validation are currently implemented in the frontend; OCR and visual layout models are planned backend/AI capabilities.',
  },
  {
    step: '04',
    title: 'Evidence Fusion & Risk Scoring',
    icon: Scale,
    tint: 'bg-aurora-amber-soft text-[#8C5609] border-aurora-amber/25',
    summary:
      'Combines text and visual findings into a structured, explainable report where risk severity and model certainty remain distinct metrics.',
    points: [
      'Fuses corroborating signals across text and visual layers with linked evidence',
      'Separates overall Risk Score (0–100 potential risk) from Detection Confidence (%)',
      'Never generates fabricated scores locally when the Flask API is disconnected',
    ],
    note: 'Threshold note: Exact Low / Medium / High cutoffs are provisional in frontend demo previews and must match the finalized backend risk scorer before production use.',
  },
]

const CAPABILITIES = {
  implemented: [
    'Responsive React + TypeScript interface (Floating Aurora Light UI)',
    'URL syntax validation and screenshot upload with preview, format & size checks',
    'API service layer ready for Flask endpoints (/api/health, /api/analyze, /api/scans)',
    'Honest backend-offline handling with zero fabricated AI scan results',
    'Authentication UI flows prepared for cookie-based sessions and in-memory CSRF tokens',
  ],
  planned: [
    'Live Flask backend endpoints with server-side SSRF and input validation',
    'NLP dark-pattern detection models in the Python ai_engine',
    'OCR, button-prominence, and visual hierarchy analysis on screenshots',
    'Calibrated multi-modal evidence fusion and finalized risk-score thresholds',
    'Database-backed per-user accounts, Argon2id/bcrypt hashing, and rate limiting',
  ],
}

type ModalityFilter = 'all' | 'visual' | 'text' | 'both'

/* Original pre-redesign floating glass card surfaces preserved exclusively for How It Works */
const HIW_PANEL =
  'rounded-3xl border border-white/95 bg-white/80 backdrop-blur-xl shadow-[0_14px_40px_-16px_rgba(78,62,138,0.14),0_2px_10px_-2px_rgba(78,62,138,0.06),inset_0_1px_0_0_rgba(255,255,255,0.96)]'
const HIW_CARD =
  'rounded-2xl border border-white/90 bg-white/75 backdrop-blur-lg shadow-[0_10px_30px_-14px_rgba(78,62,138,0.12),0_1px_4px_rgba(78,62,138,0.05),inset_0_1px_0_0_rgba(255,255,255,0.92)]'
const HIW_SUBTLE =
  'rounded-2xl border border-[#e0d8f2]/90 bg-[#f4f1fb]/80 backdrop-blur-sm'

export function HowItWorksPage() {
  const [filter, setFilter] = useState<ModalityFilter>('all')
  const { backendHealth } = useAppContext()
  const { status } = useAuth()
  const isAuthenticated = status === 'authenticated'

  const visiblePatterns = DARK_PATTERNS.filter((p) => {
    if (filter === 'all') return true
    return p.typicalModality === filter
  })

  return (
    <div className="space-y-7">
      {/* Section 1: AI Inspection Architecture Overview */}
      <div className={cn(HIW_PANEL, 'relative overflow-hidden p-6 sm:p-8')}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-50 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(167, 151, 238, 0.55) 0%, transparent 72%)',
          }}
        />
        <div className="relative max-w-3xl space-y-3">
          <Badge variant="default">AI Inspection Architecture</Badge>
          <h2 className="text-2xl font-bold tracking-tight text-aurora-ink sm:text-3xl">
            How IntentShield evaluates deceptive UI patterns
          </h2>
          <p className="text-[15px] leading-relaxed text-aurora-ink-soft">
            IntentShield is designed as a multi-modal consumer protection platform. Text analysis
            and Visual/OCR inspection feed into evidence fusion so alerts explain{' '}
            <em className="font-medium not-italic text-aurora-ink">what</em> looked suspicious and{' '}
            <em className="font-medium not-italic text-aurora-ink">why</em>—without labeling every
            marketing banner as fraud.
          </p>
        </div>
      </div>

      {/* Honest Backend Disconnected Status Notice */}
      {backendHealth && !backendHealth.online && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-dashed border-[#B7A6E2] bg-white/75 px-4 py-3.5 text-[13.5px] text-aurora-ink-soft backdrop-blur-md"
        >
          <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-aurora-violet" />
          <span>
            <strong className="font-semibold text-aurora-ink">Flask backend currently offline:</strong>{' '}
            You can read the full architecture and reference catalog below. Live website scanning
            and calibrated AI scoring will become available once the backend API is running.
          </span>
        </div>
      )}

      {/* Sections 2–5: Four Technical Pipeline Stages */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-aurora-violet-soft text-aurora-violet">
            <Layers className="h-[18px] w-[18px]" />
          </span>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-aurora-ink">
              Four-Stage Inspection Pipeline
            </h3>
            <p className="text-sm text-aurora-ink-soft">
              Clear separation between frontend preparation, backend enforcement, and AI models
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {PIPELINE_STAGES.map((stage, idx) => {
            const Icon = stage.icon
            return (
              <motion.div
                key={stage.step}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className={cn(HIW_CARD, 'flex flex-col gap-3.5 p-6')}
              >
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-2xl border',
                      stage.tint,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-aurora-ink-soft">
                    STAGE {stage.step}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h4 className="text-[17px] font-semibold text-aurora-ink">{stage.title}</h4>
                  <p className="text-[14px] leading-relaxed text-aurora-ink-soft">
                    {stage.summary}
                  </p>
                </div>
                <ul className="space-y-2 border-t border-[#ECE6F7] pt-3">
                  {stage.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2.5 text-[13.5px] text-aurora-ink-soft"
                    >
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex items-start gap-2 rounded-xl border border-[#E6E0F2] bg-[#F6F3FC]/85 p-3 text-[12.5px] leading-relaxed text-aurora-ink-soft">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-aurora-violet" />
                  <span>{stage.note}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Risk Score vs. Detection Confidence + Evidence-Backed Example */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className={cn(HIW_PANEL, 'lg:col-span-6')}>
          <div className="flex flex-col space-y-1 p-5 pb-3 sm:p-6">
            <h3 className="text-[17px] font-semibold tracking-tight text-aurora-ink">
              Risk Score vs. Detection Confidence
            </h3>
            <p className="text-sm leading-relaxed text-aurora-ink-soft">
              Two distinct measurements that should never be confused
            </p>
          </div>
          <div className="space-y-3 p-5 pt-2 text-[14px] leading-relaxed sm:p-6 sm:pt-2">
            <div className={cn(HIW_SUBTLE, 'space-y-1 p-4')}>
              <p className="font-semibold text-aurora-ink">Risk Score (0–100)</p>
              <p className="text-[13.5px] text-aurora-ink-soft">
                Reflects the estimated <em>severity and breadth</em> of potentially manipulative cues
                detected on a page—for example, whether multiple high-impact checkout patterns
                appear together.
              </p>
            </div>
            <div className={cn(HIW_SUBTLE, 'space-y-1 p-4')}>
              <p className="font-semibold text-aurora-ink">Detection Confidence (%)</p>
              <p className="text-[13.5px] text-aurora-ink-soft">
                Indicates how <em>certain</em> the model is that a specific snippet or visual element
                matches a pattern category. A low-severity clue can have high confidence, and a
                serious suspected fee can have moderate confidence until verified.
              </p>
            </div>
          </div>
        </div>

        <div className={cn(HIW_PANEL, 'lg:col-span-6')}>
          <div className="flex flex-row items-start justify-between gap-2 p-5 pb-3 sm:p-6">
            <div>
              <h3 className="text-[17px] font-semibold tracking-tight text-aurora-ink">
                Example: Evidence-Backed Detection
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-aurora-ink-soft">
                Illustrative format showing how findings link to proof (fictional sample)
              </p>
            </div>
            <Badge variant="demo" className="shrink-0">
              Illustrative
            </Badge>
          </div>
          <div className="space-y-3 p-5 pt-2 text-[13.5px] sm:p-6 sm:pt-2">
            <div className="space-y-1.5 rounded-2xl border border-[#DFD6F2] bg-[#F5F2FB] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-aurora-ink">Hidden Costs · Visual + Text</span>
                <span className="font-mono text-[12px] text-aurora-ink-soft">
                  demo-stay.example
                </span>
              </div>
              <p className="font-medium text-aurora-ink">
                Listing showed ₹1,999/night; final payment step added ₹450 “Facility Fee” inside a
                collapsed summary link.
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5DEF4] bg-white/85 p-3">
                <p className="text-[12px] font-semibold text-aurora-ink">Why flagged</p>
                <p className="mt-0.5 text-[13px] text-aurora-ink-soft">
                  Mandatory charge appeared only after user details were entered, complicating price
                  comparison. Not a proof of fraud by itself.
                </p>
              </div>
              <div className="rounded-xl border border-aurora-mint/25 bg-aurora-mint-soft/70 p-3">
                <p className="text-[12px] font-semibold text-[#1D634C]">Safer action</p>
                <p className="mt-0.5 text-[13px] text-[#1A4D3D]">
                  Compare the final all-in total (₹2,449+) across sellers before confirming payment.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Currently Implemented vs. Planned Capabilities */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className={HIW_PANEL}>
          <div className="p-5 pb-3 sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-aurora-ink">
              <CheckCircle2 className="h-5 w-5 text-[#227259]" />
              <span>Currently Implemented (Frontend)</span>
            </h3>
          </div>
          <div className="p-5 pt-2 sm:p-6 sm:pt-2">
            <ul className="space-y-2.5">
              {CAPABILITIES.implemented.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-[13.5px] text-aurora-ink-soft"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={HIW_PANEL}>
          <div className="p-5 pb-3 sm:p-6">
            <h3 className="flex items-center gap-2 text-base font-semibold text-aurora-ink">
              <Clock className="h-5 w-5 text-[#8C5609]" />
              <span>Planned Backend & AI Capabilities</span>
            </h3>
          </div>
          <div className="p-5 pt-2 sm:p-6 sm:pt-2">
            <ul className="space-y-2.5">
              {CAPABILITIES.planned.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-[13.5px] text-aurora-ink-soft"
                >
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-aurora-violet" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Section 6: Dark Pattern Reference Catalog */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-aurora-ink">
              Dark Pattern Reference Catalog
            </h3>
            <p className="text-sm text-aurora-ink-soft">
              Six deceptive UI categories—definitions, detection evidence, and practical advice
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-white/85 bg-[#EFEBF8]/85 p-1">
            {(
              [
                { value: 'all', label: `All (${DARK_PATTERNS.length})` },
                {
                  value: 'both',
                  label: `Visual + Text (${DARK_PATTERNS.filter((p) => p.typicalModality === 'both').length})`,
                },
                {
                  value: 'visual',
                  label: `Visual (${DARK_PATTERNS.filter((p) => p.typicalModality === 'visual').length})`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilter(opt.value)}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-[13px] font-medium transition-all',
                  filter === opt.value
                    ? 'bg-white text-aurora-violet-deep shadow-sm'
                    : 'text-aurora-ink-soft hover:text-aurora-ink',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visiblePatterns.map((pattern) => {
            const palette = PATTERN_COLORS[pattern.id]
            return (
              <div
                key={pattern.id}
                id={pattern.id}
                className={cn(HIW_PANEL, 'flex flex-col scroll-mt-24')}
              >
                <div className="flex flex-row items-start justify-between gap-3 p-5 pb-3 sm:p-6">
                  <div className="flex items-start gap-3">
                    <PatternIconTile category={pattern.id} size="lg" />
                    <div>
                      <h4 className="text-[17px] font-semibold tracking-tight text-aurora-ink">
                        {pattern.name}
                      </h4>
                      <span
                        className={cn(
                          'mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[11.5px] font-medium',
                          palette.softBg,
                          palette.text,
                          palette.border,
                        )}
                      >
                        {palette.tactic}
                      </span>
                    </div>
                  </div>
                  <Badge variant="neutral" className="shrink-0 text-[11.5px]">
                    {pattern.typicalModality === 'both' ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Visual + Text</span>
                      </>
                    ) : pattern.typicalModality === 'visual' ? (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Visual</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5" />
                        <span>Text</span>
                      </>
                    )}
                  </Badge>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-5 pt-2 text-[13.5px] leading-relaxed sm:p-6 sm:pt-2">
                  <p className="text-aurora-ink-soft">{pattern.description}</p>

                  <div className="space-y-1 rounded-2xl border border-[#DFD6F2] bg-[#F5F2FB] p-3.5">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-aurora-ink-soft">
                      Example
                    </span>
                    <p className="font-medium text-aurora-ink">{pattern.exampleText}</p>
                    <p className="text-[12.5px] text-aurora-ink-muted">{pattern.exampleContext}</p>
                  </div>

                  <p className="text-aurora-ink-soft">
                    <strong className="font-semibold text-aurora-ink">Detection evidence: </strong>
                    {pattern.detectionEvidence}
                  </p>

                  <p className="text-aurora-ink-soft">
                    <strong className="font-semibold text-aurora-ink">
                      Why it influences decisions:{' '}
                    </strong>
                    {pattern.whyItWorks}
                  </p>

                  <div className="mt-auto rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/65 p-3.5 text-[#1A4D3D]">
                    <p className="flex items-start gap-2">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                      <span>
                        <strong className="font-semibold">Safer action:</strong> {pattern.saferTip}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Single Concise Closing CTA */}
      <div className={cn(HIW_PANEL, 'p-6 sm:p-7')}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-[18px] font-bold text-aurora-ink">
              {isAuthenticated
                ? 'Ready to inspect a webpage or screenshot?'
                : 'Ready to explore IntentShield?'}
            </h3>
            <p className="mt-1 text-[14px] text-aurora-ink-soft">
              {isAuthenticated
                ? 'Submit a checkout page URL or upload a screenshot inside the Website Scanner.'
                : 'Create an account to access the scanner and saved scan history once the backend is online.'}
            </p>
          </div>
          <Link to={isAuthenticated ? '/scanner' : '/register'} className="shrink-0">
            <Button size="lg" className="h-11 rounded-2xl px-6 text-[14.5px] font-semibold">
              <span>{isAuthenticated ? 'Open Scanner' : 'Get Started'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
