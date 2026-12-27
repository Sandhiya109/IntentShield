export type RiskLevel = 'low' | 'medium' | 'high'

export type PatternCategoryId =
  | 'fake_urgency'
  | 'false_scarcity'
  | 'hidden_costs'
  | 'forced_actions'
  | 'difficult_cancellation'
  | 'preselected_addons'

export type AnalysisModality = 'visual' | 'text'

export type DataSourceType = 'live_api' | 'demo'

export interface PatternDetection {
  id: string
  category: PatternCategoryId
  title: string
  severity: RiskLevel
  modality: AnalysisModality
  confidence?: number
  location: string
  evidence: string
  evidenceNote?: string
  whySuspicious: string
  saferAction: string
}

export interface ModalitySummary {
  modality: AnalysisModality
  score: number | null
  findingsCount: number
  summary: string
  signals: string[]
}

export interface ScanRecord {
  id: string
  url: string
  domain: string
  pageTitle?: string
  analyzedAt: string
  riskScore: number
  riskLevel: RiskLevel
  /** Separate model certainty (0-100) reported independently from riskScore when provided by backend. */
  detectionConfidence?: number | null
  summary: string
  categoriesDetected: PatternCategoryId[]
  detections: PatternDetection[]
  visualAnalysis: ModalitySummary
  textAnalysis: ModalitySummary
  recommendedActions: string[]
  source: DataSourceType
  hasScreenshot?: boolean
  screenshotName?: string
  disclaimer?: string
  durationMs?: number
}

export interface ScanOptions {
  visualInspection: boolean
  textInspection: boolean
  checkoutHeuristics: boolean
}

export type ScanMode = 'url_only' | 'screenshot_only' | 'combined'

export interface ScanRequestPayload {
  mode?: ScanMode
  url?: string
  screenshot?: File | null
  options: ScanOptions
}

export interface BackendHealthStatus {
  online: boolean
  baseUrl: string
  healthPath?: string
  checkedAt: string
  latencyMs?: number
  version?: string
  message: string
}

export interface AppPreferences {
  backendBaseUrl: string
  showDemoData: boolean
  autoExpandEvidence: boolean
  defaultOptions: ScanOptions
}

export interface DarkPatternDefinition {
  id: PatternCategoryId
  name: string
  shortName: string
  tagline: string
  description: string
  whyItWorks: string
  exampleText: string
  exampleContext: string
  detectionEvidence: string
  saferTip: string
  typicalModality: AnalysisModality | 'both'
  tone: 'violet' | 'amber' | 'rose' | 'mint'
}
