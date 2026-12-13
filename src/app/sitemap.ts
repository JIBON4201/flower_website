import { MetadataRoute } from "next"
import { createClient } from "@/lib/supabase/server"
import { getSiteUrl } from "@/lib/supabase/urls"

type ChangeFrequency =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl()
  const supabase = await createClient()

  const { data: categories } = await supabase
    .from("categories")
    .select("slug")

  const { data: images } = await supabase
    .from("images")
    .select("slug, updated_at")
    .eq("status", "published")
    .order("updated_at", { ascending: false })

  const now = new Date()
  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily" as ChangeFrequency,
      priority: 1,
    },
    {
      url: `${siteUrl}/explore`,
      lastModified: now,
      changeFrequency: "daily" as ChangeFrequency,
      priority: 0.8,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly" as ChangeFrequency,
      priority: 0.5,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly" as ChangeFrequency,
      priority: 0.5,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly" as ChangeFrequency,
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly" as ChangeFrequency,
      priority: 0.3,
    },
    {
      url: `${siteUrl}/copyright`,
      lastModified: now,
      changeFrequency: "yearly" as ChangeFrequency,
      priority: 0.3,
    },
    ...(categories ?? []).map((category: any) => ({
      url: `${siteUrl}/category/${category.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as ChangeFrequency,
      priority: 0.6,
    })),
    ...((images ?? []) as any[])
      .filter(
        (image) =>
          image.copyright_status !== "disputed" &&
          image.copyright_status !== "removed",
      )
      .map((image: any) => ({
        url: `${siteUrl}/image/${image.slug}`,
        lastModified: image.updated_at
          ? new Date(image.updated_at)
          : now,
        changeFrequency: "monthly" as ChangeFrequency,
        priority: 0.7,
      })),
  ]

  return entries
}
