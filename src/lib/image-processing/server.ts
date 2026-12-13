import sharp from "sharp"

// Max output dimensions per variant (aspect ratio preserved, never upscaled).
// Only downscaled variants are stored. When the source is already smaller than
// a variant's max dimension, the original is served for that tier (no separate
// file, no quality loss, no enlargement).
export const DISPLAY_VARIANTS = [
  { name: "thumbnail", maxDimension: 400, folder: "thumbnails" },
  { name: "medium", maxDimension: 800, folder: "display" },
  { name: "large", maxDimension: 2000, folder: "display" },
] as const

export type DisplayVariantName = (typeof DISPLAY_VARIANTS)[number]["name"]

export interface DisplayVariantResult {
  name: DisplayVariantName
  // Present only when skipped === false. When skipped, the original image
  // serves this tier unchanged (no new file is stored).
  buffer?: Buffer
  width?: number
  height?: number
  size?: number
  mimeType?: string
  path?: string
  skipped: boolean
  reason?: string
}

export interface DisplayVariants {
  thumbnail: DisplayVariantResult
  medium: DisplayVariantResult
  large: DisplayVariantResult
}

// Build a storage path mirroring the client-side convention: uniquely named,
// immutable, folder-split by variant.
export function makeDisplayStoragePath(
  variant: DisplayVariantName,
  originalFilename: string,
): string {
  const safeName = originalFilename
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-z0-9_-]/gi, "_")
  const id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
  const timestamp = Date.now()
  const folder = DISPLAY_VARIANTS.find((v) => v.name === variant)!.folder
  return `${folder}/${safeName}-${timestamp}-${id}.webp`
}

/**
 * Generate lossless WebP display variants from an image buffer.
 *
 * Each variant is only produced when the source exceeds the variant's max
 * dimension (downscaling). Variants are never upscaled. A variant is skipped
 * (and the original serves that tier) when downscaling would not produce a
 * smaller file or when the source is already small enough — this keeps the
 * original file untouched and avoids storing lossless WebP that is larger than
 * the source JPEG.
 */
export async function generateDisplayVariants(
  buffer: Buffer,
  originalFilename: string,
): Promise<DisplayVariants> {
  const source = sharp(buffer)
  const metadata = await source.metadata()
  const sourceWidth = metadata.width ?? 0
  const sourceHeight = metadata.height ?? 0
  const sourceSize = buffer.length

  const results: DisplayVariants = {
    thumbnail: makeSkipped("thumbnail", "not generated"),
    medium: makeSkipped("medium", "not generated"),
    large: makeSkipped("large", "not generated"),
  }

  for (const variant of DISPLAY_VARIANTS) {
    if (sourceWidth <= variant.maxDimension && sourceHeight <= variant.maxDimension) {
      // Source already fits this tier; serve the original unchanged.
      results[variant.name] = makeSkipped(
        variant.name,
        "source already within tier; original served",
      )
      continue
    }

    const { buffer: outBuffer, width, height, size } = await resizeLosslessWebP(
      buffer,
      variant.maxDimension,
    )

    // Practical judgment: only keep the variant if it is smaller than the
    // source. Lossless WebP of a near-source-resolution image can be larger
    // than the original JPEG; in that case keep the original.
    if (size >= sourceSize) {
      results[variant.name] = makeSkipped(
        variant.name,
        "lossless variant not smaller than source; original served",
      )
      continue
    }

    results[variant.name] = {
      name: variant.name,
      buffer: outBuffer,
      width,
      height,
      size,
      mimeType: "image/webp",
      path: makeDisplayStoragePath(variant.name, originalFilename),
      skipped: false,
    }
  }

  return results
}

function makeSkipped(
  name: DisplayVariantName,
  reason: string,
): DisplayVariantResult {
  return { name, skipped: true, reason }
}

async function resizeLosslessWebP(
  buffer: Buffer,
  maxDimension: number,
): Promise<{ buffer: Buffer; width: number; height: number; size: number }> {
  const out = await sharp(buffer)
    .resize(maxDimension, maxDimension, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ lossless: true, quality: 100 })
    .toBuffer({ resolveWithObject: true })
  return {
    buffer: out.data,
    width: out.info.width,
    height: out.info.height,
    size: out.data.length,
  }
}

export { sharp }
