-- Regra do dono: nada e apagado por rotina. A rotina diaria roda e nao apaga.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(12);

select is(site_private.apagamento_automatico_ligado(), false, 'a limpeza por prazo nasce desligada');

insert into site_private.quote_requests (id, client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at, retention_until)
values ('aaaa0000-0000-4000-8000-000000000001', 'pausa-pedido-1', repeat('a', 64), 'site-promo-brindes', 'Ana', 'Empresa', 'ana@example.test', '11955550001', now(), now() - interval '1 day');
insert into site_private.contact_requests (client_request_id, request_hash, source, contact_name, email, client_submitted_at, retention_until)
values ('pausa-contato-1', repeat('b', 64), 'site-promo-brindes-contact', 'Beto', 'beto@example.test', now(), now() - interval '1 day');
insert into site_private.shared_selections (token, management_token_hash, items, created_at, expires_at)
values ('11111111-1111-4111-8111-111111111111', repeat('a', 64), '[{"id":"77777777-7777-4777-8777-777777777777","q":100}]', now() - interval '31 days', now() - interval '1 day');
insert into site_private.rate_limit_buckets (request_kind, identifier_hash, window_started_at, request_count, updated_at)
values ('quote', repeat('c', 64), now() - interval '40 days', 1, now() - interval '40 days');
insert into site_private.admin_ddl_log (command_tag, performed_by, occurred_at) values ('ALTER TABLE', 'ensaio', now() - interval '500 days');
insert into site_private.storage_deletion_queue (bucket, object_path) values ('customer-briefing-assets', 'pessoa/arquivo-que-ela-apagou.png');

-- A mesma sequencia de api/retention.ts.
select is(public.get_site_data_retention_candidates(100), '{"quoteIds": [], "storagePaths": []}'::jsonb, 'nenhum pedido entra na lista de apagar');
select is(
  (select sum(value::int) from jsonb_each_text(public.finalize_site_data_retention(array['aaaa0000-0000-4000-8000-000000000001']::uuid[], '{}', 100))),
  0::bigint, 'mesmo com o id na mao, a rotina nao apaga'
);
select is(public.purge_archived_customer_selections(100), 0, 'selecao arquivada fica');
select is(public.purge_site_admin_audit_logs(400, 1000), '{"ddlDeleted": 0, "writesDeleted": 0}'::jsonb, 'trilha administrativa fica');
select is(public.purge_site_pii_read_audit_log(400, 1000), '{"readsDeleted": 0}'::jsonb, 'trilha de leitura fica');
select is(public.purge_site_notification_provider_events(180, 500), '{"orphanEventsDeleted": 0}'::jsonb, 'evento de provedor fica');

select ok(exists (select 1 from site_private.quote_requests where client_request_id = 'pausa-pedido-1'), 'o pedido vencido continua guardado');
select ok(exists (select 1 from site_private.contact_requests where client_request_id = 'pausa-contato-1'), 'o contato vencido continua guardado');
select ok(
  exists (select 1 from site_private.shared_selections where token = '11111111-1111-4111-8111-111111111111')
  and exists (select 1 from site_private.rate_limit_buckets where identifier_hash = repeat('c', 64)),
  'link vencido e contador antigo continuam guardados'
);
select ok(
  not exists (select 1 from public.get_site_shared_selection('11111111-1111-4111-8111-111111111111', repeat('d', 64)) r where r is not null and r::text <> ''),
  'link vencido continua sem abrir, mesmo guardado'
);
select is(
  public.get_briefing_asset_retention_candidates(100) #>> '{objects,0,path}', 'pessoa/arquivo-que-ela-apagou.png',
  'o arquivo que a propria pessoa mandou apagar continua saindo'
);

select * from finish();
rollback;
