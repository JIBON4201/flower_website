"use client"

import { notFound } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatBytes } from "@/lib/format"
import Image from "next/image"
import { getSupabasePublicUrl } from "@/lib/supabase/urls"
import {
  getAdminImageById,
  updateImage,
  deleteImage,
} from "@/lib/actions/images"
import { getCategories } from "@/lib/actions/categories"
import { getTags } from "@/lib/actions/tags"

export default async function EditImagePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [tags, setTags] = useState<{ id: string; name: string }[]>([])
  const [image, setImage] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)

  async function load() {
    const [img, cats, tgs] = await Promise.all([
      getAdminImageById(id),
      getCategories(),
      getTags(),
    ])
    if (!img) {
      notFound()
    }
    setImage(img)
    setCategories(cats)
    setTags(tgs)
  }

  useEffect(() => {
    load()
  }, [id])

  const selectedTagIds = (image?.image_tags ?? []).map((it: any) => it.tag_id)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const form = new FormData(e.currentTarget as HTMLFormElement)
    const { error } = await updateImage(id, {
      title: (form.get("title") as string) || "",
      slug: (form.get("slug") as string) || "",
      description: (form.get("description") as string) || null,
      alt_text: (form.get("alt_text") as string) || null,
      category_id: (form.get("category_id") as string) || null,
      status: ((form.get("status") as "draft" | "published") || "draft"),
      seo_title: (form.get("seo_title") as string) || null,
      seo_description: (form.get("seo_description") as string) || null,
      source_url: (form.get("source_url") as string) || null,
      copyright_owner: (form.get("copyright_owner") as string) || null,
      license: (form.get("license") as string) || null,
      usage_permission: (form.get("usage_permission") as string) || null,
      copyright_status: (form.get("copyright_status") as
        | "pending"
        | "cleared"
        | "disputed"
        | "removed") || "pending",
      tag_ids: selectedTagIds,
    })
    setSaving(false)
    if (error) {
      setMessage({ text: error, type: "error" })
    } else {
      setMessage({ text: "Saved successfully.", type: "success" })
      await load()
    }
  }

  const handleDelete = async () => {
    if (!window.confirm("Delete this image and all its variants?")) return
    const { error } = await deleteImage(id)
    if (error) {
      setMessage({ text: error, type: "error" })
    } else {
      window.location.href = "/admin/images"
    }
  }

  if (!image) return null

  const imageUrl = image.optimized_path
    ? getSupabasePublicUrl(image.optimized_path)
    : getSupabasePublicUrl(image.original_path)

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit image</h1>
          <p className="text-muted-foreground">Update metadata and publishing status.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/image/${image.slug}`} className="text-sm font-medium hover:text-foreground">
            View on site
          </Link>
          <Button variant="destructive" onClick={handleDelete} disabled={saving}>
            Delete image
          </Button>
        </div>
      </div>

      {message && (
        <div className={`rounded-md border px-4 py-3 text-sm ${
          message.type === "success"
            ? "border-green/50 bg-green/50 text-green-900"
            : "border-destructive/50 bg-destructive/50 text-destructive"
        }`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card>
            <CardContent className="p-4">
              <img
                src={imageUrl}
                alt={image.alt_text || image.title}
                className="w-full h-auto rounded-md object-cover"
                style={{ maxHeight: "400px", objectFit: "contain" }}
                loading="lazy"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {image.width} × {image.height} &middot; {formatBytes(image.file_size)}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input id="title" defaultValue={image.title} name="title" required className="w-full" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">Slug</Label>
                  <Input id="slug" defaultValue={image.slug} name="slug" required className="w-full" />
                  <p className="text-xs text-muted-foreground">
                    Used in the image URL (e.g. /image/{image.slug}).
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" defaultValue={image.description ?? ""} name="description" rows={4} className="w-full" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="alt_text">Alt text</Label>
                  <Input id="alt_text" defaultValue={image.alt_text ?? ""} name="alt_text" className="w-full" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category_id">Category</Label>
                    <Select id="category_id" defaultValue={image.category_id ?? ""} name="category_id" className="w-full">
                      <option value="">None</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select id="status" defaultValue={image.status} name="status" className="w-full">
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>SEO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="seo_title">SEO title</Label>
                  <Input id="seo_title" defaultValue={image.seo_title ?? ""} name="seo_title" className="w-full" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="seo_description">SEO meta description</Label>
                  <Textarea id="seo_description" defaultValue={image.seo_description ?? ""} name="seo_description" rows={3} className="w-full" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tags</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="tag_ids">Tags</Label>
                  <Select id="tag_ids" multiple defaultValue={selectedTagIds} name="tag_ids" className="w-full">
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Copyright &amp; source</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="source_url">Source URL</Label>
                  <Input
                    id="source_url"
                    defaultValue={image.source_url ?? ""}
                    name="source_url"
                    placeholder="https://example.com/original-source"
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground">
                    Original source or creator page where the image was obtained.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="copyright_owner">Copyright owner / creator</Label>
                  <Input
                    id="copyright_owner"
                    defaultValue={image.copyright_owner ?? ""}
                    name="copyright_owner"
                    placeholder="Creator name or rights holder"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="license">License</Label>
                  <Input
                    id="license"
                    defaultValue={image.license ?? ""}
                    name="license"
                    placeholder="e.g. CC-BY-4.0, All Rights Reserved"
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="usage_permission">Usage permission</Label>
                  <Textarea
                    id="usage_permission"
                    defaultValue={image.usage_permission ?? ""}
                    name="usage_permission"
                    rows={3}
                    className="w-full"
                    placeholder="What visitors may do with this image…"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="copyright_status">Copyright status</Label>
                  <Select
                    id="copyright_status"
                    defaultValue={image.copyright_status ?? "pending"}
                    name="copyright_status"
                    className="w-full"
                  >
                    <option value="pending">Pending review</option>
                    <option value="cleared">Cleared / rights confirmed</option>
                    <option value="disputed">Disputed</option>
                  <option value="removed">Removed (unpublished)</option>
                </Select>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
