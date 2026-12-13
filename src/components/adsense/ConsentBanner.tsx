// Consent-management integration point.
// This is intentionally a stub: it renders no banner and makes no compliance
// claims until the website owner integrates a real Google-certified CMP
// (IAB TCF for EEA/UK/CH). Do not display a fake consent banner here.
interface ConsentBannerProps {
  enabled?: boolean
}

export function ConsentBanner({ enabled = false }: ConsentBannerProps) {
  // No UI is rendered unless explicitly enabled and wired to a real CMP.
  if (!enabled) return null
  return null
}

export default ConsentBanner
