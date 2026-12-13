'use server'

import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"

/**
 * Verifies the current session belongs to an authorized administrator.
 * Server-only: must be called from Server Actions / Route Handlers before
 * any service-role (RLS-bypassing) operation, especially on data that
 * contains visitor-submitted personal information.
 */
export async function getAdminUserId(): Promise<string> {
  const sessionClient = await createClient()
  const {
    data: { user },
    error,
  } = await sessionClient.auth.getUser()
  if (error || !user) {
    throw new Error("Unauthorized: sign in as administrator")
  }
  const { data: admin } = await supabaseAdmin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .single()
  if (!admin) {
    throw new Error("Forbidden: account is not authorized as administrator")
  }
  return user.id
}
