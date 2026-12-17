begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(53);

-- Tabelas existem
select has_table('site_private', 'customer_brand_kits', 'customer_brand_kits existe');
select has_table('site_private', 'customer_kits', 'customer_kits existe');
select has_table('site_private', 'customer_magazines', 'customer_magazines existe');
select has_table('site_private', 'customer_mockups', 'customer_mockups existe');
select has_table('site_private', 'site_rate_limits', 'site_rate_limits existe');
select has_table('site_private', 'customer_moments', 'customer_moments existe');

-- RLS habilitada e forcada
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'customer_brand_kits'),
  'RLS forcada em customer_brand_kits');
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'customer_kits'),
  'RLS forcada em customer_kits');
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'customer_magazines'),
  'RLS forcada em customer_magazines');
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'site_rate_limits'),
  'RLS forcada em site_rate_limits');
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'customer_mockups'),
  'RLS forcada em customer_mockups');
select ok((select c.relrowsecurity and c.relforcerowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'site_private' and c.relname = 'customer_moments'),
  'RLS forcada em customer_moments');

-- authenticated nao tem acesso direto
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_brand_kits', 'select'),
  'authenticated nao acessa customer_brand_kits diretamente');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_kits', 'select'),
  'authenticated nao acessa customer_kits diretamente');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_magazines', 'select'),
  'authenticated nao acessa customer_magazines diretamente');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_mockups', 'select'),
  'authenticated nao acessa customer_mockups diretamente');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.site_rate_limits', 'select'),
  'authenticated nao acessa site_rate_limits diretamente');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_moments', 'select'),
  'authenticated nao acessa customer_moments diretamente');

-- RPCs existem com as assinaturas corretas
select has_function('public', 'check_site_rate_limit', array['text','interval','integer'],
  'check_site_rate_limit(text,interval,int) existe');
select has_function('public', 'increment_magazine_open', array['text'],
  'increment_magazine_open(text) existe');

select has_function('public', 'revoke_my_brand_kit_consent', array[]::text[],
  'revoke_my_brand_kit_consent() existe');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.revoke_my_brand_kit_consent()', 'execute'),
  'authenticated revoga o consentimento do estudio');
select ok(not pg_catalog.has_function_privilege('anon', 'public.revoke_my_brand_kit_consent()', 'execute'),
  'anon nao revoga consentimento');

-- Permissoes das RPCs: service_role pode; authenticated nao pode (exceto increment_magazine_open)
select ok(pg_catalog.has_function_privilege('service_role',
  'public.check_site_rate_limit(text,interval,integer)', 'execute'),
  'service_role pode chamar check_site_rate_limit');
select ok(not pg_catalog.has_function_privilege('authenticated',
  'public.check_site_rate_limit(text,interval,integer)', 'execute'),
  'authenticated nao pode chamar check_site_rate_limit');
-- Issue #703: a abertura e gravada pelo servidor (service_role), nunca pelo navegador.
select ok(not pg_catalog.has_function_privilege('anon',
  'public.increment_magazine_open(text)', 'execute'),
  'anon nao chama increment_magazine_open');
select ok(not pg_catalog.has_function_privilege('authenticated',
  'public.increment_magazine_open(text)', 'execute'),
  'authenticated nao chama increment_magazine_open');
select ok(pg_catalog.has_function_privilege('service_role',
  'public.increment_magazine_open(text)', 'execute'),
  'service_role grava a abertura da revista');

-- Constraint do storage_deletion_queue ampliada para customer-brand-assets
select ok(exists(
  select 1 from pg_catalog.pg_constraint c
  join pg_catalog.pg_class t on t.oid = c.conrelid
  join pg_catalog.pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'site_private' and t.relname = 'storage_deletion_queue'
    and c.conname = 'storage_deletion_queue_bucket_check'
    and pg_catalog.pg_get_constraintdef(c.oid) like '%customer-brand-assets%'
), 'constraint do bucket inclui customer-brand-assets');

-- Teste funcional: check_site_rate_limit janela deslizante
set local role service_role;

select is(
  public.check_site_rate_limit('test:rl-001', interval '1 hour', 3),
  true, 'primeira chamada dentro do limite retorna true (usado=1)');
select is(
  public.check_site_rate_limit('test:rl-001', interval '1 hour', 3),
  true, 'segunda chamada retorna true (usado=2)');
select is(
  public.check_site_rate_limit('test:rl-001', interval '1 hour', 3),
  true, 'terceira chamada retorna true (usado=3)');
select is(
  public.check_site_rate_limit('test:rl-001', interval '1 hour', 3),
  false, 'quarta chamada supera o limite retorna false');

-- Janela expirada reinicia o contador
update site_private.site_rate_limits
  set window_start = now() - interval '2 hours'
  where key = 'test:rl-001';
select is(
  public.check_site_rate_limit('test:rl-001', interval '1 hour', 3),
  true, 'janela expirada reinicia contador — primeira chamada retorna true');

-- Validacao de parametros invalidos
select throws_ok(
  $$ select public.check_site_rate_limit('', interval '1 hour', 3) $$,
  '22023', 'invalid_rate_limit_key', 'chave vazia levanta erro');
select throws_ok(
  $$ select public.check_site_rate_limit('k', interval '1 hour', 0) $$,
  '22023', 'invalid_rate_limit_params', 'limite zero levanta erro');

-- Teste funcional: increment_magazine_open
reset role;
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'authenticated', 'authenticated', 'mag-test@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

insert into site_private.customer_magazines (owner_id, nome, modelo, selection_token, open_count)
values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'Revista Natal 2026', 'classic', 'magazine-open-' || repeat('7', 8), 0
);

select is((select open_count from site_private.customer_magazines where selection_token = 'magazine-open-' || repeat('7', 8)), 0, 'open_count inicial e 0');
select public.increment_magazine_open('magazine-open-' || repeat('7', 8));
select is((select open_count from site_private.customer_magazines where selection_token = 'magazine-open-' || repeat('7', 8)), 1, 'open_count incrementado para 1');
select public.increment_magazine_open('magazine-open-' || repeat('7', 8));
select is((select open_count from site_private.customer_magazines where selection_token = 'magazine-open-' || repeat('7', 8)), 2, 'open_count incrementado para 2');

-- Token invalido nao levanta erro (apenas nao atualiza)
select throws_ok(
  $$ select public.increment_magazine_open('tok-curto') $$,
  '22023', 'invalid_magazine_token', 'token muito curto levanta erro');

-- Erasure cobre tabelas do estudio
insert into site_private.customer_profiles (user_id, verified_email)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'mag-test@example.test');

insert into site_private.customer_kits (owner_id, nome, mensagem)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Kit Boas Festas', 'Com carinho');

insert into site_private.customer_moments (owner_id, titulo, data)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Natal', '2026-12-25');

insert into site_private.customer_brand_kits (owner_id, nome)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Marca ACME');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'authenticated', 'authenticated', 'outro-titular@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

insert into site_private.customer_kits (owner_id, nome)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Kit de outro titular');

-- Exportacao do titular inclui o estudio (Z-253)
set local request.jwt.claims = '{"sub":"cccccccc-cccc-4ccc-8ccc-cccccccccccc","role":"authenticated"}';

select is(public.export_my_data() #>> '{brandStudio,kits,0,nome}', 'Kit Boas Festas',
  'export devolve os kits do proprio titular');
select is(jsonb_array_length(public.export_my_data() #> '{brandStudio,kits}'), 1,
  'export nao vaza kit de outro titular');
select is(jsonb_array_length(public.export_my_data() #> '{brandStudio,brandKits}'), 1,
  'export devolve a marca do titular');
select is(jsonb_array_length(public.export_my_data() #> '{brandStudio,magazines}'), 1,
  'export devolve a revista do titular');
select is(jsonb_array_length(public.export_my_data() #> '{brandStudio,moments}'), 1,
  'export devolve as datas do titular');


insert into site_private.customer_briefing_assets (
  id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'logo', 'logo-acme.png',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc/logo-acme-2026.png',
  'image/png', 2048
);

update site_private.customer_brand_kits
  set logo_asset_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', consent_at = now()
  where owner_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

insert into site_private.customer_mockups (owner_id, sku, logo_asset_id)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'GB-001', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee');

select is((public.revoke_my_brand_kit_consent() ->> 'brandKitsDeleted')::integer, 1,
  'revogacao apaga o kit de marca do titular');
select is((public.revoke_my_brand_kit_consent() ->> 'mockupsDeleted')::integer, 0,
  'segunda revogacao nao encontra mockup (idempotente)');
select ok(
  exists (
    select 1 from site_private.storage_deletion_queue
    where object_path = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc/logo-acme-2026.png'
  ),
  'revogacao enfileira a logo do estudio para apagar do bucket');

reset request.jwt.claims;

insert into site_private.site_rate_limits (key, used)
values ('ideas:cccccccc-cccc-4ccc-8ccc-cccccccccccc', 5);

insert into site_private.customer_briefing_assets (
  id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values (
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  'logo', 'logo-natal.png',
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc/logo-natal-2026.png',
  'image/png', 2048
);

insert into site_private.customer_brand_kits (owner_id, nome, logo_asset_id)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Marca Natal', 'ffffffff-ffff-4fff-8fff-ffffffffffff');

select ok(
  (public.erase_customer_data('mag-test@example.test') ->> 'studioRowsDeleted')::integer >= 2,
  'erase_customer_data remove revista e momento do estudio');

select is((select count(*) from site_private.customer_magazines where owner_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 0::bigint,
  'erase removeu revistas do titular');
select is((select count(*) from site_private.customer_moments where owner_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 0::bigint,
  'erase removeu momentos do titular');
select is((select count(*) from site_private.site_rate_limits where key like '%:cccccccc-cccc-4ccc-8ccc-cccccccccccc'), 0::bigint,
  'erase removeu rate limits do titular');

select ok(
  exists (
    select 1 from site_private.storage_deletion_queue
    where object_path = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc/logo-natal-2026.png'
  ),
  'erase enfileira a logo do estudio para apagar do bucket');

reset role;
select * from finish();
rollback;