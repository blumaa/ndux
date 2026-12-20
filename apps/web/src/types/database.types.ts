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
      benefit_groups: {
        Row: {
          id: string
          items: NonNullable<Json>
          name: NonNullable<Json>
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          items?: NonNullable<Json>
          name: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Update: {
          id?: string
          items?: NonNullable<Json>
          name?: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      booking_settings: {
        Row: {
          booking_enabled: boolean
          cancel_cutoff_minutes: number
          horizon_days: number
          id: number
          min_notice_minutes: number
          policy: Json | null
          slot_step_minutes: number
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_enabled?: boolean
          cancel_cutoff_minutes?: number
          horizon_days?: number
          id?: number
          min_notice_minutes?: number
          policy?: Json | null
          slot_step_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Update: {
          booking_enabled?: boolean
          cancel_cutoff_minutes?: number
          horizon_days?: number
          id?: number
          min_notice_minutes?: number
          policy?: Json | null
          slot_step_minutes?: number
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          blocked: unknown
          buffer_after_minutes: number
          buffer_before_minutes: number
          cancelled_at: string | null
          client_email: string
          client_key: string | null
          client_name: string
          client_phone: string
          created_at: string
          during: unknown
          external_event_id: string | null
          first_visit: boolean
          id: string
          manage_token_hash: string | null
          needs_review: boolean
          notes: string
          service_id: string
          source: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked?: never
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          cancelled_at?: string | null
          client_email?: string
          client_key?: never
          client_name: string
          client_phone?: string
          created_at?: string
          during: unknown
          external_event_id?: string | null
          first_visit?: boolean
          id?: string
          manage_token_hash?: string | null
          needs_review?: boolean
          notes?: string
          service_id: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          blocked?: never
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          cancelled_at?: string | null
          client_email?: string
          client_key?: never
          client_name?: string
          client_phone?: string
          created_at?: string
          during?: unknown
          external_event_id?: string | null
          first_visit?: boolean
          id?: string
          manage_token_hash?: string | null
          needs_review?: boolean
          notes?: string
          service_id?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_connections: {
        Row: {
          calendar_id: string
          channel_expires_at: string | null
          channel_id: string | null
          channel_resource_id: string | null
          channel_token_hash: string | null
          id: number
          last_synced_at: string | null
          provider: string
          status: string
          sync_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_id?: string
          channel_expires_at?: string | null
          channel_id?: string | null
          channel_resource_id?: string | null
          channel_token_hash?: string | null
          id?: number
          last_synced_at?: string | null
          provider?: string
          status?: string
          sync_token?: string | null
          updated_at?: string
        }
        Update: {
          calendar_id?: string
          channel_expires_at?: string | null
          channel_id?: string | null
          channel_resource_id?: string | null
          channel_token_hash?: string | null
          id?: number
          last_synced_at?: string | null
          provider?: string
          status?: string
          sync_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      calendar_outbox: {
        Row: {
          attempts: number
          booking_id: string
          created_at: string
          done_at: string | null
          id: number
          last_error: string | null
          next_attempt_at: string
          op: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          booking_id: string
          created_at?: string
          done_at?: string | null
          id?: number
          last_error?: string | null
          next_attempt_at?: string
          op: string
        }
        Update: {
          attempts?: number
          booking_id?: string
          created_at?: string
          done_at?: string | null
          id?: number
          last_error?: string | null
          next_attempt_at?: string
          op?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_outbox_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          active: boolean
          body: NonNullable<Json>
          id: string
          sort: number
          summary: Json | null
          title: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body: NonNullable<Json>
          id?: string
          sort?: number
          summary?: Json | null
          title: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: NonNullable<Json>
          id?: string
          sort?: number
          summary?: Json | null
          title?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      client_notes: {
        Row: {
          client_key: string
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_key: string
          note?: string
          updated_at?: string
        }
        Update: {
          client_key?: string
          note?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string
          read: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string
          read?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          read?: boolean
        }
        Relationships: []
      }
      credentials: {
        Row: {
          id: string
          period: string
          sort: number
          title: NonNullable<Json>
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          period?: string
          sort?: number
          title: NonNullable<Json>
          updated_at?: string
          url?: string
        }
        Update: {
          id?: string
          period?: string
          sort?: number
          title?: NonNullable<Json>
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      date_overrides: {
        Row: {
          closed: boolean
          day: string
          end_time: string | null
          note: string
          start_time: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed?: boolean
          day: string
          end_time?: string | null
          note?: string
          start_time?: string | null
          updated_at?: string
        }
        Update: {
          closed?: boolean
          day?: string
          end_time?: string | null
          note?: string
          start_time?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      external_busy: {
        Row: {
          calendar_id: string
          during: unknown
          external_event_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          during: unknown
          external_event_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          calendar_id?: string
          during?: unknown
          external_event_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: NonNullable<Json>
          id: string
          question: NonNullable<Json>
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: NonNullable<Json>
          id?: string
          question: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Update: {
          answer?: NonNullable<Json>
          id?: string
          question?: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      page_sections: {
        Row: {
          body: NonNullable<Json>
          caption: Json | null
          heading: Json | null
          id: string
          image_path: string
          kind: string
          page_slug: string
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: NonNullable<Json>
          caption?: Json | null
          heading?: Json | null
          id?: string
          image_path?: string
          kind?: string
          page_slug: string
          sort?: number
          updated_at?: string
        }
        Update: {
          body?: NonNullable<Json>
          caption?: Json | null
          heading?: Json | null
          id?: string
          image_path?: string
          kind?: string
          page_slug?: string
          sort?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_sections_page_slug_fkey"
            columns: ["page_slug"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["slug"]
          },
        ]
      }
      pages: {
        Row: {
          description: NonNullable<Json>
          hero_caption: Json | null
          hero_path: string
          nav_label: NonNullable<Json>
          show_in_nav: boolean
          slug: string
          sort: number
          title: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          description: NonNullable<Json>
          hero_caption?: Json | null
          hero_path?: string
          nav_label: NonNullable<Json>
          show_in_nav?: boolean
          slug: string
          sort?: number
          title: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          description?: NonNullable<Json>
          hero_caption?: Json | null
          hero_path?: string
          nav_label?: NonNullable<Json>
          show_in_nav?: boolean
          slug?: string
          sort?: number
          title?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          body: NonNullable<Json>
          excerpt: Json | null
          id: string
          image_path: string
          published_at: string | null
          slug: string
          title: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: NonNullable<Json>
          excerpt?: Json | null
          id?: string
          image_path?: string
          published_at?: string | null
          slug: string
          title: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          body?: NonNullable<Json>
          excerpt?: Json | null
          id?: string
          image_path?: string
          published_at?: string | null
          slug?: string
          title?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      price_groups: {
        Row: {
          id: string
          name: NonNullable<Json>
          note: Json | null
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: NonNullable<Json>
          note?: Json | null
          sort?: number
          updated_at?: string
        }
        Update: {
          id?: string
          name?: NonNullable<Json>
          note?: Json | null
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      price_items: {
        Row: {
          group_id: string
          id: string
          label: NonNullable<Json>
          note: Json | null
          price_cents: number
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          id?: string
          label: NonNullable<Json>
          note?: Json | null
          price_cents: number
          sort?: number
          updated_at?: string
        }
        Update: {
          group_id?: string
          id?: string
          label?: NonNullable<Json>
          note?: Json | null
          price_cents?: number
          sort?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "price_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          role?: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          count: number
          key_hash: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          count?: number
          key_hash: string
          window_start: string
        }
        Update: {
          bucket?: string
          count?: number
          key_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          active: boolean
          body: Json | null
          bookable: boolean
          buffer_after_minutes: number
          buffer_before_minutes: number
          duration_minutes: number | null
          featured: boolean
          id: string
          image_path: string
          name: NonNullable<Json>
          price_cents: number | null
          slug: string
          sort: number
          summary: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: Json | null
          bookable?: boolean
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          duration_minutes?: number | null
          featured?: boolean
          id?: string
          image_path?: string
          name: NonNullable<Json>
          price_cents?: number | null
          slug: string
          sort?: number
          summary?: Json | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          body?: Json | null
          bookable?: boolean
          buffer_after_minutes?: number
          buffer_before_minutes?: number
          duration_minutes?: number | null
          featured?: boolean
          id?: string
          image_path?: string
          name?: NonNullable<Json>
          price_cents?: number | null
          slug?: string
          sort?: number
          summary?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      site_copy: {
        Row: {
          key: string
          lang: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          lang: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          lang?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          accessibility_note: Json | null
          address_city: string
          address_postal: string
          address_region: string
          address_street: string
          address_suite: string
          business_name: string
          credits: Json | null
          email: string
          facebook_url: string
          footer_tagline: Json | null
          id: number
          language_note: Json | null
          logo_path: string
          map_lat: number | null
          map_lng: number | null
          parking_note: Json | null
          phone: string
          reviews_url: string
          tagline: Json | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessibility_note?: Json | null
          address_city?: string
          address_postal?: string
          address_region?: string
          address_street?: string
          address_suite?: string
          business_name?: string
          credits?: Json | null
          email?: string
          facebook_url?: string
          footer_tagline?: Json | null
          id?: number
          language_note?: Json | null
          logo_path?: string
          map_lat?: number | null
          map_lng?: number | null
          parking_note?: Json | null
          phone?: string
          reviews_url?: string
          tagline?: Json | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          accessibility_note?: Json | null
          address_city?: string
          address_postal?: string
          address_region?: string
          address_street?: string
          address_suite?: string
          business_name?: string
          credits?: Json | null
          email?: string
          facebook_url?: string
          footer_tagline?: Json | null
          id?: number
          language_note?: Json | null
          logo_path?: string
          map_lat?: number | null
          map_lng?: number | null
          parking_note?: Json | null
          phone?: string
          reviews_url?: string
          tagline?: Json | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          author: string
          id: string
          place: string
          quote: NonNullable<Json>
          sort: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author: string
          id?: string
          place?: string
          quote: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Update: {
          author?: string
          id?: string
          place?: string
          quote?: NonNullable<Json>
          sort?: number
          updated_at?: string
        }
        Relationships: []
      }
      time_off: {
        Row: {
          during: unknown
          id: string
          note: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          during: unknown
          id?: string
          note?: string
          updated_at?: string
        }
        Update: {
          during?: unknown
          id?: string
          note?: string
          updated_at?: string
        }
        Relationships: []
      }
      weekly_hours: {
        Row: {
          end_time: string
          id: string
          start_time: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          end_time: string
          id?: string
          start_time: string
          updated_at?: string
          weekday: number
        }
        Update: {
          end_time?: string
          id?: string
          start_time?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _check_slot: {
        Args: {
          p_ignore: string
          p_now: string
          p_service: string
          p_start: string
        }
        Returns: string
      }
      _invoke_edge_function: { Args: { p_name: string }; Returns: number }
      _slots: {
        Args: {
          p_conflicts: boolean
          p_from: string
          p_ignore: string
          p_now: string
          p_service: string
          p_to: string
        }
        Returns: {
          slot_end: string
          slot_start: string
        }[]
      }
      _validate_client: {
        Args: {
          p_email: string
          p_email_required: boolean
          p_name: string
          p_notes: string
          p_phone: string
        }
        Returns: undefined
      }
      admin_calendar_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          calendar_id: string
          channel_expires_at: string
          failing: number
          last_synced_at: string
          needs_review: number
          pending: number
          status: string
        }[]
      }
      admin_clear_review: { Args: { p_id: string }; Returns: undefined }
      admin_clients: {
        Args: { p_now?: string }
        Returns: {
          bookings: number
          client_key: string
          email: string
          last_visit: string
          name: string
          next_visit: string
          no_shows: number
          note: string
          phone: string
          visits: number
        }[]
      }
      admin_create_booking: {
        Args: {
          p_email: string
          p_name: string
          p_notes: string
          p_phone: string
          p_service: string
          p_start: string
        }
        Returns: {
          booking_id: string
        }[]
      }
      admin_move_booking: {
        Args: { p_id: string; p_start: string }
        Returns: undefined
      }
      admin_reorder: {
        Args: { p_keys: string[]; p_table: string }
        Returns: undefined
      }
      admin_set_booking_status: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      book_slot: {
        Args: {
          p_email: string
          p_first_visit: boolean
          p_name: string
          p_notes: string
          p_now?: string
          p_phone: string
          p_service: string
          p_start: string
        }
        Returns: {
          booking_id: string
          manage_token: string
        }[]
      }
      booking_blocked: {
        Args: { p_after: number; p_before: number; p_during: unknown }
        Returns: unknown
      }
      calendar_check_channel: {
        Args: { p_channel_id: string; p_token: string }
        Returns: boolean
      }
      calendar_connect: { Args: { p_calendar_id: string }; Returns: undefined }
      calendar_cron_install: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      calendar_cron_tick: { Args: { p_job: string }; Returns: number }
      calendar_refresh_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      calendar_save_channel: {
        Args: {
          p_channel_id: string
          p_expires_at: string
          p_resource_id: string
          p_token: string
        }
        Returns: undefined
      }
      calendar_set_status: { Args: { p_status: string }; Returns: undefined }
      calendar_state: {
        Args: Record<PropertyKey, never>
        Returns: {
          calendar_id: string
          channel_expires_at: string
          channel_id: string
          channel_resource_id: string
          last_synced_at: string
          status: string
          sync_token: string
        }[]
      }
      calendar_store_refresh_token: {
        Args: { p_token: string }
        Returns: undefined
      }
      cancel_by_token: {
        Args: { p_now?: string; p_token: string }
        Returns: undefined
      }
      get_booking_by_token: {
        Args: { p_now?: string; p_token: string }
        Returns: {
          can_cancel: boolean
          client_name: string
          ends_at: string
          service_id: string
          service_name: Json
          starts_at: string
          status: string
        }[]
      }
      get_booking_info: { Args: Record<PropertyKey, never>; Returns: Json }
      get_slots: {
        Args: {
          p_from: string
          p_now?: string
          p_service: string
          p_to: string
        }
        Returns: {
          slot_end: string
          slot_start: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      next_slot: {
        Args: { p_now?: string; p_service: string }
        Returns: string
      }
      outbox_claim: {
        Args: { p_limit?: number; p_now?: string }
        Returns: {
          booking_id: string
          client_email: string
          client_name: string
          client_phone: string
          end_at: string
          external_event_id: string
          first_visit: boolean
          max_outbox_id: number
          notes: string
          service_name: string
          start_at: string
          status: string
        }[]
      }
      outbox_complete: {
        Args: {
          p_booking_id: string
          p_external_event_id: string
          p_max_id: number
        }
        Returns: undefined
      }
      outbox_fail: {
        Args: {
          p_booking_id: string
          p_error: string
          p_max_id: number
          p_now?: string
        }
        Returns: undefined
      }
      rate_limit_allow: {
        Args: {
          p_bucket: string
          p_key_hash: string
          p_max: number
          p_now?: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      reschedule_by_token: {
        Args: { p_now?: string; p_start: string; p_token: string }
        Returns: undefined
      }
      site_content: { Args: Record<PropertyKey, never>; Returns: Json }
      submit_contact: {
        Args: {
          p_email: string
          p_message: string
          p_name: string
          p_phone: string
          p_website: string
        }
        Returns: undefined
      }
      sync_apply_inbound: {
        Args: {
          p_busy: Json
          p_calendar_id: string
          p_moves: Json
          p_next_token: string
          p_prev_token: string
          p_removed: string[]
          p_reset: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
