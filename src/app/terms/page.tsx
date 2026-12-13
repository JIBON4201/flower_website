import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getSiteUrl } from "@/lib/supabase/urls"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Visual Gallery terms and conditions governing use of the image gallery, downloads, and user conduct.",
  alternates: { canonical: `${getSiteUrl()}/terms` },
  openGraph: {
    title: "Terms and Conditions",
    description:
      "Visual Gallery terms and conditions governing use of the image gallery.",
    url: `${getSiteUrl()}/terms`,
    siteName: "Visual Gallery",
    type: "website",
  },
  robots: "index, follow",
}

export const instant = false

export default async function Terms() {
  const settings = await getSettings()
  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Terms and Conditions</h1>
        <p className="text-muted-foreground mb-2">
          Effective date: December 13, 2026. These terms govern your use of Visual
          Gallery ("the site", "we", "our"), a public image gallery for
          discovering and downloading photography. By accessing or using the
          site, you agree to these terms.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">1. Use of the gallery</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          You may browse the gallery and view published images without creating
          an account. Image uploads are restricted to the authorized
          administrator. You must not attempt to circumvent access controls,
          scrape the site automatically, or interfere with its operation.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">2. Image downloads and usage</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Original image files are made available for download as uploaded by
          the contributor. Downloading an image does not transfer ownership or
          grant you a license to use the image beyond what the applicable image
          license permits. You are solely responsible for complying with any
          copyright, license, or usage terms associated with an image. Check the
          image detail page for source, license, and usage-permission
          information where provided.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">3. Copyright and takedowns</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We respect copyright and respond to valid takedown notices. If you
          believe an image on this site infringes your copyright, please submit
          a complaint through our{" "}
          <a href="/copyright" className="underline underline-offset-4 hover:text-foreground transition-colors">Copyright / DMCA policy</a>.
          Images subject to an unresolved complaint may be unpublished or
          removed.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">4. User conduct</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          You agree not to:
        </p>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>Upload or submit unlawful, harmful, or infringing content.</li>
          <li>Use the contact form to send spam or misleading messages.</li>
          <li>Attempt to access admin areas or data without authorization.</li>
          <li>Interfere with or overload the site's servers or network.</li>
        </ul>

        <h2 className="text-xl font-bold mb-3 mt-8">5. Disclaimers</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          The site and its content are provided "as is" without warranties of
          any kind. We do not guarantee that every image is free of copyright
          claims, nor do we guarantee the accuracy of image descriptions,
          sources, or license information provided by contributors.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">6. Limitation of liability</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          To the fullest extent permitted by law, Visual Gallery and its
          operator are not liable for any indirect, incidental, or consequential
          damages arising from your use of the site or any downloaded image.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">7. Changes to these terms</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We may update these terms from time to time. The effective date will
          be revised when changes are made. Your continued use of the site after
          changes indicates acceptance of the updated terms.
        </p>

        <p className="leading-relaxed text-muted-foreground mt-8">
          Questions about these terms? Visit the{" "}
          <a href="/contact" className="hover:text-foreground transition-colors">
            Contact
          </a>
          page.
        </p>
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
