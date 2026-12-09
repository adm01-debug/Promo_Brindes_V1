-- Back-office: consulta de supressão de e-mail pelo operador
-- (public.lookup_site_notification_suppression, 20261209120000).
--
-- Cobre os grants (anon/site_api fora; authenticated e service_role dentro), a recusa em
-- runtime (sem JWT e não operador, antes de validar o hash), a validação do hash, o
-- resultado para endereço suprimido e não suprimido, a paridade com a RPC de backend, a
-- ausência de e-mail em claro e o registro da leitura na trilha de PII.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(23);

-- === Estrutura e grants ==========================================================

select has_function('public', 'lookup_site_notification_suppression', array['text'],
  'consulta de supressão do operador existe');
select ok(not pg_catalog.has_function_privilege('anon', 'public.lookup_site_notification_suppression(text)', 'execute'),
  'anon não consulta a supressão pela porta do operador');
select ok(not pg_catalog.has_function_privilege('site_api', 'public.lookup_site_notification_suppression(text)', 'execute'),
  'site_api não usa a porta do operador (ele tem a RPC de backend)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.lookup_site_notification_suppression(text)', 'execute'),
  'authenticated chama a consulta (a checagem de operador fica dentro)');
select ok(pg_catalog.has_function_privilege('service_role', 'public.lookup_site_notification_suppression(text)', 'execute'),
  'service_role tem o grant de execução (paridade com as RPCs irmãs; a checagem de operador ainda recusa sem JWT)');
select ok(not pg_catalog.has_function_privilege('authenticated', 'public.get_site_notification_suppression(text)', 'execute'),
  'a RPC de backend continua sem grant para authenticated: a porta nova não a reabre');
select ok(pg_catalog.has_function_privilege('site_api', 'public.get_site_notification_suppression(text)', 'execute'),
  'a RPC de backend continua concedida a site_api');

-- === Fixtures ====================================================================

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'operador-supressao@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now()),
  ('e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cliente-supressao@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now());

insert into site_private.commercial_operators (user_id, display_name)
values ('e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1', 'Comercial Supressão');

insert into site_private.contact_requests (
  id, client_request_id, request_hash, source, contact_name, email, phone, message, preferred_channel,
  page_url, client_submitted_at, request_metadata
) values (
  'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3', 'sup-lookup-contact-1', repeat('e', 64), 'site-promo-brindes-contact',
  'Contato Devolvido', 'devolvido@teste.invalid', null, null, null,
  null, now(), '{}'::jsonb
), (
  'e4e4e4e4-e4e4-4e4e-8e4e-e4e4e4e4e4e4', 'sup-lookup-contact-2', repeat('f', 64), 'site-promo-brindes-contact',
  'Contato Entregue', 'entregue@teste.invalid', null, null, null,
  null, now(), '{}'::jsonb
);

-- Fixture direto na tabela: interessa a leitura, não o ciclo de envio (testado em
-- notification_suppression.test.sql).
delete from site_private.notification_deliveries
where request_kind = 'contact'
  and request_id in ('e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3', 'e4e4e4e4-e4e4-4e4e-8e4e-e4e4e4e4e4e4');

insert into site_private.notification_deliveries (
  request_kind, request_id, channel, audience, status, delivery_state, delivery_state_at, bounce_reason, complained_at
) values
  ('contact', 'e3e3e3e3-e3e3-4e3e-8e3e-e3e3e3e3e3e3', 'email', 'customer', 'sent', 'bounced',
   '2026-12-02 14:08:00+00', 'Permanent', '2026-11-28 09:41:00+00'),
  ('contact', 'e4e4e4e4-e4e4-4e4e-8e4e-e4e4e4e4e4e4', 'email', 'customer', 'sent', 'delivered',
   '2026-12-02 14:08:00+00', null, null);

-- === Recusa em runtime ===========================================================

-- Sem JWT e usuário autenticado que não é operador: 42501 antes de olhar o hash, então
-- a função não vira oráculo de formato nem de supressão alheia.
select throws_ok(
  $$select public.lookup_site_notification_suppression(site_private.email_hash('devolvido@teste.invalid'))$$,
  '42501', 'authentication_required',
  'consulta recusa chamador sem autenticação'
);

set local request.jwt.claims = '{"sub":"e2e2e2e2-e2e2-4e2e-8e2e-e2e2e2e2e2e2","role":"authenticated"}';

select throws_ok(
  $$select public.lookup_site_notification_suppression(site_private.email_hash('devolvido@teste.invalid'))$$,
  '42501', 'not_a_site_operator',
  'consulta recusa usuário autenticado que não é operador'
);
select throws_ok(
  $$select public.lookup_site_notification_suppression('nao-e-hash')$$,
  '42501', 'not_a_site_operator',
  'não operador recebe 42501 mesmo com hash inválido (sem oráculo de formato)'
);
select is(
  (select count(*)::integer from site_private.pii_read_audit_log where table_name = 'notification_deliveries'),
  0,
  'tentativa recusada não grava leitura de PII'
);

-- === Operador consulta ===========================================================

set local request.jwt.claims = '{"sub":"e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1","role":"authenticated"}';

select throws_ok(
  $$select public.lookup_site_notification_suppression('nao-e-hash')$$,
  '22023', 'invalid_notification_suppression_input',
  'operador com hash fora do formato recebe 22023'
);
select throws_ok(
  $$select public.lookup_site_notification_suppression(null)$$,
  '22023', 'invalid_notification_suppression_input',
  'operador sem hash recebe 22023'
);

-- Uma chamada por cenário, guardada em tabela temporária: assim a contagem da trilha
-- de leitura abaixo é exata (cada asserção sobre o jsonb não refaz a chamada).
create temp table suppression_probe as
select
  public.lookup_site_notification_suppression(site_private.email_hash('  Devolvido@Teste.Invalid ')) as suppressed_result,
  public.lookup_site_notification_suppression(site_private.email_hash('entregue@teste.invalid')) as clean_result,
  public.lookup_site_notification_suppression(site_private.email_hash('desconhecido@teste.invalid')) as unknown_result;

select is(
  (select suppressed_result ->> 'suppressed' from suppression_probe),
  'true',
  'endereço com bounce e reclamação aparece como suprimido (e-mail normalizado: caixa e espaços)'
);
select is(
  (select suppressed_result ->> 'lastBounceReason' from suppression_probe),
  'Permanent',
  'consulta devolve o último motivo do bounce'
);
select is(
  (select suppressed_result -> 'channels' from suppression_probe),
  '["email"]'::jsonb,
  'consulta devolve o canal em que o endereço falhou'
);
select ok(
  (select (suppressed_result ->> 'bouncedAt') is not null and (suppressed_result ->> 'complainedAt') is not null
   from suppression_probe),
  'consulta devolve quando houve o bounce e quando houve a reclamação'
);
select is(
  (select clean_result ->> 'suppressed' from suppression_probe),
  'false',
  'endereço só com entrega confirmada não está suprimido'
);
select is(
  (select unknown_result ->> 'matchedDeliveries' from suppression_probe),
  '0',
  'endereço desconhecido não tem entrega suprimida'
);
select is(
  (select suppressed_result from suppression_probe),
  public.get_site_notification_suppression(site_private.email_hash('devolvido@teste.invalid')),
  'a porta do operador devolve exatamente o jsonb da RPC de backend'
);
select ok(
  (select suppressed_result::text from suppression_probe) not like '%devolvido@teste.invalid%',
  'a resposta nunca traz o e-mail em claro'
);

-- === Trilha de leitura ===========================================================

select is(
  (select count(*)::integer from site_private.pii_read_audit_log
   where table_name = 'notification_deliveries' and actor_kind = 'operador'
     and performed_by = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1' and subject is null
     and filter = 'suppression_lookup'),
  3,
  'cada consulta bem-sucedida grava um registro de leitura de operador'
);
select is(
  (select row_count from site_private.pii_read_audit_log
   where table_name = 'notification_deliveries' and performed_by = 'e1e1e1e1-e1e1-4e1e-8e1e-e1e1e1e1e1e1'
   order by id limit 1),
  1,
  'o registro guarda o volume de entregas, sem o hash consultado'
);

select * from finish();
rollback;
