import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  ServerOff,
  Loader2,
  RotateCcw,
  Save,
  Copy,
  Check,
  Code2,
  Trash2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  UserCircle2,
  Lock,
  Server,
  EyeOff,
  LogOut,
  MailCheck,
  AlertCircle,
  SlidersHorizontal,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PasswordField } from '@/components/auth/PasswordField'
import { PasswordStrengthMeter } from '@/components/auth/PasswordStrengthMeter'
import { useAppContext } from '@/context/AppContext'
import { useAuth } from '@/context/AuthContext'
import { ApiError, apiRequest } from '@/services/apiClient'
import {
  API_ENDPOINTS,
  API_TIMEOUT_MS,
  DEFAULT_API_BASE_URL,
  DEFAULT_HEALTH_CHECK_PATH,
  buildApiUrl,
  getHealthCheckPath,
  setHealthCheckPath,
} from '@/services/apiConfig'
import { EXPECTED_FLASK_CONTRACT } from '@/services/scanService'
import {
  cn,
  formatDateTime,
  formatDateTimeWithSeconds,
  isValidApiPath,
  isValidHttpBaseUrl,
} from '@/lib/utils'
import { evaluatePasswordStrength } from '@/lib/validation'

type SettingsTab = 'account' | 'security' | 'scanner' | 'api' | 'privacy'

const VALID_TABS = new Set<SettingsTab>(['account', 'security', 'scanner', 'api', 'privacy'])

export function SettingsPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab') as SettingsTab | null
  const activeTab: SettingsTab = rawTab && VALID_TABS.has(rawTab) ? rawTab : 'account'

  const {
    preferences,
    updatePreferences,
    resetPreferences,
    backendHealth,
    checkingHealth,
    refreshHealth,
    liveScans,
    clearLiveScans,
  } = useAppContext()
  const { user, status: authStatus, logout, refreshSession } = useAuth()
  const isAuthenticated = authStatus === 'authenticated' && Boolean(user)

  const [apiUrlDraft, setApiUrlDraft] = useState(preferences.backendBaseUrl)
  const [urlError, setUrlError] = useState<string | null>(null)
  const [healthPathDraft, setHealthPathDraft] = useState(getHealthCheckPath)
  const [healthPathError, setHealthPathError] = useState<string | null>(null)
  const [savedFeedback, setSavedFeedback] = useState(false)
  const apiSavedTimerRef = useRef<number | null>(null)
  const [showContract, setShowContract] = useState(false)
  const [contractCopied, setContractCopied] = useState(false)

  // Honest Edit Profile / Change Password forms (report backend dependency instead of faking saves)
  const [nameDraft, setNameDraft] = useState(user?.fullName ?? '')
  const [profileNotice, setProfileNotice] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordErrors, setPasswordErrors] = useState<{
    current?: string
    next?: string
    confirm?: string
  }>({})
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const [passwordStatus, setPasswordStatus] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [signingOut, setSigningOut] = useState(false)
  const [clearCacheDialogOpen, setClearCacheDialogOpen] = useState(false)
  const [resetPrefsDialogOpen, setResetPrefsDialogOpen] = useState(false)
  const [privacyNotice, setPrivacyNotice] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)
  const [scanPrefSaved, setScanPrefSaved] = useState(false)
  const scanPrefTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (scanPrefTimerRef.current !== null) {
        window.clearTimeout(scanPrefTimerRef.current)
      }
      if (apiSavedTimerRef.current !== null) {
        window.clearTimeout(apiSavedTimerRef.current)
      }
    }
  }, [])

  const handleToggleScanPreference = (
    key: 'textInspection' | 'visualInspection' | 'checkoutHeuristics',
    checked: boolean,
  ) => {
    updatePreferences({
      defaultOptions: {
        ...preferences.defaultOptions,
        [key]: checked,
      },
    })
    setScanPrefSaved(true)
    if (scanPrefTimerRef.current !== null) {
      window.clearTimeout(scanPrefTimerRef.current)
    }
    scanPrefTimerRef.current = window.setTimeout(() => {
      setScanPrefSaved(false)
    }, 2500)
  }

  const handleTabChange = (next: string) => {
    setSearchParams({ tab: next }, { replace: true })
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setProfileNotice(
      'Profile changes cannot be saved yet because the Flask profile-update endpoint is not connected. No fake update was stored.',
    )
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated || passwordSubmitting) return

    setPasswordStatus(null)
    const nextErrors: { current?: string; next?: string; confirm?: string } = {}

    if (!currentPassword) {
      nextErrors.current = 'Enter your current password.'
    }

    const strength = evaluatePasswordStrength(newPassword)
    if (!newPassword) {
      nextErrors.next = 'Enter a new password.'
    } else if (!strength.isAcceptable) {
      nextErrors.next =
        'Use at least 10 characters with upper and lower case letters and a number or symbol.'
    } else if (currentPassword && newPassword === currentPassword) {
      nextErrors.next = 'New password must be different from your current password.'
    }

    if (!confirmPassword) {
      nextErrors.confirm = 'Confirm your new password.'
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirm = 'New password and confirmation do not match.'
    }

    setPasswordErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setPasswordSubmitting(true)
    try {
      const response = await apiRequest<{ message?: string }>(
        buildApiUrl(API_ENDPOINTS.auth.changePassword),
        {
          method: 'POST',
          timeoutMs: API_TIMEOUT_MS.auth,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      )
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordErrors({})
      setPasswordStatus({
        type: 'success',
        message: response?.message || 'Your password has been updated.',
      })
    } catch (err) {
      let message = 'Unable to update your password right now. Please try again.'
      if (err instanceof ApiError) {
        if (err.code === 'network') {
          message =
            'Cannot reach the Flask backend to update your password. No changes were saved.'
        } else if (err.code === 'timeout') {
          message = 'The password update request timed out. Please try again.'
        } else if (err.code === 'unauthorized' || err.status === 401) {
          message =
            'Your session could not be verified or the current password was incorrect. Please sign in again and retry.'
        } else if (err.status === 404 || err.status === 405) {
          message =
            'Password updates are not yet available because the Flask backend has not implemented this endpoint.'
        } else if (err.status === 429) {
          message = 'Too many attempts. Please wait a few minutes before trying again.'
        } else if (err.message) {
          message = err.message
        }
      }
      setPasswordStatus({ type: 'error', message })
    } finally {
      setPasswordSubmitting(false)
    }
  }

  const validateApiSettings = () => {
    const cleanedUrl = apiUrlDraft.trim().replace(/\/+$/, '')
    const cleanedPath = healthPathDraft.trim()
    let valid = true

    if (!isValidHttpBaseUrl(cleanedUrl)) {
      setUrlError(
        'Enter a valid http:// or https:// base URL without credentials, query parameters, or fragments (e.g. http://localhost:5000).',
      )
      valid = false
    } else {
      setUrlError(null)
    }

    if (!isValidApiPath(cleanedPath)) {
      setHealthPathError(
        'Enter a relative path starting with / (e.g. /api/health), with no spaces, query, or full URL.',
      )
      valid = false
    } else {
      setHealthPathError(null)
    }

    return valid ? { cleanedUrl, cleanedPath } : null
  }

  const handleSaveApiUrl = async () => {
    const validated = validateApiSettings()
    if (!validated) return

    setApiUrlDraft(validated.cleanedUrl)
    setHealthPathDraft(validated.cleanedPath)
    updatePreferences({ backendBaseUrl: validated.cleanedUrl })
    setHealthCheckPath(validated.cleanedPath)

    const result = await refreshHealth(validated.cleanedUrl, validated.cleanedPath)
    setSavedFeedback(true)
    if (apiSavedTimerRef.current !== null) {
      window.clearTimeout(apiSavedTimerRef.current)
    }
    apiSavedTimerRef.current = window.setTimeout(() => setSavedFeedback(false), 2500)

    if (result.online) {
      await refreshSession()
    }
  }

  const handleManualHealthCheck = async () => {
    const validated = validateApiSettings()
    if (!validated) return
    await refreshHealth(validated.cleanedUrl, validated.cleanedPath)
  }

  const handleCopyContract = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(EXPECTED_FLASK_CONTRACT, null, 2))
      setContractCopied(true)
      window.setTimeout(() => setContractCopied(false), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  const handleSignOut = async () => {
    if (!isAuthenticated || signingOut) return
    setSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="w-full max-w-5xl space-y-5">
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="account">
            <UserCircle2 className="h-4 w-4" />
            <span>Account</span>
          </TabsTrigger>
          <TabsTrigger value="security">
            <Lock className="h-4 w-4" />
            <span>Security</span>
          </TabsTrigger>
          <TabsTrigger value="scanner">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Scan Preferences</span>
          </TabsTrigger>
          <TabsTrigger value="api">
            <Server className="h-4 w-4" />
            <span>Backend API</span>
          </TabsTrigger>
          <TabsTrigger value="privacy">
            <EyeOff className="h-4 w-4" />
            <span>Privacy & Data</span>
          </TabsTrigger>
        </TabsList>

        {/* 1. ACCOUNT */}
        <TabsContent value="account" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account Profile</CardTitle>
              <CardDescription>
                View your email and update profile details once backend persistence is connected.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {user ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="glass-subtle space-y-1 p-4">
                      <p className="text-[12px] font-semibold uppercase tracking-[0.09em] text-aurora-ink-muted">
                        Account Email
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[15px] font-medium text-aurora-ink">{user.email}</p>
                        <Badge variant={user.emailVerified ? 'mint' : 'amber'}>
                          {user.emailVerified ? (
                            <>
                              <MailCheck className="h-3 w-3" />
                              <span>Verified</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3 w-3" />
                              <span>Unverified</span>
                            </>
                          )}
                        </Badge>
                      </div>
                    </div>
                    {user.lastLoginAt && (
                      <div className="glass-subtle space-y-1 p-4">
                        <p className="text-[12px] font-semibold uppercase tracking-[0.09em] text-aurora-ink-muted">
                          Last Sign-In
                        </p>
                        <p className="text-[14px] text-aurora-ink-soft">
                          {formatDateTime(user.lastLoginAt)}
                        </p>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-3 border-t border-[#EFEAF8] pt-4">
                    <Label htmlFor="settings-name" className="text-[14px] font-semibold">
                      Display Name
                    </Label>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <Input
                        id="settings-name"
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        placeholder="Your full name"
                      />
                      <Button type="submit" variant="outline" className="shrink-0">
                        <Save className="h-4 w-4" />
                        <span>Save Profile</span>
                      </Button>
                    </div>
                    {profileNotice && (
                      <p role="status" className="text-[13px] text-[#7A4A06]">
                        {profileNotice}
                      </p>
                    )}
                  </form>
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#C7BBE3] bg-white/70 p-5 text-[14px] text-aurora-ink-soft">
                  No authenticated user session is active. Sign in once the Flask backend is
                  connected to view and edit your profile.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. SECURITY */}
        <TabsContent value="security" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShieldCheck className="h-5 w-5 text-[#227259]" />
                <span>Password & Session Management</span>
              </CardTitle>
              <CardDescription>
                Account security controls require Flask backend confirmation for password hashing
                (Argon2id/bcrypt), session cookies, and CSRF enforcement. They are not active until
                the backend is connected.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <form
                onSubmit={(e) => void handleChangePassword(e)}
                noValidate
                className="space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[15px] font-semibold text-aurora-ink">Change Password</h4>
                  {!isAuthenticated && (
                    <Badge variant="neutral">
                      <span>Sign-in required</span>
                    </Badge>
                  )}
                </div>

                {!isAuthenticated && (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-[#E4DFEF] bg-[#F5F2FB] px-3.5 py-2.5 text-[13px] text-aurora-ink-soft"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#72619F]" />
                    <span>
                      You are currently signed out. Sign in to an active account session once the
                      Flask backend is connected to update your password.
                    </span>
                  </p>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2 md:max-w-md">
                    <PasswordField
                      id="sec-current-password"
                      label="Current password"
                      value={currentPassword}
                      autoComplete="current-password"
                      disabled={!isAuthenticated || passwordSubmitting}
                      error={passwordErrors.current}
                      onChange={(value) => {
                        setCurrentPassword(value)
                        if (passwordErrors.current) {
                          setPasswordErrors((prev) => ({ ...prev, current: undefined }))
                        }
                        if (passwordStatus) setPasswordStatus(null)
                      }}
                    />
                  </div>
                  <PasswordField
                    id="sec-new-password"
                    label="New password"
                    value={newPassword}
                    autoComplete="new-password"
                    placeholder="At least 10 characters"
                    disabled={!isAuthenticated || passwordSubmitting}
                    error={passwordErrors.next}
                    onChange={(value) => {
                      setNewPassword(value)
                      if (passwordErrors.next || passwordErrors.confirm) {
                        setPasswordErrors((prev) => ({
                          ...prev,
                          next: undefined,
                          confirm:
                            confirmPassword && value === confirmPassword
                              ? undefined
                              : prev.confirm,
                        }))
                      }
                      if (passwordStatus) setPasswordStatus(null)
                    }}
                  />
                  <PasswordField
                    id="sec-confirm-password"
                    label="Confirm new password"
                    value={confirmPassword}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    disabled={!isAuthenticated || passwordSubmitting}
                    error={passwordErrors.confirm}
                    onChange={(value) => {
                      setConfirmPassword(value)
                      if (passwordErrors.confirm) {
                        setPasswordErrors((prev) => ({ ...prev, confirm: undefined }))
                      }
                      if (passwordStatus) setPasswordStatus(null)
                    }}
                  />
                </div>

                <div className={cn(!isAuthenticated && 'opacity-70')}>
                  <PasswordStrengthMeter password={newPassword} />
                </div>

                {passwordStatus && (
                  <p
                    role={passwordStatus.type === 'error' ? 'alert' : 'status'}
                    className={cn(
                      'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[13px]',
                      passwordStatus.type === 'success'
                        ? 'border-aurora-mint/30 bg-aurora-mint-soft/70 text-[#1A4D3D]'
                        : 'border-aurora-rose/30 bg-aurora-rose-soft/60 text-[#7E2338]',
                    )}
                  >
                    {passwordStatus.type === 'success' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                    ) : (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9B2D47]" />
                    )}
                    <span>{passwordStatus.message}</span>
                  </p>
                )}

                <Button
                  type="submit"
                  variant="outline"
                  disabled={!isAuthenticated || passwordSubmitting}
                >
                  {passwordSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{passwordSubmitting ? 'Updating…' : 'Update Password'}</span>
                </Button>
              </form>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="glass-subtle space-y-1 p-3.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-aurora-ink">HttpOnly Cookie Sessions</p>
                    <Badge variant="neutral" className="text-[11px]">
                      Pending backend
                    </Badge>
                  </div>
                  <p className="leading-relaxed text-aurora-ink-soft">
                    Prepared on the frontend using{' '}
                    <span className="font-mono">credentials: &quot;include&quot;</span>. Cookie
                    flags (<span className="font-mono">HttpOnly</span>,{' '}
                    <span className="font-mono">Secure</span>,{' '}
                    <span className="font-mono">SameSite</span>) are only active once issued and
                    confirmed by Flask.
                  </p>
                </div>
                <div className="glass-subtle space-y-1 p-3.5 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-aurora-ink">CSRF Protection</p>
                    <Badge variant="neutral" className="text-[11px]">
                      Pending backend
                    </Badge>
                  </div>
                  <p className="leading-relaxed text-aurora-ink-soft">
                    Prepared on the frontend to attach{' '}
                    <span className="font-mono">X-CSRF-Token</span> from memory (never{' '}
                    <span className="font-mono">localStorage</span>). Protection is only active once
                    Flask issues and validates the token server-side.
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-3 rounded-2xl border border-[#EAE4F6] bg-white/75 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14.5px] font-semibold text-aurora-ink">Active Session</p>
                    <Badge variant={isAuthenticated ? 'mint' : 'neutral'}>
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          isAuthenticated ? 'bg-[#2E8B6E]' : 'bg-[#9E92B5]',
                        )}
                      />
                      <span>{isAuthenticated ? 'Signed in' : 'Not signed in'}</span>
                    </Badge>
                  </div>
                  <p className="text-[13.5px] text-aurora-ink-soft">
                    {isAuthenticated && user ? (
                      <>
                        Signed in as <span className="font-medium text-aurora-ink">{user.email}</span>
                        . Signing out sends a logout request to the backend and clears local auth
                        state and the in-memory CSRF token.
                      </>
                    ) : (
                      'No authenticated session is active. Sign out is disabled until you sign in through the connected Flask backend.'
                    )}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  disabled={!isAuthenticated || signingOut}
                  onClick={() => void handleSignOut()}
                  className="shrink-0"
                >
                  {signingOut ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogOut className="h-4 w-4" />
                  )}
                  <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 3. SCAN PREFERENCES */}
        <TabsContent value="scanner" className="space-y-5">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1.5">
                <CardTitle className="text-lg">Default Scan Preferences</CardTitle>
                <CardDescription>
                  Stored locally in this browser for the Website Scanner until backend user-setting
                  persistence is connected.
                </CardDescription>
              </div>
              <div className="min-h-[26px] shrink-0 self-start" aria-live="polite" role="status">
                {scanPrefSaved && (
                  <Badge variant="mint" className="gap-1">
                    <Check className="h-3 w-3" />
                    <span>Saved locally</span>
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="divide-y divide-[#EFEAF8]">
                {[
                  {
                    key: 'textInspection' as const,
                    title: 'Text Analysis (NLP)',
                    desc: 'Include urgency, scarcity, confirmshaming, and renewal-copy inspection by default.',
                  },
                  {
                    key: 'visualInspection' as const,
                    title: 'Visual / OCR Analysis',
                    desc: 'Include screenshot OCR, hierarchy, contrast, and overlay inspection by default.',
                  },
                  {
                    key: 'checkoutHeuristics' as const,
                    title: 'Checkout Heuristics',
                    desc: 'Include late-fee, preselected add-on, and cancellation-friction checks by default.',
                  },
                ].map((item) => {
                  const enabled = preferences.defaultOptions[item.key]
                  const switchId = `scan-pref-${item.key}`
                  const descId = `${switchId}-desc`
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 py-4 first:pt-1 last:pb-1"
                    >
                      <div className="space-y-0.5">
                        <label
                          htmlFor={switchId}
                          className="cursor-pointer text-[14.5px] font-semibold text-aurora-ink"
                        >
                          {item.title}
                        </label>
                        <p id={descId} className="text-[13.5px] text-aurora-ink-soft">
                          {item.desc}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'w-7 text-right text-[11.5px] font-semibold uppercase tracking-[0.06em]',
                            enabled ? 'text-aurora-violet-deep' : 'text-aurora-ink-muted',
                          )}
                        >
                          {enabled ? 'ON' : 'OFF'}
                        </span>
                        <Switch
                          id={switchId}
                          checked={enabled}
                          onCheckedChange={(checked) => handleToggleScanPreference(item.key, checked)}
                          aria-describedby={descId}
                          aria-label={`${item.title}: ${enabled ? 'On' : 'Off'}`}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>

              {!preferences.defaultOptions.textInspection &&
                !preferences.defaultOptions.visualInspection &&
                !preferences.defaultOptions.checkoutHeuristics && (
                  <p
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-aurora-amber/30 bg-aurora-amber-soft/75 px-3.5 py-2.5 text-[13px] text-[#7A4A06]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      All inspection modules are turned off. Enable at least one toggle before
                      running a scan in the Website Scanner.
                    </span>
                  </p>
                )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 4. BACKEND API */}
        <TabsContent value="api" className="space-y-5">
          <Card>
            <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="text-lg">Flask Backend API</CardTitle>
                <CardDescription>
                  Configure the API base URL, run a CORS-compliant connectivity check, and inspect
                  the proposed scan contract pending backend confirmation.
                </CardDescription>
              </div>
              <Badge
                variant={checkingHealth ? 'amber' : backendHealth?.online ? 'mint' : 'neutral'}
                className="self-start"
                aria-live="polite"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    checkingHealth
                      ? 'bg-aurora-amber animate-pulse'
                      : backendHealth?.online
                        ? 'bg-[#2E8B6E]'
                        : 'bg-[#9E92B5]',
                  )}
                />
                <span>
                  {checkingHealth
                    ? 'Checking…'
                    : backendHealth?.online
                      ? `Reachable (${backendHealth.latencyMs ?? 0} ms)`
                      : 'Unreachable'}
                </span>
              </Badge>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="backend-url" className="text-[14px] font-semibold">
                  API Base URL
                </Label>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Input
                    id="backend-url"
                    type="url"
                    value={apiUrlDraft}
                    onChange={(e) => {
                      setApiUrlDraft(e.target.value)
                      if (urlError) setUrlError(null)
                      if (savedFeedback) setSavedFeedback(false)
                    }}
                    placeholder="http://localhost:5000"
                    aria-invalid={Boolean(urlError)}
                    className={cn(
                      'font-mono text-[13.5px]',
                      urlError && 'border-aurora-rose/55 focus-visible:border-aurora-rose/70',
                    )}
                  />
                  <Button
                    type="button"
                    onClick={() => void handleSaveApiUrl()}
                    disabled={checkingHealth}
                    className="shrink-0"
                  >
                    {checkingHealth ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : savedFeedback ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>
                      {checkingHealth ? 'Checking…' : savedFeedback ? 'Saved' : 'Save & Check'}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={checkingHealth}
                    onClick={() => void handleManualHealthCheck()}
                    className="shrink-0"
                  >
                    {checkingHealth ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RotateCcw className="h-4 w-4" />
                    )}
                    <span>Health Check</span>
                  </Button>
                </div>
                {urlError ? (
                  <p role="alert" className="flex items-start gap-1.5 text-[13px] font-medium text-[#9B2D47]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{urlError}</span>
                  </p>
                ) : (
                  <p className="text-[12.5px] text-aurora-ink-muted">
                    Permitted protocols: <span className="font-mono">http://</span> or{' '}
                    <span className="font-mono">https://</span> only. Saved locally in this browser.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Label htmlFor="backend-health-path" className="text-[14px] font-semibold">
                    Health Check Path
                  </Label>
                  <Badge variant="amber" className="text-[11px]">
                    Pending Backend Confirmation
                  </Badge>
                </div>
                <Input
                  id="backend-health-path"
                  value={healthPathDraft}
                  onChange={(e) => {
                    setHealthPathDraft(e.target.value)
                    if (healthPathError) setHealthPathError(null)
                    if (savedFeedback) setSavedFeedback(false)
                  }}
                  placeholder={DEFAULT_HEALTH_CHECK_PATH}
                  aria-invalid={Boolean(healthPathError)}
                  className={cn(
                    'max-w-md font-mono text-[13.5px]',
                    healthPathError && 'border-aurora-rose/55 focus-visible:border-aurora-rose/70',
                  )}
                />
                {healthPathError ? (
                  <p role="alert" className="flex items-start gap-1.5 text-[13px] font-medium text-[#9B2D47]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{healthPathError}</span>
                  </p>
                ) : (
                  <p className="text-[12.5px] text-aurora-ink-muted">
                    Configurable until the backend developer confirms the final health endpoint.
                    Default: <span className="font-mono">{DEFAULT_HEALTH_CHECK_PATH}</span>.
                  </p>
                )}
              </div>

              {checkingHealth ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-start gap-2.5 rounded-2xl border border-aurora-amber/30 bg-aurora-amber-soft/60 p-4 text-[13.5px] text-[#7A4A06]"
                >
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-aurora-ink">Checking backend reachability…</p>
                    <p className="font-mono text-[12.5px]">
                      GET {apiUrlDraft.trim().replace(/\/+$/, '') || DEFAULT_API_BASE_URL}
                      {healthPathDraft.trim() || DEFAULT_HEALTH_CHECK_PATH}
                    </p>
                  </div>
                </div>
              ) : (
                backendHealth && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={cn(
                      'space-y-2 rounded-2xl border p-4 text-[13.5px]',
                      backendHealth.online
                        ? 'border-aurora-mint/25 bg-aurora-mint-soft/65 text-[#1A4D3D]'
                        : 'border-[#E6E0F2] bg-[#F5F2FB] text-aurora-ink-soft',
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      {backendHealth.online ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                      ) : (
                        <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-[#72619F]" />
                      )}
                      <div className="space-y-0.5">
                        <p className="font-semibold text-aurora-ink">
                          {backendHealth.online ? 'Reachable' : 'Unreachable'} · Last checked{' '}
                          {formatDateTimeWithSeconds(backendHealth.checkedAt)}
                        </p>
                        <p className="font-mono text-[12.5px] text-aurora-ink-muted">
                          GET {backendHealth.baseUrl}
                          {backendHealth.healthPath || DEFAULT_HEALTH_CHECK_PATH}
                          {backendHealth.online && backendHealth.latencyMs !== undefined
                            ? ` · ${backendHealth.latencyMs} ms`
                            : ''}
                        </p>
                        <p>{backendHealth.message}</p>
                      </div>
                    </div>
                    {!backendHealth.online && (
                      <ul className="list-disc space-y-1 pl-9 text-[12.5px] text-aurora-ink-muted">
                        <li>Confirm the Flask server is running at {backendHealth.baseUrl}.</li>
                        <li>
                          Configure CORS on the backend with{' '}
                          <span className="font-mono">supports_credentials=True</span> rather than
                          bypassing checks with <span className="font-mono">no-cors</span>.
                        </li>
                        <li>
                          Confirm with the backend developer which health endpoint path is exposed
                          (currently checking{' '}
                          <span className="font-mono">
                            {backendHealth.healthPath || DEFAULT_HEALTH_CHECK_PATH}
                          </span>
                          ).
                        </li>
                      </ul>
                    )}
                  </div>
                )
              )}

              <Separator />

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowContract((prev) => !prev)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F0FB] px-4 py-3 text-left text-[14px] font-semibold text-aurora-ink hover:bg-aurora-violet-soft"
                >
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <Code2 className="h-4 w-4 text-aurora-violet" />
                    <span>Proposed Flask Scan Contract</span>
                    <Badge variant="amber" className="text-[11px]">
                      Pending Backend Confirmation
                    </Badge>
                  </span>
                  {showContract ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {showContract && (
                  <div className="relative rounded-2xl border border-[#DFD6F2] bg-[#FBFAFE] p-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="absolute right-3 top-3 h-7 px-2.5 text-[11.5px]"
                      onClick={() => void handleCopyContract()}
                    >
                      {contractCopied ? <Check className="h-3 w-3 text-[#227259]" /> : <Copy className="h-3 w-3" />}
                      <span>{contractCopied ? 'Copied' : 'Copy JSON'}</span>
                    </Button>
                    <pre className="overflow-x-auto pr-24 font-mono text-[12px] leading-relaxed text-aurora-ink-soft">
                      {JSON.stringify(EXPECTED_FLASK_CONTRACT, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. PRIVACY & DATA */}
        <TabsContent value="privacy" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Privacy, Retention & Data Controls</CardTitle>
              <CardDescription>
                Manage browser-cached scan summaries and review data-handling status.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="glass-subtle space-y-1.5 p-4 text-[13.5px] text-aurora-ink-soft">
                <p className="font-semibold text-aurora-ink">Scan History Retention & Storage</p>
                <p>
                  Server-side retention depends on the final Flask database policy (not yet
                  connected). In this browser, <span className="font-mono">localStorage</span> stores
                  only IntentShield UI preferences, your configured API URL and health path, and up
                  to 50 cached live scan summaries returned by the API.
                </p>
                <p className="text-[12.5px] text-aurora-ink-muted">
                  Passwords, session cookies, and CSRF tokens are never written to{' '}
                  <span className="font-mono">localStorage</span> (CSRF tokens are held in memory
                  only). In development mode, UI preview mode uses{' '}
                  <span className="font-mono">sessionStorage</span>.
                </p>
              </div>

              {privacyNotice && (
                <p
                  role={privacyNotice.type === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                  className={cn(
                    'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[13px]',
                    privacyNotice.type === 'success'
                      ? 'border-aurora-mint/30 bg-aurora-mint-soft/70 text-[#1A4D3D]'
                      : 'border-aurora-rose/30 bg-aurora-rose-soft/60 text-[#7E2338]',
                  )}
                >
                  {privacyNotice.type === 'success' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#227259]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#9B2D47]" />
                  )}
                  <span>{privacyNotice.message}</span>
                </p>
              )}

              <div className="flex flex-col gap-3 rounded-2xl border border-[#EAE4F6] bg-white/75 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-[14.5px] font-semibold text-aurora-ink">
                    Delete Local Scan Cache
                  </p>
                  <p className="text-[13.5px] text-aurora-ink-soft">
                    {liveScans.length} live report{liveScans.length === 1 ? '' : 's'} currently
                    cached in this browser.
                  </p>
                </div>
                <Dialog open={clearCacheDialogOpen} onOpenChange={setClearCacheDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={liveScans.length === 0}
                      className="shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Local Scan Cache</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Delete Local Scan Cache?</DialogTitle>
                      <DialogDescription>
                        This will remove {liveScans.length} cached scan summar
                        {liveScans.length === 1 ? 'y' : 'ies'} from this browser&apos;s{' '}
                        <span className="font-mono">localStorage</span>. Any server-side scan
                        history stored by the Flask backend will remain unchanged.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-wrap justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setClearCacheDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => {
                          const removed = clearLiveScans()
                          setClearCacheDialogOpen(false)
                          if (removed) {
                            setPrivacyNotice({
                              type: 'success',
                              message:
                                'Local scan cache deleted from this browser. Server-side history was not modified.',
                            })
                          } else {
                            setPrivacyNotice({
                              type: 'error',
                              message:
                                'Could not clear browser storage. Check your browser privacy settings and try again.',
                            })
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Local Scan Cache</span>
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#EAE4F6] bg-white/75 p-4">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor="privacy-demo-toggle"
                      className="cursor-pointer text-[14.5px] font-semibold text-aurora-ink"
                    >
                      Development Preview Data
                    </label>
                    <Badge variant="demo" className="text-[11px]">
                      OFF by default
                    </Badge>
                  </div>
                  <p id="privacy-demo-desc" className="text-[13.5px] text-aurora-ink-soft">
                    Opt in to fictional <span className="font-mono">.example</span> preview records
                    clearly labelled as <span className="font-semibold text-aurora-ink">DEMO</span>{' '}
                    for UI testing—never genuine AI scan results.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'w-7 text-right text-[11.5px] font-semibold uppercase tracking-[0.06em]',
                      preferences.showDemoData ? 'text-aurora-violet-deep' : 'text-aurora-ink-muted',
                    )}
                  >
                    {preferences.showDemoData ? 'ON' : 'OFF'}
                  </span>
                  <Switch
                    id="privacy-demo-toggle"
                    checked={preferences.showDemoData}
                    onCheckedChange={(checked) => {
                      updatePreferences({ showDemoData: checked })
                      setPrivacyNotice(null)
                    }}
                    aria-describedby="privacy-demo-desc"
                    aria-label={`Development Preview Data: ${preferences.showDemoData ? 'On' : 'Off'}`}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-aurora-rose/25 bg-aurora-rose-soft/45 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14.5px] font-semibold text-[#7E2338]">
                      Account Data Deletion
                    </p>
                    <Badge variant="amber" className="text-[11px]">
                      Backend Required
                    </Badge>
                  </div>
                  <p className="text-[13px] text-[#7E2338]/90">
                    Permanent account and server-side scan erasure is disabled until an
                    authenticated deletion endpoint is implemented on the Flask backend.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled
                  className="shrink-0"
                >
                  Request Deletion
                </Button>
              </div>

              <div className="flex justify-end pt-1">
                <Dialog open={resetPrefsDialogOpen} onOpenChange={setResetPrefsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" variant="ghost" size="sm">
                      Reset local preferences
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Reset Local Preferences?</DialogTitle>
                      <DialogDescription>
                        This resets only IntentShield&apos;s local preferences (scan toggles, API
                        base URL, health-check path, and Development Preview Data toggle) back to
                        their defaults. Your cached scan summaries and unrelated browser data will
                        not be deleted.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-wrap justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setResetPrefsDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          const resetOk = resetPreferences()
                          setResetPrefsDialogOpen(false)
                          if (resetOk) {
                            setApiUrlDraft(DEFAULT_API_BASE_URL)
                            setHealthPathDraft(DEFAULT_HEALTH_CHECK_PATH)
                            setUrlError(null)
                            setHealthPathError(null)
                            setPrivacyNotice({
                              type: 'success',
                              message:
                                'IntentShield local preferences reset to defaults. Cached scans and unrelated browser data were kept.',
                            })
                          } else {
                            setPrivacyNotice({
                              type: 'error',
                              message:
                                'Could not reset local preferences in browser storage. Check your browser privacy settings and try again.',
                            })
                          }
                        }}
                      >
                        Reset preferences
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
