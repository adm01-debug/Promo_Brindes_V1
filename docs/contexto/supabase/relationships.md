# Relacionamentos (chaves estrangeiras)


| de | colunas | para | colunas | on delete | on update |
|---|---|---|---|---|---|
| public.evento_inbox_erros | evento_id | public.evento_inbox | evento_id | CASCADE | NO ACTION |
| public.outbox_entregas | destino | public.evento_destinos | nome | NO ACTION | NO ACTION |
| public.outbox_entregas | evento_id | public.outbox | evento_id | NO ACTION | NO ACTION |
| site_private.commercial_audit_log | actor_user_id | auth.users | id | SET NULL | NO ACTION |
| site_private.commercial_audit_log | contact_request_id | site_private.contact_requests | id | CASCADE | NO ACTION |
| site_private.commercial_audit_log | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.commercial_operators | user_id | auth.users | id | CASCADE | NO ACTION |
| site_private.consent_receipts | contact_request_id | site_private.contact_requests | id | CASCADE | NO ACTION |
| site_private.consent_receipts | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.customer_brand_kits | logo_asset_id | site_private.customer_briefing_assets | id | SET NULL | NO ACTION |
| site_private.customer_brand_kits | owner_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_briefing_assets | customer_user_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_briefing_assets | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.customer_kits | owner_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_magazines | owner_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_mockups | image_asset_id | site_private.customer_briefing_assets | id | SET NULL | NO ACTION |
| site_private.customer_mockups | logo_asset_id | site_private.customer_briefing_assets | id | SET NULL | NO ACTION |
| site_private.customer_mockups | owner_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_moments | owner_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_occasion_favorites | customer_user_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_profiles | user_id | auth.users | id | CASCADE | NO ACTION |
| site_private.customer_selections | customer_user_id | auth.users | id | CASCADE | NO ACTION |
| site_private.notification_deliveries | delivery_state_source_event_id | site_private.notification_provider_events | id | SET NULL | NO ACTION |
| site_private.notification_provider_events | delivery_id | site_private.notification_deliveries | id | CASCADE | NO ACTION |
| site_private.proposal_documents | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.quote_adjustment_requests | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.quote_adjustment_requests | requested_by | auth.users | id | CASCADE | NO ACTION |
| site_private.quote_items | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.quote_request_events | quote_request_id | site_private.quote_requests | id | CASCADE | NO ACTION |
| site_private.quote_requests | customer_user_id | auth.users | id | SET NULL | NO ACTION |
| site_private.subject_right_requests | subject_user_id | auth.users | id | CASCADE | NO ACTION |


## Diagrama ER (Mermaid)

```mermaid
erDiagram
    public_contratos_produzidos {
        text tipo PK
        integer versao
        text dono
        text chave_negocio
        timestamp_with_time_zone criado_em
    }
    public_evento_destinos {
        text nome PK
        text url
        text__ tipos
        text segredo_env
        text nome_chave
        boolean ativo
        integer max_tentativas
        timestamp_with_time_zone criado_em
    }
    public_evento_inbox {
        uuid evento_id PK
        text tipo
        text origem
        timestamp_with_time_zone ocorrido_em
        jsonb ids
        jsonb dados
        timestamp_with_time_zone recebido_em
        timestamp_with_time_zone processado_em
        text motivo
    }
    public_evento_inbox_erros {
        uuid evento_id PK
        text tipo
        text erro
        integer tentativas
        timestamp_with_time_zone primeiro_em
        timestamp_with_time_zone ultimo_em
        timestamp_with_time_zone resolvido_em
    }
    public_evento_publicacao_falha {
        bigint id PK
        uuid evento_id
        text tipo
        text chave_negocio
        text origem
        text motivo
        timestamp_with_time_zone criado_em
        integer versao
        jsonb dados
        jsonb ids
        timestamp_with_time_zone republicado_em
    }
    public_outbox {
        uuid evento_id PK
        text tipo
        integer versao
        text origem
        timestamp_with_time_zone ocorrido_em
        jsonb ids
        jsonb dados
        text chave_unica
    }
    public_outbox_entregas {
        uuid evento_id PK
        text destino PK
        text status
        integer tentativas
        timestamp_with_time_zone proxima_tentativa_em
        timestamp_with_time_zone reservado_em
        text ultimo_erro
        timestamp_with_time_zone entregue_em
    }
    site_private_admin_audit_log {
        bigint id PK
        text table_name
        text operation
        text row_id
        text performed_by
        text application_name
        timestamp_with_time_zone occurred_at
    }
    site_private_admin_ddl_log {
        bigint id PK
        text command_tag
        text object_type
        text schema_name
        text performed_by
        timestamp_with_time_zone occurred_at
    }
    site_private_approval_events {
        uuid id PK
        uuid token
        text acao
        text nome_opcional
        text item_ref
        timestamp_with_time_zone created_at
        text recado
    }
    site_private_client_errors {
        bigint id PK
        uuid occurrence
        timestamp_with_time_zone occurred_at
        text incident_id
        text error_class
        text route
        text error_reason
        text user_agent_kind
        text app_commit
        timestamp_with_time_zone created_at
    }
    site_private_commercial_audit_log {
        bigint id PK
        uuid actor_user_id FK
        text actor_label
        text action
        uuid quote_request_id FK
        jsonb detail
        timestamp_with_time_zone created_at
        uuid contact_request_id FK
    }
    site_private_commercial_operators {
        uuid user_id PK
        text display_name
        boolean is_active
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_consent_receipts {
        uuid id PK
        text request_kind
        uuid quote_request_id FK
        uuid contact_request_id FK
        text purpose
        boolean accepted
        text notice_version
        timestamp_with_time_zone client_accepted_at
        timestamp_with_time_zone server_recorded_at
    }
    site_private_contact_requests {
        uuid id PK
        text client_request_id
        text request_hash
        text source
        text status
        text contact_name
        text email
        text phone
        text page_url
        timestamp_with_time_zone client_submitted_at
        jsonb request_metadata
        timestamp_with_time_zone retention_until
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
        text message
        text preferred_channel
    }
    site_private_cron_heartbeats {
        text name PK
        timestamp_with_time_zone installed_at
        timestamp_with_time_zone last_ok_at
        timestamp_with_time_zone last_failed_at
        text last_failure_detail
        integer consecutive_failures
        timestamp_with_time_zone updated_at
    }
    site_private_customer_brand_kits {
        uuid id PK
        uuid owner_id FK
        text nome
        jsonb cores
        uuid logo_asset_id FK
        timestamp_with_time_zone consent_at
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_customer_briefing_assets {
        uuid id PK
        uuid customer_user_id FK
        uuid quote_request_id FK
        text kind
        text original_name
        text storage_bucket
        text storage_path
        text mime_type
        integer size_bytes
        timestamp_with_time_zone created_at
        timestamp_with_time_zone expires_at
        timestamp_with_time_zone verified_at
    }
    site_private_customer_data_vault {
        bigint id PK
        text protocol
        text source_table
        text operation
        jsonb row_data
        uuid actor_user_id
        timestamp_with_time_zone stored_at
    }
    site_private_customer_kits {
        uuid id PK
        uuid owner_id FK
        text nome
        jsonb identity
        jsonb items
        text box
        text mensagem
        boolean archived
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_customer_magazines {
        uuid id PK
        uuid owner_id FK
        text nome
        text modelo
        text selection_token
        jsonb branding
        jsonb items_snapshot
        integer open_count
        boolean archived
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
        timestamp_with_time_zone last_open_at
        jsonb open_days
    }
    site_private_customer_mockups {
        uuid id PK
        uuid owner_id FK
        text sku
        jsonb area
        uuid logo_asset_id FK
        uuid image_asset_id FK
        timestamp_with_time_zone created_at
    }
    site_private_customer_moments {
        uuid id PK
        uuid owner_id FK
        text titulo
        date data
        timestamp_with_time_zone remind_at
        text origem
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_customer_occasion_favorites {
        uuid customer_user_id PK
        text occasion_id PK
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_customer_profiles {
        uuid user_id PK
        text verified_email
        text display_name
        text company
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_customer_selections {
        uuid id PK
        uuid customer_user_id FK
        text title
        jsonb product_references
        jsonb campaign
        integer version
        timestamp_with_time_zone archived_at
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_erased_customer_identities {
        text email_sha256 PK
        timestamp_with_time_zone erased_at
        integer auth_users_deleted
        text__ protocols
    }
    site_private_notification_deliveries {
        uuid id PK
        text request_kind
        uuid request_id
        text channel
        text audience
        text provider
        text provider_message_id
        text status
        smallint attempts
        text last_error_code
        timestamp_with_time_zone last_error_at
        timestamp_with_time_zone sent_at
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
        timestamp_with_time_zone next_attempt_at
        uuid lease_token
        text delivery_state
        timestamp_with_time_zone delivery_state_at
        text bounce_reason
        timestamp_with_time_zone complained_at
        timestamp_with_time_zone claimed_at
        timestamp_with_time_zone lease_expires_at
        uuid delivery_state_source_event_id FK
    }
    site_private_notification_provider_events {
        uuid id PK
        text provider
        text provider_event_id
        text event_type
        uuid delivery_id FK
        timestamp_with_time_zone received_at
        text provider_message_id
        text bounce_reason
    }
    site_private_pii_read_audit_log {
        bigint id PK
        text table_name
        text operation
        uuid subject
        text performed_by
        text actor_kind
        text filter
        integer row_count
        text application_name
        timestamp_with_time_zone occurred_at
    }
    site_private_privacy_notice_versions {
        text version PK
        timestamp_with_time_zone accepted_until
        timestamp_with_time_zone created_at
    }
    site_private_proposal_documents {
        uuid id PK
        uuid quote_request_id FK
        integer version
        text title
        text storage_bucket
        text storage_path
        date valid_until
        timestamp_with_time_zone published_at
        timestamp_with_time_zone superseded_at
        timestamp_with_time_zone created_at
    }
    site_private_quote_adjustment_requests {
        uuid id PK
        uuid quote_request_id FK
        uuid requested_by FK
        text client_request_id
        text message
        text status
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
    }
    site_private_quote_items {
        uuid id PK
        uuid quote_request_id FK
        smallint position
        text source_product_id
        text item_key
        text product_slug
        text product_name_snapshot
        text sku_snapshot
        text image_url_snapshot
        integer quantity
        integer minimum_quantity_snapshot
        text color_name_snapshot
        text color_hex_snapshot
        timestamp_with_time_zone created_at
        text variant_id_snapshot
        text decision_group_snapshot
        uuid kit_group_id
        text kit_name_snapshot
        integer kit_quantity_snapshot
        integer units_per_kit_snapshot
        text kit_box_name_snapshot
        text kit_message_snapshot
        boolean kit_custom_packaging_snapshot
    }
    site_private_quote_loss_reasons {
        text slug PK
        text label
        integer position
        boolean is_active
        timestamp_with_time_zone created_at
    }
    site_private_quote_request_events {
        uuid id PK
        uuid quote_request_id FK
        text event_type
        text status
        text title
        text description
        text audience
        timestamp_with_time_zone created_at
        bigint sequence
    }
    site_private_quote_requests {
        uuid id PK
        text client_request_id
        text request_hash
        text source
        text status
        text contact_name
        text company
        text email
        text phone
        text city
        date desired_deadline
        text notes
        text page_url
        timestamp_with_time_zone client_submitted_at
        jsonb request_metadata
        timestamp_with_time_zone retention_until
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
        uuid customer_user_id FK
        text protocol
    }
    site_private_rate_limit_buckets {
        text request_kind PK
        text identifier_hash PK
        timestamp_with_time_zone window_started_at
        integer request_count
        timestamp_with_time_zone updated_at
    }
    site_private_shared_selection_rate_limits {
        text identifier_hash PK
        timestamp_with_time_zone window_started_at
        integer request_count
        timestamp_with_time_zone updated_at
    }
    site_private_shared_selections {
        uuid token PK
        text management_token_hash
        jsonb items
        timestamp_with_time_zone expires_at
        timestamp_with_time_zone revoked_at
        timestamp_with_time_zone created_at
        timestamp_with_time_zone updated_at
        timestamp_with_time_zone logo_consent_at
        jsonb branding
        text person_email_sha256
    }
    site_private_site_rate_limits {
        text key PK
        timestamp_with_time_zone window_start
        integer used
        timestamp_with_time_zone updated_at
    }
    site_private_status_transitions {
        text entity PK
        text from_status PK
        text to_status PK
    }
    site_private_storage_deletion_queue {
        text bucket PK
        text object_path PK
        timestamp_with_time_zone queued_at
    }
    site_private_subject_right_requests {
        uuid id PK
        uuid subject_user_id FK
        text right_type
        timestamp_with_time_zone requested_at
    }
    public_evento_inbox ||--o{ public_evento_inbox_erros : "evento_inbox_erros_evento_id_fkey"
    public_evento_destinos ||--o{ public_outbox_entregas : "outbox_entregas_destino_fkey"
    public_outbox ||--o{ public_outbox_entregas : "outbox_entregas_evento_id_fkey"
    auth_users ||--o{ site_private_commercial_audit_log : "commercial_audit_log_actor_user_id_fkey"
    site_private_contact_requests ||--o{ site_private_commercial_audit_log : "commercial_audit_log_contact_request_id_fkey"
    site_private_quote_requests ||--o{ site_private_commercial_audit_log : "commercial_audit_log_quote_request_id_fkey"
    auth_users ||--o{ site_private_commercial_operators : "commercial_operators_user_id_fkey"
    site_private_contact_requests ||--o{ site_private_consent_receipts : "consent_receipts_contact_request_id_fkey"
    site_private_quote_requests ||--o{ site_private_consent_receipts : "consent_receipts_quote_request_id_fkey"
    site_private_customer_briefing_assets ||--o{ site_private_customer_brand_kits : "customer_brand_kits_logo_asset_id_fkey"
    auth_users ||--o{ site_private_customer_brand_kits : "customer_brand_kits_owner_id_fkey"
    auth_users ||--o{ site_private_customer_briefing_assets : "customer_briefing_assets_customer_user_id_fkey"
    site_private_quote_requests ||--o{ site_private_customer_briefing_assets : "customer_briefing_assets_quote_request_id_fkey"
    auth_users ||--o{ site_private_customer_kits : "customer_kits_owner_id_fkey"
    auth_users ||--o{ site_private_customer_magazines : "customer_magazines_owner_id_fkey"
    site_private_customer_briefing_assets ||--o{ site_private_customer_mockups : "customer_mockups_image_asset_id_fkey"
    site_private_customer_briefing_assets ||--o{ site_private_customer_mockups : "customer_mockups_logo_asset_id_fkey"
    auth_users ||--o{ site_private_customer_mockups : "customer_mockups_owner_id_fkey"
    auth_users ||--o{ site_private_customer_moments : "customer_moments_owner_id_fkey"
    auth_users ||--o{ site_private_customer_occasion_favorites : "customer_occasion_favorites_customer_user_id_fkey"
    auth_users ||--o{ site_private_customer_profiles : "customer_profiles_user_id_fkey"
    auth_users ||--o{ site_private_customer_selections : "customer_selections_customer_user_id_fkey"
    site_private_notification_provider_events ||--o{ site_private_notification_deliveries : "notification_deliveries_delivery_state_source_event_id_fkey"
    site_private_notification_deliveries ||--o{ site_private_notification_provider_events : "notification_provider_events_delivery_id_fkey"
    site_private_quote_requests ||--o{ site_private_proposal_documents : "proposal_documents_quote_request_id_fkey"
    site_private_quote_requests ||--o{ site_private_quote_adjustment_requests : "quote_adjustment_requests_quote_request_id_fkey"
    auth_users ||--o{ site_private_quote_adjustment_requests : "quote_adjustment_requests_requested_by_fkey"
    site_private_quote_requests ||--o{ site_private_quote_items : "quote_items_quote_request_id_fkey"
    site_private_quote_requests ||--o{ site_private_quote_request_events : "quote_request_events_quote_request_id_fkey"
    auth_users ||--o{ site_private_quote_requests : "quote_requests_customer_user_id_fkey"
    auth_users ||--o{ site_private_subject_right_requests : "subject_right_requests_subject_user_id_fkey"
```
