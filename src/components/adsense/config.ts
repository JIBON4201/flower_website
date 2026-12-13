// Centralized Google AdSense configuration.
// Nothing is active until the website owner fills in the exact publisher ID
// supplied by their approved AdSense account and sets `enabled` to true.
// Do not commit a real publisher ID here; the owner adds it after approval.

export interface AdSenseConfig {
  // Set to true only after the site is approved and the owner wants to serve ads.
  enabled: boolean
  // Publisher ID supplied by Google AdSense (e.g. "ca-pub-1234567890123456").
  // Left empty intentionally — do not insert a fake or placeholder value.
  publisherId: string
  // Whether to load the Google Consent Platform / IAB TCF CMP for EEA/UK/CH users.
  consentEnabled: boolean
  // Ad unit slot IDs supplied by AdSense after creating ad units.
  slots: {
    leaderboard?: string
    masonryAfterFirst?: string
    sidebar?: string
    detailAboveRelated?: string
  }
}

export const ADSENSE_CONFIG: AdSenseConfig = {
  enabled: true,
  publisherId: "ca-pub-9967218548609891",
  consentEnabled: true,
  slots: {
    leaderboard: "",
    masonryAfterFirst: "",
    sidebar: "",
    detailAboveRelated: "",
  },
}

// Responsive size mapping for AdSense ad units (data-ad-format / style).
export const AD_SIZES: Record<string, string> = {
  leaderboard: "970x90, 728x90, 320x50",
  masonryAfterFirst: "336x280, 300x250, 320x100",
  sidebar: "300x250, 300x600, 160x600",
  detailAboveRelated: "336x280, 300x250",
}
