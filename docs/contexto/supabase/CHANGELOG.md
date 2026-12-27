# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-27 23:10 UTC

- **migrations** adicionado (1): `20261227050000_bump_privacy_notice_guarda_dos_dados`

## 2026-12-27 20:00 UTC

- **functions** adicionado (3): `public.eventos_cuidar()`, `site_private.apagamento_automatico_ligado()`, `site_private.lead_captado_removido()`
- **functions** alterado (10): `public.get_briefing_asset_retention_candidates(p_batch_size integer)`, `public.purge_archived_customer_selections(p_batch_size integer)`, `public.purge_site_admin_audit_logs(p_retention_days integer, p_batch_size integer)`, `public.purge_site_notification_provider_events(p_retention_days integer, p_batch_size integer)`, `public.purge_site_pii_read_audit_log(p_retention_days integer, p_batch_size integer)`, `site_private.finalize_expired_site_data(p_quote_ids uuid[], p_storage_paths text[], p_batch_size integer)`, `site_private.get_expired_site_data_candidates(p_batch_size integer)`, `site_private.lead_captado_pode_sair(p_lead uuid)`, `site_private.lead_captado_republicar(p_limite integer)`, `site_private.segurar_lead_captado(p_lead uuid, p_motivo text)`
- **migrations** adicionado (2): `20261226230000_pausar_apagamento_automatico`, `20261227030000_fila_de_avisos_cuidada`
- **triggers** adicionado (2): `site_private.contact_requests.contact_requests_lead_removido`, `site_private.quote_requests.quote_requests_lead_removido`

## 2026-12-27 14:17 UTC

- Snapshot inicial.

