import React, { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Mail, CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  resendVerificationEmail,
  toSafeAuthErrorMessage,
  verifyEmailToken,
} from '@/services/authService'
import { validateEmail } from '@/lib/validation'

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const token = searchParams.get('token')?.trim() ?? ''
  const prefillEmail = (location.state as { email?: string } | null)?.email ?? ''

  const [state, setState] = useState<'idle' | 'verifying' | 'verified' | 'error'>(
    token ? 'verifying' : 'idle',
  )
  const [message, setMessage] = useState<string>('')
  const [email, setEmail] = useState(prefillEmail)
  const [resendError, setResendError] = useState<string | null>(null)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [resending, setResending] = useState(false)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    setState('verifying')
    verifyEmailToken({ token })
      .then((res) => {
        if (!cancelled) {
          setMessage(res.message)
          setState('verified')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setMessage(toSafeAuthErrorMessage(err, 'verify'))
          setState('error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault()
    setResendError(null)
    setResendMessage(null)
    const err = validateEmail(email)
    if (err) {
      setResendError(err)
      return
    }
    setResending(true)
    try {
      const res = await resendVerificationEmail(email)
      setResendMessage(res.message)
    } catch (error) {
      setResendError(toSafeAuthErrorMessage(error, 'verify'))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      title="Email verification"
      subtitle="Confirm your email address to activate full account features."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-semibold text-aurora-violet hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to sign in</span>
        </Link>
      }
    >
      {state === 'verifying' && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E2D9F3] bg-white/80 p-6 text-[14.5px] text-aurora-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-aurora-violet" />
          <span>Confirming your verification link…</span>
        </div>
      )}

      {state === 'verified' && (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-4 text-[14px] text-[#1A4D3D]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#227259]" />
            <span>{message}</span>
          </div>
          <Link to="/login" className="block">
            <Button className="h-11 w-full">Continue to sign in</Button>
          </Link>
        </div>
      )}

      {(state === 'error' || state === 'idle') && (
        <div className="space-y-5">
          {state === 'error' && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-aurora-rose/25 bg-aurora-rose-soft/85 p-3.5 text-[13.5px] font-medium text-[#9B2D47]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {resendMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-3.5 text-[13.5px] text-[#1A4D3D]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
              <span>{resendMessage}</span>
            </div>
          )}

          <form onSubmit={handleResend} noValidate className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="verify-email" className="text-[14px] font-semibold text-aurora-ink">
                Resend verification link
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
                <Input
                  id="verify-email"
                  type="email"
                  value={email}
                  disabled={resending}
                  placeholder="you@example.com"
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (resendError) setResendError(null)
                  }}
                  className="h-12 rounded-2xl pl-11 text-[15px]"
                />
              </div>
              {resendError && (
                <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{resendError}</span>
                </p>
              )}
            </div>

            <Button type="submit" disabled={resending} className="h-11 w-full">
              {resending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending…</span>
                </>
              ) : (
                <span>Send new verification email</span>
              )}
            </Button>
          </form>
        </div>
      )}
    </AuthLayout>
  )
}
