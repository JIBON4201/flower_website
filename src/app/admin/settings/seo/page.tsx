"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getSettings, updateSettings } from "@/lib/actions/settings"
import Layout from "@/app/admin/layout"

export default function SettingsSeoPage() {
  const [settings, setSettings] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)

  const load = useCallback(async () => {
    const data = await getSettings()
    setSettings(data)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget as HTMLFormElement)
    const { error } = await updateSettings({
      default_seo_title: (form.get("default_seo_title") as string) || null,
      default_seo_description: (form.get("default_seo_description") as string) || null,
    })
    setLoading(false)
    if (error) {
      setMessage({ text: error, type: "error" })
    } else {
      setMessage({ text: "SEO settings saved.", type: "success" })
      await load()
    }
  }

  if (!settings) return null

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SEO settings</h1>
          <p className="text-muted-foreground">Default meta tags used across the site.</p>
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

        <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>Default SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="default_seo_title">Default SEO title</Label>
                <Input id="default_seo_title" defaultValue={settings.default_seo_title ?? ""} name="default_seo_title" className="w-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="default_seo_description">Default SEO meta description</Label>
                <Textarea id="default_seo_description" defaultValue={settings.default_seo_description ?? ""} name="default_seo_description" rows={3} className="w-full" />
              </div>
            </CardContent>
          </Card>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Saving…" : "Save SEO settings"}
          </Button>
        </form>
      </div>
    </Layout>
  )
}

