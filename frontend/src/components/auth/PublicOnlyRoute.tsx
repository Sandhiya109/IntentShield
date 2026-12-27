import React from 'react'
import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { AuroraBackdrop } from '@/components/layout/AuroraBackdrop'

export function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { status } = useAuth()

  if (status === 'checking') {
    return (
      <div className="relative flex min-h-screen items-center justify-center p-6">
        <AuroraBackdrop />
        <div className="glass-panel flex items-center gap-2.5 px-6 py-4 text-[14px] font-medium text-aurora-ink-soft">
          <Loader2 className="h-4 w-4 animate-spin text-aurora-violet" />
          <span>Checking session…</span>
        </div>
      </div>
    )
  }

  if (status === 'authenticated') {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
