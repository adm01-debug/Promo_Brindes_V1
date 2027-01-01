begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(17);

select has_column('site_private', 'shared_selections', 'logo_consent_at', 'link guarda quando o uso do logo foi consentido');
select has_function('public', 'create_site_shared_selection', array['jsonb', 'text', 'text', 'jsonb', 'boolean', 'boolean'], 'criacao aceita o consentimento do logo');
select has_function('public', 'get_site_shared_selection_logo', array['uuid', 'text'], 'leitura do logo tem RPC propria');
select ok(pg_catalog.has_function_privilege('site_api', 'public.get_site_shared_selection_logo(uuid,text)', 'execute'), 'site_api consulta o logo autorizado');
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_site_shared_selection_logo(uuid,text)', 'execute'), 'anonimo nao consulta o logo direto');

-- Z-194: a RPC le site_private.customer_briefing_assets, que so concede acesso a
-- `postgres`. Como INVOKER o corpo rodava com o papel `site_api` das funcoes
-- serverless e morria em "permission denied", sem o visitante ver erro nenhum.
select ok(
  (select p.prosecdef from pg_catalog.pg_proc p
     join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'get_site_shared_selection_logo'),
  'a RPC do logo roda como SECURITY DEFINER (site_api nao alcanca os anexos do titular)'
);
select is(
  (select pg_catalog.count(*)::int from pg_catalog.pg_proc p
     join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosrc like '%customer_briefing_assets%'
      and not p.prosecdef),
  0,
  'nenhuma RPC publica le os anexos do titular como SECURITY INVOKER'
);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'titular-logo@teste.com')
on conflict (id) do nothing;

-- Sem consentimento a capa sai sem logo, mesmo que a marca traga o identificador.
create temporary table link_sem_consentimento as
select public.create_site_shared_selection(
  '[{"id":"11111111-1111-4111-8111-111111111111","q":100,"c":"Azul"}]',
  repeat('a', 64), repeat('b', 64),
  '{"marca":"Atelie Aurora","logo":"66666666-6666-4666-8666-666666666666"}'
) result;

select is(
  public.get_site_shared_selection((select (result->>'token')::uuid from link_sem_consentimento), repeat('c',64)) #>> '{branding,logo}',
  null, 'sem consentimento o logo nao viaja no link'
);
select is(
  (select logo_consent_at from site_private.shared_selections
    where token = (select (result->>'token')::uuid from link_sem_consentimento)),
  null, 'sem consentimento o instante do uso nao fica registrado'
);

-- Com consentimento o logo acompanha a marca e o instante fica gravado.
create temporary table link_com_consentimento as
select public.create_site_shared_selection(
  '[{"id":"11111111-1111-4111-8111-111111111111","q":100,"c":"Azul"}]',
  repeat('d', 64), repeat('e', 64),
  '{"marca":"Atelie Aurora","logo":"66666666-6666-4666-8666-666666666666"}',
  true, false
) result;

select is(
  public.get_site_shared_selection((select (result->>'token')::uuid from link_com_consentimento), repeat('f',64)) #>> '{branding,logo}',
  '66666666-6666-4666-8666-666666666666', 'com consentimento o logo acompanha a marca'
);
select ok(
  (select logo_consent_at from site_private.shared_selections
    where token = (select (result->>'token')::uuid from link_com_consentimento)) is not null,
  'com consentimento o instante do uso fica registrado'
);

select ok(
  not (site_private.normalize_shared_selection_branding('{"marca":"Atelie","logo":"66666666-6666-4666-8666-666666666666"}') ? 'logo'),
  'normalizacao descarta o logo sem consentimento'
);
select ok(
  site_private.normalize_shared_selection_branding('{"marca":"Atelie","logo":"66666666-6666-4666-8666-666666666666"}', true) ? 'logo',
  'normalizacao mantem o logo com consentimento'
);

select is(
  public.get_site_shared_selection_logo(
    (select (result->>'token')::uuid from link_sem_consentimento), repeat('1',64)),
  null, 'sem consentimento o arquivo do logo nao e exposto'
);
select is(
  public.get_site_shared_selection_logo(
    (select (result->>'token')::uuid from link_com_consentimento), repeat('2',64)),
  null, 'sem arquivo do titular o logo nao e exposto'
);

insert into site_private.customer_briefing_assets (
  id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values (
  '66666666-6666-4666-8666-666666666666',
  '00000000-0000-0000-0000-0000000000c1',
  'logo', 'logo.png', 'brand-kit/66666666-6666-4666-8666-666666666666/logo.png', 'image/png', 2048
);
insert into site_private.customer_brand_kits (id, owner_id, nome, logo_asset_id, consent_at) values (
  '77777777-7777-4777-8777-777777777777',
  '00000000-0000-0000-0000-0000000000c1',
  'Atelie Aurora', '66666666-6666-4666-8666-666666666666', now()
);

select is(
  public.get_site_shared_selection_logo(
    (select (result->>'token')::uuid from link_com_consentimento), repeat('3',64)),
  jsonb_build_object('bucket', 'customer-briefing-assets', 'path', 'brand-kit/66666666-6666-4666-8666-666666666666/logo.png'),
  'arquivo do titular com consentimento ativo e entregue ao link'
);

update site_private.customer_brand_kits set consent_at = null
where id = '77777777-7777-4777-8777-777777777777';
select is(
  public.get_site_shared_selection_logo(
    (select (result->>'token')::uuid from link_com_consentimento), repeat('4',64)),
  null, 'revogar o consentimento do kit tira o logo da revista'
);

select * from finish();
rollback;