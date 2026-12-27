import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { PasswordField } from '@/components/auth/PasswordField'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { Button } from '@/components/ui/button'
import { confirmPasswordReset, toSafeAuthErrorMessage } from '@/services/authService'
import { evaluatePasswordStrength } from '@/lib/validation'

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')?.trim() ?? ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    const strength = evaluatePasswordStrength(password)
    const nextErrors: { password?: string; confirm?: string } = {}
    if (!strength.isAcceptable) {
      nextErrors.password =
        'Use at least 10 characters with uppercase, lowercase, and a number or symbol.'
    }
    if (confirmPassword !== password) {
      nextErrors.confirm = 'Passwords do not match.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setErrors({})

    setSubmitting(true)
    try {
      const result = await confirmPasswordReset({ token, password })
      setDoneMessage(result.message)
    } catch (err) {
      setSubmitError(toSafeAuthErrorMessage(err, 'reset'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password that you haven’t used on another service."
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
      {!token ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-aurora-amber/30 bg-aurora-amber-soft/80 p-4 text-[14px] text-[#7A4A06]"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              This reset link is missing a valid token. Please request a fresh password reset email.
            </span>
          </div>
          <Link to="/forgot-password" className="block">
            <Button className="h-11 w-full">Request reset link</Button>
          </Link>
        </div>
      ) : doneMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-aurora-mint/25 bg-aurora-mint-soft/75 p-4 text-[14px] text-[#1A4D3D]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#227259]" />
            <span>{doneMessage}</span>
          </div>
          <Button
            className="h-11 w-full"
            onClick={() => navigate('/login', { state: { notice: doneMessage } })}
          >
            Continue to sign in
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

          <PasswordField
            id="reset-password"
            label="New password"
            value={password}
            disabled={submitting}
            autoComplete="new-password"
            placeholder="Enter new password"
            error={errors.password}
            onChange={(val) => {
              setPassword(val)
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }))
            }}
          />

          <PasswordStrengthMeter password={password} />

          <PasswordField
            id="reset-confirm"
            label="Confirm new password"
            value={confirmPassword}
            disabled={submitting}
            autoComplete="new-password"
            placeholder="Re-enter new password"
            error={errors.confirm}
            onChange={(val) => {
              setConfirmPassword(val)
              if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }))
            }}
          />

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="h-12 w-full text-[15px] font-semibold"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Updating password…</span>
              </>
            ) : (
              <span>Update password</span>
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
