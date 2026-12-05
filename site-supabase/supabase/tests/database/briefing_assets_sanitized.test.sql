-- D11 / PF-35: confirmação do anexo depois da remoção de metadados no servidor.
--
-- Arquivo separado de briefing_assets.test.sql de propósito: aquele cobre o
-- ciclo do titular (criar, listar, excluir) e já é longo; aqui o foco é só o
-- contrato da função nova de confirmação, que é o que destrava a limpeza.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(12);

select has_function(
  'public', 'confirm_site_briefing_asset_sanitized',
  array['uuid', 'text', 'text', 'integer'],
  'confirmação do anexo saneado existe com a assinatura do contrato');
select ok(
  pg_catalog.has_function_privilege('site_api', 'public.confirm_site_briefing_asset_sanitized(uuid,text,text,integer)', 'execute'),
  'API limitada confirma o anexo saneado');
select ok(
  pg_catalog.has_function_privilege('service_role', 'public.confirm_site_briefing_asset_sanitized(uuid,text,text,integer)', 'execute'),
  'service_role confirma o anexo saneado');
select ok(
  not pg_catalog.has_function_privilege('authenticated', 'public.confirm_site_briefing_asset_sanitized(uuid,text,text,integer)', 'execute'),
  'cliente não confirma o próprio anexo: a limpeza é server-side');
select ok(
  not pg_catalog.has_function_privilege('anon', 'public.confirm_site_briefing_asset_sanitized(uuid,text,text,integer)', 'execute'),
  'anônimo não confirma anexo');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'authenticated', 'authenticated', 'anexo-d11@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);

set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
-- 2048 bytes é o tamanho RESERVADO no upload, antes da limpeza.
create temporary table anexo as
select public.create_my_briefing_asset('foto-com-gps.jpg', 'image/jpeg', 2048, 'reference') as result;
reset request.jwt.claims;

-- O objeto no Storage já é o arquivo LIMPO: 1500 bytes, menor que o reservado.
insert into storage.objects (bucket_id, name, owner, metadata)
select 'customer-briefing-assets', (select result ->> 'path' from anexo),
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  jsonb_build_object('mimetype', 'image/jpeg', 'size', 1500);

-- Tamanho maior que o reservado é recusado: a limpeza remove bytes, nunca
-- acrescenta, então isso só pode ser chamador errado.
select throws_ok(
  format('select public.confirm_site_briefing_asset_sanitized(%L::uuid, %L, %L, %s)',
    (select result ->> 'id' from anexo), (select result ->> 'path' from anexo), 'image/jpeg', 4096),
  'P0001', 'briefing_asset_verification_conflict',
  'tamanho acima do reservado no upload é recusado');

select throws_ok(
  format('select public.confirm_site_briefing_asset_sanitized(%L::uuid, %L, %L, 0)',
    (select result ->> 'id' from anexo), (select result ->> 'path' from anexo), 'image/jpeg'),
  '22023', 'invalid_briefing_asset_verification',
  'tamanho zero é entrada inválida, não conflito');

-- Tamanho que não bate com o objeto no Storage é recusado: é o que pega
-- regravação que falhou no meio.
select throws_ok(
  format('select public.confirm_site_briefing_asset_sanitized(%L::uuid, %L, %L, 1200)',
    (select result ->> 'id' from anexo), (select result ->> 'path' from anexo), 'image/jpeg'),
  'P0001', 'briefing_asset_verification_conflict',
  'tamanho diferente do que está no Storage é recusado');

select ok(
  public.confirm_site_briefing_asset_sanitized(
    (select (result ->> 'id')::uuid from anexo),
    (select result ->> 'path' from anexo),
    'image/jpeg', 1500) is not null,
  'tamanho do arquivo limpo, igual ao do Storage, confirma');

select is(
  (select size_bytes from site_private.customer_briefing_assets
   where id = (select (result ->> 'id')::uuid from anexo)),
  1500,
  'o tamanho registrado passa a ser o do arquivo limpo, não o reservado');

select ok(
  (select verified_at is not null from site_private.customer_briefing_assets
   where id = (select (result ->> 'id')::uuid from anexo)),
  'o anexo fica verificado na mesma transação que atualizou o tamanho');

-- Idempotência: a segunda chamada não falha nem move o recibo. O fluxo do
-- servidor pode repetir a confirmação depois de uma falha de rede.
select is(
  public.confirm_site_briefing_asset_sanitized(
    (select (result ->> 'id')::uuid from anexo),
    (select result ->> 'path' from anexo),
    'image/jpeg', 1500),
  (select verified_at from site_private.customer_briefing_assets
   where id = (select (result ->> 'id')::uuid from anexo)),
  'segunda confirmação devolve o mesmo recibo, sem reabrir o anexo');

select * from finish();
rollback;
