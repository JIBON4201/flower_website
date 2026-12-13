export type ImageStatus = "draft" | "published"

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          slug: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          description?: string | null
          created_at?: string
        }
      }
      image_tags: {
        Row: {
          image_id: string
          tag_id: string
        }
        Insert: {
          image_id: string
          tag_id: string
        }
        Update: {
          image_id?: string
          tag_id?: string
        }
      }
      images: {
        Row: {
          id: string
          title: string
          slug: string
          description: string | null
          alt_text: string | null
          original_path: string
          optimized_path: string | null
          medium_path: string | null
          thumbnail_path: string | null
          original_filename: string
          mime_type: string
          file_size: number
          width: number
          height: number
          category_id: string | null
          status: ImageStatus
          seo_title: string | null
          seo_description: string | null
          views: number
          created_at: string
          updated_at: string
          published_at: string | null
          source_url: string | null
          copyright_owner: string | null
          license: string | null
          usage_permission: string | null
          copyright_status: "pending" | "cleared" | "disputed" | "removed"
        }
        Insert: {
          id?: string
          title: string
          slug: string
          description?: string | null
          alt_text?: string | null
          original_path: string
          optimized_path?: string | null
          medium_path?: string | null
          thumbnail_path?: string | null
          original_filename: string
          mime_type: string
          file_size: number
          width: number
          height: number
          category_id?: string | null
          status?: ImageStatus
          seo_title?: string | null
          seo_description?: string | null
          views?: number
          created_at?: string
          updated_at?: string
          published_at?: string | null
          source_url?: string | null
          copyright_owner?: string | null
          license?: string | null
          usage_permission?: string | null
          copyright_status?: "pending" | "cleared" | "disputed" | "removed"
        }
        Update: {
          id?: string
          title?: string
          slug?: string
          description?: string | null
          alt_text?: string | null
          original_path?: string
          optimized_path?: string | null
          medium_path?: string | null
          thumbnail_path?: string | null
          original_filename?: string
          mime_type?: string
          file_size?: number
          width?: number
          height?: number
          category_id?: string | null
          status?: ImageStatus
          seo_title?: string | null
          seo_description?: string | null
          views?: number
          created_at?: string
          updated_at?: string
          published_at?: string | null
          source_url?: string | null
          copyright_owner?: string | null
          license?: string | null
          usage_permission?: string | null
          copyright_status?: "pending" | "cleared" | "disputed" | "removed"
        }
      }
      site_settings: {
        Row: {
          id: string
          site_name: string
          site_description: string | null
          logo_path: string | null
          default_seo_title: string | null
          default_seo_description: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          site_name: string
          site_description?: string | null
          logo_path?: string | null
          default_seo_title?: string | null
          default_seo_description?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          site_name?: string
          site_description?: string | null
          logo_path?: string | null
          default_seo_title?: string | null
          default_seo_description?: string | null
          updated_at?: string
        }
      }
      tags: {
        Row: {
          id: string
          name: string
          slug: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          created_at?: string
        }
      }
      image_views: {
        Row: {
          id: string
          image_id: string
          viewed_at: string
        }
        Insert: {
          id?: string
          image_id: string
          viewed_at?: string
        }
        Update: {
          id?: string
          image_id?: string
          viewed_at?: string
        }
      }
      contact_messages: {
        Row: {
          id: string
          name: string
          email: string
          subject: string
          message: string
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          subject: string
          message: string
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          subject?: string
          message?: string
          status?: string
          created_at?: string
        }
      }
      copyright_complaints: {
        Row: {
          id: string
          image_id: string | null
          complainant_name: string
          complainant_email: string
          complainant_company: string | null
          copyright_work: string
          infringing_url: string
          statement: string
          good_faith: boolean
          accuracy: boolean
          signature: string
          status: string
          admin_notes: string | null
          resolved_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          image_id?: string | null
          complainant_name: string
          complainant_email: string
          complainant_company?: string | null
          copyright_work: string
          infringing_url: string
          statement: string
          good_faith?: boolean
          accuracy?: boolean
          signature: string
          status?: string
          admin_notes?: string | null
          resolved_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          image_id?: string | null
          complainant_name?: string
          complainant_email?: string
          complainant_company?: string | null
          copyright_work?: string
          infringing_url?: string
          statement?: string
          good_faith?: boolean
          accuracy?: boolean
          signature?: string
          status?: string
          admin_notes?: string | null
          resolved_at?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      image_status: ImageStatus
    }
  }
}
