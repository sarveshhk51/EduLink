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
      ai_insights: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          priority: number
          title: string
          type: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          priority?: number
          title: string
          type?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          priority?: number
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      answers: {
        Row: {
          content: string
          created_at: string
          doubt_id: string
          id: string
          is_verified: Database["public"]["Enums"]["verification_status"]
          notes_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          doubt_id: string
          id?: string
          is_verified?: Database["public"]["Enums"]["verification_status"]
          notes_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          doubt_id?: string
          id?: string
          is_verified?: Database["public"]["Enums"]["verification_status"]
          notes_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answers_doubt_id_fkey"
            columns: ["doubt_id"]
            isOneToOne: false
            referencedRelation: "doubts"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_activity: {
        Row: {
          activity_date: string
          answers_count: number
          created_at: string
          doubts_count: number
          id: string
          productivity_score: number
          sessions_count: number
          study_minutes: number
          user_id: string
        }
        Insert: {
          activity_date?: string
          answers_count?: number
          created_at?: string
          doubts_count?: number
          id?: string
          productivity_score?: number
          sessions_count?: number
          study_minutes?: number
          user_id: string
        }
        Update: {
          activity_date?: string
          answers_count?: number
          created_at?: string
          doubts_count?: number
          id?: string
          productivity_score?: number
          sessions_count?: number
          study_minutes?: number
          user_id?: string
        }
        Relationships: []
      }
      doubts: {
        Row: {
          answer_count: number
          content: string
          created_at: string
          id: string
          logic_verified: Database["public"]["Enums"]["verification_status"]
          notes_url: string | null
          section_id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answer_count?: number
          content: string
          created_at?: string
          id?: string
          logic_verified?: Database["public"]["Enums"]["verification_status"]
          notes_url?: string | null
          section_id: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answer_count?: number
          content?: string
          created_at?: string
          id?: string
          logic_verified?: Database["public"]["Enums"]["verification_status"]
          notes_url?: string | null
          section_id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "doubts_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_timetables: {
        Row: {
          created_at: string
          fitness_score: number
          id: string
          is_active: boolean
          timetable_data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          fitness_score?: number
          id?: string
          is_active?: boolean
          timetable_data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          fitness_score?: number
          id?: string
          is_active?: boolean
          timetable_data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
      point_adjustments: {
        Row: {
          admin_id: string
          amount: number
          created_at: string
          id: string
          reason: string
          user_id: string
        }
        Insert: {
          admin_id: string
          amount: number
          created_at?: string
          id?: string
          reason: string
          user_id: string
        }
        Update: {
          admin_id?: string
          amount?: number
          created_at?: string
          id?: string
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          id_card_url: string | null
          id_verified: string | null
          points: number
          prn_number: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          id_card_url?: string | null
          id_verified?: string | null
          points?: number
          prn_number?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          id_card_url?: string | null
          id_verified?: string | null
          points?: number
          prn_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      redemptions: {
        Row: {
          confirmed_at: string | null
          created_at: string
          id: string
          points_used: number
          qr_code: string
          status: string
          user_id: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          id?: string
          points_used?: number
          qr_code: string
          status?: string
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          id?: string
          points_used?: number
          qr_code?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          doubt_count: number
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          doubt_count?: number
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          doubt_count?: number
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      study_sessions: {
        Row: {
          completion_percentage: number
          created_at: string
          duration_minutes: number
          ended_at: string | null
          focus_score: number
          id: string
          started_at: string
          subject_id: string | null
          user_id: string
        }
        Insert: {
          completion_percentage?: number
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          focus_score?: number
          id?: string
          started_at?: string
          subject_id?: string | null
          user_id: string
        }
        Update: {
          completion_percentage?: number
          created_at?: string
          duration_minutes?: number
          ended_at?: string | null
          focus_score?: number
          id?: string
          started_at?: string
          subject_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_sessions_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          color_tag: string
          created_at: string
          daily_target_minutes: number
          exam_date: string | null
          exam_name: string | null
          id: string
          name: string
          priority: number
          total_time_minutes: number
          updated_at: string
          user_id: string
        }
        Insert: {
          color_tag?: string
          created_at?: string
          daily_target_minutes?: number
          exam_date?: string | null
          exam_name?: string | null
          id?: string
          name: string
          priority?: number
          total_time_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          color_tag?: string
          created_at?: string
          daily_target_minutes?: number
          exam_date?: string | null
          exam_name?: string | null
          id?: string
          name?: string
          priority?: number
          total_time_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      timetable_configs: {
        Row: {
          break_duration_minutes: number
          break_frequency_slots: number
          created_at: string
          daily_target_hours: number
          id: string
          preferred_slots: string[]
          updated_at: string
          user_id: string
          weekly_available_hours: number
        }
        Insert: {
          break_duration_minutes?: number
          break_frequency_slots?: number
          created_at?: string
          daily_target_hours?: number
          id?: string
          preferred_slots?: string[]
          updated_at?: string
          user_id: string
          weekly_available_hours?: number
        }
        Update: {
          break_duration_minutes?: number
          break_frequency_slots?: number
          created_at?: string
          daily_target_hours?: number
          id?: string
          preferred_slots?: string[]
          updated_at?: string
          user_id?: string
          weekly_available_hours?: number
        }
        Relationships: []
      }
      timetable_slots: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_completed: boolean
          is_missed: boolean
          slot_type: string
          start_time: string
          subject_id: string | null
          subject_name: string
          timetable_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_completed?: boolean
          is_missed?: boolean
          slot_type?: string
          start_time: string
          subject_id?: string | null
          subject_name: string
          timetable_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_completed?: boolean
          is_missed?: boolean
          slot_type?: string
          start_time?: string
          subject_id?: string | null
          subject_name?: string
          timetable_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timetable_slots_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timetable_slots_timetable_id_fkey"
            columns: ["timetable_id"]
            isOneToOne: false
            referencedRelation: "generated_timetables"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_stats: {
        Row: {
          answers_count: number
          confidence_score: number
          created_at: string
          doubts_count: number
          id: string
          is_weak_topic: boolean
          last_studied_at: string | null
          revision_due_at: string | null
          section_id: string
          time_spent_minutes: number
          updated_at: string
          user_id: string
          verified_count: number
        }
        Insert: {
          answers_count?: number
          confidence_score?: number
          created_at?: string
          doubts_count?: number
          id?: string
          is_weak_topic?: boolean
          last_studied_at?: string | null
          revision_due_at?: string | null
          section_id: string
          time_spent_minutes?: number
          updated_at?: string
          user_id: string
          verified_count?: number
        }
        Update: {
          answers_count?: number
          confidence_score?: number
          created_at?: string
          doubts_count?: number
          id?: string
          is_weak_topic?: boolean
          last_studied_at?: string | null
          revision_due_at?: string | null
          section_id?: string
          time_spent_minutes?: number
          updated_at?: string
          user_id?: string
          verified_count?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          accuracy_percentage: number
          created_at: string
          id: string
          last_active_date: string | null
          overall_confidence_score: number
          study_streak: number
          total_answers_given: number
          total_doubts_asked: number
          total_study_time_minutes: number
          updated_at: string
          user_id: string
          verified_answers: number
        }
        Insert: {
          accuracy_percentage?: number
          created_at?: string
          id?: string
          last_active_date?: string | null
          overall_confidence_score?: number
          study_streak?: number
          total_answers_given?: number
          total_doubts_asked?: number
          total_study_time_minutes?: number
          updated_at?: string
          user_id: string
          verified_answers?: number
        }
        Update: {
          accuracy_percentage?: number
          created_at?: string
          id?: string
          last_active_date?: string | null
          overall_confidence_score?: number
          study_streak?: number
          total_answers_given?: number
          total_doubts_asked?: number
          total_study_time_minutes?: number
          updated_at?: string
          user_id?: string
          verified_answers?: number
        }
        Relationships: []
      }
      user_streaks: {
        Row: {
          buffer_expiry_timestamp: string | null
          created_at: string
          current_streak: number
          id: string
          last_activity_timestamp: string | null
          longest_streak: number
          streak_start_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          buffer_expiry_timestamp?: string | null
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_timestamp?: string | null
          longest_streak?: number
          streak_start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          buffer_expiry_timestamp?: string | null
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_timestamp?: string | null
          longest_streak?: number
          streak_start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_activity: {
        Row: {
          accuracy_percentage: number
          answers_given: number
          created_at: string
          doubts_asked: number
          id: string
          points_earned: number
          user_id: string
          week_start: string
        }
        Insert: {
          accuracy_percentage?: number
          answers_given?: number
          created_at?: string
          doubts_asked?: number
          id?: string
          points_earned?: number
          user_id: string
          week_start: string
        }
        Update: {
          accuracy_percentage?: number
          answers_given?: number
          created_at?: string
          doubts_asked?: number
          id?: string
          points_earned?: number
          user_id?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          id: string | null
          id_verified: string | null
          points: number | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          id_verified?: string | null
          points?: number | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string | null
          id_verified?: string | null
          points?: number | null
        }
        Relationships: []
      }
      user_roles_with_names: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string | null
          role: Database["public"]["Enums"]["app_role"] | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      adjust_user_points: {
        Args: {
          adjustment_amount: number
          adjustment_reason: string
          target_user_id: string
        }
        Returns: undefined
      }
      get_public_profile: {
        Args: { p_user_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          id_verified: string
          points: number
        }[]
      }
      get_public_profiles: {
        Args: never
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          id_verified: string
          points: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      update_user_streak: { Args: { p_user_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "user"
      verification_status: "pending" | "verified" | "rejected"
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
      app_role: ["admin", "user"],
      verification_status: ["pending", "verified", "rejected"],
    },
  },
} as const
