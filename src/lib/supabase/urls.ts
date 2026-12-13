import type { Database } from "@/types/database"

export const GALLERY_BUCKET = "gallery"

export function getSupabasePublicUrl(path: string): string {
  const base =
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    process.env.SUPABASE_URL ??
    undefined
  const cleaned = base?.replace(/\/$/, "")
  if (!cleaned) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable")
  }
  return `${cleaned}/storage/v1/object/public/gallery/${path}`
}

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")
  if (configured) return configured
  // Vercel preview/production deployments without an explicit site URL.
  const vercelUrl = process.env.VERCEL_URL?.replace(/\/$/, "")
  if (vercelUrl) return `https://${vercelUrl}`
  // Local development fallback only. Set NEXT_PUBLIC_SITE_URL in production
  // so canonicals, sitemap, and robots.txt use the real domain.
  return "http://localhost:3000"
}

export function getLogoUrl(
  settings: Database["public"]["Tables"]["site_settings"]["Row"] | null,
): string | null {
  if (!settings?.logo_path) return null
  return getSupabasePublicUrl(settings.logo_path)
}
