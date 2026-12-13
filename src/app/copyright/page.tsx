import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getSiteUrl } from "@/lib/supabase/urls"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { CopyrightComplaintForm } from "@/components/copyright-complaint-form"

export const metadata: Metadata = {
  title: "Copyright / DMCA Policy",
  description:
    "Visual Gallery copyright and DMCA policy: how to report copyright infringement and request removal of an image.",
  alternates: { canonical: `${getSiteUrl()}/copyright` },
  openGraph: {
    title: "Copyright / DMCA Policy",
    description:
      "Visual Gallery copyright and DMCA policy: how to report copyright infringement.",
    url: `${getSiteUrl()}/copyright`,
    siteName: "Visual Gallery",
    type: "website",
  },
  robots: "index, follow",
}

export const instant = false

export default async function Copyright() {
  const settings = await getSettings()
  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Copyright / DMCA Policy</h1>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Visual Gallery respects the intellectual property rights of others and
          complies with applicable copyright law, including the Digital
          Millennium Copyright Act (DMCA). If you believe that content on this
          site infringes your copyright, please submit a takedown notice using
          the form below.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">How to submit a copyright complaint</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Your complaint should identify the copyrighted work you believe is
          being infringed, the specific location (URL) of the allegedly
          infringing image on this site, and include your contact information
          and signature. Incomplete notices may not be processed.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">What happens after you submit</h2>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>Your complaint is received and logged for review by an administrator.</li>
          <li>If the affected image can be identified from your notice, it is immediately unpublished and flagged as disputed while the matter is reviewed.</li>
          <li>If the complaint is valid, the image remains removed. If it is rejected, the image stays unpublished until its rights are confirmed again by an administrator.</li>
          <li>We may contact you for additional information if needed.</li>
        </ul>

        <h2 className="text-xl font-bold mb-3 mt-8">Counter-notices</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          If you believe an image was removed in error, you may submit a
          counter-notice through the Contact page. We will review it and
          determine whether to restore the image.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">Submit a complaint</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Use the form below to submit a copyright takedown request. All fields
          marked with an asterisk are required.
        </p>
        <CopyrightComplaintForm />
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
