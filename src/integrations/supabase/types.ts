export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          role: Database["public"]["Enums"]["app_role"]
          manager_id: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          manager_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          manager_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      nps_records: {
        Row: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          estado: string
          site: string
          modelo: string
          canal: string
          canal_contato: string
          turno: string
          sag: string
          safra: string
          estado_chamada: string
          supervisor: string
          agente: string
          bp_agente: string
          agente_formatado: string
          semana: number
          data: string
          motivo: string
          d: number
          n: number
          p: number
          q_nps_m: string
          updated_at: string
        }
        Insert: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          estado: string
          site: string
          modelo: string
          canal: string
          canal_contato: string
          turno: string
          sag: string
          safra: string
          estado_chamada: string
          supervisor: string
          agente: string
          bp_agente: string
          agente_formatado: string
          semana: number
          data?: string
          motivo?: string
          d?: number
          n?: number
          p?: number
          q_nps_m?: string
          updated_at?: string
        }
        Update: {
          row_key?: string
          row_hash?: string
          mes?: string
          tipo?: string
          estado?: string
          site?: string
          modelo?: string
          canal?: string
          canal_contato?: string
          turno?: string
          sag?: string
          safra?: string
          estado_chamada?: string
          supervisor?: string
          agente?: string
          bp_agente?: string
          agente_formatado?: string
          semana?: number
          data?: string
          motivo?: string
          d?: number
          n?: number
          p?: number
          q_nps_m?: string
          updated_at?: string
        }
        Relationships: []
      }
      fcr_records: {
        Row: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          estado: string
          site: string
          modelo: string
          canal: string
          canal_contato: string
          turno: string
          sag: string
          safra: string
          estado_chamada: string
          supervisor: string
          agente: string
          bp_agente: string
          agente_formatado: string
          semana: number
          data: string
          sim: number
          nao: number
          dur_voz_sum: number
          dur_voz_n: number
          dur_novoz_sum: number
          dur_novoz_n: number
          updated_at: string
        }
        Insert: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          estado: string
          site: string
          modelo: string
          canal: string
          canal_contato: string
          turno: string
          sag: string
          safra: string
          estado_chamada: string
          supervisor: string
          agente: string
          bp_agente: string
          agente_formatado: string
          semana: number
          data?: string
          sim?: number
          nao?: number
          dur_voz_sum?: number
          dur_voz_n?: number
          dur_novoz_sum?: number
          dur_novoz_n?: number
          updated_at?: string
        }
        Update: {
          row_key?: string
          row_hash?: string
          mes?: string
          tipo?: string
          estado?: string
          site?: string
          modelo?: string
          canal?: string
          canal_contato?: string
          turno?: string
          sag?: string
          safra?: string
          estado_chamada?: string
          supervisor?: string
          agente?: string
          bp_agente?: string
          agente_formatado?: string
          semana?: number
          data?: string
          sim?: number
          nao?: number
          dur_voz_sum?: number
          dur_voz_n?: number
          dur_novoz_sum?: number
          dur_novoz_n?: number
          updated_at?: string
        }
        Relationships: []
      }
      quartis_records: {
        Row: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          bp_agente: string
          agente: string
          agente_formatado: string
          sag: string
          supervisor: string
          estado: string
          site: string
          modelo: string
          canal: string
          safra: string
          estado_chamada: string
          semana: number
          data: string
          corte_qtd: number
          rechamada_qtd: number
          transf_qtd: number
          total_chamadas: number
          q_corte_m: string
          q_rechamada_m: string
          q_transf_m: string
          q_nps_m: string
          updated_at: string
        }
        Insert: {
          row_key: string
          row_hash: string
          mes: string
          tipo: string
          bp_agente: string
          agente: string
          agente_formatado: string
          sag: string
          supervisor: string
          estado: string
          site: string
          modelo: string
          canal: string
          safra: string
          estado_chamada: string
          semana?: number
          data?: string
          corte_qtd?: number
          rechamada_qtd?: number
          transf_qtd?: number
          total_chamadas?: number
          q_corte_m?: string
          q_rechamada_m?: string
          q_transf_m?: string
          q_nps_m?: string
          updated_at?: string
        }
        Update: {
          row_key?: string
          row_hash?: string
          mes?: string
          tipo?: string
          bp_agente?: string
          agente?: string
          agente_formatado?: string
          sag?: string
          supervisor?: string
          estado?: string
          site?: string
          modelo?: string
          canal?: string
          safra?: string
          estado_chamada?: string
          semana?: number
          data?: string
          corte_qtd?: number
          rechamada_qtd?: number
          transf_qtd?: number
          total_chamadas?: number
          q_corte_m?: string
          q_rechamada_m?: string
          q_transf_m?: string
          q_nps_m?: string
          updated_at?: string
        }
        Relationships: []
      }
      painel_filter_options: {
        Row: {
          id: number
          options: Json
          options_hash: string
          updated_at: string
        }
        Insert: {
          id?: number
          options?: Json
          options_hash?: string
          updated_at?: string
        }
        Update: {
          id?: number
          options?: Json
          options_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      painel_sync_meta: {
        Row: {
          dataset: string
          version: number
          row_count: number
          inserted_count: number
          updated_count: number
          deleted_count: number
          updated_at: string
        }
        Insert: {
          dataset: string
          version?: number
          row_count?: number
          inserted_count?: number
          updated_count?: number
          deleted_count?: number
          updated_at?: string
        }
        Update: {
          dataset?: string
          version?: number
          row_count?: number
          inserted_count?: number
          updated_count?: number
          deleted_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      tratativas: {
        Row: {
          id: string
          row_key: string
          row_hash: string
          data_registro: string
          id_chamada: string
          bp_agente: string
          supervisor: string
          pilar_impacto: string
          inadmissivel: "SIM" | "NÃO"
          resumo: string
          analista_responsavel: string
          origem: string
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          row_key: string
          row_hash: string
          data_registro: string
          id_chamada: string
          bp_agente: string
          supervisor: string
          pilar_impacto: string
          inadmissivel: "SIM" | "NÃO"
          resumo: string
          analista_responsavel?: string
          origem?: string
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          row_key?: string
          row_hash?: string
          data_registro?: string
          id_chamada?: string
          bp_agente?: string
          supervisor?: string
          pilar_impacto?: string
          inadmissivel?: "SIM" | "NÃO"
          resumo?: string
          analista_responsavel?: string
          origem?: string
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_my_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
    }
    Enums: {
      app_role: "admin" | "gestor" | "analista"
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

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "gestor", "analista"] as const,
    },
  },
} as const