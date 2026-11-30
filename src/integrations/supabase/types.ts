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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      chats: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          product_id: string
          seller_id: string
        }
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          product_id: string
          seller_id: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          product_id?: string
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chats_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      influencers: {
        Row: {
          id: string
          user_id: string
          name: string
          slug: string
          referral_code: string
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          slug: string
          referral_code: string
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          slug?: string
          referral_code?: string
          status?: string
          created_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          chat_id: string
          content: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          chat_id: string
          content: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          chat_id?: string
          content?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "chats"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          related_id: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          related_id?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          related_id?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      product_reports: {
        Row: {
          created_at: string
          id: string
          product_id: string
          reason: string
          reporter_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          reason: string
          reporter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          reason?: string
          reporter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reports_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_views: {
        Row: {
          created_at: string
          id: string
          product_id: string
          viewer_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          viewer_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_views_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          area: Database["public"]["Enums"]["chennai_area"] | string
          brand: string
          category: Database["public"]["Enums"]["product_category"]
          condition: Database["public"]["Enums"]["product_condition"]
          created_at: string
          expiry_date: string | null
          id: string
          images: string[] | null
          is_sold: boolean
          name: string
          original_price: number
          previous_price: number | null
          price_reduced_at: string | null
          reason_for_selling: string | null
          seller_id: string
          selling_price: number
          units_available: number | null
          updated_at: string
        }
        Insert: {
          area?: Database["public"]["Enums"]["chennai_area"] | string
          brand: string
          category: Database["public"]["Enums"]["product_category"]
          condition: Database["public"]["Enums"]["product_condition"]
          created_at?: string
          expiry_date?: string | null
          id?: string
          images?: string[] | null
          is_sold?: boolean
          name: string
          original_price: number
          previous_price?: number | null
          price_reduced_at?: string | null
          reason_for_selling?: string | null
          seller_id: string
          selling_price: number
          units_available?: number | null
          updated_at?: string
        }
        Update: {
          area?: Database["public"]["Enums"]["chennai_area"] | string
          brand?: string
          category?: Database["public"]["Enums"]["product_category"]
          condition?: Database["public"]["Enums"]["product_condition"]
          created_at?: string
          expiry_date?: string | null
          id?: string
          images?: string[] | null
          is_sold?: boolean
          name?: string
          original_price?: number
          previous_price?: number | null
          price_reduced_at?: string | null
          reason_for_selling?: string | null
          seller_id?: string
          selling_price?: number
          units_available?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          area: Database["public"]["Enums"]["chennai_area"] | string
          avatar_url: string | null
          created_at: string
          full_name: string
          gender: string | null
          id: string
          is_retail_partner: boolean
          is_salon_partner: boolean
          is_verified: boolean | null
          retail_store_name: string | null
          salon_name: string | null
          updated_at: string
          user_id: string
          verification_document_url: string | null
          verification_status: string | null
          verification_submitted_at: string | null
        }
        Insert: {
          area?: Database["public"]["Enums"]["chennai_area"] | string
          avatar_url?: string | null
          created_at?: string
          full_name: string
          gender?: string | null
          id?: string
          is_retail_partner?: boolean
          is_salon_partner?: boolean
          is_verified?: boolean | null
          retail_store_name?: string | null
          salon_name?: string | null
          updated_at?: string
          user_id: string
          verification_document_url?: string | null
          verification_status?: string | null
          verification_submitted_at?: string | null
        }
        Update: {
          area?: Database["public"]["Enums"]["chennai_area"] | string
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          gender?: string | null
          id?: string
          is_retail_partner?: boolean
          is_salon_partner?: boolean
          is_verified?: boolean | null
          retail_store_name?: string | null
          salon_name?: string | null
          updated_at?: string
          user_id?: string
          verification_document_url?: string | null
          verification_status?: string | null
          verification_submitted_at?: string | null
        }
        Relationships: []
      }
      ratings: {
        Row: {
          created_at: string
          id: string
          rater_id: string
          rating: number
          seller_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          rater_id: string
          rating: number
          seller_id: string
        }
        Update: {
          created_at?: string
          id?: string
          rater_id?: string
          rating?: number
          seller_id?: string
        }
        Relationships: []
      }
      referral_clicks: {
        Row: {
          id: string
          influencer_id: string
          clicked_at: string
          referral_source: string
          user_agent: string | null
        }
        Insert: {
          id?: string
          influencer_id: string
          clicked_at?: string
          referral_source?: string
          user_agent?: string | null
        }
        Update: {
          id?: string
          influencer_id?: string
          clicked_at?: string
          referral_source?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "referral_clicks_influencer_id_fkey"
            columns: ["influencer_id"]
            isOneToOne: false
            referencedRelation: "influencers"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_badges: {
        Row: {
          badge_type: string
          earned_at: string
          id: string
          salon_name: string | null
          store_name: string | null
          user_id: string
        }
        Insert: {
          badge_type: string
          earned_at?: string
          id?: string
          salon_name?: string | null
          store_name?: string | null
          user_id: string
        }
        Update: {
          badge_type?: string
          earned_at?: string
          id?: string
          salon_name?: string | null
          store_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wishlists: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_user_cascade: {
        Args: {
          target_user_id: string
        }
        Returns: Json
      }
      admin_get_user_emails: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          email: string
        }[]
      }
      admin_set_salon_partner: {
        Args: {
          target_user_id: string
          p_is_partner: boolean
          p_salon_name?: string | null
        }
        Returns: Json
      }
      admin_set_retail_partner: {
        Args: {
          target_user_id: string
          p_is_partner: boolean
          p_store_name?: string | null
        }
        Returns: Json
      }
      send_chat_notification: {
        Args: {
          p_chat_id: string
          p_preview_text?: string
        }
        Returns: Json
      }
      get_seller_rating: { Args: { _seller_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      chennai_area:
        | "T Nagar"
        | "Velachery"
        | "Anna Nagar"
        | "Adyar"
        | "Tambaram"
        | "Porur"
        | "Sholinganallur"
        | "OMR"
        | "Mylapore"
        | "Besant Nagar"
        | "Perambur"
        | "Ambattur"
        | "Chromepet"
        | "Guindy"
        | "Kodambakkam"
        | "Nungambakkam"
        | "Egmore"
        | "Royapettah"
        | "Kilpauk"
        | "Other"
      product_category:
        | "foundation"
        | "lipstick"
        | "skincare"
        | "fragrance"
        | "nails"
        | "eyeshadow"
        | "blush"
        | "concealer"
        | "mascara"
        | "other"
      product_condition: "sealed" | "opened_once" | "swatched"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "moderator", "user"],
      chennai_area: [
        "T Nagar",
        "Velachery",
        "Anna Nagar",
        "Adyar",
        "Tambaram",
        "Porur",
        "Sholinganallur",
        "OMR",
        "Mylapore",
        "Besant Nagar",
        "Perambur",
        "Ambattur",
        "Chromepet",
        "Guindy",
        "Kodambakkam",
        "Nungambakkam",
        "Egmore",
        "Royapettah",
        "Kilpauk",
        "Other",
      ],
      product_category: [
        "foundation",
        "lipstick",
        "skincare",
        "fragrance",
        "nails",
        "eyeshadow",
        "blush",
        "concealer",
        "mascara",
        "other",
      ],
      product_condition: ["sealed", "opened_once", "swatched"],
    },
  },
} as const
