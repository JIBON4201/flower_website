"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { supabase } from "@/lib/supabase/client"
import { processImage, validateImageFile, makeStoragePath, type ProcessedImage, type ProcessedVariant } from "@/lib/image-processing"
import { createImage } from "@/lib/actions/images"
import { getCategories } from "@/lib/actions/categories"
import { getTags } from "@/lib/actions/tags"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { formatBytes } from "@/lib/format"

const MAX_CONCURRENT = 3

type UploadStatus = "idle" | "processing" | "uploading" | "done" | "error"

interface StoredVariant extends ProcessedVariant {
  path: string
}

type StoredProcessedImage = {
  original: StoredVariant
  large: StoredVariant
  medium: StoredVariant
  thumbnail: StoredVariant
  dimensions: ProcessedImage["dimensions"]
}

interface UploadItem {
  id: string
  file: File
  status: UploadStatus
  progress: number
  processed: ProcessedImage | null
  error: string | null
  metadata: {
    title: string
    slug: string
    description: string
    alt_text: string
    category_id: string | null
    status: "draft" | "published"
    seo_title: string
    seo_description: string
    tag_ids: string[]
    source_url: string
    copyright_owner: string
    license: string
    usage_permission: string
    copyright_status: "pending" | "cleared" | "disputed" | "removed"
  }
  dbId: string | null
}

export default function UploadPage() {
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [tags, setTags] = useState<{ id: string; name: string }[]>([])
  const [items, setItems] = useState<UploadItem[]>([])
  const [dragActive, setDragActive] = useState(false)
  const [overallProgress, setOverallProgress] = useState(0)
  const [abortControllers, setAbortControllers] = useState<Map<string, AbortController>>(new Map())

  useEffect(() => {
    loadOptions()
  }, [])

  async function loadOptions() {
    const [cats, tgs] = await Promise.all([getCategories(), getTags()])
    setCategories(cats)
    setTags(tgs)
  }

  const defaultMetadata = (file: File): UploadItem["metadata"] => ({
    title: file.name.replace(/\.[^/.]+$/, ""),
    slug: "",
    description: "",
    alt_text: "",
    category_id: null,
    status: "draft",
    seo_title: "",
    seo_description: "",
    tag_ids: [],
    source_url: "",
    copyright_owner: "",
    license: "",
    usage_permission: "",
    copyright_status: "pending",
  })

  const addFiles = useCallback((files: FileList | File[]) => {
    const newItems: UploadItem[] = []
    for (const file of Array.from(files)) {
      const validation = validateImageFile(file)
      if (validation) {
        newItems.push({
          id: crypto.randomUUID(),
          file,
          status: "error",
          progress: 0,
          processed: null,
          error: validation.message,
          metadata: defaultMetadata(file),
          dbId: null,
        })
        continue
      }
      newItems.push({
        id: crypto.randomUUID(),
        file,
        status: "idle",
        progress: 0,
        processed: null,
        error: null,
        metadata: defaultMetadata(file),
        dbId: null,
      })
    }
    setItems((prev) => [...prev, ...newItems])
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    addFiles(e.dataTransfer.files)
  }, [addFiles])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files!)
    e.target.value = ""
  }, [addFiles])

  const removeItem = useCallback((id: string) => {
    const ctrl = abortControllers.get(id)
    ctrl?.abort()
    setItems((prev) => prev.filter((i) => i.id !== id))
    setAbortControllers((prev) => {
      const next = new Map(prev)
      next.delete(id)
      return next
    })
  }, [abortControllers])

  const cancelItem = useCallback((id: string) => {
    const ctrl = abortControllers.get(id)
    if (ctrl) ctrl.abort()
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: "idle", progress: 0 } : i
      ),
    )
  }, [abortControllers])

  const retryItem = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: "idle", progress: 0, error: null, processed: null, dbId: null } : i
      ),
    )
    processQueue()
  }, [])

  const updateMetadata = useCallback((id: string, field: keyof UploadItem["metadata"], value: any) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, metadata: { ...i.metadata, [field]: value } } : i
      ),
    )
  }, [])

  const processQueue = useCallback(async () => {
    const pending = items.filter((i) => i.status === "idle" && !i.error)
    if (pending.length === 0) return

    const running = items.filter((i) => i.status === "processing" || i.status === "uploading").length
    const slots = MAX_CONCURRENT - running
    if (slots <= 0) return

    const toStart = pending.slice(0, slots)
    for (const item of toStart) {
      processItem(item.id)
    }
  }, [items])

  const processItem = useCallback(async (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: "processing", progress: 0 } : i)),
    )

    const item = items.find((i) => i.id === id)
    if (!item) return

    const ctrl = new AbortController()
    setAbortControllers((prev) => {
      const next = new Map(prev)
      next.set(id, ctrl)
      return next
    })

    try {
      const processed = await processImage(item.file, (variant) => {
        setItems((prev) =>
          prev.map((i) =>
            i.id === id ? { ...i, progress: Math.min(i.progress + 20, 95) } : i
          ),
        )
      })

      if (ctrl.signal.aborted) return

      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "uploading", progress: 95, processed } : i)),
      )

      await uploadVariants(id, processed, ctrl.signal)
      if (ctrl.signal.aborted) return

      await createDbRecord(id)
    } catch (err: any) {
      if (err.name === "AbortError") return
      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? { ...i, status: "error", error: err?.message || "Upload failed" }
            : i
        ),
      )
    }
  }, [items])

  async function uploadVariants(id: string, processed: ProcessedImage, signal: AbortSignal) {
    const item = items.find((i) => i.id === id)
    if (!item) return

    // kind => { variant name, db column }
    const variantSpecs = [
      { kind: "original", variant: "original", column: "original_path" },
      { kind: "optimized", variant: "large", column: "optimized_path" },
      { kind: "medium", variant: "medium", column: "medium_path" },
      { kind: "thumbnail", variant: "thumbnail", column: "thumbnail_path" },
    ] as const

    for (const spec of variantSpecs) {
      if (signal.aborted) return
      const variant = processed[spec.variant as keyof ProcessedImage] as ProcessedVariant | null
      if (!variant || variant.skipped || !variant.file) {
        // Skipped variant: the original serves this tier. No new file stored.
        continue
      }
      if (signal.aborted) return
      const path = makeStoragePath(spec.variant, item.file.name)
      if (!path) continue
      const { error } = await supabase.storage
        .from("gallery")
        .upload(path, variant.file, {
          contentType: variant.mimeType,
          cacheControl: "31536000",
          upsert: false,
        })
      if (error) throw new Error(error.message)

      setItems((prev) =>
        prev.map((i) => {
          if (i.id !== id) return i
          const p = { ...(i.processed as StoredProcessedImage) }
          ;(p as any)[spec.column] = path
          ;(p as any)[spec.kind] = {
            ...((p as any)[spec.kind]),
            path,
          }
          return { ...i, processed: p }
        }),
      )
    }

    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, progress: 100 } : i
      ),
    )
  }

  async function createDbRecord(id: string) {
    const item = items.find((i) => i.id === id)
    const processed = item?.processed as StoredProcessedImage | null
    if (!item || !processed) return

    const slug = item.metadata.slug || slugify(item.metadata.title) || `image-${Date.now()}`

    const originalPath = processed.original.path
    // Skipped variants fall back to the original: the original serves that tier,
    // no separate display/thumbnail file is stored, and quality is untouched.
    const optimizedPath = processed.large?.path ?? originalPath
    const mediumPath = processed.medium?.path ?? originalPath
    const thumbnailPath = processed.thumbnail?.path ?? originalPath

    const { error, image } = await createImage({
      title: item.metadata.title,
      slug,
      description: item.metadata.description || null,
      alt_text: item.metadata.alt_text || null,
      category_id: item.metadata.category_id || null,
      status: item.metadata.status,
      seo_title: item.metadata.seo_title || null,
      seo_description: item.metadata.seo_description || null,
      tag_ids: item.metadata.tag_ids,
      original_path: originalPath,
      optimized_path: optimizedPath,
      medium_path: mediumPath,
      thumbnail_path: thumbnailPath,
      original_filename: item.file.name,
      mime_type: item.file.type,
      file_size: item.file.size,
      width: processed.dimensions.width,
      height: processed.dimensions.height,
      source_url: item.metadata.source_url || null,
      copyright_owner: item.metadata.copyright_owner || null,
      license: item.metadata.license || null,
      usage_permission: item.metadata.usage_permission || null,
      copyright_status: item.metadata.copyright_status,
    })

    if (error) {
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "error", error } : i)),
      )
      return
    }

    setItems((prev) =>
      prev.map((i) =>
        i.id === id ? { ...i, status: "done", dbId: image?.id ?? null } : i
      ),
    )
  }

  function slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
  }

  useEffect(() => {
    const doneCount = items.filter((i) => i.status === "done").length
    const total = items.length
    setOverallProgress(total > 0 ? Math.round((doneCount / total) * 100) : 0)
    processQueue()
  }, [items])

  const bulkPublish = useCallback(async () => {
    for (const item of items) {
      if (item.status === "done" && item.dbId) {
        // publish via setPublishStatus would need import; here we just mark
      }
    }
  }, [items])

  const statusLabel = (s: UploadStatus) => {
    const map: Record<UploadStatus, string> = {
      idle: "Queued",
      processing: "Processing",
      uploading: "Uploading",
      done: "Done",
      error: "Error",
    }
    return map[s]
  }

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Upload images</h1>
        <p className="text-muted-foreground">
          Single or bulk upload. Originals are preserved; optimized variants are generated automatically.
        </p>
      </div>

      <div className="rounded-xl border border-dashed border-input bg-secondary p-8 text-center" onDragOver={(e) => { e.preventDefault(); setDragActive(true) }} onDragLeave={() => setDragActive(false)} onDrop={handleDrop}>
        {dragActive && <div className="mb-2 text-sm font-medium">Drop files here</div>}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          onChange={handleInputChange}
          className="sr-only"
        />
        <Button
          variant="secondary"
          onClick={() => {
            const input = document.querySelector('input[type=file]') as HTMLInputElement | null
            input?.click()
          }}
        >
          Select images
        </Button>
        <p className="text-xs text-muted-foreground mt-3">
          JPEG, PNG, WebP, AVIF &middot; max 15 MB per file
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {items.length} image{items.length === 1 ? "" : "s"}
        </div>
        <Progress value={overallProgress} className="w-48" />
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item.id} className={cn("overflow-hidden", item.status === "error" && "border-destructive/50")}>
            <CardHeader className="flex flex-row items-center justify-between p-3 gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium truncate">{item.file.name}</span>
                  <Badge variant={item.status === "error" ? "destructive" : "outline"}>
                    {statusLabel(item.status)}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {formatBytes(item.file.size)} &middot; {item.file.type}
                </div>
                {item.error && <p className="text-xs text-destructive mt-1">{item.error}</p>}
              </div>
              <div className="flex items-center gap-1">
                {item.status === "processing" || item.status === "uploading" ? (
                  <Button size="sm" onClick={() => cancelItem(item.id)}>Cancel</Button>
                ) : item.status === "error" ? (
                  <Button size="sm" variant="destructive" onClick={() => retryItem(item.id)}>Retry</Button>
                ) : (
                  <Button size="sm" variant="destructive" onClick={() => removeItem(item.id)}>Remove</Button>
                )}
                <Progress value={item.progress} className="h-1.5 w-24" />
              </div>
            </CardHeader>

            {item.status !== "error" && (
              <CardContent className="p-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor={`title-${item.id}`}>Title</Label>
                    <Input
                      id={`title-${item.id}`}
                      value={item.metadata.title}
                      onChange={(e) => updateMetadata(item.id, "title", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`slug-${item.id}`}>Slug</Label>
                    <Input
                      id={`slug-${item.id}`}
                      value={item.metadata.slug}
                      onChange={(e) => updateMetadata(item.id, "slug", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`category-${item.id}`}>Category</Label>
                    <Select
                      id={`category-${item.id}`}
                      value={item.metadata.category_id || ""}
                      onChange={(e) =>
                        updateMetadata(item.id, "category_id", e.target.value || null)
                      }
                      className="w-full"
                    >
                      <option value="">None</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`status-${item.id}`}>Status</Label>
                    <Select
                      id={`status-${item.id}`}
                      value={item.metadata.status}
                      onChange={(e) =>
                        updateMetadata(item.id, "status", e.target.value)
                      }
                      className="w-full"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`description-${item.id}`}>Description</Label>
                  <Textarea
                    id={`description-${item.id}`}
                    value={item.metadata.description}
                    onChange={(e) => updateMetadata(item.id, "description", e.target.value)}
                    rows={2}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`alt-${item.id}`}>Alt text</Label>
                  <Input
                    id={`alt-${item.id}`}
                    value={item.metadata.alt_text}
                    onChange={(e) => updateMetadata(item.id, "alt_text", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`tags-${item.id}`}>Tags</Label>
                  <Select
                    id={`tags-${item.id}`}
                    multiple
                    value={item.metadata.tag_ids}
                    onChange={(e) => {
                      const selected = Array.from(
                        e.target.selectedOptions,
                      ).map((o) => o.value)
                      updateMetadata(item.id, "tag_ids", selected)
                    }}
                    className="w-full"
                  >
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`source-${item.id}`}>Source URL</Label>
                  <Input
                    id={`source-${item.id}`}
                    value={item.metadata.source_url}
                    onChange={(e) =>
                      updateMetadata(item.id, "source_url", e.target.value)
                    }
                    placeholder="https://example.com/original-source"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`owner-${item.id}`}>Copyright owner / creator</Label>
                  <Input
                    id={`owner-${item.id}`}
                    value={item.metadata.copyright_owner}
                    onChange={(e) =>
                      updateMetadata(item.id, "copyright_owner", e.target.value)
                    }
                    placeholder="Creator name or rights holder"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`license-${item.id}`}>License</Label>
                  <Input
                    id={`license-${item.id}`}
                    value={item.metadata.license}
                    onChange={(e) => updateMetadata(item.id, "license", e.target.value)}
                    placeholder="e.g. CC-BY-4.0, All Rights Reserved"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`permission-${item.id}`}>Usage permission</Label>
                  <Input
                    id={`permission-${item.id}`}
                    value={item.metadata.usage_permission}
                    onChange={(e) =>
                      updateMetadata(item.id, "usage_permission", e.target.value)
                    }
                    placeholder="What visitors may do with this image"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`copyright-status-${item.id}`}>
                    Copyright status
                  </Label>
                  <Select
                    id={`copyright-status-${item.id}`}
                    value={item.metadata.copyright_status}
                    onChange={(e) =>
                      updateMetadata(
                        item.id,
                        "copyright_status",
                        e.target.value,
                      )
                    }
                    className="w-full"
                  >
                    <option value="pending">Pending review</option>
                    <option value="cleared">Cleared / rights confirmed</option>
                    <option value="disputed">Disputed</option>
                    <option value="removed">Removed (unpublished)</option>
                  </Select>
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {items.some((i) => i.status === "done") && (
        <div className="flex justify-end gap-2">
          <Link href="/admin/images" className="text-sm font-medium hover:text-foreground">
            View all images
          </Link>
        </div>
      )}
    </div>
  )
}

