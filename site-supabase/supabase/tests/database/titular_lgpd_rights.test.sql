-- F-30: direitos do titular (LGPD art. 18) na Area do Cliente.
-- Cobre grants, security definer com search_path vazio, acesso/informacao,
-- portabilidade (export JSON), correcao de perfil e autoexclusao com delegacao
-- para erase_customer_data (F-31), alem do registro em subject_right_requests.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(50);

-- === Estrutura e grants =========================================================
select has_table('site_private', 'subject_right_requests', 'registro de exercicio de direito existe');
select ok(
  (select count(*) = 0 from site_private.subject_right_requests initial_rows),
  'registro nasce vazio no teste'
);

select has_function_privilege('authenticated', 'public.get_my_data_access()', 'execute', 'authenticated executa get_my_data_access');
select has_function_privilege('authenticated', 'public.export_my_data()', 'execute', 'authenticated executa export_my_data');
select has_function_privilege('authenticated', 'public.correct_my_data(text,text)', 'execute', 'authenticated executa correct_my_data');
select has_function_privilege('authenticated', 'public.delete_my_data()', 'execute', 'authenticated executa delete_my_data');
select ok(not has_function_privilege('anon', 'public.get_my_data_access()', 'execute'), 'anon nao acessa direitos');
select ok(not has_function_privilege('anon', 'public.export_my_data()', 'execute'), 'anon nao exporta dados');
select ok(not has_function_privilege('anon', 'public.correct_my_data(text,text)', 'execute'), 'anon nao corrige perfil');
select ok(not has_function_privilege('anon', 'public.delete_my_data()', 'execute'), 'anon nao autoexclui');
select ok(not has_schema_privilege('authenticated', 'site_private', 'usage'), 'authenticated nao acessa schema privado diretamente');

select ok(
  (select bool_and(prosecdef)
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('get_my_data_access', 'export_my_data', 'correct_my_data', 'delete_my_data')),
  'RPCs de direito sao todas security definer'
);
select ok(
  (select bool_and(array_to_string(proconfig, ',') = 'search_path=""')
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('get_my_data_access', 'export_my_data', 'correct_my_data', 'delete_my_data')),
  'todas as RPCs de direito usam search_path vazio'
);

-- === Fixture: titular autenticado com perfil, pedido e dados ====================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'authenticated', 'authenticated', 'titular@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);
insert into site_private.customer_profiles (user_id, verified_email, display_name, company)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'titular@example.test', 'Nome do Titular', 'Empresa do Titular');

insert into site_private.quote_requests (
  client_request_id, request_hash, source, contact_name, company, email, phone, city, notes, client_submitted_at,
  request_metadata
) values (
  'lgpd-rights-quote-1', repeat('7', 64), 'site-promo-brindes',
  'Nome do Titular', 'Empresa do Titular', 'titular@example.test', '11988887777', 'Sao Paulo',
  'Nota do titular', now(),
  jsonb_build_object(
    'userAgent', 'Mozilla/5.0',
    'campaign', jsonb_build_object('source', 'commemorative_date', 'occasion', jsonb_build_object(
      'id', 'dia-das-maes', 'name', 'Dia das Maes', 'date', '2026-05-10')),
    'briefing', jsonb_build_object('actionName', 'Kit corporativo', 'budgetRange', 'ate-25', 'responseChannel', 'email'),
    'notificationPreferences', jsonb_build_object('emailCopy', true, 'whatsappCopy', false)
  )
);

insert into site_private.quote_items (
  quote_request_id, position, source_product_id, item_key, product_slug, product_name_snapshot,
  sku_snapshot, quantity, minimum_quantity_snapshot, kit_group_id, kit_name_snapshot,
  kit_quantity_snapshot, units_per_kit_snapshot
)
select id, 1, '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111::sem-cor',
  'produto-a', 'Produto A', 'KIT-A', 200, 100,
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Kit do Titular', 100, 2
from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1';

insert into site_private.consent_receipts (request_kind, quote_request_id, accepted, notice_version, client_accepted_at)
select 'quote', id, true, '2026-09-08', now()
from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1';

insert into site_private.proposal_documents (quote_request_id, version, title, storage_path, published_at)
select id, 1, 'Proposta do Titular', 'titular/proposta-1.pdf', now()
from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1';

insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
select id, 'received', 'new', 'Pedido recebido', 'customer'
from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1';

update site_private.quote_requests
set customer_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
where client_request_id = 'lgpd-rights-quote-1';

insert into site_private.customer_selections (customer_user_id, title, product_references, campaign)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Selecao do Titular', '[{"sku":"KIT-A","quantity":10}]'::jsonb, null);

insert into site_private.contact_requests (
  client_request_id, request_hash, source, contact_name, email, phone, message, client_submitted_at
) values (
  'lgpd-rights-contact-1', repeat('6', 64), 'site-promo-brindes-contact',
  'Nome do Titular', 'titular@example.test', '11977776666', 'Quero uma cotacao', now()
);

insert into site_private.quote_adjustment_requests (quote_request_id, requested_by, client_request_id, message)
select id, 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'lgpd-adjust-001', 'Pode aumentar a quantidade?'
from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1';

set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';

-- === Direito de acesso/informacao (art. 18/I) ===================================
select is(
  (select (public.get_my_data_access() ->> 'email')),
  'titular@example.test',
  'acesso informa o e-mail do titular em minusculas'
);
select is(
  (select (public.get_my_data_access() ->> 'requestsCount')::integer),
  1,
  'acesso conta corretamente os pedidos do titular'
);
select is(
  (select public.get_my_data_access() ->> 'selectionsCount')::integer,
  1,
  'acesso conta as selecoes salvas'
);
select is(
  (select public.get_my_data_access() ->> 'consentsCount')::integer,
  1,
  'acesso conta os consentimentos vinculados'
);
select is(
  (select jsonb_array_length(public.get_my_data_access() -> 'rightsExercised')),
  0,
  'histograma de direitos exercidos comeca vazio'
);
select is(
  (select public.get_my_data_access() #>> '{profile,displayName}'),
  'Nome do Titular',
  'acesso expoe o nome do perfil'
);

-- === Direito de portabilidade (export) ==========================================
select is(
  (select public.export_my_data() ->> 'email'),
  'titular@example.test',
  'export identifica o titular pelo e-mail'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'quoteRequests')),
  1,
  'export traz o pedido existente'
);
select is(
  (select public.export_my_data() #>> '{quoteRequests,0,protocol}') is not null,
  true,
  'export preserva o protocolo do pedido'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'quoteRequests' -> 0 -> 'items')),
  1,
  'export traz os itens do pedido'
);
select is(
  (select public.export_my_data() #>> '{quoteRequests,0,items,0,name}'),
  'Produto A',
  'export traz o snapshot nome do item'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'quoteRequests' -> 0 -> 'events')),
  1,
  'export traz a linha do tempo publica'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'quoteRequests' -> 0 -> 'proposals')),
  1,
  'export traz os metadados de propostas'
);
select is(
  (select public.export_my_data() #>> '{quoteRequests,0,proposals,0,title}'),
  'Proposta do Titular',
  'export preserva o titulo da proposta'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'quoteRequests' -> 0 -> 'adjustments')),
  1,
  'export traz os ajustes pedidos'
);
select is(
  (select public.export_my_data() #>> '{quoteRequests,0,adjustments,0,message}'),
  'Pode aumentar a quantidade?',
  'export preserva a mensagem de ajuste'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'selections')),
  1,
  'export traz as selecoes salvas'
);
select is(
  (select public.export_my_data() #>> '{selections,0,title}'),
  'Selecao do Titular',
  'export preserva o fim das selecoes'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'contacts')),
  1,
  'export traz os contatos feitos'
);
select is(
  (select public.export_my_data() #>> '{contacts,0,message}'),
  'Quero uma cotacao',
  'export preserva a mensagem de contato'
);
select is(
  (select jsonb_array_length(public.export_my_data() -> 'consents')),
  1,
  'export traz os consentimentos'
);
select is(
  (select public.export_my_data() #>> '{consents,0,noticeVersion}'),
  '2026-09-08',
  'export preserva a versao do aviso de consentimento'
);
select ok(
  (select public.export_my_data() ->> 'generatedAt') is not null,
  'export carimba a data de geracao'
);

-- === Direito de correcao (art. 18/III) ==========================================
select is(
  (select public.correct_my_data('Nome Atualizado', null) #>> '{displayName}'),
  'Nome Atualizado',
  'correcao atualiza o nome de exibicao'
);
select is(
  (select public.correct_my_data(null, 'Empresa Atualizada') #>> '{company}'),
  'Empresa Atualizada',
  'correcao atualiza a empresa mantendo o nome atual'
);
select is(
  (select count(*)::text from site_private.subject_right_requests where right_type = 'correction'),
  '2',
  'correcao registra o exercicio (linha por invocacao)'
);
select throws_ok(
  $$ select public.correct_my_data('X', null) $$,
  '22023',
  'invalid_profile_fields',
  'nome abaixo do minimo de 2 caracteres e rejeitado'
);
select throws_ok(
  $$ select public.correct_my_data('', null) $$,
  '22023',
  'invalid_profile_fields',
  'sem campo valido para corrigir e rejeitado'
);
select is(
  (select count(*)::text from site_private.subject_right_requests where right_type = 'correction'),
  '2',
  'invocacoes invalidas nao registram exercicio'
);

-- === Direito de eliminacao (autoexclusao) =======================================
create temporary table erasure_lgpd as
  select public.delete_my_data() as result;
select is(
  (select (result ->> 'authUsersDeleted')::integer from erasure_lgpd),
  1,
  'autoexclusao remove a conta Auth via delegacao'
);
select is(
  (select (result ->> 'quotesAnonymized')::integer from erasure_lgpd),
  1,
  'autoexclusao anonimiza o pedido'
);
select ok(
  (select exists (select 1 from site_private.erased_customer_identities)),
  'autoexclusao grava tombstone SHA-256 (trilha juridica duradoura, sem PII)'
);
select ok(
  (select contact_name from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1') = '[apagado a pedido do titular]',
  'autoexclusao anonimiza o nome do contato'
);
select ok(
  (select email from site_private.quote_requests where client_request_id = 'lgpd-rights-quote-1') like '%@erased.invalid',
  'autoexclusao apaga o e-mail do pedido'
);
select ok(
  (select verified_email like 'titular-%@erased.invalid' from site_private.customer_profiles where user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'),
  'autoexclusao anonimiza o e-mail verificado do perfil'
);
select ok(
  (select not exists (select 1 from site_private.customer_selections where customer_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd')),
  'autoexclusao remove as selecoes salvas via trigger do perfil/FK'
);

-- === Regression: nao-autenticado e e-mail nao confirmado =========================
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';
select throws_ok(
  $$ select public.export_my_data() $$,
  '42501',
  'verified_email_required',
  'conta sem e-mail confirmado nao exporta dados'
);

select * from finish();
rollback;