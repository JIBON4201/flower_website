import { Metadata } from "next"
import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getCategories } from "@/lib/actions/categories"
import { searchImages } from "@/lib/actions/images"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { HomeFeed } from "@/components/gallery/home-feed"
import type { ImageRow, PaginatedResult } from "@/lib/actions/images"

export const metadata: Metadata = {
  title: "Search",
  description: "Search images in the gallery.",
  openGraph: { title: "Search | Visual Gallery", type: "website" },
  robots: "noindex",
}

interface SearchProps {
  searchParams: Promise<{ q?: string; tag?: string }>
}

export const instant = false

export default async function Search({ searchParams }: SearchProps) {
  const { q, tag } = await searchParams
  const settings = await getSettings()
  const categories = await getCategories()
  const query = q ?? ""

  const result = query || tag ? await searchImages({ q: query, tag }) : { data: [], nextCursor: null }

  const fetchNext = query || tag
    ? (cursor: string | null) =>
        searchImages({ q: query, tag, limit: 24, cursor })
    : undefined

  return (
    <div className="flex flex-col h-full">
      <Header siteName={settings?.site_name ?? "Visual Gallery"} logoUrl={getLogoUrl(settings)} />
      <main className="flex-1 w-full px-4 md:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Search
            {query ? (
              <span className="font-normal text-muted-foreground">
                &nbsp;for “{query}”
              </span>
            ) : null}
          </h1>
        </div>

        <form action="/search" method="GET" className="mb-8 flex w-full max-w-xl gap-2">
          <input
            name="q"
            defaultValue={query}
            placeholder="Search images…"
            className="flex-1 h-10 rounded-md border border-input bg-background pl-3 pr-9 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0"
          />
          <button className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-secondary">
            Search
          </button>
        </form>

        {query || tag ? (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {result.data.length} result{result.data.length === 1 ? "" : "s"}
              found.
            </p>
            <HomeFeed
              initialImages={result.data}
              initialNextCursor={result.nextCursor}
              fetchNext={fetchNext}
            />
          </>
        ) : null}
      </main>
      <Footer siteName={settings?.site_name ?? "Visual Gallery"} />
    </div>
  )
}

