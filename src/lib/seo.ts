import type { Metadata } from "next"

export const SITE_NAME = "Visual Gallery"
export const SITE_DESCRIPTION =
  "A Pinterest-inspired public image gallery. Discover, browse, and download photography."
export const DEFAULT_IMAGE_URL = "/images/og-default.png"

export function buildSeoMetadata({
  title,
  description,
  image = DEFAULT_IMAGE_URL,
  url = "/",
  type = "website",
}: {
  title?: string
  description?: string
  image?: string
  url?: string
  type?: "website" | "article"
}): Metadata {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "")
  const fullUrl = siteUrl + (url.startsWith("/") ? url : `/${url}`)

  return {
    title: title ? `${title} | ${SITE_NAME}` : SITE_NAME,
    description: description || SITE_DESCRIPTION,
    metadataBase: new URL(siteUrl),
    alternates: { canonical: fullUrl },
    openGraph: {
      title: title ? `${title} | ${SITE_NAME}` : SITE_NAME,
      description: description || SITE_DESCRIPTION,
      url: fullUrl,
      siteName: SITE_NAME,
      type,
      images: [
        {
          url: image.startsWith("http") ? image : siteUrl + image,
          width: 1200,
          height: 630,
          alt: title || SITE_NAME,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: title ? `${title} | ${SITE_NAME}` : SITE_NAME,
      description: description || SITE_DESCRIPTION,
      images: [image.startsWith("http") ? image : siteUrl + image],
    },
    robots: type === "website" ? "index, follow" : "index, follow",
  }
}

export function imageObjectStructuredData({
  image,
  title,
  description,
  width,
  height,
  category,
  tags,
}: {
  image: string
  title: string
  description?: string
  width?: number
  height?: number
  category?: string
  tags?: string[]
}) {
  return {
    "@type": "ImageObject",
    name: title,
    ...(description ? { description } : {}),
    contentUrl: image,
    ...(width ? { width } : {}),
    ...(height ? { height } : {}),
    ...(category ? { category } : {}),
    ...(tags ? { keywords: tags.join(", ") } : {}),
  }
}

export function breadcrumbStructuredData(items: { label: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      item: item.url,
    })),
  }
}

export function websiteStructuredData(siteUrl: string) {
  return {
    "@type": "WebSite",
    name: SITE_NAME,
    url: siteUrl,
    description: SITE_DESCRIPTION,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  }
}
