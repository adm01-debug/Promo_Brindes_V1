-- E262: o comercial e avisado do que espera uma decisao dele, sem dado de pessoa, e o pedido
-- pode ser fechado dizendo ganho ou perdido com o motivo.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(31);

insert into auth.users (id, email) values
  ('cccccccc-0000-4000-8000-00000000000c', 'comercial@example.test');
insert into site_private.commercial_operators (user_id, display_name, is_active)
values ('cccccccc-0000-4000-8000-00000000000c', 'Comercial', true);

create temp table p (nome text primary key, id uuid);
create function pg_temp.pedido(p_nome text, p_idade interval, p_status text default 'new', p_notes text default null) returns void language plpgsql as $$
declare v_id uuid;
begin
  insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at, status, notes, created_at, updated_at)
  values ('e262-' || p_nome, repeat('d', 64), 'site-promo-brindes', 'Fulana de Tal', 'Empresa Confidencial', p_nome || '@example.test', '(11) 95555-0001', 'Campinas', now(), p_status, p_notes, now() - p_idade, now() - p_idade)
  returning id into v_id;
  insert into p values (p_nome, v_id);
  -- a linha do tempo nasce com a hora de agora; aqui ela acompanha a idade do pedido
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience, created_at)
  values (v_id, 'received', 'Pedido recebido', 'customer', now() - p_idade);
end $$;
create function pg_temp.como_operador() returns void language sql as $$
  select set_config('request.jwt.claims', '{"sub":"cccccccc-0000-4000-8000-00000000000c","role":"authenticated"}', true);
$$;
-- o que a RPC diz de um pedido pelo nome
create function pg_temp.espera(p_nome text) returns jsonb language sql as $$
  select e from jsonb_array_elements(coalesce(public.site_commercial_watch(24, 100) -> 'lista', public.site_commercial_watch(24, 100))) e
  where e ->> 'id' = (select id::text from p where nome = p_nome);
$$;

-- 1. Pedido novo sem ninguem assumir.
select pg_temp.pedido('novo1h', '1 hour');
select pg_temp.pedido('novo30h', '30 hours');
select pg_temp.pedido('novo50h', '50 hours');
select is(pg_temp.espera('novo1h'), null, 'dentro das 24 horas ninguem e cobrado');
select is(pg_temp.espera('novo30h') ->> 'reason', 'aguardando_assumir', 'passou de 24 horas: espera alguem assumir');
select is((pg_temp.espera('novo30h') ->> 'idleHours')::int, 30, 'diz ha quanto tempo');
select is(pg_temp.espera('novo30h') ->> 'kind', 'quote', 'diz que e pedido do site');

-- 2. Sem dado de pessoa.
select ok((pg_temp.espera('novo50h')::text !~ 'Fulana|Confidencial|example\.test|95555|Campinas') and position(repeat('d', 64) in pg_temp.espera('novo50h')::text) = 0, 'nao leva nome, empresa, e-mail, telefone, cidade nem conteudo');

-- 3. Pedido assumido sai da cobranca.
select pg_temp.como_operador();
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'novo30h')]);
select is(pg_temp.espera('novo30h'), null, 'avisado: nao repete a cada rodada');
select is((select count(*) from site_private.quote_request_events e where e.quote_request_id = (select id from p where nome = 'novo30h') and e.event_type = 'commercial_watch_alert' and e.audience = 'internal'), 1::bigint, 'o aviso fica na linha do tempo interna');
select is(public.mark_site_commercial_watch_seen(array[gen_random_uuid()]), 0, 'id que nao existe nao grava nada');

select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'novo50h')]);
-- o comercial assume pelo caminho oficial (o mesmo que o backoffice usa)
alter table site_private.quote_requests disable trigger quote_requests_enforce_status_transition;
update site_private.quote_requests set status = 'triaged' where id = (select id from p where nome = 'novo50h');
update site_private.quote_requests set status = 'in_progress' where id = (select id from p where nome = 'novo50h');
alter table site_private.quote_requests enable trigger quote_requests_enforce_status_transition;
select is(pg_temp.espera('novo50h'), null, 'quem assumiu o pedido nao precisa ser cobrado');

-- 4. Retirada do consentimento.
select pg_temp.pedido('retira', '50 hours');
select is(pg_temp.espera('retira') ->> 'reason', 'aguardando_assumir', 'ainda nao retirou: espera assumir');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'retira')]);
insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
values ((select id from p where nome = 'retira'), 'titular_action', 'closed', 'Titular retirou o consentimento de contato', 'internal');
-- a retirada nao esta na lista do check de status, mas o andamento sobe para a hora dela
select is(pg_temp.espera('retira') ->> 'reason', 'titular_retirou_consentimento', 'retirou depois do aviso: o comercial precisa registrar o retorno');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'retira')]);
select is(pg_temp.espera('retira'), null, 'registrado o retorno, a cobranca para');

insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
values ((select id from p where nome = 'retira'), 'commercial_outcome', 'closed', 'Pedido perdido', 'internal');
select is(pg_temp.espera('retira'), null, 'com desfecho registrado nada mais e cobrado');

-- 5. Virou spam antes de ser respondido.
select pg_temp.como_operador();
-- O caminho real: o pedido envelhece esperando assumir (24 h), o comercial assume, e muito depois
-- o pedido vira spam. O aviso de assumir, ja visto, nao vale como retorno do spam: ele cobra de novo.
create function pg_temp.assumido(p_id uuid) returns void language plpgsql as $$
begin
  alter table site_private.quote_requests disable trigger quote_requests_enforce_status_transition;
  update site_private.quote_requests set status = 'triaged', updated_at = now() where id = p_id;
  update site_private.quote_requests set status = 'in_progress', updated_at = now() where id = p_id;
  alter table site_private.quote_requests enable trigger quote_requests_enforce_status_transition;
  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
  values (p_id, 'status_changed', 'in_progress', 'Briefing em atendimento', 'internal');
end $$;
create function pg_temp.virou_spam(p_id uuid) returns void language plpgsql as $$
begin
  alter table site_private.quote_requests disable trigger quote_requests_enforce_status_transition;
  update site_private.quote_requests set status = 'spam', updated_at = now() where id = p_id;
  alter table site_private.quote_requests enable trigger quote_requests_enforce_status_transition;
  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
  values (p_id, 'status_changed', null, 'Marcado como spam', 'internal');
end $$;
create function pg_temp.marca(p_id uuid) returns integer language plpgsql as $$
declare v integer;
begin
  v := public.mark_site_commercial_watch_seen(array[p_id]);
  return v;
end $$;
select pg_temp.pedido('spam', '50 hours');
select is(pg_temp.espera('spam') ->> 'reason', 'aguardando_assumir', 'antes de virar spam, o pedido espera assumir');
select pg_temp.como_operador();
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'spam')]);
select is(pg_temp.espera('spam'), null, 'avisado enquanto esperava: a cobranca de assumir fica quieta');
select pg_temp.assumido((select id from p where nome = 'spam'));
select pg_temp.virou_spam((select id from p where nome = 'spam'));
select is(pg_temp.espera('spam') ->> 'reason', 'marcado_como_spam', 'foi para spam depois do aviso: cobra de novo');
select is(pg_temp.marca((select id from p where nome = 'spam')), 1, 'confirmado: o retorno do spam fica registrado');
select is(pg_temp.espera('spam'), null, 'confirmado, nao volta');
select is(pg_temp.marca((select id from p where nome = 'spam')), 0, 'confirmar de novo nao grava nada');

-- 6. Respondido e sem desfecho.
select pg_temp.pedido('proposta', '30 hours', 'quoted');
insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
values ((select id from p where nome = 'proposta'), 'proposal_published', 'quoted', 'Proposta publicada', 'customer');
select is(pg_temp.espera('proposta') ->> 'reason', 'sem_desfecho', 'proposta publicada e pedido aberto: falta ganho ou perdido');

-- 7. Fechar dizendo o desfecho.
select pg_temp.como_operador();
select throws_ok(
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'talvez') $$,
  '22023', 'invalid_quote_outcome', 'desfecho fora de ganho/perdido e recusado'
);
select throws_ok(
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'lost') $$,
  '22023', 'loss_reason_required', 'perdido sem motivo e recusado'
);
select throws_ok(
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'won', 'preco_alto') $$,
  '22023', 'won_has_no_loss_reason', 'ganho nao leva motivo de perda'
);
alter table site_private.quote_requests disable trigger quote_requests_enforce_status_transition;
select is(public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'lost', 'preco_alto') ->> 'outcome', 'lost', 'fecha como perdido com o motivo');
alter table site_private.quote_requests enable trigger quote_requests_enforce_status_transition;
select is((select status from site_private.quote_requests where id = (select id from p where nome = 'proposta')), 'closed', 'o pedido fecha');
select is((select description from site_private.quote_request_events where quote_request_id = (select id from p where nome = 'proposta') and event_type = 'commercial_outcome'), 'Motivo da perda: preco_alto', 'o motivo fica registrado para a diretoria');
select is(pg_temp.espera('proposta'), null, 'fechado nao e mais cobrado');
select throws_ok(
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'won') $$,
  'P0002', 'quote_request_not_open', 'nao fecha duas vezes'
);

-- 8. Ninguem de fora le nem escreve.
select ok(not has_function_privilege('anon', 'public.site_commercial_watch(integer, integer)', 'execute'), 'anon nao le');
select ok(not has_function_privilege('anon', 'public.close_site_quote_with_outcome(uuid, text, text)', 'execute'), 'anon nao fecha');
select ok(not has_function_privilege('anon', 'public.mark_site_commercial_watch_seen(uuid[])', 'execute'), 'anon nao registra aviso');

select * from finish();
rollback;