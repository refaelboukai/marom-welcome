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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      academic_assessments: {
        Row: {
          action_plan: Json | null
          ai_analysis: Json | null
          assessment_type: string
          created_at: string
          dimension_scores: Json | null
          grade_level: string
          id: string
          performance_level: string | null
          session_id: string
          status: string
          student_answers: Json | null
          subject: string
          test_content: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_plan?: Json | null
          ai_analysis?: Json | null
          assessment_type?: string
          created_at?: string
          dimension_scores?: Json | null
          grade_level: string
          id?: string
          performance_level?: string | null
          session_id: string
          status?: string
          student_answers?: Json | null
          subject: string
          test_content?: Json | null
          updated_at?: string
        }
        Update: {
          action_plan?: Json | null
          ai_analysis?: Json | null
          assessment_type?: string
          created_at?: string
          dimension_scores?: Json | null
          grade_level?: string
          id?: string
          performance_level?: string | null
          session_id?: string
          status?: string
          student_answers?: Json | null
          subject?: string
          test_content?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "academic_assessments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "intake_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_rounds: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          parent_responses: NonNullable<Json>
          parent_status: string
          participants: string
          round_label: string
          round_number: number
          sections: NonNullable<Json>
          session_id: string
          student_responses: NonNullable<Json>
          student_status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          parent_responses?: NonNullable<Json>
          parent_status?: string
          participants?: string
          round_label?: string
          round_number?: number
          sections?: NonNullable<Json>
          session_id: string
          student_responses?: NonNullable<Json>
          student_status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          parent_responses?: NonNullable<Json>
          parent_status?: string
          participants?: string
          round_label?: string
          round_number?: number
          sections?: NonNullable<Json>
          session_id?: string
          student_responses?: NonNullable<Json>
          student_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_rounds_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "intake_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_forms: {
        Row: {
          academic_year: string
          address: string
          birth_date: string | null
          city: string
          consents: NonNullable<Json>
          created_at: string
          emergency_contact_name: string
          emergency_contact_phone: string
          extra_notes: string
          family_status: string
          form_data: NonNullable<Json>
          gender: string | null
          grade: string
          health_fund: string
          id: string
          invite_token: string
          linked_session_id: string | null
          medical_allergies: string
          medical_conditions: string
          medical_diagnoses: string
          medical_medications: string
          medical_treatments: string
          pair_id: string | null
          parent_role: string
          parent1_email: string
          parent1_id_number: string
          parent1_name: string
          parent1_phone: string
          parent2_email: string
          parent2_name: string
          parent2_phone: string
          previous_school: string
          siblings: string
          signature_date: string | null
          signature_id_number: string
          signature_name: string
          status: string
          student_first_name: string
          student_id_number: string
          student_last_name: string
          student_phone: string
          student_signature_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          address?: string
          birth_date?: string | null
          city?: string
          consents?: NonNullable<Json>
          created_at?: string
          emergency_contact_name?: string
          emergency_contact_phone?: string
          extra_notes?: string
          family_status?: string
          form_data?: NonNullable<Json>
          gender?: string | null
          grade?: string
          health_fund?: string
          id?: string
          invite_token?: string
          linked_session_id?: string | null
          medical_allergies?: string
          medical_conditions?: string
          medical_diagnoses?: string
          medical_medications?: string
          medical_treatments?: string
          pair_id?: string | null
          parent_role?: string
          parent1_email?: string
          parent1_id_number?: string
          parent1_name?: string
          parent1_phone?: string
          parent2_email?: string
          parent2_name?: string
          parent2_phone?: string
          previous_school?: string
          siblings?: string
          signature_date?: string | null
          signature_id_number?: string
          signature_name?: string
          status?: string
          student_first_name?: string
          student_id_number?: string
          student_last_name?: string
          student_phone?: string
          student_signature_name?: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          address?: string
          birth_date?: string | null
          city?: string
          consents?: NonNullable<Json>
          created_at?: string
          emergency_contact_name?: string
          emergency_contact_phone?: string
          extra_notes?: string
          family_status?: string
          form_data?: NonNullable<Json>
          gender?: string | null
          grade?: string
          health_fund?: string
          id?: string
          invite_token?: string
          linked_session_id?: string | null
          medical_allergies?: string
          medical_conditions?: string
          medical_diagnoses?: string
          medical_medications?: string
          medical_treatments?: string
          pair_id?: string | null
          parent_role?: string
          parent1_email?: string
          parent1_id_number?: string
          parent1_name?: string
          parent1_phone?: string
          parent2_email?: string
          parent2_name?: string
          parent2_phone?: string
          previous_school?: string
          siblings?: string
          signature_date?: string | null
          signature_id_number?: string
          signature_name?: string
          status?: string
          student_first_name?: string
          student_id_number?: string
          student_last_name?: string
          student_phone?: string
          student_signature_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_forms_linked_session_id_fkey"
            columns: ["linked_session_id"]
            isOneToOne: false
            referencedRelation: "intake_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollment_invites: {
        Row: {
          academic_year: string
          created_at: string
          current_step: number
          draft_data: NonNullable<Json>
          family_status: string
          form_id: string | null
          grade: string
          id: string
          pair_id: string
          parent_name: string
          parent_phone: string
          parent_role: string
          sent_at: string | null
          status: string
          student_name: string
          submitted_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          created_at?: string
          current_step?: number
          draft_data?: NonNullable<Json>
          family_status?: string
          form_id?: string | null
          grade?: string
          id?: string
          pair_id?: string
          parent_name?: string
          parent_phone?: string
          parent_role?: string
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          created_at?: string
          current_step?: number
          draft_data?: NonNullable<Json>
          family_status?: string
          form_id?: string | null
          grade?: string
          id?: string
          pair_id?: string
          parent_name?: string
          parent_phone?: string
          parent_role?: string
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_invites_form_id_fkey"
            columns: ["form_id"]
            isOneToOne: false
            referencedRelation: "enrollment_forms"
            referencedColumns: ["id"]
          },
        ]
      }
      exit_consents: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          grade: string
          id: string
          parent_phone: string
          status: string
          student_name: string
          submitted_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_phone?: string
          status?: string
          student_name?: string
          submitted_at?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_phone?: string
          status?: string
          student_name?: string
          submitted_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      inclusion_consents: {
        Row: {
          academic_year: string
          arrival_notes: string
          birth_date: string | null
          created_at: string
          grade: string
          id: string
          inclusion_day: string
          inclusion_hours: string
          parent1_name: string
          parent1_phone: string
          parent1_sign_date: string | null
          parent1_signature: string
          parent2_name: string
          parent2_phone: string
          parent2_sign_date: string | null
          parent2_signature: string
          receiving_school: string
          request_date: string | null
          return_destination: string
          school_name: string
          start_date: string | null
          status: string
          student_id_number: string
          student_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          arrival_notes?: string
          birth_date?: string | null
          created_at?: string
          grade?: string
          id?: string
          inclusion_day?: string
          inclusion_hours?: string
          parent1_name?: string
          parent1_phone?: string
          parent1_sign_date?: string | null
          parent1_signature?: string
          parent2_name?: string
          parent2_phone?: string
          parent2_sign_date?: string | null
          parent2_signature?: string
          receiving_school?: string
          request_date?: string | null
          return_destination?: string
          school_name?: string
          start_date?: string | null
          status?: string
          student_id_number?: string
          student_name?: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          arrival_notes?: string
          birth_date?: string | null
          created_at?: string
          grade?: string
          id?: string
          inclusion_day?: string
          inclusion_hours?: string
          parent1_name?: string
          parent1_phone?: string
          parent1_sign_date?: string | null
          parent1_signature?: string
          parent2_name?: string
          parent2_phone?: string
          parent2_sign_date?: string | null
          parent2_signature?: string
          receiving_school?: string
          request_date?: string | null
          return_destination?: string
          school_name?: string
          start_date?: string | null
          status?: string
          student_id_number?: string
          student_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      inclusion_invites: {
        Row: {
          academic_year: string
          consent_id: string | null
          created_at: string
          draft_data: NonNullable<Json>
          grade: string
          id: string
          parent_name: string
          parent_phone: string
          sent_at: string | null
          status: string
          student_name: string
          submitted_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          consent_id?: string | null
          created_at?: string
          draft_data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_name?: string
          parent_phone?: string
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          consent_id?: string | null
          created_at?: string
          draft_data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_name?: string
          parent_phone?: string
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      intake_sessions: {
        Row: {
          academic_year: string
          admin_notes: string | null
          class_group: string | null
          closed_at: string | null
          consent_date: string | null
          consent_signature: string | null
          created_at: string
          gender: string | null
          grade: string | null
          id: string
          intake_date: string
          narrative_summary: string | null
          notes: string | null
          parent_code: string
          parent_code_active: boolean
          parent_name: string | null
          parent_open_response: string | null
          parent_phone: string | null
          parent_responses: NonNullable<Json>
          reassessment_date: string | null
          reassessment_parent_responses: Json | null
          reassessment_status: string | null
          reassessment_student_responses: Json | null
          relationships: NonNullable<Json>
          second_parent_name: string | null
          staff_code: string | null
          staff_open_responses: NonNullable<Json>
          staff_responses: NonNullable<Json>
          status: string
          student_code: string
          student_code_active: boolean
          student_id_number: string | null
          student_name: string
          student_open_responses: NonNullable<Json>
          student_phone: string | null
          student_responses: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          admin_notes?: string | null
          class_group?: string | null
          closed_at?: string | null
          consent_date?: string | null
          consent_signature?: string | null
          created_at?: string
          gender?: string | null
          grade?: string | null
          id?: string
          intake_date?: string
          narrative_summary?: string | null
          notes?: string | null
          parent_code: string
          parent_code_active?: boolean
          parent_name?: string | null
          parent_open_response?: string | null
          parent_phone?: string | null
          parent_responses?: NonNullable<Json>
          reassessment_date?: string | null
          reassessment_parent_responses?: Json | null
          reassessment_status?: string | null
          reassessment_student_responses?: Json | null
          relationships?: NonNullable<Json>
          second_parent_name?: string | null
          staff_code?: string | null
          staff_open_responses?: NonNullable<Json>
          staff_responses?: NonNullable<Json>
          status?: string
          student_code: string
          student_code_active?: boolean
          student_id_number?: string | null
          student_name: string
          student_open_responses?: NonNullable<Json>
          student_phone?: string | null
          student_responses?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          academic_year?: string
          admin_notes?: string | null
          class_group?: string | null
          closed_at?: string | null
          consent_date?: string | null
          consent_signature?: string | null
          created_at?: string
          gender?: string | null
          grade?: string | null
          id?: string
          intake_date?: string
          narrative_summary?: string | null
          notes?: string | null
          parent_code?: string
          parent_code_active?: boolean
          parent_name?: string | null
          parent_open_response?: string | null
          parent_phone?: string | null
          parent_responses?: NonNullable<Json>
          reassessment_date?: string | null
          reassessment_parent_responses?: Json | null
          reassessment_status?: string | null
          reassessment_student_responses?: Json | null
          relationships?: NonNullable<Json>
          second_parent_name?: string | null
          staff_code?: string | null
          staff_open_responses?: NonNullable<Json>
          staff_responses?: NonNullable<Json>
          status?: string
          student_code?: string
          student_code_active?: boolean
          student_id_number?: string | null
          student_name?: string
          student_open_responses?: NonNullable<Json>
          student_phone?: string | null
          student_responses?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      parent_coach_conversations: {
        Row: {
          created_at: string
          ended_at: string | null
          feedback: string | null
          id: string
          mode: string
          participant_id: string
          safety_flag: boolean
          scenario_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          feedback?: string | null
          id?: string
          mode: string
          participant_id: string
          safety_flag?: boolean
          scenario_id?: string | null
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          feedback?: string | null
          id?: string
          mode?: string
          participant_id?: string
          safety_flag?: boolean
          scenario_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_coach_conversations_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "parent_coach_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_coach_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          model: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          model?: string | null
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          model?: string | null
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_coach_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "parent_coach_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_coach_participants: {
        Row: {
          active: boolean
          archived_at: string | null
          child_gender: string
          child_name: string
          consent_at: string | null
          created_at: string
          id: string
          last_seen_at: string
          name: string
          parent_role: string
          token: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          archived_at?: string | null
          child_gender?: string
          child_name?: string
          consent_at?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          name: string
          parent_role?: string
          token?: string
        }
        Update: {
          active?: boolean
          archived_at?: string | null
          child_gender?: string
          child_name?: string
          consent_at?: string | null
          created_at?: string
          id?: string
          last_seen_at?: string
          name?: string
          parent_role?: string
          token?: string
        }
        Relationships: []
      }
      parent_coach_scenarios: {
        Row: {
          active: boolean
          created_at: string
          guidance: string
          id: string
          opening: string
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          guidance?: string
          id?: string
          opening?: string
          sort_order?: number
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          guidance?: string
          id?: string
          opening?: string
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      personal_qol_rounds: {
        Row: {
          access_token: string
          created_at: string
          id: string
          participant_name: string
          responses: NonNullable<Json>
          status: string
          submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          created_at?: string
          id?: string
          participant_name: string
          responses?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
        }
        Update: {
          access_token?: string
          created_at?: string
          id?: string
          participant_name?: string
          responses?: NonNullable<Json>
          status?: string
          submitted_at?: string | null
        }
        Relationships: []
      }
      school_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      short_day_invites: {
        Row: {
          academic_year: string
          created_at: string
          draft_data: NonNullable<Json>
          grade: string
          id: string
          parent_name: string
          parent_phone: string
          request_id: string | null
          sent_at: string | null
          status: string
          student_name: string
          submitted_at: string | null
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          created_at?: string
          draft_data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_name?: string
          parent_phone?: string
          request_id?: string | null
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          created_at?: string
          draft_data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_name?: string
          parent_phone?: string
          request_id?: string | null
          sent_at?: string | null
          status?: string
          student_name?: string
          submitted_at?: string | null
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      short_day_requests: {
        Row: {
          academic_year: string
          created_at: string
          days: NonNullable<Json>
          decision: string
          decision_date: string | null
          decision_days: NonNullable<Json>
          decision_exit_time: string
          decision_notes: string
          declarations_accepted: boolean
          exit_time: string
          extra_data: NonNullable<Json>
          father_name: string
          father_sign_date: string | null
          father_signature: string
          grade: string
          homeroom_teacher: string
          id: string
          mother_name: string
          mother_sign_date: string | null
          mother_signature: string
          principal_name: string
          reason: string
          request_date: string | null
          school_name: string
          sig_counselor: string
          sig_principal: string
          sig_supervisor: string
          sig_teacher: string
          sig_treatment_coordinator: string
          start_date: string | null
          status: string
          student_id_number: string
          student_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string
          created_at?: string
          days?: NonNullable<Json>
          decision?: string
          decision_date?: string | null
          decision_days?: NonNullable<Json>
          decision_exit_time?: string
          decision_notes?: string
          declarations_accepted?: boolean
          exit_time?: string
          extra_data?: NonNullable<Json>
          father_name?: string
          father_sign_date?: string | null
          father_signature?: string
          grade?: string
          homeroom_teacher?: string
          id?: string
          mother_name?: string
          mother_sign_date?: string | null
          mother_signature?: string
          principal_name?: string
          reason?: string
          request_date?: string | null
          school_name?: string
          sig_counselor?: string
          sig_principal?: string
          sig_supervisor?: string
          sig_teacher?: string
          sig_treatment_coordinator?: string
          start_date?: string | null
          status?: string
          student_id_number?: string
          student_name?: string
          updated_at?: string
        }
        Update: {
          academic_year?: string
          created_at?: string
          days?: NonNullable<Json>
          decision?: string
          decision_date?: string | null
          decision_days?: NonNullable<Json>
          decision_exit_time?: string
          decision_notes?: string
          declarations_accepted?: boolean
          exit_time?: string
          extra_data?: NonNullable<Json>
          father_name?: string
          father_sign_date?: string | null
          father_signature?: string
          grade?: string
          homeroom_teacher?: string
          id?: string
          mother_name?: string
          mother_sign_date?: string | null
          mother_signature?: string
          principal_name?: string
          reason?: string
          request_date?: string | null
          school_name?: string
          sig_counselor?: string
          sig_principal?: string
          sig_supervisor?: string
          sig_teacher?: string
          sig_treatment_coordinator?: string
          start_date?: string | null
          status?: string
          student_id_number?: string
          student_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_plans: {
        Row: {
          created_at: string
          description: string
          domain: string
          id: string
          session_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          domain: string
          id?: string
          session_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          domain?: string
          id?: string
          session_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_plans_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "intake_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_consents: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          grade: string
          id: string
          parent_phone: string
          status: string
          student_name: string
          submitted_at: string | null
          token: string
          trip: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_phone?: string
          status?: string
          student_name?: string
          submitted_at?: string | null
          token: string
          trip?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          grade?: string
          id?: string
          parent_phone?: string
          status?: string
          student_name?: string
          submitted_at?: string | null
          token?: string
          trip?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
