import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

const supabaseUrl =
  process.env.SUPABASE_SERVICE_URL ??
  process.env.SUPABASE_URL ??
  process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

let _client: ReturnType<typeof createClient<Database>> | null = null

function getClient(): ReturnType<typeof createClient<Database>> {
  if (!_client) {
    if (!supabaseUrl) {
      throw new Error("Missing SUPABASE_SERVICE_URL or NEXT_PUBLIC_SUPABASE_URL environment variable")
    }
    if (!serviceRoleKey) {
      throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY environment variable (server-only)")
    }
    _client = createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  }
  return _client
}

/**
 * Server-only Supabase admin client using the service-role key.
 *
 * NEVER import or instantiate this in browser code. The service-role key
 * bypasses Row Level Security and must only be used in server components,
 * route handlers, and middleware.
 *
 * The client is created lazily so importing this module never throws when
 * service-role env vars are unavailable at build time (e.g. during static
 * page-data collection). Validation happens only on first use.
 */
export const supabaseAdmin = new Proxy({} as ReturnType<typeof createClient<Database>>, {
  get(_, prop) {
    return (getClient() as any)[prop]
  },
})

export type { Database }
