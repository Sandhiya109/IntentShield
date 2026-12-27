import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowRight, type LucideIcon } from 'lucide-react'
import { BrandMark } from '@/components/common/BrandMark'
import { AuroraBackdrop } from '@/components/layout/AuroraBackdrop'

export interface AuthAsideHighlight {
  icon: LucideIcon
  title: string
  desc: string
}

export interface AuthAsideContent {
  badge: string
  headline: string
  headlineAccent: string
  description: string
  highlights?: AuthAsideHighlight[]
  customContent?: React.ReactNode
}

interface AuthLayoutProps {
  title: string
  subtitle: string
  aside?: AuthAsideContent
  children: React.ReactNode
  footer?: React.ReactNode
}

const DEFAULT_ASIDE: AuthAsideContent = {
  badge: 'IntentShield Account',
  headline: 'Evidence-backed protection for',
  headlineAccent: 'everyday shoppers.',
  description:
    'Manage your account securely once connected to the Flask authentication service.',
  highlights: [],
}

export function AuthLayout({
  title,
  subtitle,
  aside = DEFAULT_ASIDE,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="relative min-h-screen w-full">
      <AuroraBackdrop />

      <div className="mx-auto flex min-h-screen w-full max-w-[1220px] flex-col justify-center px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link to="/how-it-works" className="inline-flex rounded-2xl aurora-focus">
            <BrandMark />
          </Link>
          <Link
            to="/how-it-works"
            className="glass-pill inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-aurora-ink-soft transition-colors hover:bg-white hover:text-aurora-violet"
          >
            <span>How It Works</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid items-stretch gap-6 lg:grid-cols-12">
          {/* Tailored Brand Panel (Desktop) */}
          <section className="glass-panel relative hidden flex-col justify-between overflow-hidden bg-[#FAF9FD] p-9 lg:col-span-5 lg:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full opacity-45 blur-3xl"
              style={{
                background: 'radial-gradient(circle, rgba(202, 190, 240, 0.55) 0%, transparent 72%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full opacity-40 blur-3xl"
              style={{
                background: 'radial-gradient(circle, rgba(190, 228, 212, 0.5) 0%, transparent 72%)',
              }}
            />

            <div className="relative space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-aurora-violet/20 bg-white/85 px-3 py-1 text-[12.5px] font-semibold text-aurora-violet-deep">
                <ShieldCheck className="h-3.5 w-3.5" />
                {aside.badge}
              </span>
              <h2 className="text-[28px] font-bold leading-[1.22] tracking-tight text-aurora-ink">
                {aside.headline}{' '}
                <span className="aurora-gradient-text">{aside.headlineAccent}</span>
              </h2>
              <p className="text-[15px] leading-relaxed text-aurora-ink-soft">
                {aside.description}
              </p>
            </div>

            {aside.customContent ? (
              <div className="relative pt-6">{aside.customContent}</div>
            ) : (
              aside.highlights &&
              aside.highlights.length > 0 && (
                <div className="relative space-y-3 pt-8">
                  {aside.highlights.map((item) => {
                    const Icon = item.icon
                    return (
                      <div
                        key={item.title}
                        className="flex items-start gap-3 rounded-2xl border border-white/90 bg-white/75 p-4 backdrop-blur-sm"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-aurora-violet-soft text-aurora-violet">
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                        <div>
                          <p className="text-[14px] font-semibold text-aurora-ink">{item.title}</p>
                          <p className="mt-0.5 text-[13px] leading-snug text-aurora-ink-soft">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            )}
          </section>

          {/* Form Surface */}
          <section className="glass-panel flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="mx-auto w-full max-w-[440px] space-y-6">
              <div className="space-y-1.5">
                <h1 className="text-[24px] font-bold tracking-tight text-aurora-ink sm:text-[26px]">
                  {title}
                </h1>
                <p className="text-[14.5px] leading-relaxed text-aurora-ink-soft">{subtitle}</p>
              </div>

              {children}

              {footer && (
                <div className="border-t border-[#EAE3F6] pt-5 text-center text-[14px] text-aurora-ink-soft">
                  {footer}
                </div>
              )}
            </div>
          </section>
        </div>

        <p className="mt-6 text-center text-[13px] text-aurora-ink-muted">
          IntentShield · Your safer digital experience starts here.
        </p>
      </div>
    </div>
  )
}
