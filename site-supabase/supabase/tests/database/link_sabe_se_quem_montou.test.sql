-- Z-196: o link diz, pelo banco, se nasceu de quem tem conta aberta. Antes, so o
-- navegador sabia; navegador limpo ou chave expirada viravam "link" (foi o que
-- derrubou o teste da revista em 31/12).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-1111-4000-8000-00000000000a', 'dona@example.test', now());

create function pg_temp.como(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_user), true);
$$;
-- Sem conta: o RESET devolve o parametro ao estado inicial; dentro de funcao
-- plpgsql o reset e feito numa transacao propria (a claim ANTERIOR e descartada
-- de vez, e nao apenas esvaziada com '').
create function pg_temp.sem_conta() returns void language plpgsql as $$
begin
  reset request.jwt.claims;
end;
$$;
create function pg_temp.chave() returns text language sql as $$
  select encode(sha256(convert_to('chave-de-gestao-do-teste', 'UTF8')), 'hex');
$$;
create temp table criados (rotulo text, token uuid);

-- 1. A conta aberta e comprovada pelo banco.
select pg_temp.como('aaaaaaaa-1111-4000-8000-00000000000a');
select is(public.has_site_customer_session(), true, 'titular logado e confirmado e reconhecido pela conta');

-- 2. Sem sessao, ninguem e conta. A conferencia e uma funcao STABLE: numa
-- consulta solta, o otimizador a resolve no plano. Quando a identidade acabou de
-- ser limpa, o primeiro comando roda com a sessao anterior e so o segundo ve o
-- estado novo; a subconsulta garante que a leitura executada e a do estado novo.
select pg_temp.sem_conta();
select results_eq(
  $$ select public.has_site_customer_session() $$,
  $$ values (false) $$,
  'sem sessao a conferencia responde falso'
);

-- 3. Criacao com conta: a coluna e o retorno dizem a verdade.
select pg_temp.como('aaaaaaaa-1111-4000-8000-00000000000a');
insert into criados select 'com', (public.create_site_shared_selection(
  jsonb_build_array(jsonb_build_object('id', '11111111-1111-4111-8111-111111111111', 'q', 50)),
  pg_temp.chave(), repeat('a', 64), null, false, public.has_site_customer_session()) ->> 'token')::uuid;
select is((select created_with_account from site_private.shared_selections where token = (select token from criados where rotulo = 'com')), true, 'link criado com a conta fica marcado no banco');
select is((public.get_site_shared_selection((select token from criados where rotulo = 'com'), repeat('b', 64)) ->> 'criadoPelaConta')::boolean, true, 'a leitura do link devolve que ele veio da conta');

-- 4. Criacao sem conta: continua "link", que e o caso de quem so recebeu.
select pg_temp.sem_conta();
insert into criados select 'sem', (public.create_site_shared_selection(
  jsonb_build_array(jsonb_build_object('id', '11111111-1111-4111-8111-111111111111', 'q', 50)),
  pg_temp.chave(), repeat('c', 64), null, false, public.has_site_customer_session()) ->> 'token')::uuid;
select is((select created_with_account from site_private.shared_selections where token = (select token from criados where rotulo = 'sem')), false, 'sem conta o link nao ganha a marca');
select is((public.get_site_shared_selection((select token from criados where rotulo = 'sem'), repeat('d', 64)) ->> 'criadoPelaConta')::boolean, false, 'quem recebeu o link ve origem de link');

-- 5. O caminho antigo (5 argumentos) nao sobrou para gravar falso por cima.
select is(to_regprocedure('public.create_site_shared_selection(jsonb, text, text, jsonb, boolean)'), null, 'a assinatura antiga de criacao foi removida');
select is(to_regprocedure('public.create_site_shared_selection(jsonb, text, text, jsonb, boolean, boolean)'), 'public.create_site_shared_selection(jsonb,text,text,jsonb,boolean,boolean)'::regprocedure, 'a criacao vigente recebe o marcador da conta');

-- 6. A conferencia da conta nao vaza para quem nao tem permissao de sessao.
select is(has_function_privilege('anon', 'public.has_site_customer_session()', 'execute'), false, 'anonimo nao executa a conferencia');
select is(has_function_privilege('authenticated', 'public.has_site_customer_session()', 'execute'), true, 'titular autenticado executa a conferencia');

select * from finish();
rollback;