import type { DarkPatternDefinition, PatternCategoryId } from '@/types/scan'

export const DARK_PATTERNS: DarkPatternDefinition[] = [
  {
    id: 'fake_urgency',
    name: 'Fake Urgency',
    shortName: 'Urgency',
    tagline: 'Pressure-driven deadlines that rush consumer decisions',
    description:
      'Countdown timers, flashing expiry prompts, or vague “ending soon” banners that may pressure users into deciding before comparing options. Not every time-limited sale is deceptive—concern arises when urgency lacks verifiable terms.',
    whyItWorks:
      'Perceived time pressure narrows attention and triggers fear of missing out, making it harder to review pricing, return policies, or alternatives.',
    exampleText: '“Offer expires in 04:12! Book now before this rate disappears forever.”',
    exampleContext: 'Countdown banner without a stated offer end date, time zone, or published promotion terms.',
    detectionEvidence:
      'Short countdown phrasing paired with loss-aversion language, sticky timer elements, or repeated high-emphasis visual alerts.',
    saferTip:
      'Check the written promotion terms and end date before deciding, take a moment to compare total prices across trusted sellers, and treat unspecified timers cautiously.',
    typicalModality: 'both',
    tone: 'rose',
  },
  {
    id: 'false_scarcity',
    name: 'False Scarcity',
    shortName: 'Scarcity',
    tagline: 'Unverified low-stock or live-demand claims',
    description:
      'Messages stating that only one item remains or many shoppers are viewing the same listing. Genuine low-stock alerts help buyers, whereas unverified claims can create unnecessary urgency.',
    whyItWorks:
      'When an item appears nearly sold out, consumers often perceive higher value and commit more quickly than they otherwise would.',
    exampleText: '“Only 1 left at ₹2,499 — 19 people are viewing this right now!”',
    exampleContext: 'Demand counter lacking a timestamp, inventory source, or seller-level confirmation.',
    detectionEvidence:
      'Low-inventory phrases (“only X left”, “selling fast”) combined with unverified concurrent-viewer or recent-purchase notifications.',
    saferTip:
      'Compare stock availability across multiple retailers or directly with the brand, and avoid treating unverified viewer counters as proof of sell-out risk.',
    typicalModality: 'both',
    tone: 'amber',
  },
  {
    id: 'hidden_costs',
    name: 'Hidden Costs',
    shortName: 'Hidden Costs',
    tagline: 'Mandatory fees disclosed late in checkout',
    description:
      'Required convenience, platform, facility, or handling fees omitted from the headline price and introduced only at the final payment step. Transparent taxes or optional upgrades disclosed upfront are not deceptive.',
    whyItWorks:
      'Once buyers invest time entering details, sunk-cost bias makes them less likely to walk away even when the final total rises noticeably.',
    exampleText: 'Headline: ₹1,999/night → Final step: +₹450 “Convenience & Facility Fee” + ₹149 handling.',
    exampleContext: 'Mandatory charges collapsed behind a small info icon next to the grand total.',
    detectionEvidence:
      'Price delta between early listing text and final summary, plus late-appearing mandatory fee line items rendered in lower-emphasis styling.',
    saferTip:
      'Compare the final all-in payable amount (including delivery, platform fees, and taxes) across providers before entering payment details.',
    typicalModality: 'both',
    tone: 'rose',
  },
  {
    id: 'forced_actions',
    name: 'Forced Actions',
    shortName: 'Forced Actions',
    tagline: 'Unnecessary barriers to complete a simple task',
    description:
      'Requiring unrelated steps—such as account creation, marketing consent, or app downloads—just to view pricing, shipping estimates, or basic product details. Standard login for saved accounts or legal consent is expected.',
    whyItWorks:
      'Users focused on completing a quick task often comply with extra data sharing simply to dismiss an obstructing gate.',
    exampleText: '“Sign up & enable promotional alerts to unlock delivery fees for ₹499 orders.”',
    exampleContext: 'Full-screen overlay obstructing page content with a low-contrast dismiss control.',
    detectionEvidence:
      'Modal gates blocking core content, disabled progression controls tied to marketing opt-ins, or visually subdued “skip / guest” options.',
    saferTip:
      'Look for guest checkout or dismiss controls, and decline optional promotional permissions if they are unrelated to your purchase.',
    typicalModality: 'both',
    tone: 'violet',
  },
  {
    id: 'difficult_cancellation',
    name: 'Difficult Cancellation',
    shortName: 'Cancellation',
    tagline: 'Simple sign-up paired with friction-heavy exit flows',
    description:
      'Asymmetric subscription journeys where joining takes one click, while canceling requires buried menus, extra confirmation steps, restricted phone hours, or guilt-inducing copy (confirmshaming).',
    whyItWorks:
      'Extra effort and emotional framing tire users out, increasing the chance they delay canceling and pay for another billing cycle.',
    exampleText: '“To cancel your ₹799/month plan, call Mon–Fri 10–5.” / “No thanks, I prefer losing benefits.”',
    exampleContext: 'Bold primary retention button placed above a small, low-contrast cancellation link.',
    detectionEvidence:
      'Asymmetric button prominence (size/contrast), buried cancellation links, multi-step exit surveys, or emotionally framed decline text.',
    saferTip:
      'Read cancellation steps and renewal dates before starting a free trial, set a reminder ahead of renewal, and save confirmation receipts.',
    typicalModality: 'both',
    tone: 'violet',
  },
  {
    id: 'preselected_addons',
    name: 'Preselected Add-ons',
    shortName: 'Add-ons',
    tagline: 'Optional paid extras checked by default',
    description:
      'Optional warranties, protection plans, donations, or recurring add-ons enabled automatically during checkout rather than chosen actively by the buyer.',
    whyItWorks:
      'Default bias causes busy shoppers to skim past pre-checked boxes, assuming they are required or standard parts of the order.',
    exampleText: '☑ Add Extended Protection Plan (₹299) — pre-checked before order review.',
    exampleContext: 'Pre-selected optional checkbox placed inside the main shipping or payment summary box.',
    detectionEvidence:
      'Checked input state or pre-highlighted paid bundle card alongside muted “no thanks / remove” labels.',
    saferTip:
      'Review every line item and checkbox right before paying to confirm you intentionally selected each charge.',
    typicalModality: 'visual',
    tone: 'amber',
  },
]

export const DARK_PATTERN_MAP: Record<PatternCategoryId, DarkPatternDefinition> = DARK_PATTERNS.reduce(
  (acc, item) => {
    acc[item.id] = item
    return acc
  },
  {} as Record<PatternCategoryId, DarkPatternDefinition>,
)

export function getPatternDefinition(id: PatternCategoryId): DarkPatternDefinition {
  return DARK_PATTERN_MAP[id]
}
