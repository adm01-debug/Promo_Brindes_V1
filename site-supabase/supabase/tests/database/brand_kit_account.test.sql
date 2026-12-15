-- Z-243: RPCs do kit de marca da conta (list_my_brand_kits, save_my_brand_kit,
-- delete_my_brand_kit). Cobre limite de 5 por conta, reaproveitamento pelo nome,
-- paleta validada no servidor, posse do anexo do logo, isolamento entre contas,
-- consentimento renovado e janela de 30 gravacoes por hora.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(34);

-- As tres RPCs e o helper de validacao existem
select has_function('public', 'list_my_brand_kits', array[]::text[], 'list_my_brand_kits existe');
select has_function('public', 'save_my_brand_kit', array['text','jsonb','uuid'], 'save_my_brand_kit existe');
select has_function('public', 'delete_my_brand_kit', array['uuid'], 'delete_my_brand_kit existe');
select has_function('site_private', 'brand_kit_colors_are_valid', array['jsonb'], 'validador de cores existe');

-- authenticated executa; anon nao
select ok(has_function_privilege('authenticated', 'public.list_my_brand_kits()', 'execute'),
  'authenticated executa list_my_brand_kits');
select ok(has_function_privilege('authenticated', 'public.save_my_brand_kit(text, jsonb, uuid)', 'execute'),
  'authenticated executa save_my_brand_kit');
select ok(has_function_privilege('authenticated', 'public.delete_my_brand_kit(uuid)', 'execute'),
  'authenticated executa delete_my_brand_kit');
select ok(not has_function_privilege('anon', 'public.save_my_brand_kit(text, jsonb, uuid)', 'execute'),
  'anon nao executa save_my_brand_kit');

-- Duas contas: A grava, B nao pode ver nem apagar
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'c1c1c1c1-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'marca-a@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  'c2c2c2c2-2222-4222-8222-222222222222',
  'authenticated', 'authenticated', 'marca-b@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

insert into site_private.customer_briefing_assets (
  id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values (
  'e1e1e1e1-1111-4111-8111-111111111111',
  'c1c1c1c1-1111-4111-8111-111111111111',
  'logo', 'logo-a.png',
  'c1c1c1c1-1111-4111-8111-111111111111/logo-a.png',
  'image/png', 1024
), (
  'e2e2e2e2-2222-4222-8222-222222222222',
  'c2c2c2c2-2222-4222-8222-222222222222',
  'logo', 'logo-b.png',
  'c2c2c2c2-2222-4222-8222-222222222222/logo-b.png',
  'image/png', 1024
), (
  'e3e3e3e3-3333-4333-8333-333333333333',
  'c1c1c1c1-1111-4111-8111-111111111111',
  'reference', 'referencia-a.png',
  'c1c1c1c1-1111-4111-8111-111111111111/referencia-a.png',
  'image/png', 1024
);

set local request.jwt.claims = '{"sub":"c1c1c1c1-1111-4111-8111-111111111111","role":"authenticated"}';

select is(public.list_my_brand_kits(), '[]'::jsonb, 'conta sem kit devolve lista vazia');

create temporary table kit_a as
select public.save_my_brand_kit(
  '  ACME  ',
  '{"paleta":["#0A2B4A","#F2B705"],"principal":"#0A2B4A","secundaria":null}'::jsonb,
  'e1e1e1e1-1111-4111-8111-111111111111'
) as result;

select is((select result ->> 'nome' from kit_a), 'ACME', 'nome e aparado antes de gravar');
select is((select (result ->> 'created')::boolean from kit_a), true, 'primeira gravacao cria o kit');
select ok((select result ->> 'id' from kit_a) is not null, 'gravacao devolve o id do kit');
select ok((select result ->> 'consentAt' from kit_a) is not null, 'gravacao registra o consentimento');
select is((select result #>> '{cores,principal}' from kit_a), '#0A2B4A', 'paleta volta como foi enviada');

select is(
  public.save_my_brand_kit('acme', '{"paleta":["#0A2B4A"]}'::jsonb, null) ->> 'id',
  (select result ->> 'id' from kit_a),
  'mesmo nome (sem diferenciar caixa) atualiza o kit existente'
);
select is(
  (select count(*) from site_private.customer_brand_kits
    where owner_id = 'c1c1c1c1-1111-4111-8111-111111111111'),
  1::bigint,
  'atualizar pelo nome nao duplica o kit'
);
select is(
  public.list_my_brand_kits() #>> '{0,logoAssetId}',
  'e1e1e1e1-1111-4111-8111-111111111111',
  'logo omitido na atualizacao preserva o anexo anterior'
);

select throws_ok(
  'select public.save_my_brand_kit(''  '', ''{}''::jsonb)',
  '22023', 'brand_kit_name_invalid', 'nome vazio e recusado');
select throws_ok(
  'select public.save_my_brand_kit(repeat(''a'', 81), ''{}''::jsonb)',
  '22023', 'brand_kit_name_invalid', 'nome acima de 80 caracteres e recusado');
select throws_ok(
  'select public.save_my_brand_kit(''Marca'', ''{"paleta":["#12345"]}''::jsonb)',
  '22023', 'brand_kit_colors_invalid', 'cor fora do formato hex e recusada');
select throws_ok(
  'select public.save_my_brand_kit(''Marca'', ''{"paleta":["#111111","#222222","#333333","#444444","#555555","#666666"]}''::jsonb)',
  '22023', 'brand_kit_colors_invalid', 'paleta acima de 5 cores e recusada');
select throws_ok(
  'select public.save_my_brand_kit(''Marca'', ''{"outra":"coisa"}''::jsonb)',
  '22023', 'brand_kit_colors_invalid', 'chave desconhecida nas cores e recusada');
select throws_ok(
  'select public.save_my_brand_kit(''Marca'', ''{"paleta":["#111111"]}'', ''e2e2e2e2-2222-4222-8222-222222222222'')',
  '42501', 'brand_kit_logo_not_owned', 'logo de outra conta e recusado');
select throws_ok(
  'select public.save_my_brand_kit(''Marca'', ''{"paleta":["#111111"]}'', ''e3e3e3e3-3333-4333-8333-333333333333'')',
  '42501', 'brand_kit_logo_not_owned', 'anexo que nao e logo e recusado');

-- Limite de 5 kits por conta
select public.save_my_brand_kit('Marca 2', '{}'::jsonb);
select public.save_my_brand_kit('Marca 3', '{}'::jsonb);
select public.save_my_brand_kit('Marca 4', '{}'::jsonb);
select public.save_my_brand_kit('Marca 5', '{}'::jsonb);
select is(
  jsonb_array_length(public.list_my_brand_kits()),
  5,
  'cinco kits cabem na conta'
);
select throws_ok(
  'select public.save_my_brand_kit(''Marca 6'', ''{}''::jsonb)',
  '22023', 'brand_kit_limit_reached', 'sexto kit e recusado');

-- Remocao: so o dono apaga
select ok(public.delete_my_brand_kit('00000000-0000-4000-8000-000000000000') is false,
  'id desconhecido devolve false');
select is(jsonb_array_length(public.list_my_brand_kits()), 5, 'remocao recusada nao apaga nada');
select ok(public.delete_my_brand_kit((select (result ->> 'id')::uuid from kit_a)) is true,
  'dono apaga o proprio kit');
select is(jsonb_array_length(public.list_my_brand_kits()), 4, 'kit removido sai da lista');

-- Outra conta nao ve nem apaga o kit de A
set local request.jwt.claims = '{"sub":"c2c2c2c2-2222-4222-8222-222222222222","role":"authenticated"}';
select is(public.list_my_brand_kits(), '[]'::jsonb, 'conta B nao ve kits da conta A');
select ok(
  public.delete_my_brand_kit((
    select id from site_private.customer_brand_kits
    where owner_id = 'c1c1c1c1-1111-4111-8111-111111111111'
    limit 1
  )) is false,
  'conta B nao apaga kit da conta A'
);

-- Janela de 30 gravacoes por hora (conta B alcanca o teto)
select is(public.save_my_brand_kit('Marca B', '{}'::jsonb) ->> 'nome', 'Marca B', 'conta B grava normalmente');
do $$
declare i integer;
begin
  for i in 1..29 loop
    perform public.save_my_brand_kit('Marca B', '{}'::jsonb);
  end loop;
end $$;
select throws_ok(
  'select public.save_my_brand_kit(''Marca B'', ''{}''::jsonb)',
  '22023', 'brand_kit_rate_limited', '31a gravacao na mesma hora e recusada');

reset request.jwt.claims;

select * from finish();
rollback;
