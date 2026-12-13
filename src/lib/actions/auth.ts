'use server'

import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

export async function logout(): Promise<{ error: string | null }> {
  const supabase = await createClient()
  const { error } = await supabase.auth.signOut()
  if (error) return { error: error.message }
  return { error: null }
}

export async function requireAdminRedirect(): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/admin/login")
  }
  const { data: admin } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle()
  if (!admin) {
    redirect("/admin/login?error=unauthorized")
  }
}
