"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import {
  getCopyrightComplaintsWithImages,
  resolveCopyrightComplaint,
} from "@/lib/actions/copyright"
import Layout from "@/app/admin/layout"

type Outcome = "resolved" | "rejected"

interface Complaint {
  id: string
  image_id: string | null
  complainant_name: string
  complainant_email: string
  copyright_work: string
  infringing_url: string
  status: string
  created_at: string
  image: { id: string; title: string; slug: string } | null
}

export default function CopyrightComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState<{
    text: string
    type: "success" | "error"
  } | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const rows = await getCopyrightComplaintsWithImages()
    setComplaints(rows)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleResolve = async (id: string, outcome: Outcome) => {
    const { error } = await resolveCopyrightComplaint(id, outcome)
    if (error) {
      setMessage({ text: error, type: "error" })
      return
    }
    setMessage({
      text: `Complaint ${outcome}. Linked image status updated accordingly.`,
      type: "success",
    })
    await load()
  }

  const statusVariant = (status: string) => {
    switch (status) {
      case "open":
        return "destructive"
      case "reviewing":
        return "secondary"
      case "resolved":
        return "default"
      default:
        return "outline"
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Copyright complaints
          </h1>
          <p className="text-muted-foreground">
            Review and resolve copyright takedown complaints. Images linked to
            an open complaint are unpublished while under review.
          </p>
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

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-border">
                <th className="pb-3 text-muted-foreground">Complaint</th>
                <th className="pb-3 text-muted-foreground">Complainant</th>
                <th className="pb-3 text-muted-foreground">Affected image</th>
                <th className="pb-3 text-muted-foreground text-center">
                  Status
                </th>
                <th className="pb-3 text-muted-foreground text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading || complaints.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    {loading ? "Loading complaints…" : "No copyright complaints."}
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-secondary group">
                    <td className="py-4">
                      <div className="font-medium">{c.copyright_work}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-xs">
                        {c.infringing_url}
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="font-medium">{c.complainant_name}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.complainant_email}
                      </div>
                    </td>
                    <td className="py-4">
                      {c.image ? (
                        <>
                          <div className="font-medium">{c.image.title}</div>
                          <Link
                            href={`/image/${c.image.slug}`}
                            className="text-xs text-muted-foreground hover:text-foreground"
                          >
                            /image/{c.image.slug}
                          </Link>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Image not identified
                        </span>
                      )}
                    </td>
                    <td className="py-4 text-center">
                      <Badge variant={statusVariant(c.status)} className="text-xs">
                        {c.status}
                      </Badge>
                    </td>
                    <td className="py-4 text-right">
                      {c.status === "open" || c.status === "reviewing" ? (
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleResolve(c.id, "rejected")}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleResolve(c.id, "resolved")}
                          >
                            Resolve (remove image)
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {c.status === "resolved" ? "Image removed" : "Closed"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  )
}
