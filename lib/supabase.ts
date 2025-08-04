import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          role: "user" | "admin"
          full_name: string | null
          created_at: string
        }
        Insert: {
          id: string
          email?: string | null
          role?: "user" | "admin"
          full_name?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string | null
          role?: "user" | "admin"
          full_name?: string | null
          created_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          created_at?: string
        }
      }
      books: {
        Row: {
          id: string
          title: string
          author: string
          description: string | null
          image_url: string | null
          category_id: string | null
          available: boolean
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          author: string
          description?: string | null
          image_url?: string | null
          category_id?: string | null
          available?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          author?: string
          description?: string | null
          image_url?: string | null
          category_id?: string | null
          available?: boolean
          created_at?: string
        }
      }
      rentals: {
        Row: {
          id: string
          user_id: string
          book_id: string
          rent_date: string
          return_date: string
          returned: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          book_id: string
          rent_date: string
          return_date: string
          returned?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          book_id?: string
          rent_date?: string
          return_date?: string
          returned?: boolean
          created_at?: string
        }
      }
    }
  }
}
