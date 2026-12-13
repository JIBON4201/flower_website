import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getSiteUrl } from "@/lib/supabase/urls"
import { getPublishedImages } from "@/lib/actions/images"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HomeFeed } from "@/components/gallery/home-feed"
import { AdPlacement } from "@/components/adsense/AdPlacement"

export const metadata: Metadata = {
  title: "Visual Gallery",
  description: "Browse the public image gallery.",
  openGraph: {
    title: "Visual Gallery",
    type: "website",
    url: getSiteUrl(),
    siteName: "Visual Gallery",
  },
}

export const instant = false

export default async function Home() {
  const [settings, result] = await Promise.all([
    getSettings(),
    getPublishedImages({ limit: 24 }),
  ])

  return (
    <div className="flex flex-col h-full">
      <Header
        siteName={settings?.site_name ?? "Visual Gallery"}
        logoUrl={getLogoUrl(settings)}
      />
      <main className="flex-1 w-full px-4 md:px-8 py-6">
        <h1 className="text-2xl font-bold tracking-tight mb-6">
          {settings?.site_name ?? "Visual Gallery"}
        </h1>
        {/* Reserved leaderboard ad slot. Disabled until the owner enables AdSense. */}
        <AdPlacement slot="leaderboard" className="my-6 mx-auto max-w-[970px]" />
        <HomeFeed
          initialImages={result.data}
          initialNextCursor={result.nextCursor}
        />
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
