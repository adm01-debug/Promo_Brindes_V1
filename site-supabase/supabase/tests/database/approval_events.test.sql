begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(14);

select has_table('site_private', 'approval_events', 'eventos de aprovacao vivem no schema privado');
select has_function('public', 'record_approval_event', array['uuid', 'text', 'text', 'text'], 'existe a RPC de escrita do evento');
select has_function('public', 'approval_events_for_token', array['uuid'], 'existe a RPC de leitura do evento');
select ok(
  not pg_catalog.has_table_privilege('anon', 'site_private.approval_events', 'select,insert,update,delete'),
  'anon nao le nem escreve a tabela direto'
);
select ok(
  not pg_catalog.has_table_privilege('authenticated', 'site_private.approval_events', 'select,insert,update,delete'),
  'authenticated nao le nem escreve a tabela direto'
);

insert into site_private.shared_selections (token, management_token_hash, items, expires_at)
values (
  '11111111-1111-4111-8111-111111111111', repeat('a', 64),
  jsonb_build_array(jsonb_build_object('id', '77777777-7777-4777-8777-777777777777', 'q', 100)),
  now() + interval '7 days'
);
insert into site_private.shared_selections (token, management_token_hash, items, expires_at, revoked_at)
values (
  '22222222-2222-4222-8222-222222222222', repeat('b', 64),
  jsonb_build_array(jsonb_build_object('id', '77777777-7777-4777-8777-777777777777', 'q', 100)),
  now() + interval '7 days', now()
);

select lives_ok(
  $$ select public.record_approval_event('11111111-1111-4111-8111-111111111111', 'aprovo', 'Ana', null) $$,
  'link valido aceita o aprovo'
);
select is(
  (select count(*) from site_private.approval_events where token = '11111111-1111-4111-8111-111111111111'),
  1::bigint,
  'o evento ficou gravado'
);
select is(
  (select nome_opcional from site_private.approval_events limit 1),
  'Ana',
  'nome opcional gravado como veio'
);
select is(
  (select btrim(nome_opcional) from (
    select (public.record_approval_event('11111111-1111-4111-8111-111111111111', 'quero-mudar', '  Joao  ', null) )::text
  ) x join site_private.approval_events e on e.acao = 'quero-mudar' limit 1),
  'Joao',
  'nome entra sem espaco nas pontas'
);
select throws_ok(
  $$ select public.record_approval_event('22222222-2222-4222-8222-222222222222', 'aprovo', null, null) $$,
  'P0002', 'unknown_selection',
  'link revogado responde como inexistente'
);
select throws_ok(
  $$ select public.record_approval_event('11111111-1111-4111-8111-111111111111', 'aprovado', null, null) $$,
  '22023', 'invalid_approval_action',
  'acao fora da lista e recusada'
);
select throws_ok(
  $$ select public.record_approval_event('11111111-1111-4111-8111-111111111111', 'aprovo', repeat('x', 61), null) $$,
  '22023', 'invalid_approval_name',
  'nome acima de 60 caracteres e recusado'
);
select is(
  (public.approval_events_for_token('11111111-1111-4111-8111-111111111111') -> 'eventos' ->> 0) is not null,
  true,
  'quem enviou consegue ler os eventos do proprio link'
);
select throws_ok(
  $$ select public.approval_events_for_token(gen_random_uuid()) $$,
  'P0002', 'unknown_selection',
  'token desconhecido nao entrega evento'
);
select is(
  site_private.expire_approval_events(now() + interval '31 days'),
  2,
  'retencao de 30 dias apaga os eventos'
);

select * from finish();
rollback;
