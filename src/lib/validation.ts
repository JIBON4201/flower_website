import { z } from "zod"

export const imageSlugSchema = z
  .string()
  .min(1, "Slug is required")
  .max(200, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: "Slug must contain only lowercase letters, numbers, and single hyphens",
  })

export const uploadMetadataSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is too long"),
  slug: imageSlugSchema,
  description: z.string().trim().max(2000, "Description is too long").optional().or(z.literal("")),
  alt_text: z.string().trim().max(200, "Alt text is too long").optional().or(z.literal("")),
  category_id: z.string().uuid({ message: "Invalid category" }).optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
  seo_title: z.string().trim().max(200, "SEO title is too long").optional().or(z.literal("")),
  seo_description: z.string().trim().max(300, "SEO description is too long").optional().or(z.literal("")),
  tag_ids: z.array(z.string().uuid()).optional(),
  source_url: z.string().trim().url({ message: "Invalid source URL" }).optional().or(z.literal("")),
  copyright_owner: z.string().trim().max(200, "Copyright owner is too long").optional().or(z.literal("")),
  license: z.string().trim().max(100, "License is too long").optional().or(z.literal("")),
  usage_permission: z.string().trim().max(500, "Usage permission is too long").optional().or(z.literal("")),
  copyright_status: z.enum(["pending", "cleared", "disputed", "removed"]).optional(),
})

export const contactMessageSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
  email: z.string().trim().email({ message: "Invalid email address" }).max(200),
  subject: z.string().trim().min(1, "Subject is required").max(200, "Subject is too long"),
  message: z.string().trim().min(1, "Message is required").max(5000, "Message is too long"),
})

export const copyrightComplaintSchema = z.object({
  complainant_name: z.string().trim().min(1, "Name is required").max(200),
  complainant_email: z.string().trim().email({ message: "Invalid email address" }).max(200),
  complainant_company: z.string().trim().max(200).optional().or(z.literal("")),
  copyright_work: z.string().trim().min(1, "Copyright work is required").max(1000),
  infringing_url: z.string().trim().url({ message: "Invalid URL" }).max(500),
  statement: z.string().trim().min(1, "Statement is required").max(5000),
  good_faith: z.boolean().refine((v) => v === true, {
    message: "You must confirm the complaint is made in good faith",
  }),
  accuracy: z.boolean().refine((v) => v === true, {
    message: "You must confirm the information is accurate",
  }),
  signature: z.string().trim().min(1, "Signature is required").max(200),
})

export type ContactMessage = z.infer<typeof contactMessageSchema>
export type CopyrightComplaint = z.infer<typeof copyrightComplaintSchema>
export type UploadMetadata = z.infer<typeof uploadMetadataSchema>
export type SettingsInput = z.infer<typeof settingsSchema>
export type CategoryInput = z.infer<typeof categorySchema>
export type TagInput = z.infer<typeof tagSchema>

export const settingsSchema = z.object({
  site_name: z.string().min(1).max(120),
  site_description: z.string().max(300).optional(),
  default_seo_title: z.string().max(200).optional(),
  default_seo_description: z.string().max(300).optional(),
})

export const categorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: imageSlugSchema,
  description: z.string().max(500).optional(),
})

export const tagSchema = z.object({
  name: z.string().min(1).max(50),
  slug: imageSlugSchema,
})
