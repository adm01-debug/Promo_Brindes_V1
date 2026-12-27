begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(59);
-- A limpeza por prazo nasce pausada (20261226230000); aqui se prova o codigo dela ligado.
set local site.apagamento_automatico = 'on';

select has_table('site_private', 'customer_briefing_assets', 'metadados privados de arquivos existem');
select has_column('site_private', 'customer_briefing_assets', 'verified_at', 'assinatura binária possui recibo de verificação');
select has_table('site_private', 'storage_deletion_queue', 'fila de exclusão de Storage existe');
select ok((select not public and file_size_limit = 10485760
  from storage.buckets where id = 'customer-briefing-assets'), 'bucket é privado e limitado a 10 MB');
select is((select allowed_mime_types from storage.buckets where id = 'customer-briefing-assets'),
  array['image/png', 'image/jpeg', 'image/webp']::text[], 'bucket aceita somente imagens permitidas');
select ok((select c.relrowsecurity and c.relforcerowsecurity from pg_catalog.pg_class c
  where c.oid = 'site_private.customer_briefing_assets'::regclass), 'arquivos têm RLS forçada');
select ok((select c.relrowsecurity and c.relforcerowsecurity from pg_catalog.pg_class c
  where c.oid = 'site_private.storage_deletion_queue'::regclass), 'fila tem RLS forçada');
select has_trigger('site_private', 'customer_briefing_assets', 'customer_briefing_assets_require_verification_on_insert', 'inserção direta também exige arquivo verificado');
select has_trigger('site_private', 'customer_briefing_assets', 'customer_briefing_assets_log_admin_write', 'alterações administrativas de arquivo entram na auditoria');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.create_my_briefing_asset(text,text,integer,text)', 'execute'), 'titular cria metadado pelo RPC');
select ok(not pg_catalog.has_function_privilege('anon', 'public.create_my_briefing_asset(text,text,integer,text)', 'execute'), 'anônimo não cria arquivo');
select ok(not pg_catalog.has_function_privilege('service_role', 'public.create_my_briefing_asset(text,text,integer,text)', 'execute'), 'service_role não usa caminho do titular');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.list_my_briefing_assets()', 'execute'), 'titular lista seus arquivos');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.get_my_briefing_asset_verification(uuid)', 'execute'), 'titular consulta somente o próprio candidato');
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_my_briefing_asset_verification(uuid)', 'execute'), 'anônimo não consulta candidato de verificação');
select ok(not pg_catalog.has_function_privilege('site_api', 'public.confirm_site_briefing_asset_verification(uuid,text,text,integer)', 'execute'), 'API limitada não confirma mais pela função legada (D11/MG4: substituída por confirm_site_briefing_asset_sanitized)');
select ok(not pg_catalog.has_function_privilege('authenticated', 'public.confirm_site_briefing_asset_verification(uuid,text,text,integer)', 'execute'), 'cliente não confirma a própria inspeção');
select ok(pg_catalog.has_function_privilege('site_api', 'public.reject_site_briefing_asset_verification(uuid,text)', 'execute'), 'API limitada pode descartar uma reserva inválida');
select ok(not pg_catalog.has_function_privilege('authenticated', 'public.reject_site_briefing_asset_verification(uuid,text)', 'execute'), 'cliente não descarta reserva verificada pelo caminho server-side');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.owns_my_briefing_asset_path(text)', 'execute'), 'policy pode validar propriedade');
select has_function('public', 'can_delete_my_unverified_briefing_asset_path', array['text'], 'exclusão direta possui guarda de imutabilidade');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.can_delete_my_unverified_briefing_asset_path(text)', 'execute'), 'titular pode avaliar a policy de exclusão pré-verificação');
select ok(not pg_catalog.has_function_privilege('service_role', 'public.list_my_selections(boolean)', 'execute'), 'drift de grant das seleções foi removido');
select is((select count(*) from pg_catalog.pg_policy policy
  where policy.polrelid = 'storage.objects'::regclass
    and policy.polname like 'customer_briefing_assets_%'), 3::bigint, 'Storage possui policies próprias de leitura, upload e exclusão');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'authenticated', 'authenticated', 'asset-ana@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'authenticated', 'authenticated', 'asset-bia@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
create temporary table asset_a as
select public.create_my_briefing_asset(' logo/primária.png ', 'image/png', 2048, 'logo') as result;

select ok((select result ->> 'id' from asset_a) ~ '^[0-9a-f-]{36}$', 'RPC devolve identificador opaco');
select ok((select result ->> 'path' from asset_a) like 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/%', 'caminho nasce no namespace do titular');
select is(jsonb_array_length(public.list_my_briefing_assets()), 1, 'titular lista o próprio arquivo');
select is(public.get_my_briefing_asset_verification((select (result ->> 'id')::uuid from asset_a)) ->> 'verifiedAt', null, 'arquivo novo começa sem recibo');
select ok(public.owns_my_briefing_asset_path((select result ->> 'path' from asset_a)), 'titular possui o caminho exato');
select ok(public.can_delete_my_unverified_briefing_asset_path((select result ->> 'path' from asset_a)), 'titular pode limpar objeto ainda não verificado');
select throws_ok(
  $$select public.create_my_briefing_asset('referencia.pdf', 'application/pdf', 2048, 'reference')$$,
  '22023', 'invalid_briefing_asset', 'PDF não pode mais criar reserva de briefing');

do $$
begin
  for v_attempt in 1..19 loop
    perform public.get_my_briefing_asset_verification((select (result ->> 'id')::uuid from asset_a));
  end loop;
end;
$$;
select throws_ok(
  format('select public.get_my_briefing_asset_verification(%L::uuid)', (select (result ->> 'id') from asset_a)),
  'P0001', 'rate_limit_exceeded', 'consulta de verificação bloqueia abuso por conta');

set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select is(jsonb_array_length(public.list_my_briefing_assets()), 0, 'outra conta não vê o arquivo');
select ok(not public.owns_my_briefing_asset_path((select result ->> 'path' from asset_a)), 'outra conta não possui o caminho');
select throws_ok(
  format('select public.delete_my_briefing_asset(%L::uuid)', (select result ->> 'id' from asset_a)),
  'P0001', 'briefing_asset_not_deletable', 'outra conta não exclui o arquivo');

insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone,
  client_submitted_at, customer_user_id
) values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'asset-quote-0001', repeat('a', 64),
  'site-promo-brindes', 'Ana Asset', 'Empresa Asset', 'asset-ana@example.test', '(11) 99999-9999',
  now(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
);
insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone,
  client_submitted_at, customer_user_id
) values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'asset-quote-0002', repeat('b', 64),
  'site-promo-brindes', 'Ana Asset', 'Empresa Asset', 'asset-ana@example.test', '(11) 99999-9999',
  now(), 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
);

set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select throws_ok($sql$
  insert into site_private.customer_briefing_assets (
    id, customer_user_id, quote_request_id, kind, original_name, storage_path, mime_type, size_bytes
  ) values (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'reference', 'atalho.png',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/dddddddd-dddd-4ddd-8ddd-dddddddddddd.png',
    'image/png', 1024
  )
$sql$, 'P0001', 'briefing_asset_not_verified', 'inserção direta não contorna a inspeção');
select throws_ok(
  format('select public.attach_my_briefing_assets_to_quote(%L::uuid, array[%L::uuid])',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc', (select result ->> 'id' from asset_a)),
  'P0001', 'briefing_asset_not_verified', 'arquivo não inspecionado não pode entrar no briefing');

insert into storage.objects (id, bucket_id, name, owner_id, metadata)
select gen_random_uuid(), 'customer-briefing-assets', result ->> 'path',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"size":2048,"mimetype":"image/png"}'::jsonb
from asset_a;
select ok(public.confirm_site_briefing_asset_sanitized(
  (select (result ->> 'id')::uuid from asset_a),
  (select result ->> 'path' from asset_a), 'image/png', 2048
) is not null, 'API registra a inspeção somente após localizar o objeto esperado');
select ok((public.list_my_briefing_assets() #>> '{0,verifiedAt}') is not null, 'titular recebe o estado verificado');
select ok(not public.matches_my_briefing_asset_upload(
  (select result ->> 'path' from asset_a), '{"size":2048,"mimetype":"image/png"}'
), 'caminho verificado não aceita substituição com os mesmos metadados');
select ok(not public.can_delete_my_unverified_briefing_asset_path((select result ->> 'path' from asset_a)), 'objeto verificado não pode ser removido diretamente pelo titular');

create temporary table asset_rejected as
select public.create_my_briefing_asset('referencia-a-rejeitar.webp', 'image/webp', 4096, 'reference') as result;
insert into storage.objects (id, bucket_id, name, owner_id, metadata)
select gen_random_uuid(), 'customer-briefing-assets', result ->> 'path',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '{"size":4096,"mimetype":"image/webp"}'::jsonb
from asset_rejected;
select ok(public.confirm_site_briefing_asset_sanitized(
  (select (result ->> 'id')::uuid from asset_rejected),
  (select result ->> 'path' from asset_rejected), 'image/webp', 4096
) is not null, 'reserva de rejeição pode ter sido bloqueada antes da segunda leitura');
select ok(public.reject_site_briefing_asset_verification(
  (select (result ->> 'id')::uuid from asset_rejected),
  (select result ->> 'path' from asset_rejected)
), 'API remove reserva bloqueada que falhou na segunda inspeção');
select is((select count(*) from site_private.customer_briefing_assets
  where id = (select (result ->> 'id')::uuid from asset_rejected)), 0::bigint, 'metadado rejeitado não fica apontando para blob removido');
select ok(exists (select 1 from site_private.storage_deletion_queue
  where object_path = (select result ->> 'path' from asset_rejected)), 'remoção server-side enfileira blob rejeitado');
select ok(not public.reject_site_briefing_asset_verification(
  (select (result ->> 'id')::uuid from asset_rejected),
  (select result ->> 'path' from asset_rejected)
), 'rejeição é idempotente depois da primeira remoção');
select is(public.attach_my_briefing_assets_to_quote(
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  array[(select (result ->> 'id')::uuid from asset_a)]
), 1, 'titular anexa o arquivo ao próprio briefing');
select is((select quote_request_id from site_private.customer_briefing_assets
  where id = (select (result ->> 'id')::uuid from asset_a)),
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc'::uuid, 'vínculo fica persistido');
select is(public.attach_my_briefing_assets_to_quote(
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  array[(select (result ->> 'id')::uuid from asset_a)]
), 1, 'repetição após resposta perdida confirma o vínculo já persistido');
select throws_ok(
  format('select public.attach_my_briefing_assets_to_quote(%L::uuid, array[%L::uuid])',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', (select result ->> 'id' from asset_a)),
  'P0001', 'briefing_asset_attachment_conflict', 'repetição não transfere arquivo para outro briefing');
select throws_ok(
  format('select public.delete_my_briefing_asset(%L::uuid)', (select result ->> 'id' from asset_a)),
  'P0001', 'briefing_asset_not_deletable', 'arquivo anexado não some do briefing');

create temporary table asset_expired as
select public.create_my_briefing_asset('referencia.webp', 'image/webp', 4096, 'reference') as result;
select is(jsonb_array_length(public.list_my_briefing_assets()), 2, 'biblioteca mostra logo e referência');
update site_private.customer_briefing_assets set expires_at = now() - interval '1 minute'
where id = (select (result ->> 'id')::uuid from asset_expired);
select is(jsonb_array_length(public.get_briefing_asset_retention_candidates(100) -> 'objects'), 2, 'retenção encontra o arquivo expirado e a rejeição que aguarda limpeza de Storage');
-- MG4/PF-81: o teste passa a exercitar a função VIGENTE, a que o cron de
-- retenção chama (api/retention.ts:182-185). A legada perdeu o EXECUTE em
-- 20261202150000 e as duas asserções abaixo provam isso.
select is(public.finalize_site_storage_retention(
  jsonb_build_array(jsonb_build_object(
    'bucket', 'customer-briefing-assets',
    'path', (select result ->> 'path' from asset_expired)
  )), 100
), jsonb_build_object('assetsDeleted', 1, 'queueEntriesDeleted', 1),
  'finalização vigente remove a pendência e a linha da fila depois do Storage');
select ok(
  not has_function_privilege('site_api', 'public.finalize_briefing_asset_retention(text[], integer)', 'execute'),
  'MG4: site_api não pode mais executar a função legada de retenção'
);
select ok(
  not has_function_privilege('service_role', 'public.finalize_briefing_asset_retention(text[], integer)', 'execute'),
  'MG4: service_role não pode mais executar a função legada de retenção'
);
select is(jsonb_array_length(public.list_my_briefing_assets()), 1, 'arquivo vigente permanece');

insert into site_private.customer_profiles (user_id, verified_email)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'asset-ana@example.test');
update site_private.customer_profiles
set verified_email = 'titular-aaaaaaaaaaaaaaaa@erased.invalid'
where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
select is((select count(*) from site_private.customer_briefing_assets
  where customer_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0::bigint, 'apagamento do titular remove metadados');
select ok(exists (select 1 from site_private.storage_deletion_queue
  where object_path = (select result ->> 'path' from asset_a)), 'apagamento enfileira o blob para exclusão');

select * from finish();
rollback;
