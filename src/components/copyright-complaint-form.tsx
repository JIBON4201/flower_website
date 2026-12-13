'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { submitCopyrightComplaint } from "@/lib/actions/copyright"

function CheckboxField({
  id,
  label,
  name,
  checked,
  onChange,
}: {
  id: string
  label: string
  name: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start gap-2 space-y-2">
      <Checkbox id={id} name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Label htmlFor={id} className="text-sm leading-relaxed">
        {label}
      </Label>
    </div>
  )
}

export function CopyrightComplaintForm() {
  const [status, setStatus] = useState<{ text: string; type: "success" | "error" } | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [goodFaith, setGoodFaith] = useState(false)
  const [accuracy, setAccuracy] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setStatus(null)
    const { error } = await submitCopyrightComplaint({
      complainant_name: (formData.get("complainant_name") as string) ?? "",
      complainant_email: (formData.get("complainant_email") as string) ?? "",
      complainant_company: (formData.get("complainant_company") as string) ?? undefined,
      copyright_work: (formData.get("copyright_work") as string) ?? "",
      infringing_url: (formData.get("infringing_url") as string) ?? "",
      statement: (formData.get("statement") as string) ?? "",
      good_faith: goodFaith,
      accuracy: accuracy,
      signature: (formData.get("signature") as string) ?? "",
      image_id: (formData.get("image_id") as string) || undefined,
    })
    setIsPending(false)
    if (error) {
      setStatus({ text: error, type: "error" })
    } else {
      setStatus({ text: "Thank you — your copyright complaint has been submitted and will be reviewed.", type: "success" })
    }
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="complainant_name">Your full name</Label>
        <Input id="complainant_name" name="complainant_name" placeholder="Jane Doe" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="complainant_email">Email address</Label>
        <Input id="complainant_email" name="complainant_email" type="email" placeholder="you@example.com" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="complainant_company">Company or organization (optional)</Label>
        <Input id="complainant_company" name="complainant_company" placeholder="Example Inc." className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="image_id">Image URL or ID affected (optional)</Label>
        <Input id="image_id" name="image_id" placeholder="/image/slug-or-image-id" className="w-full" />
        <p className="text-xs text-muted-foreground">
          Provide the URL of the specific image page you believe infringes your copyright.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="copyright_work">Description of the copyrighted work</Label>
        <Textarea id="copyright_work" name="copyright_work" rows={4} placeholder="e.g. Photograph titled 'Sunrise' created by me on…" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="infringing_url">URL of the allegedly infringing material</Label>
        <Input id="infringing_url" name="infringing_url" type="url" placeholder="https://example.com/image/slug" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="statement">Statement of good-faith belief</Label>
        <Textarea id="statement" name="statement" rows={4} placeholder="I have a good-faith belief that use of the material…" required className="w-full" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signature">Your signature (typed full name)</Label>
        <Input id="signature" name="signature" placeholder="Jane Doe" required className="w-full" />
      </div>

      <fieldset className="border border-input rounded-lg p-4 bg-background">
        <legend className="px-2 text-sm font-medium text-muted-foreground">Legal confirmations</legend>
        <div className="space-y-3">
          <CheckboxField
            id="good_faith"
            label="I have a good-faith belief that use of the copyrighted material described above, in the manner complained of, is not authorized by the copyright owner, its agent, or the law."
            name="good_faith"
            checked={goodFaith}
            onChange={setGoodFaith}
          />
          <CheckboxField
            id="accuracy"
            label="The information in this notification is accurate, and under penalty of perjury, I am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed."
            name="accuracy"
            checked={accuracy}
            onChange={setAccuracy}
          />
        </div>
      </fieldset>

      <Button type="submit" disabled={isPending || (!goodFaith && !accuracy)}>
        {isPending ? "Submitting…" : "Submit copyright complaint"}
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
