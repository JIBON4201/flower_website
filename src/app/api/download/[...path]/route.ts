import { createClient } from "@/lib/supabase/server"
import { supabaseAdmin } from "@/lib/supabase/admin"
import { NextResponse } from "next/server"
import type { Database } from "@/types/database"

type ImageRow = Database["public"]["Tables"]["images"]["Row"]

const ALLOWED_PREFIXES = ["originals/", "optimized/", "thumbnails/"]

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: pathParts } = await params
  const imagePath = pathParts.join("/")

  if (!ALLOWED_PREFIXES.some((prefix) => imagePath.startsWith(prefix))) {
    return new NextResponse("Not found", { status: 404 })
  }

  const { data: image, error } = await supabaseAdmin
    .from("images")
    .select("original_filename, mime_type, status")
    .eq("original_path", imagePath)
    .maybeSingle<ImageRow>()

  if (error || !image || image.status !== "published") {
    return new NextResponse("Not found", { status: 404 })
  }

  // Never serve downloads for images under copyright dispute or removal.
  if (image.copyright_status === "disputed" || image.copyright_status === "removed") {
    return new NextResponse("Not found", { status: 404 })
  }

  const { data: file, error: downloadError } = await supabaseAdmin.storage
    .from("gallery")
    .download(imagePath)

  if (downloadError || !file) {
    return new NextResponse("Not found", { status: 404 })
  }

  const headers = new Headers()
  headers.set("Content-Type", image.mime_type || "application/octet-stream")
  headers.set(
    "Content-Disposition",
    `attachment; filename="${encodeURIComponent(image.original_filename)}"`,
  )
  headers.set("Cache-Control", "public, max-age=31536000, immutable")

  return new NextResponse(file as unknown as BodyInit, { headers })
}
