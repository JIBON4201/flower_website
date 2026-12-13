'use server'

import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { slugify } from "@/lib/image-processing"
import { Database } from "@/types/database"
import { tagSchema } from "@/lib/validation"

type TagRow = Database["public"]["Tables"]["tags"]["Row"]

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

export async function getTags(): Promise<TagRow[]> {
  const { data, error } = await db.from("tags").select("*").order("name", { ascending: true })
  if (error) return []
  return (data ?? []) as TagRow[]
}

export interface TagResult {
  error: string | null
  tag: TagRow | null
}

export async function createTag(
  input: { name: string; slug?: string },
): Promise<TagResult> {
  await getAdminUserId()
  const parsed = tagSchema.safeParse({
    name: input.name,
    slug: input.slug ?? slugify(input.name),
  })
  if (!parsed.success) {
    return { error: parsed.error.issues.map((e: any) => e.message).join(", "), tag: null }
  }

  const { data, error } = await db
    .from("tags")
    .insert({ name: parsed.data.name, slug: parsed.data.slug })
    .select()
    .single()

  if (error) return { error: error.message, tag: null }
  return { error: null, tag: data as TagRow }
}

export async function updateTag(
  id: string,
  input: { name?: string; slug?: string },
): Promise<TagResult> {
  await getAdminUserId()
  const fields: Record<string, unknown> = {}
  if (input.name !== undefined) fields.name = input.name
  if (input.slug !== undefined) fields.slug = input.slug

  const { data, error } = await db
    .from("tags")
    .update(fields)
    .eq("id", id)
    .select()
    .single()

  if (error) return { error: error.message, tag: null }
  return { error: null, tag: data as TagRow }
}

export async function deleteTag(id: string): Promise<{ error: string | null }> {
  await getAdminUserId()
  const { error } = await db.from("tags").delete().eq("id", id)
  return { error: error ? error.message : null }
}
