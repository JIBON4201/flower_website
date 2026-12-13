import { Metadata } from "next"
import { notFound } from "next/navigation"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { createClient } from "@/lib/supabase/server"
import { getSupabasePublicUrl, getSiteUrl } from "@/lib/supabase/urls"
import { formatBytes, formatDate } from "@/lib/format"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ImageCard } from "@/components/gallery/image-card"
import { MasonryGrid } from "@/components/gallery/masonry-grid"
import { ImageViewTracker } from "@/components/gallery/image-view-tracker"
import { breadcrumbStructuredData, imageObjectStructuredData, websiteStructuredData } from "@/lib/seo"
import Image from "next/image"
import { AdPlacement } from "@/components/adsense/AdPlacement"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const supabase = await createClient()
  const { data: image } = (await supabase
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .single()) as { data: any }

  if (
    !image ||
    image.copyright_status === "disputed" ||
    image.copyright_status === "removed"
  ) {
    return { title: "Image not found | Visual Gallery", robots: { index: false } }
  }

  const siteUrl = getSiteUrl()
  const imageUrl = image.optimized_path
    ? getSupabasePublicUrl(image.optimized_path)
    : getSupabasePublicUrl(image.original_path)
  const canonicalUrl = `${siteUrl}/image/${image.slug}`
  const tags = ((image as any).image_tags ?? [])
    .map((it: any) => it.tags?.name)
    .filter(Boolean)

  return {
    title: image.seo_title || image.title,
    description: image.seo_description || image.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: image.seo_title || image.title,
      description: image.seo_description || image.description,
      url: canonicalUrl,
      siteName: "Visual Gallery",
      type: "article",
      images: [
        {
          url: imageUrl,
          width: image.width,
          height: image.height,
          alt: image.alt_text || image.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: image.seo_title || image.title,
      description: image.seo_description || image.description,
      images: [imageUrl],
    },
    robots: "index, follow",
  }
}

interface ImagePageProps {
  image: any
  related: any[]
  tags: string[]
  breadcrumbs: { label: string; url: string }[]
}

export const instant = false

export default async function ImagePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const settings = await getSettings()
  const supabase = await createClient()

  const { data: image } = (await supabase
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .single()) as { data: any }

  if (
    !image ||
    image.copyright_status === "disputed" ||
    image.copyright_status === "removed"
  ) {
    notFound()
  }

  const categoryId = image.category_id
  const { data: related } = await supabase
    .from("images")
    .select("id, title, slug, thumbnail_path, alt_text, width, height, file_size")
    .eq("status", "published")
    .eq("category_id", categoryId)
    .neq("id", image.id)
    .order("created_at", { ascending: false })
    .limit(6)

  const relatedImages: any[] = (related ?? []) as any[]

  const tags = ((image as any).image_tags ?? [])
    .map((it: any) => it.tags?.name)
    .filter(Boolean)

  const imageUrl = image.optimized_path
    ? getSupabasePublicUrl(image.optimized_path)
    : getSupabasePublicUrl(image.original_path)
  const originalUrl = getSupabasePublicUrl(image.original_path)
  const downloadUrl = `/api/download/${encodeURIComponent(image.original_path)}?filename=${encodeURIComponent(image.original_filename)}`
  const canonicalUrl = `${getSiteUrl()}/image/${image.slug}`
  const siteUrl = getSiteUrl()

  const breadcrumbs = [
    { label: "Home", url: "/" },
    ...(image.category_id
      ? [{ label: image.categories?.name ?? "Category", url: `/category/${image.categories?.slug}` }]
      : []),
    { label: image.title, url: canonicalUrl },
  ]

  const imageObject = imageObjectStructuredData({
    image: imageUrl,
    title: image.seo_title || image.title,
    description: image.seo_description || image.description,
    width: image.width,
    height: image.height,
    category: image.categories?.name ?? undefined,
    tags,
  })

  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <ImageViewTracker imageId={image.id} />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8">
        <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6">
          {breadcrumbs.map((crumb, i) => (
            <div key={crumb.label}>
              {i > 0 && <span className="mx-1" aria-hidden="true">&rsaquo;</span>}
              <a href={crumb.url} className="hover:text-foreground transition-colors">
                {crumb.label}
              </a>
            </div>
          ))}
        </nav>

        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7">
            <div className="relative rounded-xl border border-input overflow-hidden shadow-sm bg-secondary aspect-video">
              <ImagePageImage image={image} imageUrl={imageUrl} />
            </div>
            <p className="mt-4 text-lg font-semibold leading-7">{image.title}</p>
            <p className="mt-2 text-muted-foreground">{image.description ?? "No description provided."}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href={downloadUrl}
                download={image.original_filename}
                className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-secondary"
              >
                Download original image
              </a>
            </div>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Format</p>
                <p className="font-medium">{image.mime_type.split("/")[1]?.toUpperCase() ?? "Image"}</p>
              </div>
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Resolution</p>
                <p className="font-medium">{image.width} × {image.height}</p>
              </div>
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Size</p>
                <p className="font-medium">{formatBytes(image.file_size)}</p>
              </div>
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Category</p>
                <p className="font-medium">{image.categories?.name ?? "Uncategorized"}</p>
              </div>
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Tags</p>
                <p className="font-medium">{tags.length ? tags.join(", ") : "—"}</p>
              </div>
              {image.copyright_owner || image.license || image.source_url || image.usage_permission ? (
                <div className="border-b pb-2 last:border-b-0">
                  <p className="text-muted-foreground text-xs">Rights &amp; source</p>
                  <p className="font-medium text-sm">
                    {image.copyright_owner
                      ? `${image.copyright_owner} · `
                      : ""}
                    {image.license ? image.license : ""}
                    {image.source_url ? (
                      <a
                        href={image.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-foreground transition-colors underline underline-offset-4"
                      >
                        View source
                      </a>
                    ) : null}
                  </p>
                </div>
              ) : null}
              <div className="border-b pb-2 last:border-b-0">
                <p className="text-muted-foreground text-xs">Published</p>
                <p className="font-medium">{formatDate(image.published_at ?? image.created_at)}</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            {/* Reserved ad slot next to related images. Disabled unless enabled. */}
            <AdPlacement slot="detailAboveRelated" className="my-6" />
            <div className="border-b pb-4 mb-6 last:border-b-0">
              <h2 className="text-sm font-semibold uppercase tracking-wider mb-3">Related images</h2>
              {relatedImages.length > 0 ? (
                <MasonryGrid images={relatedImages} priorityFirst={false} />
              ) : (
                <p className="text-sm text-muted-foreground">No related images.</p>
              )}
            </div>
          </div>
        </article>
      </main>

      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />

      <script
        id="schema-image"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(imageObject) }}
      />
      <script
        id="schema-breadcrumb"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbStructuredData(breadcrumbs)) }}
      />
      <script
        id="schema-website"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteStructuredData(siteUrl)) }}
      />
    </div>
  )
}

function ImagePageImage({ image, imageUrl }: { image: any; imageUrl: string }) {
  return (
    <Image
      src={imageUrl}
      alt={image.alt_text || image.title}
      width={image.width}
      height={image.height}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) calc(85vw - 1rem), 800px"
      loading="eager"
      decoding="async"
      className="block w-full h-auto"
      priority
    />
  )
}
