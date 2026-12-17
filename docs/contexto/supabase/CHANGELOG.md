# CHANGELOG do snapshot Supabase

Diff semântico gerado a cada coleta em que algo mudou.

## 2026-12-17 20:12 UTC

- **functions** alterado (1): `public.increment_magazine_open(p_token text)`
- **lints** removido (1): `rpc_anon_executable:public.increment_magazine_open(p_token text)`
- **migrations** adicionado (1): `20261217130000_revoke_anon_increment_magazine_open`

## 2026-12-17 19:22 UTC

- **colunas** adicionado (5): `public.v_site_demand_by_sector.category`, `public.v_site_demand_by_sector.orders`, `public.v_site_demand_by_sector.sector`, `public.v_site_demand_by_sector.window_days`, `site_private.customer_magazines.open_days`
- **functions** adicionado (15): `public.delete_my_kit(p_id uuid)`, `public.delete_my_mockup(p_id uuid)`, `public.delete_my_moment(p_id uuid)`, `public.duplicate_my_kit(p_id uuid)`, `public.list_my_kits(p_include_archived boolean)`, `public.list_my_mockups()`, `public.list_my_moments()`, `public.save_my_kit(p_nome text, p_items jsonb, p_identity jsonb, p_box text, p_mensagem text)`, `public.save_my_mockup(p_sku text, p_area jsonb, p_image_asset_id uuid, p_logo_asset_id uuid, p_id uuid)`, `public.save_my_moment(p_titulo text, p_data date, p_remind_at timestamp with time zone, p_origem text)`, `public.set_my_kit_archived(p_id uuid, p_archived boolean)`, `site_private.kit_identity_is_valid(p_identity jsonb)`, `site_private.kit_items_are_valid(p_items jsonb)`, `site_private.mockup_area_is_valid(p_area jsonb)`, `site_private.moment_title_is_valid(p_titulo text)`
- **functions** alterado (4): `public.check_site_rate_limit(p_key text, p_window interval, p_limit integer)`, `public.increment_magazine_open(p_token text)`, `public.list_my_magazines(p_include_archived boolean)`, `site_private.current_titular_verified_email()`
- **grants** adicionado (3): `public.v_site_demand_by_sector:anon`, `public.v_site_demand_by_sector:authenticated`, `public.v_site_demand_by_sector:service_role`
- **migrations** adicionado (6): `20261216140000_add_account_kit_rpcs`, `20261216160000_add_customer_mockup_rpcs`, `20261216170000_add_customer_moment_rpcs`, `20261217100000_magazine_open_days_to_customer_magazines`, `20261217110000_list_my_magazines_open_days`, `20261217120000_add_v_site_demand_by_sector`
- **views** adicionado (1): `public.v_site_demand_by_sector`

## 2026-12-15 23:31 UTC

- **functions** alterado (2): `public.get_site_shared_selection(p_token uuid, p_identifier_hash text)`, `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`
- **migrations** adicionado (1): `20261216100000_return_created_at_from_shared_selection`

## 2026-12-15 17:22 UTC

- **colunas** adicionado (1): `site_private.customer_magazines.last_open_at`
- **functions** alterado (3): `public.increment_magazine_open(p_token text)`, `public.list_my_magazines(p_include_archived boolean)`, `site_private.current_titular_verified_email()`
- **migrations** adicionado (2): `20261214190000_add_last_open_at_to_customer_magazines`, `20261216130000_list_my_magazines_last_open_at`

## 2026-12-15 00:51 UTC

- **colunas** adicionado (2): `site_private.shared_selections.branding`, `site_private.shared_selections.logo_consent_at`
- **constraints** adicionado (1): `site_private.shared_selections.shared_selections_branding_shape`
- **functions** adicionado (4): `public.create_site_shared_selection(p_items jsonb, p_management_token_hash text, p_identifier_hash text, p_branding jsonb, p_logo_consent boolean)`, `public.get_site_shared_selection_logo(p_token uuid, p_identifier_hash text)`, `site_private.normalize_shared_selection_branding(p_branding jsonb, p_logo_consent boolean)`, `site_private.shared_selection_branding_is_valid(p_branding jsonb)`
- **functions** removido (1): `public.create_site_shared_selection(p_items jsonb, p_management_token_hash text, p_identifier_hash text)`
- **functions** alterado (3): `public.get_site_shared_selection(p_token uuid, p_identifier_hash text)`, `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`, `site_private.magazine_branding_is_valid(p_branding jsonb)`
- **migrations** adicionado (2): `20261214161000_add_logo_consent_to_shared_selection`, `20261214183000_add_branding_to_shared_selection`

## 2026-12-15 00:16 UTC

- **functions** alterado (3): `site_private.consume_shared_selection_action_limit(p_identifier_hash text, p_limit integer)`, `site_private.magazine_branding_is_valid(p_branding jsonb)`, `site_private.normalize_selection_references(p_items jsonb)`

## 2026-12-14 13:48 UTC

- **functions** adicionado (11): `public.delete_my_brand_kit(p_id uuid)`, `public.delete_my_magazine(p_id uuid)`, `public.duplicate_my_magazine(p_id uuid)`, `public.list_my_brand_kits()`, `public.list_my_magazines(p_include_archived boolean)`, `public.save_my_brand_kit(p_nome text, p_cores jsonb, p_logo_asset_id uuid)`, `public.save_my_magazine(p_nome text, p_modelo text, p_items jsonb, p_branding jsonb, p_selection_token text)`, `public.set_my_magazine_archived(p_id uuid, p_archived boolean)`, `site_private.brand_kit_colors_are_valid(p_cores jsonb)`, `site_private.magazine_branding_is_valid(p_branding jsonb)`, `site_private.magazine_items_are_valid(p_items jsonb)`
- **functions** alterado (3): `public.check_site_rate_limit(p_key text, p_window interval, p_limit integer)`, `public.revoke_my_brand_kit_consent()`, `site_private.current_titular_verified_email()`
- **migrations** adicionado (2): `20261214033000_add_brand_kit_account_rpcs`, `20261214070000_add_account_magazine_rpcs`

## 2026-12-12 19:31 UTC

- **colunas** adicionado (51): `site_private.customer_brand_kits.consent_at`, `site_private.customer_brand_kits.cores`, `site_private.customer_brand_kits.created_at`, `site_private.customer_brand_kits.id`, `site_private.customer_brand_kits.logo_asset_id`, `site_private.customer_brand_kits.nome`, `site_private.customer_brand_kits.owner_id`, `site_private.customer_brand_kits.updated_at`, `site_private.customer_kits.archived`, `site_private.customer_kits.box`, `site_private.customer_kits.created_at`, `site_private.customer_kits.id`, `site_private.customer_kits.identity`, `site_private.customer_kits.items`, `site_private.customer_kits.mensagem`, `site_private.customer_kits.nome`, `site_private.customer_kits.owner_id`, `site_private.customer_kits.updated_at`, `site_private.customer_magazines.archived`, `site_private.customer_magazines.branding`, `site_private.customer_magazines.created_at`, `site_private.customer_magazines.id`, `site_private.customer_magazines.items_snapshot`, `site_private.customer_magazines.modelo`, `site_private.customer_magazines.nome`, `site_private.customer_magazines.open_count`, `site_private.customer_magazines.owner_id`, `site_private.customer_magazines.selection_token`, `site_private.customer_magazines.updated_at`, `site_private.customer_mockups.area`, `site_private.customer_mockups.created_at`, `site_private.customer_mockups.id`, `site_private.customer_mockups.image_asset_id`, `site_private.customer_mockups.logo_asset_id`, `site_private.customer_mockups.owner_id`, `site_private.customer_mockups.sku`, `site_private.customer_moments.created_at`, `site_private.customer_moments.data`, `site_private.customer_moments.id`, `site_private.customer_moments.origem` … (+11)
- **constraints** adicionado (35): `site_private.customer_brand_kits.customer_brand_kits_cores_check`, `site_private.customer_brand_kits.customer_brand_kits_logo_asset_id_fkey`, `site_private.customer_brand_kits.customer_brand_kits_nome_check`, `site_private.customer_brand_kits.customer_brand_kits_owner_id_fkey`, `site_private.customer_brand_kits.customer_brand_kits_pkey`, `site_private.customer_kits.customer_kits_box_check`, `site_private.customer_kits.customer_kits_identity_check`, `site_private.customer_kits.customer_kits_items_check`, `site_private.customer_kits.customer_kits_mensagem_check`, `site_private.customer_kits.customer_kits_nome_check`, `site_private.customer_kits.customer_kits_owner_id_fkey`, `site_private.customer_kits.customer_kits_pkey`, `site_private.customer_magazines.customer_magazines_branding_check`, `site_private.customer_magazines.customer_magazines_items_snapshot_check`, `site_private.customer_magazines.customer_magazines_modelo_check`, `site_private.customer_magazines.customer_magazines_nome_check`, `site_private.customer_magazines.customer_magazines_open_count_check`, `site_private.customer_magazines.customer_magazines_owner_id_fkey`, `site_private.customer_magazines.customer_magazines_pkey`, `site_private.customer_magazines.customer_magazines_selection_token_check`, `site_private.customer_mockups.customer_mockups_area_check`, `site_private.customer_mockups.customer_mockups_image_asset_id_fkey`, `site_private.customer_mockups.customer_mockups_logo_asset_id_fkey`, `site_private.customer_mockups.customer_mockups_owner_id_fkey`, `site_private.customer_mockups.customer_mockups_pkey`, `site_private.customer_mockups.customer_mockups_sku_check`, `site_private.customer_moments.customer_moments_origem_check`, `site_private.customer_moments.customer_moments_owner_id_fkey`, `site_private.customer_moments.customer_moments_pkey`, `site_private.customer_moments.customer_moments_titulo_check`, `site_private.privacy_notice_versions.privacy_notice_versions_pkey`, `site_private.privacy_notice_versions.privacy_notice_versions_version_check`, `site_private.site_rate_limits.site_rate_limits_key_check`, `site_private.site_rate_limits.site_rate_limits_pkey`, `site_private.site_rate_limits.site_rate_limits_used_check`
- **constraints** alterado (1): `site_private.storage_deletion_queue.storage_deletion_queue_bucket_check`
- **functions** adicionado (3): `public.check_site_rate_limit(p_key text, p_window interval, p_limit integer)`, `public.increment_magazine_open(p_token text)`, `public.revoke_my_brand_kit_consent()`
- **functions** alterado (11): `public.confirm_site_briefing_asset_verification(p_id uuid, p_storage_path text, p_mime_type text, p_size_bytes integer)`, `public.create_site_contact_request(p_payload jsonb, p_request_meta jsonb)`, `public.create_site_quote_request(p_payload jsonb, p_request_meta jsonb)`, `public.erase_customer_data(p_email text, p_user_id uuid)`, `public.export_my_data()`, `site_private.cancel_ineligible_notification_backlog(p_request_kind text, p_request_id uuid, p_actor_label text, p_reason text, p_max_age interval)`, `site_private.consume_rate_limit(p_request_kind text, p_identifier_hash text, p_limit integer, p_window interval)`, `site_private.current_titular_verified_email()`, `site_private.erase_titular_request_metadata(p_metadata jsonb)`, `site_private.log_pii_read(p_table_name text, p_subject uuid, p_row_count integer, p_filter text, p_actor_kind text)`, `site_private.normalize_email(p_email text)`
- **grants** adicionado (8): `site_private.customer_brand_kits:service_role`, `site_private.customer_kits:service_role`, `site_private.customer_magazines:service_role`, `site_private.customer_mockups:service_role`, `site_private.customer_moments:service_role`, `site_private.privacy_notice_versions:service_role`, `site_private.privacy_notice_versions:site_api`, `site_private.site_rate_limits:service_role`
- **indexes** adicionado (16): `site_private.customer_brand_kits_owner_idx`, `site_private.customer_brand_kits_pkey`, `site_private.customer_kits_owner_active_idx`, `site_private.customer_kits_owner_archived_idx`, `site_private.customer_kits_pkey`, `site_private.customer_magazines_owner_active_idx`, `site_private.customer_magazines_pkey`, `site_private.customer_magazines_token_idx`, `site_private.customer_mockups_owner_idx`, `site_private.customer_mockups_pkey`, `site_private.customer_mockups_sku_idx`, `site_private.customer_moments_owner_date_idx`, `site_private.customer_moments_pkey`, `site_private.privacy_notice_versions_pkey`, `site_private.site_rate_limits_pkey`, `site_private.site_rate_limits_window_idx`
- **lints** adicionado (4): `fk_without_index:site_private.customer_brand_kits.customer_brand_kits_logo_asset_id_fkey`, `fk_without_index:site_private.customer_mockups.customer_mockups_image_asset_id_fkey`, `fk_without_index:site_private.customer_mockups.customer_mockups_logo_asset_id_fkey`, `rpc_anon_executable:public.increment_magazine_open(p_token text)`
- **migrations** adicionado (5): `20261209180000_add_privacy_notice_versions`, `20261209190000_add_retention_table_comments`, `20261210120000_revoke_legacy_briefing_asset_verification`, `20261212000000_add_brand_studio_tables`, `20261212150000_bump_privacy_notice_brand_studio`
- **tabelas** adicionado (7): `site_private.customer_brand_kits`, `site_private.customer_kits`, `site_private.customer_magazines`, `site_private.customer_mockups`, `site_private.customer_moments`, `site_private.privacy_notice_versions`, `site_private.site_rate_limits`
- **tabelas** alterado (9): `site_private.commercial_audit_log`, `site_private.consent_receipts`, `site_private.contact_requests`, `site_private.customer_profiles`, `site_private.proposal_documents`, `site_private.quote_adjustment_requests`, `site_private.quote_request_events`, `site_private.quote_requests`, `site_private.shared_selections`

## 2026-12-09 13:03 UTC

- **functions** adicionado (1): `public.lookup_site_notification_suppression(p_email_hash text)`
- **functions** alterado (6): `public.correct_my_quote_phone(p_request_id uuid, p_phone text)`, `public.get_site_notification_suppression(p_email_hash text)`, `public.withdraw_my_quote_contact_consent(p_request_id uuid)`, `public.withdraw_my_whatsapp_consent(p_request_id uuid)`, `site_private.assert_site_operator()`, `site_private.log_pii_read(p_table_name text, p_subject uuid, p_row_count integer, p_filter text, p_actor_kind text)`
- **migrations** adicionado (1): `20261209120000_add_operator_notification_suppression_lookup`

## 2026-12-08 14:08 UTC

- **functions** alterado (1): `public.create_my_briefing_asset(p_original_name text, p_mime_type text, p_size_bytes integer, p_kind text)`
- **migrations** adicionado (1): `20261203170000_relieve_briefing_asset_reservation_on_confirm`

## 2026-12-04 13:54 UTC

- Snapshot inicial.

