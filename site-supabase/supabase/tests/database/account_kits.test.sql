-- Z-248: RPCs de "Meus kits" (list_my_kits, save_my_kit, duplicate_my_kit,
-- set_my_kit_archived, delete_my_kit).
-- Cobre validacao do snapshot e da identidade no servidor, limite de 20 kits ativos,
-- duplicacao com nome de copia, arquivamento reversivel, isolamento entre contas e a
-- janela de 30 gravacoes por hora.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(49);

-- As cinco RPCs e os dois validadores existem
select has_function('public', 'list_my_kits', array['boolean'], 'list_my_kits existe');
select has_function('public', 'save_my_kit', array['text','jsonb','jsonb','text','text'], 'save_my_kit existe');
select has_function('public', 'duplicate_my_kit', array['uuid'], 'duplicate_my_kit existe');
select has_function('public', 'set_my_kit_archived', array['uuid','boolean'], 'set_my_kit_archived existe');
select has_function('public', 'delete_my_kit', array['uuid'], 'delete_my_kit existe');
select has_function('site_private', 'kit_items_are_valid', array['jsonb'], 'validador do snapshot existe');
select has_function('site_private', 'kit_identity_is_valid', array['jsonb'], 'validador da identidade existe');

-- Permissoes: authenticated executa, anon nao
select ok(has_function_privilege('authenticated', 'public.list_my_kits(boolean)', 'execute'),
  'authenticated executa list_my_kits');
select ok(has_function_privilege('authenticated', 'public.save_my_kit(text, jsonb, jsonb, text, text)', 'execute'),
  'authenticated executa save_my_kit');
select ok(not has_function_privilege('anon', 'public.save_my_kit(text, jsonb, jsonb, text, text)', 'execute'),
  'anon nao executa save_my_kit');
select ok(not has_function_privilege('anon', 'public.list_my_kits(boolean)', 'execute'),
  'anon nao executa list_my_kits');

-- Duas contas confirmadas
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'e1e1e1e1-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'kit-a@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  'e2e2e2e2-2222-4222-8222-222222222222',
  'authenticated', 'authenticated', 'kit-b@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

set local request.jwt.claims = '{"sub":"e1e1e1e1-1111-4111-8111-111111111111","role":"authenticated"}';

select is(public.list_my_kits(), '[]'::jsonb, 'conta sem kit devolve lista vazia');

create temporary table kit_a as
select public.save_my_kit(
  '  Kit de onboarding  ',
  '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":4,"u":2},{"id":"a2a2a2a2-2222-4222-8222-222222222222","q":3,"u":3,"v":"azul","km":"Bem-vindo"}]'::jsonb,
  '{"tag":"ACME","cor":"#0A2B4A","icone":"gift"}'::jsonb,
  '  Caixa rígida  ',
  '  Bem-vindo ao time  '
) as result;

select is((select result ->> 'nome' from kit_a), 'Kit de onboarding', 'nome e aparado antes de gravar');
select is((select (result ->> 'itemCount')::integer from kit_a), 2, 'snapshot guarda a contagem de itens');
select is((select result ->> 'box' from kit_a), 'Caixa rígida', 'caixa e aparada antes de gravar');
select is((select result ->> 'mensagem' from kit_a), 'Bem-vindo ao time', 'recado e aparado antes de gravar');
select is((select result -> 'identity' ->> 'tag' from kit_a), 'ACME', 'identidade volta com o kit');
select is((select (result ->> 'archived')::boolean from kit_a), false, 'kit nasce ativo');
select is((select jsonb_array_length(result -> 'items') from kit_a), 2, 'itens voltam inteiros para a tela');

select throws_ok(
  $$select public.save_my_kit('', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'kit_name_invalid', 'nome vazio e recusado');
select throws_ok(
  $$select public.save_my_kit(repeat('a', 101), '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'kit_name_invalid', 'nome acima de 100 caracteres e recusado');
select throws_ok(
  $$select public.save_my_kit('Kit', '[]'::jsonb)$$,
  '22023', 'kit_items_invalid', 'kit sem itens e recusado');
select throws_ok(
  $$select public.save_my_kit('Kit', (select jsonb_agg(jsonb_build_object('id','a1a1a1a1-1111-4111-8111-111111111111','q',1)) from generate_series(1,51)))$$,
  '22023', 'kit_items_invalid', 'snapshot acima de 50 itens e recusado');
select throws_ok(
  $$select public.save_my_kit('Kit', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1,"preco":10}]'::jsonb)$$,
  '22023', 'kit_items_invalid', 'chave fora do contrato no snapshot e recusada');
select throws_ok(
  $$select public.save_my_kit('Kit', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1,"u":0}]'::jsonb)$$,
  '22023', 'kit_items_invalid', 'unidades por kit fora de 1..999 e recusada');
select ok(
  site_private.kit_items_are_valid('[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1,"km":""}]'::jsonb),
  'recado na tampa vazio e aceito como texto curto');
select throws_ok(
  $$select public.save_my_kit('Kit', ('[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1,"km":"' || repeat('x', 141) || '"}]')::jsonb)$$,
  '22023', 'kit_items_invalid', 'recado na tampa acima de 140 caracteres e recusado');
select throws_ok(
  $$select public.save_my_kit('Kit', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb, '{"cor":"vermelho"}'::jsonb)$$,
  '22023', 'kit_identity_invalid', 'cor fora do hex e recusada');
select throws_ok(
  $$select public.save_my_kit('Kit', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb, '{"tag":"ACME"}'::jsonb, repeat('b', 81))$$,
  '22023', 'kit_box_invalid', 'caixa acima de 80 caracteres e recusada');
select throws_ok(
  $$select public.save_my_kit('Kit', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb, '{}'::jsonb, null, repeat('c', 501))$$,
  '22023', 'kit_message_invalid', 'recado acima de 500 caracteres e recusado');

-- Arquivar e reversivel e some da lista ativa
select ok(public.set_my_kit_archived((select (result ->> 'id')::uuid from kit_a), true) is true,
  'dono arquiva o proprio kit');
select is(jsonb_array_length(public.list_my_kits()), 0, 'kit arquivado sai da lista ativa');
select is(jsonb_array_length(public.list_my_kits(true)), 1, 'lista com arquivados traz o kit');
select throws_ok(
  $$select public.set_my_kit_archived(null, true)$$,
  '22023', 'kit_id_invalid', 'arquivar sem id e recusado');
select ok(public.set_my_kit_archived((select (result ->> 'id')::uuid from kit_a), false) is true,
  'desarquivar devolve o kit para a lista');
select is(jsonb_array_length(public.list_my_kits()), 1, 'kit restaurado volta para a lista ativa');

-- Outra conta nao duplica, nao arquiva e nao exclui kit de A
set local request.jwt.claims = '{"sub":"e2e2e2e2-2222-4222-8222-222222222222","role":"authenticated"}';
select is(public.duplicate_my_kit((select (result ->> 'id')::uuid from kit_a)), null::jsonb,
  'conta B nao duplica kit da conta A');
select ok(public.set_my_kit_archived((select (result ->> 'id')::uuid from kit_a), true) is false,
  'conta B nao arquiva kit da conta A');
select ok(public.delete_my_kit((select (result ->> 'id')::uuid from kit_a)) is false,
  'conta B nao exclui kit da conta A');
select is(public.list_my_kits(), '[]'::jsonb, 'conta B nao ve kits da conta A');

-- Dono duplica e exclui
set local request.jwt.claims = '{"sub":"e1e1e1e1-1111-4111-8111-111111111111","role":"authenticated"}';
create temporary table copia_a as
select public.duplicate_my_kit((select (result ->> 'id')::uuid from kit_a)) as result;
select is((select result ->> 'nome' from copia_a), 'Kit de onboarding (copia)', 'copia recebe nome de copia');
select is((select (result ->> 'itemCount')::integer from copia_a), 2, 'copia leva o snapshot inteiro');
select is((select result ->> 'box' from copia_a), 'Caixa rígida', 'copia leva a caixa');
select is((select result ->> 'mensagem' from copia_a), 'Bem-vindo ao time', 'copia leva o recado');
select ok(public.delete_my_kit((select (result ->> 'id')::uuid from copia_a)) is true,
  'dono exclui o proprio kit');
select is(jsonb_array_length(public.list_my_kits(true)), 1, 'kit excluido sai da lista');

-- Limite de 20 kits ativos por conta
insert into site_private.customer_kits (owner_id, nome, items)
select 'e1e1e1e1-1111-4111-8111-111111111111', 'Kit ' || n, '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb
from generate_series(1, 19) as n;
select throws_ok(
  $$select public.save_my_kit('Kit 21', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'kit_limit_reached', '21o kit ativo e recusado');

-- Janela de 30 gravacoes por hora (conta B, arquivando para nao bater no limite de 20)
set local request.jwt.claims = '{"sub":"e2e2e2e2-2222-4222-8222-222222222222","role":"authenticated"}';
do $$
declare
  n integer;
begin
  for n in 1..20 loop
    perform public.save_my_kit('B ' || n, '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb);
  end loop;
  update site_private.customer_kits
     set archived = true
   where owner_id = 'e2e2e2e2-2222-4222-8222-222222222222';
  for n in 21..30 loop
    perform public.save_my_kit('B ' || n, '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb);
  end loop;
end $$;
select throws_ok(
  $$select public.save_my_kit('B 31', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'kit_rate_limited', '31a gravacao na mesma hora e recusada');

-- Sem sessao, a RPC exige conta
reset request.jwt.claims;
select throws_ok(
  $$select public.list_my_kits()$$,
  '42501', 'authentication_required', 'consulta sem sessao exige autenticacao');

select * from finish();
rollback;
