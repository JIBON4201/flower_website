'use server'

import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { slugify } from "@/lib/image-processing"
import {
  generateDisplayVariants,
  type DisplayVariants,
} from "@/lib/image-processing/server"
import { Database } from "@/types/database"
import { uploadMetadataSchema } from "@/lib/validation"

type ImageRow = Database["public"]["Tables"]["images"]["Row"]
export type { ImageRow }
type ImageInsert = Database["public"]["Tables"]["images"]["Insert"]
type CategoryRow = Database["public"]["Tables"]["categories"]["Row"]

const db: any = supabaseAdmin

async function getAdminUserId(): Promise<string> {
  const sessionClient = await createClient()
  const {
    data: { user },
    error,
  } = await sessionClient.auth.getUser()
  if (error || !user) {
    throw new Error("Unauthorized: sign in as administrator")
  }
  const { data: admin } = await db
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .single()
  if (!admin) {
    throw new Error("Forbidden: account is not authorized as administrator")
  }
  return user.id
}

export interface PaginatedResult<T> {
  data: T[]
  nextCursor: string | null
}

export async function getPublishedImages({
  limit = 24,
  cursor,
}: {
  limit?: number
  cursor?: string | null
}): Promise<PaginatedResult<ImageRow>> {
  let query = db
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)

  if (cursor) {
    const parsed = parseCursor(cursor)
    query = query.or(
      `and(created_at.eq.${parsed.created_at},id.lt.${parsed.id}),created_at.lt.${parsed.created_at}`,
    )
  }

  const { data, error } = await query
  if (error) throw error

  const rows = (data ?? []) as ImageRow[]
  return {
    data: filterPublicRows(rows).slice(0, limit),
    nextCursor: rows.length > limit ? encodeCursor(rows[limit]) : null,
  }
}

export async function getImagesByCategory({
  categorySlug,
  limit = 24,
  cursor,
}: {
  categorySlug: string
  limit?: number
  cursor?: string | null
}): Promise<{ category: CategoryRow | null; data: PaginatedResult<ImageRow> }> {
  const { data: category } = await db
    .from("categories")
    .select("*")
    .eq("slug", categorySlug)
    .single()

  if (!category) {
    return { category: null, data: { data: [], nextCursor: null } }
  }

  let query = db
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("status", "published")
    .eq("category_id", category.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)

  if (cursor) {
    const parsed = parseCursor(cursor)
    query = query.or(
      `and(created_at.eq.${parsed.created_at},id.lt.${parsed.id}),created_at.lt.${parsed.created_at}`,
    )
  }

  const { data, error } = await query
  if (error) throw error

  const rows = (data ?? []) as ImageRow[]
  return {
    category,
    data: {
      data: filterPublicRows(rows).slice(0, limit),
      nextCursor: rows.length > limit ? encodeCursor(rows[limit]) : null,
    },
  }
}

export async function searchImages({
  q,
  tag,
  limit = 24,
  cursor,
}: {
  q: string
  tag?: string | null
  limit?: number
  cursor?: string | null
}): Promise<PaginatedResult<ImageRow>> {
  const search = `%${q}%`

  let query = db
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("status", "published")
    .or(`title.ilike.${search},description.ilike.${search}`)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)

  if (tag) {
    const { data: tags } = await db.from("tags").select("id").eq("slug", tag)
    const tagId = tags?.[0]?.id
    if (!tagId) {
      return { data: [], nextCursor: null }
    }
    const { data: tagged } = await db
      .from("image_tags")
      .select("image_id")
      .eq("tag_id", tagId)
    const imageIds = (tagged ?? []).map((t: any) => t.image_id)
    if (imageIds.length === 0) return { data: [], nextCursor: null }
    query = query.in("id", imageIds)
  }

  if (cursor) {
    const parsed = parseCursor(cursor)
    query = query.or(
      `and(created_at.eq.${parsed.created_at},id.lt.${parsed.id}),created_at.lt.${parsed.created_at}`,
    )
  }

  const { data, error } = await query
  if (error) throw error

  const rows = (data ?? []) as ImageRow[]
  return {
    data: filterPublicRows(rows).slice(0, limit),
    nextCursor: rows.length > limit ? encodeCursor(rows[limit]) : null,
  }
}

export async function getImageBySlug(slug: string): Promise<ImageRow | null> {
  const { data, error } = await db
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .eq("slug", slug)
    .eq("status", "published")
    .single()
  if (error || !data) return null
  if (isCopyrightBlocked(data as ImageRow)) return null
  return data as ImageRow
}

export async function getAdminImageById(id: string): Promise<ImageRow | null> {
  await getAdminUserId()
  const { data, error } = await db
    .from("images")
    .select(`*, categories(name, slug), image_tags(tag_id, tags(name, slug))`)
    .eq("id", id)
    .single()
  if (error) return null
  return data as ImageRow
}

export async function getAdminImages({
  limit = 50,
  cursor,
  status,
  search,
}: {
  limit?: number
  cursor?: string | null
  status?: "draft" | "published" | null
  search?: string | null
}): Promise<PaginatedResult<ImageRow>> {
  await getAdminUserId()
  let query = db
    .from("images")
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1)

  if (status) {
    query = query.eq("status", status)
  }
  if (search) {
    const s = `%${search}%`
    query = query.or(`title.ilike.${s},description.ilike.${s},slug.ilike.${s}`)
  }
  if (cursor) {
    const parsed = parseCursor(cursor)
    query = query.or(
      `and(created_at.eq.${parsed.created_at},id.lt.${parsed.id}),created_at.lt.${parsed.created_at}`,
    )
  }

  const { data, error } = await query
  if (error) throw error

  const rows = (data ?? []) as ImageRow[]
  return {
    data: rows.slice(0, limit),
    nextCursor: rows.length > limit ? encodeCursor(rows[limit]) : null,
  }
}

export interface CreateImageInput {
  title: string
  slug: string
  description?: string | null
  alt_text?: string | null
  category_id?: string | null
  status: "draft" | "published"
  seo_title?: string | null
  seo_description?: string | null
  tag_ids?: string[]
  original_path: string
  optimized_path: string
  medium_path: string
  thumbnail_path: string
  original_filename: string
  mime_type: string
  file_size: number
  width: number
  height: number
  source_url?: string | null
  copyright_owner?: string | null
  license?: string | null
  usage_permission?: string | null
  copyright_status?: "pending" | "cleared" | "disputed" | "removed"
}

export interface CreateImageResult {
  error: string | null
  image: ImageRow | null
}

export async function createImage(
  input: CreateImageInput,
): Promise<CreateImageResult> {
  await getAdminUserId()

  const parsed = uploadMetadataSchema.safeParse({
    title: input.title,
    slug: input.slug,
    description: input.description ?? undefined,
    alt_text: input.alt_text ?? undefined,
    category_id: input.category_id ?? undefined,
    status: input.status,
    seo_title: input.seo_title ?? undefined,
    seo_description: input.seo_description ?? undefined,
    tag_ids: input.tag_ids,
    source_url: input.source_url ?? undefined,
    copyright_owner: input.copyright_owner ?? undefined,
    license: input.license ?? undefined,
    usage_permission: input.usage_permission ?? undefined,
  })
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e: any) => e.message).join(", "),
      image: null,
    }
  }

  const copyrightStatus = input.copyright_status ?? "pending"
  if (input.status === "published") {
    const gate = publishGateError({
      title: input.title,
      alt_text: input.alt_text,
      copyright_status: copyrightStatus,
      copyright_owner: input.copyright_owner,
      license: input.license,
      usage_permission: input.usage_permission,
    })
    if (gate) return { error: gate, image: null }
  }

  let slug = input.slug || slugify(input.title)
  if (!slug) slug = `image-${Date.now()}`

  let candidate = slug
  let attempt = 0
  while (true) {
    const { data: existing } = await db
      .from("images")
      .select("slug")
      .eq("slug", candidate)
      .maybeSingle()
    if (!existing) break
    attempt += 1
    if (attempt > 5) {
      return {
        error: "Unable to generate a unique slug. Try a different title.",
        image: null,
      }
    }
    candidate = `${slug}-${attempt}`
  }
  slug = candidate

  const insert: ImageInsert = {
    title: input.title,
    slug,
    description: input.description ?? null,
    alt_text: input.alt_text ?? null,
    category_id: input.category_id ?? null,
    status: input.status,
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null,
    original_path: input.original_path,
    optimized_path: input.optimized_path,
    medium_path: input.medium_path,
    thumbnail_path: input.thumbnail_path,
    original_filename: input.original_filename,
    mime_type: input.mime_type,
    file_size: input.file_size,
    width: input.width,
    height: input.height,
    published_at: input.status === "published" ? new Date().toISOString() : null,
    source_url: input.source_url ?? null,
    copyright_owner: input.copyright_owner ?? null,
    license: input.license ?? null,
    usage_permission: input.usage_permission ?? null,
    copyright_status: copyrightStatus,
  }

  const { data: image, error: insertError } = await db
    .from("images")
    .insert(insert)
    .select(
      `*,
      categories(name, slug),
      image_tags(tag_id, tags(name, slug))`,
    )
    .single()

  if (insertError) {
    return { error: insertError.message, image: null }
  }

  const row = image as ImageRow
  const tagIds = Array.isArray(input.tag_ids) ? input.tag_ids.filter(Boolean) : []
  if (tagIds.length > 0) {
    await db
      .from("image_tags")
      .insert(tagIds.map((tagId: string) => ({ image_id: row.id, tag_id: tagId })))
  }

  return { error: null, image: row as unknown as ImageRow }
}

export interface UpdateImageInput {
  title?: string
  slug?: string
  description?: string | null
  alt_text?: string | null
  category_id?: string | null
  status?: "draft" | "published"
  seo_title?: string | null
  seo_description?: string | null
  tag_ids?: string[]
  source_url?: string | null
  copyright_owner?: string | null
  license?: string | null
  usage_permission?: string | null
  copyright_status?: "pending" | "cleared" | "disputed" | "removed"
}

export interface UpdateImageResult {
  error: string | null
  image: ImageRow | null
}

export async function updateImage(
  id: string,
  input: UpdateImageInput,
): Promise<UpdateImageResult> {
  await getAdminUserId()

  const fields: Record<string, unknown> = {}
  if (input.title !== undefined) fields.title = input.title
  if (input.slug !== undefined) fields.slug = input.slug
  if (input.description !== undefined) fields.description = input.description
  if (input.alt_text !== undefined) fields.alt_text = input.alt_text
  if (input.category_id !== undefined) fields.category_id = input.category_id
  if (input.seo_title !== undefined) fields.seo_title = input.seo_title
  if (input.seo_description !== undefined) fields.seo_description = input.seo_description
  if (input.source_url !== undefined) fields.source_url = input.source_url
  if (input.copyright_owner !== undefined) fields.copyright_owner = input.copyright_owner
  if (input.license !== undefined) fields.license = input.license
  if (input.usage_permission !== undefined) fields.usage_permission = input.usage_permission
  if (input.copyright_status !== undefined) fields.copyright_status = input.copyright_status
  if (input.status !== undefined) {
    fields.status = input.status
    fields.published_at =
      input.status === "published" ? new Date().toISOString() : null
  }

  // Validate the merged final state before writing. Images whose rights are
  // disputed or removed are always unpublished; publishing otherwise requires
  // alt text and confirmed usage rights.
  const { data: existing } = await db.from("images").select("*").eq("id", id).single()
  if (existing) {
    const merged = { ...(existing as ImageRow), ...fields } as ImageRow
    if (merged.copyright_status === "disputed" || merged.copyright_status === "removed") {
      fields.status = "draft"
      fields.published_at = null
    } else if (merged.status === "published") {
      const gate = publishGateError(merged)
      if (gate) return { error: gate, image: null }
      if (fields.status === "published" && !fields.published_at) {
        fields.published_at = new Date().toISOString()
      }
    }
  }

  const { data: image, error } = await db
    .from("images")
    .update(fields)
    .eq("id", id)
    .select(`*, categories(name, slug), image_tags(tag_id, tags(name, slug))`)
    .single()

  if (error) return { error: error.message, image: null }

  const row = image as ImageRow

  if (Array.isArray(input.tag_ids)) {
    await db.from("image_tags").delete().eq("image_id", id)
    const tagIds = input.tag_ids.filter(Boolean)
    if (tagIds.length > 0) {
      await db
        .from("image_tags")
        .insert(tagIds.map((tagId: string) => ({ image_id: id, tag_id: tagId })))
    }
  }

  return { error: null, image: row as unknown as ImageRow }
}

export interface DeleteImageResult {
  error: string | null
}

export async function deleteImage(id: string): Promise<DeleteImageResult> {
  await getAdminUserId()

  const { data: image } = await db
    .from("images")
    .select("original_path, optimized_path, medium_path, thumbnail_path")
    .eq("id", id)
    .single()

  const { error } = await db.from("images").delete().eq("id", id)
  if (error) return { error: error.message }

  if (image) {
    const paths = [
      image.original_path,
      image.optimized_path,
      image.medium_path,
      image.thumbnail_path,
    ].filter(Boolean) as string[]
    if (paths.length > 0) {
      await db.storage.from("gallery").remove(paths).catch(() => {
        // Best effort cleanup of orphaned storage files.
      })
    }
  }

  return { error: null }
}

export async function setPublishStatus({
  id,
  status,
}: {
  id: string
  status: "draft" | "published"
}): Promise<{ error: string | null }> {
  await getAdminUserId()
  if (status === "published") {
    const { data: row } = await db
      .from("images")
      .select("title, alt_text, copyright_owner, license, usage_permission, copyright_status")
      .eq("id", id)
      .single()
    if (!row) return { error: "Image not found." }
    const gate = publishGateError(row as ImageRow)
    if (gate) return { error: gate }
  }
  const { error } = await db
    .from("images")
    .update({
      status,
      published_at: status === "published" ? new Date().toISOString() : null,
    })
    .eq("id", id)
  return { error: error ? error.message : null }
}

export async function recordView(imageId: string): Promise<{ error: string | null }> {
  const { data: current } = await db
    .from("images")
    .select("views")
    .eq("id", imageId)
    .single()
  await Promise.all([
    db.from("image_views").insert({ image_id: imageId }),
    db
      .from("images")
      .update({ views: ((current as { views?: number } | null)?.views ?? 0) + 1 })
      .eq("id", imageId),
  ])
  return { error: null }
}

export async function getImageStats(): Promise<{
  total: number
  published: number
  draft: number
  views: number
}> {
  await getAdminUserId()
  const [{ count: total }, { count: published }, { count: draft }, { data: views }] =
    await Promise.all([
      db.from("images").select("*", { count: "exact", head: true }),
      db.from("images").select("*", { count: "exact", head: true }).eq("status", "published"),
      db.from("images").select("*", { count: "exact", head: true }).eq("status", "draft"),
      db.from("images").select("views"),
    ])
  const list = views ?? []
  return {
    total: total ?? 0,
    published: published ?? 0,
    draft: draft ?? 0,
    views: list.reduce((sum: number, i: any) => sum + (i.views ?? 0), 0),
  }
}

/**
 * Copyright statuses that must never be served publicly, regardless of the
 * draft/published flag. Filtering is applied after fetch so the site keeps
 * working even before migration 002 adds the column.
 */
function isCopyrightBlocked(row: { copyright_status?: string | null }): boolean {
  return row.copyright_status === "disputed" || row.copyright_status === "removed"
}

function filterPublicRows(rows: ImageRow[]): ImageRow[] {
  return rows.filter((r) => !isCopyrightBlocked(r))
}

/**
 * An image may only be published when it has meaningful alt text and its
 * usage rights have been confirmed by an administrator. Returns an error
 * message, or null when publishable.
 */
function publishGateError(row: {
  title?: string | null
  alt_text?: string | null
  copyright_status?: string | null
  copyright_owner?: string | null
  license?: string | null
  usage_permission?: string | null
}): string | null {
  if (!row.title?.trim()) return "An image title is required before publishing."
  if (!row.alt_text?.trim()) {
    return "Alt text is required before publishing. Describe the image in your own words."
  }
  if (row.copyright_status !== "cleared") {
    return "Copyright status must be set to Cleared (rights confirmed) before publishing."
  }
  if (!row.copyright_owner?.trim()) {
    return "Copyright owner / creator is required before publishing."
  }
  if (!row.license?.trim() && !row.usage_permission?.trim()) {
    return "License or usage permission is required before publishing."
  }
  return null
}

function encodeCursor(row: ImageRow): string {
  const payload = JSON.stringify({ created_at: row.created_at, id: row.id })
  return Buffer.from(payload).toString("base64")
}

function parseCursor(cursor: string): { created_at: string; id: string } {
  const payload = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"))
  return { created_at: payload.created_at, id: payload.id }
}

export interface VariantBackfillResult {
  id: string
  title: string
  originalPath: string
  thumbnail: { stored: boolean; path: string | null; skipped: boolean; reason?: string }
  medium: { stored: boolean; path: string | null; skipped: boolean; reason?: string }
  large: { stored: boolean; path: string | null; skipped: boolean; reason?: string }
}

export async function generateImageVariants(
  id: string,
): Promise<{ error: string | null; result: VariantBackfillResult | null }> {
  await getAdminUserId()

  const { data: image, error: fetchError } = await db
    .from("images")
    .select("original_path, original_filename, mime_type, thumbnail_path, medium_path, optimized_path, title")
    .eq("id", id)
    .single()

  if (fetchError || !image) {
    return { error: fetchError?.message ?? "Image not found", result: null }
  }

  const { data: fileData, error: downloadError } = await supabaseAdmin.storage
    .from("gallery")
    .download(image.original_path)

  if (downloadError || !fileData) {
    return {
      error: downloadError?.message ?? "Unable to download original",
      result: null,
    }
  }

  const buffer = Buffer.from(fileData as unknown as ArrayBuffer)
  const variants = await generateDisplayVariants(buffer, image.original_filename)

  const storeVariant = async (
    name: "thumbnail" | "medium" | "large",
    variant: DisplayVariants[typeof name],
  ): Promise<{ stored: boolean; path: string | null; skipped: boolean; reason?: string }> => {
    if (variant.skipped || !variant.buffer || !variant.path) {
      return { stored: false, path: image.original_path, skipped: true, reason: variant.reason }
    }
    const { error: uploadError } = await supabaseAdmin.storage
      .from("gallery")
      .upload(variant.path, variant.buffer, {
        contentType: variant.mimeType,
        cacheControl: "31536000",
        upsert: false,
      })
    if (uploadError) {
      return { stored: false, path: image.original_path, skipped: true, reason: uploadError.message }
    }
    return { stored: true, path: variant.path, skipped: false }
  }

  const thumbnail = await storeVariant("thumbnail", variants.thumbnail)
  const medium = await storeVariant("medium", variants.medium)
  const large = await storeVariant("large", variants.large)

  const { error: updateError } = await db
    .from("images")
    .update({
      thumbnail_path: thumbnail.path,
      medium_path: medium.path,
      optimized_path: large.path,
    })
    .eq("id", id)

  if (updateError) {
    return { error: updateError.message, result: null }
  }

  return {
    error: null,
    result: {
      id: image.id,
      title: image.title,
      originalPath: image.original_path,
      thumbnail,
      medium,
      large,
    },
  }
}

export async function backfillAllMissingVariants(): Promise<{
  error: string | null
  processed: number
  skipped: number
  results: VariantBackfillResult[]
}> {
  await getAdminUserId()

  // Images that lack real variants: any variant path missing or equal to the
  // original path (i.e. the original is being served for every tier).
  const { data: images, error: fetchError } = await db
    .from("images")
    .select("id, title, original_path, original_filename, mime_type, thumbnail_path, medium_path, optimized_path")
    .order("created_at", { ascending: false })

  if (fetchError) {
    return { error: fetchError.message, processed: 0, skipped: 0, results: [] }
  }

  const needsBackfill = (images ?? []).filter(
    (row: any) =>
      !row.thumbnail_path ||
      row.thumbnail_path === row.original_path ||
      !row.medium_path ||
      row.medium_path === row.original_path ||
      !row.optimized_path ||
      row.optimized_path === row.original_path,
  )

  const results: VariantBackfillResult[] = []
  let processed = 0
  let skipped = 0

  for (const row of needsBackfill) {
    const { error, result } = await generateImageVariants(row.id)
    if (error || !result) {
      skipped += 1
      continue
    }
    processed += 1
    results.push(result)
  }

  return { error: null, processed, skipped, results }
}

