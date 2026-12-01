-- MG9: back-office dos pedidos de contato.
--
-- Cobre a estrutura aditiva em commercial_audit_log (coluna, check de alvo único,
-- check de action recriado, índice do cascade), os grants das duas RPCs, a recusa
-- de anon/não operador, a máquina de estados, a trilha e o log de leitura de PII.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(43);

-- === Estrutura ===================================================================

select has_column('site_private', 'commercial_audit_log', 'contact_request_id', 'trilha comercial tem contact_request_id');
select col_is_null('site_private', 'commercial_audit_log', 'contact_request_id', 'contact_request_id é opcional');
select col_is_null('site_private', 'commercial_audit_log', 'quote_request_id', 'quote_request_id deixa de ser NOT NULL');
select fk_ok('site_private', 'commercial_audit_log', 'contact_request_id', 'site_private', 'contact_requests', 'id',
  'contact_request_id referencia contact_requests');

select is(
  (select confdeltype from pg_catalog.pg_constraint
   where conrelid = 'site_private.commercial_audit_log'::regclass and contype = 'f'
     and conkey = array[(select attnum from pg_catalog.pg_attribute
                         where attrelid = 'site_private.commercial_audit_log'::regclass
                           and attname = 'contact_request_id')]),
  'c'::"char",
  'apagar o contato apaga a trilha dele (on delete cascade, igual ao orçamento)'
);

select is(
  (select count(*)::integer from pg_catalog.pg_constraint
   where conrelid = 'site_private.commercial_audit_log'::regclass
     and conname = 'commercial_audit_log_action_check'),
  1,
  'há um único check de action (o antigo saiu antes do novo entrar)'
);

select ok(
  (select pg_catalog.pg_get_constraintdef(oid) like '%contact_status_changed%'
   from pg_catalog.pg_constraint
   where conrelid = 'site_private.commercial_audit_log'::regclass
     and conname = 'commercial_audit_log_action_check'),
  'check de action aceita contact_status_changed'
);

select is(
  (select count(*)::integer from pg_catalog.pg_constraint
   where conrelid = 'site_private.commercial_audit_log'::regclass
     and contype = 'c'
     and pg_catalog.pg_get_constraintdef(oid) like '%action%'),
  1,
  'nenhum check de action duplicado sobrou com outro nome'
);

select ok(
  exists (
    select 1 from pg_catalog.pg_indexes
    where schemaname = 'site_private' and tablename = 'commercial_audit_log'
      and indexname = 'commercial_audit_log_contact_created_idx'
      and indexdef like '%(contact_request_id, created_at DESC)%'
      and indexdef like '%WHERE (contact_request_id IS NOT NULL)%'
  ),
  'índice parcial do cascade por contact_request_id existe'
);

-- === Grants ======================================================================

select ok(not pg_catalog.has_function_privilege('anon', 'public.list_site_contact_requests(text,text,integer,integer)', 'execute'),
  'anon não chama a fila de contatos');
select ok(not pg_catalog.has_function_privilege('anon', 'public.update_site_contact_status(uuid,text)', 'execute'),
  'anon não muda status de contato');
select ok(not pg_catalog.has_function_privilege('site_api', 'public.list_site_contact_requests(text,text,integer,integer)', 'execute'),
  'site_api não chama a fila de contatos');
select ok(not pg_catalog.has_function_privilege('site_api', 'public.update_site_contact_status(uuid,text)', 'execute'),
  'site_api não muda status de contato');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.update_site_contact_status(uuid,text)', 'execute'),
  'authenticated chama a mudança de status (checagem de operador fica dentro)');
select ok(pg_catalog.has_function_privilege('service_role', 'public.list_site_contact_requests(text,text,integer,integer)', 'execute'),
  'service_role chama a fila de contatos');

-- === Fixtures ====================================================================

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'operador-contato@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now()),
  ('b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cliente-contato@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now());

insert into site_private.commercial_operators (user_id, display_name)
values ('a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1', 'Comercial Contato');

insert into site_private.contact_requests (
  id, client_request_id, request_hash, source, contact_name, email, phone, message, preferred_channel,
  page_url, client_submitted_at, request_metadata
) values (
  'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'mg9-contact-1', repeat('c', 64), 'site-promo-brindes-contact',
  'Contato Teste', 'contato-teste@teste.invalid', '(11) 90000-0000', 'Mensagem de teste', 'whatsapp',
  'https://www.promobrindes.com.br/contato', now(), '{}'::jsonb
), (
  'd4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4', 'mg9-contact-2', repeat('d', 64), 'site-promo-brindes-contact',
  'Outro Contato', 'outro-contato@teste.invalid', null, null, null,
  null, now(), '{}'::jsonb
);

-- === Recusa em runtime ===========================================================

-- Sem JWT (anon chamando por um caminho que ganhou execute por engano) ou sem estar
-- na allowlist de operadores, as duas portas recusam com 42501.
select throws_ok(
  $$select public.list_site_contact_requests()$$,
  '42501', null,
  'fila de contatos recusa chamador sem autenticação'
);
select throws_ok(
  $$select public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'triaged')$$,
  '42501', null,
  'mudança de status de contato recusa chamador sem autenticação'
);

set local request.jwt.claims = '{"sub":"b2b2b2b2-b2b2-4b2b-8b2b-b2b2b2b2b2b2","role":"authenticated"}';

select throws_ok(
  $$select public.list_site_contact_requests()$$,
  '42501', 'not_a_site_operator',
  'fila de contatos recusa usuário autenticado que não é operador'
);
select throws_ok(
  $$select public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'triaged')$$,
  '42501', 'not_a_site_operator',
  'mudança de status de contato recusa usuário autenticado que não é operador'
);

-- === Operador lista ==============================================================

set local request.jwt.claims = '{"sub":"a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1","role":"authenticated"}';

select is(
  (public.list_site_contact_requests(null, 'contato-teste@teste.invalid', 10, 0) ->> 'total'),
  '1',
  'busca por e-mail encontra o contato'
);

select is(
  (public.list_site_contact_requests(null, '90000-0000', 10, 0) -> 'rows') -> 0 ->> 'preferredChannel',
  'whatsapp',
  'busca por telefone devolve o contato com o canal preferido'
);

select is(
  (public.list_site_contact_requests('new', 'Outro Contato', 10, 0) -> 'rows') -> 0 ->> 'contactName',
  'Outro Contato',
  'busca por nome com filtro de status devolve o contato'
);

select is(
  (public.list_site_contact_requests(null, 'mg9', 500, 0) ->> 'limit'),
  '100',
  'limite acima de 100 é cortado em 100'
);

select throws_ok(
  $$select public.list_site_contact_requests('quoted')$$,
  '22023', 'invalid_status_filter',
  'status que não existe em contato é recusado'
);

select is(
  (select count(*)::integer from site_private.pii_read_audit_log
   where table_name = 'contact_requests' and actor_kind = 'operador'
     and performed_by = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1' and subject is null),
  4,
  'cada leitura da fila de contatos grava um registro de PII de operador'
);

select is(
  (select row_count from site_private.pii_read_audit_log
   where table_name = 'contact_requests' and filter = 'new offset=0 search'
     and performed_by = 'a1a1a1a1-a1a1-4a1a-8a1a-a1a1a1a1a1a1'),
  1,
  'o log de PII guarda volume e filtro, sem o termo buscado'
);

-- === Operador muda status ========================================================

select is(
  public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'triaged'),
  '{"id":"c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3","previousStatus":"new","status":"triaged"}'::jsonb,
  'operador muda o contato de new para triaged'
);

select is(
  (select status from site_private.contact_requests where id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'),
  'triaged',
  'status persistido'
);

select is(
  (select jsonb_build_object('action', action, 'actor', actor_label, 'quote', quote_request_id, 'detail', detail)
   from site_private.commercial_audit_log
   where contact_request_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'),
  '{"action":"contact_status_changed","actor":"Comercial Contato","quote":null,"detail":{"from":"new","to":"triaged"}}'::jsonb,
  'trilha grava quem mudou, de onde e para onde, sem orçamento associado'
);

select throws_ok(
  $$select public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'new')$$,
  '22023', 'invalid_status_transition: triaged -> new',
  'transição fora de status_transitions é recusada'
);

select throws_ok(
  $$select public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'quoted')$$,
  '22023', 'invalid_status_transition: triaged -> quoted',
  'status de orçamento não vale para contato'
);

select throws_ok(
  $$select public.update_site_contact_status('00000000-0000-4000-8000-000000000000'::uuid, 'triaged')$$,
  'P0002', 'contact_request_not_found',
  'contato inexistente devolve not found'
);

select is(
  public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'triaged') ->> 'status',
  'triaged',
  'repetir o mesmo status é idempotente'
);

select is(
  (select count(*)::integer from site_private.commercial_audit_log
   where contact_request_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'),
  1,
  'repetição sem mudança não gera trilha nova'
);

-- === Spam encerra o alerta comercial pendente ====================================

select ok(
  (select count(*) from site_private.notification_deliveries
   where request_kind = 'contact' and request_id = 'd4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4'
     and status = 'pending') > 0,
  'o insert do contato deixou o alerta comercial pendente na fila'
);

select is(
  public.update_site_contact_status('d4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4', 'spam') ->> 'previousStatus',
  'new',
  'operador marca o contato como spam'
);

select is(
  (select count(*)::integer from site_private.notification_deliveries
   where request_kind = 'contact' and request_id = 'd4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4'
     and status = 'pending'),
  0,
  'marcar como spam cancela o alerta comercial pendente do contato'
);

select throws_ok(
  $$select public.update_site_contact_status('d4d4d4d4-d4d4-4d4d-8d4d-d4d4d4d4d4d4'::uuid, 'triaged')$$,
  '22023', 'invalid_status_transition: spam -> triaged',
  'spam é terminal para contato'
);

-- === Concorrência (40001) ========================================================

-- O update só vale se o status ainda for o que a função leu. Sem essa condição, uma
-- mudança feita por outra sessão entre a leitura e a escrita seria sobrescrita.
select ok(
  (select p.prosrc ~ 'where request\.id = p_request_id and request\.status = v_previous'
   from pg_catalog.pg_proc p
   where p.oid = 'public.update_site_contact_status(uuid,text)'::regprocedure),
  'o update do status é condicionado ao status lido'
);

-- pgTAP roda numa sessão só, então a outra sessão é simulada: um trigger temporário
-- descarta o update, como se o status tivesse mudado antes da escrita. O que se
-- testa é a resposta da função quando o update condicionado não acha mais a linha.
create function pg_temp.contact_backoffice_simulate_lost_update() returns trigger
language plpgsql as $$ begin return null; end; $$;

create trigger zz_contact_backoffice_simulate_lost_update
before update on site_private.contact_requests
for each row execute function pg_temp.contact_backoffice_simulate_lost_update();

select throws_ok(
  $$select public.update_site_contact_status('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'::uuid, 'in_progress')$$,
  '40001', 'contact_request_changed_concurrently',
  'update condicionado que não acha mais o status lido devolve 40001'
);

drop trigger zz_contact_backoffice_simulate_lost_update on site_private.contact_requests;

select is(
  (select jsonb_build_object(
     'status', (select status from site_private.contact_requests where id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'),
     'trail', (select count(*)::integer from site_private.commercial_audit_log
               where contact_request_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'))),
  '{"status":"triaged","trail":1}'::jsonb,
  'o conflito não muda o status nem grava trilha'
);

-- === Check de alvo único =========================================================

reset role;
select throws_ok(
  $$insert into site_private.commercial_audit_log (actor_label, action, detail) values ('Teste', 'contact_status_changed', '{}')$$,
  '23514', null,
  'linha da trilha sem pedido nenhum é recusada'
);

-- === Cascade =====================================================================

delete from site_private.contact_requests where id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3';

select is(
  (select count(*)::integer from site_private.commercial_audit_log
   where contact_request_id = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'),
  0,
  'apagar o contato remove a trilha dele'
);

select * from finish();
rollback;
