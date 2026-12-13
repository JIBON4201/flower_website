'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { submitContactMessage } from "@/lib/actions/contact"

export function ContactForm() {
  const [status, setStatus] = useState<{ text: string; type: "success" | "error" } | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setStatus(null)
    const { error } = await submitContactMessage({
      name: (formData.get("name") as string) ?? "",
      email: (formData.get("email") as string) ?? "",
      subject: (formData.get("subject") as string) ?? "",
      message: (formData.get("message") as string) ?? "",
    })
    setIsPending(false)
    if (error) {
      setStatus({ text: error, type: "error" })
    } else {
      setStatus({ text: "Thank you — your message has been sent.", type: "success" })
    }
  }

  return (
    <form action={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" placeholder="Your name" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="you@example.com" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" name="subject" placeholder="How can we help?" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" rows={5} placeholder="Your message…" required className="w-full" />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Sending…" : "Send message"}
      </Button>
      {status && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            status.type === "success"
              ? "border-green/50 bg-green/50 text-green-900"
              : "border-destructive/50 bg-destructive/50 text-destructive"
          }`}
        >
          {status.text}
        </div>
      )}
    </form>
  )
}
