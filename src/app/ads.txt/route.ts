import { NextResponse } from "next/server"

export async function GET() {
  const line = "google.com, pub-9967218548609891, DIRECT, f08c47fec0942fa0"
  return new NextResponse(line, {
    status: 200,
    headers: {
      "content-type": "text/plain",
      "cache-control": "public, max-age=86400",
    },
  })
}
