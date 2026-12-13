"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Download } from "lucide-react"
import { getSupabasePublicUrl } from "@/lib/supabase/urls"
import type { ImageRow } from "@/lib/actions/images"

const VARIANT_MAX_DIMENSION = {
  thumbnail: 400,
  medium: 800,
  large: 2000,
} as const

// Masonry column breakpoints mirror src/app/globals.css. Each card occupies one
// column, so `sizes` estimates the rendered card width per breakpoint (column
// share minus the column gap). Browsers combine `sizes` with device-pixel ratio
// to pick the smallest sharp variant; nothing is upscaled.
const SIZES =
  "(max-width: 767px) calc(50vw - 0.5rem), " +
  "(max-width: 1023px) calc(33.33vw - 0.625rem), " +
  "(max-width: 1279px) calc(25vw - 0.75rem), " +
  "(max-width: 1535px) calc(20vw - 0.75rem), " +
  "(max-width: 1919px) calc(16.66vw - 0.875rem), " +
  "calc(14.28vw - 1rem)"

function getVariantDimensions(
  sourceWidth: number,
  sourceHeight: number,
  maxDimension: number | null,
): { width: number; height: number } {
  if (!maxDimension) {
    return { width: sourceWidth, height: sourceHeight }
  }
  if (sourceWidth <= maxDimension && sourceHeight <= maxDimension) {
    return { width: sourceWidth, height: sourceHeight }
  }
  const scale = Math.min(maxDimension / sourceWidth, maxDimension / sourceHeight)
  return {
    width: Math.round(sourceWidth * scale),
    height: Math.round(sourceHeight * scale),
  }
}

function variantUrls(image: ImageRow) {
  const thumb = image.thumbnail_path ? getSupabasePublicUrl(image.thumbnail_path) : getSupabasePublicUrl(image.original_path)
  const medium = image.medium_path ? getSupabasePublicUrl(image.medium_path) : thumb
  const large = image.optimized_path ? getSupabasePublicUrl(image.optimized_path) : medium
  return { thumb, medium, large }
}

export interface ImageCardProps {
  image: ImageRow
  priority?: boolean
}

export function ImageCard({ image, priority = false }: ImageCardProps) {
  const { width: sourceWidth, height: sourceHeight } = image
  const { thumb, medium, large } = variantUrls(image)

  const thumbDim = getVariantDimensions(sourceWidth, sourceHeight, VARIANT_MAX_DIMENSION.thumbnail)
  const mediumDim = getVariantDimensions(sourceWidth, sourceHeight, VARIANT_MAX_DIMENSION.medium)
  const largeDim = getVariantDimensions(sourceWidth, sourceHeight, VARIANT_MAX_DIMENSION.large)

  const variants = [
    { url: thumb, w: thumbDim.width },
    { url: medium, w: mediumDim.width },
    { url: large, w: largeDim.width },
  ]

  const seen = new Set<number>()
  const unique = variants.filter((v) => {
    if (seen.has(v.w)) return false
    seen.add(v.w)
    return true
  }).sort((a, b) => a.w - b.w)

  const src = unique[0]?.url ?? thumb
  const srcSet = unique.map((v) => `${v.url} ${v.w}w`).join(", ")

  const downloadUrl = `/api/download/${encodeURIComponent(image.original_path)}?filename=${encodeURIComponent(image.original_filename)}`
  const handleDownload = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    window.location.assign(downloadUrl)
  }

  // Boost fetch priority for images that scrolled near the viewport so they
  // load promptly, while keeping far-offscreen images lazy (lowest priority).
  const [nearViewport, setNearViewport] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  const observeNearViewport = useCallback(() => {
    const el = cardRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: "800px", threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (priority) {
      setNearViewport(true)
      return
    }
    observeNearViewport()
  }, [priority, observeNearViewport])

  const fetchPriority = nearViewport || priority ? "high" : "low"

  return (
    <article ref={cardRef} className="relative group">
      <div className="image-card-inner">
        <Link
          href={`/image/${image.slug}`}
          className="image-card-media block"
          prefetch={false}
          style={{ aspectRatio: `${sourceWidth}/${sourceHeight}` }}
        >
          <img
            src={src}
            srcSet={srcSet}
            sizes={SIZES}
            width={sourceWidth}
            height={sourceHeight}
            alt={image.alt_text || image.title}
            loading={priority || nearViewport ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={fetchPriority}
            className="transition-opacity group-hover:opacity-95"
          />
          <div className="image-card-overlay">
            <div className="image-card-actions">
                <button
                  onClick={handleDownload}
                  className="rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors backdrop-blur-sm"
                  title="Download original"
                >
                  <Download className="h-3 w-3" />
                </button>
            </div>
          </div>
        </Link>
      </div>
    </article>
  )
}
