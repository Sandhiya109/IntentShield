import React, { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  ScanSearch,
  History,
  BookOpen,
  Settings,
  Menu,
  X,
  LogOut,
  RefreshCw,
  UserCircle2,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  Shield,
  type LucideIcon,
} from 'lucide-react'
import { BrandMark } from '@/components/common/BrandMark'
import { AuroraBackdrop } from './AuroraBackdrop'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAppContext } from '@/context/AppContext'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  requiresAuth?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, requiresAuth: true },
  { to: '/scanner', label: 'Website Scanner', icon: ScanSearch, requiresAuth: true },
  { to: '/history', label: 'Detection History', icon: History, requiresAuth: true },
  { to: '/how-it-works', label: 'How It Works', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings, requiresAuth: true },
]

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/dashboard': {
    title: 'Overview',
    subtitle: 'Monitor websites, understand potential risks and make safer digital decisions.',
  },
  '/': {
    title: 'Overview',
    subtitle: 'Monitor websites, understand potential risks and make safer digital decisions.',
  },
  '/scanner': {
    title: 'Website Scanner',
    subtitle:
      'Inspect websites and screenshots for potentially deceptive design patterns before making a purchase.',
  },
  '/history': { title: 'Detection History', subtitle: 'Search, filter & revisit past scan records' },
  '/how-it-works': { title: 'How It Works', subtitle: 'Inspection pipeline, AI fusion & pattern guide' },
  '/settings': { title: 'Settings', subtitle: 'Account, security, API connection & privacy' },
}

function getFirstName(fullName?: string): string {
  if (!fullName) return ''
  const trimmed = fullName.trim()
  if (!trimmed) return ''
  return trimmed.split(/\s+/)[0]
}

function getInitials(fullName?: string): string {
  if (!fullName) return 'U'
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement | null>(null)

  const location = useLocation()
  const navigate = useNavigate()
  const { backendHealth, checkingHealth, refreshHealth } = useAppContext()
  const { user, status: authStatus, logout, isDevPreview, exitDevPreview } = useAuth()

  const isAuthenticated = authStatus === 'authenticated' && Boolean(user)
  const hasDashboardAccess = isAuthenticated || (import.meta.env.DEV && isDevPreview)
  const isOverview = location.pathname === '/' || location.pathname === '/dashboard'
  const isResultsPage = location.pathname.startsWith('/results')
  const firstName = getFirstName(user?.fullName)

  const pageMeta = isResultsPage
    ? { title: 'Analysis Results', subtitle: 'Detailed findings, evidence & safer actions' }
    : isOverview && firstName
      ? {
          title: 'Overview',
          subtitle: `Welcome back, ${firstName}! Monitor websites, understand potential risks and make safer digital decisions.`,
        }
      : PAGE_TITLES[location.pathname] ?? { title: 'IntentShield', subtitle: 'Consumer Protection AI' }

  const visibleNavItems = hasDashboardAccess
    ? NAV_ITEMS
    : NAV_ITEMS.filter((item) => !item.requiresAuth)

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false)
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  const handleLogout = async () => {
    setMobileMenuOpen(false)
    setProfileMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  const renderNav = (collapsed: boolean, onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand + Collapse Toggle */}
      <div
        className={cn(
          'mb-4 flex items-center border-b border-[#EAE4F6]/80 pb-4 pt-1',
          collapsed ? 'flex-col gap-3 justify-center px-0' : 'justify-between px-1.5',
        )}
      >
        <Link
          to={hasDashboardAccess ? '/dashboard' : '/how-it-works'}
          onClick={onNavigate}
          className="inline-flex rounded-2xl aurora-focus"
        >
          <BrandMark compact={collapsed} />
        </Link>
        {!onNavigate && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-aurora-ink-soft transition-colors hover:bg-aurora-violet-soft hover:text-aurora-violet aurora-focus"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-0.5" aria-label="Primary navigation">
        {visibleNavItems.map((item) => {
          const Icon = item.icon
          const linkEl = (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center rounded-lg text-[13.5px] transition-colors duration-150 aurora-focus',
                  collapsed ? 'justify-center px-2 py-2' : 'gap-2.5 px-2.5 py-2',
                  isActive
                    ? 'bg-[#F2EFFA] font-semibold text-[#3C2E82]'
                    : 'font-medium text-aurora-ink-soft hover:bg-[#F7F5FB] hover:text-aurora-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && !collapsed && (
                    <span
                      className="absolute bottom-1.5 left-0 top-1.5 w-[2.5px] rounded-r bg-aurora-violet"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={cn(
                      'h-[17px] w-[17px] shrink-0 transition-colors',
                      isActive ? 'text-aurora-violet' : 'text-aurora-ink-muted group-hover:text-aurora-ink',
                    )}
                    strokeWidth={isActive ? 2.1 : 1.8}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          )

          if (collapsed) {
            return (
              <Tooltip key={item.to}>
                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            )
          }
          return linkEl
        })}
      </nav>

      {/* Bottom API Status & Profile */}
      <div className="mt-5 space-y-3 border-t border-[#EAE4F6]/80 pt-4">
        <div
          className={cn(
            'flex items-center rounded-2xl bg-[#F4F1FB]/85 text-[12.5px]',
            collapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-2.5',
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                checkingHealth
                  ? 'bg-aurora-amber animate-pulse'
                  : backendHealth?.online
                    ? 'bg-aurora-mint'
                    : 'bg-[#9E92B5]',
              )}
            />
            {!collapsed && (
              <span className="truncate font-medium text-aurora-ink-soft">
                {checkingHealth
                  ? 'Checking API…'
                  : backendHealth?.online
                    ? `API Online (${backendHealth.latencyMs ?? 0}ms)`
                    : 'API Offline'}
              </span>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => void refreshHealth()}
              disabled={checkingHealth}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-aurora-ink-soft transition-colors hover:bg-white hover:text-aurora-violet disabled:opacity-50"
              aria-label="Check Flask API status"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', checkingHealth && 'animate-spin')} />
            </button>
          )}
        </div>

        {isAuthenticated && user ? (
          collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  aria-label="Sign out"
                  className="flex h-10 w-full items-center justify-center rounded-2xl bg-white/70 text-aurora-ink-soft transition-colors hover:bg-aurora-rose-soft hover:text-[#9B2D47]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out ({user.fullName})</TooltipContent>
            </Tooltip>
          ) : (
            <div className="glass-subtle flex items-center justify-between gap-2 p-2.5">
              <Link
                to="/settings?tab=account"
                onClick={onNavigate}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-1 py-0.5 transition-colors hover:bg-white/60"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-aurora-violet-soft text-xs font-bold text-aurora-violet-deep">
                  {getInitials(user.fullName)}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[13px] font-semibold text-aurora-ink">
                    {user.fullName}
                  </p>
                  <p className="truncate text-[11.5px] text-aurora-ink-muted">{user.email}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-aurora-ink-soft transition-colors hover:bg-aurora-rose-soft hover:text-[#9B2D47]"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )
        ) : isDevPreview ? (
          collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => {
                    exitDevPreview()
                    navigate('/login')
                  }}
                  aria-label="Exit dev preview"
                  className="flex h-10 w-full items-center justify-center rounded-2xl bg-aurora-amber-soft text-[#8C5609] transition-colors hover:bg-[#fae7c2]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Exit Dev Preview</TooltipContent>
            </Tooltip>
          ) : (
            <div className="space-y-2 rounded-2xl border border-dashed border-aurora-amber/40 bg-aurora-amber-soft/65 p-3">
              <div className="leading-tight">
                <p className="text-[12.5px] font-semibold text-[#7A4A06]">Dev UI Preview</p>
                <p className="text-[11.5px] text-[#8C5609]">Not signed in</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 w-full text-[12px]"
                onClick={() => {
                  exitDevPreview()
                  navigate('/login')
                }}
              >
                Exit Preview
              </Button>
            </div>
          )
        ) : (
          !collapsed && (
            <p className="px-1 text-[12.5px] leading-relaxed text-aurora-ink-muted">
              Use the header buttons to sign in or create an account.
            </p>
          )
        )}
      </div>
    </div>
  )

  return (
    <TooltipProvider delayDuration={180}>
      <div className="relative min-h-screen w-full">
        <AuroraBackdrop />

        <div className="mx-auto flex min-h-screen w-full max-w-[1680px]">
          {/* Docked Architectural Left Sidebar (Desktop) */}
          <aside
            className={cn(
              'hidden shrink-0 border-r border-[#E4DFEF] bg-white/85 backdrop-blur-md transition-[width] duration-200 ease-out lg:block',
              sidebarCollapsed ? 'w-[68px]' : 'w-[244px]',
            )}
          >
            <div className="sticky top-0 flex h-screen flex-col p-3.5">
              {renderNav(sidebarCollapsed)}
            </div>
          </aside>

          {/* Main Content Column */}
          <div className="flex min-w-0 flex-1 flex-col">
            {/* Crisp Hairline Top Header */}
            <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E4DFEF] bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0 lg:hidden"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-[18px] w-[18px]" />
                </Button>
                <div className="min-w-0">
                  <h1 className="truncate text-lg font-bold tracking-tight text-aurora-ink sm:text-[20px]">
                    {pageMeta.title}
                  </h1>
                  <p className="hidden truncate text-[13.5px] text-aurora-ink-soft sm:block">
                    {pageMeta.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                {!isAuthenticated ? (
                  !isDevPreview && (
                    <>
                      <Link to="/login">
                        <Button variant="outline" size="sm" className="h-9 rounded-full px-4 text-[13px]">
                          Sign in
                        </Button>
                      </Link>
                      <Link to="/register" className="hidden sm:block">
                        <Button size="sm" className="h-9 rounded-full px-4 text-[13px] font-semibold">
                          Create account
                        </Button>
                      </Link>
                    </>
                  )
                ) : (
                  user && (
                    <div ref={profileRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setProfileMenuOpen((prev) => !prev)}
                        aria-expanded={profileMenuOpen}
                        aria-haspopup="menu"
                        aria-label="Open profile menu"
                        className="glass-pill inline-flex items-center gap-2 py-1 pl-1.5 pr-3 text-left transition-colors hover:bg-white aurora-focus"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-aurora-violet text-[11.5px] font-bold text-white">
                          {getInitials(user.fullName)}
                        </span>
                        <span className="hidden max-w-[140px] truncate text-[13px] font-semibold text-aurora-ink sm:inline">
                          {firstName || user.fullName}
                        </span>
                        <ChevronDown className="h-3.5 w-3.5 text-aurora-ink-soft" />
                      </button>

                      <AnimatePresence>
                        {profileMenuOpen && (
                          <motion.div
                            role="menu"
                            initial={{ opacity: 0, y: 6, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.98 }}
                            transition={{ duration: 0.16 }}
                            className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/95 bg-white/95 p-2 shadow-aurora-lg backdrop-blur-xl"
                          >
                            <div className="border-b border-[#EFEAF8] px-3 py-2.5">
                              <p className="truncate text-[13.5px] font-semibold text-aurora-ink">
                                {user.fullName}
                              </p>
                              <p className="truncate text-[12px] text-aurora-ink-muted">
                                {user.email}
                              </p>
                            </div>
                            <div className="space-y-0.5 py-1.5">
                              <Link
                                to="/settings?tab=account"
                                role="menuitem"
                                onClick={() => setProfileMenuOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] text-aurora-ink-soft transition-colors hover:bg-aurora-violet-soft/75 hover:text-aurora-violet-deep"
                              >
                                <UserCircle2 className="h-4 w-4" />
                                <span>Account Profile</span>
                              </Link>
                              <Link
                                to="/settings?tab=security"
                                role="menuitem"
                                onClick={() => setProfileMenuOpen(false)}
                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] text-aurora-ink-soft transition-colors hover:bg-aurora-violet-soft/75 hover:text-aurora-violet-deep"
                              >
                                <Shield className="h-4 w-4" />
                                <span>Security Settings</span>
                              </Link>
                            </div>
                            <div className="border-t border-[#EFEAF8] pt-1.5">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void handleLogout()}
                                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium text-[#9B2D47] transition-colors hover:bg-aurora-rose-soft"
                              >
                                <LogOut className="h-4 w-4" />
                                <span>Sign out</span>
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )
                )}
              </div>
            </header>

            {/* Page Content */}
            <main className="flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </main>

            <footer className="pb-3 pt-1 text-center text-[13px] text-aurora-ink-muted">
              IntentShield · Digital Consumer Protection Platform
            </footer>
          </div>
        </div>

        {/* Mobile / Tablet Floating Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-[#1e1836]/30 backdrop-blur-sm"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 320, damping: 30 }}
                className="fixed inset-y-3 left-3 flex w-[288px] max-w-[calc(100%-2.5rem)] flex-col rounded-3xl border border-white/95 bg-white/95 p-4 shadow-aurora-lg backdrop-blur-xl"
              >
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="absolute right-4 top-4 rounded-xl p-1.5 text-aurora-ink-soft hover:bg-aurora-violet-soft hover:text-aurora-ink"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
                {renderNav(false, () => setMobileMenuOpen(false))}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  )
}
