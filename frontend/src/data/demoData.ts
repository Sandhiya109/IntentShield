import type { PatternCategoryId, ScanRecord } from '@/types/scan'

/**
 * ILLUSTRATIVE DEMO DATA ONLY.
 * These records exist solely to demonstrate IntentShield's interface, charts,
 * and explainable report format before the live Flask backend is connected.
 * They are NEVER returned as the result of a user-submitted scan.
 */
export const DEMO_SCANS: ScanRecord[] = [
  {
    id: 'demo-stayhaven-booking',
    url: 'https://demo-stayhaven.example/checkout/room-412',
    domain: 'demo-stayhaven.example',
    pageTitle: 'Deluxe City Suite — Checkout (Illustrative Example)',
    analyzedAt: '2026-12-26T09:42:00.000Z',
    riskScore: 81,
    riskLevel: 'high',
    summary:
      'Illustrative high-risk checkout combining artificial urgency, unverified scarcity prompts, undisclosed fees revealed late in the funnel, and a preselected protection add-on.',
    categoriesDetected: ['fake_urgency', 'false_scarcity', 'hidden_costs', 'preselected_addons'],
    hasScreenshot: true,
    screenshotName: 'sample-hotel-checkout.png',
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 79,
      findingsCount: 2,
      summary:
        'Visual layout places high-saturation urgency cues directly above the primary booking CTA while minimizing optional add-on toggles and fee disclosures.',
      signals: [
        'Pre-checked optional insurance card styled inside the main shipping/guest summary block.',
        'Collapsed fee breakdown tooltip rendered in low-contrast 11px text beside the grand total.',
        'High-emphasis primary button paired with persistent sticky timer header.',
      ],
    },
    textAnalysis: {
      modality: 'text',
      score: 83,
      findingsCount: 2,
      summary:
        'Page copy relies on countdown phrasing and unverifiable social-proof demand indicators designed to accelerate checkout completion.',
      signals: [
        'Countdown timer headline uses loss-aversion phrasing ("lose this rate forever").',
        'Scarcity badge claims concurrent viewer activity without a timestamp or inventory reference.',
      ],
    },
    detections: [
      {
        id: 'det-101',
        category: 'fake_urgency',
        title: 'Repeating Checkout Countdown Timer',
        severity: 'high',
        modality: 'text',
        confidence: 94,
        location: 'Top sticky banner above booking form',
        evidence: '“Price hold expires in 03:48 — complete payment now or lose this exclusive rate!”',
        evidenceNote: 'Illustrative copy pattern commonly seen in pressure-driven booking funnels.',
        whySuspicious:
          'Artificial countdowns shorten the user’s decision window, discouraging price comparison and careful review of cancellation rules.',
        saferAction:
          'Pause before paying, reload the listing in a separate session, and check whether the quoted price remains unchanged.',
      },
      {
        id: 'det-102',
        category: 'false_scarcity',
        title: 'Unverified Low-Stock & Viewer Alert',
        severity: 'medium',
        modality: 'text',
        confidence: 86,
        location: 'Inline callout next to room thumbnail',
        evidence: '“Only 1 room left! 17 travelers are looking at this property right now.”',
        evidenceNote: 'Illustrative scarcity prompt lacking verifiable inventory metadata.',
        whySuspicious:
          'Without a real-time inventory source, concurrent-viewer badges exploit perceived competition to push rushed commitments.',
        saferAction:
          'Cross-check availability directly with the property or compare across two independent platforms.',
      },
      {
        id: 'det-103',
        category: 'hidden_costs',
        title: 'Late-Stage Mandatory Service & Facility Fees',
        severity: 'high',
        modality: 'visual',
        confidence: 91,
        location: 'Payment summary panel (collapsed sub-line)',
        evidence: 'Headline rate ₹3,499/night expands to ₹4,748 total after “Platform & Facility Fee (+₹1,249)”.',
        evidenceNote: 'Illustrative drip-pricing layout where mandatory charges appear only at step 3.',
        whySuspicious:
          'Withholding mandatory charges until the final step distorts initial price comparisons and relies on sunk-cost commitment.',
        saferAction:
          'Compare final all-in totals across providers before entering payment details.',
      },
      {
        id: 'det-104',
        category: 'preselected_addons',
        title: 'Pre-Checked Trip Protection Add-On',
        severity: 'medium',
        modality: 'visual',
        confidence: 89,
        location: 'Extras section beneath guest contact form',
        evidence: '☑ “Flexible Refund Shield (+₹349)” enabled by default without prior user selection.',
        evidenceNote: 'Illustrative default-selection checkbox inside a required-looking box.',
        whySuspicious:
          'Defaulting paid extras to ON takes advantage of users who skim quickly through checkout assuming boxes are mandatory.',
        saferAction:
          'Review every line item and uncheck optional protections unless you intentionally need the coverage.',
      },
    ],
    recommendedActions: [
      'Compare the final all-in total (₹4,748) against the property’s direct booking page before paying.',
      'Uncheck optional add-on protection unless you have read its exact claim exclusions.',
      'Take a screenshot of the cancellation deadline and itemized total for your records.',
      'Do not rely on countdown banners as proof that a fare is genuinely expiring.',
    ],
  },
  {
    id: 'demo-cloudnote-sub',
    url: 'https://demo-cloudnote.example/account/billing',
    domain: 'demo-cloudnote.example',
    pageTitle: 'Manage Subscription — Plan Settings (Illustrative Example)',
    analyzedAt: '2026-12-25T16:18:00.000Z',
    riskScore: 54,
    riskLevel: 'medium',
    summary:
      'Illustrative medium-risk subscription flow demonstrating asymmetric cancellation friction and an obstructing promotional modal.',
    categoriesDetected: ['difficult_cancellation', 'forced_actions'],
    hasScreenshot: true,
    screenshotName: 'sample-billing-modal.png',
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 58,
      findingsCount: 2,
      summary:
        'Visual hierarchy strongly favors plan retention actions while obscuring downgrade and cancellation links behind muted styling.',
      signals: [
        'Primary “Keep My Benefits” button is high-contrast and 3× larger than the cancellation text link.',
        'Account-settings overlay requires interacting with a feedback prompt before revealing the final step.',
      ],
    },
    textAnalysis: {
      modality: 'text',
      score: 49,
      findingsCount: 0,
      summary:
        'Subscription copy is mostly neutral, though mild emotional framing appears inside the retention dialog.',
      signals: [
        'Retention copy highlights potential loss of workspace history without clarifying read-only archive access.',
      ],
    },
    detections: [
      {
        id: 'det-201',
        category: 'difficult_cancellation',
        title: 'Buried Cancellation Path & Asymmetric Hierarchy',
        severity: 'medium',
        modality: 'visual',
        confidence: 88,
        location: 'Billing settings footer → secondary modal',
        evidence: '“Continue to cancel” styled as low-contrast muted link beneath prominent “Keep Plan” button.',
        evidenceNote: 'Illustrative visual asymmetry pattern.',
        whySuspicious:
          'Making upgrades effortless while adding extra clicks and disguised cancel buttons exploits user fatigue to preserve recurring billing.',
        saferAction:
          'Follow through to the final confirmation screen and retain the cancellation receipt email.',
      },
      {
        id: 'det-202',
        category: 'forced_actions',
        title: 'Mandatory Exit Survey Before Unsubscribing',
        severity: 'medium',
        modality: 'visual',
        confidence: 82,
        location: 'Step 2 cancellation dialog',
        evidence: 'Primary “Confirm Cancellation” control disabled until a reason option is selected.',
        evidenceNote: 'Illustrative unnecessary gating interaction.',
        whySuspicious:
          'Requiring non-essential feedback before ending a paid service adds unnecessary friction to exercising consumer choice.',
        saferAction:
          'Select a generic option if required, confirm no active renewal remains, and check your next statement.',
      },
    ],
    recommendedActions: [
      'Save a screenshot or email confirming the exact end date of your billing cycle.',
      'Check payment method settings or bank recurring mandates after canceling.',
      'Note cancellation notice windows ahead of any future annual renewals.',
    ],
  },
  {
    id: 'demo-lumena-shop',
    url: 'https://demo-lumenagoods.example/cart',
    domain: 'demo-lumenagoods.example',
    pageTitle: 'Shopping Cart — Transparent Pricing (Illustrative Example)',
    analyzedAt: '2026-12-24T11:05:00.000Z',
    riskScore: 14,
    riskLevel: 'low',
    summary:
      'Illustrative low-risk e-commerce cart showing upfront shipping estimates, optional unchecked extras, and straightforward guest checkout.',
    categoriesDetected: [],
    hasScreenshot: false,
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 12,
      findingsCount: 0,
      summary:
        'Balanced button hierarchy, legible tax/shipping lines, and no pre-checked add-ons or obstructing overlays detected in this sample layout.',
      signals: [
        'Guest checkout and account sign-in share equal visual weight.',
        'Optional gift wrap checkbox is unchecked by default.',
      ],
    },
    textAnalysis: {
      modality: 'text',
      score: 16,
      findingsCount: 0,
      summary:
        'Informational copy avoids artificial countdowns, guilt-based prompts, or ambiguous renewal terms.',
      signals: [
        'Clear return window (“30-day free returns”) presented in plain text next to total.',
      ],
    },
    detections: [],
    recommendedActions: [
      'Still confirm the final merchant URL and HTTPS certificate before entering card details.',
      'Retain your order confirmation email for return-window tracking.',
    ],
  },
  {
    id: 'demo-fastflight-air',
    url: 'https://demo-fastflight.example/fares/select-extras',
    domain: 'demo-fastflight.example',
    pageTitle: 'Fare Extras & Seat Selection (Illustrative Example)',
    analyzedAt: '2026-12-23T19:20:00.000Z',
    riskScore: 72,
    riskLevel: 'high',
    summary:
      'Illustrative high-risk fare selection screen combining preselected baggage/insurance extras, hidden card-processing fees, and scarcity prompts.',
    categoriesDetected: ['preselected_addons', 'hidden_costs', 'false_scarcity'],
    hasScreenshot: true,
    screenshotName: 'sample-fare-extras.png',
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 76,
      findingsCount: 2,
      summary:
        'Optional bundle cards appear pre-selected and share the same surface treatment as mandatory flight details.',
      signals: [
        'Pre-selected seat & luggage package raises headline price by 38%.',
        '“Continue without extras” link rendered in faint grey outside the primary button group.',
      ],
    },
    textAnalysis: {
      modality: 'text',
      score: 68,
      findingsCount: 1,
      summary:
        'Scarcity wording suggests imminent price increases without showing historical pricing evidence.',
      signals: ['“Only 2 seats left at this fare” placed above every fare tier card.'],
    },
    detections: [
      {
        id: 'det-401',
        category: 'preselected_addons',
        title: 'Bundled Seat & Baggage Pre-Selection',
        severity: 'high',
        modality: 'visual',
        confidence: 92,
        location: 'Step 2 fare customization grid',
        evidence: '☑ “Comfort Bundle (+₹899)” selected automatically across outbound and return legs.',
        evidenceNote: 'Illustrative opt-out add-on bundling.',
        whySuspicious:
          'Silently bundling paid extras inflates the final fare unless the traveler manually navigates to opt out.',
        saferAction:
          'Switch to the base fare explicitly and add only the specific baggage or seating options you need.',
      },
      {
        id: 'det-402',
        category: 'hidden_costs',
        title: 'Undisclosed Payment Processing Fee',
        severity: 'medium',
        modality: 'visual',
        confidence: 85,
        location: 'Final card entry screen footer',
        evidence: '“Electronic payment convenience fee (+₹249)” added after passenger info submission.',
        evidenceNote: 'Illustrative late-stage fee addition.',
        whySuspicious:
          'Late fees distort initial airline comparisons and leave shoppers feeling committed after entering traveler details.',
        saferAction:
          'Verify whether an alternative fee-free payment method is accepted before completing purchase.',
      },
      {
        id: 'det-403',
        category: 'false_scarcity',
        title: 'Persistent Low-Seat Warning Across Tiers',
        severity: 'medium',
        modality: 'text',
        confidence: 81,
        location: 'Fare tier pill badges',
        evidence: '“Only 2 seats left at this fare — book soon to avoid higher prices.”',
        evidenceNote: 'Illustrative scarcity messaging lacking fare-class transparency.',
        whySuspicious:
          'Generic scarcity warnings create urgency without letting travelers confirm real aircraft seat availability.',
        saferAction:
          'Inspect the airline’s seat map directly and compare alternative dates or carriers.',
      },
    ],
    recommendedActions: [
      'Inspect both outbound and return segments separately for pre-checked extras.',
      'Compare base + baggage total directly with competing airlines.',
      'Verify refund/change terms before confirming the payment step.',
    ],
  },
  {
    id: 'demo-newsdaily-pass',
    url: 'https://demo-newsdaily.example/subscribe/trial',
    domain: 'demo-newsdaily.example',
    pageTitle: 'Digital Trial Offer (Illustrative Example)',
    analyzedAt: '2026-12-22T08:15:00.000Z',
    riskScore: 43,
    riskLevel: 'medium',
    summary:
      'Illustrative medium-risk trial signup using a forced-action article gate and subtle urgency framing around trial pricing.',
    categoriesDetected: ['forced_actions', 'fake_urgency'],
    hasScreenshot: false,
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 40,
      findingsCount: 1,
      summary:
        'Full-screen subscription overlay restricts access to article content and hides the dismiss link behind a delayed fade-in.',
      signals: ['Centered modal dims 100% of page content with minimal close control contrast.'],
    },
    textAnalysis: {
      modality: 'text',
      score: 46,
      findingsCount: 1,
      summary:
        'Introductory trial rate is highlighted prominently while the post-trial auto-renewal rate appears in fine print.',
      signals: ['Promotional copy urges same-day signup without indicating standard renewal dates.'],
    },
    detections: [
      {
        id: 'det-501',
        category: 'forced_actions',
        title: 'Obstructing Account & Newsletter Gate',
        severity: 'medium',
        modality: 'visual',
        confidence: 80,
        location: 'Full-viewport overlay on arrival',
        evidence: '“Register & subscribe to marketing digests to continue reading.”',
        evidenceNote: 'Illustrative forced-registration modal.',
        whySuspicious:
          'Bundling unrelated marketing consent with content access pressures users into giving up personal data unnecessarily.',
        saferAction:
          'Check for optional email toggles or decide whether the subscription terms justify sharing your contact details.',
      },
      {
        id: 'det-502',
        category: 'fake_urgency',
        title: 'Vague Limited-Time Trial Deadline',
        severity: 'low',
        modality: 'text',
        confidence: 74,
        location: 'Modal sub-headline',
        evidence: '“Flash Reader Offer — ends tonight!” (no specific time zone or expiration date).',
        evidenceNote: 'Illustrative vague deadline copy.',
        whySuspicious:
          'Open-ended “ends tonight” prompts simulate deadline pressure without providing verifiable end conditions.',
        saferAction:
          'Note the regular post-trial price and set a calendar reminder before any trial converts.',
      },
    ],
    recommendedActions: [
      'Record the renewal price and date before starting a free or discounted trial.',
      'Disable optional marketing emails during signup if you do not want promotional alerts.',
    ],
  },
  {
    id: 'demo-civicdocs-portal',
    url: 'https://demo-civicdocs.example/guides/consumer-rights',
    domain: 'demo-civicdocs.example',
    pageTitle: 'Consumer Rights Guide (Illustrative Example)',
    analyzedAt: '2026-12-20T14:50:00.000Z',
    riskScore: 9,
    riskLevel: 'low',
    summary:
      'Illustrative clean informational portal with accessible navigation, plain-language copy, and no manipulative design patterns observed.',
    categoriesDetected: [],
    hasScreenshot: false,
    source: 'demo',
    disclaimer:
      'Illustrative demo report using a fictional example domain (.example). Not generated from a live website scan.',
    visualAnalysis: {
      modality: 'visual',
      score: 8,
      findingsCount: 0,
      summary: 'High-contrast typography, clear layout hierarchy, and zero intrusive popups or deceptive defaults.',
      signals: ['Clean navigation with no modal gates or disguised controls.'],
    },
    textAnalysis: {
      modality: 'text',
      score: 10,
      findingsCount: 0,
      summary: 'Objective consumer guidance free from urgency or scarcity language.',
      signals: ['Clear plain-language policy links available directly in header and footer.'],
    },
    detections: [],
    recommendedActions: ['No dark-pattern warnings found in this illustrative sample.'],
  },
]

export const DEMO_TREND_SERIES = [
  { day: 'Dec 20', high: 1, medium: 2, low: 3 },
  { day: 'Dec 21', high: 2, medium: 2, low: 2 },
  { day: 'Dec 22', high: 1, medium: 3, low: 4 },
  { day: 'Dec 23', high: 3, medium: 2, low: 2 },
  { day: 'Dec 24', high: 2, medium: 1, low: 5 },
  { day: 'Dec 25', high: 2, medium: 3, low: 3 },
  { day: 'Dec 26', high: 3, medium: 2, low: 4 },
]

export function getDemoCategoryCounts(): Record<PatternCategoryId, number> {
  const counts: Record<PatternCategoryId, number> = {
    fake_urgency: 0,
    false_scarcity: 0,
    hidden_costs: 0,
    forced_actions: 0,
    difficult_cancellation: 0,
    preselected_addons: 0,
  }
  for (const scan of DEMO_SCANS) {
    for (const det of scan.detections) {
      counts[det.category] += 1
    }
  }
  return counts
}
