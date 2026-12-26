-- O pedido e o contato do site avisam o Singu pelo contrato lead.captado@1 (kit 0.23.0).
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(20);

create or replace function pg_temp.pedido(p_id text, p_pagina text default 'https://promo.test/selecoes/compartilhada?s=codigo-secreto')
returns uuid language sql as $$
  insert into site_private.quote_requests (
    client_request_id, request_hash, source, contact_name, company, email, phone, city, notes, page_url,
    client_submitted_at, request_metadata
  ) values (
    p_id, repeat('a', 64), 'site-promo-brindes', 'Ana Lima', 'Empresa Exemplo', 'ana@example.test',
    '+55 (11) 95555-0001', 'Campinas', 'Observacao livre do cliente', p_pagina, now(),
    '{"briefing":{"budgetRange":"26-50"}}'::jsonb
  ) returning id;
$$;

-- 1. Sem destino: o pedido entra igual e o aviso fica guardado, esperando.
select lives_ok($$ select pg_temp.pedido('lead-sem-destino') $$, 'sem destino cadastrado o pedido entra normalmente');
select is((select count(*) from public.outbox), 0::bigint, 'nada vai para a fila de saida');
select is(
  (select motivo from public.evento_publicacao_falha where tipo = 'lead.captado'), 'sem_destino',
  'a tentativa fica registrada, nao some calada'
);

-- 2. O destino passa a existir: o que esperava vai para a fila uma vez so.
select public.eventos_destino_salvar('singu', 'https://singu.example.test/functions/v1/eventos-inbox', array['lead.captado'], 'PROMO_EVENTOS_HMAC_SINGU');
select is(public.eventos_republicar_sem_destino('lead.captado'), 1, 'o aviso que esperava vai para a fila');
select is(public.eventos_republicar_sem_destino('lead.captado'), 0, 'repetir nao duplica');

-- 3. O conteudo e o do contrato, e so ele.
select is(
  (select array_agg(k order by k) from public.outbox o, jsonb_object_keys(o.dados) k),
  array['campanha','canal','captado_em','cidade','email','empresa','nome','origem_sistema','telefone'],
  'so os campos do contrato, sem observacao, itens nem verba'
);
select is((select dados ->> 'telefone' from public.outbox), '11955550001', 'telefone so com digitos e DDD');
select is((select dados ->> 'campanha' from public.outbox), '/selecoes', 'a pagina vai sem o codigo do link');
select is((select dados ->> 'canal' from public.outbox), 'formulario', 'canal do contrato');
select ok(
  (select ids = jsonb_build_object('lead_captado_id', (select id::text from site_private.quote_requests where client_request_id = 'lead-sem-destino')) from public.outbox),
  'o id do aviso e o do pedido, para o comercial achar o briefing'
);
select is(
  (select chave_unica from public.outbox),
  'lead:' || (select id::text from site_private.quote_requests where client_request_id = 'lead-sem-destino') || ':captado',
  'chave de negocio no formato do contrato'
);

-- 4. Contato tambem avisa; spam nao.
insert into site_private.contact_requests (client_request_id, request_hash, source, contact_name, email, phone, message, page_url, client_submitted_at)
values ('lead-contato-1', repeat('b', 64), 'site-promo-brindes-contact', 'Beto', 'beto@example.test', null, 'mensagem livre', '/contato', now());
select is(
  (select dados - 'captado_em' from public.outbox where dados ->> 'nome' = 'Beto'),
  '{"nome":"Beto","canal":"formulario","email":"beto@example.test","campanha":"/contato","origem_sistema":"site"}'::jsonb,
  'contato sem telefone vai sem o campo, e a mensagem livre nao sai'
);
insert into site_private.contact_requests (client_request_id, request_hash, source, status, contact_name, email, client_submitted_at)
values ('lead-spam-1', repeat('c', 64), 'site-promo-brindes-contact', 'spam', 'Robo', 'robo@example.test', now());
select is((select count(*) from public.outbox where dados ->> 'nome' = 'Robo'), 0::bigint, 'spam nao vira aviso');

-- 5. Direito do titular: a copia do aviso perde os dados da pessoa e o que nao saiu nao sai.
update site_private.quote_requests set contact_name = '[apagado a pedido do titular]' where client_request_id = 'lead-sem-destino';
select ok(
  (select not dados ?| array['nome','empresa','telefone','email','cidade'] from public.outbox where dados ->> 'campanha' = '/selecoes'),
  'apagamento do titular tira os dados pessoais do aviso'
);
select is(
  (select e.status from public.outbox_entregas e join public.outbox o using (evento_id) where o.dados ->> 'campanha' = '/selecoes'),
  'morto', 'o aviso que ainda nao tinha saido nao sai mais'
);
select is((select count(*) from public.evento_publicacao_falha where dados is not null and republicado_em is null), 0::bigint, 'nem fica copia esperando destino');

select public.eventos_receber('99999999-9999-4999-8999-999999999999', 'lead.criado', 'singu', now(), '{}'::jsonb, '{}'::jsonb);

-- 6. Erro no aviso nunca derruba o pedido.
alter table public.outbox add constraint ensaio_quebra check (tipo <> 'lead.captado') not valid;
select lives_ok($$ select pg_temp.pedido('lead-com-erro') $$, 'falha do aviso nao recusa o pedido do cliente');
select ok(
  exists (select 1 from public.evento_publicacao_falha where motivo like 'erro_ao_publicar:%'),
  'a falha do aviso fica registrada'
);

select ok(
  has_function_privilege('site_api', 'public.eventos_reservar_lote(int)', 'execute')
  and has_function_privilege('site_api', 'public.eventos_finalizar(uuid,text,boolean,text)', 'execute')
  and not has_function_privilege('site_api', 'public.eventos_publicar(text,text,jsonb,jsonb,text,int)', 'execute')
  and not has_function_privilege('site_api', 'public.eventos_destino_salvar(text,text,text[],text,boolean,int)', 'execute')
  and not has_function_privilege('anon', 'public.eventos_reservar_lote(int)', 'execute'),
  'a API do site so despacha: nao publica, nao cadastra destino; o navegador nao tem nada'
);

select is(
  (select motivo from public.evento_inbox where evento_id = '99999999-9999-4999-8999-999999999999'),
  'sem_tratador', 'aviso recebido que ninguem trata fica guardado e visivel'
);

select * from finish();
rollback;
