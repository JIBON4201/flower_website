import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getSiteUrl } from "@/lib/supabase/urls"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Visual Gallery privacy policy: what information we collect, how we use cookies and advertising, and your privacy rights.",
  alternates: { canonical: `${getSiteUrl()}/privacy` },
  openGraph: {
    title: "Privacy Policy",
    description:
      "Visual Gallery privacy policy: what information we collect, how we use cookies and advertising, and your privacy rights.",
    url: `${getSiteUrl()}/privacy`,
    siteName: "Visual Gallery",
    type: "website",
  },
  robots: "index, follow",
}

export const instant = false

export default async function Privacy() {
  const settings = await getSettings()
  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 md:px-8 py-12">
        <h1 className="text-3xl font-bold tracking-tight mb-6">Privacy Policy</h1>
        <p className="text-muted-foreground mb-2">
          Effective date: December 13, 2026. This policy describes how Visual
          Gallery ("we", "our", "the site") collects, uses, and protects
          information when you visit our image gallery.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">1. Information we collect</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We do not require you to create an account to browse the gallery, and
          we do not collect your name, email, or other personal data simply for
          viewing images. The following information may be collected:
        </p>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>
            <strong>Anonymous usage data:</strong> page views, image views, and
            general interaction with the gallery are recorded anonymously to
            understand which content is popular. No personal identifier is
            attached.
          </li>
          <li>
            <strong>Contact form submissions:</strong> if you use the contact
            form, we collect your name, email address, subject, and message so
            we can respond to your inquiry. These messages are stored in our
            database and are not shared with third parties.
          </li>
          <li>
            <strong>Copyright complaints:</strong> if you submit a copyright
            takedown notice, we collect the information you provide (name, email,
            details of the work, and signature) to process your complaint.
          </li>
          <li>
            <strong>Advertising and analytics:</strong> if advertising is
            enabled in the future, third-party advertising and analytics
            providers may place cookies or similar technologies on your device
            to serve ads, measure ad performance, and prevent invalid traffic.
            See section 4 below.
          </li>
        </ul>

        <h2 className="text-xl font-bold mb-3 mt-8">2. How we use information</h2>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>To operate and improve the gallery and respond to inquiries.</li>
          <li>To process copyright complaints and remove infringing content.</li>
          <li>To display and measure advertisements, if advertising is enabled.</li>
          <li>To comply with applicable legal obligations.</li>
        </ul>

        <h2 className="text-xl font-bold mb-3 mt-8">3. Cookies and similar technologies</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          The site may use cookies for session management, site preferences, and
          (if enabled) advertising and analytics. You can control cookies
          through your browser settings. Disabling cookies may prevent some
          features, including personalized advertising, from working correctly.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">4. Advertising and third-party vendors</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Visual Gallery may participate in third-party advertising programs,
          including Google AdSense, subject to approval. If advertising is
          enabled, advertising partners may:
        </p>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>Serve personalized or non-personalized ads based on your visit to this and other sites.</li>
          <li>Use cookies, web beacons, and similar technologies to collect non-personally identifiable information such as browser type, IP address, and pages visited.</li>
          <li>Combine that information with data they collect elsewhere to measure ad effectiveness and show relevant ads.</li>
        </ul>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Google, as a third-party vendor, uses cookies (including the
          DoubleClick cookie) to serve ads based on your prior visits to this
          and other websites. You may opt out of personalized advertising by
          visiting Google Ads Settings, or opt out of certain third-party
          vendor cookies at aboutads.info. Third-party ad servers or ad
          networks may also place cookies or web beacons on this site.
        </p>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We do not share your name, email, or contact-form message content with
          advertising partners. Advertising partners receive only the
          non-personal information described above, as permitted by their own
          privacy policies. Our hosting and database provider is Supabase,
          which processes contact messages, copyright complaints, and gallery
          data on our behalf.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">5. Consent for users in the EEA, UK, and Switzerland</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          Advertising is not enabled on this site until it has been approved
          and configured by the site owner. Before personalized advertising is
          served to visitors in the European Economic Area (EEA), the United
          Kingdom, or Switzerland, we will integrate a Google-certified
          consent management platform (CMP) integrated with the IAB
          Transparency and Consent Framework (TCF) and request consent before
          personalized ads are loaded. Until that integration is active,
          personalized ads are not served to those regions. You may withdraw
          or change consent at any time through the consent manager once it is
          available, and you can opt out of personalized advertising at any
          time through Google Ads Settings or aboutads.info.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">6. Data retention and security</h2>
        <ul className="list-disc list-inside text-muted-foreground leading-relaxed mb-4 space-y-2">
          <li>Contact messages are retained until they are resolved or deleted by an administrator.</li>
          <li>Copyright complaints are retained as required to process and document takedown requests.</li>
          <li>Access to stored messages and complaints is restricted to authorized administrators.</li>
        </ul>

        <h2 className="text-xl font-bold mb-3 mt-8">7. Your rights</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          You may request access to, correction of, or deletion of the personal
          data you have submitted through the contact form or copyright
          complaint process. To exercise these rights, contact us using the
          details on the Contact page.
        </p>

        <h2 className="text-xl font-bold mb-3 mt-8">8. Changes to this policy</h2>
        <p className="leading-relaxed text-muted-foreground mb-4">
          We may update this privacy policy from time to time. The effective
          date at the top of this page will be revised when changes are made.
          Continued use of the site after changes indicates acceptance of the
          updated policy.
        </p>
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
