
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
                },"attendance_concerns": {
                  Row: {
                    "created_at": string,"exception_id": string,"id": string,"message": string | null,"raised_by": string,"resolution": Database["public"]['Enums']["concern_resolution"] | null,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": Database["public"]['Enums']["concern_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"exception_id": string,"id"?: string,"message"?: string | null,"raised_by": string,"resolution"?: Database["public"]['Enums']["concern_resolution"] | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["concern_status"]
                  }
                  Update: {
                    "created_at"?: string,"exception_id"?: string,"id"?: string,"message"?: string | null,"raised_by"?: string,"resolution"?: Database["public"]['Enums']["concern_resolution"] | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: Database["public"]['Enums']["concern_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_concerns_exception_id_fkey"
      columns: ["exception_id"]
isOneToOne: false
      referencedRelation: "attendance_exceptions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_concerns_raised_by_fkey"
      columns: ["raised_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_concerns_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance_exceptions": {
                  Row: {
                    "created_at": string,"employment_id": string,"id": string,"kind": Database["public"]['Enums']["exception_kind"],"leave_request_id": string | null,"marked_by": string,"note": string | null,"state": Database["public"]['Enums']["exception_state"],"updated_at": string,"voided_at": string | null,"voided_by": string | null,"work_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"employment_id": string,"id"?: string,"kind": Database["public"]['Enums']["exception_kind"],"leave_request_id"?: string | null,"marked_by": string,"note"?: string | null,"state"?: Database["public"]['Enums']["exception_state"],"updated_at"?: string,"voided_at"?: string | null,"voided_by"?: string | null,"work_date": string
                  }
                  Update: {
                    "created_at"?: string,"employment_id"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["exception_kind"],"leave_request_id"?: string | null,"marked_by"?: string,"note"?: string | null,"state"?: Database["public"]['Enums']["exception_state"],"updated_at"?: string,"voided_at"?: string | null,"voided_by"?: string | null,"work_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_exceptions_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_exceptions_leave_request_id_fkey"
      columns: ["leave_request_id"]
isOneToOne: false
      referencedRelation: "leave_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_exceptions_marked_by_fkey"
      columns: ["marked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_exceptions_voided_by_fkey"
      columns: ["voided_by"]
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
                    "created_at": string,"end_date": string | null,"helper_display_name": string,"helper_id": string | null,"helper_phone": string | null,"household_id": string,"id": string,"owner_id": string,"start_date": string,"status": Database["public"]['Enums']["employment_status"],"updated_at": string,"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date"?: string | null,"helper_display_name": string,"helper_id"?: string | null,"helper_phone"?: string | null,"household_id": string,"id"?: string,"owner_id": string,"start_date": string,"status"?: Database["public"]['Enums']["employment_status"],"updated_at"?: string,"work_type": Database["public"]['Enums']["work_type"],"work_type_other"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string | null,"helper_display_name"?: string,"helper_id"?: string | null,"helper_phone"?: string | null,"household_id"?: string,"id"?: string,"owner_id"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["employment_status"],"updated_at"?: string,"work_type"?: Database["public"]['Enums']["work_type"],"work_type_other"?: string | null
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
                    "code": string | null,"created_at": string,"created_by": string,"employment_id": string,"expires_at": string,"id": string,"phone": string | null,"responded_at": string | null,"responded_by": string | null,"status": Database["public"]['Enums']["invitation_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: string | null,"created_at"?: string,"created_by": string,"employment_id": string,"expires_at": string,"id"?: string,"phone"?: string | null,"responded_at"?: string | null,"responded_by"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"]
                  }
                  Update: {
                    "code"?: string | null,"created_at"?: string,"created_by"?: string,"employment_id"?: string,"expires_at"?: string,"id"?: string,"phone"?: string | null,"responded_at"?: string | null,"responded_by"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"]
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
                },"leave_requests": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"employment_id": string,"end_date": string,"id": string,"note": string | null,"reason": Database["public"]['Enums']["leave_reason"],"requested_by": string,"start_date": string,"status": Database["public"]['Enums']["leave_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"employment_id": string,"end_date": string,"id"?: string,"note"?: string | null,"reason": Database["public"]['Enums']["leave_reason"],"requested_by": string,"start_date": string,"status"?: Database["public"]['Enums']["leave_status"]
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"employment_id"?: string,"end_date"?: string,"id"?: string,"note"?: string | null,"reason"?: Database["public"]['Enums']["leave_reason"],"requested_by"?: string,"start_date"?: string,"status"?: Database["public"]['Enums']["leave_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "leave_requests_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leave_requests_requested_by_fkey"
      columns: ["requested_by"]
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
                },"payments": {
                  Row: {
                    "amount_paise": number,"created_at": string,"employment_id": string,"id": string,"kind": Database["public"]['Enums']["payment_kind"],"method": Database["public"]['Enums']["payment_method"],"month": string,"note": string | null,"paid_on": string,"recorded_by": string,"reversal_reason": string | null,"reversed_at": string | null,"status": Database["public"]['Enums']["payment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"created_at"?: string,"employment_id": string,"id"?: string,"kind"?: Database["public"]['Enums']["payment_kind"],"method": Database["public"]['Enums']["payment_method"],"month": string,"note"?: string | null,"paid_on": string,"recorded_by": string,"reversal_reason"?: string | null,"reversed_at"?: string | null,"status"?: Database["public"]['Enums']["payment_status"]
                  }
                  Update: {
                    "amount_paise"?: number,"created_at"?: string,"employment_id"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["payment_kind"],"method"?: Database["public"]['Enums']["payment_method"],"month"?: string,"note"?: string | null,"paid_on"?: string,"recorded_by"?: string,"reversal_reason"?: string | null,"reversed_at"?: string | null,"status"?: Database["public"]['Enums']["payment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"default_view": Database["public"]['Enums']["app_view"] | null,"full_name": string | null,"id": string,"phone": string | null,"preferred_language": string,"updated_at": string,"username": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_view"?: Database["public"]['Enums']["app_view"] | null,"full_name"?: string | null,"id": string,"phone"?: string | null,"preferred_language"?: string,"updated_at"?: string,"username"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"default_view"?: Database["public"]['Enums']["app_view"] | null,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"preferred_language"?: string,"updated_at"?: string,"username"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"salary_adjustments": {
                  Row: {
                    "amount_paise": number,"created_at": string,"created_by": string,"employment_id": string,"id": string,"kind": string,"month": string,"note": string,"removed_at": string | null,"status": Database["public"]['Enums']["adjustment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_paise": number,"created_at"?: string,"created_by": string,"employment_id": string,"id"?: string,"kind"?: string,"month": string,"note": string,"removed_at"?: string | null,"status"?: Database["public"]['Enums']["adjustment_status"]
                  }
                  Update: {
                    "amount_paise"?: number,"created_at"?: string,"created_by"?: string,"employment_id"?: string,"id"?: string,"kind"?: string,"month"?: string,"note"?: string,"removed_at"?: string | null,"status"?: Database["public"]['Enums']["adjustment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "salary_adjustments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salary_adjustments_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    }
                  ]
                },"salary_periods": {
                  Row: {
                    "created_at": string,"employment_id": string,"id": string,"month": string,"settled_at": string | null,"settled_by": string | null,"snapshot": Json | null,"status": Database["public"]['Enums']["period_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"employment_id": string,"id"?: string,"month": string,"settled_at"?: string | null,"settled_by"?: string | null,"snapshot"?: Json | null,"status"?: Database["public"]['Enums']["period_status"]
                  }
                  Update: {
                    "created_at"?: string,"employment_id"?: string,"id"?: string,"month"?: string,"settled_at"?: string | null,"settled_by"?: string | null,"snapshot"?: Json | null,"status"?: Database["public"]['Enums']["period_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "salary_periods_employment_id_fkey"
      columns: ["employment_id"]
isOneToOne: false
      referencedRelation: "employments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salary_periods_settled_by_fkey"
      columns: ["settled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_bonus":
{ Args: { "p_amount_paise": number,"p_employment_id": string,"p_month": string,"p_note": string }; Returns: string
                           },
"cancel_invitation":
{ Args: { "p_employment_id": string }; Returns: undefined
                           },
"cancel_leave":
{ Args: { "p_leave_id": string }; Returns: undefined
                           },
"create_employment_with_invite":
{ Args: { "p_helper_name": string,"p_helper_phone": string,"p_monthly_salary_paise": number,"p_payment_due_day": number,"p_start_date": string,"p_weekly_off_days": (number)[],"p_work_type": Database["public"]['Enums']["work_type"],"p_work_type_other": string }; Returns: Json
                           },
"decide_leave":
{ Args: { "p_approve": boolean,"p_leave_id": string,"p_note": string }; Returns: undefined
                           },
"end_employment":
{ Args: { "p_confirm": boolean,"p_employment_id": string,"p_last_day": string }; Returns: Json
                           },
"find_invitation":
{ Args: { "p_code": string }; Returns: {
              "employment_id": string,"expires_at": string,"household_name": string,"invitation_id": string,"monthly_salary_paise": number,"owner_name": string,"payment_due_day": number,"start_date": string,"weekly_off_days": (number)[],"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string
            }[]
                           },
"get_salary":
{ Args: { "p_employment_id": string,"p_month": string }; Returns: Json
                           },
"invitation_code":
{ Args: { "p_employment_id": string }; Returns: string
                           },
"mark_absent":
{ Args: { "p_date": string,"p_employment_id": string,"p_note": string }; Returns: string
                           },
"mark_owner_day_off":
{ Args: { "p_date": string,"p_employment_id": string,"p_note": string }; Returns: string
                           },
"my_employments":
{ Args: Record<PropertyKey, never>; Returns: {
              "agreement_id": string,"agreement_status": Database["public"]['Enums']["agreement_status"],"counterpart_name": string,"created_at": string,"employment_id": string,"end_date": string,"has_pending_change": boolean,"helper_phone": string,"household_name": string,"monthly_salary_paise": number,"my_role": Database["public"]['Enums']["app_view"],"next_effective_from": string,"next_monthly_salary_paise": number,"payment_due_day": number,"start_date": string,"status": Database["public"]['Enums']["employment_status"],"weekly_off_days": (number)[],"work_type": Database["public"]['Enums']["work_type"],"work_type_other": string
            }[]
                           },
"my_recovery_email":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"my_salary_overview":
{ Args: { "p_month": string }; Returns: {
              "employment_id": string,"my_role": Database["public"]['Enums']["app_view"],"summary": Json
            }[]
                           },
"propose_agreement":
{ Args: { "p_effective_from": string,"p_employment_id": string,"p_monthly_salary_paise": number,"p_payment_due_day": number,"p_weekly_off_days": (number)[] }; Returns: string
                           },
"raise_concern":
{ Args: { "p_exception_id": string,"p_message": string }; Returns: string
                           },
"record_payment":
{ Args: { "p_amount_paise": number,"p_employment_id": string,"p_kind": Database["public"]['Enums']["payment_kind"],"p_method": Database["public"]['Enums']["payment_method"],"p_month": string,"p_note": string,"p_paid_on": string }; Returns: string
                           },
"recovery_email_for_reset":
{ Args: { "p_username": string }; Returns: string
                           },
"remove_attendance_mark":
{ Args: { "p_exception_id": string }; Returns: undefined
                           },
"remove_bonus":
{ Args: { "p_bonus_id": string }; Returns: undefined
                           },
"renew_invitation_code":
{ Args: { "p_employment_id": string }; Returns: string
                           },
"request_leave":
{ Args: { "p_employment_id": string,"p_end": string,"p_note": string,"p_reason": Database["public"]['Enums']["leave_reason"],"p_start": string }; Returns: string
                           },
"resolve_concern":
{ Args: { "p_concern_id": string,"p_keep_absent": boolean,"p_note": string }; Returns: undefined
                           },
"respond_agreement":
{ Args: { "p_accept": boolean,"p_agreement_id": string }; Returns: undefined
                           },
"respond_invitation":
{ Args: { "p_accept": boolean,"p_code": string }; Returns: string
                           },
"reverse_payment":
{ Args: { "p_payment_id": string,"p_reason": string }; Returns: undefined
                           },
"set_recovery_email":
{ Args: { "p_email": string }; Returns: undefined
                           },
"settle_month":
{ Args: { "p_employment_id": string,"p_month": string }; Returns: Json
                           },
"withdraw_agreement":
{ Args: { "p_agreement_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "adjustment_status": "active"|"removed","agreement_status": "proposed"|"active"|"superseded"|"declined"|"withdrawn","app_view": "owner"|"helper","concern_resolution": "kept_absent"|"changed_to_present","concern_status": "open"|"resolved","employment_status": "invited"|"active"|"ended"|"declined"|"cancelled","exception_kind": "absent"|"owner_day_off"|"leave","exception_state": "recorded"|"disputed"|"resolved_absent"|"resolved_present"|"voided","invitation_status": "pending"|"accepted"|"declined"|"expired"|"cancelled","leave_reason": "personal"|"family"|"illness"|"other","leave_status": "pending"|"approved"|"rejected"|"cancelled","payment_kind": "salary"|"advance","payment_method": "cash"|"upi"|"bank_transfer"|"other","payment_status": "recorded"|"reversed","period_status": "open"|"settled","work_type": "cleaning"|"cooking"|"childcare"|"elder_care"|"other"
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
            "adjustment_status": ["active", "removed"],"agreement_status": ["proposed", "active", "superseded", "declined", "withdrawn"],"app_view": ["owner", "helper"],"concern_resolution": ["kept_absent", "changed_to_present"],"concern_status": ["open", "resolved"],"employment_status": ["invited", "active", "ended", "declined", "cancelled"],"exception_kind": ["absent", "owner_day_off", "leave"],"exception_state": ["recorded", "disputed", "resolved_absent", "resolved_present", "voided"],"invitation_status": ["pending", "accepted", "declined", "expired", "cancelled"],"leave_reason": ["personal", "family", "illness", "other"],"leave_status": ["pending", "approved", "rejected", "cancelled"],"payment_kind": ["salary", "advance"],"payment_method": ["cash", "upi", "bank_transfer", "other"],"payment_status": ["recorded", "reversed"],"period_status": ["open", "settled"],"work_type": ["cleaning", "cooking", "childcare", "elder_care", "other"]
          }
        }
} as const
