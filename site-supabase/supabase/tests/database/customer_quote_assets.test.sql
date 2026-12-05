-- MG8: o detalhe do orçamento no portal (get_my_quote_request) devolve, em 'assets',
-- os anexos verificados, vigentes e do próprio titular naquele pedido. Nada de
-- reserva não verificada, anexo vencido, anexo de outro titular, URL pública ou
-- dado do operador; a leitura continua entrando na trilha de PII (PF-34).

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';

select plan(21);

select ok(pg_catalog.has_function_privilege('authenticated', 'public.get_my_quote_request(uuid)', 'execute'), 'authenticated executa get_my_quote_request');
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_my_quote_request(uuid)', 'execute'), 'anon não executa get_my_quote_request');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'dono-anexos@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-8444-444444444444', 'authenticated', 'authenticated', 'outro-anexos@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, contact_name, company, email, phone,
  client_submitted_at, customer_user_id
) values
  ('a1000000-0000-4000-8000-000000000001', 'quote-assets-test-1', repeat('d', 64), 'site-promo-brindes',
   'Cliente Anexos', 'Empresa Anexos', 'dono-anexos@example.test', '11999997777', now(),
   '33333333-3333-4333-8333-333333333333'),
  ('a1000000-0000-4000-8000-000000000002', 'quote-assets-test-2', repeat('e', 64), 'site-promo-brindes',
   'Cliente Anexos', 'Empresa Anexos', 'dono-anexos@example.test', '11999997777', now(),
   '33333333-3333-4333-8333-333333333333');

-- Anexos do pedido 1. Só os dois primeiros podem aparecer, nessa ordem (created_at).
insert into site_private.customer_briefing_assets (
  id, customer_user_id, quote_request_id, kind, original_name, storage_path,
  mime_type, size_bytes, created_at, expires_at, verified_at
) values
  -- verificado e vigente, enviado por último: segundo da lista
  ('b2000000-0000-4000-8000-000000000002', '33333333-3333-4333-8333-333333333333', 'a1000000-0000-4000-8000-000000000001',
   'reference', 'referencia.webp', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000002.webp',
   'image/webp', 2048, now() - interval '1 minute', now() + interval '30 days', now()),
  -- verificado e vigente, enviado primeiro: primeiro da lista
  ('b2000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', 'a1000000-0000-4000-8000-000000000001',
   'logo', 'logo.png', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000001.png',
   'image/png', 1024, now() - interval '2 minutes', now() + interval '30 days', now()),
  -- vencido: fora
  ('b2000000-0000-4000-8000-000000000003', '33333333-3333-4333-8333-333333333333', 'a1000000-0000-4000-8000-000000000001',
   'logo', 'vencido.png', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000003.png',
   'image/png', 512, now() - interval '40 days', now() - interval '1 day', now() - interval '40 days'),
  -- vinculado ao pedido do dono, mas de outro titular: fora
  ('b2000000-0000-4000-8000-000000000004', '44444444-4444-4444-8444-444444444444', 'a1000000-0000-4000-8000-000000000001',
   'logo', 'alheio.png', '44444444-4444-4444-8444-444444444444/b2000000-0000-4000-8000-000000000004.png',
   'image/png', 512, now() - interval '3 minutes', now() + interval '30 days', now()),
  -- verificado, mas sem vínculo com pedido: fora
  ('b2000000-0000-4000-8000-000000000005', '33333333-3333-4333-8333-333333333333', null,
   'logo', 'solto.png', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000005.png',
   'image/png', 512, now() - interval '4 minutes', now() + interval '30 days', now()),
  -- vinculado e depois sem verificação (estado de linha legada, anterior à
  -- inspeção de conteúdo): fora
  ('b2000000-0000-4000-8000-000000000006', '33333333-3333-4333-8333-333333333333', 'a1000000-0000-4000-8000-000000000001',
   'reference', 'nao-verificado.png', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000006.png',
   'image/png', 512, now() - interval '5 minutes', now() + interval '30 days', now());

-- O trigger de inserção recusa vínculo sem verified_at; o UPDATE de verified_at não
-- passa por ele e reproduz a linha vinculada e não verificada.
update site_private.customer_briefing_assets
set verified_at = null
where id = 'b2000000-0000-4000-8000-000000000006';

select is(
  (select verified_at from site_private.customer_briefing_assets where id = 'b2000000-0000-4000-8000-000000000006'),
  null::timestamptz,
  'fixture: anexo vinculado e não verificado existe'
);

create temp table quote_assets_before on commit drop as
select count(*) as reads from site_private.pii_read_audit_log
where table_name = 'quote_requests' and operation = 'SELECT'
  and subject = '33333333-3333-4333-8333-333333333333'::uuid;

create temp table quote_assets_detail on commit drop as
select public.get_my_quote_request('a1000000-0000-4000-8000-000000000001') as detail;

select is(
  (select jsonb_typeof(detail -> 'assets') from quote_assets_detail),
  'array',
  'o detalhe traz a chave assets como lista'
);

select is(
  (select jsonb_array_length(detail -> 'assets') from quote_assets_detail),
  2,
  'só os 2 anexos verificados, vigentes e do dono aparecem'
);

select is(
  (select array(select asset ->> 'id' from quote_assets_detail, jsonb_array_elements(detail -> 'assets') asset)),
  array['b2000000-0000-4000-8000-000000000001', 'b2000000-0000-4000-8000-000000000002'],
  'os anexos vêm em ordem de envio (created_at)'
);

select is(
  (select array(select jsonb_object_keys(detail -> 'assets' -> 0) order by 1) from quote_assets_detail),
  array['createdAt', 'expiresAt', 'id', 'kind', 'mimeType', 'name', 'path', 'sizeBytes'],
  'cada anexo expõe só id, kind, name, mimeType, sizeBytes, createdAt, expiresAt e path (sem URL pública nem dado do operador)'
);

select is(
  (select ((detail -> 'assets') -> 0) - 'createdAt'::text - 'expiresAt'::text from quote_assets_detail),
  jsonb_build_object(
    'id', 'b2000000-0000-4000-8000-000000000001', 'kind', 'logo', 'name', 'logo.png',
    'mimeType', 'image/png', 'sizeBytes', 1024,
    'path', '33333333-3333-4333-8333-333333333333/b2000000-0000-4000-8000-000000000001.png'
  ),
  'o anexo do dono vem com nome, tipo, tamanho e caminho privado'
);

select ok(
  (select not exists (
    select 1 from quote_assets_detail, jsonb_array_elements(detail -> 'assets') asset
    where asset ->> 'id' = 'b2000000-0000-4000-8000-000000000006'
  )),
  'anexo vinculado e não verificado não aparece'
);

select ok(
  (select not exists (
    select 1 from quote_assets_detail, jsonb_array_elements(detail -> 'assets') asset
    where asset ->> 'id' = 'b2000000-0000-4000-8000-000000000003'
  )),
  'anexo vencido não aparece'
);

select ok(
  (select not exists (
    select 1 from quote_assets_detail, jsonb_array_elements(detail -> 'assets') asset
    where asset ->> 'id' = 'b2000000-0000-4000-8000-000000000004'
  )),
  'anexo de outro titular não aparece, mesmo vinculado ao pedido'
);

select ok(
  (select not exists (
    select 1 from quote_assets_detail, jsonb_array_elements(detail -> 'assets') asset
    where asset ->> 'id' = 'b2000000-0000-4000-8000-000000000005'
  )),
  'anexo sem vínculo com o pedido não aparece'
);

select ok(
  (select detail ?& array['id', 'protocol', 'status', 'company', 'contactName', 'items', 'events', 'proposals'] from quote_assets_detail),
  'o restante do detalhe continua no contrato'
);

select is(
  (select count(*) from site_private.pii_read_audit_log
   where table_name = 'quote_requests' and operation = 'SELECT'
     and subject = '33333333-3333-4333-8333-333333333333'::uuid)
  - (select reads from quote_assets_before),
  1::bigint,
  'a leitura do detalhe continua gravando 1 registro em pii_read_audit_log'
);

select is(
  (select bool_and(actor_kind = 'titular' and performed_by = '33333333-3333-4333-8333-333333333333')
   from site_private.pii_read_audit_log
   where table_name = 'quote_requests' and subject = '33333333-3333-4333-8333-333333333333'::uuid),
  true,
  'a leitura é atribuída ao titular'
);

select is(
  (select public.get_my_quote_request('a1000000-0000-4000-8000-000000000002') -> 'assets'),
  '[]'::jsonb,
  'pedido sem anexo devolve lista vazia'
);

-- Outro titular: o pedido do dono não existe para ele, com ou sem anexos.
set local request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';

select is(
  (select public.get_my_quote_request('a1000000-0000-4000-8000-000000000001')),
  null::jsonb,
  'outro titular recebe null no pedido do dono'
);

select is(
  (select count(*) from site_private.pii_read_audit_log
   where subject = '44444444-4444-4444-8444-444444444444'::uuid),
  0::bigint,
  'a tentativa recusada não vira leitura auditada'
);

-- Pedido em spam continua fora, com os anexos junto.
set local request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
update site_private.quote_requests set status = 'spam' where id = 'a1000000-0000-4000-8000-000000000001';

select is(
  (select public.get_my_quote_request('a1000000-0000-4000-8000-000000000001')),
  null::jsonb,
  'pedido marcado como spam não devolve detalhe nem anexos'
);

-- Sem sessão, a RPC recusa antes de ler qualquer anexo.
set local request.jwt.claim.sub = '';

select throws_ok(
  $$ select public.get_my_quote_request('a1000000-0000-4000-8000-000000000002') $$,
  '42501',
  'authentication_required',
  'sem sessão a RPC recusa'
);

select is(
  (select count(*) from site_private.customer_briefing_assets
   where quote_request_id = 'a1000000-0000-4000-8000-000000000001'),
  5::bigint,
  'a leitura não altera os anexos gravados'
);

select * from finish();
rollback;
