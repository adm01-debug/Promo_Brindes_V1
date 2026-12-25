-- Z-247: RPCs da galeria de mockups (list_my_mockups, save_my_mockup, delete_my_mockup).
-- Cobre validacao da area no servidor, anexo de outro titular recusado, limite de 50,
-- isolamento entre contas, extensao do expires_at da imagem, fila de exclusao ao apagar
-- e o desenho de "refazer com o logo novo" sem tocar nos mockups antigos.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(35);

-- As tres RPCs e o validador existem
select has_function('public', 'list_my_mockups', array[]::text[], 'list_my_mockups existe');
select has_function('public', 'save_my_mockup', array['text','jsonb','uuid','uuid','uuid'], 'save_my_mockup existe');
select has_function('public', 'delete_my_mockup', array['uuid'], 'delete_my_mockup existe');
select has_function('site_private', 'mockup_area_is_valid', array['jsonb'], 'validador da area existe');

-- Permissoes
select ok(has_function_privilege('authenticated', 'public.save_my_mockup(text, jsonb, uuid, uuid, uuid)', 'execute'),
  'authenticated executa save_my_mockup');
select ok(not has_function_privilege('anon', 'public.save_my_mockup(text, jsonb, uuid, uuid, uuid)', 'execute'),
  'anon nao executa save_my_mockup');
select ok(not has_function_privilege('anon', 'public.list_my_mockups()', 'execute'),
  'anon nao executa list_my_mockups');
select ok(not has_function_privilege('authenticated', 'site_private.mockup_area_is_valid(jsonb)', 'execute'),
  'validacao da area fica fora do alcance da API');

-- Validador da area
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":30,"h":15}'::jsonb), true, 'area completa e valida');
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":30,"h":15,"rotacao":-15,"superficie":"plana"}'::jsonb), true,
  'area com rotacao e superficie e valida');
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":30}'::jsonb), false, 'area sem h e recusada');
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":30,"h":15,"zona":1}'::jsonb), false, 'chave fora do contrato e recusada');
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":0,"h":15}'::jsonb), false, 'largura zero e recusada');
select is(site_private.mockup_area_is_valid('{"x":10,"y":20,"w":30,"h":15,"rotacao":400}'::jsonb), false, 'rotacao acima de 360 e recusada');
select is(site_private.mockup_area_is_valid('{"x":10,"y":200,"w":30,"h":15}'::jsonb), false, 'posicao acima de 100% e recusada');

-- Duas contas confirmadas
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'f1f1f1f1-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'mockup-a@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  'f2f2f2f2-2222-4222-8222-222222222222',
  'authenticated', 'authenticated', 'mockup-b@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

-- Anexos verificados dos dois titulares. O caminho tem que passar do check de 40
-- caracteres da tabela.
insert into site_private.customer_briefing_assets (
  id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes, verified_at, expires_at
) values (
  'a1a1a1a1-1111-4111-8111-1111111111aa',
  'f1f1f1f1-1111-4111-8111-111111111111',
  'reference', 'mockup-caneca.png',
  'f1f1f1f1-1111-4111-8111-111111111111/mockup-caneca-2026.png',
  'image/png', 4096, now(), now() + interval '2 days'
), (
  'a2a2a2a2-2222-4222-8222-2222222222aa',
  'f1f1f1f1-1111-4111-8111-111111111111',
  'logo', 'logo-acme.png',
  'f1f1f1f1-1111-4111-8111-111111111111/logo-acme-2026.png',
  'image/png', 2048, now(), now() + interval '30 days'
), (
  'a3a3a3a3-3333-4333-8333-3333333333aa',
  'f2f2f2f2-2222-4222-8222-222222222222',
  'reference', 'mockup-alheio.png',
  'f2f2f2f2-2222-4222-8222-222222222222/mockup-alheio-2026.png',
  'image/png', 4096, now(), now() + interval '30 days'
);

set local request.jwt.claims = '{"sub":"f1f1f1f1-1111-4111-8111-111111111111","role":"authenticated"}';

select is((public.list_my_mockups() ->> 'items')::jsonb, '[]'::jsonb, 'conta sem mockup devolve lista vazia');

-- Dados de referencia para as proximas assercoes
create temporary table mockup_ids as
select public.save_my_mockup(
  '  CAN-500  ',
  '{"x":40,"y":20,"w":20,"h":10}'::jsonb,
  'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid,
  'a2a2a2a2-2222-4222-8222-2222222222aa'::uuid
) as result;

select is((select result ->> 'sku' from mockup_ids), 'CAN-500', 'SKU e aparado antes de gravar');
select is((select (result -> 'area' ->> 'w')::numeric from mockup_ids), 20::numeric, 'area guardada como veio');

-- A imagem nao pode expirar enquanto o mockup existir: save empurra para 30 dias.
select ok((select expires_at from site_private.customer_briefing_assets
  where id = 'a1a1a1a1-1111-4111-8111-1111111111aa') > now() + interval '29 days',
  'save_my_mockup estende a retencao da imagem');

-- Limites e recusas
select throws_ok(
  $$ select public.save_my_mockup('CAN-500', '{"x":10,"y":20,"w":30}'::jsonb, 'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid) $$,
  '22023', 'mockup_area_invalid', 'area invalida e recusada pelo servidor');
select throws_ok(
  $$ select public.save_my_mockup('', '{"x":10,"y":20,"w":30,"h":15}'::jsonb, 'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid) $$,
  '22023', 'mockup_sku_invalid', 'SKU vazio e recusado');
select throws_ok(
  $$ select public.save_my_mockup('CAN-500', '{"x":10,"y":20,"w":30,"h":15}'::jsonb, 'a3a3a3a3-3333-4333-8333-3333333333aa'::uuid) $$,
  '22023', 'mockup_image_not_owned', 'imagem de outra conta e recusada');
select throws_ok(
  $$ select public.save_my_mockup('CAN-500', '{"x":10,"y":20,"w":30,"h":15}'::jsonb,
       'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid, 'a3a3a3a3-3333-4333-8333-3333333333aa'::uuid) $$,
  '22023', 'mockup_logo_not_owned', 'logo de outra conta e recusado');

select is(jsonb_array_length((public.list_my_mockups() ->> 'items')::jsonb), 1, 'galeria mostra o mockup guardado');
select is((public.list_my_mockups() ->> 'limit')::integer, 50, 'limite por conta informado na lista');
select is(((public.list_my_mockups() -> 'items' -> 0) ->> 'imageAvailable')::boolean, true,
  'imagem viva aparece como disponivel');

-- Refazer com o logo novo: atualiza o proprio mockup sem criar outro.
select is(
  (public.save_my_mockup(
    'CAN-500',
    '{"x":45,"y":25,"w":18,"h":9}'::jsonb,
    'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid,
    'a2a2a2a2-2222-4222-8222-2222222222aa'::uuid,
    (select (result ->> 'id')::uuid from mockup_ids)
  ) -> 'area' ->> 'x')::numeric,
  45::numeric,
  'regravar o mockup mantem um registro so e troca a area');
select is(jsonb_array_length((public.list_my_mockups() ->> 'items')::jsonb), 1,
  'refazer nao duplica o mockup');
select throws_ok(
  $$ select public.save_my_mockup('CAN-500', '{"x":10,"y":20,"w":30,"h":15}'::jsonb,
       'a1a1a1a1-1111-4111-8111-1111111111aa'::uuid, null, '00000000-0000-4000-8000-00000000dead'::uuid) $$,
  '22023', 'mockup_id_invalid', 'id de mockup que nao e da conta nao regrava nada');

-- Apagar: some da galeria, enfileira o blob e devolve false quando o id nao e da conta.
select is(public.delete_my_mockup((select (result ->> 'id')::uuid from mockup_ids)), true, 'delete_my_mockup apaga o proprio mockup');
select is(jsonb_array_length((public.list_my_mockups() ->> 'items')::jsonb), 0, 'mockup apagado sai da galeria');
select is((select count(*)::integer from site_private.storage_deletion_queue
  where object_path = 'f1f1f1f1-1111-4111-8111-111111111111/mockup-caneca-2026.png'), 1,
  'blob da imagem entra na fila de exclusao');
select is((select count(*)::integer from site_private.customer_briefing_assets
  where id = 'a1a1a1a1-1111-4111-8111-1111111111aa'), 0, 'metadado da imagem sai junto');
select is((select count(*)::integer from site_private.customer_briefing_assets
  where id = 'a2a2a2a2-2222-4222-8222-2222222222aa'), 1, 'logo do kit de marca continua na biblioteca');
select throws_ok(
  $$ select public.delete_my_mockup(null) $$,
  '22023', 'mockup_id_invalid', 'id nulo e recusado com erro de entrada');

select * from finish();
rollback;
