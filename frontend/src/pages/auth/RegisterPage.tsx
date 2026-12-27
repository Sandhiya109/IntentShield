import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Mail,
  User,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ServerOff,
  Eye,
  Lightbulb,
  ShieldCheck,
} from 'lucide-react'
import { AuthLayout, type AuthAsideContent } from '@/components/auth/AuthLayout'
import { PasswordField } from '@/components/auth/PasswordField'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { LegalDialog, type LegalDocType } from '@/components/auth/LegalDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { toSafeAuthErrorMessage } from '@/services/authService'
import { evaluatePasswordStrength, validateEmail, validateFullName } from '@/lib/validation'
import { cn } from '@/lib/utils'

interface RegisterErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
  acceptTerms?: string
}

const REGISTER_BENEFITS = [
  {
    icon: Eye,
    title: 'Spot hidden tricks',
    desc: 'Notice suspicious website designs.',
    cardClass: 'bg-[#F3EEFC]/90 border-[#DFD5F5]',
    iconClass: 'bg-white text-aurora-violet shadow-sm',
  },
  {
    icon: Lightbulb,
    title: 'Understand the evidence',
    desc: 'See why a website gets flagged.',
    cardClass: 'bg-[#E9F6F0]/90 border-[#CBE8DA]',
    iconClass: 'bg-white text-[#1D634C] shadow-sm',
  },
  {
    icon: ShieldCheck,
    title: 'Stay in control',
    desc: 'Make informed decisions before you pay or subscribe.',
    cardClass: 'bg-white/90 border-white',
    iconClass: 'bg-aurora-violet-soft text-aurora-violet-deep',
  },
]

const REGISTER_ASIDE: AuthAsideContent = {
  badge: 'New Account',
  headline: 'Build smarter habits before you',
  headlineAccent: 'buy or subscribe.',
  description:
    'Create a personal workspace to run website scans and review evidence-backed dark-pattern alerts.',
  customContent: (
    <div className="space-y-4 rounded-xl border border-[#E4DFEF] bg-white p-5">
      <div className="space-y-1">
        <h3 className="text-[15.5px] font-semibold tracking-tight text-aurora-ink">
          Make every online decision with confidence.
        </h3>
        <p className="text-[13px] leading-relaxed text-aurora-ink-soft">
          A little awareness can help you avoid unwanted purchases and subscriptions.
        </p>
      </div>
      <div className="divide-y divide-[#EFEBF7]">
        {REGISTER_BENEFITS.map((item) => {
          const Icon = item.icon
          return (
            <div key={item.title} className="flex items-start gap-3 py-3 first:pt-1 last:pb-0">
              <span
                className={cn(
                  'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E7E2F2] bg-[#F7F5FC] text-aurora-violet',
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <div className="min-w-0 leading-snug">
                <p className="text-[13.5px] font-semibold text-aurora-ink">{item.title}</p>
                <p className="text-[12.5px] text-aurora-ink-soft">{item.desc}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  ),
}

export function RegisterPage() {
  const navigate = useNavigate()
  const { register, backendAuthReachable } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null)
  const [errors, setErrors] = useState<RegisterErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [verificationMsg, setVerificationMsg] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setSubmitError(null)

    const nextErrors: RegisterErrors = {}
    const nameErr = validateFullName(fullName)
    if (nameErr) nextErrors.fullName = nameErr
    const emailErr = validateEmail(email)
    if (emailErr) nextErrors.email = emailErr

    const strength = evaluatePasswordStrength(password)
    if (!password) {
      nextErrors.password = 'Create a password for your account.'
    } else if (!strength.isAcceptable) {
      nextErrors.password =
        'Use at least 10 characters with uppercase, lowercase, and a number or symbol.'
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password.'
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    if (!acceptTerms) {
      nextErrors.acceptTerms = 'Please accept the Terms of Use and Privacy Policy to continue.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setErrors({})

    setSubmitting(true)
    try {
      const result = await register({ fullName, email, password, acceptTerms })
      if (result.requiresVerification) {
        setVerificationMsg(result.message)
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setSubmitError(toSafeAuthErrorMessage(err, 'register'))
    } finally {
      setSubmitting(false)
    }
  }

  if (verificationMsg) {
    return (
      <AuthLayout
        title="Verify your email"
        subtitle="One step left before signing in to IntentShield."
        aside={REGISTER_ASIDE}
        footer={
          <Link to="/login" className="font-semibold text-aurora-violet hover:underline">
            Return to sign in
          </Link>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-4 text-[14px] text-[#1A4D3D]">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#227259]" />
            <p className="leading-relaxed">{verificationMsg}</p>
          </div>
          <Link
            to="/verify-email"
            state={{ email: email.trim().toLowerCase() }}
            className="block"
          >
            <Button variant="outline" className="h-11 w-full">
              Open verification page
            </Button>
          </Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Set up your IntentShield profile in under a minute."
      aside={REGISTER_ASIDE}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-aurora-violet hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {!backendAuthReachable && !submitError && (
        <div className="flex items-center gap-2 rounded-lg border border-[#E2DCEF] bg-[#F8F6FC] px-3.5 py-2.5 text-[12.5px] text-aurora-ink-soft">
          <ServerOff className="h-3.5 w-3.5 shrink-0 text-aurora-violet" />
          <span>Backend unavailable — registration requires the Flask API.</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-aurora-rose/25 bg-aurora-rose-soft/85 p-3.5 text-[13.5px] font-medium text-[#9B2D47]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="register-name" className="text-[14px] font-semibold text-aurora-ink">
            Full name
          </Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
            <Input
              id="register-name"
              type="text"
              value={fullName}
              disabled={submitting}
              autoComplete="name"
              placeholder="Enter your full name"
              aria-invalid={Boolean(errors.fullName)}
              onChange={(e) => {
                setFullName(e.target.value)
                if (errors.fullName) setErrors((p) => ({ ...p, fullName: undefined }))
              }}
              className={cn(
                'h-10 rounded-lg pl-10 text-[14px]',
                errors.fullName && 'border-aurora-rose/55',
              )}
            />
          </div>
          {errors.fullName && (
            <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.fullName}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-email" className="text-[14px] font-semibold text-aurora-ink">
            Email address
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
            <Input
              id="register-email"
              type="email"
              value={email}
              disabled={submitting}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }))
              }}
              className={cn(
                'h-10 rounded-lg pl-10 text-[14px]',
                errors.email && 'border-aurora-rose/55',
              )}
            />
          </div>
          {errors.email && (
            <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <PasswordField
          id="register-password"
          label="Password"
          value={password}
          disabled={submitting}
          autoComplete="new-password"
          placeholder="Create a strong password"
          error={errors.password}
          onChange={(val) => {
            setPassword(val)
            if (errors.password) setErrors((p) => ({ ...p, password: undefined }))
          }}
        />

        <PasswordStrengthMeter password={password} />

        <PasswordField
          id="register-confirm"
          label="Confirm password"
          value={confirmPassword}
          disabled={submitting}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword}
          onChange={(val) => {
            setConfirmPassword(val)
            if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined }))
          }}
        />

        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px] leading-snug text-aurora-ink-soft select-none">
            <input
              type="checkbox"
              checked={acceptTerms}
              disabled={submitting}
              onChange={(e) => {
                setAcceptTerms(e.target.checked)
                if (errors.acceptTerms) setErrors((p) => ({ ...p, acceptTerms: undefined }))
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#C6BBE0] text-aurora-violet focus:ring-aurora-violet/35"
            />
            <span>
              I agree to the{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="font-semibold text-aurora-violet hover:underline"
              >
                Terms of Use
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="font-semibold text-aurora-violet hover:underline"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>
          {errors.acceptTerms && (
            <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{errors.acceptTerms}</span>
            </p>
          )}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="h-12 w-full text-[15px] font-semibold"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Creating account…</span>
            </>
          ) : (
            <>
              <span>Create account</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <LegalDialog doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </AuthLayout>
  )
}
