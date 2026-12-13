'use server'

import { supabaseAdmin } from "@/lib/supabase/admin"
import { copyrightComplaintSchema } from "@/lib/validation"
import { getAdminUserId } from "@/lib/actions/admin-guard"
import { Database } from "@/types/database"

const db: any = supabaseAdmin

export type CopyrightComplaintRow =
  Database["public"]["Tables"]["copyright_complaints"]["Row"]

export interface ComplaintSubmitResult {
  error: string | null
  complaint: CopyrightComplaintRow | null
}

export async function submitCopyrightComplaint(
  input: {
    complainant_name: string
    complainant_email: string
    complainant_company?: string | null
    copyright_work: string
    infringing_url: string
    statement: string
    good_faith: boolean
    accuracy: boolean
    signature: string
    image_id?: string | null
  },
): Promise<ComplaintSubmitResult> {
  const parsed = copyrightComplaintSchema.safeParse({
    complainant_name: input.complainant_name,
    complainant_email: input.complainant_email,
    complainant_company: input.complainant_company ?? undefined,
    copyright_work: input.copyright_work,
    infringing_url: input.infringing_url,
    statement: input.statement,
    good_faith: input.good_faith,
    accuracy: input.accuracy,
    signature: input.signature,
  })
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e: any) => e.message).join(", "),
      complaint: null,
    }
  }

  // Resolve the affected image, if identifiable, so the complaint can be
  // linked and the image flagged. Accepts a UUID, a /image/<slug> path, or a
  // full URL containing one. Unresolvable values are stored as unlinked.
  const imageId = await resolveComplaintImageId(input.image_id, parsed.data.infringing_url)

  const { data, error } = await db
    .from("copyright_complaints")
    .insert({
      image_id: imageId,
      complainant_name: parsed.data.complainant_name,
      complainant_email: parsed.data.complainant_email,
      complainant_company: parsed.data.complainant_company ?? null,
      copyright_work: parsed.data.copyright_work,
      infringing_url: parsed.data.infringing_url,
      statement: parsed.data.statement,
      good_faith: parsed.data.good_faith,
      accuracy: parsed.data.accuracy,
      signature: parsed.data.signature,
      status: "open",
    })
    .select()
    .single()

  if (error) {
    console.error("copyright_complaints insert failed:", error.message)
    return { error: "We could not submit your complaint right now. Please try again later.", complaint: null }
  }

  // Takedown workflow step 1: immediately flag the affected image as
  // disputed and unpublish it while an administrator reviews the complaint.
  // It stays out of the public gallery, sitemap, and downloads until the
  // complaint is rejected or the rights are cleared by an admin.
  if (imageId) {
    await db
      .from("images")
      .update({ copyright_status: "disputed", status: "draft", published_at: null })
      .eq("id", imageId)
  }

  return { error: null, complaint: data as CopyrightComplaintRow }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function resolveComplaintImageId(
  rawImageId: string | null | undefined,
  infringingUrl: string,
): Promise<string | null> {
  const candidates: string[] = []
  const pushSlugCandidate = (value: string) => {
    const match = value.match(/\/image\/([a-z0-9]+(?:-[a-z0-9]+)*)/i)
    if (match) candidates.push(match[1])
  }

  if (rawImageId && UUID_RE.test(rawImageId.trim())) {
    return rawImageId.trim()
  }
  if (rawImageId) pushSlugCandidate(rawImageId)
  pushSlugCandidate(infringingUrl)

  for (const slug of candidates) {
    const { data } = await db.from("images").select("id").eq("slug", slug).maybeSingle()
    if (data?.id) return data.id as string
  }
  return null
}

export async function getCopyrightComplaints(): Promise<CopyrightComplaintRow[]> {
  // Contains complainant personal data: administrators only.
  await getAdminUserId()
  const { data, error } = await db
    .from("copyright_complaints")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) return []
  return (data ?? []) as CopyrightComplaintRow[]
}

export interface ComplaintWithImage {
  id: string
  image_id: string | null
  complainant_name: string
  complainant_email: string
  complainant_company: string | null
  copyright_work: string
  infringing_url: string
  statement: string
  good_faith: boolean
  accuracy: boolean
  signature: string
  status: string
  admin_notes: string | null
  resolved_at: string | null
  created_at: string
  image: { id: string; title: string; slug: string } | null
}

export async function getCopyrightComplaintsWithImages(): Promise<
  ComplaintWithImage[]
> {
  // Contains complainant personal data and linked images: administrators only.
  await getAdminUserId()
  const { data, error } = await db
    .from("copyright_complaints")
    .select(`, images(id, title, slug)`)
    .order("created_at", { ascending: false })
  if (error) return []
  return (data ?? []) as ComplaintWithImage[]
}

export interface ResolveComplaintResult {
  error: string | null
}

export async function resolveCopyrightComplaint(
  id: string,
  status: "resolved" | "rejected",
  adminNotes?: string | null,
): Promise<ResolveComplaintResult> {
  await getAdminUserId()
  const { data: complaint, error: fetchError } = await db
    .from("copyright_complaints")
    .select("image_id, status")
    .eq("id", id)
    .single()
  if (fetchError) return { error: fetchError.message }

  const { error } = await db
    .from("copyright_complaints")
    .update({
      status,
      admin_notes: adminNotes ?? null,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", id)
  if (error) return { error: error.message }

  // Keep the linked image consistent with the outcome:
  // - resolved (valid): image is removed from the public gallery.
  // - rejected: back to pending review (still a draft until an admin
  //   explicitly clears rights and republishes it).
  const linkedImageId = (complaint as { image_id?: string | null } | null)?.image_id
  if (linkedImageId) {
    if (status === "resolved") {
      await db
        .from("images")
        .update({ copyright_status: "removed", status: "draft", published_at: null })
        .eq("id", linkedImageId)
    } else {
      await db
        .from("images")
        .update({ copyright_status: "pending" })
        .eq("id", linkedImageId)
    }
  }
  return { error: null }
}

export async function markImageCopyrightRemoved(imageId: string): Promise<{
  error: string | null
}> {
  await getAdminUserId()
  const { error } = await db
    .from("images")
    .update({ copyright_status: "removed", status: "draft", published_at: null })
    .eq("id", imageId)
  return { error: error ? error.message : null }
}

export async function markImageCopyrightCleared(imageId: string): Promise<{
  error: string | null
}> {
  await getAdminUserId()
  const { error } = await db
    .from("images")
    .update({ copyright_status: "cleared" })
    .eq("id", imageId)
  return { error: error ? error.message : null }
}
