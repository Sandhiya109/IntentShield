import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from '@/context/AuthContext'
import { AppProvider } from '@/context/AppContext'
import { AppShell } from '@/components/layout/AppShell'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { PublicOnlyRoute } from '@/components/auth/PublicOnlyRoute'
import { OverviewPage } from '@/pages/OverviewPage'
import { ScannerPage } from '@/pages/ScannerPage'
import { ResultsPage } from '@/pages/ResultsPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { HowItWorksPage } from '@/pages/HowItWorksPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from '@/pages/auth/VerifyEmailPage'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              {/* Public-only authentication pages */}
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <PublicOnlyRoute>
                    <RegisterPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PublicOnlyRoute>
                    <ForgotPasswordPage />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              {/* Publicly viewable educational guide */}
              <Route
                path="/how-it-works"
                element={
                  <AppShell>
                    <HowItWorksPage />
                  </AppShell>
                }
              />

              {/* Dashboard routes (/dashboard explicit route + / alias) */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <AppShell>
                      <OverviewPage />
                    </AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <Navigate to="/dashboard" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/scanner"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <AppShell>
                      <ScannerPage />
                    </AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/results"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <Navigate to="/results/demo-stayhaven-booking" replace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/results/:scanId"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <AppShell>
                      <ResultsPage />
                    </AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/history"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <AppShell>
                      <HistoryPage />
                    </AppShell>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute allowDirectDevPreview>
                    <AppShell>
                      <SettingsPage />
                    </AppShell>
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  )
}

export default App
