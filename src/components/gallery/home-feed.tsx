"use client"

import { getPublishedImages } from "@/lib/actions/images"
import { MasonryGrid } from "@/components/gallery/masonry-grid"
import { useCallback, useEffect, useRef, useState } from "react"
import type { ImageRow, PaginatedResult } from "@/lib/actions/images"

type FetchNext = (cursor: string | null) => Promise<PaginatedResult<ImageRow>>

export function HomeFeed({
  initialImages,
  initialNextCursor,
  fetchNext = (cursor: string | null) => getPublishedImages({ limit: 24, cursor }),
}: {
  initialImages: ImageRow[]
  initialNextCursor: string | null
  fetchNext?: FetchNext
}) {
  const [images, setImages] = useState<ImageRow[]>(initialImages)
  const [cursor, setCursor] = useState<string | null>(initialNextCursor)
  const [hasMore, setHasMore] = useState(!!initialNextCursor)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sentinelRef = useRef<HTMLDivElement>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const fetchingRef = useRef(false)

  const loadNext = useCallback(async () => {
    if (fetchingRef.current || !hasMore) return
    fetchingRef.current = true
    setLoading(true)
    setError(null)

    let attempts = 0
    const maxAttempts = 3
    while (attempts < maxAttempts) {
      attempts += 1
      try {
        const result = await fetchNext(cursor ?? null)
        setImages((prev) => [...prev, ...result.data])
        setCursor(result.nextCursor)
        setHasMore(!!result.nextCursor)
        setLoading(false)
        fetchingRef.current = false
        return
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to load images"
        setError(message)
        if (attempts < maxAttempts) {
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * attempts),
          )
        }
      }
    }

    setLoading(false)
    fetchingRef.current = false
  }, [cursor, hasMore, fetchNext])

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || !hasMore) return

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadNext()
        }
      },
      { rootMargin: "300px" },
    )

    observerRef.current.observe(sentinel)

    return () => {
      observerRef.current?.disconnect()
      observerRef.current = null
    }
  }, [hasMore, loadNext])

  return (
    <>
      <MasonryGrid images={images} priorityFirst />
      {loading && (
        <div className="flex justify-center py-8 text-sm text-muted-foreground">
          Loading more images…
        </div>
      )}
      {error && !loading && (
        <div className="flex justify-center py-8 text-sm text-destructive">
          {error}
        </div>
      )}
      {hasMore && <div ref={sentinelRef} className="h-[1px] w-full" />}
    </>
  )
}
