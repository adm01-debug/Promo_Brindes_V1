# Lints de segurança e performance

Verificações objetivas feitas no catálogo. Um agente deve ler isto antes de propor mudanças em RLS, functions ou índices.

| severidade | código | objeto | detalhe |
|---|---|---|---|
| MÉDIA | rls_no_policies | public.contratos_produzidos | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.evento_destinos | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.evento_inbox | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.evento_inbox_erros | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.evento_publicacao_falha | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.outbox | RLS ligado sem policies: inacessível via API (só service_role). |
| MÉDIA | rls_no_policies | public.outbox_entregas | RLS ligado sem policies: inacessível via API (só service_role). |
| BAIXA | fk_without_index | site_private.customer_brand_kits.customer_brand_kits_logo_asset_id_fkey | FK sem índice nas colunas ['logo_asset_id']: joins e DELETE/UPDATE na tabela pai ficam lentos. |
| BAIXA | fk_without_index | site_private.customer_mockups.customer_mockups_image_asset_id_fkey | FK sem índice nas colunas ['image_asset_id']: joins e DELETE/UPDATE na tabela pai ficam lentos. |
| BAIXA | fk_without_index | site_private.customer_mockups.customer_mockups_logo_asset_id_fkey | FK sem índice nas colunas ['logo_asset_id']: joins e DELETE/UPDATE na tabela pai ficam lentos. |
| BAIXA | policy_auth_fn_not_wrapped | storage.objects.customer_briefing_assets_delete_own | Policy chama auth.uid()/jwt() sem `(select ...)`: é reavaliada por linha; envolva em subselect. |
| BAIXA | policy_auth_fn_not_wrapped | storage.objects.customer_briefing_assets_insert_own | Policy chama auth.uid()/jwt() sem `(select ...)`: é reavaliada por linha; envolva em subselect. |
