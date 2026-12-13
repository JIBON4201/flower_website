import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { AdSenseScript } from "@/components/adsense/AdSenseScript"
import { ConsentBanner } from "@/components/adsense/ConsentBanner"
import { ADSENSE_CONFIG } from "@/components/adsense/config"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: {
    template: "%s | Visual Gallery",
    default: "Visual Gallery",
  },
  description:
    "A public image gallery for discovering and downloading photography. Browse published images, view detail pages, and download originals.",
  openGraph: {
    siteName: "Visual Gallery",
    type: "website",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="google-adsense-account" content="ca-pub-9967218548609891" />
        <meta name="p:domain_verify" content="03d385283f0d94a05a94694901e4692e" />
        {/* AdSense script is referenced here conceptually; the client component below injects it once enabled. */}
      </head>
      <body className="min-h-full flex flex-col antialiased">
        {/* AdSense script loads only when explicitly enabled by the site owner. */}
        {ADSENSE_CONFIG.enabled && <AdSenseScript />}
        {/* Consent-management integration point (configurable, renders nothing by default). */}
        <ConsentBanner enabled={ADSENSE_CONFIG.consentEnabled} />
        {children}
      </body>
    </html>
  )
}
