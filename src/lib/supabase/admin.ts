import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

const supabaseUrl = process.env.SUPABASE_SERVICE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl) {
  throw new Error("Missing SUPABASE_SERVICE_URL or NEXT_PUBLIC_SUPABASE_URL environment variable")
}

if (!serviceRoleKey) {
  throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable (server-only)")
}

/**
 * Server-only Supabase admin client using the service-role key.
 *
 * NEVER import or instantiate this in browser code. The service-role key
 * bypasses Row Level Security and must only be used in server components,
 * route handlers, and middleware.
 */
export const supabaseAdmin = createClient<Database>(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export type { Database }
