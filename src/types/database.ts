
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "agreements": {
                  Row: {
                    "created_at": string,"effective_from": string,"employment_id": string,"helper_ack_at": string | null,"id": string,"monthly_salary_paise": number,"owner_ack_at": string | null,"payment_due_day": number,"proposed_by": string,"status": Database["public"]['Enums']["agreement_status"],"version": number,"weekly_off_days": (number)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"effective_from": string,"employment_id": string,"helper_ack_at"?: string | null,"id"?: string,"monthly_salary_paise": number,"owner_ack_at"?: string | null,"payment_due_day": number,"proposed_by": string,"status"?: Database["public"]['Enums']["agreement_status"],"version": number,"weekly_off_days"?: (number)[]
                  }
                  Update: {
                    "created_at"?: string,"effective_from"?: string,"employment_id"?: string,"helper_ack_at"?: string | null,"id"?: string,"monthly_salary_paise"?: number,"owner_ack_at"?: string | null,"payment_due_day"?: number,"proposed_by"?: string,"status"?: Database["public"]['Enums']["agreement_status"],"version"?: number,"weekly_off_days"?: (number)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "agreements_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "agreements_proposed_by_fkey"
      columns: ["proposed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_events": {
                  Row: {
                    "action": string,"actor_id": string | null,"after": Json | null,"before": Json | null,"created_at": string,"employment_id": string | null,"entity_id": string,"entity_type": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"employment_id"?: string | null,"entity_id": string,"entity_type": string,"id"?: string
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"after"?: Json | null,"before"?: Json | null,"created_at"?: string,"employment_id"?: string | null,"entity_id"?: string,"entity_type"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "audit_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "audit_events_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    }
                  ]
                },"employments": {
                  Row: {
                    "created_at": string,"end_date": string | null,"helper_display_name": string,"helper_id": string | null,"helper_phone": string,"household_id": string,"id": string,"owner_id": string,"start_date": string,"status": Database["public"]['Enums']["employment_status"],"updated_at": string,"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date"?: string | null,"helper_display_name": string,"helper_id"?: string | null,"helper_phone": string,"household_id": string,"id"?: string,"owner_id": string,"start_date": string,"status"?: Database["public"]['Enums']["employment_status"],"updated_at"?: string,"work_type": Database["public"]['Enums']["work_type"],"work_type_other"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string | null,"helper_display_name"?: string,"helper_id"?: string | null,"helper_phone"?: string,"household_id"?: string,"id"?: string,"owner_id"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["employment_status"],"updated_at"?: string,"work_type"?: Database["public"]['Enums']["work_type"],"work_type_other"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "employments_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "employments_household_id_fkey"
      columns: ["household_id"]
isOneToOne: false
      referencedRelation: "households"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "employments_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"households": {
                  Row: {
                    "address_label": string | null,"created_at": string,"id": string,"name": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address_label"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"owner_id": string
                  }
                  Update: {
                    "address_label"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "households_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "created_at": string,"created_by": string,"employment_id": string,"expires_at": string,"id": string,"phone": string,"responded_at": string | null,"responded_by": string | null,"status": Database["public"]['Enums']["invitation_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"employment_id": string,"expires_at": string,"id"?: string,"phone": string,"responded_at"?: string | null,"responded_by"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"]
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"employment_id"?: string,"expires_at"?: string,"id"?: string,"phone"?: string,"responded_at"?: string | null,"responded_by"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: true
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_responded_by_fkey"
      columns: ["responded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "created_at": string,"employment_id": string | null,"entity_id": string | null,"entity_type": string | null,"id": string,"params": NonNullable<Json>,"read_at": string | null,"recipient_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"employment_id"?: string | null,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"params"?: NonNullable<Json>,"read_at"?: string | null,"recipient_id": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"employment_id"?: string | null,"entity_id"?: string | null,"entity_type"?: string | null,"id"?: string,"params"?: NonNullable<Json>,"read_at"?: string | null,"recipient_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_recipient_id_fkey"
      columns: ["recipient_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"default_view": Database["public"]['Enums']["app_view"] | null,"full_name": string | null,"id": string,"phone": string,"preferred_language": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_view"?: Database["public"]['Enums']["app_view"] | null,"full_name"?: string | null,"id": string,"phone": string,"preferred_language"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_view"?: Database["public"]['Enums']["app_view"] | null,"full_name"?: string | null,"id"?: string,"phone"?: string,"preferred_language"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "cancel_invitation":
{ Args: { "p_employment_id": string }; Returns: undefined
                           },
"create_employment_with_invite":
{ Args: { "p_helper_name": string,"p_helper_phone": string,"p_monthly_salary_paise": number,"p_payment_due_day": number,"p_start_date": string,"p_weekly_off_days": (number)[],"p_work_type": Database["public"]['Enums']["work_type"],"p_work_type_other": string }; Returns: Json
                           },
"my_employments":
{ Args: Record<PropertyKey, never>; Returns: {
              "agreement_id": string,"agreement_status": Database["public"]['Enums']["agreement_status"],"counterpart_name": string,"created_at": string,"employment_id": string,"end_date": string,"has_pending_change": boolean,"helper_phone": string,"household_name": string,"monthly_salary_paise": number,"my_role": Database["public"]['Enums']["app_view"],"next_effective_from": string,"next_monthly_salary_paise": number,"payment_due_day": number,"start_date": string,"status": Database["public"]['Enums']["employment_status"],"weekly_off_days": (number)[],"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string
            }[]
                           },
"my_pending_invitations":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"employment_id": string,"expires_at": string,"household_name": string,"invitation_id": string,"monthly_salary_paise": number,"owner_name": string,"payment_due_day": number,"start_date": string,"weekly_off_days": (number)[],"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string
            }[]
                           },
"propose_agreement":
{ Args: { "p_effective_from": string,"p_employment_id": string,"p_monthly_salary_paise": number,"p_payment_due_day": number,"p_weekly_off_days": (number)[] }; Returns: string
                           },
"respond_agreement":
{ Args: { "p_accept": boolean,"p_agreement_id": string }; Returns: undefined
                           },
"respond_invitation":
{ Args: { "p_accept": boolean,"p_invitation_id": string }; Returns: undefined
                           },
"withdraw_agreement":
{ Args: { "p_agreement_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "agreement_status": "proposed"|"active"|"superseded"|"declined"|"withdrawn","app_view": "owner"|"helper","employment_status": "invited"|"active"|"ended"|"declined"|"cancelled","invitation_status": "pending"|"accepted"|"declined"|"expired"|"cancelled","work_type": "cleaning"|"cooking"|"childcare"|"elder_care"|"other"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "agreement_status": ["proposed", "active", "superseded", "declined", "withdrawn"],"app_view": ["owner", "helper"],"employment_status": ["invited", "active", "ended", "declined", "cancelled"],"invitation_status": ["pending", "accepted", "declined", "expired", "cancelled"],"work_type": ["cleaning", "cooking", "childcare", "elder_care", "other"]
          }
        }
} as const
