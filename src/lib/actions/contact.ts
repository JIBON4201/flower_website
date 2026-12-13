'use server'

import { supabaseAdmin } from "@/lib/supabase/admin"
import { contactMessageSchema } from "@/lib/validation"
import { getAdminUserId } from "@/lib/actions/admin-guard"
import { Database } from "@/types/database"

const db: any = supabaseAdmin

export interface ContactSubmitResult {
  error: string | null
  message: ContactMessageRow | null
}

export type ContactMessageRow = Database["public"]["Tables"]["contact_messages"]["Row"]

export async function submitContactMessage(
  input: {
    name: string
    email: string
    subject: string
    message: string
  },
): Promise<ContactSubmitResult> {
  const parsed = contactMessageSchema.safeParse(input)
  if (!parsed.success) {
    return {
      error: parsed.error.issues.map((e: any) => e.message).join(", "),
      message: null,
    }
  }

  const { data, error } = await db
    .from("contact_messages")
    .insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "new",
    })
    .select()
    .single()

  if (error) {
    // Do not expose internal database details to public form submissions.
    console.error("contact_messages insert failed:", error.message)
    return { error: "We could not send your message right now. Please try again later.", message: null }
  }

  return { error: null, message: data as ContactMessageRow }
}

export async function getContactMessages(): Promise<ContactMessageRow[]> {
  // Contains visitor names/emails/messages: administrators only.
  await getAdminUserId()
  const { data, error } = await db
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
  if (error) return []
  return (data ?? []) as ContactMessageRow[]
}

export async function markContactMessageRead(id: string): Promise<{ error: string | null }> {
  await getAdminUserId()
  const { error } = await db
    .from("contact_messages")
    .update({ status: "read" })
    .eq("id", id)
  return { error: error ? error.message : null }
}
