-- Quem ainda espera a primeira resposta; um lembrete so por pedido nesse marco.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(12);

create temp table p (nome text primary key, id uuid);
create function pg_temp.pedido(p_nome text, p_idade interval, p_status text default 'new') returns void language sql as $$
  with novo as (
    insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at, status, created_at)
    values ('resposta-' || p_nome, repeat('c', 64), 'site-promo-brindes', 'Fulana', 'Empresa', p_nome || '@example.test', '(11) 95555-0001', now(), p_status, now() - p_idade)
    returning id)
  insert into p select p_nome, id from novo;
$$;
create function pg_temp.espera(p_nome text) returns boolean language sql as $$
  select exists (select 1 from jsonb_array_elements(public.site_quotes_awaiting_first_reply(100)) e join p on p.id = (e ->> 'id')::uuid where p.nome = p_nome);
$$;
select pg_temp.pedido('novo', '5 hours'); select pg_temp.pedido('triado', '6 hours', 'triaged'); select pg_temp.pedido('assumido', '6 hours', 'in_progress');
select pg_temp.pedido('proposta', '6 hours', 'quoted'); select pg_temp.pedido('spam', '6 hours', 'spam');

select ok(pg_temp.espera('novo'), 'pedido novo espera a primeira resposta');
select ok(pg_temp.espera('triado'), 'triado tambem: ninguem respondeu ao cliente ainda');
select ok(not pg_temp.espera('assumido') and not pg_temp.espera('proposta') and not pg_temp.espera('spam'), 'assumido, com proposta e spam ficam de fora');
select is((select (e ->> 'since')::timestamptz from jsonb_array_elements(public.site_quotes_awaiting_first_reply(100)) e where e ->> 'id' = (select id::text from p where nome = 'novo')),
  now() - interval '5 hours', 'a hora de chegada vai junto, para o site contar as horas uteis');
select ok(public.site_quotes_awaiting_first_reply(100)::text !~ 'Fulana|example\.test|95555|Empresa', 'sem dado de pessoa');
select is(jsonb_array_length(public.site_quotes_awaiting_first_reply(1)), 1, 'respeita o limite');
insert into site_private.quote_request_events (quote_request_id, event_type, title, audience) select id, 'titular_action', 'Telefone corrigido pelo titular', 'internal' from p where nome = 'novo';
select ok(pg_temp.espera('novo'), 'o cliente mexer no pedido nao conta como resposta');
insert into site_private.quote_request_events (quote_request_id, event_type, title, audience) select id, 'message', 'Resposta', 'customer' from p where nome = 'triado';
select ok(not pg_temp.espera('triado'), 'respondido sai da espera');
select public.mark_site_quotes_reminded(array(select id from p where nome = 'novo'));
select ok(not pg_temp.espera('novo'), 'lembrado uma vez, nao repete neste marco');
update site_private.quote_requests set created_at = now() - interval '25 hours' where client_request_id = 'resposta-novo';
select is((select (e ->> 'milestone')::int from jsonb_array_elements(public.site_quotes_without_progress(100)) e where e ->> 'id' = (select id::text from p where nome = 'novo')), null,
  'com o lembrete de agora, o marco de 24 horas ja conta como lembrado');
update site_private.quote_request_events set created_at = now() - interval '20 hours' where event_type = 'followup_reminder';
select is((select (e ->> 'milestone')::int from jsonb_array_elements(public.site_quotes_without_progress(100)) e where e ->> 'id' = (select id::text from p where nome = 'novo')), 1,
  'lembrado nas 4 horas uteis e ainda parado: o marco de 24 horas lembra de novo');
select ok(has_function_privilege('site_api', 'public.site_quotes_awaiting_first_reply(integer)', 'execute')
  and not has_function_privilege('anon', 'public.site_quotes_awaiting_first_reply(integer)', 'execute')
  and not has_function_privilege('authenticated', 'public.site_quotes_awaiting_first_reply(integer)', 'execute'), 'so a API consulta');

select * from finish();
rollback;
