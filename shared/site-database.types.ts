
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "contratos_produzidos": {
                  Row: {
                    "chave_negocio": string | null,"criado_em": string,"dono": string,"tipo": string,"versao": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chave_negocio"?: string | null,"criado_em"?: string,"dono": string,"tipo": string,"versao"?: number
                  }
                  Update: {
                    "chave_negocio"?: string | null,"criado_em"?: string,"dono"?: string,"tipo"?: string,"versao"?: number
                  }
                  Relationships: [
                    
                  ]
                },"evento_destinos": {
                  Row: {
                    "ativo": boolean,"criado_em": string,"max_tentativas": number,"nome": string,"nome_chave": string,"segredo_env": string,"tipos": (string)[],"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"criado_em"?: string,"max_tentativas"?: number,"nome": string,"nome_chave"?: string,"segredo_env": string,"tipos"?: (string)[],"url": string
                  }
                  Update: {
                    "ativo"?: boolean,"criado_em"?: string,"max_tentativas"?: number,"nome"?: string,"nome_chave"?: string,"segredo_env"?: string,"tipos"?: (string)[],"url"?: string
                  }
                  Relationships: [
                    
                  ]
                },"evento_inbox": {
                  Row: {
                    "dados": NonNullable<Json>,"evento_id": string,"ids": NonNullable<Json>,"motivo": string | null,"ocorrido_em": string | null,"origem": string | null,"processado_em": string | null,"recebido_em": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dados"?: NonNullable<Json>,"evento_id": string,"ids"?: NonNullable<Json>,"motivo"?: string | null,"ocorrido_em"?: string | null,"origem"?: string | null,"processado_em"?: string | null,"recebido_em"?: string,"tipo": string
                  }
                  Update: {
                    "dados"?: NonNullable<Json>,"evento_id"?: string,"ids"?: NonNullable<Json>,"motivo"?: string | null,"ocorrido_em"?: string | null,"origem"?: string | null,"processado_em"?: string | null,"recebido_em"?: string,"tipo"?: string
                  }
                  Relationships: [
                    
                  ]
                },"evento_inbox_erros": {
                  Row: {
                    "erro": string,"evento_id": string,"primeiro_em": string,"resolvido_em": string | null,"tentativas": number,"tipo": string,"ultimo_em": string
                  }
                  ComputedFields: never
                  Insert: {
                    "erro": string,"evento_id": string,"primeiro_em"?: string,"resolvido_em"?: string | null,"tentativas"?: number,"tipo": string,"ultimo_em"?: string
                  }
                  Update: {
                    "erro"?: string,"evento_id"?: string,"primeiro_em"?: string,"resolvido_em"?: string | null,"tentativas"?: number,"tipo"?: string,"ultimo_em"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evento_inbox_erros_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: true
      referencedRelation: "evento_inbox"
      referencedColumns: ["evento_id"]
    }
                  ]
                },"evento_publicacao_falha": {
                  Row: {
                    "chave_negocio": string | null,"criado_em": string,"dados": Json | null,"evento_id": string | null,"id": number,"ids": Json | null,"motivo": string,"origem": string | null,"republicado_em": string | null,"tipo": string,"versao": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "chave_negocio"?: string | null,"criado_em"?: string,"dados"?: Json | null,"evento_id"?: string | null,"id"?: number,"ids"?: Json | null,"motivo": string,"origem"?: string | null,"republicado_em"?: string | null,"tipo": string,"versao"?: number | null
                  }
                  Update: {
                    "chave_negocio"?: string | null,"criado_em"?: string,"dados"?: Json | null,"evento_id"?: string | null,"id"?: number,"ids"?: Json | null,"motivo"?: string,"origem"?: string | null,"republicado_em"?: string | null,"tipo"?: string,"versao"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"outbox": {
                  Row: {
                    "chave_unica": string,"dados": NonNullable<Json>,"evento_id": string,"ids": NonNullable<Json>,"ocorrido_em": string,"origem": string,"tipo": string,"versao": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chave_unica": string,"dados"?: NonNullable<Json>,"evento_id"?: string,"ids"?: NonNullable<Json>,"ocorrido_em"?: string,"origem": string,"tipo": string,"versao"?: number
                  }
                  Update: {
                    "chave_unica"?: string,"dados"?: NonNullable<Json>,"evento_id"?: string,"ids"?: NonNullable<Json>,"ocorrido_em"?: string,"origem"?: string,"tipo"?: string,"versao"?: number
                  }
                  Relationships: [
                    
                  ]
                },"outbox_entregas": {
                  Row: {
                    "destino": string,"entregue_em": string | null,"evento_id": string,"proxima_tentativa_em": string,"reservado_em": string | null,"status": string,"tentativas": number,"ultimo_erro": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "destino": string,"entregue_em"?: string | null,"evento_id": string,"proxima_tentativa_em"?: string,"reservado_em"?: string | null,"status"?: string,"tentativas"?: number,"ultimo_erro"?: string | null
                  }
                  Update: {
                    "destino"?: string,"entregue_em"?: string | null,"evento_id"?: string,"proxima_tentativa_em"?: string,"reservado_em"?: string | null,"status"?: string,"tentativas"?: number,"ultimo_erro"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "outbox_entregas_destino_fkey"
      columns: ["destino"]
isOneToOne: false
      referencedRelation: "evento_destinos"
      referencedColumns: ["nome"]
    },{
      foreignKeyName: "outbox_entregas_destino_fkey"
      columns: ["destino"]
isOneToOne: false
      referencedRelation: "evento_fila_saude"
      referencedColumns: ["destino"]
    },{
      foreignKeyName: "outbox_entregas_destino_fkey"
      columns: ["destino"]
isOneToOne: false
      referencedRelation: "evento_rota_saude"
      referencedColumns: ["destino"]
    },{
      foreignKeyName: "outbox_entregas_evento_id_fkey"
      columns: ["evento_id"]
isOneToOne: false
      referencedRelation: "outbox"
      referencedColumns: ["evento_id"]
    }
<<<<<<< HEAD
    Functions: {
      apply_site_notification_provider_event: {
        Args: {
          p_bounce_reason?: string
          p_event_type: string
          p_occurred_at: string
          p_provider: string
          p_provider_event_id: string
          p_provider_message_id: string
        }
        Returns: Json
      }
      approval_activity_for_email_hash: {
        Args: { p_email_hash: string }
        Returns: Json
      }
      approval_events_for_token: { Args: { p_token: string }; Returns: Json }
      attach_my_briefing_assets_to_quote: {
        Args: { p_asset_ids: string[]; p_request_id: string }
        Returns: number
      }
      can_delete_my_unverified_briefing_asset_path: {
        Args: { p_path: string }
        Returns: boolean
      }
      cancel_site_notification_backlog: {
        Args: { p_reason: string }
        Returns: Json
      }
      check_cron_heartbeats: {
        Args: never
        Returns: {
          consecutive_failures: number
          expected_interval_seconds: number
          is_late: boolean
          last_failed_at: string
          last_failure_detail: string
          last_ok_at: string
          name: string
          seconds_since_activity: number
          status: string
        }[]
      }
      check_site_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window: string }
        Returns: boolean
      }
      claim_my_quote_requests: { Args: never; Returns: Json }
      claim_site_commercial_team_alert: {
        Args: { p_request_id: string }
        Returns: Json
      }
      claim_site_commercial_team_alerts: {
        Args: { p_batch_size?: number }
        Returns: Json
      }
      claim_site_notification_deliveries: {
        Args: { p_batch_size?: number; p_channels: string[] }
        Returns: Json
      }
      claim_site_quote_notification: {
        Args: { p_channel: string; p_request_id: string }
        Returns: Json
      }
      client_errors_since: {
        Args: { p_minutes?: number }
        Returns: {
          error_class: string
          last_at: string
          route: string
          total: number
        }[]
      }
      close_site_quote_with_outcome: {
        Args: {
          p_loss_reason?: string
          p_outcome: string
          p_request_id: string
        }
        Returns: Json
      }
      confirm_site_briefing_asset_sanitized: {
        Args: {
          p_id: string
          p_mime_type: string
          p_sanitized_size_bytes: number
          p_storage_path: string
        }
        Returns: string
      }
      confirm_site_briefing_asset_verification: {
        Args: {
          p_id: string
          p_mime_type: string
          p_size_bytes: number
          p_storage_path: string
        }
        Returns: string
      }
      correct_my_data: {
        Args: { p_company: string; p_display_name: string }
        Returns: Json
      }
      correct_my_quote_phone: {
        Args: { p_phone: string; p_request_id: string }
        Returns: Json
      }
      create_my_briefing_asset: {
        Args: {
          p_kind?: string
          p_mime_type: string
          p_original_name: string
          p_size_bytes: number
        }
        Returns: Json
      }
      create_site_contact_request: {
        Args: { p_payload: Json; p_request_meta: Json }
        Returns: Json
      }
      create_site_quote_request: {
        Args: { p_payload: Json; p_request_meta: Json }
        Returns: Json
      }
      create_site_shared_selection: {
        Args: {
          p_branding?: Json
          p_identifier_hash: string
          p_items: Json
          p_logo_consent?: boolean
          p_management_token_hash: string
        }
        Returns: Json
      }
      delete_my_brand_kit: { Args: { p_id: string }; Returns: boolean }
      delete_my_briefing_asset: { Args: { p_id: string }; Returns: boolean }
      delete_my_data: { Args: never; Returns: Json }
      delete_my_kit: { Args: { p_id: string }; Returns: boolean }
      delete_my_magazine: { Args: { p_id: string }; Returns: boolean }
      delete_my_mockup: { Args: { p_id: string }; Returns: boolean }
      delete_my_moment: { Args: { p_id: string }; Returns: boolean }
      delete_my_selection: {
        Args: { p_expected_version: number; p_id: string }
        Returns: boolean
      }
      duplicate_my_kit: { Args: { p_id: string }; Returns: Json }
      duplicate_my_magazine: { Args: { p_id: string }; Returns: Json }
      erase_customer_data: {
        Args: { p_email: string; p_user_id?: string }
        Returns: Json
      }
      evento_inbox_processar: {
        Args: { p_evento_id: string; p_processar?: string }
        Returns: Json
      }
      eventos_cron_valido: { Args: { p_token: string }; Returns: boolean }
      eventos_cuidar: { Args: never; Returns: Json }
      eventos_destino_ativar: {
        Args: { p_ativo: boolean; p_nome: string }
        Returns: boolean
      }
      eventos_destino_salvar: {
        Args: {
          p_ativo?: boolean
          p_max_tentativas?: number
          p_nome: string
          p_segredo_env: string
          p_tipos: string[]
          p_url: string
        }
        Returns: string
      }
      eventos_finalizar: {
        Args: {
          p_destino: string
          p_erro?: string
          p_evento_id: string
          p_ok: boolean
        }
        Returns: string
      }
      eventos_publicar: {
        Args: {
          p_chave_unica?: string
          p_dados?: Json
          p_ids?: Json
          p_origem: string
          p_tipo: string
          p_versao?: number
        }
        Returns: string
      }
      eventos_receber: {
        Args: {
          p_dados: Json
          p_evento_id: string
          p_ids: Json
          p_ocorrido_em: string
          p_origem: string
          p_processar?: string
          p_tipo: string
        }
        Returns: boolean
      }
      eventos_reenfileirar: {
        Args: { p_destino?: string; p_evento_id: string }
        Returns: number
      }
      eventos_reenviar_janela: {
        Args: { p_ate: string; p_de: string; p_destino: string }
        Returns: number
      }
      eventos_reprocessar_entrada: {
        Args: { p_evento_id: string }
        Returns: boolean
      }
      eventos_reprocessar_sem_tratador: {
        Args: { p_desde?: string; p_limite?: number; p_tipo?: string }
        Returns: number
      }
      eventos_republicar_sem_destino: {
        Args: { p_limite?: number; p_tipo?: string }
        Returns: number
      }
      eventos_reservar_lote: { Args: { p_limite?: number }; Returns: Json }
      eventos_rota_testar: {
        Args: { p_destino?: string; p_origem: string }
        Returns: Json
      }
      eventos_segredo_destino: { Args: { p_nome: string }; Returns: string }
      export_my_data: { Args: never; Returns: Json }
      finalize_briefing_asset_retention: {
        Args: { p_batch_size?: number; p_storage_paths: string[] }
        Returns: number
      }
      finalize_site_data_retention: {
        Args: {
          p_batch_size?: number
          p_quote_ids: string[]
          p_storage_paths: string[]
        }
        Returns: Json
      }
      finalize_site_notification_delivery: {
        Args: {
          p_delivery_id: string
          p_error_code?: string
          p_lease_token: string
          p_provider?: string
          p_provider_message_id?: string
          p_retry_after_seconds?: number
          p_status: string
        }
        Returns: boolean
      }
      finalize_site_storage_retention: {
        Args: { p_batch_size?: number; p_objects: Json }
        Returns: Json
      }
      get_briefing_asset_retention_candidates: {
        Args: { p_batch_size?: number }
        Returns: Json
      }
      get_my_briefing_asset_verification: {
        Args: { p_id: string }
        Returns: Json
      }
      get_my_data_access: { Args: never; Returns: Json }
      get_my_proposal_document: {
        Args: { p_proposal_id: string }
        Returns: Json
      }
      get_my_quote_request: { Args: { p_request_id: string }; Returns: Json }
      get_my_quote_requests: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      get_site_data_retention_candidates: {
        Args: { p_batch_size?: number }
        Returns: Json
      }
      get_site_notification_delivery_report: {
        Args: { p_limit?: number }
        Returns: Json
      }
      get_site_notification_suppression: {
        Args: { p_email_hash: string }
        Returns: Json
      }
      get_site_quote_request: { Args: { p_request_id: string }; Returns: Json }
      get_site_shared_selection: {
        Args: { p_identifier_hash: string; p_token: string }
        Returns: Json
      }
      get_site_shared_selection_logo: {
        Args: { p_identifier_hash: string; p_token: string }
        Returns: Json
      }
      increment_magazine_open: { Args: { p_token: string }; Returns: undefined }
      link_my_shared_selections: { Args: { p_links: Json }; Returns: number }
      link_site_shared_selections: {
        Args: {
          p_client_request_id: string
          p_identifier_hash: string
          p_links: Json
          p_request_id: string
        }
        Returns: number
      }
      list_my_brand_kits: { Args: never; Returns: Json }
      list_my_briefing_assets: { Args: never; Returns: Json }
      list_my_kits: { Args: { p_include_archived?: boolean }; Returns: Json }
      list_my_magazines: {
        Args: { p_include_archived?: boolean }
        Returns: Json
      }
      list_my_mockups: { Args: never; Returns: Json }
      list_my_moments: { Args: never; Returns: Json }
      list_my_occasion_favorites: { Args: never; Returns: Json }
      list_my_selections: {
        Args: { p_include_archived?: boolean }
        Returns: Json
      }
      list_site_contact_requests: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      list_site_quote_requests: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: string
        }
        Returns: Json
      }
      lookup_site_notification_suppression: {
        Args: { p_email_hash: string }
        Returns: Json
      }
      mark_site_commercial_watch_seen: {
        Args: { p_ids: string[] }
        Returns: number
      }
      mark_site_quotes_reminded: { Args: { p_ids: string[] }; Returns: number }
      matches_my_briefing_asset_upload: {
        Args: { p_metadata: Json; p_path: string }
        Returns: boolean
      }
      owns_my_briefing_asset_path: {
        Args: { p_path: string }
        Returns: boolean
      }
      preflight_site_lead_request: {
        Args: {
          p_client_request_id: string
          p_identifier_hash: string
          p_request_kind: string
        }
        Returns: boolean
      }
      publish_site_quote_proposal: {
        Args: {
          p_request_id: string
          p_storage_path: string
          p_title: string
          p_valid_until?: string
        }
        Returns: Json
      }
      purge_archived_customer_selections: {
        Args: { p_batch_size?: number }
        Returns: number
      }
      purge_site_admin_audit_logs: {
        Args: { p_batch_size?: number; p_retention_days?: number }
        Returns: Json
      }
      purge_site_notification_provider_events: {
        Args: { p_batch_size?: number; p_retention_days?: number }
        Returns: Json
      }
      purge_site_pii_read_audit_log: {
        Args: { p_batch_size?: number; p_retention_days?: number }
        Returns: Json
      }
      reconcile_site_notification_provider_events: {
        Args: { p_batch_size?: number }
        Returns: Json
      }
      record_approval_event: {
        Args: {
          p_acao: string
          p_item_ref?: string
          p_nome_opcional?: string
          p_recado?: string
          p_token: string
        }
        Returns: Json
      }
      record_cron_heartbeat: {
        Args: { p_detail?: string; p_name: string; p_ok: boolean }
        Returns: undefined
      }
      record_site_client_errors: { Args: { p_events: Json }; Returns: number }
      record_site_notification_dispatch_started: {
        Args: { p_delivery_id: string; p_lease_token: string }
        Returns: boolean
      }
      record_site_notification_provider_acceptance: {
        Args: {
          p_delivery_id: string
          p_lease_token: string
          p_provider: string
          p_provider_message_id: string
        }
        Returns: boolean
      }
      reject_site_briefing_asset_verification: {
        Args: { p_id: string; p_storage_path: string }
        Returns: boolean
      }
      reply_site_quote_adjustment: {
        Args: { p_adjustment_id: string; p_response: string; p_status?: string }
        Returns: Json
      }
      reprocess_site_notification_deliveries: {
        Args: { p_delivery_ids: string[]; p_reason: string }
        Returns: Json
      }
      request_my_quote_adjustment: {
        Args: {
          p_client_request_id: string
          p_message: string
          p_request_id: string
        }
        Returns: Json
      }
      revoke_my_brand_kit_consent: { Args: never; Returns: Json }
      revoke_site_shared_selection: {
        Args: {
          p_identifier_hash: string
          p_management_token_hash: string
          p_token: string
        }
        Returns: Json
      }
      save_my_brand_kit: {
        Args: { p_cores: Json; p_logo_asset_id?: string; p_nome: string }
        Returns: Json
      }
      save_my_kit: {
        Args: {
          p_box?: string
          p_identity?: Json
          p_items: Json
          p_mensagem?: string
          p_nome: string
        }
        Returns: Json
      }
      save_my_magazine: {
        Args: {
          p_branding?: Json
          p_items: Json
          p_modelo: string
          p_nome: string
          p_selection_token?: string
        }
        Returns: Json
      }
      save_my_mockup: {
        Args: {
          p_area: Json
          p_id?: string
          p_image_asset_id: string
          p_logo_asset_id?: string
          p_sku: string
        }
        Returns: Json
      }
      save_my_moment: {
        Args: {
          p_data: string
          p_origem?: string
          p_remind_at?: string
          p_titulo: string
        }
        Returns: Json
      }
      save_my_selection: {
        Args: {
          p_campaign?: Json
          p_expected_version?: number
          p_id?: string
          p_references: Json
          p_title: string
        }
        Returns: Json
      }
      set_my_kit_archived: {
        Args: { p_archived: boolean; p_id: string }
        Returns: boolean
      }
      set_my_magazine_archived: {
        Args: { p_archived: boolean; p_id: string }
        Returns: boolean
      }
      set_my_occasion_favorite: {
        Args: { p_occasion_id: string; p_saved: boolean }
        Returns: Json
      }
      set_my_selection_archived: {
        Args: { p_archived: boolean; p_expected_version: number; p_id: string }
        Returns: Json
      }
      site_commercial_watch: {
        Args: { p_hours?: number; p_limit?: number }
        Returns: Json
      }
      site_funnel: { Args: { p_days?: number }; Returns: Json }
      site_notification_queue_health: { Args: never; Returns: Json }
      site_quotes_awaiting_first_reply: {
        Args: { p_limit?: number }
        Returns: Json
      }
      site_quotes_without_progress: {
        Args: { p_limit?: number }
        Returns: Json
      }
      tarefas_processar_evento: {
        Args: {
          p_dados: Json
          p_evento_id: string
          p_origem: string
          p_tipo: string
        }
        Returns: Json
      }
      update_site_contact_status: {
        Args: { p_request_id: string; p_status: string }
        Returns: Json
      }
      update_site_quote_status: {
        Args: { p_request_id: string; p_status: string }
        Returns: Json
      }
      withdraw_my_quote_contact_consent: {
        Args: { p_request_id: string }
        Returns: Json
      }
      withdraw_my_whatsapp_consent: {
        Args: { p_request_id?: string }
        Returns: Json
      }
=======
                  ]
                }
          }
          Views: {
            "evento_fila_motivos": {
                  Row: {
                    "destino": string | null,"mais_antiga": string | null,"motivo": string | null,"quantidade": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"evento_fila_saude": {
                  Row: {
                    "ativo": boolean,"com_erro": number | null,"destino": string,"idade_minutos": number | null,"mortos": number | null,"pendentes": number | null,"sem_destino": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"evento_inbox_sem_tratador": {
                  Row: {
                    "mais_antigo": string | null,"mais_recente": string | null,"origem": string | null,"quantidade": number | null,"tipo": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"evento_rota_entrada": {
                  Row: {
                    "origem": string | null,"testes_recebidos": number | null,"ultimo_teste_recebido_em": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"evento_rota_saude": {
                  Row: {
                    "ativo": boolean,"destino": string,"situacao": string | null,"ultima_entrega_real_em": string | null,"ultimo_teste_em": string | null,"ultimo_teste_entregue_em": string | null,"ultimo_teste_erro": string | null,"ultimo_teste_status": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_site_demand_by_sector": {
                  Row: {
                    "category": string,"orders": number | null,"sector": string | null,"window_days": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "apply_site_notification_provider_event":
{ Args: { "p_bounce_reason"?: string,"p_event_type": string,"p_occurred_at": string,"p_provider": string,"p_provider_event_id": string,"p_provider_message_id": string }; Returns: Json
                           },
"approval_events_for_token":
{ Args: { "p_token": string }; Returns: Json
                           },
"attach_my_briefing_assets_to_quote":
{ Args: { "p_asset_ids": (string)[],"p_request_id": string }; Returns: number
                           },
"can_delete_my_unverified_briefing_asset_path":
{ Args: { "p_path": string }; Returns: boolean
                           },
"cancel_site_notification_backlog":
{ Args: { "p_reason": string }; Returns: Json
                           },
"check_cron_heartbeats":
{ Args: Record<PropertyKey, never>; Returns: {
              "consecutive_failures": number,"expected_interval_seconds": number,"is_late": boolean,"last_failed_at": string,"last_failure_detail": string,"last_ok_at": string,"name": string,"seconds_since_activity": number,"status": string
            }[]
                           },
"check_site_rate_limit":
{ Args: { "p_key": string,"p_limit": number,"p_window": string }; Returns: boolean
                           },
"claim_my_quote_requests":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"claim_site_commercial_team_alert":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"claim_site_commercial_team_alerts":
{ Args: { "p_batch_size"?: number }; Returns: Json
                           },
"claim_site_notification_deliveries":
{ Args: { "p_batch_size"?: number,"p_channels": (string)[] }; Returns: Json
                           },
"claim_site_quote_notification":
{ Args: { "p_channel": string,"p_request_id": string }; Returns: Json
                           },
"client_errors_since":
{ Args: { "p_minutes"?: number }; Returns: {
              "error_class": string,"last_at": string,"route": string,"total": number
            }[]
                           },
"close_site_quote_with_outcome":
{ Args: { "p_loss_reason"?: string,"p_outcome": string,"p_request_id": string }; Returns: Json
                           },
"confirm_site_briefing_asset_sanitized":
{ Args: { "p_id": string,"p_mime_type": string,"p_sanitized_size_bytes": number,"p_storage_path": string }; Returns: string
                           },
"confirm_site_briefing_asset_verification":
{ Args: { "p_id": string,"p_mime_type": string,"p_size_bytes": number,"p_storage_path": string }; Returns: string
                           },
"correct_my_data":
{ Args: { "p_company": string,"p_display_name": string }; Returns: Json
                           },
"correct_my_quote_phone":
{ Args: { "p_phone": string,"p_request_id": string }; Returns: Json
                           },
"create_my_briefing_asset":
{ Args: { "p_kind"?: string,"p_mime_type": string,"p_original_name": string,"p_size_bytes": number }; Returns: Json
                           },
"create_site_contact_request":
{ Args: { "p_payload": Json,"p_request_meta": Json }; Returns: Json
                           },
"create_site_quote_request":
{ Args: { "p_payload": Json,"p_request_meta": Json }; Returns: Json
                           },
"create_site_shared_selection":
{ Args: { "p_branding"?: Json,"p_identifier_hash": string,"p_items": Json,"p_logo_consent"?: boolean,"p_management_token_hash": string }; Returns: Json
                           },
"delete_my_brand_kit":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_briefing_asset":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"delete_my_kit":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_magazine":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_mockup":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_moment":
{ Args: { "p_id": string }; Returns: boolean
                           },
"delete_my_selection":
{ Args: { "p_expected_version": number,"p_id": string }; Returns: boolean
                           },
"duplicate_my_kit":
{ Args: { "p_id": string }; Returns: Json
                           },
"duplicate_my_magazine":
{ Args: { "p_id": string }; Returns: Json
                           },
"erase_customer_data":
{ Args: { "p_email": string,"p_user_id"?: string }; Returns: Json
                           },
"evento_inbox_processar":
{ Args: { "p_evento_id": string,"p_processar"?: string }; Returns: Json
                           },
"eventos_cron_valido":
{ Args: { "p_token": string }; Returns: boolean
                           },
"eventos_cuidar":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"eventos_destino_ativar":
{ Args: { "p_ativo": boolean,"p_nome": string }; Returns: boolean
                           },
"eventos_destino_salvar":
{ Args: { "p_ativo"?: boolean,"p_max_tentativas"?: number,"p_nome": string,"p_segredo_env": string,"p_tipos": (string)[],"p_url": string }; Returns: string
                           },
"eventos_finalizar":
{ Args: { "p_destino": string,"p_erro"?: string,"p_evento_id": string,"p_ok": boolean }; Returns: string
                           },
"eventos_publicar":
{ Args: { "p_chave_unica"?: string,"p_dados"?: Json,"p_ids"?: Json,"p_origem": string,"p_tipo": string,"p_versao"?: number }; Returns: string
                           },
"eventos_receber":
{ Args: { "p_dados": Json,"p_evento_id": string,"p_ids": Json,"p_ocorrido_em": string,"p_origem": string,"p_processar"?: string,"p_tipo": string }; Returns: boolean
                           },
"eventos_reenfileirar":
{ Args: { "p_destino"?: string,"p_evento_id": string }; Returns: number
                           },
"eventos_reenviar_janela":
{ Args: { "p_ate": string,"p_de": string,"p_destino": string }; Returns: number
                           },
"eventos_reprocessar_entrada":
{ Args: { "p_evento_id": string }; Returns: boolean
                           },
"eventos_reprocessar_sem_tratador":
{ Args: { "p_desde"?: string,"p_limite"?: number,"p_tipo"?: string }; Returns: number
                           },
"eventos_republicar_sem_destino":
{ Args: { "p_limite"?: number,"p_tipo"?: string }; Returns: number
                           },
"eventos_reservar_lote":
{ Args: { "p_limite"?: number }; Returns: Json
                           },
"eventos_rota_testar":
{ Args: { "p_destino"?: string,"p_origem": string }; Returns: Json
                           },
"eventos_segredo_destino":
{ Args: { "p_nome": string }; Returns: string
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"finalize_briefing_asset_retention":
{ Args: { "p_batch_size"?: number,"p_storage_paths": (string)[] }; Returns: number
                           },
"finalize_site_data_retention":
{ Args: { "p_batch_size"?: number,"p_quote_ids": (string)[],"p_storage_paths": (string)[] }; Returns: Json
                           },
"finalize_site_notification_delivery":
{ Args: { "p_delivery_id": string,"p_error_code"?: string,"p_lease_token": string,"p_provider"?: string,"p_provider_message_id"?: string,"p_retry_after_seconds"?: number,"p_status": string }; Returns: boolean
                           },
"finalize_site_storage_retention":
{ Args: { "p_batch_size"?: number,"p_objects": Json }; Returns: Json
                           },
"get_briefing_asset_retention_candidates":
{ Args: { "p_batch_size"?: number }; Returns: Json
                           },
"get_my_briefing_asset_verification":
{ Args: { "p_id": string }; Returns: Json
                           },
"get_my_data_access":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"get_my_proposal_document":
{ Args: { "p_proposal_id": string }; Returns: Json
                           },
"get_my_quote_request":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"get_my_quote_requests":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: Json
                           },
"get_site_data_retention_candidates":
{ Args: { "p_batch_size"?: number }; Returns: Json
                           },
"get_site_notification_delivery_report":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"get_site_notification_suppression":
{ Args: { "p_email_hash": string }; Returns: Json
                           },
"get_site_quote_request":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"get_site_shared_selection":
{ Args: { "p_identifier_hash": string,"p_token": string }; Returns: Json
                           },
"get_site_shared_selection_logo":
{ Args: { "p_identifier_hash": string,"p_token": string }; Returns: Json
                           },
"increment_magazine_open":
{ Args: { "p_token": string }; Returns: undefined
                           },
"link_my_shared_selections":
{ Args: { "p_links": Json }; Returns: number
                           },
"link_site_shared_selections":
{ Args: { "p_client_request_id": string,"p_identifier_hash": string,"p_links": Json,"p_request_id": string }; Returns: number
                           },
"list_my_brand_kits":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_my_briefing_assets":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_my_kits":
{ Args: { "p_include_archived"?: boolean }; Returns: Json
                           },
"list_my_magazines":
{ Args: { "p_include_archived"?: boolean }; Returns: Json
                           },
"list_my_mockups":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_my_moments":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_my_occasion_favorites":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"list_my_selections":
{ Args: { "p_include_archived"?: boolean }; Returns: Json
                           },
"list_site_contact_requests":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: Json
                           },
"list_site_quote_requests":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: Json
                           },
"lookup_site_notification_suppression":
{ Args: { "p_email_hash": string }; Returns: Json
                           },
"mark_site_commercial_watch_seen":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"mark_site_quotes_reminded":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"matches_my_briefing_asset_upload":
{ Args: { "p_metadata": Json,"p_path": string }; Returns: boolean
                           },
"owns_my_briefing_asset_path":
{ Args: { "p_path": string }; Returns: boolean
                           },
"preflight_site_lead_request":
{ Args: { "p_client_request_id": string,"p_identifier_hash": string,"p_request_kind": string }; Returns: boolean
                           },
"publish_site_quote_proposal":
{ Args: { "p_request_id": string,"p_storage_path": string,"p_title": string,"p_valid_until"?: string }; Returns: Json
                           },
"purge_archived_customer_selections":
{ Args: { "p_batch_size"?: number }; Returns: number
                           },
"purge_site_admin_audit_logs":
{ Args: { "p_batch_size"?: number,"p_retention_days"?: number }; Returns: Json
                           },
"purge_site_notification_provider_events":
{ Args: { "p_batch_size"?: number,"p_retention_days"?: number }; Returns: Json
                           },
"purge_site_pii_read_audit_log":
{ Args: { "p_batch_size"?: number,"p_retention_days"?: number }; Returns: Json
                           },
"reconcile_site_notification_provider_events":
{ Args: { "p_batch_size"?: number }; Returns: Json
                           },
"record_approval_event":
{ Args: { "p_acao": string,"p_item_ref"?: string,"p_nome_opcional"?: string,"p_recado"?: string,"p_token": string }; Returns: Json
                           },
"record_cron_heartbeat":
{ Args: { "p_detail"?: string,"p_name": string,"p_ok": boolean }; Returns: undefined
                           },
"record_site_client_errors":
{ Args: { "p_events": Json }; Returns: number
                           },
"record_site_notification_dispatch_started":
{ Args: { "p_delivery_id": string,"p_lease_token": string }; Returns: boolean
                           },
"record_site_notification_provider_acceptance":
{ Args: { "p_delivery_id": string,"p_lease_token": string,"p_provider": string,"p_provider_message_id": string }; Returns: boolean
                           },
"reject_site_briefing_asset_verification":
{ Args: { "p_id": string,"p_storage_path": string }; Returns: boolean
                           },
"reply_site_quote_adjustment":
{ Args: { "p_adjustment_id": string,"p_response": string,"p_status"?: string }; Returns: Json
                           },
"reprocess_site_notification_deliveries":
{ Args: { "p_delivery_ids": (string)[],"p_reason": string }; Returns: Json
                           },
"request_my_quote_adjustment":
{ Args: { "p_client_request_id": string,"p_message": string,"p_request_id": string }; Returns: Json
                           },
"revoke_my_brand_kit_consent":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"revoke_site_shared_selection":
{ Args: { "p_identifier_hash": string,"p_management_token_hash": string,"p_token": string }; Returns: Json
                           },
"save_my_brand_kit":
{ Args: { "p_cores": Json,"p_logo_asset_id"?: string,"p_nome": string }; Returns: Json
                           },
"save_my_kit":
{ Args: { "p_box"?: string,"p_identity"?: Json,"p_items": Json,"p_mensagem"?: string,"p_nome": string }; Returns: Json
                           },
"save_my_magazine":
{ Args: { "p_branding"?: Json,"p_items": Json,"p_modelo": string,"p_nome": string,"p_selection_token"?: string }; Returns: Json
                           },
"save_my_mockup":
{ Args: { "p_area": Json,"p_id"?: string,"p_image_asset_id": string,"p_logo_asset_id"?: string,"p_sku": string }; Returns: Json
                           },
"save_my_moment":
{ Args: { "p_data": string,"p_origem"?: string,"p_remind_at"?: string,"p_titulo": string }; Returns: Json
                           },
"save_my_selection":
{ Args: { "p_campaign"?: Json,"p_expected_version"?: number,"p_id"?: string,"p_references": Json,"p_title": string }; Returns: Json
                           },
"set_my_kit_archived":
{ Args: { "p_archived": boolean,"p_id": string }; Returns: boolean
                           },
"set_my_magazine_archived":
{ Args: { "p_archived": boolean,"p_id": string }; Returns: boolean
                           },
"set_my_occasion_favorite":
{ Args: { "p_occasion_id": string,"p_saved": boolean }; Returns: Json
                           },
"set_my_selection_archived":
{ Args: { "p_archived": boolean,"p_expected_version": number,"p_id": string }; Returns: Json
                           },
"site_commercial_watch":
{ Args: { "p_hours"?: number,"p_limit"?: number }; Returns: Json
                           },
"site_funnel":
{ Args: { "p_days"?: number }; Returns: Json
                           },
"site_notification_queue_health":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"site_quotes_awaiting_first_reply":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"site_quotes_without_progress":
{ Args: { "p_limit"?: number }; Returns: Json
                           },
"tarefas_processar_evento":
{ Args: { "p_dados": Json,"p_evento_id": string,"p_origem": string,"p_tipo": string }; Returns: Json
                           },
"update_site_contact_status":
{ Args: { "p_request_id": string,"p_status": string }; Returns: Json
                           },
"update_site_quote_status":
{ Args: { "p_request_id": string,"p_status": string }; Returns: Json
                           },
"withdraw_my_quote_contact_consent":
{ Args: { "p_request_id": string }; Returns: Json
                           },
"withdraw_my_whatsapp_consent":
{ Args: { "p_request_id"?: string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"site_private": {
          Tables: {
            "admin_audit_log": {
                  Row: {
                    "application_name": string | null,"id": number,"occurred_at": string,"operation": string,"performed_by": string,"row_id": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "application_name"?: string | null,"id"?: never,"occurred_at"?: string,"operation": string,"performed_by": string,"row_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "application_name"?: string | null,"id"?: never,"occurred_at"?: string,"operation"?: string,"performed_by"?: string,"row_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"admin_ddl_log": {
                  Row: {
                    "command_tag": string,"id": number,"object_type": string | null,"occurred_at": string,"performed_by": string,"schema_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "command_tag": string,"id"?: never,"object_type"?: string | null,"occurred_at"?: string,"performed_by": string,"schema_name"?: string | null
                  }
                  Update: {
                    "command_tag"?: string,"id"?: never,"object_type"?: string | null,"occurred_at"?: string,"performed_by"?: string,"schema_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"approval_events": {
                  Row: {
                    "acao": string,"created_at": string,"id": string,"item_ref": string | null,"nome_opcional": string | null,"recado": string | null,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acao": string,"created_at"?: string,"id"?: string,"item_ref"?: string | null,"nome_opcional"?: string | null,"recado"?: string | null,"token": string
                  }
                  Update: {
                    "acao"?: string,"created_at"?: string,"id"?: string,"item_ref"?: string | null,"nome_opcional"?: string | null,"recado"?: string | null,"token"?: string
                  }
                  Relationships: [
                    
                  ]
                },"client_errors": {
                  Row: {
                    "app_commit": string | null,"created_at": string,"error_class": string | null,"error_reason": string | null,"id": number,"incident_id": string | null,"occurred_at": string,"occurrence": string,"route": string | null,"user_agent_kind": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "app_commit"?: string | null,"created_at"?: string,"error_class"?: string | null,"error_reason"?: string | null,"id"?: never,"incident_id"?: string | null,"occurred_at"?: string,"occurrence": string,"route"?: string | null,"user_agent_kind"?: string | null
                  }
                  Update: {
                    "app_commit"?: string | null,"created_at"?: string,"error_class"?: string | null,"error_reason"?: string | null,"id"?: never,"incident_id"?: string | null,"occurred_at"?: string,"occurrence"?: string,"route"?: string | null,"user_agent_kind"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"commercial_audit_log": {
                  Row: {
                    "action": string,"actor_label": string,"actor_user_id": string | null,"contact_request_id": string | null,"created_at": string,"detail": NonNullable<Json>,"id": number,"quote_request_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_label": string,"actor_user_id"?: string | null,"contact_request_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"quote_request_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_label"?: string,"actor_user_id"?: string | null,"contact_request_id"?: string | null,"created_at"?: string,"detail"?: NonNullable<Json>,"id"?: never,"quote_request_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "commercial_audit_log_contact_request_id_fkey"
      columns: ["contact_request_id"]
isOneToOne: false
      referencedRelation: "contact_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "commercial_audit_log_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
>>>>>>> 452075dfd (fix(z210): regera tipos e dicionario sobre a main com o funil e o recado)
    }
                  ]
                },"commercial_operators": {
                  Row: {
                    "created_at": string,"display_name": string,"is_active": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name": string,"is_active"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string,"is_active"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"consent_receipts": {
                  Row: {
                    "accepted": boolean,"client_accepted_at": string,"contact_request_id": string | null,"id": string,"notice_version": string,"purpose": string,"quote_request_id": string | null,"request_kind": string,"server_recorded_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted": boolean,"client_accepted_at": string,"contact_request_id"?: string | null,"id"?: string,"notice_version": string,"purpose"?: string,"quote_request_id"?: string | null,"request_kind": string,"server_recorded_at"?: string
                  }
                  Update: {
                    "accepted"?: boolean,"client_accepted_at"?: string,"contact_request_id"?: string | null,"id"?: string,"notice_version"?: string,"purpose"?: string,"quote_request_id"?: string | null,"request_kind"?: string,"server_recorded_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consent_receipts_contact_request_id_fkey"
      columns: ["contact_request_id"]
isOneToOne: false
      referencedRelation: "contact_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consent_receipts_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_requests": {
                  Row: {
                    "client_request_id": string,"client_submitted_at": string,"contact_name": string,"created_at": string,"email": string,"id": string,"message": string | null,"page_url": string | null,"phone": string | null,"preferred_channel": string | null,"request_hash": string,"request_metadata": NonNullable<Json>,"retention_until": string,"source": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_request_id": string,"client_submitted_at": string,"contact_name": string,"created_at"?: string,"email": string,"id"?: string,"message"?: string | null,"page_url"?: string | null,"phone"?: string | null,"preferred_channel"?: string | null,"request_hash": string,"request_metadata"?: NonNullable<Json>,"retention_until"?: string,"source": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "client_request_id"?: string,"client_submitted_at"?: string,"contact_name"?: string,"created_at"?: string,"email"?: string,"id"?: string,"message"?: string | null,"page_url"?: string | null,"phone"?: string | null,"preferred_channel"?: string | null,"request_hash"?: string,"request_metadata"?: NonNullable<Json>,"retention_until"?: string,"source"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"cron_heartbeats": {
                  Row: {
                    "consecutive_failures": number,"installed_at": string,"last_failed_at": string | null,"last_failure_detail": string | null,"last_ok_at": string | null,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consecutive_failures"?: number,"installed_at"?: string,"last_failed_at"?: string | null,"last_failure_detail"?: string | null,"last_ok_at"?: string | null,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "consecutive_failures"?: number,"installed_at"?: string,"last_failed_at"?: string | null,"last_failure_detail"?: string | null,"last_ok_at"?: string | null,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_brand_kits": {
                  Row: {
                    "consent_at": string | null,"cores": NonNullable<Json>,"created_at": string,"id": string,"logo_asset_id": string | null,"nome": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string | null,"cores"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"logo_asset_id"?: string | null,"nome": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "consent_at"?: string | null,"cores"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"logo_asset_id"?: string | null,"nome"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_brand_kits_logo_asset_id_fkey"
      columns: ["logo_asset_id"]
isOneToOne: false
      referencedRelation: "customer_briefing_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_briefing_assets": {
                  Row: {
                    "created_at": string,"customer_user_id": string,"expires_at": string,"id": string,"kind": string,"mime_type": string,"original_name": string,"quote_request_id": string | null,"size_bytes": number,"storage_bucket": string,"storage_path": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_user_id": string,"expires_at"?: string,"id"?: string,"kind": string,"mime_type": string,"original_name": string,"quote_request_id"?: string | null,"size_bytes": number,"storage_bucket"?: string,"storage_path": string,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"customer_user_id"?: string,"expires_at"?: string,"id"?: string,"kind"?: string,"mime_type"?: string,"original_name"?: string,"quote_request_id"?: string | null,"size_bytes"?: number,"storage_bucket"?: string,"storage_path"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_briefing_assets_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_data_vault": {
                  Row: {
                    "actor_user_id": string | null,"id": number,"operation": string,"protocol": string | null,"row_data": NonNullable<Json>,"source_table": string,"stored_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_user_id"?: string | null,"id"?: never,"operation": string,"protocol"?: string | null,"row_data": NonNullable<Json>,"source_table": string,"stored_at"?: string
                  }
                  Update: {
                    "actor_user_id"?: string | null,"id"?: never,"operation"?: string,"protocol"?: string | null,"row_data"?: NonNullable<Json>,"source_table"?: string,"stored_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_kits": {
                  Row: {
                    "archived": boolean,"box": string | null,"created_at": string,"id": string,"identity": NonNullable<Json>,"items": NonNullable<Json>,"mensagem": string | null,"nome": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"box"?: string | null,"created_at"?: string,"id"?: string,"identity"?: NonNullable<Json>,"items"?: NonNullable<Json>,"mensagem"?: string | null,"nome": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "archived"?: boolean,"box"?: string | null,"created_at"?: string,"id"?: string,"identity"?: NonNullable<Json>,"items"?: NonNullable<Json>,"mensagem"?: string | null,"nome"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_magazines": {
                  Row: {
                    "archived": boolean,"branding": NonNullable<Json>,"created_at": string,"id": string,"items_snapshot": NonNullable<Json>,"last_open_at": string | null,"modelo": string,"nome": string,"open_count": number,"open_days": NonNullable<Json>,"owner_id": string,"selection_token": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"branding"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"items_snapshot"?: NonNullable<Json>,"last_open_at"?: string | null,"modelo": string,"nome": string,"open_count"?: number,"open_days"?: NonNullable<Json>,"owner_id": string,"selection_token"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "archived"?: boolean,"branding"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"items_snapshot"?: NonNullable<Json>,"last_open_at"?: string | null,"modelo"?: string,"nome"?: string,"open_count"?: number,"open_days"?: NonNullable<Json>,"owner_id"?: string,"selection_token"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_mockups": {
                  Row: {
                    "area": NonNullable<Json>,"created_at": string,"id": string,"image_asset_id": string | null,"logo_asset_id": string | null,"owner_id": string,"sku": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"image_asset_id"?: string | null,"logo_asset_id"?: string | null,"owner_id": string,"sku": string
                  }
                  Update: {
                    "area"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"image_asset_id"?: string | null,"logo_asset_id"?: string | null,"owner_id"?: string,"sku"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_mockups_image_asset_id_fkey"
      columns: ["image_asset_id"]
isOneToOne: false
      referencedRelation: "customer_briefing_assets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_mockups_logo_asset_id_fkey"
      columns: ["logo_asset_id"]
isOneToOne: false
      referencedRelation: "customer_briefing_assets"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_moments": {
                  Row: {
                    "created_at": string,"data": string,"id": string,"origem": string | null,"owner_id": string,"remind_at": string | null,"titulo": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data": string,"id"?: string,"origem"?: string | null,"owner_id": string,"remind_at"?: string | null,"titulo": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"data"?: string,"id"?: string,"origem"?: string | null,"owner_id"?: string,"remind_at"?: string | null,"titulo"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_occasion_favorites": {
                  Row: {
                    "created_at": string,"customer_user_id": string,"occasion_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_user_id": string,"occasion_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"customer_user_id"?: string,"occasion_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_profiles": {
                  Row: {
                    "company": string | null,"created_at": string,"display_name": string | null,"updated_at": string,"user_id": string,"verified_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string | null,"created_at"?: string,"display_name"?: string | null,"updated_at"?: string,"user_id": string,"verified_email": string
                  }
                  Update: {
                    "company"?: string | null,"created_at"?: string,"display_name"?: string | null,"updated_at"?: string,"user_id"?: string,"verified_email"?: string
                  }
                  Relationships: [
                    
                  ]
                },"customer_selections": {
                  Row: {
                    "archived_at": string | null,"campaign": Json | null,"created_at": string,"customer_user_id": string,"id": string,"product_references": NonNullable<Json>,"title": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"campaign"?: Json | null,"created_at"?: string,"customer_user_id": string,"id"?: string,"product_references": NonNullable<Json>,"title": string,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "archived_at"?: string | null,"campaign"?: Json | null,"created_at"?: string,"customer_user_id"?: string,"id"?: string,"product_references"?: NonNullable<Json>,"title"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    
                  ]
                },"erased_customer_identities": {
                  Row: {
                    "auth_users_deleted": number,"email_sha256": string,"erased_at": string,"protocols": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_users_deleted"?: number,"email_sha256": string,"erased_at"?: string,"protocols"?: (string)[]
                  }
                  Update: {
                    "auth_users_deleted"?: number,"email_sha256"?: string,"erased_at"?: string,"protocols"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"notification_deliveries": {
                  Row: {
                    "attempts": number,"audience": string,"bounce_reason": string | null,"channel": string,"claimed_at": string | null,"complained_at": string | null,"created_at": string,"delivery_state": string | null,"delivery_state_at": string | null,"delivery_state_source_event_id": string | null,"id": string,"last_error_at": string | null,"last_error_code": string | null,"lease_expires_at": string | null,"lease_token": string | null,"next_attempt_at": string,"provider": string | null,"provider_message_id": string | null,"request_id": string,"request_kind": string,"sent_at": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"audience": string,"bounce_reason"?: string | null,"channel": string,"claimed_at"?: string | null,"complained_at"?: string | null,"created_at"?: string,"delivery_state"?: string | null,"delivery_state_at"?: string | null,"delivery_state_source_event_id"?: string | null,"id"?: string,"last_error_at"?: string | null,"last_error_code"?: string | null,"lease_expires_at"?: string | null,"lease_token"?: string | null,"next_attempt_at"?: string,"provider"?: string | null,"provider_message_id"?: string | null,"request_id": string,"request_kind": string,"sent_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"audience"?: string,"bounce_reason"?: string | null,"channel"?: string,"claimed_at"?: string | null,"complained_at"?: string | null,"created_at"?: string,"delivery_state"?: string | null,"delivery_state_at"?: string | null,"delivery_state_source_event_id"?: string | null,"id"?: string,"last_error_at"?: string | null,"last_error_code"?: string | null,"lease_expires_at"?: string | null,"lease_token"?: string | null,"next_attempt_at"?: string,"provider"?: string | null,"provider_message_id"?: string | null,"request_id"?: string,"request_kind"?: string,"sent_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_deliveries_delivery_state_source_event_id_fkey"
      columns: ["delivery_state_source_event_id"]
isOneToOne: false
      referencedRelation: "notification_provider_events"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_provider_events": {
                  Row: {
                    "bounce_reason": string | null,"delivery_id": string | null,"event_type": string,"id": string,"provider": string,"provider_event_id": string,"provider_message_id": string | null,"received_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bounce_reason"?: string | null,"delivery_id"?: string | null,"event_type": string,"id"?: string,"provider": string,"provider_event_id": string,"provider_message_id"?: string | null,"received_at"?: string
                  }
                  Update: {
                    "bounce_reason"?: string | null,"delivery_id"?: string | null,"event_type"?: string,"id"?: string,"provider"?: string,"provider_event_id"?: string,"provider_message_id"?: string | null,"received_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_provider_events_delivery_id_fkey"
      columns: ["delivery_id"]
isOneToOne: false
      referencedRelation: "notification_deliveries"
      referencedColumns: ["id"]
    }
                  ]
                },"pii_read_audit_log": {
                  Row: {
                    "actor_kind": string,"application_name": string | null,"filter": string | null,"id": number,"occurred_at": string,"operation": string,"performed_by": string,"row_count": number | null,"subject": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_kind"?: string,"application_name"?: string | null,"filter"?: string | null,"id"?: never,"occurred_at"?: string,"operation"?: string,"performed_by": string,"row_count"?: number | null,"subject"?: string | null,"table_name": string
                  }
                  Update: {
                    "actor_kind"?: string,"application_name"?: string | null,"filter"?: string | null,"id"?: never,"occurred_at"?: string,"operation"?: string,"performed_by"?: string,"row_count"?: number | null,"subject"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"privacy_notice_versions": {
                  Row: {
                    "accepted_until": string | null,"created_at": string,"version": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_until"?: string | null,"created_at"?: string,"version": string
                  }
                  Update: {
                    "accepted_until"?: string | null,"created_at"?: string,"version"?: string
                  }
                  Relationships: [
                    
                  ]
                },"proposal_documents": {
                  Row: {
                    "created_at": string,"id": string,"published_at": string | null,"quote_request_id": string,"storage_bucket": string,"storage_path": string,"superseded_at": string | null,"title": string,"valid_until": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"published_at"?: string | null,"quote_request_id": string,"storage_bucket"?: string,"storage_path": string,"superseded_at"?: string | null,"title": string,"valid_until"?: string | null,"version": number
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"published_at"?: string | null,"quote_request_id"?: string,"storage_bucket"?: string,"storage_path"?: string,"superseded_at"?: string | null,"title"?: string,"valid_until"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "proposal_documents_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_adjustment_requests": {
                  Row: {
                    "client_request_id": string,"created_at": string,"id": string,"message": string,"quote_request_id": string,"requested_by": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_request_id": string,"created_at"?: string,"id"?: string,"message": string,"quote_request_id": string,"requested_by": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "client_request_id"?: string,"created_at"?: string,"id"?: string,"message"?: string,"quote_request_id"?: string,"requested_by"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_adjustment_requests_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_items": {
                  Row: {
                    "color_hex_snapshot": string | null,"color_name_snapshot": string | null,"created_at": string,"decision_group_snapshot": string,"id": string,"image_url_snapshot": string | null,"item_key": string,"kit_box_name_snapshot": string | null,"kit_custom_packaging_snapshot": boolean,"kit_group_id": string | null,"kit_message_snapshot": string | null,"kit_name_snapshot": string | null,"kit_quantity_snapshot": number | null,"minimum_quantity_snapshot": number,"position": number,"product_name_snapshot": string,"product_slug": string,"quantity": number,"quote_request_id": string,"sku_snapshot": string,"source_product_id": string,"units_per_kit_snapshot": number | null,"variant_id_snapshot": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "color_hex_snapshot"?: string | null,"color_name_snapshot"?: string | null,"created_at"?: string,"decision_group_snapshot"?: string,"id"?: string,"image_url_snapshot"?: string | null,"item_key": string,"kit_box_name_snapshot"?: string | null,"kit_custom_packaging_snapshot"?: boolean,"kit_group_id"?: string | null,"kit_message_snapshot"?: string | null,"kit_name_snapshot"?: string | null,"kit_quantity_snapshot"?: number | null,"minimum_quantity_snapshot": number,"position": number,"product_name_snapshot": string,"product_slug": string,"quantity": number,"quote_request_id": string,"sku_snapshot": string,"source_product_id": string,"units_per_kit_snapshot"?: number | null,"variant_id_snapshot"?: string | null
                  }
                  Update: {
                    "color_hex_snapshot"?: string | null,"color_name_snapshot"?: string | null,"created_at"?: string,"decision_group_snapshot"?: string,"id"?: string,"image_url_snapshot"?: string | null,"item_key"?: string,"kit_box_name_snapshot"?: string | null,"kit_custom_packaging_snapshot"?: boolean,"kit_group_id"?: string | null,"kit_message_snapshot"?: string | null,"kit_name_snapshot"?: string | null,"kit_quantity_snapshot"?: number | null,"minimum_quantity_snapshot"?: number,"position"?: number,"product_name_snapshot"?: string,"product_slug"?: string,"quantity"?: number,"quote_request_id"?: string,"sku_snapshot"?: string,"source_product_id"?: string,"units_per_kit_snapshot"?: number | null,"variant_id_snapshot"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_items_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_request_events": {
                  Row: {
                    "audience": string,"created_at": string,"description": string | null,"event_type": string,"id": string,"quote_request_id": string,"sequence": number,"status": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience"?: string,"created_at"?: string,"description"?: string | null,"event_type": string,"id"?: string,"quote_request_id": string,"sequence"?: never,"status"?: string | null,"title": string
                  }
                  Update: {
                    "audience"?: string,"created_at"?: string,"description"?: string | null,"event_type"?: string,"id"?: string,"quote_request_id"?: string,"sequence"?: never,"status"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quote_request_events_quote_request_id_fkey"
      columns: ["quote_request_id"]
isOneToOne: false
      referencedRelation: "quote_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"quote_requests": {
                  Row: {
                    "city": string | null,"client_request_id": string,"client_submitted_at": string,"company": string,"contact_name": string,"created_at": string,"customer_user_id": string | null,"desired_deadline": string | null,"email": string,"id": string,"notes": string | null,"page_url": string | null,"phone": string,"protocol": string,"request_hash": string,"request_metadata": NonNullable<Json>,"retention_until": string,"source": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"client_request_id": string,"client_submitted_at": string,"company": string,"contact_name": string,"created_at"?: string,"customer_user_id"?: string | null,"desired_deadline"?: string | null,"email": string,"id"?: string,"notes"?: string | null,"page_url"?: string | null,"phone": string,"protocol": string,"request_hash": string,"request_metadata"?: NonNullable<Json>,"retention_until"?: string,"source": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "city"?: string | null,"client_request_id"?: string,"client_submitted_at"?: string,"company"?: string,"contact_name"?: string,"created_at"?: string,"customer_user_id"?: string | null,"desired_deadline"?: string | null,"email"?: string,"id"?: string,"notes"?: string | null,"page_url"?: string | null,"phone"?: string,"protocol"?: string,"request_hash"?: string,"request_metadata"?: NonNullable<Json>,"retention_until"?: string,"source"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_buckets": {
                  Row: {
                    "identifier_hash": string,"request_count": number,"request_kind": string,"updated_at": string,"window_started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "identifier_hash": string,"request_count": number,"request_kind": string,"updated_at"?: string,"window_started_at": string
                  }
                  Update: {
                    "identifier_hash"?: string,"request_count"?: number,"request_kind"?: string,"updated_at"?: string,"window_started_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"shared_selection_rate_limits": {
                  Row: {
                    "identifier_hash": string,"request_count": number,"updated_at": string,"window_started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "identifier_hash": string,"request_count": number,"updated_at"?: string,"window_started_at": string
                  }
                  Update: {
                    "identifier_hash"?: string,"request_count"?: number,"updated_at"?: string,"window_started_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"shared_selections": {
                  Row: {
                    "branding": Json | null,"created_at": string,"expires_at": string,"items": NonNullable<Json>,"logo_consent_at": string | null,"management_token_hash": string,"person_email_sha256": string | null,"revoked_at": string | null,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branding"?: Json | null,"created_at"?: string,"expires_at"?: string,"items": NonNullable<Json>,"logo_consent_at"?: string | null,"management_token_hash": string,"person_email_sha256"?: string | null,"revoked_at"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Update: {
                    "branding"?: Json | null,"created_at"?: string,"expires_at"?: string,"items"?: NonNullable<Json>,"logo_consent_at"?: string | null,"management_token_hash"?: string,"person_email_sha256"?: string | null,"revoked_at"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_rate_limits": {
                  Row: {
                    "key": string,"updated_at": string,"used": number,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"used"?: number,"window_start"?: string
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"used"?: number,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"status_transitions": {
                  Row: {
                    "entity": string,"from_status": string,"to_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "entity": string,"from_status": string,"to_status": string
                  }
                  Update: {
                    "entity"?: string,"from_status"?: string,"to_status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"storage_deletion_queue": {
                  Row: {
                    "bucket": string,"object_path": string,"queued_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"object_path": string,"queued_at"?: string
                  }
                  Update: {
                    "bucket"?: string,"object_path"?: string,"queued_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subject_right_requests": {
                  Row: {
                    "id": string,"requested_at": string,"right_type": string,"subject_user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"requested_at"?: string,"right_type": string,"subject_user_id": string
                  }
                  Update: {
                    "id"?: string,"requested_at"?: string,"right_type"?: string,"subject_user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "anonymize_customer_data":
{ Args: { "p_email": string,"p_user_id"?: string }; Returns: Json
                           },
"apagamento_automatico_ligado":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"assert_site_operator":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,
"display_name": string,
"is_active": boolean,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "commercial_operators"
        isOneToOne: true
        isSetofReturn: false
      } },
"audit_actor":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"brand_kit_colors_are_valid":
{ Args: { "p_cores": Json }; Returns: boolean
                           },
"cancel_ineligible_notification_backlog":
{ Args: { "p_actor_label": string,"p_max_age": string,"p_reason": string,"p_request_id": string,"p_request_kind": string }; Returns: Json
                           },
"cancel_titular_withdrawn_notifications":
{ Args: { "p_quote_ids": (string)[],"p_reason": string,"p_whatsapp_only": boolean }; Returns: number
                           },
"commercial_team_adjustment_alert_payload":
{ Args: { "p_delivery_id": string }; Returns: Json
                           },
"commercial_team_alert_payload":
{ Args: { "p_delivery_id": string }; Returns: Json
                           },
"commercial_team_contact_alert_payload":
{ Args: { "p_delivery_id": string }; Returns: Json
                           },
"consume_rate_limit":
{ Args: { "p_identifier_hash": string,"p_limit": number,"p_request_kind": string,"p_window": string }; Returns: undefined
                           },
"consume_shared_selection_action_limit":
{ Args: { "p_identifier_hash": string,"p_limit": number }; Returns: undefined
                           },
"current_titular_verified_email":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"email_hash":
{ Args: { "p_email": string }; Returns: string
                           },
"erase_titular_request_metadata":
{ Args: { "p_metadata": Json }; Returns: Json
                           },
"finalize_expired_site_data":
{ Args: { "p_batch_size"?: number,"p_quote_ids"?: (string)[],"p_storage_paths"?: (string)[] }; Returns: Json
                           },
"get_expired_site_data_candidates":
{ Args: { "p_batch_size"?: number }; Returns: Json
                           },
"has_unsafe_display_controls":
{ Args: { "p_value": string }; Returns: boolean
                           },
"is_valid_proposal_storage_path":
{ Args: { "p_path": string }; Returns: boolean
                           },
"kit_identity_is_valid":
{ Args: { "p_identity": Json }; Returns: boolean
                           },
"kit_items_are_valid":
{ Args: { "p_items": Json }; Returns: boolean
                           },
"lead_captado_dados":
{ Args: { "p_campanha": string,"p_captado_em": string,"p_cidade": string,"p_email": string,"p_empresa": string,"p_nome": string,"p_pagina": string,"p_telefone": string }; Returns: Json
                           },
"lead_captado_montar":
{ Args: { "p_lead": string }; Returns: Json
                           },
"lead_captado_pode_sair":
{ Args: { "p_lead": string }; Returns: boolean
                           },
"lead_captado_republicar":
{ Args: { "p_limite"?: number }; Returns: number
                           },
"link_shared_selections":
{ Args: { "p_email_sha256": string,"p_links": Json }; Returns: number
                           },
"log_pii_read":
{ Args: { "p_actor_kind"?: string,"p_filter"?: string,"p_row_count"?: number,"p_subject"?: string,"p_table_name": string }; Returns: undefined
                           },
"magazine_branding_is_valid":
{ Args: { "p_branding": Json }; Returns: boolean
                           },
"magazine_items_are_valid":
{ Args: { "p_items": Json }; Returns: boolean
                           },
"mockup_area_is_valid":
{ Args: { "p_area": Json }; Returns: boolean
                           },
"mod11_check_digit":
{ Args: { "p_digits": string }; Returns: string
                           },
"moment_title_is_valid":
{ Args: { "p_titulo": string }; Returns: boolean
                           },
"next_retry_at":
{ Args: { "p_attempts": number,"p_jitter"?: number,"p_now"?: string }; Returns: string
                           },
"normalize_email":
{ Args: { "p_email": string }; Returns: string
                           },
"normalize_selection_references":
{ Args: { "p_items": Json }; Returns: Json
                           },
"normalize_shared_selection_branding":
{ Args: { "p_branding": Json,"p_logo_consent"?: boolean }; Returns: Json
                           },
"notification_consent_withdrawn":
{ Args: { "p_audience": string,"p_channel": string,"p_request_id": string,"p_request_kind": string }; Returns: boolean
                           },
"notification_delivery_is_claimable":
{ Args: { "p_delivery_id": string }; Returns: boolean
                           },
"notification_delivery_is_eligible":
{ Args: { "p_created_at": string,"p_max_age": string,"p_request_id": string,"p_request_kind": string }; Returns: boolean
                           },
"notification_delivery_is_reopenable":
{ Args: { "p_delivery_id": string }; Returns: boolean
                           },
"notification_policy":
{ Args: Record<PropertyKey, never>; Returns: {
              "batch_max": number,"lease_timeout": string,"max_age": string,"max_attempts": number,"retry_base_seconds": number,"retry_cap_seconds": number
            }[]
                           },
"notification_request_erased":
{ Args: { "p_request_id": string,"p_request_kind": string }; Returns: boolean
                           },
"notification_request_suppressed":
{ Args: { "p_request_id": string,"p_request_kind": string }; Returns: boolean
                           },
"open_customer_vault":
{ Args: { "p_protocol"?: string,"p_reason": string,"p_user_id"?: string,"p_who": string }; Returns: {
              "actor_user_id": string | null,
"id": number,
"operation": string,
"protocol": string | null,
"row_data": NonNullable<Json>,
"source_table": string,
"stored_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "customer_data_vault"
        isOneToOne: false
        isSetofReturn: true
      } },
"quote_idle_milestone":
{ Args: { "p_idle": string,"p_status": string }; Returns: number
                           },
"quote_notification_payload":
{ Args: { "p_delivery_id": string }; Returns: Json
                           },
"reprocess_notification_deliveries_core":
{ Args: { "p_actor_label": string,"p_delivery_ids": (string)[],"p_reason": string }; Returns: Json
                           },
"segurar_lead_captado":
{ Args: { "p_lead": string,"p_motivo": string }; Returns: undefined
                           },
"shared_selection_branding_is_valid":
{ Args: { "p_branding": Json }; Returns: boolean
                           },
"suppress_notification_delivery":
{ Args: { "p_delivery_id": string }; Returns: boolean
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
  "public": {
          Enums: {
            
          }
        },"site_private": {
          Enums: {
            
          }
        }
} as const
