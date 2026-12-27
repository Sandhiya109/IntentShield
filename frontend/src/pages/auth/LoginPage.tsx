import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Mail,
  ArrowRight,
  Loader2,
  AlertCircle,
  Clock,
  ServerOff,
  KeyRound,
  History,
} from 'lucide-react'
import { AuthLayout, type AuthAsideContent } from '@/components/auth/AuthLayout'
import { PasswordField } from '@/components/auth/PasswordField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { toSafeAuthErrorMessage } from '@/services/authService'
import { validateEmail } from '@/lib/validation'
import { cn } from '@/lib/utils'

interface LoginLocationState {
  from?: string
  notice?: string
}

const LOGIN_ASIDE: AuthAsideContent = {
  badge: 'Returning Users',
  headline: 'Pick up where your last',
  headlineAccent: 'review left off.',
  description:
    'Sign in to access your saved website scans, review past risk breakdowns, and manage your workspace.',
  highlights: [
    {
      icon: History,
      title: 'Saved scan history',
      desc: 'Revisit previous reports, filter by risk level, and export summaries.',
    },
    {
      icon: KeyRound,
      title: 'Protected account sessions',
      desc: 'Designed to keep your account signed in safely without storing passwords in your browser.',
    },
  ],
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, sessionExpired, clearSessionExpired, backendAuthReachable, enterDevPreview } =
    useAuth()

  const navState = (location.state as LoginLocationState | null) ?? null
  const redirectTarget =
    navState?.from && navState.from.startsWith('/') && !navState.from.startsWith('/login')
      ? navState.from
      : '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setSubmitError(null)
    clearSessionExpired()

    const emailErr = validateEmail(email)
    const passwordErr = password ? null : 'Password is required.'
    if (emailErr || passwordErr) {
      setFieldErrors({ email: emailErr ?? undefined, password: passwordErr ?? undefined })
      return
    }
    setFieldErrors({})

    setSubmitting(true)
    try {
      await login({ email, password, rememberMe })
      navigate(redirectTarget, { replace: true })
    } catch (err) {
      setSubmitError(toSafeAuthErrorMessage(err, 'login'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Sign in to IntentShield"
      subtitle="Enter your account email and password to continue."
      aside={LOGIN_ASIDE}
      footer={
        <>
          New to IntentShield?{' '}
          <Link to="/register" className="font-semibold text-aurora-violet hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {sessionExpired && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-aurora-amber/30 bg-aurora-amber-soft/80 p-3.5 text-[13.5px] text-[#7A4A06]"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your session has expired. Please sign in again to continue.</span>
        </div>
      )}

      {navState?.notice && !sessionExpired && (
        <div
          role="status"
          className="rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-3.5 text-[13.5px] text-[#1D634C]"
        >
          {navState.notice}
        </div>
      )}

      {!backendAuthReachable && !submitError && (
        <div className="space-y-2 rounded-lg border border-[#E2DCEF] bg-[#F8F6FC] px-3.5 py-2.5 text-[12.5px] text-aurora-ink-soft">
          <div className="flex items-center gap-2">
            <ServerOff className="h-3.5 w-3.5 shrink-0 text-aurora-violet" />
            <span>
              Backend unavailable — live sign-in requires the Flask API.
            </span>
          </div>
          {import.meta.env.DEV && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAE5F3] pt-2">
              <span className="text-[11.5px] text-aurora-ink-muted">
                Development-only preview (not authenticated)
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-[12px] font-medium text-aurora-ink-soft hover:text-aurora-ink"
                onClick={() => {
                  enterDevPreview()
                  navigate('/dashboard', { replace: true })
                }}
              >
                Explore Dashboard Preview
              </Button>
            </div>
          )}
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
          <Label htmlFor="login-email" className="text-[14px] font-semibold text-aurora-ink">
            Email address
          </Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
            <Input
              id="login-email"
              type="email"
              value={email}
              disabled={submitting}
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(fieldErrors.email)}
              onChange={(e) => {
                setEmail(e.target.value)
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }))
              }}
              className={cn(
                'h-10 rounded-lg pl-10 text-[14px]',
                fieldErrors.email && 'border-aurora-rose/55',
              )}
            />
          </div>
          {fieldErrors.email && (
            <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{fieldErrors.email}</span>
            </p>
          )}
        </div>

        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          disabled={submitting}
          autoComplete="current-password"
          error={fieldErrors.password}
          onChange={(val) => {
            setPassword(val)
            if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }))
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[13.5px]">
          <label className="inline-flex cursor-pointer items-center gap-2 text-aurora-ink-soft select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              disabled={submitting}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-[#C6BBE0] text-aurora-violet focus:ring-aurora-violet/35"
            />
            <span>Keep me signed in</span>
          </label>
          <Link to="/forgot-password" className="font-semibold text-aurora-violet hover:underline">
            Forgot password?
          </Link>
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
              <span>Signing in…</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>
    </AuthLayout>
  )
}
