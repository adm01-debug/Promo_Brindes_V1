-- E262: o comercial e avisado do que espera uma decisao dele, sem dado de pessoa, e o pedido
-- pode ser fechado dizendo ganho ou perdido com o motivo.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(34);

insert into auth.users (id, email, email_confirmed_at) values
  ('cccccccc-0000-4000-8000-00000000000c', 'comercial@example.test', now());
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
  select e from jsonb_array_elements(public.site_commercial_watch(24, 100)) e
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
select ok(not (pg_temp.espera('novo50h')::text ~ ('Fulana|Confidencial|example\.test|95555|Campinas|' || repeat('d', 64))), 'nao leva nome, empresa, e-mail, telefone, cidade nem conteudo');

-- 3. Pedido assumido sai da cobranca.
select pg_temp.como_operador();
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'novo30h')]);
select is(pg_temp.espera('novo30h'), null, 'avisado: nao repete a cada rodada');
select is((select count(*) from site_private.quote_request_events e where e.quote_request_id = (select id from p where nome = 'novo30h') and e.event_type = 'commercial_watch_alert' and e.audience = 'internal'), 1::bigint, 'o aviso fica na linha do tempo interna');
select is(public.mark_site_commercial_watch_seen(array[gen_random_uuid()]), 0, 'id que nao existe nao grava nada');

update site_private.quote_requests set status = 'in_progress' where id = (select id from p where nome = 'novo50h');
select is(pg_temp.espera('novo50h'), null, 'quem assumiu o pedido nao precisa ser cobrado');

-- 4. Retirada do consentimento.
select pg_temp.pedido('retira', '50 hours');
select is(pg_temp.espera('retira') ->> 'reason', 'aguardando_assumir', 'ainda nao retirou: espera assumir');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'retira')]);
update site_private.quote_request_events set created_at = created_at - interval '2 seconds'
 where quote_request_id = (select id from p where nome = 'retira') and event_type = 'commercial_watch_alert';
insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience, created_at)
values ((select id from p where nome = 'retira'), 'titular_action', 'closed', 'Titular retirou o consentimento de contato', 'internal', now());
update site_private.quote_requests set status = 'closed' where id = (select id from p where nome = 'retira');
select is(pg_temp.espera('retira') ->> 'reason', 'titular_retirou_consentimento', 'retirou depois do aviso: o comercial precisa registrar o retorno');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'retira')]);
select is(pg_temp.espera('retira'), null, 'registrado o retorno, a cobranca para');

-- O gatilho da E490 exige motivo aprovado no desfecho perdido; aqui basta registrar.
insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience, description)
values ((select id from p where nome = 'retira'), 'commercial_outcome', 'closed', 'Pedido perdido', 'internal', 'Motivo da perda: desistiu');
select is(pg_temp.espera('retira'), null, 'com desfecho registrado nada mais e cobrado');

-- 5. Virou spam antes de ser respondido.
select pg_temp.pedido('spam', '50 hours');
-- o carimbo de updated_at e do trigger; aqui a marcacao como spam e antiga
alter table site_private.quote_requests disable trigger quote_requests_set_updated_at;
update site_private.quote_requests set status = 'spam', updated_at = now() - interval '30 hours' where id = (select id from p where nome = 'spam');
alter table site_private.quote_requests enable trigger quote_requests_set_updated_at;
update site_private.quote_request_events set created_at = now() - interval '30 hours'
 where quote_request_id = (select id from p where nome = 'spam') and event_type = 'status_changed';
select is(pg_temp.espera('spam') ->> 'reason', 'marcado_como_spam', 'spam sem resposta pede confirmacao');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'spam')]);
select is(pg_temp.espera('spam'), null, 'confirmado, nao volta');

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
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'won', 'preco') $$,
  '22023', 'won_has_no_loss_reason', 'ganho nao leva motivo de perda'
);
select is(public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'lost', 'preco') ->> 'outcome', 'lost', 'fecha como perdido com o motivo');
select is((select status from site_private.quote_requests where id = (select id from p where nome = 'proposta')), 'closed', 'o pedido fecha');
select is((select description from site_private.quote_request_events where quote_request_id = (select id from p where nome = 'proposta') and event_type = 'commercial_outcome'), 'Motivo da perda: preco', 'o motivo fica registrado para a diretoria');
select is(pg_temp.espera('proposta'), null, 'fechado nao e mais cobrado');
select throws_ok(
  $$ select public.close_site_quote_with_outcome((select id from p where nome = 'proposta'), 'won') $$,
  'P0002', 'quote_request_not_open', 'nao fecha duas vezes'
);

-- 8. Retirada sem aviso anterior tambem e cobrada.
select pg_temp.pedido('retira_direto', '50 hours');
insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
values ((select id from p where nome = 'retira_direto'), 'titular_action', 'closed', 'Titular retirou o consentimento de contato', 'internal');
update site_private.quote_requests set status = 'closed' where id = (select id from p where nome = 'retira_direto');
select is(pg_temp.espera('retira_direto') ->> 'reason', 'titular_retirou_consentimento', 'retirou sem nunca ter havido aviso: o comercial e avisado');

-- 9. O aviso de "esperando assumir" nao vale como retorno do spam, e o spam novo espera o prazo.
select pg_temp.pedido('spam_depois', '50 hours');
select public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'spam_depois')]);
update site_private.quote_requests set status = 'spam' where id = (select id from p where nome = 'spam_depois');
select is(pg_temp.espera('spam_depois'), null, 'acabou de virar spam: ainda dentro do prazo');
update site_private.quote_request_events set created_at = now() - interval '40 hours'
 where quote_request_id = (select id from p where nome = 'spam_depois') and event_type = 'commercial_watch_alert';
alter table site_private.quote_requests disable trigger quote_requests_set_updated_at;
update site_private.quote_requests set updated_at = now() - interval '30 hours' where id = (select id from p where nome = 'spam_depois');
alter table site_private.quote_requests enable trigger quote_requests_set_updated_at;
select is(pg_temp.espera('spam_depois') ->> 'reason', 'marcado_como_spam', 'avisado so da espera: o spam ainda e cobrado');

-- 10. O cron registra o aviso com a credencial do servidor, sem usuario logado.
select set_config('request.jwt.claims', '', true);
grant select on p to site_api;
set local role site_api;
select set_config('e262.marcados', public.mark_site_commercial_watch_seen(array[(select id from p where nome = 'retira_direto')])::text, true);
reset role;
select is(current_setting('e262.marcados'), '1', 'o servidor registra o aviso sem operador logado');
select is((select title from site_private.quote_request_events where quote_request_id = (select id from p where nome = 'retira_direto') and event_type = 'commercial_watch_alert'),
  'Comercial avisado: cliente retirou o consentimento', 'o titulo que o vendedor le diz o motivo');
select is(pg_temp.espera('retira_direto'), null, 'registrado pelo servidor, nao repete');

-- 11. Ninguem de fora le nem escreve, e o vendedor logado continua fechando.
select ok(has_function_privilege('authenticated', 'public.close_site_quote_with_outcome(uuid, text, text)', 'execute'), 'o vendedor logado fecha com ganho ou perdido');
select ok(not has_function_privilege('anon', 'public.site_commercial_watch(integer, integer)', 'execute'), 'anon nao le');
select ok(not has_function_privilege('anon', 'public.close_site_quote_with_outcome(uuid, text, text)', 'execute'), 'anon nao fecha');
select ok(not has_function_privilege('anon', 'public.mark_site_commercial_watch_seen(uuid[])', 'execute'), 'anon nao registra aviso');

select * from finish();
rollback;