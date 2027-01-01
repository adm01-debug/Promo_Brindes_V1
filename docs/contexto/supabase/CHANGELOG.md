# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2027-01-01 10:13 UTC

- **functions** alterado (4): `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`, `site_private.current_titular_verified_email()`, `site_private.normalize_selection_references(p_items jsonb)`, `site_private.normalize_shared_selection_branding(p_branding jsonb, p_logo_consent boolean)`

## 2026-12-31 21:53 UTC

- **functions** alterado (2): `public.site_commercial_watch(p_hours integer, p_limit integer)`, `site_private.assert_site_operator()`

## 2026-12-31 09:14 UTC

- **colunas** adicionado (5): `site_private.quote_loss_reasons.created_at`, `site_private.quote_loss_reasons.is_active`, `site_private.quote_loss_reasons.label`, `site_private.quote_loss_reasons.position`, `site_private.quote_loss_reasons.slug`
- **constraints** adicionado (1): `site_private.quote_loss_reasons.quote_loss_reasons_pkey`
- **functions** adicionado (2): `public.get_site_loss_reasons()`, `site_private.assert_quote_loss_reason()`
- **functions** alterado (1): `public.close_site_quote_with_outcome(p_request_id uuid, p_outcome text, p_loss_reason text)`
- **grants** adicionado (1): `site_private.quote_loss_reasons:service_role`
- **indexes** adicionado (1): `site_private.quote_loss_reasons_pkey`
- **migrations** adicionado (1): `20261230235900_motivos_de_perda_aprovados`
- **tabelas** adicionado (1): `site_private.quote_loss_reasons`
- **triggers** adicionado (1): `site_private.quote_request_events.quote_request_events_loss_reason`

## 2026-12-31 07:14 UTC

- **functions** alterado (1): `public.close_site_quote_with_outcome(p_request_id uuid, p_outcome text, p_loss_reason text)`

## 2026-12-31 02:21 UTC

- **functions** adicionado (1): `public.approval_activity_for_email_hash(p_email_hash text)`
- **functions** alterado (2): `site_private.assert_site_operator()`, `site_private.log_pii_read(p_table_name text, p_subject uuid, p_row_count integer, p_filter text, p_actor_kind text)`
- **migrations** adicionado (1): `20261229120000_aprovacao_chega_ao_vendedor`

## 2026-12-31 01:20 UTC

- **colunas** adicionado (1): `site_private.approval_events.recado`
- **constraints** adicionado (1): `site_private.approval_events.approval_events_recado_check`
- **functions** adicionado (1): `public.record_approval_event(p_token uuid, p_acao text, p_nome_opcional text, p_item_ref text, p_recado text)`
- **functions** removido (1): `public.record_approval_event(p_token uuid, p_acao text, p_nome_opcional text, p_item_ref text)`
- **functions** alterado (2): `public.approval_events_for_token(p_token uuid)`, `site_private.consume_rate_limit(p_request_kind text, p_identifier_hash text, p_limit integer, p_window interval)`
- **migrations** adicionado (1): `20261230230000_approval_note`

## 2026-12-31 00:33 UTC

- **constraints** alterado (1): `site_private.quote_request_events.quote_request_events_event_type_check`
- **functions** adicionado (3): `public.close_site_quote_with_outcome(p_request_id uuid, p_outcome text, p_loss_reason text)`, `public.mark_site_commercial_watch_seen(p_ids uuid[])`, `public.site_commercial_watch(p_hours integer, p_limit integer)`
- **functions** alterado (1): `site_private.assert_site_operator()`
- **migrations** adicionado (1): `20261230113000_vigia_do_comercial`

## 2026-12-30 22:18 UTC

- **functions** adicionado (1): `public.site_funnel(p_days integer)`
- **migrations** adicionado (1): `20261230140000_funil_do_site`

## 2026-12-29 23:17 UTC

- **colunas** adicionado (10): `site_private.client_errors.app_commit`, `site_private.client_errors.created_at`, `site_private.client_errors.error_class`, `site_private.client_errors.error_reason`, `site_private.client_errors.id`, `site_private.client_errors.incident_id`, `site_private.client_errors.occurred_at`, `site_private.client_errors.occurrence`, `site_private.client_errors.route`, `site_private.client_errors.user_agent_kind`
- **constraints** adicionado (6): `site_private.client_errors.client_errors_class_len`, `site_private.client_errors.client_errors_incident_len`, `site_private.client_errors.client_errors_occurrence_key`, `site_private.client_errors.client_errors_pkey`, `site_private.client_errors.client_errors_reason_len`, `site_private.client_errors.client_errors_route_len`
- **functions** adicionado (2): `public.client_errors_since(p_minutes integer)`, `public.record_site_client_errors(p_events jsonb)`
- **grants** adicionado (2): `site_private.client_errors:service_role`, `site_private.client_errors:site_api`
- **indexes** adicionado (3): `site_private.client_errors_occurred_at_idx`, `site_private.client_errors_occurrence_key`, `site_private.client_errors_pkey`
- **migrations** adicionado (1): `20261229200000_client_errors`
- **tabelas** adicionado (1): `site_private.client_errors`

## 2026-12-29 12:28 UTC

- **functions** alterado (1): `public.check_cron_heartbeats()`
- **migrations** adicionado (1): `20261229110000_vigia_retencao_diaria`

## 2026-12-29 11:22 UTC

- **functions** alterado (1): `public.check_cron_heartbeats()`
- **migrations** adicionado (1): `20261229090000_vigia_acompanha_novos_intervalos`

## 2026-12-29 02:27 UTC

- **colunas** adicionado (9): `site_private.customer_data_vault.actor_user_id`, `site_private.customer_data_vault.id`, `site_private.customer_data_vault.operation`, `site_private.customer_data_vault.protocol`, `site_private.customer_data_vault.row_data`, `site_private.customer_data_vault.source_table`, `site_private.customer_data_vault.stored_at`, `site_private.erased_customer_identities.protocols`, `site_private.shared_selections.person_email_sha256`
- **constraints** adicionado (5): `site_private.customer_data_vault.customer_data_vault_operation_check`, `site_private.customer_data_vault.customer_data_vault_pkey`, `site_private.customer_data_vault.customer_data_vault_protocol_check`, `site_private.customer_data_vault.customer_data_vault_row_data_check`, `site_private.shared_selections.shared_selections_person_hash_check`
- **constraints** alterado (1): `site_private.quote_request_events.quote_request_events_event_type_check`
- **functions** adicionado (12): `public.link_my_shared_selections(p_links jsonb)`, `public.link_site_shared_selections(p_request_id uuid, p_client_request_id text, p_identifier_hash text, p_links jsonb)`, `public.mark_site_quotes_reminded(p_ids uuid[])`, `public.site_quotes_awaiting_first_reply(p_limit integer)`, `public.site_quotes_without_progress(p_limit integer)`, `site_private.anonymize_customer_data(p_email text, p_user_id uuid)`, `site_private.atualizar_lead_captado()`, `site_private.erase_shared_selections_of_person()`, `site_private.keep_customer_row()`, `site_private.link_shared_selections(p_email_sha256 text, p_links jsonb)`, `site_private.open_customer_vault(p_who text, p_reason text, p_protocol text, p_user_id uuid)`, `site_private.quote_idle_milestone(p_idle interval, p_status text)`
- **functions** alterado (11): `public.delete_my_data()`, `public.erase_customer_data(p_email text, p_user_id uuid)`, `public.get_briefing_asset_retention_candidates(p_batch_size integer)`, `site_private.cancel_ineligible_notification_backlog(p_request_kind text, p_request_id uuid, p_actor_label text, p_reason text, p_max_age interval)`, `site_private.commercial_team_alert_payload(p_delivery_id uuid)`, `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`, `site_private.current_titular_verified_email()`, `site_private.email_hash(p_email text)`, `site_private.erase_titular_request_metadata(p_metadata jsonb)`, `site_private.lead_captado_dados(p_captado_em timestamp with time zone, p_nome text, p_empresa text, p_telefone text, p_email text, p_cidade text, p_pagina text, p_campanha text)`, `site_private.normalize_email(p_email text)`
- **indexes** adicionado (3): `site_private.customer_data_vault_pkey`, `site_private.customer_data_vault_protocol_idx`, `site_private.shared_selections_person_idx`
- **migrations** adicionado (4): `20261227020000_link_da_pessoa_e_contato_atual`, `20261227040000_briefing_no_aviso_e_lembrete`, `20261227060000_bloqueio_do_titular`, `20261227070000_primeira_resposta_4h_uteis`
- **tabelas** adicionado (1): `site_private.customer_data_vault`
- **triggers** adicionado (49): `public.evento_publicacao_falha.evento_publicacao_falha_keep_blocked`, `public.outbox.outbox_keep_blocked`, `public.outbox_entregas.outbox_entregas_keep_blocked`, `site_private.approval_events.approval_events_keep_blocked`, `site_private.approval_events.approval_events_keep_deleted`, `site_private.commercial_audit_log.commercial_audit_log_keep_blocked`, `site_private.commercial_audit_log.commercial_audit_log_keep_deleted`, `site_private.commercial_operators.commercial_operators_keep_blocked`, `site_private.commercial_operators.commercial_operators_keep_deleted`, `site_private.consent_receipts.consent_receipts_keep_blocked`, `site_private.consent_receipts.consent_receipts_keep_deleted`, `site_private.contact_requests.contact_requests_keep_blocked`, `site_private.contact_requests.contact_requests_keep_deleted`, `site_private.customer_brand_kits.customer_brand_kits_keep_blocked`, `site_private.customer_brand_kits.customer_brand_kits_keep_deleted`, `site_private.customer_briefing_assets.customer_briefing_assets_keep_blocked`, `site_private.customer_briefing_assets.customer_briefing_assets_keep_deleted`, `site_private.customer_kits.customer_kits_keep_blocked`, `site_private.customer_kits.customer_kits_keep_deleted`, `site_private.customer_magazines.customer_magazines_keep_blocked`, `site_private.customer_magazines.customer_magazines_keep_deleted`, `site_private.customer_mockups.customer_mockups_keep_blocked`, `site_private.customer_mockups.customer_mockups_keep_deleted`, `site_private.customer_moments.customer_moments_keep_blocked`, `site_private.customer_moments.customer_moments_keep_deleted`, `site_private.customer_occasion_favorites.customer_occasion_favorites_keep_blocked`, `site_private.customer_occasion_favorites.customer_occasion_favorites_keep_deleted`, `site_private.customer_profiles.customer_profiles_keep_blocked`, `site_private.customer_profiles.customer_profiles_keep_deleted`, `site_private.customer_selections.customer_selections_keep_blocked`, `site_private.customer_selections.customer_selections_keep_deleted`, `site_private.erased_customer_identities.erased_identity_shared_selections`, `site_private.notification_deliveries.notification_deliveries_keep_blocked`, `site_private.notification_deliveries.notification_deliveries_keep_deleted`, `site_private.proposal_documents.proposal_documents_keep_blocked`, `site_private.proposal_documents.proposal_documents_keep_deleted`, `site_private.quote_adjustment_requests.quote_adjustment_requests_keep_blocked`, `site_private.quote_adjustment_requests.quote_adjustment_requests_keep_deleted`, `site_private.quote_items.quote_items_keep_blocked`, `site_private.quote_items.quote_items_keep_deleted` … (+9)

## 2026-12-28 22:31 UTC

- **functions** alterado (8): `public.delete_my_data()`, `public.erase_customer_data(p_email text, p_user_id uuid)`, `site_private.apagamento_automatico_ligado()`, `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`, `site_private.current_titular_verified_email()`, `site_private.email_hash(p_email text)`, `site_private.lead_captado_dados(p_captado_em timestamp with time zone, p_nome text, p_empresa text, p_telefone text, p_email text, p_cidade text, p_pagina text, p_campanha text)`, `site_private.normalize_email(p_email text)`

## 2026-12-27 23:10 UTC

- **migrations** adicionado (1): `20261227050000_bump_privacy_notice_guarda_dos_dados`

## 2026-12-27 20:00 UTC

- **functions** adicionado (3): `public.eventos_cuidar()`, `site_private.apagamento_automatico_ligado()`, `site_private.lead_captado_removido()`
- **functions** alterado (10): `public.get_briefing_asset_retention_candidates(p_batch_size integer)`, `public.purge_archived_customer_selections(p_batch_size integer)`, `public.purge_site_admin_audit_logs(p_retention_days integer, p_batch_size integer)`, `public.purge_site_notification_provider_events(p_retention_days integer, p_batch_size integer)`, `public.purge_site_pii_read_audit_log(p_retention_days integer, p_batch_size integer)`, `site_private.finalize_expired_site_data(p_quote_ids uuid[], p_storage_paths text[], p_batch_size integer)`, `site_private.get_expired_site_data_candidates(p_batch_size integer)`, `site_private.lead_captado_pode_sair(p_lead uuid)`, `site_private.lead_captado_republicar(p_limite integer)`, `site_private.segurar_lead_captado(p_lead uuid, p_motivo text)`
- **migrations** adicionado (2): `20261226230000_pausar_apagamento_automatico`, `20261227030000_fila_de_avisos_cuidada`
- **triggers** adicionado (2): `site_private.contact_requests.contact_requests_lead_removido`, `site_private.quote_requests.quote_requests_lead_removido`

## 2026-12-27 14:17 UTC

- Snapshot inicial.

