import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { DEMO_SCANS } from '@/data/demoData'
import {
  DEFAULT_API_BASE_URL,
  DEFAULT_HEALTH_CHECK_PATH,
  getApiBaseUrl,
  setApiBaseUrl,
  setHealthCheckPath,
} from '@/services/apiConfig'
import { checkBackendHealth } from '@/services/scanService'
import type { AppPreferences, BackendHealthStatus, ScanRecord } from '@/types/scan'

const PREFS_KEY = 'intentshield.preferences'
const LIVE_SCANS_KEY = 'intentshield.live_scans'

const DEFAULT_PREFERENCES: AppPreferences = {
  backendBaseUrl: DEFAULT_API_BASE_URL,
  showDemoData: false,
  autoExpandEvidence: true,
  defaultOptions: {
    visualInspection: true,
    textInspection: true,
    checkoutHeuristics: true,
  },
}

interface AppContextValue {
  preferences: AppPreferences
  updatePreferences: (patch: Partial<AppPreferences>) => void
  resetPreferences: () => boolean
  backendHealth: BackendHealthStatus | null
  checkingHealth: boolean
  refreshHealth: (overrideUrl?: string, overrideHealthPath?: string) => Promise<BackendHealthStatus>
  liveScans: ScanRecord[]
  allVisibleScans: ScanRecord[]
  addLiveScan: (scan: ScanRecord) => void
  deleteLiveScan: (id: string) => void
  clearLiveScans: () => boolean
  findScanById: (id: string) => ScanRecord | undefined
}

const AppContext = createContext<AppContextValue | null>(null)

function loadPreferences(): AppPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY)
    if (!raw) {
      return { ...DEFAULT_PREFERENCES, backendBaseUrl: getApiBaseUrl() }
    }
    const parsed = JSON.parse(raw) as Partial<AppPreferences>
    const parsedOptions = parsed.defaultOptions
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      showDemoData: typeof parsed.showDemoData === 'boolean' ? parsed.showDemoData : false,
      backendBaseUrl: parsed.backendBaseUrl || getApiBaseUrl(),
      defaultOptions: {
        visualInspection:
          typeof parsedOptions?.visualInspection === 'boolean'
            ? parsedOptions.visualInspection
            : DEFAULT_PREFERENCES.defaultOptions.visualInspection,
        textInspection:
          typeof parsedOptions?.textInspection === 'boolean'
            ? parsedOptions.textInspection
            : DEFAULT_PREFERENCES.defaultOptions.textInspection,
        checkoutHeuristics:
          typeof parsedOptions?.checkoutHeuristics === 'boolean'
            ? parsedOptions.checkoutHeuristics
            : DEFAULT_PREFERENCES.defaultOptions.checkoutHeuristics,
      },
    }
  } catch {
    return { ...DEFAULT_PREFERENCES, backendBaseUrl: getApiBaseUrl() }
  }
}

function loadLiveScans(): ScanRecord[] {
  try {
    const raw = window.localStorage.getItem(LIVE_SCANS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ScanRecord[]
    return Array.isArray(parsed) ? parsed.filter((s) => s.source === 'live_api') : []
  } catch {
    return []
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<AppPreferences>(loadPreferences)
  const [liveScans, setLiveScans] = useState<ScanRecord[]>(loadLiveScans)
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null)
  const [checkingHealth, setCheckingHealth] = useState(false)

  const refreshHealth = useCallback(
    async (overrideUrl?: string, overrideHealthPath?: string) => {
      setCheckingHealth(true)
      const target = overrideUrl ?? preferences.backendBaseUrl
      const status = await checkBackendHealth(target, overrideHealthPath)
      setBackendHealth(status)
      setCheckingHealth(false)
      return status
    },
    [preferences.backendBaseUrl],
  )

  useEffect(() => {
    void refreshHealth()
    // Check once on startup; user can re-check in Settings or header
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next: AppPreferences = {
        ...prev,
        ...patch,
        defaultOptions: patch.defaultOptions
          ? { ...prev.defaultOptions, ...patch.defaultOptions }
          : prev.defaultOptions,
      }
      if (patch.backendBaseUrl !== undefined) {
        setApiBaseUrl(patch.backendBaseUrl)
      }
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const resetPreferences = useCallback((): boolean => {
    try {
      window.localStorage.removeItem(PREFS_KEY)
      setApiBaseUrl(DEFAULT_API_BASE_URL)
      setHealthCheckPath(DEFAULT_HEALTH_CHECK_PATH)
      setPreferences(DEFAULT_PREFERENCES)
      return true
    } catch {
      return false
    }
  }, [])

  const addLiveScan = useCallback((scan: ScanRecord) => {
    const normalized: ScanRecord = { ...scan, source: 'live_api' }
    setLiveScans((prev) => {
      const next = [normalized, ...prev.filter((item) => item.id !== normalized.id)]
      try {
        window.localStorage.setItem(LIVE_SCANS_KEY, JSON.stringify(next.slice(0, 50)))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const deleteLiveScan = useCallback((id: string) => {
    setLiveScans((prev) => {
      const next = prev.filter((item) => item.id !== id)
      try {
        window.localStorage.setItem(LIVE_SCANS_KEY, JSON.stringify(next))
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }, [])

  const clearLiveScans = useCallback((): boolean => {
    try {
      window.localStorage.removeItem(LIVE_SCANS_KEY)
      setLiveScans([])
      return true
    } catch {
      return false
    }
  }, [])

  const allVisibleScans = useMemo(() => {
    const combined = preferences.showDemoData ? [...liveScans, ...DEMO_SCANS] : [...liveScans]
    return combined.sort(
      (a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime(),
    )
  }, [liveScans, preferences.showDemoData])

  const findScanById = useCallback(
    (id: string) => {
      return (
        liveScans.find((s) => s.id === id) ?? DEMO_SCANS.find((s) => s.id === id)
      )
    },
    [liveScans],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      preferences,
      updatePreferences,
      resetPreferences,
      backendHealth,
      checkingHealth,
      refreshHealth,
      liveScans,
      allVisibleScans,
      addLiveScan,
      deleteLiveScan,
      clearLiveScans,
      findScanById,
    }),
    [
      preferences,
      updatePreferences,
      resetPreferences,
      backendHealth,
      checkingHealth,
      refreshHealth,
      liveScans,
      allVisibleScans,
      addLiveScan,
      deleteLiveScan,
      clearLiveScans,
      findScanById,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider')
  return ctx
}
