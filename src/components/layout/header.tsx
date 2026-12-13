"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import { logout } from "@/lib/actions/auth"
import { Button } from "@/components/ui/button"
import { Search, SlidersHorizontal } from "lucide-react"

export function Header({ siteName, logoUrl }: { siteName: string; logoUrl: string | null }) {
  const router = useRouter()
  const [session, setSession] = useState<boolean | null>(null)

  useEffect(() => {
    let mounted = true
    supabase.auth.getSession().then(({ data }: { data: { session: any } }) => {
      if (mounted) setSession(!!data.session)
    })
    const sub = supabase.auth.onAuthStateChange(() => {
      supabase.auth.getSession().then(({ data }: { data: { session: any } }) => {
        if (mounted) setSession(!!data.session)
      })
    })
    return () => {
      mounted = false
      sub.data.subscription.unsubscribe()
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    router.push("/")
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex max-w-7xl mx-auto items-center justify-between gap-3 px-4 py-3 md:px-8 md:py-3.5">
        <div className="flex items-center gap-2">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-8 w-auto block" />
          ) : null}
          <Link
            href="/"
            className="text-xl font-semibold tracking-tight"
            onClick={(e) => {
              if (session) e.preventDefault()
            }}
          >
            {siteName || "Visual Gallery"}
          </Link>
        </div>

        <div className="flex items-center gap-2 md:flex-1 md:max-w-[420px]">
          <form
            action="/search"
            method="GET"
            className="flex items-center gap-2 rounded-md border border-input bg-secondary px-3 py-1.5 md:px-3.5 w-full"
          >
            <button
              type="submit"
              className="text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              name="q"
              type="search"
              placeholder="Search images…"
              className="bg-transparent border-none outline-none px-2 text-sm w-full placeholder:text-muted-foreground md:placeholder:text-sm"
            />
          </form>

          <Link
            href="/explore"
            className="hidden sm:flex items-center gap-1.5 rounded-md border border-input bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-secondary/80 transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
          </Link>
        </div>

        <div className="flex items-center gap-1">
          {session ? (
            <>
              <Link
                href="/admin/dashboard"
                className="hidden sm:flex text-xs font-medium hover:text-primary transition-colors"
              >
                Dashboard
              </Link>
              <Button
                size="sm"
                onClick={handleLogout}
                className="text-xs px-3 py-1.5"
              >
                Log out
              </Button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  )
}
