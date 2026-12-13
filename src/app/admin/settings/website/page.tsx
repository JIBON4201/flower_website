"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  getSettings,
  updateSettings,
  uploadLogo,
  updateLogoSettings,
} from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import Layout from "@/app/admin/layout"

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)

  const load = useCallback(async () => {
    const data = await getSettings()
    setSettings(data)
    setLogoUrl(getLogoUrl(data))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget as HTMLFormElement)
    const { error } = await updateSettings({
      site_name: (form.get("site_name") as string) || "Visual Gallery",
      site_description: (form.get("site_description") as string) || null,
      default_seo_title: (form.get("default_seo_title") as string) || null,
      default_seo_description: (form.get("default_seo_description") as string) || null,
    })
    setLoading(false)
    if (error) {
      setMessage({ text: error, type: "error" })
    } else {
      setMessage({ text: "Settings saved.", type: "success" })
      await load()
    }
  }

  const handleLogoUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!logoFile) return
    setLoading(true)
    const { error, path } = await uploadLogo(logoFile)
    if (error || !path) {
      setMessage({ text: error || "Logo upload failed.", type: "error" })
      setLoading(false)
      return
    }
    const { error: saveError } = await updateLogoSettings(path)
    setLoading(false)
    if (saveError) {
      setMessage({ text: saveError, type: "error" })
    } else {
      setLogoFile(null)
      setMessage({ text: "Logo uploaded.", type: "success" })
      await load()
    }
  }

  if (!settings) return null

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Website settings</h1>
          <p className="text-muted-foreground">Configure site name, description, SEO defaults, and logo.</p>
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
          <div className="lg:col-span-2">
            <form onSubmit={handleSave} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Site identity</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="site_name">Site name</Label>
                    <Input id="site_name" defaultValue={settings.site_name} name="site_name" className="w-full" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="site_description">Site description</Label>
                    <Textarea id="site_description" defaultValue={settings.site_description ?? ""} name="site_description" rows={3} className="w-full" />
                  </div>
                  <div className="space-y-2">
                    <Label>Logo</Label>
                    <div className="flex items-center gap-3">
                      {logoUrl ? (
                        <img src={logoUrl} alt="Logo" className="h-12 w-auto rounded-md" />
                      ) : (
                        <div className="h-12 w-12 rounded-md border border-input bg-secondary flex items-center justify-center text-xs text-muted-foreground">No logo</div>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/svg+xml"
                        onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-muted-foreground"
                      />
                      {logoFile && (
                        <Button type="button" size="sm" onClick={handleLogoUpload} disabled={loading}>
                          {loading ? "Uploading…" : "Upload logo"}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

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
                {loading ? "Saving…" : "Save settings"}
              </Button>
            </form>
          </div>

          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>Storage</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-medium">Bucket</div>
                  <div className="text-sm text-muted-foreground">gallery</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium">Structure</div>
                  <div className="text-xs text-muted-foreground">
                    originals/ &middot; optimized/ &middot; thumbnails/ &middot; site-assets/logos/
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium">Max file size</div>
                  <div className="text-sm text-muted-foreground">15 MB</div>
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium">Allowed types</div>
                  <div className="text-xs text-muted-foreground">
                    JPEG, PNG, WebP, AVIF
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  )
}

