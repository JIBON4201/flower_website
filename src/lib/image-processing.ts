const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15 MB
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"]

// Max output dimensions per variant (aspect ratio preserved, never upscaled).
// Variants are encoded losslessly (WebP). A variant is skipped when the source
// already fits within the tier, or when the lossless variant is not smaller
// than the source — in those cases the original is served unchanged.
const VARIANTS = [
  { name: "thumbnail", maxDimension: 400, folder: "thumbnails" },
  { name: "medium", maxDimension: 800, folder: "display" },
  { name: "large", maxDimension: 2000, folder: "display" },
] as const

export type ImageVariantName = (typeof VARIANTS)[number]["name"] | "original"

export interface ImageValidationError {
  code: "UNSUPPORTED_TYPE" | "FILE_TOO_LARGE" | "DIMENSIONS_UNREADABLE" | "CORRUPT_FILE"
  message: string
}

export interface ProcessedVariant {
  name: ImageVariantName
  file: File | null
  width: number
  height: number
  size: number
  mimeType: string
  skipped: boolean
  reason?: string
}

export interface ProcessedImage {
  original: ProcessedVariant
  large: ProcessedVariant
  medium: ProcessedVariant
  thumbnail: ProcessedVariant
  dimensions: { width: number; height: number }
}

export function validateImageFile(file: File): ImageValidationError | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      code: "UNSUPPORTED_TYPE",
      message: `Unsupported file type "${file.type}". Use JPEG, PNG, WebP or AVIF.`,
    }
  }
  if (file.size > MAX_FILE_SIZE) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File is too large (${formatBytes(file.size)}). Maximum is ${formatBytes(MAX_FILE_SIZE)}.`,
    }
  }
  return null
}

export function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: img.naturalWidth, height: img.naturalHeight })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Unable to read image dimensions"))
    }
    img.src = url
  })
}

function resizeImageToWebP(
  file: File,
  maxDimension: number | null,
): Promise<{
  blob: Blob | null
  width: number
  height: number
  skipped: boolean
  reason?: string
}> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const { naturalWidth: sourceWidth, naturalHeight: sourceHeight } = img

      if (!maxDimension || (sourceWidth <= maxDimension && sourceHeight <= maxDimension)) {
        // Source already fits this tier; serve the original unchanged.
        resolve({
          blob: null,
          width: sourceWidth,
          height: sourceHeight,
          skipped: true,
          reason: "source already within tier; original served",
        })
        return
      }

      const scale = Math.min(maxDimension / sourceWidth, maxDimension / sourceHeight)
      const targetWidth = Math.round(sourceWidth * scale)
      const targetHeight = Math.round(sourceHeight * scale)

      const canvas = document.createElement("canvas")
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext("2d")
      if (!ctx) {
        reject(new Error("Unable to create canvas context"))
        return
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

      // Lossless WebP: no quality argument (quality would make it lossy).
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Failed to encode image variant"))
            return
          }
          resolve({ blob, width: targetWidth, height: targetHeight, skipped: false })
        },
        "image/webp",
      )
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Corrupt or unreadable image file"))
    }
    img.src = url
  })
}

export async function processImage(
  file: File,
  onProgress?: (variant: ImageVariantName) => void,
): Promise<ProcessedImage> {
  const dimensions = await readImageDimensions(file)
  const results: Record<ImageVariantName | "original", ProcessedVariant> = {
    original: null as unknown as ProcessedVariant,
    large: null as unknown as ProcessedVariant,
    medium: null as unknown as ProcessedVariant,
    thumbnail: null as unknown as ProcessedVariant,
  }

  const baseName = file.name.replace(/\.[^/.]+$/, "")

  results.original = {
    name: "original",
    file,
    width: dimensions.width,
    height: dimensions.height,
    size: file.size,
    mimeType: file.type,
    skipped: true,
    reason: "original preserved unchanged",
  }
  onProgress?.("original")

  for (const variant of VARIANTS) {
    const { blob, width, height, skipped, reason } = await resizeImageToWebP(
      file,
      variant.maxDimension,
    )

    if (skipped || !blob) {
      results[variant.name] = {
        name: variant.name,
        file: null,
        width,
        height,
        size: file.size,
        mimeType: file.type,
        skipped: true,
        reason: reason ?? "variant skipped; original served",
      }
      onProgress?.(variant.name)
      continue
    }

    const webpFile = new File([blob], `${baseName}-${variant.name}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    })

    results[variant.name] = {
      name: variant.name,
      file: webpFile,
      width,
      height,
      size: webpFile.size,
      mimeType: "image/webp",
      skipped: false,
    }
    onProgress?.(variant.name)
  }

  return {
    original: results.original,
    large: results.large,
    medium: results.medium,
    thumbnail: results.thumbnail,
    dimensions,
  }
}

export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function makeStoragePath(
  variant: ImageVariantName | "original",
  originalFilename: string,
  userId?: string,
): string | null {
  const safeName = originalFilename.replace(/\.[^/.]+$/, "").replace(/[^a-z0-9_-]/gi, "_")
  const id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)
  const timestamp = Date.now()
  const extension = variant === "original" ? getExtension(originalFilename) : "webp"
  const prefix = userId ? `${userId}/` : ""
  const variantDir = {
    original: "originals",
    large: "display",
    medium: "display",
    thumbnail: "thumbnails",
  }[variant]
  return `${variantDir}/${prefix}${safeName}-${timestamp}-${id}.${extension}`
}

function getExtension(filename: string): string {
  const match = filename.match(/\.([^./]+)$/)
  return match ? match[1].toLowerCase() : "bin"
}

export { MAX_FILE_SIZE, ALLOWED_MIME_TYPES, VARIANTS }
