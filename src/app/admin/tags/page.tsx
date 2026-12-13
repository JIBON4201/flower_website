"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createTag, deleteTag, getTags, updateTag } from "@/lib/actions/tags"
import Layout from "@/app/admin/layout"

export default function TagsPage() {
  const [items, setItems] = useState<{ id: string; name: string; slug: string }[]>([])
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)

  const load = useCallback(async () => {
    const data = await getTags()
    setItems(data)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { error } = await createTag({ name, slug })
    setLoading(false)
    if (error) {
      setMessage({ text: error, type: "error" })
    } else {
      setName("")
      setSlug("")
      setMessage({ text: "Tag created.", type: "success" })
      await load()
    }
  }

  const handleSave = async (item: { id: string; name: string; slug: string }) => {
    const { error } = await updateTag(item.id, { name: item.name, slug: item.slug })
    if (error) setMessage({ text: error, type: "error" })
    else setMessage({ text: "Tag updated.", type: "success" })
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this tag?")) return
    const { error } = await deleteTag(id)
    if (error) setMessage({ text: error, type: "error" })
    else {
      setMessage({ text: "Tag deleted.", type: "success" })
      await load()
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tags</h1>
          <p className="text-muted-foreground">Tag images for filtering and discovery.</p>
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

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="tag_name">Name</Label>
            <Input id="tag_name" value={name} onChange={(e) => setName(e.target.value)} required className="w-full" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tag_slug">Slug</Label>
            <Input id="tag_slug" value={slug} onChange={(e) => setSlug(e.target.value)} required className="w-full" />
          </div>
          <div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Creating…" : "Create tag"}
            </Button>
          </div>
        </form>

        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id} className="p-4">
              <CardHeader className="flex flex-row items-center justify-between p-0 mb-3">
                <div>
                  <CardTitle className="text-sm">{item.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{item.slug}</p>
                </div>
              </CardHeader>
              <CardContent className="p-0 pt-2">
                <div className="flex gap-2">
                  <Input
                    defaultValue={item.name}
                    className="flex-1"
                    onChange={(e) => {
                      item.name = e.target.value
                    }}
                  />
                  <Input
                    defaultValue={item.slug}
                    className="w-40"
                    onChange={(e) => {
                      item.slug = e.target.value
                    }}
                  />
                  <Button type="button" size="sm" onClick={() => handleSave(item)}>
                    Save
                  </Button>
                  <Button type="button" size="sm" variant="destructive" onClick={() => handleDelete(item.id)}>
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground">No tags yet.</p>
          )}
        </div>
      </div>
    </Layout>
  )
}

