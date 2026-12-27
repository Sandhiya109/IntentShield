import React, { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AuroraBackdrop } from '@/components/layout/AuroraBackdrop'
import { BrandMark } from '@/components/common/BrandMark'

interface ProtectedRouteProps {
  children: React.ReactNode
  /**
   * When true, allows directly opening or refreshing this route during local Vite
   * development ONLY when the Flask backend is unreachable.
   * NEVER bypasses authentication in production builds (import.meta.env.PROD).
   */
  allowDirectDevPreview?: boolean
}

/**
 * UX route guard that redirects unauthenticated users to /login.
 * NOTE: Client-side route guards do NOT replace server-side authorization.
 * Production builds (import.meta.env.PROD) strictly require status === 'authenticated'.
 */
export function ProtectedRoute({ children, allowDirectDevPreview = false }: ProtectedRouteProps) {
  const { status, isDevPreview, backendAuthReachable, enterDevPreview } = useAuth()
  const location = useLocation()

  const canAutoEnterDevPreview =
    import.meta.env.DEV &&
    allowDirectDevPreview &&
    status === 'unauthenticated' &&
    !backendAuthReachable

  useEffect(() => {
    if (canAutoEnterDevPreview && !isDevPreview) {
      enterDevPreview()
    }
  }, [canAutoEnterDevPreview, isDevPreview, enterDevPreview])

  // Keep Dev UI Preview responsive during background session checks (dev only)
  if (import.meta.env.DEV && isDevPreview) {
    return <>{children}</>
  }

  if (status === 'checking') {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center p-6">
        <AuroraBackdrop />
        <div className="glass-panel flex flex-col items-center gap-4 px-10 py-8 text-center">
          <BrandMark />
          <div className="flex items-center gap-2 text-[14px] font-medium text-aurora-ink-soft">
            <Loader2 className="h-4 w-4 animate-spin text-aurora-violet" />
            <span>Verifying your session…</span>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'authenticated') {
    return <>{children}</>
  }

  // Strictly development-only UI preview (compiled out in production builds)
  if (import.meta.env.DEV && canAutoEnterDevPreview) {
    return <>{children}</>
  }

  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
}
