import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getSiteUrl } from "@/lib/supabase/urls"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ContactForm } from "@/components/contact-form"

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Visual Gallery. Questions, feedback, or inquiries about images and licensing can be sent through our contact form.",
  alternates: { canonical: `${getSiteUrl()}/contact` },
  openGraph: {
    title: "Contact Visual Gallery",
    description:
      "Get in touch with Visual Gallery through our contact form.",
    url: `${getSiteUrl()}/contact`,
    siteName: "Visual Gallery",
    type: "website",
  },
  robots: "index, follow",
}

export const instant = false

export default async function Contact() {
  const settings = await getSettings()
  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Contact</h1>
        <p className="leading-relaxed text-muted-foreground mb-6">
          Have a question about an image, a licensing inquiry, or feedback about
          the gallery? Use the form below and we will get back to you.
        </p>
        <ContactForm />
        <div className="mt-10 border-t pt-6">
          <h2 className="text-xl font-bold mb-3">Other ways to reach us</h2>
          <p className="leading-relaxed text-muted-foreground mb-4">
            Gallery administration and image uploads are managed by the
            authorized administrator through the admin panel. Public visitors
            cannot upload images directly.
          </p>
          <p className="leading-relaxed text-muted-foreground">
            If you believe an image on this site infringes your copyright, see
            our <a href="/copyright" className="hover:text-foreground transition-colors">Copyright / DMCA policy</a>.
          </p>
        </div>
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
