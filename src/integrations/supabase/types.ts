// Genererad från Supabase-projektet (supabase gen types typescript). Uppdatera efter schemaändringar.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      table_bookings: {
        Row: {
          comment: string | null
          created_at: string
          guest_email: string
          guest_name: string
          id: string
          party_size: number
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          guest_email: string
          guest_name: string
          id?: string
          party_size: number
          starts_at: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          guest_email?: string
          guest_name?: string
          id?: string
          party_size?: number
          starts_at?: string
        }
        Relationships: []
      }
      tasting_bookings: {
        Row: {
          created_at: string
          guest_email: string
          guest_name: string
          id: string
          party_size: number
          tasting_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_email: string
          guest_name: string
          id?: string
          party_size: number
          tasting_id: string
        }
        Update: {
          created_at?: string
          guest_email?: string
          guest_name?: string
          id?: string
          party_size?: number
          tasting_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasting_bookings_tasting_id_fkey"
            columns: ["tasting_id"]
            isOneToOne: false
            referencedRelation: "tastings"
            referencedColumns: ["id"]
          },
        ]
      }
      tastings: {
        Row: {
          capacity: number
          created_at: string
          description: string
          description_en: string | null
          emoji: string | null
          id: string
          image_urls: string[]
          starts_at: string
          title: string
          title_en: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          description?: string
          description_en?: string | null
          emoji?: string | null
          id?: string
          image_urls?: string[]
          starts_at: string
          title: string
          title_en: string | null
        }
        Update: {
          capacity?: number
          created_at?: string
          description?: string
          description_en?: string | null
          emoji?: string | null
          id?: string
          image_urls?: string[]
          starts_at?: string
          title?: string
          title_en?: string | null
        }
        Relationships: []
      }
      site_texts: {
        Row: {
          locale: string
          path: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          locale: string
          path: string
          updated_at?: string
          value: string
        }
        Update: {
          locale?: string
          path?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vingruppen_prislista: {
        Row: {
          antal_flaskor: number
          antal_per_kolli: number | null
          argang: string | null
          art_nr: string | null
          ekologiskt: boolean
          fairtrade: boolean
          forpackning: string | null
          id: number
          kategori: string
          land: string | null
          namn: string
          pris_exkl_moms: number | null
          prislista_datum: string
          producent: string
          region: string | null
          sida_i_pdf: number | null
          sok: string | null
          sortiment: string | null
          utan_argang: boolean
          volym_ml: number | null
        }
        ComputedFields: never
        Insert: {
          antal_flaskor?: number
          antal_per_kolli?: number | null
          argang?: string | null
          art_nr?: string | null
          ekologiskt?: boolean
          fairtrade?: boolean
          forpackning?: string | null
          id?: never
          kategori: string
          land?: string | null
          namn: string
          pris_exkl_moms?: number | null
          prislista_datum: string
          producent: string
          region?: string | null
          sida_i_pdf?: number | null
          sok?: never
          sortiment?: string | null
          utan_argang?: boolean
          volym_ml?: number | null
        }
        Update: {
          antal_flaskor?: number
          antal_per_kolli?: number | null
          argang?: string | null
          art_nr?: string | null
          ekologiskt?: boolean
          fairtrade?: boolean
          forpackning?: string | null
          id?: never
          kategori?: string
          land?: string | null
          namn?: string
          pris_exkl_moms?: number | null
          prislista_datum?: string
          producent?: string
          region?: string | null
          sida_i_pdf?: number | null
          sok?: never
          sortiment?: string | null
          utan_argang?: boolean
          volym_ml?: number | null
        }
        Relationships: []
      }
      wines: {
        Row: {
          bottle_margin_pct: number | null
          bottle_price_inc_vat: number
          bottle_size_ml: number
          by_the_glass: boolean
          category: string
          country: string
          created_at: string
          food_pairing: string | null
          food_pairing_en: string | null
          tasting_notes_en: string | null
          glass_pour_ml: number | null
          glass_price_inc_vat: number | null
          grapes: string | null
          id: string
          image_url: string | null
          name: string
          producer: string
          purchase_price_ex_vat: number | null
          region: string | null
          stock_bottles: number
          storage_location: string | null
          supplier: string | null
          synced_with_yabie: boolean
          sold_out: boolean
          hidden: boolean
          tasting_notes: string | null
          updated_at: string
          utpris_flaska_inkl_moms: number | null
          vintage: string | null
          yabie_article_name: string | null
        }
        ComputedFields: never
        Insert: {
          bottle_margin_pct?: never
          bottle_price_inc_vat: number
          bottle_size_ml?: number
          by_the_glass?: boolean
          category: string
          country: string
          created_at?: string
          food_pairing?: string | null
          food_pairing_en?: string | null
          tasting_notes_en?: string | null
          glass_pour_ml?: number | null
          glass_price_inc_vat?: number | null
          grapes?: string | null
          id?: string
          image_url?: string | null
          name: string
          producer: string
          purchase_price_ex_vat?: number | null
          region?: string | null
          stock_bottles?: number
          storage_location?: string | null
          supplier?: string | null
          synced_with_yabie?: boolean
          sold_out?: boolean
          hidden?: boolean
          tasting_notes?: string | null
          updated_at?: string
          utpris_flaska_inkl_moms?: never
          vintage?: string | null
          yabie_article_name?: never
        }
        Update: {
          bottle_margin_pct?: never
          bottle_price_inc_vat?: number
          bottle_size_ml?: number
          by_the_glass?: boolean
          category?: string
          country?: string
          created_at?: string
          food_pairing?: string | null
          food_pairing_en?: string | null
          tasting_notes_en?: string | null
          glass_pour_ml?: number | null
          glass_price_inc_vat?: number | null
          grapes?: string | null
          id?: string
          image_url?: string | null
          name?: string
          producer?: string
          purchase_price_ex_vat?: number | null
          region?: string | null
          stock_bottles?: number
          storage_location?: string | null
          supplier?: string | null
          synced_with_yabie?: boolean
          sold_out?: boolean
          hidden?: boolean
          tasting_notes?: string | null
          updated_at?: string
          utpris_flaska_inkl_moms?: never
          vintage?: string | null
          yabie_article_name?: never
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      book_table: {
        Args: {
          p_comment?: string
          p_guest_email: string
          p_guest_name: string
          p_party_size: number
          p_starts_at: string
        }
        Returns: string
      }
      table_slot_load: {
        Args: {
          p_from: string
          p_to: string
        }
        Returns: {
          booked: number
          starts_at: string
        }[]
      }
      book_tasting: {
        Args: {
          p_guest_email: string
          p_guest_name: string
          p_party_size: number
          p_tasting_id: string
        }
        Returns: string
      }
      bootstrap_owner_role: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_upcoming_tastings: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_seats: number
          booked_seats: number
          capacity: number
          description: string
          description_en: string | null
          emoji: string | null
          id: string
          image_urls: string[]
          starts_at: string
          title: string
          title_en: string | null
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
