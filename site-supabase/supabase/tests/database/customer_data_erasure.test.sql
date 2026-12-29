-- Etapa 32 do plano de correções: apagamento de titular (LGPD art. 18).

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(70);

select ok(not pg_catalog.has_function_privilege('anon', 'public.erase_customer_data(text, uuid)', 'execute'), 'anon não apaga dados de titular');
select ok(not pg_catalog.has_function_privilege('authenticated', 'public.erase_customer_data(text, uuid)', 'execute'), 'authenticated não apaga dados de titular (operação administrativa)');
select ok(pg_catalog.has_function_privilege('service_role', 'public.erase_customer_data(text, uuid)', 'execute'), 'service_role executa o apagamento');

-- O e-mail já entra normalizado (Etapa 24 exige isso via constraint na própria
-- tabela); quem recebe o valor em maiúsculas/com espaço e precisa normalizar é o
-- PARÂMETRO de erase_customer_data, testado abaixo com 'Fulano@Example.TEST'.
insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, city, notes, client_submitted_at,
  request_metadata
) values (
  'erasure-test-quote-1', repeat('9', 64), 'site-promo-brindes',
  'Fulano de Tal', 'Empresa Fulano', 'fulano@example.test', '11988887777', 'São Paulo', 'Nota pessoal', now(),
  jsonb_build_object(
    'userAgent', 'Mozilla/5.0 (iPhone)',
    'origin', 'https://promo-brindes-v1.vercel.app',
    'campaign', jsonb_build_object('source', 'commemorative_date', 'occasion', jsonb_build_object(
      'id', 'Fulana-de-Tal', 'name', 'Natal da Fulana de Tal', 'date', '2026-12-25')),
    'briefing', jsonb_build_object('actionName', 'Kit de boas-vindas da Fulana', 'budgetRange', 'ate-25', 'responseChannel', 'email'),
    'notificationPreferences', jsonb_build_object('emailCopy', true, 'whatsappCopy', false)
  )
);

insert into site_private.quote_items (
  quote_request_id, position, source_product_id, item_key, product_slug, product_name_snapshot,
  sku_snapshot, quantity, minimum_quantity_snapshot, kit_group_id, kit_name_snapshot,
  kit_quantity_snapshot, units_per_kit_snapshot, kit_box_name_snapshot, kit_message_snapshot,
  kit_custom_packaging_snapshot
)
select id, 1, '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111::sem-cor',
  'produto-a', 'Produto A', 'KIT-A', 200, 100,
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Kit da Fulana de Tal', 100, 2,
  'Caixa Media', 'Para a Fulana de Tal, CPF 000.000.000-00', true
from site_private.quote_requests where client_request_id = 'erasure-test-quote-1';

insert into site_private.quote_items (
  quote_request_id, position, source_product_id, item_key, product_slug, product_name_snapshot,
  sku_snapshot, quantity, minimum_quantity_snapshot, kit_group_id, kit_name_snapshot,
  kit_quantity_snapshot, units_per_kit_snapshot, kit_box_name_snapshot, kit_message_snapshot,
  kit_custom_packaging_snapshot
)
select id, 2, '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222::sem-cor',
  'produto-b', 'Produto B', 'KIT-B', 100, 50,
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Kit da Fulana de Tal', 100, 1,
  'Caixa Media', 'Para a Fulana de Tal, CPF 000.000.000-00', true
from site_private.quote_requests where client_request_id = 'erasure-test-quote-1';

insert into site_private.contact_requests (
  client_request_id, request_hash, source, contact_name, email, phone, message, client_submitted_at
) values (
  'erasure-test-contact-1', repeat('8', 64), 'site-promo-brindes-contact',
  'Fulano de Tal', 'fulano@example.test', '11977776666', 'Meu CPF é 000.000.000-00', now()
);

insert into site_private.proposal_documents (quote_request_id, version, title, storage_path, published_at)
select id, 1, 'Proposta Fulano', 'fulano/proposta-1.pdf', now()
from site_private.quote_requests where client_request_id = 'erasure-test-quote-1';

-- customer_profiles: cobre o ramo da função que o teste original nunca exercitava —
-- inclusive o fix de precedência de operador do idempotente (profile.verified_email
-- !~ '^titular-...' em vez de <> v_email or (...), que causava reprocessamento).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'authenticated', 'authenticated', 'fulano@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
insert into site_private.customer_profiles (user_id, verified_email, display_name, company)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'fulano@example.test', 'Fulano de Tal', 'Empresa Fulano');
update site_private.quote_requests
set customer_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
where client_request_id = 'erasure-test-quote-1';
insert into site_private.quote_adjustment_requests (
  quote_request_id, requested_by, client_request_id, message
)
select id, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'erasure-adjustment-001', 'Meu documento é 000.000.000-00'
from site_private.quote_requests where client_request_id = 'erasure-test-quote-1';
insert into site_private.customer_briefing_assets (
  customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
) values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'logo', 'logo.png',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-logo.png',
  'image/png', 128
);

update site_private.notification_deliveries delivery set
  status = 'processing', attempts = delivery.attempts + 1, claimed_at = now(),
  lease_token = gen_random_uuid(), lease_expires_at = now() + interval '5 minutes',
  updated_at = now()
where delivery.request_kind = 'quote'
  and delivery.audience = 'customer'
  and delivery.channel = 'email'
  and delivery.request_id = (
    select id from site_private.quote_requests where client_request_id = 'erasure-test-quote-1'
  );

-- O ajuste some pelo cascade da conta Auth; o id fica guardado para conferir a
-- entrega dele depois do apagamento.
select set_config('pgtap.erasure_adjustment_id', (
  select id::text from site_private.quote_adjustment_requests where client_request_id = 'erasure-adjustment-001'
), true);

create temporary table erasure_result as select public.erase_customer_data('  Fulano@Example.TEST  ') as result;

select is((select (result ->> 'quotesAnonymized')::integer from erasure_result), 1, 'anonimiza 1 quote_request (e-mail com espaço/maiúsculas normalizado na entrada)');
select is((select (result ->> 'contactsAnonymized')::integer from erasure_result), 1, 'anonimiza 1 contact_request');
select is((select (result ->> 'profilesAnonymized')::integer from erasure_result), 1, 'anonimiza 1 customer_profiles');
select is((select (result ->> 'proposalDocumentsDeleted')::integer from erasure_result), 1, 'apaga 1 proposal_document');
select is((select (result ->> 'authUsersDeleted')::integer from erasure_result), 1, 'remove a conta Auth e invalida as sessões por cascade');
select is((select (result ->> 'storagePathsQueued')::integer from erasure_result), 1, 'enfileira o blob da proposta antes de apagar o metadado');
select is((select jsonb_array_length(result -> 'storagePathsToRemove') from erasure_result), 0, 'nao manda o chamador remover arquivo: o pedido bloqueia (20261227060000)');
select is(
  (select row_data ->> 'storage_path' from site_private.customer_data_vault where source_table = 'proposal_documents' and protocol = (select result ->> 'protocol' from erasure_result)),
  'fulano/proposta-1.pdf',
  'o caminho do arquivo fica no cofre, com o protocolo'
);
select is(
  (select bucket from site_private.storage_deletion_queue where object_path = 'fulano/proposta-1.pdf'),
  'customer-proposals',
  'proposta fica na fila transacional de exclusão do bucket correto'
);

select is(
  (select contact_name from site_private.quote_requests where client_request_id = 'erasure-test-quote-1'),
  '[apagado a pedido do titular]',
  'quote_requests.contact_name anonimizado'
);
select is(
  (select city from site_private.quote_requests where client_request_id = 'erasure-test-quote-1'),
  null,
  'quote_requests.city removido (não é preservado, ao contrário de id/protocol/created_at)'
);
select ok(
  (select protocol from site_private.quote_requests where client_request_id = 'erasure-test-quote-1') is not null,
  'protocol é preservado (integridade referencial / evidência de conformidade, não é PII)'
);

select ok(
  (select request_metadata #>> '{briefing,actionName}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1') is null,
  'briefing.actionName (texto digitado no formulario) e apagado'
);
select ok(
  (select request_metadata #>> '{campaign,occasion,name}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1') is null,
  'campaign.occasion.name (texto do parametro ocasiao_nome) e apagado'
);
select ok(
  (select request_metadata #>> '{campaign,occasion,id}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1') is null,
  'campaign.occasion.id tambem e apagado: nao e slug de catalogo, e texto de ate 80 caracteres so filtrado por charset (api/_lib/contracts.ts:206-207 aceita Fulana-de-Tal)'
);
select is(
  (select request_metadata #>> '{briefing,budgetRange}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  'ate-25',
  'enum operacional de briefing e preservado'
);
select is(
  (select request_metadata #>> '{campaign,occasion,date}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  '2026-12-25',
  'data de calendario da ocasiao e preservada (nao e texto livre)'
);
select is(
  (select request_metadata #>> '{campaign,source}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  'commemorative_date',
  'enum de origem da campanha e preservado'
);

select is(
  (select request_metadata #>> '{notificationPreferences,whatsappCopy}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  'false',
  'preferencia de notificacao e preservada'
);
select is(
  (select jsonb_typeof(request_metadata) from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  'object',
  'request_metadata continua objeto (CHECK jsonb_typeof, 20260908230000:26)'
);
select is(
  (select request_metadata #>> '{userAgent}' from site_private.quote_requests
   where client_request_id = 'erasure-test-quote-1'),
  'Mozilla/5.0 (iPhone)',
  'chave tecnica de rastreio e preservada (fora do escopo de texto do titular)'
);

select is(
  (select count(distinct kit_name_snapshot) from site_private.quote_items item
   join site_private.quote_requests request on request.id = item.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'),
  1::bigint,
  'o kit inteiro recebe um unico placeholder (invariante de um nome por kit_group)'
);
select is(
  (select min(kit_name_snapshot) from site_private.quote_items item
   join site_private.quote_requests request on request.id = item.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'),
  '[apagado a pedido do titular]',
  'kit_name_snapshot e substituido por texto, nao anulado (quote_items_kit_composition_check)'
);

-- Z-174: o recado que vai dentro da caixa e texto livre do titular, do mesmo
-- tipo que ja derrubou `notes` e a mensagem do contato (um CPF cabe nele).
-- Sem a anonimizacao ele sobreviveria ao apagamento e seguiria saindo em
-- get_my_quote_request e na fila de notificacao.
select is(
  (select min(kit_message_snapshot) from site_private.quote_items item
   join site_private.quote_requests request on request.id = item.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'),
  '[apagado a pedido do titular]',
  'kit_message_snapshot e anonimizado junto do nome do kit'
);
select ok(
  not exists (select 1 from site_private.quote_items item
   join site_private.quote_requests request on request.id = item.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'
     and item.kit_message_snapshot like '%000.000.000-00%'),
  'nenhum recado de caixa guarda dado do titular apos o apagamento'
);
-- A caixa vem do catalogo de caixas, nao do titular: continua legivel para o
-- comercial reconstituir o historico do pedido.
select is(
  (select min(kit_box_name_snapshot) from site_private.quote_items item
   join site_private.quote_requests request on request.id = item.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'),
  'Caixa Media',
  'nome da caixa sobrevive ao apagamento (escolha de catalogo, nao dado do titular)'
);

select is(
  (select count(*) from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'quote'
     and request.client_request_id = 'erasure-test-quote-1'
     and delivery.status in ('pending', 'failed', 'processing')),
  1::bigint,
  'MG5: a unica reivindicavel que sobra e a processing com lease vivo (envio incerto, guarda do nucleo)'
);
select is(
  (select (result ->> 'notificationsCancelled')::integer from erasure_result),
  3,
  'MG5: notificationsCancelled conta o alerta comercial do pedido, o contato e o ajuste; a de lease vivo nao entra'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.contact_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'contact' and request.client_request_id = 'erasure-test-contact-1'),
  'cancelled',
  'MG5: alerta de contato pendente sai da fila no ato do apagamento'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   where delivery.request_kind = 'adjustment'
     and delivery.request_id = current_setting('pgtap.erasure_adjustment_id')::uuid),
  'cancelled',
  'MG5: alerta de ajuste pendente sai da fila mesmo com o ajuste apagado pelo cascade'
);
select is(
  (select count(*) from site_private.quote_request_events event
   join site_private.quote_requests request on request.id = event.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1' and event.event_type = 'data_erased'),
  1::bigint,
  'D10: um evento data_erased por pedido anonimizado'
);
select ok(
  (select bool_and(event.audience = 'internal' and event.description is null
     and event.title ~ '^Dados bloqueados a pedido do titular \(protocolo BL[0-9]{6}-[0-9A-F]{8}\)$')
   from site_private.quote_request_events event
   join site_private.quote_requests request on request.id = event.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1' and event.event_type = 'data_erased'),
  'D10: o evento e interno, com titulo fixo e sem descricao'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where request.client_request_id = 'erasure-test-quote-1'
     and delivery.request_kind = 'quote' and delivery.audience = 'customer' and delivery.channel = 'email'),
  'processing',
  'MG5: entrega de orcamento em processing com lease vivo fica para a reconciliacao, nao e cancelada'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where request.client_request_id = 'erasure-test-quote-1'
     and delivery.request_kind = 'quote' and delivery.audience = 'commercial_team'),
  'cancelled',
  'MG5: alerta comercial pendente do pedido sai da fila no ato do apagamento'
);
select is(
  (select customer_user_id from site_private.quote_requests where client_request_id = 'erasure-test-quote-1'),
  null,
  'vínculo reversível com a conta apagada é removido'
);
select is(
  (select count(*) from site_private.proposal_documents document
   join site_private.quote_requests request on request.id = document.quote_request_id
   where request.client_request_id = 'erasure-test-quote-1'),
  0::bigint,
  'proposal_documents da linha foi apagado'
);

select is(
  (select message from site_private.contact_requests where client_request_id = 'erasure-test-contact-1'),
  '[apagado a pedido do titular]',
  'texto livre do contato é removido'
);
select is(
  (select count(*) from site_private.quote_adjustment_requests where client_request_id = 'erasure-adjustment-001'),
  0::bigint,
  'pedido de ajuste e seu texto livre desaparecem pelo cascade da conta Auth'
);
select is(
  (select count(*) from auth.users where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  0::bigint,
  'conta Auth foi apagada'
);
select is(
  (select count(*) from site_private.customer_profiles where user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  0::bigint,
  'perfil desaparece pelo cascade do Auth sem deixar vínculo reversível'
);
select is(
  (select bucket from site_private.storage_deletion_queue where object_path like 'dddddddd-dddd-4ddd-8ddd-dddddddddddd/%'),
  'customer-briefing-assets',
  'anexo privado fica enfileirado antes do cascade'
);
select is(
  (select count(*) from site_private.erased_customer_identities),
  1::bigint,
  'tombstone irreversível do e-mail normalizado é preservado sem guardar o e-mail'
);

-- Idempotência: reexecutar para o mesmo e-mail não reprocessa linhas já anonimizadas.
create temporary table erasure_result_2 as select public.erase_customer_data('fulano@example.test') as result;
select is((select (result ->> 'quotesAnonymized')::integer from erasure_result_2), 0, 'segunda execução é idempotente: 0 quotes reprocessadas');
select is((select (result ->> 'contactsAnonymized')::integer from erasure_result_2), 0, 'segunda execução é idempotente: 0 contacts reprocessados');
select is(
  (select (result ->> 'profilesAnonymized')::integer from erasure_result_2), 0,
  'segunda execução é idempotente: 0 profiles reprocessados (cobre o fix de precedência do operador nesta sessão)'
);
select is(
  (select (result ->> 'notificationsCancelled')::integer from erasure_result_2), 0,
  'segunda execucao: 0 entregas canceladas porque o conjunto de orcamentos alcancaveis pelo e-mail ja esta vazio (a primeira trocou email por titular-...@erased.invalid e zerou customer_user_id)'
);

select is(
  (select count(*) from site_private.quote_request_events where event_type = 'data_erased'),
  1::bigint,
  'D10: segunda execucao nao duplica o evento data_erased'
);

-- O titular nao ve o evento: get_my_quote_request so devolve audience customer.
-- O pedido apagado nao tem mais dono; um leitor e vinculado so para a leitura.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'abababab-abab-4bab-8bab-abababababab',
  'authenticated', 'authenticated', 'leitor-d10@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
update site_private.quote_requests set customer_user_id = 'abababab-abab-4bab-8bab-abababababab'
where client_request_id = 'erasure-test-quote-1';
set local request.jwt.claims = '{"sub":"abababab-abab-4bab-8bab-abababababab","role":"authenticated"}';
select is(
  (select count(*) from jsonb_array_elements(public.get_my_quote_request(
     (select id from site_private.quote_requests where client_request_id = 'erasure-test-quote-1')
   ) -> 'events') event where event ->> 'type' = 'data_erased'),
  0::bigint,
  'D10: get_my_quote_request nao mostra o evento data_erased ao cliente'
);
update site_private.quote_requests set customer_user_id = null
where client_request_id = 'erasure-test-quote-1';
set local request.jwt.claims = '';

select throws_like(
  $$ select public.erase_customer_data('nao-e-email') $$,
  '%invalid_erasure_email%',
  'e-mail fora do formato mínimo é rejeitado'
);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'authenticated', 'authenticated', 'fulano@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';

-- BUG 0002: a nova conta não é mais bloqueada por completo. O tombstone preserva
-- a barreira contra o histórico ANTERIOR ao apagamento (os pedidos anonimizados
-- não são alcançáveis), mas um pedido comprovadamente posterior ao erased_at
-- pode ser associado. Sem pedido novo, o claim retorna 0 em vez de levantar.
select is(
  (select (public.claim_my_quote_requests() ->> 'claimed')::integer),
  0,
  'conta recriada com o mesmo e-mail não é bloqueada por identity_erased e reivindica 0 pedidos (histórico anterior inacessível)'
);

-- Pedido novo enviado DEPOIS do apagamento pode ser associado à conta recriada.
-- O claim compara created_at (server-side) com o erased_at. Para provar que um
-- relógio atrasado no navegador não oculta o pedido, client_submitted_at fica
-- estritamente ANTES do erased_at (now() é constante na transação, então usamos
-- now() - 1 minute para ser anterior) enquanto created_at fica comprovadamente
-- DEPOIS (now() + 1 minute). Se o claim usasse client_submitted_at, não
-- associaria (relógio atrasado); usando created_at, associa (BUG 0002/Dev).
insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, city, notes, client_submitted_at,
  created_at, request_metadata
) values (
  'erasure-test-quote-after', repeat('7', 64), 'site-promo-brindes',
  'Novo Titular', 'Empresa Nova', 'fulano@example.test', '11999998888', 'São Paulo', 'Pedido pós-exclusão',
  now() - interval '1 minute',
  now() + interval '1 minute',
  jsonb_build_object('campaign', jsonb_build_object('source', 'commemorative_date'), 'briefing', jsonb_build_object('actionName', 'Kit pós-exclusão', 'budgetRange', 'ate-25'))
);
select is(
  (select (public.claim_my_quote_requests() ->> 'claimed')::integer),
  1,
  'pedido posterior ao erased_at é associado à conta recriada'
);

-- BUG 0002/Dev (bPS1): a autoexclusao (p_user_id fornecido) tambem alcança um
-- orçamento ainda nao vinculado (customer_user_id null) com o e-mail do titular.
insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, city, notes, client_submitted_at,
  request_metadata
) values (
  'erasure-test-quote-unbound', repeat('5', 64), 'site-promo-brindes',
  'Sem Conta', 'Empresa Orfã', 'fulano@example.test', '11955554444', 'São Paulo', 'Pedido sem vínculo', now(),
  jsonb_build_object('briefing', jsonb_build_object('actionName', 'Kit sem conta', 'budgetRange', 'ate-25'))
);
create temporary table erasure_result_unbound as
  select public.erase_customer_data('fulano@example.test', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee') as result;
select is(
  (select (result ->> 'quotesAnonymized')::integer from erasure_result_unbound),
  2,
  'autoexclusao anonimiza o orçamento reivindicado (customer_user_id do titular) e o ainda nao vinculado (customer_user_id null) com o e-mail do titular'
);
select is(
  (select contact_name from site_private.quote_requests where client_request_id = 'erasure-test-quote-unbound'),
  '[apagado a pedido do titular]',
  'orçamento órfão é anonimizado na autoexclusão'
);

-- === MG5: limpeza imediata da fila e da trilha comercial =======================
-- Os cancelamentos passam pelo nucleo cancel_ineligible_notification_backlog: a
-- entrega ja enviada nao muda e a que esta em processing com lease vivo fica para
-- a reconciliacao (o mesmo guarda do corte de backlog).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  'authenticated', 'authenticated', 'beltrano@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at,
  customer_user_id
) values (
  'erasure-mg5-quote', repeat('4', 64), 'site-promo-brindes',
  'Beltrano', 'Empresa Beltrano', 'beltrano@example.test', '11944443333', now(),
  'ffffffff-ffff-4fff-8fff-ffffffffffff'
);
insert into site_private.quote_adjustment_requests (quote_request_id, requested_by, client_request_id, message)
select id, 'ffffffff-ffff-4fff-8fff-ffffffffffff', 'erasure-mg5-adjustment', 'Trocar a cor do kit'
from site_private.quote_requests where client_request_id = 'erasure-mg5-quote';
select set_config('pgtap.mg5_adjustment_id', (
  select id::text from site_private.quote_adjustment_requests where client_request_id = 'erasure-mg5-adjustment'
), true);
insert into site_private.commercial_audit_log (actor_label, action, quote_request_id, detail)
select 'Operador MG5', 'adjustment_replied', id, jsonb_build_object(
  'adjustmentId', current_setting('pgtap.mg5_adjustment_id'), 'status', 'in_progress',
  'response', 'Beltrano, ajustamos a cor para a Empresa Beltrano')
from site_private.quote_requests where client_request_id = 'erasure-mg5-quote';

insert into site_private.contact_requests (
  client_request_id, request_hash, source, contact_name, email, phone, message, client_submitted_at
) values
  ('erasure-mg5-contact-pending', repeat('3', 64), 'site-promo-brindes-contact',
   'Beltrano', 'beltrano@example.test', '11944443333', 'Contato pendente', now()),
  ('erasure-mg5-contact-sent', repeat('2', 64), 'site-promo-brindes-contact',
   'Beltrano', 'beltrano@example.test', '11944443333', 'Contato enviado', now()),
  ('erasure-mg5-contact-processing', repeat('1', 64), 'site-promo-brindes-contact',
   'Beltrano', 'beltrano@example.test', '11944443333', 'Contato em envio', now());

update site_private.notification_deliveries delivery set
  status = 'processing', attempts = delivery.attempts + 1, claimed_at = now(),
  lease_token = gen_random_uuid(), lease_expires_at = now() + interval '5 minutes', updated_at = now()
from site_private.contact_requests request
where delivery.request_kind = 'contact' and delivery.request_id = request.id
  and request.client_request_id in ('erasure-mg5-contact-sent', 'erasure-mg5-contact-processing');
update site_private.notification_deliveries delivery set
  status = 'sent', lease_token = null, lease_expires_at = null, updated_at = now()
from site_private.contact_requests request
where delivery.request_kind = 'contact' and delivery.request_id = request.id
  and request.client_request_id = 'erasure-mg5-contact-sent';

-- MG5: envio incerto pelo outro guarda do nucleo — lease JA VENCIDO, mas
-- last_error_code = 'whatsapp_dispatch_started' sem provider_message_id. O
-- UPDATE direto que esta migration remove cancelava esta entrega, apagando o
-- unico rastro de que a mensagem pode ter saido.
insert into site_private.notification_deliveries (
  request_kind, request_id, channel, audience, status, next_attempt_at,
  claimed_at, lease_token, lease_expires_at, last_error_code
)
select 'quote', request.id, 'whatsapp', 'customer', 'processing', now(),
       now() - interval '20 minutes', gen_random_uuid(), now() - interval '5 minutes',
       'whatsapp_dispatch_started'
from site_private.quote_requests request where request.client_request_id = 'erasure-mg5-quote';

create temporary table erasure_result_mg5 as select public.erase_customer_data('beltrano@example.test') as result;

select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.contact_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'contact' and request.client_request_id = 'erasure-mg5-contact-pending'),
  'cancelled',
  'MG5: alerta de contato pendente fica cancelled'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.contact_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'contact' and request.client_request_id = 'erasure-mg5-contact-sent'),
  'sent',
  'MG5: entrega ja enviada nao muda'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.contact_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'contact' and request.client_request_id = 'erasure-mg5-contact-processing'),
  'processing',
  'MG5: entrega em processing com lease vivo fica para a reconciliacao (guarda do nucleo)'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   where delivery.request_kind = 'adjustment'
     and delivery.request_id = current_setting('pgtap.mg5_adjustment_id')::uuid),
  'cancelled',
  'MG5: alerta de ajuste pendente fica cancelled'
);
select is(
  (select delivery.status from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'quote' and request.client_request_id = 'erasure-mg5-quote'
     and delivery.channel = 'whatsapp'),
  'processing',
  'MG5: entrega de orcamento com whatsapp_dispatch_started e sem provider_message_id nao e cancelada, mesmo com lease vencido'
);
select is(
  (select count(*) from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'quote' and request.client_request_id = 'erasure-mg5-quote'
     and delivery.channel = 'email' and delivery.status = 'cancelled'),
  2::bigint,
  'MG5: as duas entregas de e-mail pendentes do pedido sao canceladas pelo nucleo'
);
select is(
  (select count(*) from site_private.admin_audit_log
   where table_name = 'notification_deliveries' and performed_by = 'erase_customer_data'
     and application_name = 'cancel_ineligible_notification_backlog: apagamento a pedido do titular'
     and row_id in (
       select delivery.id::text from site_private.notification_deliveries delivery
       join site_private.quote_requests request on request.id = delivery.request_id
       where delivery.request_kind = 'quote' and request.client_request_id = 'erasure-mg5-quote')),
  2::bigint,
  'MG5: o cancelamento de cada entrega de orcamento deixa trilha em admin_audit_log com o motivo'
);
select is(
  (select (result ->> 'notificationsCancelled')::integer from erasure_result_mg5),
  (select count(*)::integer from site_private.notification_deliveries delivery
   join site_private.quote_requests request on request.id = delivery.request_id
   where delivery.request_kind = 'quote' and request.client_request_id = 'erasure-mg5-quote'
     and delivery.status = 'cancelled') + 2,
  'MG5: notificationsCancelled soma as entregas do pedido, o contato pendente e o ajuste'
);
select is(
  (select count(*) from site_private.admin_audit_log
   where table_name = 'notification_deliveries' and performed_by = 'erase_customer_data'
     and application_name = 'cancel_ineligible_notification_backlog: apagamento a pedido do titular'
     and row_id in (
       select delivery.id::text from site_private.notification_deliveries delivery
       where (delivery.request_kind = 'adjustment'
              and delivery.request_id = current_setting('pgtap.mg5_adjustment_id')::uuid)
          or (delivery.request_kind = 'contact' and delivery.request_id = (
                select id from site_private.contact_requests
                where client_request_id = 'erasure-mg5-contact-pending')))),
  2::bigint,
  'MG5: cada cancelamento de contato e de ajuste deixa trilha em admin_audit_log'
);
select is(
  (select log.detail ->> 'response' from site_private.commercial_audit_log log
   join site_private.quote_requests request on request.id = log.quote_request_id
   where request.client_request_id = 'erasure-mg5-quote'),
  '[apagado a pedido do titular]',
  'MG5: a resposta do operador no log comercial vira o marcador'
);
select is(
  (select log.detail ->> 'adjustmentId' from site_private.commercial_audit_log log
   join site_private.quote_requests request on request.id = log.quote_request_id
   where request.client_request_id = 'erasure-mg5-quote'),
  current_setting('pgtap.mg5_adjustment_id'),
  'MG5: as demais chaves do detail sao preservadas'
);

-- D10, regra de nao duplicar: a 2a chamada acima nao alcanca nenhum pedido (o
-- e-mail ja virou titular-...@erased.invalid), entao nao exercita o filtro. Aqui a
-- chamada ALCANCA um pedido ja anonimizado (customer_user_id ainda preenchido):
-- ele entra em v_quote_ids, mas nao em v_erased_ids, e nao ganha evento.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd',
  'authenticated', 'authenticated', 'repetido-d10@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at,
  customer_user_id
) values (
  'erasure-d10-already-erased', repeat('5', 64), 'site-promo-brindes',
  '[apagado a pedido do titular]', '[apagado a pedido do titular]', 'titular-d10d10d10d10d10d@erased.invalid',
  '00000000000', now(), 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'
);
create temporary table erasure_result_d10 as select public.erase_customer_data('repetido-d10@example.test') as result;
select is(
  (select (result ->> 'quotesAnonymized')::integer from erasure_result_d10), 0,
  'D10: pedido ja anonimizado alcancado pela chamada nao e reanonimizado'
);
select is(
  (select count(*) from site_private.quote_request_events event
   join site_private.quote_requests request on request.id = event.quote_request_id
   where request.client_request_id = 'erasure-d10-already-erased' and event.event_type = 'data_erased'),
  0::bigint,
  'D10: pedido ja anonimizado alcancado pela chamada nao ganha evento data_erased'
);

-- Todos os tipos validos de evento continuam aceitos (pega regressao quando outra
-- migration recriar o check sem um deles).
select lives_ok(
  $$ insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
     select request.id, kind.event_type, 'Evento de teste ' || kind.event_type, 'internal'
     from site_private.quote_requests request
     cross join (values ('received'), ('status_changed'), ('message'), ('proposal_published'),
                        ('adjustment_requested'), ('data_erased')) as kind(event_type)
     where request.client_request_id = 'erasure-mg5-quote' $$,
  'os 6 event_type validos sao aceitos pelo check'
);

select * from finish();
rollback;
