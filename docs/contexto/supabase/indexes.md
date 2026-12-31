# Índices

Uso e tamanho em `stats.md`.

| tabela | índice | método | colunas | único | válido | predicado |
|---|---|---|---|---|---|---|
| public.contratos_produzidos | contratos_produzidos_pkey | btree | tipo | sim | sim |  |
| public.evento_destinos | evento_destinos_pkey | btree | nome | sim | sim |  |
| public.evento_inbox | evento_inbox_motivo_idx | btree | motivo, tipo, recebido_em | não | sim | `(motivo IS NOT NULL)` |
| public.evento_inbox | evento_inbox_pkey | btree | evento_id | sim | sim |  |
| public.evento_inbox | evento_inbox_tipo_idx | btree | tipo, recebido_em | não | sim |  |
| public.evento_inbox_erros | evento_inbox_erros_abertos_idx | btree | ultimo_em | não | sim | `(resolvido_em IS NULL)` |
| public.evento_inbox_erros | evento_inbox_erros_pkey | btree | evento_id | sim | sim |  |
| public.evento_publicacao_falha | evento_publicacao_falha_aberta_idx | btree | tipo, id | não | sim | `(republicado_em IS NULL)` |
| public.evento_publicacao_falha | evento_publicacao_falha_pkey | btree | id | sim | sim |  |
| public.evento_publicacao_falha | evento_publicacao_falha_vez_idx | btree | criado_em | não | sim |  |
| public.outbox | outbox_pkey | btree | evento_id | sim | sim |  |
| public.outbox | outbox_tipo_chave_idx | btree | tipo, chave_unica | sim | sim | `(chave_unica IS NOT NULL)` |
| public.outbox | outbox_tipo_idx | btree | tipo, ocorrido_em | não | sim |  |
| public.outbox_entregas | outbox_entregas_destino_idx | btree | destino | não | sim |  |
| public.outbox_entregas | outbox_entregas_pkey | btree | evento_id, destino | sim | sim |  |
| public.outbox_entregas | outbox_entregas_vez_idx | btree | proxima_tentativa_em | não | sim | `(status = ANY (ARRAY['pendente'::text, 'enviando'::text, 'erro'::text]))` |
| site_private.admin_audit_log | admin_audit_log_occurred_idx | btree | occurred_at, id | não | sim |  |
| site_private.admin_audit_log | admin_audit_log_pkey | btree | id | sim | sim |  |
| site_private.admin_ddl_log | admin_ddl_log_occurred_idx | btree | occurred_at, id | não | sim |  |
| site_private.admin_ddl_log | admin_ddl_log_pkey | btree | id | sim | sim |  |
| site_private.approval_events | approval_events_pkey | btree | id | sim | sim |  |
| site_private.approval_events | approval_events_token_created_idx | btree | token, created_at | não | sim |  |
| site_private.client_errors | client_errors_occurred_at_idx | btree | occurred_at | não | sim |  |
| site_private.client_errors | client_errors_occurrence_key | btree | occurrence | sim | sim |  |
| site_private.client_errors | client_errors_pkey | btree | id | sim | sim |  |
| site_private.commercial_audit_log | commercial_audit_log_actor_user_id_idx | btree | actor_user_id | não | sim |  |
| site_private.commercial_audit_log | commercial_audit_log_contact_created_idx | btree | contact_request_id, created_at | não | sim | `(contact_request_id IS NOT NULL)` |
| site_private.commercial_audit_log | commercial_audit_log_pkey | btree | id | sim | sim |  |
| site_private.commercial_audit_log | commercial_audit_log_request_created_idx | btree | quote_request_id, created_at | não | sim |  |
| site_private.commercial_operators | commercial_operators_active_idx | btree | user_id | não | sim | `is_active` |
| site_private.commercial_operators | commercial_operators_pkey | btree | user_id | sim | sim |  |
| site_private.consent_receipts | consent_receipts_contact_request_id_idx | btree | contact_request_id | não | sim | `(contact_request_id IS NOT NULL)` |
| site_private.consent_receipts | consent_receipts_pkey | btree | id | sim | sim |  |
| site_private.consent_receipts | consent_receipts_quote_request_id_idx | btree | quote_request_id | não | sim | `(quote_request_id IS NOT NULL)` |
| site_private.consent_receipts | consent_receipts_server_recorded_at_idx | btree | server_recorded_at | não | sim |  |
| site_private.contact_requests | contact_requests_client_request_id_key | btree | client_request_id | sim | sim |  |
| site_private.contact_requests | contact_requests_created_at_idx | btree | created_at | não | sim |  |
| site_private.contact_requests | contact_requests_email_hash_idx | btree |  | não | sim |  |
| site_private.contact_requests | contact_requests_pkey | btree | id | sim | sim |  |
| site_private.contact_requests | contact_requests_retention_idx | btree | retention_until | não | sim |  |
| site_private.contact_requests | contact_requests_status_created_at_idx | btree | status, created_at | não | sim |  |
| site_private.cron_heartbeats | cron_heartbeats_pkey | btree | name | sim | sim |  |
| site_private.customer_brand_kits | customer_brand_kits_owner_idx | btree | owner_id, created_at, id | não | sim |  |
| site_private.customer_brand_kits | customer_brand_kits_pkey | btree | id | sim | sim |  |
| site_private.customer_briefing_assets | customer_briefing_assets_expiry_idx | btree | expires_at, id | não | sim |  |
| site_private.customer_briefing_assets | customer_briefing_assets_owner_created_idx | btree | customer_user_id, created_at, id | não | sim |  |
| site_private.customer_briefing_assets | customer_briefing_assets_pkey | btree | id | sim | sim |  |
| site_private.customer_briefing_assets | customer_briefing_assets_quote_idx | btree | quote_request_id | não | sim | `(quote_request_id IS NOT NULL)` |
| site_private.customer_briefing_assets | customer_briefing_assets_storage_path_key | btree | storage_path | sim | sim |  |
| site_private.customer_data_vault | customer_data_vault_pkey | btree | id | sim | sim |  |
| site_private.customer_data_vault | customer_data_vault_protocol_idx | btree | protocol, id | não | sim | `(protocol IS NOT NULL)` |
| site_private.customer_kits | customer_kits_owner_active_idx | btree | owner_id, created_at, id | não | sim | `(NOT archived)` |
| site_private.customer_kits | customer_kits_owner_archived_idx | btree | owner_id, created_at | não | sim | `archived` |
| site_private.customer_kits | customer_kits_pkey | btree | id | sim | sim |  |
| site_private.customer_magazines | customer_magazines_owner_active_idx | btree | owner_id, created_at, id | não | sim | `(NOT archived)` |
| site_private.customer_magazines | customer_magazines_pkey | btree | id | sim | sim |  |
| site_private.customer_magazines | customer_magazines_token_idx | btree | selection_token | não | sim | `(selection_token IS NOT NULL)` |
| site_private.customer_mockups | customer_mockups_owner_idx | btree | owner_id, created_at, id | não | sim |  |
| site_private.customer_mockups | customer_mockups_pkey | btree | id | sim | sim |  |
| site_private.customer_mockups | customer_mockups_sku_idx | btree | sku | não | sim |  |
| site_private.customer_moments | customer_moments_owner_date_idx | btree | owner_id, data, id | não | sim |  |
| site_private.customer_moments | customer_moments_pkey | btree | id | sim | sim |  |
| site_private.customer_occasion_favorites | customer_occasion_favorites_owner_updated_idx | btree | customer_user_id, updated_at, occasion_id | não | sim |  |
| site_private.customer_occasion_favorites | customer_occasion_favorites_pkey | btree | customer_user_id, occasion_id | sim | sim |  |
| site_private.customer_profiles | customer_profiles_pkey | btree | user_id | sim | sim |  |
| site_private.customer_profiles | customer_profiles_verified_email_idx | btree |  | sim | sim |  |
| site_private.customer_selections | customer_selections_archived_idx | btree | archived_at | não | sim | `(archived_at IS NOT NULL)` |
| site_private.customer_selections | customer_selections_owner_updated_idx | btree | customer_user_id, updated_at, id | não | sim |  |
| site_private.customer_selections | customer_selections_pkey | btree | id | sim | sim |  |
| site_private.erased_customer_identities | erased_customer_identities_pkey | btree | email_sha256 | sim | sim |  |
| site_private.notification_deliveries | notification_deliveries_delivery_state_source_event_idx | btree | delivery_state_source_event_id | não | sim | `(delivery_state_source_event_id IS NOT NULL)` |
| site_private.notification_deliveries | notification_deliveries_pending_idx | btree | status, created_at | não | sim | `(status = ANY (ARRAY['pending'::text, 'failed'::text]))` |
| site_private.notification_deliveries | notification_deliveries_pkey | btree | id | sim | sim |  |
| site_private.notification_deliveries | notification_deliveries_processing_lease_idx | btree | lease_expires_at | não | sim | `(status = 'processing'::text)` |
| site_private.notification_deliveries | notification_deliveries_provider_message_key | btree | provider, provider_message_id | sim | sim | `(provider_message_id IS NOT NULL)` |
| site_private.notification_deliveries | notification_deliveries_request_kind_request_id_channel_aud_key | btree | request_kind, request_id, channel, audience | sim | sim |  |
| site_private.notification_deliveries | notification_deliveries_retry_idx | btree | next_attempt_at, created_at | não | sim | `(status = ANY (ARRAY['pending'::text, 'failed'::text, 'processing'::text]))` |
| site_private.notification_provider_events | notification_provider_events_delivery_id_idx | btree | delivery_id | não | sim | `(delivery_id IS NOT NULL)` |
| site_private.notification_provider_events | notification_provider_events_orphan_idx | btree | provider, provider_message_id | não | sim | `(delivery_id IS NULL)` |
| site_private.notification_provider_events | notification_provider_events_pkey | btree | id | sim | sim |  |
| site_private.notification_provider_events | notification_provider_events_provider_provider_event_id_key | btree | provider, provider_event_id | sim | sim |  |
| site_private.pii_read_audit_log | pii_read_audit_log_occurred_idx | btree | occurred_at, id | não | sim |  |
| site_private.pii_read_audit_log | pii_read_audit_log_pkey | btree | id | sim | sim |  |
| site_private.pii_read_audit_log | pii_read_audit_log_subject_occurred_idx | btree | subject, occurred_at, id | não | sim |  |
| site_private.privacy_notice_versions | privacy_notice_versions_pkey | btree | version | sim | sim |  |
| site_private.proposal_documents | proposal_documents_pkey | btree | id | sim | sim |  |
| site_private.proposal_documents | proposal_documents_published_idx | btree | quote_request_id, published_at | não | sim | `(published_at IS NOT NULL)` |
| site_private.proposal_documents | proposal_documents_quote_request_id_version_key | btree | quote_request_id, version | sim | sim |  |
| site_private.proposal_documents | proposal_documents_storage_bucket_storage_path_key | btree | storage_bucket, storage_path | sim | sim |  |
| site_private.quote_adjustment_requests | quote_adjustment_requests_pkey | btree | id | sim | sim |  |
| site_private.quote_adjustment_requests | quote_adjustment_requests_quote_request_id_requested_by_cli_key | btree | quote_request_id, requested_by, client_request_id | sim | sim |  |
| site_private.quote_adjustment_requests | quote_adjustment_requests_requested_by_idx | btree | requested_by | não | sim |  |
| site_private.quote_adjustment_requests | quote_adjustments_request_created_idx | btree | quote_request_id, created_at | não | sim |  |
| site_private.quote_items | quote_items_kit_group_idx | btree | quote_request_id, kit_group_id, position | não | sim | `(kit_group_id IS NOT NULL)` |
| site_private.quote_items | quote_items_pkey | btree | id | sim | sim |  |
| site_private.quote_items | quote_items_product_id_idx | btree | source_product_id | não | sim |  |
| site_private.quote_items | quote_items_quote_request_id_position_key | btree | quote_request_id, position | sim | sim |  |
| site_private.quote_loss_reasons | quote_loss_reasons_pkey | btree | slug | sim | sim |  |
| site_private.quote_request_events | quote_request_events_pkey | btree | id | sim | sim |  |
| site_private.quote_request_events | quote_request_events_request_sequence_idx | btree | quote_request_id, sequence | não | sim |  |
| site_private.quote_request_events | quote_request_events_sequence_key | btree | sequence | sim | sim |  |
| site_private.quote_requests | quote_requests_client_request_id_key | btree | client_request_id | sim | sim |  |
| site_private.quote_requests | quote_requests_created_at_idx | btree | created_at | não | sim |  |
| site_private.quote_requests | quote_requests_customer_created_idx | btree | customer_user_id, created_at | não | sim | `((customer_user_id IS NOT NULL) AND (status <> 'spam'::text))` |
| site_private.quote_requests | quote_requests_customer_owner_idx | btree | customer_user_id | não | sim | `(customer_user_id IS NOT NULL)` |
| site_private.quote_requests | quote_requests_email_hash_idx | btree |  | não | sim |  |
| site_private.quote_requests | quote_requests_pkey | btree | id | sim | sim |  |
| site_private.quote_requests | quote_requests_protocol_key | btree | protocol | sim | sim |  |
| site_private.quote_requests | quote_requests_retention_idx | btree | retention_until | não | sim |  |
| site_private.quote_requests | quote_requests_status_created_at_idx | btree | status, created_at | não | sim |  |
| site_private.quote_requests | quote_requests_unclaimed_email_idx | btree | created_at | não | sim | `((customer_user_id IS NULL) AND (status <> 'spam'::text))` |
| site_private.rate_limit_buckets | rate_limit_buckets_pkey | btree | request_kind, identifier_hash | sim | sim |  |
| site_private.rate_limit_buckets | rate_limit_buckets_updated_at_idx | btree | updated_at | não | sim |  |
| site_private.shared_selection_rate_limits | shared_selection_rate_limits_pkey | btree | identifier_hash | sim | sim |  |
| site_private.shared_selections | shared_selections_active_idx | btree | expires_at | não | sim | `(revoked_at IS NULL)` |
| site_private.shared_selections | shared_selections_person_idx | btree | person_email_sha256 | não | sim | `(person_email_sha256 IS NOT NULL)` |
| site_private.shared_selections | shared_selections_pkey | btree | token | sim | sim |  |
| site_private.site_rate_limits | site_rate_limits_pkey | btree | key | sim | sim |  |
| site_private.site_rate_limits | site_rate_limits_window_idx | btree | window_start | não | sim | `(used > 0)` |
| site_private.status_transitions | status_transitions_pkey | btree | entity, from_status, to_status | sim | sim |  |
| site_private.storage_deletion_queue | storage_deletion_queue_pkey | btree | bucket, object_path | sim | sim |  |
| site_private.subject_right_requests | subject_right_requests_pkey | btree | id | sim | sim |  |
| site_private.subject_right_requests | subject_right_requests_subject_idx | btree | subject_user_id, requested_at | não | sim |  |
