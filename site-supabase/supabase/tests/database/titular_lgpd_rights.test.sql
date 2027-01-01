-- F-30: direitos do titular LGPD — acesso, exportacao, correcao e autoexclusao.
-- MG6/MG7: retirada de consentimento (WhatsApp e contato comercial) e correcao do
-- telefone de um pedido em aberto.
-- Espelha os fixtures de customer_portal.test.sql e customer_data_erasure.test.sql.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(155);

-- === Estrutura da trilha =========================================================
select has_table('site_private', 'subject_right_requests', 'trilha de exercicio de direito existe');
select has_column('site_private', 'subject_right_requests', 'subject_user_id', 'trilha vincula a conta');
select has_column('site_private', 'subject_right_requests', 'right_type', 'trilha registra o tipo de direito');
select col_has_check('site_private', 'subject_right_requests', 'right_type', 'coluna right_type tem constraint check');
select ok(
  (select string_agg(pg_get_constraintdef(c.oid), ' ') from pg_catalog.pg_constraint c
    join pg_catalog.pg_class r on r.oid = c.conrelid
    join pg_catalog.pg_namespace ns on ns.oid = r.relnamespace
    where ns.nspname = 'site_private' and r.relname = 'subject_right_requests' and c.contype = 'c')
   ilike '%access%export%correct%delete%revoke_consent%',
  'right_type so permite access, export, correct, delete e revoke_consent'
);

-- === Grants e hardening ==========================================================
select ok(not pg_catalog.has_schema_privilege('authenticated', 'site_private', 'usage'), 'authenticated nao acessa schema privado');
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.subject_right_requests', 'select'), 'authenticated nao le trilha diretamente');
select ok(pg_catalog.has_table_privilege('service_role', 'site_private.subject_right_requests', 'select'), 'service_role le a trilha');

select ok(pg_catalog.has_function_privilege('authenticated', 'public.get_my_data_access()', 'execute'), 'authenticated confere tratamento');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.export_my_data()', 'execute'), 'authenticated exporta seus dados');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.correct_my_data(text,text)', 'execute'), 'authenticated corrige perfil');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.delete_my_data()', 'execute'), 'authenticated autoexclui');
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_my_data_access()', 'execute'), 'anon nao confere tratamento');
select ok(not pg_catalog.has_function_privilege('anon', 'public.export_my_data()', 'execute'), 'anon nao exporta');
select ok(not pg_catalog.has_function_privilege('anon', 'public.correct_my_data(text,text)', 'execute'), 'anon nao corrige');
select ok(not pg_catalog.has_function_privilege('anon', 'public.delete_my_data()', 'execute'), 'anon nao autoexclui');

select ok(
  (select bool_and(p.prosecdef and array_to_string(p.proconfig, ',') = 'search_path=""')
   from pg_catalog.pg_proc p
   join pg_catalog.pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('get_my_data_access', 'export_my_data', 'correct_my_data', 'delete_my_data')),
  'as 4 RPCs sao security definer com search_path vazio'
);

-- === Fixtures ====================================================================
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'authenticated', 'authenticated', 'fulano@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'authenticated', 'authenticated', 'nao-confirmado@example.test', '', null, '{}'::jsonb, '{}'::jsonb, now(), now());

insert into site_private.customer_profiles (user_id, verified_email, display_name, company)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'fulano@example.test', 'Fulano de Tal', 'Empresa Fulano');

insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone, city,
  client_submitted_at, request_metadata, customer_user_id
) values (
  '11111111-1111-4111-8111-111111111111', 'lgpd-test-quote-1', repeat('a', 64), 'site-promo-brindes',
  'Fulano de Tal', 'Empresa Fulano', 'fulano@example.test', '11988887777', 'Sao Paulo', now(),
  jsonb_build_object('campaign', jsonb_build_object('source', 'commemorative_date', 'moment', 'onboarding'), 'briefing', jsonb_build_object('actionName', 'Kit de boas-vindas', 'budgetRange', 'ate-25')),
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
);

insert into site_private.quote_items (
  quote_request_id, position, source_product_id, item_key, product_slug, product_name_snapshot,
  sku_snapshot, image_url_snapshot, quantity, minimum_quantity_snapshot, variant_id_snapshot,
  color_name_snapshot, color_hex_snapshot, decision_group_snapshot, kit_group_id,
  kit_name_snapshot, kit_quantity_snapshot, units_per_kit_snapshot, kit_box_name_snapshot, kit_message_snapshot
) values (
  '11111111-1111-4111-8111-111111111111', 1, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa::sem-cor', 'produto-a', 'Produto A',
  'KIT-A', 'https://img.test/produto-a.png', 200, 100, 'azul-1', 'Azul', '#0000ff',
  'primary', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'Kit da Fulana de Tal', 100, 2, 'Caixa Media', 'Obrigado pela parceria'
);


insert into site_private.proposal_documents (
  id, quote_request_id, version, title, storage_bucket, storage_path, published_at
) values (
  '55555555-5555-4555-8555-555555555555',
  '11111111-1111-4111-8111-111111111111',
  1, 'Proposta Fulano', 'customer-proposals', 'fulano/proposta-1.pdf', now()
);

insert into site_private.contact_requests (
  client_request_id, request_hash, source, contact_name, email, phone, message, client_submitted_at
) values (
  'lgpd-test-contact-1', repeat('8', 64), 'site-promo-brindes-contact',
  'Fulano de Tal', 'fulano@example.test', '11977776666', 'Quero conhecer o catalogo', now()
);

-- E-188: recibos de consentimento do titular (um por orcamento, um por contato) e
-- um de terceiro, para provar que a exportacao nao vaza recibo de outra pessoa.
insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at
) values (
  'e1880000-0000-4000-8000-000000000188', 'lgpd-test-quote-terceiro', repeat('e', 64), 'site-promo-brindes',
  'Sicrano de Tal', 'Empresa Sicrano', 'sicrano@example.test', '11966665555', 'Campinas', now()
);
insert into site_private.consent_receipts (
  request_kind, quote_request_id, accepted, notice_version, client_accepted_at, server_recorded_at
) values
  ('quote', '11111111-1111-4111-8111-111111111111', true, '2026-12-09', now() - interval '2 minutes', now() - interval '1 minute'),
  ('quote', 'e1880000-0000-4000-8000-000000000188', true, '2026-12-09', now(), now());
insert into site_private.consent_receipts (
  request_kind, contact_request_id, accepted, notice_version, client_accepted_at, server_recorded_at
)
select 'contact', contact.id, true, '2026-12-09', now() - interval '10 minutes', now() - interval '9 minutes'
from site_private.contact_requests contact where contact.client_request_id = 'lgpd-test-contact-1';

insert into site_private.customer_selections (customer_user_id, title, product_references, campaign, version)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Minha selecao', '[{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","q":20}]'::jsonb, '{"source":"commemorative_date"}'::jsonb, 1);
-- Selecao arquivada: permanece armazenada e e incluida na exportacao; o resumo
-- de acesso deve conta-la tambem (Ygum/analysis Devin).
insert into site_private.customer_selections (customer_user_id, title, product_references, campaign, version, archived_at)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'Selecao antiga', '[{"id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","q":5}]'::jsonb, '{"source":"commemorative_date"}'::jsonb, 1, now());

insert into site_private.customer_occasion_favorites (customer_user_id, occasion_id)
values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'natal-2026');

insert into site_private.quote_adjustment_requests (
  quote_request_id, requested_by, client_request_id, message
) values (
  '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'lgpd-adjustment-001', 'Quero mais 100 unidades'
);

-- === Sem autenticacao ===========================================================
select throws_ok('select public.get_my_data_access()', '42501', 'authentication_required', 'sem sessao nao confere tratamento');
select throws_ok('select public.export_my_data()', '42501', 'authentication_required', 'sem sessao nao exporta');
select throws_ok('select public.correct_my_data(''Novo'', ''Empresa X'')', '42501', 'authentication_required', 'sem sessao nao corrige');
select throws_ok('select public.delete_my_data()', '42501', 'authentication_required', 'sem sessao nao autoexclui');

-- === E-mail nao confirmado ======================================================
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","role":"authenticated"}';
select throws_ok('select public.get_my_data_access()', '42501', 'verified_email_required', 'e-mail nao confirmado nao confere tratamento');
select throws_ok('select public.export_my_data()', '42501', 'verified_email_required', 'e-mail nao confirmado nao exporta');
select throws_ok('select public.correct_my_data(''Novo'', ''Empresa X'')', '42501', 'verified_email_required', 'e-mail nao confirmado nao corrige');
select throws_ok('select public.delete_my_data()', '42501', 'verified_email_required', 'e-mail nao confirmado nao autoexclui');

-- === Titular confirmado: acesso =================================================
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select is(public.get_my_data_access() #>> '{profile,displayName}', 'Fulano de Tal', 'acesso devolve display_name do titular');
select is(public.get_my_data_access() #>> '{profile,company}', 'Empresa Fulano', 'acesso devolve a empresa do titular');
select is((public.get_my_data_access() #>> '{counts,quotes}')::integer, 1, 'acesso conta os 1 orcamento do titular');
select is((public.get_my_data_access() #>> '{counts,selections}')::integer, 2, 'acesso conta as 2 selecoes do titular (ativa + arquivada)');
select is((public.get_my_data_access() #>> '{counts,favorites}')::integer, 1, 'acesso conta o 1 favorito do titular');
select is((public.get_my_data_access() #>> '{counts,contacts}')::integer, 1, 'acesso conta o 1 contato do titular pelo e-mail');

-- === Exportacao =================================================================
select is(public.export_my_data() ->> 'email', 'fulano@example.test', 'export devolve o e-mail do proprio titular');
select ok(public.export_my_data() ? 'profile', 'export tem bloco de perfil');
select is((public.export_my_data() #>> '{profile,displayName}'), 'Fulano de Tal', 'export inclui display_name');
select is(jsonb_array_length(public.export_my_data() -> 'quotes'), 1, 'export inclui 1 orcamento');
select is((public.export_my_data() #>> '{quotes,0,items,0,kitName}'), 'Kit da Fulana de Tal', 'export inclui kit_name_snapshot do item');
select is((public.export_my_data() #>> '{quotes,0,items,0,kitMessage}'), 'Obrigado pela parceria', 'export inclui o recado da caixa');
select is((public.export_my_data() #>> '{quotes,0,items,0,variantId}'), 'azul-1', 'export inclui a variante exata do item');
select is(jsonb_array_length(public.export_my_data() -> 'quotes' -> 0 -> 'events'), 1, 'export inclui evento da linha do tempo');
select is(jsonb_array_length(public.export_my_data() -> 'quotes' -> 0 -> 'proposals'), 1, 'export inclui proposta publicada');
select is(jsonb_array_length(public.export_my_data() -> 'selections'), 2, 'export inclui as 2 selecoes (ativa + arquivada)');
select is((select count(*) from jsonb_array_elements(public.export_my_data() -> 'selections') sel where sel #>> '{references,0,id}' = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')::text, '1', 'export inclui a reference da selecao ativa');
select is((select count(*) from jsonb_array_elements(public.export_my_data() -> 'selections') sel where sel #>> '{references,0,id}' = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')::text, '1', 'export inclui a reference da selecao arquivada');
select is(jsonb_array_length(public.export_my_data() -> 'favorites'), 1, 'export inclui os favoritos');
select is((public.export_my_data() -> 'favorites' -> 0)::text, '"natal-2026"', 'favorito exportado e o id estavel');
select is(jsonb_array_length(public.export_my_data() -> 'contacts'), 1, 'export inclui o contato pelo e-mail');
select is((public.export_my_data() #>> '{contacts,0,message}'), 'Quero conhecer o catalogo', 'export inclui o texto do contato');

-- === E-188: recibo de consentimento na exportacao ================================
select ok(public.export_my_data() ? 'consent', 'export tem bloco de consentimento');
select is(jsonb_array_length(public.export_my_data() -> 'consent'), 2, 'export traz os 2 recibos do titular e nenhum de terceiro');
select is((public.export_my_data() #>> '{consent,0,requestKind}'), 'quote', 'recibo mais recente primeiro e o do orcamento');
select is((public.export_my_data() #>> '{consent,0,noticeVersion}'), '2026-12-09', 'recibo traz a versao do aviso aceita');
select is((public.export_my_data() #>> '{consent,0,purpose}'), 'commercial_contact', 'recibo traz a finalidade declarada');
select is((public.export_my_data() #>> '{consent,0,quoteRequestId}'), '11111111-1111-4111-8111-111111111111', 'recibo do orcamento aponta o pedido do titular');
select is((public.export_my_data() #>> '{consent,1,requestKind}'), 'contact', 'o segundo recibo e o do contato, mais antigo');
select ok(
  (public.export_my_data() #>> '{consent,0,recordedAt}')::timestamptz
    > (public.export_my_data() #>> '{consent,0,declaredAt}')::timestamptz,
  'recordedAt e o instante do servidor, distinto do declarado pelo navegador'
);
select is(
  (select count(*) from jsonb_array_elements(public.export_my_data() -> 'consent') recibo
    where recibo ->> 'quoteRequestId' = 'e1880000-0000-4000-8000-000000000188')::text,
  '0', 'export nao devolve o recibo de consentimento de outra pessoa'
);
select ok(
  (select count(*) from site_private.pii_read_audit_log
    where table_name = 'consent_receipts' and subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') > 0,
  'a leitura do recibo fica na trilha de auditoria de PII'
);
-- PF-34: exportar tambem e ler PII, entao cada tabela exportada entra na trilha.
-- Medido por delta: o bloco acima ja chamou o export varias vezes, entao o que
-- importa e que UMA chamada acrescente exatamente 1 registro por tabela.
create temporary table audit_before as
select
  (select count(*) from site_private.pii_read_audit_log
   where subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid and table_name = 'quote_requests') as orcamentos,
  (select count(*) from site_private.pii_read_audit_log
   where subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid and table_name = 'contact_requests') as contatos;

select public.export_my_data();

select is(
  (select count(*) from site_private.pii_read_audit_log
   where subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid and table_name = 'quote_requests')
    - (select orcamentos from audit_before),
  1::bigint,
  'export registra a leitura dos orcamentos do titular'
);
select is(
  (select count(*) from site_private.pii_read_audit_log
   where subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid and table_name = 'contact_requests')
    - (select contatos from audit_before),
  1::bigint,
  'export registra a leitura dos contatos do titular'
);
select is(
  (select count(*) from site_private.pii_read_audit_log
   where table_name in ('quote_requests', 'contact_requests', 'subject_right_requests')
     and subject is distinct from 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid),
  0::bigint,
  'nenhum export audita PII de outro titular'
);
select ok(
  (select bool_and(row_count is not null) from site_private.pii_read_audit_log
   where subject = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'::uuid
     and table_name in ('quote_requests', 'contact_requests')),
  'export registra quanto foi exportado'
);
select is(jsonb_array_length(public.export_my_data() -> 'adjustments'), 1, 'export inclui o pedido de ajuste');
select ok(not (public.export_my_data() ? 'requestMetadata'), 'export nao expoe request_metadata bruto');
select ok(
  (public.export_my_data() #>> '{quotes,0,briefing,actionName}') = 'Kit de boas-vindas',
  'export inclui o nome da acao do briefing digitado pelo titular'
);
select ok(
  (public.export_my_data() #>> '{quotes,0,briefing,budgetRange}') = 'ate-25',
  'export inclui a faixa de orcamento do briefing'
);
select ok(
  (public.export_my_data() #>> '{quotes,0,campaign,moment}') = 'onboarding',
  'export inclui a campanha do orcamento'
);

-- Acesso e exportacao registram na trilha (BUG 0001): cada chamada bem-sucedida
-- grava o tipo correspondente. O teste acima executa as RPCs varias vezes, entao
-- basta confirmar que AMBOS os tipos existem para o titular.
select ok(
  exists (select 1 from site_private.subject_right_requests
    where subject_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and right_type = 'access'),
  'trilha registra o exercicio de acesso'
);
select ok(
  exists (select 1 from site_private.subject_right_requests
    where subject_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and right_type = 'export'),
  'trilha registra o exercicio de exportacao'
);

-- === Correcao ===================================================================
select is((public.correct_my_data('Nome Atualizado', null) ->> 'updated')::boolean, true, 'corrige somente display_name');
select is((select display_name from site_private.customer_profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'Nome Atualizado', 'display_name persistido');
select is((select company from site_private.customer_profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'Empresa Fulano', 'company preservada quando nao informada');
select is((public.correct_my_data(null, 'Empresa Renomeada') ->> 'updated')::boolean, true, 'corrige somente company');
select is((select company from site_private.customer_profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'Empresa Renomeada', 'company persistida');
-- O formulario envia '' (string vazia), nao NULL; a RPC normaliza vazio para NULL
-- e preserva o valor anterior (ANALYSIS 0002/Dev).
select is((public.correct_my_data('', 'Empresa Dois') ->> 'updated')::boolean, true, 'campo em branco (''), como no formulario, nao apaga o valor salvo');
select is((select display_name from site_private.customer_profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'Nome Atualizado', 'display_name preservado com campo em branco');
select is((select company from site_private.customer_profiles where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 'Empresa Dois', 'company atualizada quando o outro campo vem em branco');
select throws_ok('select public.correct_my_data(null, null)', '22023', 'invalid_profile_fields', 'ambos os campos em branco sao rejeitados');
select throws_ok('select public.correct_my_data(''A'', null)', '22023', 'invalid_profile_fields', 'display_name abaixo de 2 caracteres e rejeitado');
select throws_ok('select public.correct_my_data(null, ''x'')', '22023', 'invalid_profile_fields', 'company abaixo de 2 caracteres e rejeitado');
select is(
  (select count(*) from site_private.subject_right_requests where subject_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' and right_type = 'correct'),
  3::bigint,
  'trilha registra os 3 exercicios de correcao'
);

-- === MG6/MG7: retirada de consentimento e correcao do telefone ===================
--
-- Titular proprio (d...) com quatro pedidos; o pedido 1111... do titular a... serve
-- de outra conta. Estados da fila preparados como postgres, antes de trocar a
-- identidade:
--  * d1 (new):          whatsapp pendente -> cancela na retirada pontual
--  * d2 (in_progress):  whatsapp em processing com lease ATIVO -> nao cancela
--  * d3 (closed):       whatsapp em processing com lease expirado mas
--                       whatsapp_dispatch_started sem provider_message_id -> nao cancela
--  * d4 (triaged):      whatsapp em processing com lease expirado -> cancela

select ok(pg_catalog.has_function_privilege('authenticated', 'public.withdraw_my_whatsapp_consent(uuid)', 'execute'), 'authenticated retira a copia por WhatsApp');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.withdraw_my_quote_contact_consent(uuid)', 'execute'), 'authenticated retira o contato comercial');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.correct_my_quote_phone(uuid,text)', 'execute'), 'authenticated corrige o telefone do pedido');
select ok(
  not pg_catalog.has_function_privilege('anon', 'public.withdraw_my_whatsapp_consent(uuid)', 'execute')
  and not pg_catalog.has_function_privilege('anon', 'public.withdraw_my_quote_contact_consent(uuid)', 'execute')
  and not pg_catalog.has_function_privilege('anon', 'public.correct_my_quote_phone(uuid,text)', 'execute'),
  'anon nao executa as RPCs de MG6/MG7'
);
select ok(
  not pg_catalog.has_function_privilege('service_role', 'public.withdraw_my_whatsapp_consent(uuid)', 'execute')
  and not pg_catalog.has_function_privilege('service_role', 'public.withdraw_my_quote_contact_consent(uuid)', 'execute')
  and not pg_catalog.has_function_privilege('service_role', 'public.correct_my_quote_phone(uuid,text)', 'execute')
  and not pg_catalog.has_function_privilege('site_api', 'public.correct_my_quote_phone(uuid,text)', 'execute'),
  'grant das RPCs de MG6/MG7 e so de authenticated'
);
select ok(
  not pg_catalog.has_function_privilege('authenticated', 'site_private.cancel_titular_withdrawn_notifications(uuid[],boolean,text)', 'execute'),
  'nucleo de cancelamento do titular nao e chamavel pelo browser'
);
select is(
  (select count(*) from pg_catalog.pg_proc p
   join pg_catalog.pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('withdraw_my_whatsapp_consent', 'withdraw_my_quote_contact_consent', 'correct_my_quote_phone')
     and p.prosecdef and array_to_string(p.proconfig, ',') = 'search_path=""'),
  3::bigint,
  'as 3 RPCs de MG6/MG7 sao security definer com search_path vazio'
);

-- Check de event_type com o conjunto completo (D10 + MG6).
insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at
) values (
  'd1000000-0000-4000-8000-000000000009', 'mg6-eventos', repeat('9', 64), 'site-promo-brindes',
  'Pedido Eventos', 'Empresa Eventos', 'eventos-mg6@example.test', '11999990009', 'Sao Paulo', now()
);
select lives_ok(
  $$ insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
     select 'd1000000-0000-4000-8000-000000000009', event_type, 'Evento ' || event_type, 'internal'
     from unnest(array['received', 'status_changed', 'message', 'proposal_published',
                       'adjustment_requested', 'data_erased', 'titular_action']) as event_type $$,
  'check de event_type aceita os 7 tipos'
);
select throws_ok(
  $$ insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
     values ('d1000000-0000-4000-8000-000000000009', 'tipo_inventado', 'Evento invalido', 'internal') $$,
  '23514',
  null,
  'check de event_type recusa tipo fora do conjunto'
);
select ok(
  (select pg_get_constraintdef(oid) like '%revoke_consent%'
   from pg_constraint
   where conrelid = 'site_private.subject_right_requests'::regclass
     and conname = 'subject_right_requests_right_type_check'),
  'right_type aceita revoke_consent'
);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'authenticated', 'authenticated',
  'titular-mg6@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);

insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone, city,
  client_submitted_at, request_metadata, customer_user_id, status
)
select
  ('d1000000-0000-4000-8000-00000000000' || n)::uuid, 'mg6-quote-' || n, repeat(n::text, 64), 'site-promo-brindes',
  'Titular MG6', 'Empresa MG6', 'titular-mg6@example.test', '1199999000' || n, 'Sao Paulo', now(),
  '{"notificationPreferences":{"emailCopy":true,"whatsappCopy":true}}'::jsonb,
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd', status
from (values (1, 'new'), (2, 'in_progress'), (3, 'closed'), (4, 'triaged'), (5, 'in_progress')) as fixture(n, status);

insert into site_private.quote_adjustment_requests (id, quote_request_id, requested_by, client_request_id, message)
values ('d2000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000001',
        'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'mg6-adjustment-001', 'Mudar a cor');
insert into site_private.notification_deliveries (request_kind, request_id, channel, audience, status)
values ('adjustment', 'd2000000-0000-4000-8000-000000000001', 'email', 'commercial_team', 'pending')
on conflict do nothing;

update site_private.notification_deliveries
set status = 'processing', attempts = attempts + 1, lease_token = gen_random_uuid(),
    lease_expires_at = now() + interval '5 minutes'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002'
  and channel = 'whatsapp' and audience = 'customer';
update site_private.notification_deliveries
set status = 'processing', attempts = attempts + 1, lease_token = gen_random_uuid(),
    lease_expires_at = now() - interval '1 minute', last_error_code = 'whatsapp_dispatch_started'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000003'
  and channel = 'whatsapp' and audience = 'customer';
update site_private.notification_deliveries
set status = 'processing', attempts = attempts + 1, lease_token = gen_random_uuid(),
    lease_expires_at = now() - interval '1 minute'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000004'
  and channel = 'whatsapp' and audience = 'customer';
-- Revisao da PR #335: copia por WhatsApp ja esgotada antes da retirada.
update site_private.notification_deliveries
set status = 'exhausted', last_error_code = 'provider_error', last_error_at = now()
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000005'
  and channel = 'whatsapp' and audience = 'customer';

select is(
  (select count(*) from site_private.notification_deliveries
   where request_kind = 'quote' and channel = 'whatsapp' and audience = 'customer'
     and request_id in ('d1000000-0000-4000-8000-000000000001', 'd1000000-0000-4000-8000-000000000002',
                        'd1000000-0000-4000-8000-000000000003', 'd1000000-0000-4000-8000-000000000004')),
  4::bigint,
  'fixture: cada pedido do titular tem a copia por WhatsApp enfileirada'
);

-- --- Outra conta: o titular a... nao alcanca o pedido do titular d... -------------
select throws_ok(
  $$ select public.withdraw_my_whatsapp_consent('d1000000-0000-4000-8000-000000000001') $$,
  'P0002', 'quote_request_not_found', 'outra conta nao retira o WhatsApp de pedido alheio'
);
select throws_ok(
  $$ select public.withdraw_my_quote_contact_consent('d1000000-0000-4000-8000-000000000001') $$,
  'P0002', 'quote_request_not_found', 'outra conta nao encerra pedido alheio'
);
select throws_ok(
  $$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000001', '(11) 98888-7777') $$,
  'P0002', 'quote_request_not_found', 'outra conta nao corrige telefone de pedido alheio'
);
select ok(
  (select status = 'new' and phone = '11999990001'
     and request_metadata #> '{notificationPreferences,whatsappCopy}' = 'true'::jsonb
   from site_private.quote_requests where id = 'd1000000-0000-4000-8000-000000000001'),
  'pedido alheio fica intacto depois das tentativas'
);

-- --- Dono: retirada da copia por WhatsApp -----------------------------------------
set local request.jwt.claims = '{"sub":"dddddddd-dddd-4ddd-8ddd-dddddddddddd","role":"authenticated"}';

select throws_ok(
  $$ select public.withdraw_my_whatsapp_consent('d1000000-0000-4000-8000-0000000000ff') $$,
  'P0002', 'quote_request_not_found', 'pedido inexistente devolve quote_request_not_found'
);
select is(
  (public.withdraw_my_whatsapp_consent('d1000000-0000-4000-8000-000000000001') ->> 'notificationsCancelled')::integer,
  1,
  'retirada pontual cancela a copia pendente do pedido'
);
select is(
  (select request_metadata #> '{notificationPreferences,whatsappCopy}' from site_private.quote_requests
   where id = 'd1000000-0000-4000-8000-000000000001'),
  'false'::jsonb,
  'retirada pontual grava whatsappCopy = false'
);
select is(
  (select request_metadata #> '{notificationPreferences,whatsappCopy}' from site_private.quote_requests
   where id = 'd1000000-0000-4000-8000-000000000002'),
  'true'::jsonb,
  'retirada pontual nao mexe nos outros pedidos'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001'
     and channel = 'email' and audience = 'customer'),
  'pending',
  'retirada do WhatsApp nao cancela a confirmacao por e-mail'
);

select is(
  (public.withdraw_my_whatsapp_consent() ->> 'notificationsCancelled')::integer,
  1,
  'retirada geral cancela so a copia com lease expirado e sem envio incerto'
);
select is(
  (select count(*) from site_private.quote_requests
   where customer_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and request_metadata #> '{notificationPreferences,whatsappCopy}' is distinct from 'false'::jsonb),
  0::bigint,
  'retirada geral grava whatsappCopy = false em todos os pedidos do titular'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002' and channel = 'whatsapp'),
  'processing',
  'entrega em processing com lease ativo nao e cancelada'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000003' and channel = 'whatsapp'),
  'processing',
  'envio incerto (whatsapp_dispatch_started sem provider_message_id) fica para a reconciliacao'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000004' and channel = 'whatsapp'),
  'cancelled',
  'entrega em processing com lease expirado e cancelada'
);
select is(
  (select count(*) from site_private.admin_audit_log
   where table_name = 'notification_deliveries'
     and performed_by = 'titular dddddddd-dddd-4ddd-8ddd-dddddddddddd'
     and application_name like 'cancel_titular_withdrawn_notifications: retirada da copia por WhatsApp%'),
  2::bigint,
  'cada cancelamento do WhatsApp grava a trilha em admin_audit_log'
);

-- Revisao da PR #335: a retirada vale depois do cancelamento. A copia que estava em
-- envio (lease ativo) falha no provedor e volta para a fila; a esgotada e reaberta
-- pelo painel. Nenhuma das duas pode sair.
select ok(
  public.finalize_site_notification_delivery(
    (select id from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002' and channel = 'whatsapp'),
    (select lease_token from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002' and channel = 'whatsapp'),
    'failed', null, null, 'whatsapp_provider_503', 0),
  'fixture: o envio em curso falha no provedor depois da retirada'
);
update site_private.notification_deliveries
set next_attempt_at = now() - interval '1 second'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002' and channel = 'whatsapp';
select is(
  (select count(*) from jsonb_array_elements(public.claim_site_notification_deliveries(array['whatsapp'], 10)) job
   where job ->> 'requestId' in ('d1000000-0000-4000-8000-000000000002', 'd1000000-0000-4000-8000-000000000005')),
  0::bigint,
  'o cron nao reivindica a copia por WhatsApp de pedido com a copia retirada'
);
select is(
  (select status || '/' || last_error_code from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000002' and channel = 'whatsapp'),
  'cancelled/consent_withdrawn',
  'a copia que falhou depois da retirada e cancelada com consent_withdrawn'
);
select is(
  public.claim_site_quote_notification('d1000000-0000-4000-8000-000000000002', 'whatsapp'),
  null,
  'o claim pontual tambem nao devolve a copia retirada'
);
select ok(
  not site_private.notification_delivery_is_reopenable(
    (select id from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000005' and channel = 'whatsapp')),
  'o painel nao marca como reabrivel a copia esgotada de quem retirou o WhatsApp'
);
select is(
  site_private.reprocess_notification_deliveries_core(
    array[(select id from site_private.notification_deliveries
           where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000005' and channel = 'whatsapp')],
    'reprocessar apos falha', 'teste MG6') #>> '{skipped,0,reason}',
  'consent_withdrawn',
  'o reprocessamento recusa a copia esgotada com consent_withdrawn'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000005' and channel = 'whatsapp'),
  'exhausted',
  'a copia esgotada continua fora da fila'
);
select ok(
  site_private.notification_delivery_is_claimable(
    (select id from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000005' and channel = 'email'
       and audience = 'customer')),
  'retirar o WhatsApp nao bloqueia a confirmacao por e-mail do mesmo pedido'
);

-- --- Dono: retirada do contato comercial --------------------------------------------
select throws_ok(
  $$ select public.withdraw_my_quote_contact_consent('d1000000-0000-4000-8000-000000000003') $$,
  'P0001', 'quote_request_not_open', 'pedido encerrado nao aceita retirada do contato'
);

-- Revisao da PR #335: no instante da retirada do contato, o alerta comercial do
-- pedido esta em envio e a confirmacao por e-mail ao cliente ja esgotou.
update site_private.notification_deliveries
set status = 'processing', attempts = attempts + 1, lease_token = gen_random_uuid(),
    lease_expires_at = now() + interval '5 minutes'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001'
  and channel = 'email' and audience = 'commercial_team';
update site_private.notification_deliveries
set status = 'exhausted', last_error_code = 'provider_error', last_error_at = now()
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001'
  and channel = 'email' and audience = 'customer';

create temporary table mg6_customer_events_before as
select count(*) as total from site_private.quote_request_events
where quote_request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'customer';

select is(
  public.withdraw_my_quote_contact_consent('d1000000-0000-4000-8000-000000000001') ->> 'status',
  'closed',
  'retirada do contato encerra o pedido em aberto'
);
select is(
  (select status from site_private.quote_requests where id = 'd1000000-0000-4000-8000-000000000001'),
  'closed',
  'pedido persistido como closed'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'customer'
     and title <> 'Resumo do atendimento')
    - (select total from mg6_customer_events_before),
  1::bigint,
  'o cliente ve exatamente um evento novo ao encerrar'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'customer'
     and title = 'Resumo do atendimento'),
  1::bigint,
  'o encerramento pela retirada do contato tambem leva o Resumo do atendimento (E262)'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'customer'
     and event_type = 'status_changed' and status = 'closed' and title = 'Solicitação encerrada'),
  1::bigint,
  'o evento do cliente e o Solicitação encerrada do gatilho de status'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'internal'
     and event_type = 'titular_action' and title = 'Titular retirou o consentimento de contato'),
  1::bigint,
  'retirada do contato grava o evento interno titular_action'
);
select is(
  (select count(*) from site_private.notification_deliveries
   where ((request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001')
       or (request_kind = 'adjustment' and request_id = 'd2000000-0000-4000-8000-000000000001'))
     and status in ('pending', 'failed')),
  0::bigint,
  'retirada do contato cancela a fila pendente do pedido e dos ajustes dele (cliente e equipe)'
);
select is(
  (select status from site_private.notification_deliveries
   where request_kind = 'adjustment' and request_id = 'd2000000-0000-4000-8000-000000000001'),
  'cancelled',
  'alerta comercial do ajuste do pedido encerrado fica cancelado'
);
select throws_ok(
  $$ select public.withdraw_my_quote_contact_consent('d1000000-0000-4000-8000-000000000001') $$,
  'P0001', 'quote_request_not_open', 'repetir a retirada no pedido ja encerrado e recusado'
);

-- Revisao da PR #335: o alerta em envio falha e volta para a fila; o e-mail esgotado
-- e reaberto pelo painel. Nenhum dos dois sai depois do encerramento.
select ok(
  public.finalize_site_notification_delivery(
    (select id from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'commercial_team'),
    (select lease_token from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'commercial_team'),
    'failed', null, null, 'webhook_503', 0),
  'fixture: o alerta comercial em curso falha depois da retirada do contato'
);
update site_private.notification_deliveries
set next_attempt_at = now() - interval '1 second'
where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'commercial_team';
select is(
  (select count(*) from jsonb_array_elements(public.claim_site_commercial_team_alerts(10)) job
   where job ->> 'quoteRequestId' = 'd1000000-0000-4000-8000-000000000001'
      or job ->> 'requestId' = 'd1000000-0000-4000-8000-000000000001'),
  0::bigint,
  'o cron comercial nao reivindica o alerta do pedido encerrado pelo titular'
);
select is(
  (select status || '/' || last_error_code from site_private.notification_deliveries
   where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001' and audience = 'commercial_team'),
  'cancelled/consent_withdrawn',
  'o alerta que falhou depois da retirada do contato e cancelado com consent_withdrawn'
);
select is(
  site_private.reprocess_notification_deliveries_core(
    array[(select id from site_private.notification_deliveries
           where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001'
             and channel = 'email' and audience = 'customer')],
    'reprocessar apos falha', 'teste MG6') #>> '{skipped,0,reason}',
  'consent_withdrawn',
  'o reprocessamento recusa o e-mail esgotado do pedido encerrado pelo titular'
);
select ok(
  not site_private.notification_delivery_is_reopenable(
    (select id from site_private.notification_deliveries
     where request_kind = 'quote' and request_id = 'd1000000-0000-4000-8000-000000000001'
       and channel = 'email' and audience = 'customer')),
  'o painel nao marca como reabrivel o e-mail esgotado do pedido encerrado pelo titular'
);
select ok(
  site_private.notification_consent_withdrawn('adjustment', 'd2000000-0000-4000-8000-000000000001', 'email', 'commercial_team'),
  'a retirada do contato vale para o alerta dos ajustes do pedido'
);
select ok(
  not site_private.notification_consent_withdrawn('quote', 'd1000000-0000-4000-8000-000000000002', 'email', 'commercial_team'),
  'retirar so o WhatsApp nao bloqueia o alerta comercial do pedido'
);
select is(
  (select count(*) from site_private.subject_right_requests
   where subject_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' and right_type = 'revoke_consent'),
  3::bigint,
  'trilha registra as 3 retiradas bem-sucedidas como revoke_consent'
);

-- --- Dono: correcao do telefone, paridade com api/_lib/contracts.ts -----------------
-- Validos: os de tests/api ('(11) 99999-9999' em contracts/leadContractHarness.ts:52 e
-- '11955551111' em catalog-validation.test.ts:11) e as bordas da mesma regra.
select lives_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '11955551111') $$, 'telefone so com digitos e aceito');
select lives_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '11.9999.9999') $$, 'telefone com pontos e aceito');
select lives_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', E'11\t9999-9999') $$, 'telefone com tab interno e aceito, como o \s da API');
select lives_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '  +55 (11) 98888-7777  ') $$, 'telefone com espacos nas pontas e aceito depois do trim');
select is(
  (select phone from site_private.quote_requests where id = 'd1000000-0000-4000-8000-000000000002'),
  '+55 (11) 98888-7777',
  'telefone gravado sem os espacos das pontas'
);
select is(
  public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '(11) 99999-9999') ->> 'phone',
  '(11) 99999-9999',
  'telefone formatado como no formulario e aceito e devolvido'
);
-- Invalidos: '1234' e o telefone-curto de contracts/leadContractHarness.ts:107.
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '1234') $$, '22023', 'invalid_phone', 'telefone curto e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '   ') $$, '22023', 'invalid_phone', 'telefone em branco e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', null) $$, '22023', 'invalid_phone', 'telefone nulo e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '11 9999-9999 r2') $$, '22023', 'invalid_phone', 'telefone com letra e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '++5511999999999') $$, '22023', 'invalid_phone', 'telefone com dois + e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '(11) 9999-999') $$, '22023', 'invalid_phone', 'telefone com 9 digitos e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '1234567890123456') $$, '22023', 'invalid_phone', 'telefone com 16 digitos e recusado');
select throws_ok($$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000002', '11 . . . . . . . 99999999') $$, '22023', 'invalid_phone', 'telefone acima de 24 caracteres e recusado');
select is(
  (select phone from site_private.quote_requests where id = 'd1000000-0000-4000-8000-000000000002'),
  '(11) 99999-9999',
  'telefone invalido nao altera o ultimo valor valido'
);
select throws_ok(
  $$ select public.correct_my_quote_phone('d1000000-0000-4000-8000-000000000003', '(11) 98888-7777') $$,
  'P0001', 'quote_request_not_open', 'pedido encerrado nao aceita correcao de telefone'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000002' and audience = 'internal'
     and event_type = 'titular_action' and title = 'Telefone corrigido pelo titular'),
  5::bigint,
  'cada correcao grava o evento interno titular_action'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000002'
     and (coalesce(title, '') ~ '[0-9]{4}' or coalesce(description, '') ~ '[0-9]{4}')),
  0::bigint,
  'a linha do tempo nao guarda o numero corrigido'
);
select is(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = 'd1000000-0000-4000-8000-000000000002' and audience = 'customer'
     and event_type = 'titular_action'),
  0::bigint,
  'correcao de telefone nao aparece para o cliente'
);
select is(
  (select count(*) from site_private.subject_right_requests
   where subject_user_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' and right_type = 'correct'),
  5::bigint,
  'trilha registra as 5 correcoes de telefone aceitas'
);

set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';

-- === Autoexclusao ===============================================================
select is((public.delete_my_data() ->> 'authUsersDeleted')::integer, 1, 'autoexclusao remove a conta Auth por cascade');
select ok(
  exists (select 1 from site_private.erased_customer_identities where email_sha256 = encode(sha256(convert_to('fulano@example.test', 'UTF8')), 'hex')),
  'autoexclusao grava tombstone SHA-256 do e-mail'
);
select is(
  (select count(*) from auth.users where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  0::bigint,
  'apos a autoexclusao a conta Auth nao existe mais'
);

select * from finish();
rollback;