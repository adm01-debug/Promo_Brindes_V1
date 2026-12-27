-- A fila de avisos nao prende, se refaz sozinha e diz o que precisa de gente.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(24);

create function pg_temp.pedido(p_id text, p_status text default 'new') returns void language sql as $$
  insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at, status)
  values ('pedido-' || p_id, repeat('c', 64), 'site-promo-brindes', 'Fulana ' || p_id, 'Empresa', p_id || '@example.test', '(11) 95555-0001', 'Campinas', now(), p_status);
$$;
create function pg_temp.lead(p_id text) returns text language sql as $$ select id::text from site_private.quote_requests where client_request_id = 'pedido-' || p_id $$;
create temp table alvo (nome text primary key, lead text);
create function pg_temp.situacao(p_nome text) returns text language sql as $$
  select e.status from public.outbox_entregas e join public.outbox o using (evento_id) join alvo a on a.lead = o.ids ->> 'lead_captado_id' where a.nome = p_nome;
$$;

-- 1. Sem destino, esperar e normal.
select pg_temp.pedido('espera');
select is(public.eventos_cuidar(), '{"retidos": 0, "republicados": 0, "problemas": []}'::jsonb, 'sem destino cadastrado nada sai e nada vira alerta');
select is((select count(*)::int from public.evento_publicacao_falha where republicado_em is null), 1, 'o aviso guardado continua guardado');

-- 2. Pedido removido com aviso na vez: a fila nao prende.
select public.eventos_destino_salvar('singu', 'https://singu.example.test/i', array['lead.captado'], 'PROMO_EVENTOS_HMAC_SINGU');
select is((public.eventos_cuidar() ->> 'republicados')::int, 1, 'com destino, o que esperava entra na fila sozinho');
select public.eventos_reservar_lote(1);
select public.eventos_finalizar(evento_id, destino, true) from public.outbox_entregas where status = 'enviando';
select pg_temp.pedido('removido');
insert into alvo select 'removido', pg_temp.lead('removido');
update public.outbox_entregas set proxima_tentativa_em = now() - interval '1 hour' where status = 'pendente';
delete from site_private.quote_requests where client_request_id = 'pedido-removido';
select is(pg_temp.situacao('removido'), 'morto', 'o aviso do pedido removido e encerrado');
select ok((select dados::text !~ 'Fulana|example.test|95555' from public.outbox o join alvo a on a.lead = o.ids ->> 'lead_captado_id'), 'e a copia perde os dados da pessoa');
select pg_temp.pedido('seguinte');
insert into alvo select 'seguinte', pg_temp.lead('seguinte');
select is((select e #>> '{envelope,ids,lead_captado_id}' from jsonb_array_elements(public.eventos_reservar_lote(1)) e), (select lead from alvo where nome = 'seguinte'), 'o pedido seguinte sai na sua vez');
select public.eventos_finalizar(evento_id, destino, true) from public.outbox_entregas where status = 'enviando';
insert into site_private.contact_requests (client_request_id, request_hash, source, contact_name, email, client_submitted_at)
values ('contato-removido', repeat('b', 64), 'site-promo-brindes-contact', 'Fulana contato', 'contato@example.test', now());
insert into alvo select 'contato', id::text from site_private.contact_requests where client_request_id = 'contato-removido';
delete from site_private.contact_requests where client_request_id = 'contato-removido';
select is(pg_temp.situacao('contato'), 'morto', 'contato removido tambem');
select is(public.eventos_cuidar() -> 'problemas', '[]'::jsonb, 'aviso encerrado de proposito nao vira alerta');

-- 3. O que escapou por outro caminho e encerrado na rodada.
select pg_temp.pedido('escapou');
insert into alvo select 'escapou', pg_temp.lead('escapou');
alter table site_private.quote_requests disable trigger quote_requests_segurar_lead;
update site_private.quote_requests set status = 'spam' where client_request_id = 'pedido-escapou';
alter table site_private.quote_requests enable trigger quote_requests_segurar_lead;
select is(pg_temp.situacao('escapou'), 'pendente', 'preparo: o aviso ficou na vez');
select is((public.eventos_cuidar() ->> 'retidos')::int, 1, 'a rodada encerra o que nao pode mais sair');
select is(pg_temp.situacao('escapou'), 'morto', 'e libera a vez');

-- 4. Falha ao publicar se refaz.
alter function site_private.lead_captado_dados(timestamptz, text, text, text, text, text, text, text) rename to lead_captado_dados_guardada;
select pg_temp.pedido('falhou');
insert into alvo select 'falhou', pg_temp.lead('falhou');
select is(public.eventos_cuidar() #>> '{problemas,0,motivo}', 'erro_ao_publicar', 'enquanto o defeito dura, a falha aparece');
select is((select count(*)::int from public.evento_publicacao_falha f join alvo a on a.lead = f.ids ->> 'lead_captado_id' where a.nome = 'falhou'), 1, 'tentar de novo nao multiplica a falha');
alter function site_private.lead_captado_dados_guardada(timestamptz, text, text, text, text, text, text, text) rename to lead_captado_dados;
select is(public.eventos_cuidar(), '{"retidos": 0, "republicados": 1, "problemas": []}'::jsonb, 'corrigido o defeito, o aviso entra sozinho e o alerta some');
select is(pg_temp.situacao('falhou'), 'pendente', 'e esta na fila');

-- 5. O outro sistema fora do ar.
select public.eventos_reservar_lote(1);
select public.eventos_finalizar(evento_id, destino, false, 'http_500') from public.outbox_entregas where status = 'enviando';
select is(public.eventos_cuidar() -> 'problemas', '[]'::jsonb, 'uma tentativa recusada agora ha pouco ainda nao e alerta');
update public.outbox o set ocorrido_em = now() - interval '2 hours' from alvo a where a.lead = o.ids ->> 'lead_captado_id' and a.nome = 'falhou';
select is(public.eventos_cuidar() #>> '{problemas,0,motivo}', 'entrega_atrasada', 'mais de uma hora sem entrar vira alerta');
update public.outbox_entregas e set status = 'morto' from public.outbox o, alvo a where o.evento_id = e.evento_id and a.lead = o.ids ->> 'lead_captado_id' and a.nome = 'falhou';
select is(public.eventos_cuidar() #>> '{problemas,0,motivo}', 'entrega_morta', 'desistir de entregar vira alerta');
select is(public.eventos_cuidar() #>> '{problemas,0,destino}', 'singu', 'dizendo para qual sistema');
select ok(public.eventos_cuidar()::text !~ 'Fulana|example.test|95555', 'sem dado de pessoa no resultado');
select public.eventos_destino_ativar('singu', false);
select is(public.eventos_cuidar() -> 'problemas', '[]'::jsonb, 'destino desligado de proposito nao vira alerta');

-- 6. Permissoes.
select ok(has_function_privilege('site_api', 'public.eventos_cuidar()', 'execute'), 'a API pode cuidar da fila');
select ok(not has_function_privilege('anon', 'public.eventos_cuidar()', 'execute') and not has_function_privilege('authenticated', 'public.eventos_cuidar()', 'execute'), 'o navegador nao');
select is((select count(*)::int from public.outbox), 6, 'nenhum aviso foi apagado');

select * from finish();
rollback;
