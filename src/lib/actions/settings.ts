'use server'

import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { Database } from "@/types/database"
import { settingsSchema } from "@/lib/validation"

const adminDb: any = supabaseAdmin

type SettingsRow = Database["public"]["Tables"]["site_settings"]["Row"]

async function getAdminUserId(): Promise<string> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) {
    throw new Error("Unauthorized: sign in as administrator")
  }
  const { data: admin } = await adminDb
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .single()
  if (!admin) {
    throw new Error("Forbidden: account is not authorized as administrator")
  }
  return user.id
}

async function getSettingsRow(): Promise<SettingsRow | null> {
  const { data } = await adminDb.from("site_settings").select("*").limit(1).maybeSingle()
  return data as SettingsRow | null
}

export async function getSettings(): Promise<SettingsRow | null> {
  const settings = await getSettingsRow()
  if (settings) return settings

  const { data } = await adminDb
    .from("site_settings")
    .insert({ site_name: "Visual Gallery" })
    .select()
    .single()
  return data as SettingsRow | null
}

export interface SettingsResult {
  error: string | null
  settings: SettingsRow | null
}

export async function updateSettings(
  input: {
    site_name?: string
    site_description?: string | null
    default_seo_title?: string | null
    default_seo_description?: string | null
  },
): Promise<SettingsResult> {
  await getAdminUserId()
  const parsed = settingsSchema.safeParse({
    site_name: input.site_name,
    site_description: input.site_description,
    default_seo_title: input.default_seo_title,
    default_seo_description: input.default_seo_description,
  })
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e: any) => e.message).join(", "),
      settings: null,
    }
  }

  const fields: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  }
  if (input.site_name !== undefined) fields.site_name = input.site_name
  if (input.site_description !== undefined) fields.site_description = input.site_description
  if (input.default_seo_title !== undefined) fields.default_seo_title = input.default_seo_title
  if (input.default_seo_description !== undefined) {
    fields.default_seo_description = input.default_seo_description
  }

  const settings = await getSettingsRow()
  const { data, error } = await adminDb
    .from("site_settings")
    .update(fields)
    .eq("id", settings?.id ?? "00000000-0000-0000-0000-000000000000")
    .select()
    .single()

  if (error) return { error: error.message, settings: null }
  return { error: null, settings: data as SettingsRow }
}

export async function uploadLogo(file: File): Promise<{ error: string | null; path: string | null }> {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"]
  const maxSize = 2 * 1024 * 1024
  if (!allowed.includes(file.type)) {
    return { error: "Unsupported logo type. Use JPEG, PNG, WebP or SVG.", path: null }
  }
  if (file.size > maxSize) {
    return { error: "Logo is too large. Maximum is 2 MB.", path: null }
  }

  await getAdminUserId()

  const extension = file.name.split(".").pop()?.toLowerCase() ?? "bin"
  const path = `site-assets/logos/logo-${Date.now()}-${crypto.randomUUID?.() ?? Math.random().toString(36)}.${extension}`

  const { error } = await adminDb.storage.from("gallery").upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  })

  if (error) return { error: error.message, path: null }
  return { error: null, path }
}

export async function updateLogoSettings(path: string): Promise<SettingsResult> {
  await getAdminUserId()
  const settings = await getSettingsRow()
  const { data, error } = await adminDb
    .from("site_settings")
    .update({ logo_path: path, updated_at: new Date().toISOString() })
    .eq("id", settings?.id ?? "00000000-0000-0000-0000-000000000000")
    .select()
    .single()
  if (error) return { error: error.message, settings: null }
  return { error: null, settings: data as SettingsRow }
}
