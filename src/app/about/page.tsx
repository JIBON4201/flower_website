import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { getSiteUrl } from "@/lib/supabase/urls"

export const metadata: Metadata = {
  title: "About",
  description:
    "Visual Gallery is a public image gallery for discovering and downloading photography. Learn about our purpose, how images are shared, and what visitors can do here.",
  alternates: { canonical: `${getSiteUrl()}/about` },
  openGraph: {
    title: "About Visual Gallery",
    description:
      "Visual Gallery is a public image gallery for discovering and downloading photography.",
    url: `${getSiteUrl()}/about`,
    siteName: "Visual Gallery",
    type: "website",
  },
  robots: "index, follow",
}

export const instant = false

export default async function About() {
  const settings = await getSettings()
  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h1 className="text-3xl font-bold tracking-tight mb-6">About Visual Gallery</h1>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Visual Gallery is a public image gallery dedicated to discovering and
          downloading photography. It is designed as a simple browsing
          experience where anyone can explore published images without
          creating an account.
        </p>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Images are selected and uploaded by the site administrator. Every
          image is stored at its original resolution and remains available for
          download exactly as uploaded. Separate, losslessly encoded display
          variants are generated for fast gallery browsing, while the original
          file is preserved for full-resolution viewing and download. Each image
          detail page shows its title, description, format, size, and — where
          recorded — its source, creator, and license information, so you can
          check how an image may be used before downloading it.
        </p>
        <h2 className="text-xl font-bold mb-3 mt-8">What you can do here</h2>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>Browse the public image gallery without registering.</li>
          <li>View individual image detail pages with title, description, and metadata.</li>
          <li>Download the original image file uploaded by the contributor.</li>
          <li>Navigate by category, tag, or search within the gallery.</li>
        </ul>
        <h2 className="text-xl font-bold mb-3 mt-8">Who manages the gallery</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Image uploads and gallery administration are handled by an authorized
          administrator through the admin panel. Public visitors cannot upload
          images directly. If you have questions about a specific image, its
          source, or its license, use the{" "}
          <a href="/contact" className="underline underline-offset-4 hover:text-foreground transition-colors">Contact page</a>.
        </p>
        <h2 className="text-xl font-bold mb-3 mt-8">Copyright and image rights</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We take copyright seriously. Images are published only after their
          usage rights are recorded by an administrator — source, creator,
          license, and permitted use. Downloading an image does not by itself
          grant a license; always check the rights information on the image
          page. If you believe an image here infringes your copyright, see our{" "}
          <a href="/copyright" className="underline underline-offset-4 hover:text-foreground transition-colors">Copyright / DMCA policy</a>{" "}
          for the takedown process: the image is unpublished while a valid
          complaint is reviewed.
        </p>
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
