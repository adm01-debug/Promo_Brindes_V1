-- Z-225: RPCs do calendario de momentos da empresa (list_my_moments,
-- save_my_moment, delete_my_moment).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(25);

select has_function('public', 'list_my_moments', array[]::text[], 'list_my_moments existe');
select has_function('public', 'save_my_moment', array['text','date','timestamptz','text'], 'save_my_moment existe');
select has_function('public', 'delete_my_moment', array['uuid'], 'delete_my_moment existe');
select has_function('site_private', 'moment_title_is_valid', array['text'], 'validador do titulo existe');

select ok(has_function_privilege('authenticated', 'public.save_my_moment(text, date, timestamptz, text)', 'execute'),
  'authenticated executa save_my_moment');
select ok(not has_function_privilege('anon', 'public.save_my_moment(text, date, timestamptz, text)', 'execute'),
  'anon nao executa save_my_moment');
select ok(not has_function_privilege('anon', 'public.list_my_moments()', 'execute'),
  'anon nao executa list_my_moments');
select ok(not has_function_privilege('authenticated', 'site_private.moment_title_is_valid(text)', 'execute'),
  'validacao do titulo fica fora do alcance da API');

select is(site_private.moment_title_is_valid('Aniversario de contrato'), true, 'titulo normal e valido');
select is(site_private.moment_title_is_valid('   '), false, 'titulo so com espaco e recusado');
select is(site_private.moment_title_is_valid(repeat('a', 101)), false, 'titulo acima de 100 e recusado');
select is(site_private.moment_title_is_valid('Meta' || chr(10) || 'batida'), false, 'titulo com quebra de linha e recusado');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000',
  'e1e1e1e1-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'moments-a@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
), (
  '00000000-0000-0000-0000-000000000000',
  'e2e2e2e2-2222-4222-8222-222222222222',
  'authenticated', 'authenticated', 'moments-b@example.test', '', now(),
  '{}'::jsonb, '{}'::jsonb, now(), now()
);

set local request.jwt.claims = '{"sub":"e1e1e1e1-1111-4111-8111-111111111111","role":"authenticated"}';

-- Conta sem momento recebe lista vazia (nunca null).
select is(public.list_my_moments(), '[]'::jsonb, 'conta nova lista vazia');

-- Grava dois momentos e confere o formato devolvido.
select is(
  (public.save_my_moment('Aniversario de contrato', current_date + 30, null, 'contrato') ->> 'titulo'),
  'Aniversario de contrato',
  'save_my_moment devolve o titulo gravado'
);
select is(
  (public.save_my_moment('Meta de dezembro', make_date(2027, 12, 20), null, null) ->> 'data'),
  '2027-12-20',
  'data volta como YYYY-MM-DD'
);
select is(jsonb_array_length(public.list_my_moments()), 2, 'dois momentos na conta');

-- Mesmo titulo e mesma data nao duplicam: atualiza o lembrete.
select public.save_my_moment('Aniversario de contrato', current_date + 30, now() + interval '10 days', 'contrato');
select is(jsonb_array_length(public.list_my_moments()), 2, 'mesmo titulo e data atualiza em vez de duplicar');
select is(
  (select count(*)::int from site_private.customer_moments m
   where m.owner_id = 'e1e1e1e1-1111-4111-8111-111111111111' and m.remind_at is not null),
  1,
  'o lembrete ficou no registro atualizado'
);

-- Validacoes de entrada.
select throws_ok(
  $$ select public.save_my_moment('', current_date + 5) $$,
  '22023', 'moment_title_invalid', 'titulo vazio e recusado'
);
select throws_ok(
  $$ select public.save_my_moment('Data absurda', current_date + 4000) $$,
  '22023', 'moment_date_invalid', 'data acima de dez anos e recusada'
);
select throws_ok(
  $$ select public.save_my_moment('Lembrete velho', current_date + 5, now() - interval '30 days') $$,
  '22023', 'moment_reminder_invalid', 'lembrete no passado e recusado'
);

-- Limite de 50 por conta.
insert into site_private.customer_moments (owner_id, titulo, data)
select 'e1e1e1e1-1111-4111-8111-111111111111', 'Momento ' || n, current_date + n
from generate_series(1, 48) n;
select throws_ok(
  $$ select public.save_my_moment('O 51o momento', current_date + 60) $$,
  '22023', 'moment_limit_reached', 'limite de 50 por conta'
);

-- Isolamento: B nao ve nem apaga o momento de A.
set local request.jwt.claims = '{"sub":"e2e2e2e2-2222-4222-8222-222222222222","role":"authenticated"}';
select is(jsonb_array_length(public.list_my_moments()), 0, 'momento de A nao aparece para B');
select is(
  public.delete_my_moment((select id from site_private.customer_moments where owner_id = 'e1e1e1e1-1111-4111-8111-111111111111' limit 1)),
  false,
  'B nao apaga momento de A'
);

-- A apaga o proprio momento.
set local request.jwt.claims = '{"sub":"e1e1e1e1-1111-4111-8111-111111111111","role":"authenticated"}';
select is(
  public.delete_my_moment((select id from site_private.customer_moments where owner_id = 'e1e1e1e1-1111-4111-8111-111111111111' and titulo = 'Meta de dezembro')),
  true,
  'titular apaga o proprio momento'
);

select * from finish();
rollback;
