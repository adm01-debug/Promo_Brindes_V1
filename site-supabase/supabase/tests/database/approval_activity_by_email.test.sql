-- Z-218: o vendedor consulta pelo e-mail do pedido o que o link de aprovacao recebeu
-- (public.approval_activity_for_email_hash, 20261229120000).
--
-- Cobre os grants, a recusa em runtime (sem JWT e nao operador, antes de validar o hash -- a
-- funcao nao vira oraculo de existencia nem de formato), a validacao do hash, a leitura dos
-- eventos ligados ao e-mail, o isolamento entre e-mails, a contagem de links e o registro na
-- trilha de PII.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(20);

-- === Estrutura e grants ==========================================================

select has_function('public', 'approval_activity_for_email_hash', array['text'],
  'consulta de aprovacao por e-mail do operador existe');
select ok(not pg_catalog.has_function_privilege('anon', 'public.approval_activity_for_email_hash(text)', 'execute'),
  'anon nao consulta a aprovacao pela porta do operador');
select ok(not pg_catalog.has_function_privilege('site_api', 'public.approval_activity_for_email_hash(text)', 'execute'),
  'site_api nao usa a porta do operador');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.approval_activity_for_email_hash(text)', 'execute'),
  'authenticated chama a consulta (a checagem de operador fica dentro)');
select ok(pg_catalog.has_function_privilege('service_role', 'public.approval_activity_for_email_hash(text)', 'execute'),
  'service_role tem o grant de execucao');

-- === Fixtures ====================================================================

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'operador-aprovacao@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now()),
  ('f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cliente-aprovacao@teste.invalid', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now());

insert into site_private.commercial_operators (user_id, display_name)
values ('f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1', 'Comercial Aprovacao');

-- Dois links: um do cliente da fixture, outro de outra pessoa (para provar o isolamento).
-- O formato de `items` e o do contrato do link ({id, q} — 20260922210000): item em {sku, quantity} e recusado com invalid_kit_reference_set.
insert into site_private.shared_selections (token, management_token_hash, items, person_email_sha256, expires_at)
values
  ('c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', repeat('a', 64),
   jsonb_build_array(jsonb_build_object('id', '11111111-1111-4111-8111-111111111111', 'q', 10)),
   site_private.email_hash('cliente-aprovacao@teste.invalid'), now() + interval '7 days'),
  ('c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2', repeat('b', 64),
   jsonb_build_array(jsonb_build_object('id', '22222222-2222-4222-8222-222222222222', 'q', 5)),
   site_private.email_hash('outra-pessoa@teste.invalid'), now() + interval '7 days'),
  -- Link sem dono: existe, mas nao esta ligado a e-mail nenhum.
  ('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', repeat('c', 64),
   jsonb_build_array(jsonb_build_object('id', '33333333-3333-4333-8333-333333333333', 'q', 1)),
   null, now() + interval '7 days');

insert into site_private.approval_events (token, acao, nome_opcional, item_ref, created_at)
values
  ('c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', 'aprovo', 'Ana Souza', null, '2026-12-25 17:30:00+00'),
  ('c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1', 'aprovo-com-ressalva', null, 'sku-1', '2026-12-26 09:00:00+00'),
  ('c2c2c2c2-c2c2-4c2c-8c2c-c2c2c2c2c2c2', 'quero-mudar', 'Beto', null, '2026-12-26 10:00:00+00'),
  ('c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3', 'aprovo', 'Link Sem Dono', null, '2026-12-26 11:00:00+00');

-- === Recusa em runtime ===========================================================

select throws_ok(
  $$select public.approval_activity_for_email_hash(site_private.email_hash('cliente-aprovacao@teste.invalid'))$$,
  '42501', 'authentication_required',
  'consulta recusa chamador sem autenticacao'
);

set local request.jwt.claims = '{"sub":"f2f2f2f2-f2f2-4f2f-8f2f-f2f2f2f2f2f2","role":"authenticated"}';

select throws_ok(
  $$select public.approval_activity_for_email_hash(site_private.email_hash('cliente-aprovacao@teste.invalid'))$$,
  '42501', 'not_a_site_operator',
  'consulta recusa usuario autenticado que nao e operador'
);
select throws_ok(
  $$select public.approval_activity_for_email_hash('nao-e-hash')$$,
  '42501', 'not_a_site_operator',
  'nao operador recebe 42501 mesmo com hash invalido (sem oraculo de formato)'
);
select is(
  (select count(*)::integer from site_private.pii_read_audit_log where table_name = 'approval_events'),
  0,
  'tentativa recusada nao grava leitura de PII'
);

-- === Operador consulta ===========================================================

set local request.jwt.claims = '{"sub":"f1f1f1f1-f1f1-4f1f-8f1f-f1f1f1f1f1f1","role":"authenticated"}';

select throws_ok(
  $$select public.approval_activity_for_email_hash('nao-e-hash')$$,
  '22023', 'invalid_approval_email_hash',
  'operador com hash fora do formato recebe 22023'
);
select throws_ok(
  $$select public.approval_activity_for_email_hash(null)$$,
  '22023', 'invalid_approval_email_hash',
  'operador sem hash recebe 22023'
);

create temp table approval_probe as
select
  public.approval_activity_for_email_hash(site_private.email_hash('  Cliente-Aprovacao@Teste.Invalid ')) as cliente_result,
  public.approval_activity_for_email_hash(site_private.email_hash('ninguem@teste.invalid')) as vazio_result;

select is(jsonb_array_length((select cliente_result ->> 'eventos' from approval_probe)::jsonb), 2,
  'acha as duas respostas do link do cliente');
select is((select cliente_result ->> 'links' from approval_probe)::integer, 1,
  'conta so o link ligado a este e-mail');
select is((select cliente_result -> 'eventos' -> 0 ->> 'acao' from approval_probe), 'aprovo-com-ressalva',
  'evento mais recente vem primeiro');
select is((select cliente_result -> 'eventos' -> 0 ->> 'item' from approval_probe), 'sku-1',
  'guarda o item da ressalva');
select is((select cliente_result -> 'eventos' -> 1 ->> 'nome' from approval_probe), 'Ana Souza',
  'guarda o nome de quem aprovou');
select is((select cliente_result -> 'eventos' -> 0 ->> 'selecao' from approval_probe), 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1',
  'identifica a selecao respondida');
select is(jsonb_array_length((select vazio_result ->> 'eventos' from approval_probe)::jsonb), 0,
  'e-mail sem link nao recebe resposta de ninguem');
select is((select vazio_result ->> 'links' from approval_probe)::integer, 0,
  'e-mail sem link conta zero links');

select is(
  (select count(*)::integer from site_private.pii_read_audit_log
    where table_name = 'approval_events' and filter = 'approval_activity_by_person'),
  2,
  'cada consulta do operador grava uma leitura na trilha de PII'
);

select * from finish();

rollback;