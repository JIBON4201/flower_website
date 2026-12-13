import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { getImageStats } from "@/lib/actions/images"
import { getCategories } from "@/lib/actions/categories"
import { getAdminImages } from "@/lib/actions/images"
import { createClient } from "@/lib/supabase/server"
import Layout from "@/app/admin/layout"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { formatBytes } from "@/lib/format"

export const instant = false

export default async function DashboardPage() {
  const [settings, stats, categories, recent] = await Promise.all([
    getSettings(),
    getImageStats(),
    getCategories(),
    getAdminImages({ limit: 5 }),
  ])

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Manage your gallery images, categories, and site settings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total images" value={stats.total} />
          <StatCard title="Published" value={stats.published} />
          <StatCard title="Drafts" value={stats.draft} />
          <StatCard title="Categories" value={categories.length} />
        </div>

        <div className="grid grid-cols-1 lg:col-span-3 gap-6">
          <div className="col-span-1 lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle>Recent uploads</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recent.data.length > 0 ? (
                    recent.data.map((image) => (
                      <div key={image.id} className="flex items-center gap-4">
                        <img
                          src={image.thumbnail_path
                            ? `https://placeholder.com/40`
                            : ""}
                          alt=""
                          className="w-12 h-12 rounded-md object-cover"
                          style={{ display: "none" }}
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium">{image.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {image.status} &middot; {formatBytes(image.file_size)}
                          </div>
                        </div>
                        <Link
                          href={`/admin/images/${image.id}`}
                          className="text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          Edit
                        </Link>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No uploads yet.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  )
}

function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between py-4">
        <div>
          <CardTitle className="text-sm font-medium">{title}</CardTitle>
          <CardDescription className="text-xs">{value.toLocaleString()}</CardDescription>
        </div>
      </CardHeader>
    </Card>
  )
}

