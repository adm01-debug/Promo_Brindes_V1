begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(7);

select has_column('site_private', 'shared_selections', 'branding', 'link compartilhado guarda a marca da revista');
select has_function('public', 'create_site_shared_selection', array['jsonb', 'text', 'text', 'jsonb', 'boolean', 'boolean'], 'criacao aceita a marca opcional');
select ok(
  not pg_catalog.has_function_privilege('anon', 'public.create_site_shared_selection(jsonb,text,text,jsonb,boolean,boolean)', 'execute'),
  'anonimo nao cria link direto'
);

create temporary table branded_link as
select public.create_site_shared_selection(
  '[{"id":"11111111-1111-4111-8111-111111111111","q":100,"c":"Azul"}]',
  repeat('a', 64), repeat('b', 64),
  '{"marca":"  Atelie Aurora  ","paleta":["#112233"],"principal":"#112233","secundaria":"#AABBCC"}'
) result;

select is(
  public.get_site_shared_selection((select (result->>'token')::uuid from branded_link), repeat('c',64)) #>> '{branding,marca}',
  'Atelie Aurora', 'marca chega normalizada a quem abre o link'
);
select is(
  public.get_site_shared_selection((select (result->>'token')::uuid from branded_link), repeat('d',64)) #>> '{branding,principal}',
  '#112233', 'cor principal acompanha a marca'
);
select throws_ok(
  $$select public.create_site_shared_selection('[{"id":"11111111-1111-4111-8111-111111111111","q":100}]', repeat('a',64), repeat('b',64), '{"logo":"logo.png"}')$$,
  '22023', 'invalid_shared_selection_branding', 'chave fora do contrato da marca e recusada'
);
select lives_ok(
  $$select public.create_site_shared_selection('[{"id":"11111111-1111-4111-8111-111111111111","q":100}]', repeat('e',64), repeat('f',64))$$,
  'link sem marca continua aceito'
);

select * from finish();
rollback;