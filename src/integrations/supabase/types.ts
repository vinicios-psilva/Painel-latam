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
          updated_at: string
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
          id_chamada: string
          id_busca: string
          rk: string
          nota_nps: string
          categoria_cliente: string
          cliente_elite: string
          tipo_fabrica: string
          semana_mes: string
          data_resposta: string
          contando_dias_pa: string
          data_pa: string
          tempo_casa: string
          data_migracao: string
          contagem_dias_migracao: string
          tempo_migracao: string
          bp_jefe: string
          bp_supervisor_os: string
          duracao_ultima_chamada: string
          epa_ultima_chamada: string
          fabrica_ultima_chamada: string
          sag_anterior: string
          pais_ultima_chamada: string
          data_criacao: string
          motivo_insatisfacao: string
          outras_insatisfacoes: string
          motivo_abandono: string
          motivo_abandono_outro: string
          transcricao: string
          verbatim_1: string
          verbatim_2: string
          motivo_chamada_outro: string
          motivo_info_viagens: string
          motivo_info_viagens_outro: string
          comprar_resgatar: string
          tipo_troca: string
          problema_bagagem: string
          problema_retorno: string
          perguntas_devolucoes_outras: string
          requisito_resolvido: string
          facilidade_resolucao: string
          numero_chamadas: string
          site_sem_resolucao: string
          site_sem_resolucao_outros: string
          sem_resolucao_whatsapp: string
          sem_resolucao_whatsapp_outros: string
          motivo_ligar_cc: string
          derivacao: string
          canales_derivacion: string
          satisfacao_geral: string
          consultor: string
          cortesia_executivo: string
          consultor_cumprimentado: string
          transcricao_cc: string
          satisfacao: string
          csat: string
          fcr_epa: string
          fcr: string
          fcr_lea: string
          razao_fcr: string
        }
        Insert: {
          row_key: string
          row_hash: string
          updated_at?: string
          mes: string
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
          id_chamada?: string
          id_busca?: string
          rk?: string
          nota_nps?: string
          categoria_cliente?: string
          cliente_elite?: string
          tipo_fabrica?: string
          semana_mes?: string
          data_resposta?: string
          contando_dias_pa?: string
          data_pa?: string
          tempo_casa?: string
          data_migracao?: string
          contagem_dias_migracao?: string
          tempo_migracao?: string
          bp_jefe?: string
          bp_supervisor_os?: string
          duracao_ultima_chamada?: string
          epa_ultima_chamada?: string
          fabrica_ultima_chamada?: string
          sag_anterior?: string
          pais_ultima_chamada?: string
          data_criacao?: string
          motivo_insatisfacao?: string
          outras_insatisfacoes?: string
          motivo_abandono?: string
          motivo_abandono_outro?: string
          transcricao?: string
          verbatim_1?: string
          verbatim_2?: string
          motivo_chamada_outro?: string
          motivo_info_viagens?: string
          motivo_info_viagens_outro?: string
          comprar_resgatar?: string
          tipo_troca?: string
          problema_bagagem?: string
          problema_retorno?: string
          perguntas_devolucoes_outras?: string
          requisito_resolvido?: string
          facilidade_resolucao?: string
          numero_chamadas?: string
          site_sem_resolucao?: string
          site_sem_resolucao_outros?: string
          sem_resolucao_whatsapp?: string
          sem_resolucao_whatsapp_outros?: string
          motivo_ligar_cc?: string
          derivacao?: string
          canales_derivacion?: string
          satisfacao_geral?: string
          consultor?: string
          cortesia_executivo?: string
          consultor_cumprimentado?: string
          transcricao_cc?: string
          satisfacao?: string
          csat?: string
          fcr_epa?: string
          fcr?: string
          fcr_lea?: string
          razao_fcr?: string
        }
        Update: Partial<Database["public"]["Tables"]["nps_records"]["Insert"]>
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
        Update: Partial<Database["public"]["Tables"]["fcr_records"]["Insert"]>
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
        Update: Partial<Database["public"]["Tables"]["quartis_records"]["Insert"]>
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
        Update: Partial<Database["public"]["Tables"]["painel_filter_options"]["Insert"]>
        Relationships: []
      }
      painel_glossario: {
        Row: {
          id: number
          glossario: Json
          glossario_hash: string
          updated_at: string
        }
        Insert: {
          id?: number
          glossario?: Json
          glossario_hash?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["painel_glossario"]["Insert"]>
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
        Update: Partial<Database["public"]["Tables"]["painel_sync_meta"]["Insert"]>
        Relationships: []
      }
      supervisores_emails: {
        Row: {
          supervisor: string
          sag: string
          email: string
          coordenador: string
          email_coordenador: string
          gerente: string
          email_gerente: string
          updated_at: string
        }
        Insert: {
          supervisor: string
          sag?: string
          email: string
          coordenador?: string
          email_coordenador?: string
          gerente?: string
          email_gerente?: string
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["supervisores_emails"]["Insert"]>
        Relationships: []
      }
      report_envios: {
        Row: {
          id: string
          tratativa_row_key: string
          modelo: "blue" | "red"
          titulo_report: string
          agente: string
          rk_bp: string
          celula: string
          supervisor: string
          supervisor_email: string | null
          data_contato: string
          duracao: string
          hora: string
          id_chamada: string
          nota_nps: string
          resumo: string
          oportunidade: string
          acao: string
          retorno: string
          responsavel: string
          avaliador: string
          status: "PENDENTE" | "ENVIADO" | "SEM_EMAIL" | "ERRO"
          erro_detalhe: string | null
          created_at: string
          sent_at: string | null
        }
        Insert: {
          id?: string
          tratativa_row_key: string
          modelo?: "blue" | "red"
          titulo_report: string
          agente?: string
          rk_bp?: string
          celula?: string
          supervisor?: string
          supervisor_email?: string | null
          data_contato?: string
          duracao?: string
          hora?: string
          id_chamada?: string
          nota_nps?: string
          resumo?: string
          oportunidade?: string
          acao?: string
          retorno?: string
          responsavel?: string
          avaliador?: string
          status?: "PENDENTE" | "ENVIADO" | "SEM_EMAIL" | "ERRO"
          erro_detalhe?: string | null
          created_at?: string
          sent_at?: string | null
        }
        Update: Partial<Database["public"]["Tables"]["report_envios"]["Insert"]>
        Relationships: []
      }
      tratativas: {
        Row: {
          id: string
          row_key: string
          row_hash: string
          origem: string
          created_by: string | null
          created_at: string
          updated_at: string
          analista_responsavel: string
          data_registro: string
          id_chamada: string
          bp_agente: string
          supervisor: string
          pilar_impacto: string
          inadmissivel: "SIM" | "NÃO"
          resumo: string
          numero_pnr: string
          sag_skill: string
          data_contato: string
          rk: string
          nome_operador: string
          coordenador: string
          sag_agente: string
          estado_atuacao: string
          canal: string
          turno: string
          senioridade: string
          motivo_base_nps: string
          motivo_contato: string
          abertura_motivo_contato: string
          kpi_analisado: string
          data_resposta_nps: string
          nota_nps: string
          sag_pesquisa: string
          categoria_cliente: string
          motivo_insatisfacao: string
          verbatim_1: string
          verbatim_2: string
          qtd_atendimentos_jornada: string
          agente_considerou_bot: string
          pilar_nps: string
          sub_motivo_1: string
          sub_motivo_2: string
          agente_fomentou_nps: string
          oportunidades_processo: string
          mencoes_odc: string
          possibilidade_rechamada: string
          cordialidade_empatia: string
          esgotou_possibilidades: string
          diferencial_atendimento: string
        }
        Insert: {
          id?: string
          row_key: string
          row_hash: string
          origem?: string
          created_by?: string | null
          created_at?: string
          updated_at?: string
          analista_responsavel?: string
          data_registro?: string
          id_chamada?: string
          bp_agente?: string
          supervisor?: string
          pilar_impacto?: string
          inadmissivel?: "SIM" | "NÃO"
          resumo?: string
          numero_pnr?: string
          sag_skill?: string
          data_contato?: string
          rk?: string
          nome_operador?: string
          coordenador?: string
          sag_agente?: string
          estado_atuacao?: string
          canal?: string
          turno?: string
          senioridade?: string
          motivo_base_nps?: string
          motivo_contato?: string
          abertura_motivo_contato?: string
          kpi_analisado?: string
          data_resposta_nps?: string
          nota_nps?: string
          sag_pesquisa?: string
          categoria_cliente?: string
          motivo_insatisfacao?: string
          verbatim_1?: string
          verbatim_2?: string
          qtd_atendimentos_jornada?: string
          agente_considerou_bot?: string
          pilar_nps?: string
          sub_motivo_1?: string
          sub_motivo_2?: string
          agente_fomentou_nps?: string
          oportunidades_processo?: string
          mencoes_odc?: string
          possibilidade_rechamada?: string
          cordialidade_empatia?: string
          esgotou_possibilidades?: string
          diferencial_atendimento?: string
        }
        Update: Partial<Database["public"]["Tables"]["tratativas"]["Insert"]>
        Relationships: []
      }
      qualitativa_detratores_lea: {
        Row: {
          row_key: string
          row_hash: string
          origem_aba: string
          id_pesquisa: string | null
          id_chamada: string | null
          data_contato: string | null
          canal: string | null
          celula: string | null
          canal_contato: string | null
          operador: string | null
          bp: string | null
          supervisor: string | null
          turno: string | null
          senioridade: string | null
          site: string | null
          nota_nps: string | null
          classe: string | null
          motivo_contato_assunto: string | null
          detalhe_motivo: string | null
          cliente_resolvido: string | null
          cliente_insatisfacao_marcada: string | null
          cliente_qtd_ligacoes: string | null
          lea_fcr: string | null
          lea_x_cliente: string | null
          lea_motivo_nao_fcr: string | null
          lea_grupo_motivo: string | null
          lea_nota: string | null
          cliente_comentario_nps: string | null
          cliente_comentario_adicional: string | null
          lea_motivo_contato: string | null
          lea_resolucao: string | null
          lea_acao_operador: string | null
          lea_comportamento_incomum: string | null
          causa_principal_fcr: string | null
          causa_secundaria_fcr: string | null
          causa_principal_nps: string | null
          causa_secundaria_nps: string | null
          motivo_contato_avaliado: string | null
          agente_considerou_bot: string | null
          controlavel_konecta: string | null
          lea_avaliou_certo: string | null
          acao_melhoria: string | null
          responsavel_acao: string | null
          agente_fomentou_nps: string | null
          observacao_analista: string | null
          analista: string | null
          data_analise: string | null
          updated_at: string
        }
        Insert: {
          row_key: string
          row_hash: string
          origem_aba?: string
          id_pesquisa?: string | null
          id_chamada?: string | null
          data_contato?: string | null
          canal?: string | null
          celula?: string | null
          canal_contato?: string | null
          operador?: string | null
          bp?: string | null
          supervisor?: string | null
          turno?: string | null
          senioridade?: string | null
          site?: string | null
          nota_nps?: string | null
          classe?: string | null
          motivo_contato_assunto?: string | null
          detalhe_motivo?: string | null
          cliente_resolvido?: string | null
          cliente_insatisfacao_marcada?: string | null
          cliente_qtd_ligacoes?: string | null
          lea_fcr?: string | null
          lea_x_cliente?: string | null
          lea_motivo_nao_fcr?: string | null
          lea_grupo_motivo?: string | null
          lea_nota?: string | null
          cliente_comentario_nps?: string | null
          cliente_comentario_adicional?: string | null
          lea_motivo_contato?: string | null
          lea_resolucao?: string | null
          lea_acao_operador?: string | null
          lea_comportamento_incomum?: string | null
          causa_principal_fcr?: string | null
          causa_secundaria_fcr?: string | null
          causa_principal_nps?: string | null
          causa_secundaria_nps?: string | null
          motivo_contato_avaliado?: string | null
          agente_considerou_bot?: string | null
          controlavel_konecta?: string | null
          lea_avaliou_certo?: string | null
          acao_melhoria?: string | null
          responsavel_acao?: string | null
          agente_fomentou_nps?: string | null
          observacao_analista?: string | null
          analista?: string | null
          data_analise?: string | null
          updated_at?: string
        }
        Update: Partial<Database["public"]["Tables"]["qualitativa_detratores_lea"]["Insert"]>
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