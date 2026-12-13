import { NextResponse } from "next/server"

// ads.txt endpoint. The website owner sets the exact ads.txt line supplied by
// their AdSense account via the ADSENSE_ADS_TXT environment variable (e.g.
// "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0").
//
// No fake publisher ID is published. Until the owner configures the variable,
// this returns an empty body so no misleading or placeholder content is served.
export async function GET() {
  const line = process.env.ADSENSE_ADS_TXT ?? ""
  return new NextResponse(line, {
    status: 200,
    headers: {
      "content-type": "text/plain",
      "cache-control": "public, max-age=86400",
    },
  })
}
