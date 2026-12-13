'use client'

import { useEffect, useRef } from "react"
import { ADSENSE_CONFIG } from "./config"

// Loads the Google AdSense script exactly once, only when ads are explicitly
// enabled by the website owner. Does not create any ad units by itself.
export function AdSenseScript() {
  const inserted = useRef(false)

  useEffect(() => {
    if (!ADSENSE_CONFIG.enabled || inserted.current) return
    if (typeof window === "undefined") return
    if (!ADSENSE_CONFIG.publisherId) return

    inserted.current = true
    const script = document.createElement("script")
    script.async = true
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CONFIG.publisherId}`
    script.setAttribute("data-ad-client", ADSENSE_CONFIG.publisherId)
    document.head.appendChild(script)

    return () => {
      // Keep the script loaded for the lifetime of the app; no cleanup needed.
    }
  }, [])

  return null
}
