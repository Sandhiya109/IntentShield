import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requestPasswordReset, toSafeAuthErrorMessage } from '@/services/authService'
import { validateEmail } from '@/lib/validation'
import { cn } from '@/lib/utils'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const err = validateEmail(email)
    if (err) {
      setFieldError(err)
      return
    }
    setFieldError(null)
    setSubmitting(true)
    try {
      const result = await requestPasswordReset({ email })
      setSentMessage(result.message)
    } catch (error) {
      setSubmitError(toSafeAuthErrorMessage(error, 'forgot'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Password recovery requires the Flask backend email workflow to be connected."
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
      <div className="rounded-2xl border border-dashed border-[#B7A6E2] bg-[#F5F1FC]/90 p-3.5 text-[13px] leading-relaxed text-[#4E3F7D]">
        <strong className="font-semibold">Backend dependency:</strong> Automated reset emails are
        not active until <span className="font-mono">POST /api/auth/forgot-password</span> and an
        SMTP service are implemented on the server.
      </div>
      {sentMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-4 text-[14px] leading-relaxed text-[#1A4D3D]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#227259]" />
            <div>
              <p className="font-semibold">Check your inbox</p>
              <p className="mt-1">{sentMessage}</p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() => {
              setSentMessage(null)
              setEmail('')
            }}
          >
            Try a different email
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl border border-aurora-rose/25 bg-aurora-rose-soft/85 p-3.5 text-[13.5px] font-medium text-[#9B2D47]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="forgot-email" className="text-[14px] font-semibold text-aurora-ink">
              Email address
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-aurora-ink-muted" />
              <Input
                id="forgot-email"
                type="email"
                value={email}
                disabled={submitting}
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(fieldError)}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (fieldError) setFieldError(null)
                }}
                className={cn(
                  'h-12 rounded-2xl pl-11 text-[15px]',
                  fieldError && 'border-aurora-rose/55',
                )}
              />
            </div>
            {fieldError && (
              <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-[#9B2D47]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{fieldError}</span>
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
                <span>Sending reset link…</span>
              </>
            ) : (
              <span>Send reset link</span>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
