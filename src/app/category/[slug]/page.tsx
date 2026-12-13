import { notFound } from "next/navigation"
import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { createClient } from "@/lib/supabase/server"
import { getImagesByCategory } from "@/lib/actions/images"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HomeFeed } from "@/components/gallery/home-feed"
import type { ImageRow, PaginatedResult } from "@/lib/actions/images"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  // Fetched again in the page component; acceptable for metadata accuracy.
  const supabaseClient = await createClient()
  const { data: category } = (await supabaseClient
    .from("categories")
    .select("id, name, description")
    .eq("slug", slug)
    .single()) as { data: any }

  if (!category) {
    return { title: "Category not found | Visual Gallery", robots: { index: false } }
  }

  // An unpublished/empty category page has no indexable content.
  const { count: imageCount } = await supabaseClient
    .from("images")
    .select("*", { head: true, count: "exact" })
    .eq("category_id", category.id)
    .eq("status", "published")

  return {
    title: category.name,
    description: category.description,
    robots: imageCount === 0 ? "noindex" : "index, follow",
    openGraph: {
      title: `${category.name} | Visual Gallery`,
      type: "website",
    },
  }
}

export const instant = false

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const settings = await getSettings()
  const result = await getImagesByCategory({
    categorySlug: slug,
    limit: 24,
  })
  const fetchNext = (cursor: string | null) =>
    getImagesByCategory({ categorySlug: slug, limit: 24, cursor }).then(
      (r) => r.data,
    )

  if (!result.category) {
    notFound()
  }

  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full px-4 md:px-8 py-8">
        <div className="mb-8">
          <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-4">
            <a href="/" className="hover:text-foreground transition-colors">Home</a>
            <span aria-hidden="true">&rsaquo;</span>
            <span className="text-foreground font-medium">{result.category.name}</span>
          </nav>
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            {result.category.name}
          </h1>
          {result.category.description && (
            <p className="text-muted-foreground">{result.category.description}</p>
          )}
        </div>

        <HomeFeed
          initialImages={result.data.data}
          initialNextCursor={result.data.nextCursor}
          fetchNext={fetchNext}
        />
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}
