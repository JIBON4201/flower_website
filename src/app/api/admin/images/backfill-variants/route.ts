import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { backfillAllMissingVariants } from "@/lib/actions/images"

export async function POST() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: admin } = await supabaseAdmin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .single()
    if (!admin) {
      return NextResponse.json({ error: "Forbidden: administrator required" }, { status: 403 })
    }

    const result = await backfillAllMissingVariants()
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      processed: result.processed,
      skipped: result.skipped,
      results: result.results,
    })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Backfill failed" },
      { status: 500 },
    )
  }
}
