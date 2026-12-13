'use client'

import { useEffect, useRef, useState } from "react"
import { ADSENSE_CONFIG, AD_SIZES } from "./config"

// A single AdSense ad placement. Disabled by default: renders nothing unless
// the owner has set enabled=true and configured a slot ID. Reserves a fixed
// box so the masonry layout does not shift when an ad loads.
interface AdPlacementProps {
  slot: keyof typeof ADSENSE_CONFIG["slots"]
  className?: string
}

export function AdPlacement({ slot, className }: AdPlacementProps) {
  const [loaded, setLoaded] = useState(false)
  const divRef = useRef<HTMLDivElement>(null)
  const size = AD_SIZES[slot] ?? ""

  useEffect(() => {
    if (!ADSENSE_CONFIG.enabled) return
    const slotId = ADSENSE_CONFIG.slots[slot]
    if (!slotId) return
    if (typeof window === "undefined" || !(window as any).adsbygoogle) return

    const el = divRef.current
    if (!el) return

    // Push the ad into this slot. `adsbygoogle` is defined by the AdSense
    // script loaded via AdSenseScript once enabled is true.
    ;(window as any).adsbygoogle = (window as any).adsbygoogle || []
    ;(window as any).adsbygoogle.push({
      google_ad_client: ADSENSE_CONFIG.publisherId,
      enable_page_level_ads: false,
      ad_slot: slotId,
      ad_format: "auto",
      container: el,
    })
    setLoaded(true)
  }, [slot])

  if (!ADSENSE_CONFIG.enabled) return null
  const slotId = ADSENSE_CONFIG.slots[slot]
  if (!slotId) return null

  return (
    <div
      ref={divRef}
      className={cn(
        "relative overflow-hidden bg-secondary rounded-md border border-border",
        className,
      )}
      style={{
        minHeight: "250px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Reserved placeholder; no ad content is shown unless enabled and configured. */}
      {loaded ? null : (
        <span className="text-[10px] text-muted-foreground">
          Ad placement reserved
        </span>
      )}
    </div>
  )
}

function cn(...inputs: unknown[]) {
  return inputs.filter(Boolean).join(" ")
}
