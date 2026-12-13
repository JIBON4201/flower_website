import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY

let _client: ReturnType<typeof createClient<Database>> | null = null

function getClient(): ReturnType<typeof createClient<Database>> {
  if (!_client) {
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error(
        "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables",
      )
    }
    _client = createClient<Database>(supabaseUrl, supabaseAnonKey)
  }
  return _client
}

/**
 * Public Supabase client (anon key). Safe for client and server use.
 *
 * Created lazily so importing this module never throws when public env vars
 * are unavailable at build time (e.g. Next.js page-data collection).
 * Validation happens only on first use.
 */
export const supabase = new Proxy({} as ReturnType<typeof createClient<Database>>, {
  get(_, prop) {
    return (getClient() as any)[prop]
  },
})

export type { Database }
