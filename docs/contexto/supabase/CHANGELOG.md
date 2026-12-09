# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-09 13:03 UTC

- **functions** adicionado (1): `public.lookup_site_notification_suppression(p_email_hash text)`
- **functions** alterado (6): `public.correct_my_quote_phone(p_request_id uuid, p_phone text)`, `public.get_site_notification_suppression(p_email_hash text)`, `public.withdraw_my_quote_contact_consent(p_request_id uuid)`, `public.withdraw_my_whatsapp_consent(p_request_id uuid)`, `site_private.assert_site_operator()`, `site_private.log_pii_read(p_table_name text, p_subject uuid, p_row_count integer, p_filter text, p_actor_kind text)`
- **migrations** adicionado (1): `20261209120000_add_operator_notification_suppression_lookup`

## 2026-12-08 14:08 UTC

- **functions** alterado (1): `public.create_my_briefing_asset(p_original_name text, p_mime_type text, p_size_bytes integer, p_kind text)`
- **migrations** adicionado (1): `20261203170000_relieve_briefing_asset_reservation_on_confirm`

## 2026-12-04 13:54 UTC

- Snapshot inicial.

