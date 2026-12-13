'use server'

import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { slugify } from "@/lib/image-processing"
import { Database } from "@/types/database"
import { categorySchema } from "@/lib/validation"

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

export async function getCategories(): Promise<CategoryRow[]> {
  const { data, error } = await db.from("categories").select("*").order("name", { ascending: true })
  if (error) return []
  return (data ?? []) as CategoryRow[]
}

export interface CategoryResult {
  error: string | null
  category: CategoryRow | null
}

export async function createCategory(
  input: { name: string; slug?: string; description?: string | null },
): Promise<CategoryResult> {
  await getAdminUserId()
  const parsed = categorySchema.safeParse({
    name: input.name,
    slug: input.slug ?? slugify(input.name),
    description: input.description ?? undefined,
  })
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e: any) => e.message).join(", "),
      category: null,
    }
  }

  const { data, error } = await db
    .from("categories")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
    })
    .select()
    .single()

  if (error) return { error: error.message, category: null }
  return { error: null, category: data as CategoryRow }
}

export async function updateCategory(
  id: string,
  input: { name?: string; slug?: string; description?: string | null },
): Promise<CategoryResult> {
  await getAdminUserId()
  const fields: Record<string, unknown> = {}
  if (input.name !== undefined) fields.name = input.name
  if (input.slug !== undefined) fields.slug = input.slug
  if (input.description !== undefined) fields.description = input.description

  const { data, error } = await db
    .from("categories")
    .update(fields)
    .eq("id", id)
    .select()
    .single()

  if (error) return { error: error.message, category: null }
  return { error: null, category: data as CategoryRow }
}

export async function deleteCategory(id: string): Promise<{ error: string | null }> {
  await getAdminUserId()
  const { error } = await db.from("categories").delete().eq("id", id)
  return { error: error ? error.message : null }
}
