import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getCategories } from "@/lib/actions/categories"
import { getPublishedImages, getImagesByCategory } from "@/lib/actions/images"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HomeFeed } from "@/components/gallery/home-feed"
import type { ImageRow, PaginatedResult } from "@/lib/actions/images"

export const metadata: Metadata = {
  title: "Explore",
  description: "Browse all published images in the gallery.",
  openGraph: { title: "Explore | Visual Gallery", type: "website" },
}

interface ExploreProps {
  searchParams: Promise<{ category?: string }>
}

export const instant = false

export default async function Explore({ searchParams }: ExploreProps) {
  const { category } = await searchParams
  const [settings, categories] = await Promise.all([
    getSettings(),
    getCategories(),
  ])
  const categorySlug = category ?? undefined

  let result
  let activeCategory = null
  let fetchNext: (cursor: string | null) => Promise<PaginatedResult<ImageRow>>
  if (categorySlug) {
    const fetched = await getImagesByCategory({ categorySlug, limit: 24 })
    activeCategory = fetched.category
    result = fetched.data
    fetchNext = (cursor) =>
      getImagesByCategory({ categorySlug, limit: 24, cursor }).then(
        (r) => r.data,
      )
  } else {
    result = await getPublishedImages({ limit: 24 })
    fetchNext = (cursor) => getPublishedImages({ limit: 24, cursor })
  }

  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full px-4 md:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            {activeCategory?.name ?? "Explore"}
          </h1>
          <p className="text-muted-foreground">
            {activeCategory?.description ??
              "Browse all published images in the gallery."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-8 text-sm">
          <a
            href="/explore"
            className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
              !categorySlug
                ? "bg-background border-input"
                : "bg-secondary border-transparent"
            } hover:bg-secondary`}
          >
            All images
          </a>
          {categories.map((category) => (
            <a
              key={category.id}
              href={`/explore?category=${category.slug}`}
              className={`rounded-md border px-3 py-1.5 text-sm font-medium ${
                categorySlug === category.slug
                  ? "bg-secondary border-transparent text-primary"
                  : "bg-background border-input"
              } hover:bg-secondary`}
            >
              {category.name}
            </a>
          ))}
        </div>

        <HomeFeed
          initialImages={result.data}
          initialNextCursor={result.nextCursor}
          fetchNext={fetchNext}
        />
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
