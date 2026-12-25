-- Z-249: RPCs de "Minhas revistas" (list_my_magazines, save_my_magazine,
-- duplicate_my_magazine, set_my_magazine_archived, delete_my_magazine).
-- Cobre limite de 20 revistas ativas, snapshot e marca validados no servidor,
-- duplicacao sem herdar o link, contador de aberturas (increment_magazine_open),
-- arquivamento reversivel, isolamento entre contas e janela de 30 gravacoes por hora.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(52);

-- As cinco RPCs e os dois validadores existem
select has_function('public', 'list_my_magazines', array['boolean'], 'list_my_magazines existe');
select has_function('public', 'save_my_magazine', array['text','text','jsonb','jsonb','text'], 'save_my_magazine existe');
select has_function('public', 'duplicate_my_magazine', array['uuid'], 'duplicate_my_magazine existe');
select has_function('public', 'set_my_magazine_archived', array['uuid','boolean'], 'set_my_magazine_archived existe');
select has_function('public', 'delete_my_magazine', array['uuid'], 'delete_my_magazine existe');
select has_function('site_private', 'magazine_items_are_valid', array['jsonb'], 'validador do snapshot existe');
select has_function('site_private', 'magazine_branding_is_valid', array['jsonb'], 'validador da marca existe');

-- Permissoes: authenticated executa, anon nao
select ok(has_function_privilege('authenticated', 'public.list_my_magazines(boolean)', 'execute'),
  'authenticated executa list_my_magazines');
select ok(has_function_privilege('authenticated', 'public.save_my_magazine(text, text, jsonb, jsonb, text)', 'execute'),
  'authenticated executa save_my_magazine');
select ok(not has_function_privilege('anon', 'public.save_my_magazine(text, text, jsonb, jsonb, text)', 'execute'),
  'anon nao executa save_my_magazine');

-- Duas contas confirmadas
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'd1d1d1d1-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'revista-a@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  'd2d2d2d2-2222-4222-8222-222222222222',
  'authenticated', 'authenticated', 'revista-b@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

set local request.jwt.claims = '{"sub":"d1d1d1d1-1111-4111-8111-111111111111","role":"authenticated"}';

select is(public.list_my_magazines(), '[]'::jsonb, 'conta sem revista devolve lista vazia');

create temporary table revista_a as
select public.save_my_magazine(
  '  Revista de fim de ano  ',
  'editorial',
  '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":2},{"id":"a2a2a2a2-2222-4222-8222-222222222222","q":1,"v":"azul"}]'::jsonb,
  '{"marca":"ACME","paleta":["#0A2B4A","#F2B705"],"principal":"#0A2B4A","secundaria":null}'::jsonb
) as result;

select is((select result ->> 'nome' from revista_a), 'Revista de fim de ano', 'nome e aparado antes de gravar');
select is((select (result ->> 'itemCount')::integer from revista_a), 2, 'snapshot guarda a contagem de itens');
select is((select (result ->> 'hasLink')::boolean from revista_a), false, 'revista sem link nasce sem aberturas');

create temporary table revista_link as
select public.save_my_magazine(
  'Revista para o cliente',
  'grade',
  '[{"id":"a3a3a3a3-3333-4333-8333-333333333333","q":5}]'::jsonb,
  '{}'::jsonb,
  'f1f1f1f1-1111-4111-8111-111111111111'
) as result;

select is((select (result ->> 'hasLink')::boolean from revista_link), true, 'revista com token do link e marcada');
select is((select result ->> 'linkToken' from revista_link), 'f1f1f1f1-1111-4111-8111-111111111111', 'token do link volta para a tela');

select throws_ok(
  $$select public.save_my_magazine('', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'magazine_name_invalid', 'nome vazio e recusado');
select throws_ok(
  $$select public.save_my_magazine(repeat('a', 101), 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'magazine_name_invalid', 'nome acima de 100 caracteres e recusado');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'modelo-inexistente', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'magazine_model_invalid', 'modelo fora dos quatro portados e recusado');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'editorial', (select jsonb_agg(jsonb_build_object('id','a1a1a1a1-1111-4111-8111-111111111111','q',1)) from generate_series(1,51)))$$,
  '22023', 'magazine_items_invalid', 'snapshot acima de 50 itens e recusado');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1,"preco":10}]'::jsonb)$$,
  '22023', 'magazine_items_invalid', 'chave fora do contrato no snapshot e recusada');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb, '{"cor":"#FFFFFF"}'::jsonb)$$,
  '22023', 'magazine_branding_invalid', 'chave desconhecida na marca e recusada');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb, '{}'::jsonb, 'nao-e-token')$$,
  '22023', 'magazine_token_invalid', 'token de link fora do formato e recusado');
select throws_ok(
  $$select public.save_my_magazine('Revista', 'editorial', '[]'::jsonb)$$,
  '22023', 'magazine_items_invalid', 'revista sem itens e recusada');

select is(jsonb_array_length(public.list_my_magazines()), 2, 'duas revistas ativas na conta');
select is((
  select (revista ->> 'lastOpenAt')
  from jsonb_array_elements(public.list_my_magazines()) as revista
  where (revista ->> 'id')::uuid = (select (result ->> 'id')::uuid from revista_link)
), null, 'revista nunca aberta devolve lastOpenAt nulo');

-- Arquivar e reversivel e some da lista ativa
select ok(public.set_my_magazine_archived((select (result ->> 'id')::uuid from revista_link), true) is true,
  'dono arquiva a propria revista');
select is(jsonb_array_length(public.list_my_magazines()), 1, 'revista arquivada sai da lista ativa');
select is(jsonb_array_length(public.list_my_magazines(true)), 2, 'lista com arquivadas traz as duas');

-- Revista arquivada nao conta abertura; desarquivada conta.
-- Issue #703: quem grava a abertura e o servidor, entao o bloco desce para o papel
-- de servidor antes de chamar o RPC (anon/authenticated perderam o EXECUTE).
set local role service_role;
select public.increment_magazine_open('f1f1f1f1-1111-4111-8111-111111111111');
reset role;
select is((
  select open_count from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 0, 'abertura de revista arquivada nao e contada');
select is((
  select last_open_at from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), null::timestamptz, 'revista arquivada nao grava a data da abertura');
select ok(public.set_my_magazine_archived((select (result ->> 'id')::uuid from revista_link), false) is true,
  'desarquivar devolve a revista para a lista');
set local role service_role;
select public.increment_magazine_open('f1f1f1f1-1111-4111-8111-111111111111');
select public.increment_magazine_open('f1f1f1f1-1111-4111-8111-111111111111');
reset role;
select is((
  select open_count from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 2, 'increment_magazine_open conta as aberturas do link');
select ok((
  select last_open_at is not null from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 'increment_magazine_open grava a data da abertura mais recente');
select ok((
  select last_open_at >= created_at from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 'data da abertura e posterior a criacao da revista');
select ok((
  select (revista ->> 'lastOpenAt') is not null
  from jsonb_array_elements(public.list_my_magazines()) as revista
  where (revista ->> 'id')::uuid = (select (result ->> 'id')::uuid from revista_link)
), 'list_my_magazines expoe a data da ultima abertura');
select is((
  select (open_days ->> to_char(timezone('America/Sao_Paulo', now()), 'YYYY-MM-DD'))::bigint
  from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 2::bigint, 'Z-203: aberturas do mesmo dia somam no open_days');
select is((
  select open_count::bigint from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), (select coalesce(sum(value::bigint), 0::bigint) from site_private.customer_magazines, jsonb_each_text(open_days)
    where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111')::bigint, 'Z-203: open_days fecha com o total de aberturas');
select ok((
  select jsonb_typeof(open_days) = 'object' from site_private.customer_magazines
  where selection_token = 'f1f1f1f1-1111-4111-8111-111111111111'
), 'Z-203: open_days nasce como objeto vazio e so recebe dias com abertura');

-- Duplicar copia snapshot e modelo, sem o link
create temporary table copia_a as
select public.duplicate_my_magazine((select (result ->> 'id')::uuid from revista_a)) as result;

select is((select result ->> 'nome' from copia_a), 'Revista de fim de ano (copia)', 'copia recebe nome de copia');
select is((select (result ->> 'itemCount')::integer from copia_a), 2, 'copia leva o snapshot inteiro');
select is((select (result ->> 'openCount')::integer from copia_a), 0, 'copia comeca em zero aberturas');
select is((select (result ->> 'hasLink')::boolean from copia_a), false, 'copia nao herda o link compartilhado');

-- Outra conta nao duplica, nao arquiva e nao exclui revista de A
set local request.jwt.claims = '{"sub":"d2d2d2d2-2222-4222-8222-222222222222","role":"authenticated"}';
select is(public.duplicate_my_magazine((select (result ->> 'id')::uuid from revista_a)), null::jsonb,
  'conta B nao duplica revista da conta A');
select ok(public.set_my_magazine_archived((select (result ->> 'id')::uuid from revista_a), true) is false,
  'conta B nao arquiva revista da conta A');
select ok(public.delete_my_magazine((select (result ->> 'id')::uuid from revista_a)) is false,
  'conta B nao exclui revista da conta A');
select is(public.list_my_magazines(), '[]'::jsonb, 'conta B nao ve revistas da conta A');

-- Dono exclui a copia
set local request.jwt.claims = '{"sub":"d1d1d1d1-1111-4111-8111-111111111111","role":"authenticated"}';
select ok(public.delete_my_magazine((select (result ->> 'id')::uuid from copia_a)) is true,
  'dono exclui a propria revista');
select is(jsonb_array_length(public.list_my_magazines(true)), 2, 'revista excluida sai da lista');

-- Limite de 20 revistas ativas por conta
insert into site_private.customer_magazines (owner_id, nome, modelo, items_snapshot)
select 'd1d1d1d1-1111-4111-8111-111111111111', 'Revista ' || n, 'catalogo', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb
from generate_series(1, 18) as n;
select throws_ok(
  $$select public.save_my_magazine('Revista 21', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'magazine_limit_reached', '21a revista ativa e recusada');

-- Janela de 30 gravacoes por hora (conta B, arquivando para nao bater no limite de 20)
set local request.jwt.claims = '{"sub":"d2d2d2d2-2222-4222-8222-222222222222","role":"authenticated"}';
do $$
declare
  n integer;
begin
  for n in 1..20 loop
    perform public.save_my_magazine('B ' || n, 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb);
  end loop;
  update site_private.customer_magazines
     set archived = true
   where owner_id = 'd2d2d2d2-2222-4222-8222-222222222222';
  for n in 21..30 loop
    perform public.save_my_magazine('B ' || n, 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb);
  end loop;
end $$;
select throws_ok(
  $$select public.save_my_magazine('B 31', 'editorial', '[{"id":"a1a1a1a1-1111-4111-8111-111111111111","q":1}]'::jsonb)$$,
  '22023', 'magazine_rate_limited', '31a gravacao na mesma hora e recusada');

-- Sem sessao, a RPC exige conta
reset request.jwt.claims;
select throws_ok(
  $$select public.list_my_magazines()$$,
  '42501', 'authentication_required', 'consulta sem sessao exige autenticacao');

select * from finish();
rollback;
