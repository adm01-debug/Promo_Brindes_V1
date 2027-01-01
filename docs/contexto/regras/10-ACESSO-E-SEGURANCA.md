# 10 · ACESSO E SEGURANÇA — quem pode o quê

> Gerado automaticamente por AI Context Sync v1.3.2 · commit `69cd3b354e` · branch `main` · 2027-01-01 10:11 UTC
> Não edite à mão — regras humanas vão em `manual/`.

## Perfis / roles identificados

`anon`, `function`

- Tabelas de perfil/permissão: nenhuma
- Colunas de perfil: nenhuma
- Claims do JWT usados em políticas/funções: nenhum
- Roles do banco citadas em políticas/grants: `anon`, `authenticated`, `service_role`, `site_api`
- Funções usadas dentro de políticas RLS (a regra real está no corpo delas — veja `docs/contexto/supabase/` (snapshot do banco; se a pasta não existir, só há as migrations do repo) ou `schema.functions` em `context.json`): `can_delete_my_unverified_briefing_asset_path`, `matches_my_briefing_asset_upload`, `owns_my_briefing_asset_path`

## Configuração de auth (supabase/config.toml)

| Chave | Valor |
|---|---|
| site_url | `"https://promo-brindes-v1.vercel.app"` |

## Matriz tabela × operação → quem pode (derivada das políticas RLS)

| Tabela | RLS | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|---|
| `contratos_produzidos` | enabled | — | — | — | — |
| `evento_destinos` | enabled | — | — | — | — |
| `evento_inbox` | enabled | — | — | — | — |
| `evento_inbox_erros` | enabled | — | — | — | — |
| `evento_publicacao_falha` | enabled | — | — | — | — |
| `outbox` | enabled | — | — | — | — |
| `outbox_entregas` | enabled | — | — | — | — |
| `site_private.admin_audit_log` | forced | — | — | — | — |
| `site_private.admin_ddl_log` | forced | — | — | — | — |
| `site_private.approval_events` | forced | — | — | — | — |
| `site_private.client_errors` | forced | — | — | — | — |
| `site_private.commercial_audit_log` | forced | — | — | — | — |
| `site_private.commercial_operators` | forced | — | — | — | — |
| `site_private.consent_receipts` | forced | — | — | — | — |
| `site_private.contact_requests` | forced | — | — | — | — |
| `site_private.cron_heartbeats` | forced | — | — | — | — |
| `site_private.customer_brand_kits` | forced | — | — | — | — |
| `site_private.customer_briefing_assets` | forced | — | — | — | — |
| `site_private.customer_data_vault` | forced | — | — | — | — |
| `site_private.customer_kits` | forced | — | — | — | — |
| `site_private.customer_magazines` | forced | — | — | — | — |
| `site_private.customer_mockups` | forced | — | — | — | — |
| `site_private.customer_moments` | forced | — | — | — | — |
| `site_private.customer_occasion_favorites` | forced | — | — | — | — |
| `site_private.customer_profiles` | forced | — | — | — | — |
| `site_private.customer_selections` | forced | — | — | — | — |
| `site_private.erased_customer_identities` | forced | — | — | — | — |
| `site_private.notification_deliveries` | forced | — | — | — | — |
| `site_private.notification_provider_events` | forced | — | — | — | — |
| `site_private.pii_read_audit_log` | forced | — | — | — | — |
| `site_private.privacy_notice_versions` | forced | — | — | — | — |
| `site_private.proposal_documents` | forced | — | — | — | — |
| `site_private.quote_adjustment_requests` | forced | — | — | — | — |
| `site_private.quote_items` | forced | — | — | — | — |
| `site_private.quote_loss_reasons` | forced | — | — | — | — |
| `site_private.quote_request_events` | forced | — | — | — | — |
| `site_private.quote_requests` | forced | — | — | — | — |
| `site_private.rate_limit_buckets` | forced | — | — | — | — |
| `site_private.shared_selection_rate_limits` | forced | — | — | — | — |
| `site_private.shared_selections` | forced | — | — | — | — |
| `site_private.site_rate_limits` | forced | — | — | — | — |
| `site_private.status_transitions` | forced | — | — | — | — |
| `site_private.storage_deletion_queue` | forced | — | — | — | — |
| `site_private.subject_right_requests` | forced | — | — | — | — |
| `storage.objects` | tabela de fora do repo | authenticated: bucket_id = 'customer-briefing-assets' and public.owns_my_briefing_asset_path(name) | authenticated: bucket_id = 'customer-briefing-assets' and owner_id = auth.uid()::text and public.matches_my_briefing_asset_upload(name, meta | sem política no repo | authenticated: bucket_id = 'customer-briefing-assets' and owner_id = auth.uid()::text and public.can_delete_my_unverified_briefing_asset_pat |

> `—` com RLS ligado = nenhuma política libera a operação: só role com BYPASSRLS (service_role, site_api) ou função SECURITY DEFINER acessa. `sem RLS` = qualquer chave anon lê/escreve tudo. `sem política no repo` = tabela criada fora das migrations (ex.: `storage.objects`); o repo só declara as políticas listadas.

## Roles com BYPASSRLS declaradas nas migrations (ignoram RLS em qualquer tabela)

- `site_api` — `site-supabase/supabase/migrations/20260916160000_add_site_api_role.sql`
- `service_role` — padrão do Supabase (não é criada pelas migrations)

## Onde o RLS é IGNORADO (service_role) — 1 arquivo(s) do sistema que citam a chave/role

- `api/_lib/siteDatabase.ts`

## Funções SQL `SECURITY DEFINER` (rodam com privilégio do dono, ignoram RLS)

- `anonimizar_lead_captado`
- `approval_activity_for_email_hash`
- `approval_events_for_token`
- `assert_quote_loss_reason`
- `assert_site_operator`
- `attach_my_briefing_assets_to_quote`
- `atualizar_lead_captado`
- `barrar_lead_captado`
- `can_delete_my_unverified_briefing_asset_path`
- `cancel_ineligible_notification_backlog`
- `cancel_site_notification_backlog`
- `cancel_titular_withdrawn_notifications`
- `check_cron_heartbeats`
- `check_site_rate_limit`
- `claim_my_quote_requests`
- `client_errors_since`
- `close_site_quote_with_outcome`
- `confirm_site_briefing_asset_sanitized`
- `confirm_site_briefing_asset_verification`
- `correct_my_data`
- `correct_my_quote_phone`
- `create_my_briefing_asset`
- `current_titular_verified_email`
- `delete_my_brand_kit`
- `delete_my_briefing_asset`
- `delete_my_data`
- `delete_my_kit`
- `delete_my_magazine`
- `delete_my_mockup`
- `delete_my_moment`
- `delete_my_selection`
- `duplicate_my_kit`
- `duplicate_my_magazine`
- `email_hash`
- `enforce_valid_kit_reference_set`
- `erase_customer_assets_on_profile_change`
- `erase_customer_data`
- `erase_customer_occasion_favorites_on_profile_change`
- `erase_customer_selections_on_profile_change`
- `erase_shared_selections_of_person`
- `evento_inbox_ao_receber`
- `evento_inbox_processar`
- `eventos_cron_valido`
- `eventos_cuidar`
- `eventos_destino_ativar`
- `eventos_destino_salvar`
- `eventos_finalizar`
- `eventos_publicar`
- `eventos_receber`
- `eventos_reenfileirar`
- `eventos_reenviar_janela`
- `eventos_reprocessar_entrada`
- `eventos_reprocessar_sem_tratador`
- `eventos_republicar_sem_destino`
- `eventos_reservar_lote`
- `eventos_rota_testar`
- `eventos_segredo_destino`
- `export_my_data`
- `finalize_briefing_asset_retention`
- `finalize_site_storage_retention`
- `get_briefing_asset_retention_candidates`
- `get_my_briefing_asset_verification`
- `get_my_data_access`
- `get_my_proposal_document`
- `get_my_quote_request`
- `get_my_quote_requests`
- `get_site_loss_reasons`
- `get_site_notification_delivery_report`
- `get_site_notification_suppression`
- `get_site_quote_request`
- `get_site_shared_selection_logo`
- `has_site_customer_session`
- `increment_magazine_open`
- `keep_customer_row`
- `lead_captado_montar`
- `lead_captado_pode_sair`
- `lead_captado_removido`
- `lead_captado_republicar`
- `lead_captado_retido`
- `link_my_shared_selections`
- `link_shared_selections`
- `link_site_shared_selections`
- `list_my_brand_kits`
- `list_my_briefing_assets`
- `list_my_kits`
- `list_my_magazines`
- `list_my_mockups`
- `list_my_moments`
- `list_my_occasion_favorites`
- `list_my_selections`
- `list_site_contact_requests`
- `list_site_quote_requests`
- `log_admin_ddl`
- `log_admin_write`
- `log_pii_read`
- `lookup_site_notification_suppression`
- `mark_site_commercial_watch_seen`
- `mark_site_quotes_reminded`
- `matches_my_briefing_asset_upload`
- `notification_consent_withdrawn`
- `notification_delivery_is_claimable`
- `notification_delivery_is_reopenable`
- `notification_request_erased`
- `notification_request_suppressed`
- `open_customer_vault`
- `owns_my_briefing_asset_path`
- `publicar_lead_captado`
- `publicar_resumo_ao_fechar`
- `publish_site_quote_proposal`
- `purge_archived_customer_selections`
- `purge_site_admin_audit_logs`
- `purge_site_notification_provider_events`
- `purge_site_pii_read_audit_log`
- `queue_briefing_asset_deletion`
- `reconcile_site_notification_provider_events`
- `record_approval_event`
- `record_cron_heartbeat`
- `record_site_client_errors`
- `reject_site_briefing_asset_verification`
- `reply_site_quote_adjustment`
- `reprocess_notification_deliveries_core`
- `reprocess_site_notification_deliveries`
- `request_my_quote_adjustment`
- `require_verified_briefing_asset_attachment`
- `revoke_my_brand_kit_consent`
- `rls_auto_enable`
- `save_my_brand_kit`
- `save_my_kit`
- `save_my_magazine`
- `save_my_mockup`
- `save_my_moment`
- `save_my_selection`
- `segurar_lead_captado`
- `set_my_kit_archived`
- `set_my_magazine_archived`
- `set_my_occasion_favorite`
- `set_my_selection_archived`
- `site_commercial_watch`
- `site_funnel`
- `site_quotes_awaiting_first_reply`
- `site_quotes_without_progress`
- `suppress_notification_delivery`
- `update_site_contact_status`
- `update_site_quote_status`
- `withdraw_my_quote_contact_consent`
- `withdraw_my_whatsapp_consent`

## Edge functions públicas (sem JWT — qualquer um chama)

_nenhuma declarada em config.toml_

## Funções serverless HTTP (Vercel `api/`) — 29

> Toda função em `api/` é alcançável pela internet. A exigência de segredo, JWT ou assinatura fica no código de cada arquivo e NÃO é inferida aqui — leia o arquivo antes de assumir que a rota é protegida.

| Rota | Arquivo | Métodos citados no código | Cron (vercel.json) |
|---|---|---|---|
| /api/approval-token | `api/approval-token.ts` | POST |  |
| /api/briefing-assets | `api/briefing-assets.ts` | POST |  |
| /api/campaign-token | `api/campaign-token.ts` | POST |  |
| /api/client-errors | `api/client-errors.ts` | POST |  |
| /api/cnpj | `api/cnpj.ts` | POST |  |
| /api/commercial-alerts | `api/commercial-alerts.ts` | GET |  |
| /api/contact-requests | `api/contact-requests.ts` |  |  |
| /api/cron-watchdog | `api/cron-watchdog.ts` | GET |  |
| /api/customer-proposals | `api/customer-proposals.ts` | POST |  |
| /api/funnel | `api/funnel.ts` | GET |  |
| /api/health | `api/health.ts` |  |  |
| /api/ideas | `api/ideas.ts` | POST |  |
| /api/kit-ai | `api/kit-ai.ts` | POST |  |
| /api/llms-full | `api/llms-full.ts` | HEAD |  |
| /api/not-found | `api/not-found.ts` | HEAD |  |
| /api/notification-events-resend | `api/notification-events-resend.ts` | POST |  |
| /api/notification-events-whatsapp | `api/notification-events-whatsapp.ts` | GET, POST |  |
| /api/notifications | `api/notifications.ts` | GET | `0 4 * * *` |
| /api/og-card | `api/og-card.ts` | GET, HEAD |  |
| /api/present-page | `api/present-page.ts` | HEAD |  |
| /api/product-page | `api/product-page.ts` | HEAD |  |
| /api/quote-requests | `api/quote-requests.ts` |  |  |
| /api/retention | `api/retention.ts` | GET | `0 3 * * *` |
| /api/robots | `api/robots.ts` | HEAD |  |
| /api/search-intent | `api/search-intent.ts` | POST |  |
| /api/sector-demand | `api/sector-demand.ts` | GET |  |
| /api/shared-selections | `api/shared-selections.ts` | POST |  |
| /api/site-page | `api/site-page.ts` | HEAD |  |
| /api/sitemap | `api/sitemap.ts` | HEAD |  |

## Rotas protegidas no front

_nenhum item encontrado_

Guards usados: nenhum

Middleware matcher (Next.js): nenhum

## Grants / Revokes (agrupados por role e privilégio)

> Histórico das migrations, não o estado final: um `revoke` posterior anula o `grant` do mesmo objeto, e a mesma função aparece uma vez por migration que a recriou. Privilégio vigente: `docs/contexto/supabase/` (snapshot do banco; se a pasta não existir, só há as migrations do repo).

| Ação | Para/De | Privilégios | Objetos |
|---|---|---|---|
| grant | anon, authenticated, service_role | select | `v_site_demand_by_sector` |
| grant | authenticated | execute | `list_my_selections`, `save_my_selection`, `set_my_selection_archived`, `delete_my_selection`, `create_my_briefing_asset`, `list_my_briefing_assets`, `owns_my_briefing_asset_path`, `delete_my_briefing_asset`, `attach_my_briefing_assets_to_quote`, `save_my_selection`, `save_my_selection`, `matches_my_briefing_asset_upload`, `get_my_briefing_asset_verification`, `can_delete_my_unverified_briefing_asset_path`, `list_my_occasion_favorites` … +30 |
| grant | authenticated, anon, service_role | execute | `site_private.is_valid_proposal_storage_path` |
| grant | authenticated, service_role | execute | `claim_my_quote_requests`, `get_my_quote_requests`, `get_my_quote_request`, `get_my_proposal_document`, `get_my_quote_request`, `get_my_quote_requests`, `get_my_quote_request`, `request_my_quote_adjustment`, `get_my_quote_request`, `get_my_quote_request`, `get_my_quote_request`, `get_my_quote_requests`, `get_my_quote_request`, `get_my_data_access`, `export_my_data` … +29 |
| grant | authenticated, site_api, service_role | execute | `get_site_loss_reasons`, `has_site_customer_session` |
| grant | service_role | execute | `create_site_quote_request`, `create_site_contact_request`, `site_private.consume_rate_limit`, `site_private.set_updated_at`, `site_private.record_quote_status_event`, `create_site_contact_request`, `create_site_quote_request`, `create_site_contact_request`, `create_site_quote_request`, `site_private.purge_expired_site_data`, `run_site_data_retention`, `create_site_shared_selection`, `get_site_shared_selection`, `revoke_site_shared_selection`, `claim_site_notification_deliveries` … +42 |
| grant | service_role | select | `site_private.status_transitions`, `site_private.admin_audit_log`, `site_private.admin_ddl_log`, `evento_fila_saude`, `evento_fila_motivos`, `evento_inbox_sem_tratador`, `evento_rota_saude`, `evento_rota_entrada`, `evento_fila_motivos` |
| grant | service_role | select, insert | `site_private.commercial_audit_log`, `site_private.pii_read_audit_log`, `site_private.approval_events` |
| grant | service_role | select, insert, update | `site_private.erased_customer_identities`, `contratos_produzidos` |
| grant | service_role | select, insert, update, delete | `site_private`, `site_private.quote_adjustment_requests`, `site_private.notification_provider_events`, `site_private.customer_selections`, `site_private.customer_occasion_favorites`, `site_private.subject_right_requests`, `site_private.commercial_operators`, `site_private.customer_brand_kits`, `site_private.customer_kits`, `site_private.customer_magazines`, `site_private.customer_mockups`, `site_private.site_rate_limits`, `site_private.customer_moments` |
| grant | service_role | usage | `site_private.quote_protocol_seq`, `evento_publicacao_falha_id_seq` |
| grant | service_role, site_api | execute | `claim_site_notification_deliveries`, `record_cron_heartbeat`, `check_cron_heartbeats`, `check_site_rate_limit`, `record_approval_event`, `approval_events_for_token`, `site_private.apagamento_automatico_ligado`, `link_site_shared_selections`, `eventos_cuidar`, `site_quotes_without_progress`, `mark_site_quotes_reminded`, `site_quotes_awaiting_first_reply`, `check_cron_heartbeats`, `check_cron_heartbeats`, `site_commercial_watch` … +3 |
| grant | service_role, site_api | select | `site_private.cron_heartbeats` |
| grant | service_role, site_api, anon, authenticated | execute | `increment_magazine_open`, `increment_magazine_open`, `increment_magazine_open` |
| grant | site_api | delete | `site_private.quote_requests`, `site_private.notification_deliveries`, `site_private.rate_limit_buckets`, `site_private.shared_selections`, `site_private.shared_selection_rate_limits` |
| grant | site_api | execute | `apply_site_notification_provider_event`, `claim_site_notification_deliveries`, `claim_site_quote_notification`, `create_site_contact_request`, `create_site_quote_request`, `create_site_shared_selection`, `finalize_site_data_retention`, `finalize_site_notification_delivery`, `get_site_data_retention_candidates`, `get_site_shared_selection`, `record_site_notification_provider_acceptance`, `revoke_site_shared_selection`, `site_notification_queue_health`, `site_private.consume_rate_limit`, `site_private.notification_policy` … +13 |
| grant | site_api | select | `site_private.status_transitions`, `site_private.quote_adjustment_requests` |
| grant | site_api | select, delete | `site_private.proposal_documents` |
| grant | site_api | select, insert | `site_private.quote_requests`, `site_private.quote_items`, `site_private.consent_receipts`, `site_private.notification_provider_events`, `site_private.quote_request_events`, `site_private.client_errors` |
| grant | site_api | select, insert, delete | `site_private.contact_requests` |
| grant | site_api | select, insert, update | `site_private.notification_deliveries`, `site_private.rate_limit_buckets`, `site_private.shared_selections`, `site_private.shared_selection_rate_limits` |
| grant | site_api | usage | `site_private.quote_protocol_seq`, `site_private.client_errors_id_seq` |
| grant | site_api, service_role | execute | `purge_archived_customer_selections`, `get_briefing_asset_retention_candidates`, `finalize_briefing_asset_retention`, `create_site_quote_request`, `create_site_shared_selection`, `create_site_shared_selection`, `site_private.normalize_selection_references`, `site_private.has_unsafe_display_controls`, `site_private.consume_shared_selection_action_limit`, `get_site_shared_selection`, `revoke_site_shared_selection`, `confirm_site_briefing_asset_verification`, `purge_site_admin_audit_logs`, `record_site_notification_dispatch_started`, `finalize_site_storage_retention` … +50 |
| grant | site_api, service_role | select | `site_private.privacy_notice_versions` |
| revoke | anon | all | `create_my_briefing_asset` |
| revoke | anon, authenticated | all | `evento_publicacao_falha_id_seq` |
| revoke | authenticated | all | `create_my_briefing_asset` |
| revoke | public | all | `site_private.is_valid_proposal_storage_path`, `create_my_briefing_asset`, `v_site_demand_by_sector`, `site_private.assert_quote_loss_reason`, `site_private.publicar_resumo_ao_fechar` |
| revoke | public, anon | all | `claim_my_quote_requests`, `get_my_quote_requests`, `get_my_quote_request`, `get_my_proposal_document`, `get_my_quote_request`, `get_my_quote_requests`, `get_my_quote_request`, `request_my_quote_adjustment`, `get_my_quote_request`, `get_my_quote_request`, `get_my_quote_request`, `get_my_quote_requests`, `list_my_selections`, `save_my_selection`, `set_my_selection_archived` … +27 |
| revoke | public, anon | execute | `get_site_notification_delivery_report`, `reprocess_site_notification_deliveries`, `cancel_site_notification_backlog`, `update_site_quote_status` |
| revoke | public, anon, authenticated | all | `site_private`, `create_site_quote_request`, `create_site_contact_request`, `create_site_contact_request`, `create_site_quote_request`, `create_site_contact_request`, `site_private.quote_adjustment_requests`, `create_site_quote_request`, `site_private.purge_expired_site_data`, `run_site_data_retention`, `create_site_shared_selection`, `get_site_shared_selection`, `revoke_site_shared_selection`, `site_private.enqueue_quote_confirmations`, `claim_site_notification_deliveries` … +170 |
| revoke | public, anon, authenticated | execute | `increment_magazine_open` |
| revoke | public, anon, authenticated, service_role | all | `rls_auto_enable`, `link_my_shared_selections` |
| revoke | public, anon, authenticated, service_role, site_api | all | `site_private.queue_briefing_asset_deletion`, `site_private.erase_customer_assets_on_profile_change`, `site_private.enforce_valid_kit_reference_set`, `site_private.has_unsafe_display_controls`, `site_private.normalize_selection_references`, `site_private.require_verified_briefing_asset_attachment`, `site_private.audit_actor`, `site_private.erase_customer_occasion_favorites_on_profile_change`, `list_my_occasion_favorites`, `set_my_occasion_favorite`, `site_private.erase_titular_request_metadata`, `site_private.current_titular_verified_email`, `site_private.cancel_titular_withdrawn_notifications`, `site_private.brand_kit_colors_are_valid`, `site_private.magazine_items_are_valid` … +8 |
| revoke | public, anon, authenticated, site_api | all | `site_private.admin_audit_log`, `site_private.admin_ddl_log`, `site_private.erased_customer_identities`, `erase_customer_data`, `erase_customer_data`, `site_private.pii_read_audit_log`, `erase_customer_data`, `erase_customer_data`, `erase_customer_data` |
| revoke | public, anon, authenticated, site_api, service_role | execute | `finalize_briefing_asset_retention`, `confirm_site_briefing_asset_verification` |
| revoke | public, anon, service_role | all | `save_my_selection`, `save_my_selection` |
| revoke | public, anon, service_role, site_api | all | `create_my_briefing_asset`, `list_my_briefing_assets`, `owns_my_briefing_asset_path`, `delete_my_briefing_asset`, `attach_my_briefing_assets_to_quote`, `matches_my_briefing_asset_upload`, `get_my_briefing_asset_verification`, `can_delete_my_unverified_briefing_asset_path`, `withdraw_my_whatsapp_consent`, `withdraw_my_quote_contact_consent`, `correct_my_quote_phone`, `list_my_brand_kits`, `save_my_brand_kit`, `delete_my_brand_kit`, `list_my_magazines` … +17 |
| revoke | service_role | all | `create_my_briefing_asset` |
| revoke | service_role | execute | `list_my_selections`, `save_my_selection`, `set_my_selection_archived`, `delete_my_selection` |
| revoke | service_role | update, delete, truncate | `site_private.commercial_audit_log` |
| revoke | site_api | all | `create_my_briefing_asset` |

## Riscos de acesso detectados

_nenhum item encontrado_

## Multi-tenancy

_nenhuma coluna de tenant identificada — sistema single-tenant ou isolamento por usuário (auth.uid())_

## Soft delete (registros 'apagados' continuam na tabela — filtre!)

| Tabela | Coluna |
|---|---|
| `site_private.customer_selections` | `archived_at` |
| `site_private.commercial_operators` | `is_active` |
| `site_private.customer_kits` | `archived` |
| `site_private.customer_magazines` | `archived` |
| `evento_destinos` | `ativo` |
| `site_private.quote_loss_reasons` | `is_active` |

## Auditoria (colunas de rastreio)

| Tabela | Colunas |
|---|---|
| `site_private.quote_requests` | `created_at`, `updated_at` |
| `site_private.quote_items` | `created_at` |
| `site_private.contact_requests` | `created_at`, `updated_at` |
| `site_private.notification_deliveries` | `created_at`, `updated_at` |
| `site_private.rate_limit_buckets` | `updated_at` |
| `site_private.customer_profiles` | `created_at`, `updated_at` |
| `site_private.quote_request_events` | `created_at` |
| `site_private.proposal_documents` | `created_at` |
| `site_private.quote_adjustment_requests` | `created_at`, `updated_at` |
| `site_private.shared_selections` | `created_at`, `updated_at` |
| `site_private.shared_selection_rate_limits` | `updated_at` |
| `site_private.customer_selections` | `created_at`, `updated_at` |
| `site_private.customer_briefing_assets` | `created_at` |
| `site_private.customer_occasion_favorites` | `created_at`, `updated_at` |
| `site_private.commercial_operators` | `created_at`, `updated_at` |
| `site_private.commercial_audit_log` | `created_at` |
| `site_private.cron_heartbeats` | `updated_at` |
| `site_private.privacy_notice_versions` | `created_at` |
| `site_private.customer_brand_kits` | `created_at`, `updated_at` |
| `site_private.customer_kits` | `created_at`, `updated_at` |
| `site_private.customer_magazines` | `created_at`, `updated_at` |
| `site_private.customer_mockups` | `created_at` |
| `site_private.site_rate_limits` | `updated_at` |
| `site_private.customer_moments` | `created_at`, `updated_at` |
| `site_private.approval_events` | `created_at` |
| `evento_destinos` | `criado_em` |
| `evento_publicacao_falha` | `criado_em` |
| `contratos_produzidos` | `criado_em` |
| `site_private.client_errors` | `created_at` |
| `site_private.quote_loss_reasons` | `created_at` |

## Dados pessoais / sensíveis (LGPD — cuidado em logs, exports, prompts de IA)

| Tabela | Coluna |
|---|---|
| `site_private.quote_requests` | `email` |
| `site_private.quote_requests` | `phone` |
| `site_private.contact_requests` | `email` |
| `site_private.contact_requests` | `phone` |

## Colunas de dinheiro (tipo importa: numeric ✅ / float ❌)

_nenhum item encontrado_
