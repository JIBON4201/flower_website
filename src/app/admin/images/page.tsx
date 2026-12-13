"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getAdminImages,
  setPublishStatus,
  deleteImage,
} from "@/lib/actions/images"
import { getCategories } from "@/lib/actions/categories"
import { formatBytes } from "@/lib/format"
import Layout from "@/app/admin/layout"

export default function ImagesPage() {
  const [cursor, setCursor] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<any[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])

  const load = useCallback(async (append = false) => {
    setLoading(true)
    const result = await getAdminImages({
      limit: 24,
      cursor,
      status: (statusFilter as "draft" | "published" | null) || undefined,
      search: search || undefined,
    })
    setData((prev) => (append ? [...prev, ...result.data] : result.data))
    setCursor(result.nextCursor)
    setHasMore(!!result.nextCursor)
    setLoading(false)
  }, [cursor, statusFilter, search])

  useEffect(() => {
    load(false)
  }, [load])

  useEffect(() => {
    getCategories().then((cs) => setCategories(cs))
  }, [])

  const handlePublish = async (id: string, status: "draft" | "published") => {
    await setPublishStatus({ id, status })
    await load(false)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this image and its variants?")) return
    await deleteImage(id)
    await load(false)
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Manage images</h1>
            <p className="text-muted-foreground">
              Edit, publish, draft, or delete gallery images.
            </p>
          </div>
          <Link href="/admin/upload" className="inline-flex items-center gap-2">
            <Button>Upload images</Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div className="relative">
            <Input
              placeholder="Search title, description, slug…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCursor(null)
                load(false)
              }}
              className="pl-10"
            />
          </div>
          <div className="relative">
            <Select
              value={statusFilter || ""}
              onChange={(e) => {
                setStatusFilter(e.target.value || null)
                setCursor(null)
                load(false)
              }}
            >
              <option value="">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="pb-3 text-muted-foreground">Image</th>
                <th className="pb-3 text-muted-foreground">Title</th>
                <th className="pb-3 text-muted-foreground">Category</th>
                <th className="pb-3 text-muted-foreground text-right">Size</th>
                <th className="pb-3 text-muted-foreground text-right">Status</th>
                <th className="pb-3 text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.length === 0 && !loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    No images found.
                  </td>
                </tr>
              ) : (
                data.map((image: any) => (
                  <tr key={image.id} className="hover:bg-secondary group">
                    <td className="py-4">
                      {image.thumbnail_path ? (
                        <img
                          src={`https://placeholder.com/40`}
                          alt=""
                          className="w-16 h-16 rounded-md object-cover"
                          style={{ display: "none" }}
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-md border border-input bg-secondary flex items-center justify-center text-xs text-muted-foreground">
                          No thumbnail
                        </div>
                      )}
                    </td>
                    <td className="py-4">
                      <div className="font-medium">{image.title}</div>
                      <div className="text-xs text-muted-foreground">
                        /image/{image.slug}
                      </div>
                    </td>
                    <td className="py-4">
                      <span className="text-xs text-muted-foreground">
                        {image.categories?.name ?? "Uncategorized"}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <span className="text-muted-foreground">
                        {formatBytes(image.file_size)}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <Badge
                        variant={
                          image.status === "published" ? "default" : "secondary"
                        }
                        className="text-xs"
                        onClick={() =>
                          handlePublish(
                            image.id,
                            image.status === "published" ? "draft" : "published",
                          )
                        }
                      >
                        {image.status}
                      </Badge>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/images/${image.id}`}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => handleDelete(image.id)}
                          className="text-xs text-destructive hover:bg-destructive/10 rounded px-2 py-1 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {hasMore && !loading && (
          <div className="text-center py-6">
            <Button onClick={() => load(true)} disabled={loading}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </Layout>
  )
}
