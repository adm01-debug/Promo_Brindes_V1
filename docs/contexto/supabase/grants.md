# Grants


Roles da API: `anon` (sem login), `authenticated` (logado), `service_role` (bypass RLS). Grants de sistema (postgres, supabase_*) omitidos.

## Tabelas e views

| objeto | role | privilégios |
|---|---|---|
| public.contratos_produzidos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_destinos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_fila_motivos | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_fila_saude | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox_erros | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_inbox_sem_tratador | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_publicacao_falha | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_rota_entrada | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.evento_rota_saude | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.outbox | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.outbox_entregas | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| public.v_site_demand_by_sector | anon | SELECT |
| public.v_site_demand_by_sector | authenticated | SELECT |
| public.v_site_demand_by_sector | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| site_private.admin_audit_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.admin_ddl_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.approval_events | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.client_errors | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.client_errors | site_api | INSERT, SELECT |
| site_private.commercial_audit_log | service_role | INSERT, SELECT |
| site_private.commercial_operators | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.consent_receipts | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.consent_receipts | site_api | INSERT, SELECT |
| site_private.contact_requests | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.contact_requests | site_api | DELETE, INSERT, SELECT |
| site_private.cron_heartbeats | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.cron_heartbeats | site_api | SELECT |
| site_private.customer_brand_kits | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_kits | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_magazines | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_mockups | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_moments | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_occasion_favorites | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_profiles | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.customer_selections | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.erased_customer_identities | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.notification_deliveries | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.notification_deliveries | site_api | DELETE, INSERT, SELECT, UPDATE |
| site_private.notification_provider_events | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.notification_provider_events | site_api | INSERT, SELECT |
| site_private.pii_read_audit_log | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.privacy_notice_versions | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.privacy_notice_versions | site_api | SELECT |
| site_private.proposal_documents | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.proposal_documents | site_api | DELETE, SELECT |
| site_private.quote_adjustment_requests | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.quote_adjustment_requests | site_api | SELECT |
| site_private.quote_items | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.quote_items | site_api | INSERT, SELECT |
| site_private.quote_loss_reasons | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.quote_request_events | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.quote_request_events | site_api | INSERT, SELECT |
| site_private.quote_requests | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.quote_requests | site_api | DELETE, INSERT, SELECT |
| site_private.rate_limit_buckets | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.rate_limit_buckets | site_api | DELETE, INSERT, SELECT, UPDATE |
| site_private.shared_selection_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.shared_selection_rate_limits | site_api | DELETE, INSERT, SELECT, UPDATE |
| site_private.shared_selections | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.shared_selections | site_api | DELETE, INSERT, SELECT, UPDATE |
| site_private.site_rate_limits | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.status_transitions | service_role | DELETE, INSERT, SELECT, UPDATE |
| site_private.status_transitions | site_api | SELECT |
| site_private.subject_right_requests | service_role | DELETE, INSERT, SELECT, UPDATE |
| storage.bucket_lifecycle_states | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_analytics | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.buckets_analytics | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.buckets_vectors | anon | SELECT |
| storage.buckets_vectors | authenticated | SELECT |
| storage.buckets_vectors | service_role | SELECT |
| storage.lifecycle_abandoned_artifacts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.objects | anon | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | authenticated | DELETE, INSERT, SELECT, UPDATE |
| storage.objects | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads | anon | SELECT |
| storage.s3_multipart_uploads | authenticated | SELECT |
| storage.s3_multipart_uploads | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.s3_multipart_uploads_parts | anon | SELECT |
| storage.s3_multipart_uploads_parts | authenticated | SELECT |
| storage.s3_multipart_uploads_parts | service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| storage.vector_indexes | anon | SELECT |
| storage.vector_indexes | authenticated | SELECT |
| storage.vector_indexes | service_role | SELECT |


## Colunas (grants parciais)

_nenhum_


## Sequences (roles da API)

| sequence | role | privilégios |
|---|---|---|
| public.evento_publicacao_falha_id_seq | service_role | USAGE, SELECT, UPDATE |
| site_private.quote_protocol_seq | service_role | USAGE |


## Default privileges (aplicam-se a objetos NOVOS)

| schema | owner | tipo | ACL |
|---|---|---|---|
| (global) | postgres | functions | postgres=X/postgres |
| auth | supabase_auth_admin | functions | postgres=X/supabase_auth_admin, dashboard_user=X/supabase_auth_admin |
| auth | supabase_auth_admin | sequences | postgres=rwU/supabase_auth_admin, dashboard_user=rwU/supabase_auth_admin |
| auth | supabase_auth_admin | tables | postgres=arwdDxtm/supabase_auth_admin, dashboard_user=arwdDxtm/supabase_auth_admin |
| extensions | supabase_admin | functions | postgres=X*/supabase_admin |
| extensions | supabase_admin | sequences | postgres=r*w*U*/supabase_admin |
| extensions | supabase_admin | tables | postgres=a*r*w*d*D*x*t*m*/supabase_admin |
| graphql | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| graphql_public | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| graphql_public | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| graphql_public | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| public | postgres | functions | postgres=X/postgres, service_role=X/postgres |
| public | postgres | sequences | postgres=rwU/postgres, service_role=rwU/postgres |
| public | postgres | tables | postgres=arwdDxtm/postgres, service_role=arwdDxtm/postgres |
| public | supabase_admin | functions | postgres=X/supabase_admin, anon=X/supabase_admin, authenticated=X/supabase_admin, service_role=X/supabase_admin |
| public | supabase_admin | sequences | postgres=rwU/supabase_admin, anon=rwU/supabase_admin, authenticated=rwU/supabase_admin, service_role=rwU/supabase_admin |
| public | supabase_admin | tables | postgres=arwdDxtm/supabase_admin, anon=arwdDxtm/supabase_admin, authenticated=arwdDxtm/supabase_admin, service_role=arwdDxtm/supabase_admin |
| realtime | supabase_admin | functions | postgres=X/supabase_admin, dashboard_user=X/supabase_admin |
| realtime | supabase_admin | sequences | postgres=rwU/supabase_admin, dashboard_user=rwU/supabase_admin |
| realtime | supabase_admin | tables | postgres=a*r*wdDxtm/supabase_admin, dashboard_user=arwdDxtm/supabase_admin |
| site_private | postgres | tables | service_role=arwd/postgres |
| storage | postgres | functions | postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres |
| storage | postgres | sequences | postgres=rwU/postgres, anon=rwU/postgres, authenticated=rwU/postgres, service_role=rwU/postgres |
| storage | postgres | tables | postgres=arwdDxtm/postgres, anon=arwdDxtm/postgres, authenticated=arwdDxtm/postgres, service_role=arwdDxtm/postgres |
