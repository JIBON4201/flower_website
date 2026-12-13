import { getSettings } from "@/lib/actions/settings"
import { getLogoUrl } from "@/lib/supabase/urls"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"

export const instant = false

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/upload", label: "Upload images" },
  { href: "/admin/images", label: "Manage images" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/tags", label: "Tags" },
  { href: "/admin/copyright-complaints", label: "Copyright complaints" },
  { href: "/admin/settings/seo", label: "SEO settings" },
  { href: "/admin/settings/website", label: "Website settings" },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col h-full">
      <header className="border-b border-border bg-background px-6 py-4 flex items-center justify-between">
        <Link href="/admin/dashboard" className="font-semibold text-lg">
          Visual Gallery &mdash; Admin
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            View site
          </Link>
          <form action="/api/auth/logout" method="POST">
            <button className="text-xs text-destructive hover:bg-destructive/10 rounded px-2 py-1.5 transition-colors">
              Log out
            </button>
          </form>
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-64 border-r border-border bg-secondary flex-none">
          <nav className="p-4 space-y-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>
      </div>
    </div>
  )
}

