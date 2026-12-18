# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-18 18:15 UTC

- **functions** alterado (1): `public.get_site_shared_selection_logo(p_token uuid, p_identifier_hash text)`
- **migrations** adicionado (1): `20261218110000_logo_do_link_security_definer`

## 2026-12-18 17:11 UTC

- **functions** alterado (1): `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`

## 2026-12-18 01:24 UTC

- **functions** alterado (9): `public.can_delete_my_unverified_briefing_asset_path(p_path text)`, `public.cancel_site_notification_backlog(p_reason text)`, `public.claim_my_quote_requests()`, `public.get_site_notification_delivery_report(p_limit integer)`, `public.matches_my_briefing_asset_upload(p_path text, p_metadata jsonb)`, `public.owns_my_briefing_asset_path(p_path text)`, `public.reprocess_site_notification_deliveries(p_delivery_ids uuid[], p_reason text)`, `public.update_site_quote_status(p_request_id uuid, p_status text)`, `site_private.assert_site_operator()`
- **migrations** adicionado (1): `20261217140000_review_security_advisor_warnings`

## 2026-12-17 23:19 UTC

- Snapshot inicial.

