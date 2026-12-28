-- Pedido de apagamento bloqueia: nada se perde, tudo sai de uso, e abrir o cofre deixa rastro.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(48);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('aaaaaaaa-0000-4000-8000-00000000000a', 'dona@example.test', now(), '{"name":"Dona"}'),
  ('bbbbbbbb-0000-4000-8000-00000000000b', 'outra@example.test', now(), '{}');
create function pg_temp.como(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', case when p_user is null then '' else format('{"sub":"%s","role":"authenticated"}', p_user) end, true);
$$;
create temp table tabelas (t text primary key);
insert into tabelas select unnest(array['quote_requests', 'quote_items', 'quote_adjustment_requests', 'quote_request_events', 'proposal_documents',
  'commercial_audit_log', 'contact_requests', 'consent_receipts', 'approval_events', 'subject_right_requests', 'customer_profiles', 'customer_selections',
  'customer_briefing_assets', 'customer_brand_kits', 'customer_kits', 'customer_magazines', 'customer_mockups', 'customer_moments', 'customer_occasion_favorites', 'shared_selections',
  'commercial_operators', 'notification_deliveries']);
create temp table foto (t text, linha jsonb);
create function pg_temp.fotografar() returns void language plpgsql as $$
declare v text; begin
  delete from foto;
  for v in select t from tabelas loop execute format('insert into foto select %L, to_jsonb(x) from site_private.%I x', v, v); end loop;
end $$;
-- Linhas da foto que nao estao iguais na tabela nem inteiras no cofre: tem de ser zero.
create function pg_temp.perdidas(p_protocol text) returns integer language plpgsql as $$
declare v text; n integer; total integer := 0; begin
  for v in select t from tabelas loop
    execute format('select count(*) from foto f where f.t = %L and not exists (select 1 from site_private.%I x where to_jsonb(x) = f.linha)
      and not exists (select 1 from site_private.customer_data_vault c where c.source_table = %L and c.row_data = f.linha and c.protocol is not distinct from %L)', v, v, v, p_protocol) into n;
    if n > 0 then raise notice 'perdidas em %: %', v, n; end if;
    total := total + n;
  end loop; return total;
end $$;

-- 1. Uma pessoa com tudo.
select public.create_site_quote_request(jsonb_build_object('source', 'site-promo-brindes', 'clientRequestId', 'bloqueio-pedido-01', 'submittedAt', now(), 'pageUrl', 'https://promo.test/orcamento',
  'consent', jsonb_build_object('accepted', true, 'noticeVersion', '2026-12-28', 'acceptedAt', now()),
  'contact', jsonb_build_object('name', 'Dona Fulana', 'company', 'Empresa Fulana', 'email', 'dona@example.test', 'phone', '(11) 95555-0001', 'city', 'Campinas', 'deadline', '', 'notes', 'Observacao da Fulana'),
  'items', jsonb_build_array(
    jsonb_build_object('productId', '11111111-1111-4111-8111-111111111111', 'key', '11111111-1111-4111-8111-111111111111::sem-cor', 'slug', 'a', 'name', 'A', 'sku', 'A-1', 'imageUrl', '/a.png', 'quantity', 100, 'minQuantity', 1, 'kitGroupId', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kitName', 'Kit Fulana', 'kitQuantity', 50, 'unitsPerKit', 2, 'kitMessage', 'Recado da Fulana'),
    jsonb_build_object('productId', '22222222-2222-4222-8222-222222222222', 'key', '22222222-2222-4222-8222-222222222222::sem-cor', 'slug', 'b', 'name', 'B', 'sku', 'B-1', 'imageUrl', '/b.png', 'quantity', 50, 'minQuantity', 1, 'kitGroupId', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kitName', 'Kit Fulana', 'kitQuantity', 50, 'unitsPerKit', 1, 'kitMessage', 'Recado da Fulana'))),
  jsonb_build_object('requestHash', repeat('a', 64), 'identifierHash', repeat('b', 64)));
insert into site_private.contact_requests (client_request_id, request_hash, source, contact_name, email, phone, message, client_submitted_at)
values ('bloqueio-contato-1', repeat('b', 64), 'site-promo-brindes-contact', 'Dona Fulana', 'dona@example.test', '(11) 95555-0001', 'Mensagem da Fulana', now());
select pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
select public.claim_my_quote_requests();
create temp table pedido as select id from site_private.quote_requests where client_request_id = 'bloqueio-pedido-01';
insert into site_private.quote_adjustment_requests (quote_request_id, requested_by, client_request_id, message) select id, 'aaaaaaaa-0000-4000-8000-00000000000a', 'bloqueio-ajuste-01', 'Ajuste da Fulana' from pedido;
insert into site_private.quote_request_events (quote_request_id, event_type, title, description, audience) select id, 'message', 'Resposta', 'Ola Fulana', 'customer' from pedido;
insert into site_private.commercial_audit_log (actor_label, action, quote_request_id, detail) select 'Operador', 'adjustment_replied', id, '{"response":"Ola Fulana"}' from pedido;
insert into site_private.customer_briefing_assets (id, customer_user_id, kind, storage_bucket, storage_path, original_name, mime_type, size_bytes, expires_at)
values ('d0000000-0000-4000-8000-00000000000d', 'aaaaaaaa-0000-4000-8000-00000000000a', 'logo', 'customer-briefing-assets', 'aaaaaaaa-0000-4000-8000-00000000000a/d0000000-0000-4000-8000-00000000000d.png', 'logo-fulana.png', 'image/png', 1000, now() + interval '20 days');
insert into site_private.customer_magazines (id, owner_id, nome, modelo) values
  ('e0000000-0000-4000-8000-00000000000e', 'aaaaaaaa-0000-4000-8000-00000000000a', 'Revista da Fulana', 'editorial'),
  ('e0000000-0000-4000-8000-00000000000f', 'aaaaaaaa-0000-4000-8000-00000000000a', 'Revista excluida', 'editorial');
insert into site_private.customer_occasion_favorites (customer_user_id, occasion_id) values ('aaaaaaaa-0000-4000-8000-00000000000a', 'dia-das-maes');
insert into site_private.shared_selections (management_token_hash, items, person_email_sha256)
values (repeat('c', 64), '[{"id":"33333333-3333-4333-8333-333333333333","q":10}]', site_private.email_hash('dona@example.test'));
insert into site_private.commercial_operators (user_id, display_name, is_active) values ('aaaaaaaa-0000-4000-8000-00000000000a', 'Dona tambem opera', true);
insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at)
values ('bloqueio-alheio-01', repeat('d', 64), 'site-promo-brindes', 'Outra Pessoa', 'Outra', 'outra@example.test', '(11) 95555-0002', now());

-- 2. Excluir uma peca na conta: some para a pessoa, fica no cofre.
select pg_temp.fotografar();
select ok(public.delete_my_magazine('e0000000-0000-4000-8000-00000000000f'), 'a pessoa exclui uma revista');
select is((select count(*)::int from site_private.customer_magazines where nome = 'Revista excluida'), 0, 'ela some da conta');
select is(pg_temp.perdidas(null), 0, 'e nenhuma linha se perde');
select is((select actor_user_id::text from site_private.customer_data_vault where source_table = 'customer_magazines'), 'aaaaaaaa-0000-4000-8000-00000000000a', 'o cofre sabe quem excluiu');
select is((select count(*)::int from site_private.customer_data_vault where protocol is not null), 0, 'exclusao comum nao tem protocolo');
update site_private.quote_requests set phone = '(11) 95555-0009' where client_request_id = 'bloqueio-alheio-01';
select is((select count(*)::int from site_private.customer_data_vault where source_table = 'quote_requests'), 0, 'mudanca do dia a dia nao vai para o cofre');

-- 3. O pedido de apagamento.
select pg_temp.fotografar();
create temp table resposta as select public.delete_my_data() r;
select matches((select r ->> 'protocol' from resposta), '^BL[0-9]{6}-[0-9A-F]{8}$', 'a pessoa recebe um protocolo');
select ok((select (r ->> 'blockedAt')::timestamptz = now() from resposta), 'e a data');
select is((select r -> 'storagePathsToRemove' from resposta), '[]'::jsonb, 'nenhum arquivo e para remover');
select is(pg_temp.perdidas((select r ->> 'protocol' from resposta)), 0, 'NADA se perde: cada linha mudada ou excluida esta inteira no cofre');
select ok(exists (select 1 from site_private.customer_data_vault where source_table = 'auth.users' and row_data ->> 'email' = 'dona@example.test' and protocol = (select r ->> 'protocol' from resposta)), 'a identidade da conta tambem');
select ok(not exists (select 1 from site_private.customer_data_vault where row_data ? 'encrypted_password'), 'mas nunca a senha');
select is((select count(*)::int from auth.users where email = 'dona@example.test'), 0, 'a conta e encerrada');

-- 4. Fora de uso.
create function pg_temp.em_uso() returns text language plpgsql as $$
declare v text; achado text := ''; tem boolean; begin
  for v in select t from tabelas loop
    execute format('select exists (select 1 from site_private.%I x where to_jsonb(x)::text ~ ''Fulana|dona@example|95555-0001'')', v) into tem;
    if tem then achado := achado || v || ' '; end if;
  end loop; return achado;
end $$;
select is(pg_temp.em_uso(), '', 'nenhuma tabela em uso guarda dado da pessoa');
select ok(not site_private.lead_captado_pode_sair((select id from pedido)), 'o pedido nao sai mais para outro sistema');
select is((select count(*)::int from site_private.shared_selections where revoked_at is null and management_token_hash = repeat('c', 64)), 0, 'o link dela para de abrir');
select ok((select title like 'Dados bloqueados a pedido do titular (protocolo BL%' from site_private.quote_request_events where event_type = 'data_erased'), 'a linha do tempo diz bloqueado, com o protocolo');
select is((select protocols from site_private.erased_customer_identities where email_sha256 = site_private.email_hash('dona@example.test')), (select array[r ->> 'protocol'] from resposta), 'a identidade aponta para o protocolo');
select ok(exists (select 1 from site_private.customer_data_vault where source_table = 'commercial_operators' and row_data ->> 'display_name' = 'Dona tambem opera'), 'quem tambem era operador nao perde o cadastro');
select ok(exists (select 1 from site_private.customer_data_vault where source_table = 'public.evento_publicacao_falha' and row_data #>> '{dados,nome}' = 'Dona Fulana'), 'o conteudo do aviso que esperava tambem fica');
select is((select contact_name from site_private.quote_requests where client_request_id = 'bloqueio-alheio-01'), 'Outra Pessoa', 'quem nao pediu nada nao e tocado');
select ok(not exists (select 1 from site_private.customer_data_vault where row_data::text ~ 'Outra Pessoa'), 'nem entra no cofre');

-- 5. O arquivo fica no armazenamento.
insert into site_private.storage_deletion_queue (bucket, object_path) values ('customer-briefing-assets', 'x/excluido-pela-pessoa.png') on conflict do nothing;
select is(public.get_briefing_asset_retention_candidates(100), '{"objects": []}'::jsonb, 'com a limpeza desligada nenhum arquivo e removido');
set local site.apagamento_automatico = 'on';
select ok(jsonb_array_length(public.get_briefing_asset_retention_candidates(100) -> 'objects') > 0, 'o codigo da limpeza segue inteiro para quando houver decisao');
set local site.apagamento_automatico = 'off';

-- 6. Pelo atendimento, com o mesmo resultado; e repetido.
select pg_temp.como(null);
select pg_temp.fotografar();
create temp table atendimento as select public.erase_customer_data('outra@example.test') r;
select is(pg_temp.perdidas((select r ->> 'protocol' from atendimento)), 0, 'pedido feito por fora tambem nao perde nada');
select isnt((select r ->> 'protocol' from atendimento), (select r ->> 'protocol' from resposta), 'cada pedido tem o seu protocolo');
create temp table repetido as select public.erase_customer_data('outra@example.test') r;
select is((select r ->> 'protocol' from repetido), (select r ->> 'protocol' from atendimento), 'repetir o pedido devolve o MESMO protocolo, o que leva aos dados');
select is((select (r ->> 'blockedAt')::timestamptz from repetido), (select (r ->> 'blockedAt')::timestamptz from atendimento), 'com a data do bloqueio de verdade');
select is((select cardinality(protocols) from site_private.erased_customer_identities where email_sha256 = site_private.email_hash('outra@example.test')), 1, 'e a identidade nao ganha protocolo vazio');
insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at)
values ('bloqueio-voltou-01', repeat('f', 64), 'site-promo-brindes', 'Outra Pessoa', 'Outra', 'outra@example.test', '(11) 95555-0002', now());
create temp table voltou as select public.erase_customer_data('outra@example.test') r;
select isnt((select r ->> 'protocol' from voltou), (select r ->> 'protocol' from atendimento), 'quem voltou a usar o site e pede de novo ganha outro protocolo');
select is((select protocols from site_private.erased_customer_identities where email_sha256 = site_private.email_hash('outra@example.test')),
  array[(select r ->> 'protocol' from atendimento), (select r ->> 'protocol' from voltou)], 'e a identidade guarda os dois, sem esconder o primeiro');
select matches((select public.erase_customer_data('nunca-usou@example.test') ->> 'protocol'), '^BL', 'pedido de quem nao tinha dado tambem ganha protocolo');
-- Quem ja tinha pedido antes deste cofre: a data daquele pedido e trocada, mas a anterior fica guardada.
insert into site_private.erased_customer_identities (email_sha256, erased_at) values
  (site_private.email_hash('antiga@example.test'), '2026-11-21 12:00+00'), (site_private.email_hash('antiga-vazia@example.test'), '2026-11-21 12:00+00');
insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, client_submitted_at)
values ('bloqueio-antiga-01', repeat('9', 64), 'site-promo-brindes', 'Pessoa Antiga', 'Antiga', 'antiga@example.test', '(11) 95555-0003', now());
create temp table antiga as select e, public.erase_customer_data(e) ->> 'protocol' p from unnest(array['antiga@example.test', 'antiga-vazia@example.test']) e;
select is((select count(*)::int from antiga join site_private.customer_data_vault c on c.protocol = p and c.source_table = 'erased_customer_identities'
  where (c.row_data ->> 'erased_at')::timestamptz = '2026-11-21 12:00+00' and c.row_data ->> 'email_sha256' = site_private.email_hash(e)), 2, 'a data do pedido antigo fica no cofre, com ou sem dado a guardar');
select is((select count(*)::int from antiga join site_private.erased_customer_identities i on i.email_sha256 = site_private.email_hash(e) where i.protocols = array[p] and i.erased_at = now()), 2, 'e a identidade passa a valer pelo pedido novo');
update site_private.erased_customer_identities set erased_at = now() - interval '2 days' where email_sha256 in (select site_private.email_hash(e) from antiga);
create temp table antiga_repetida as select e, p, public.erase_customer_data(e) r2, public.erase_customer_data(e) r3 from antiga;
select is((select count(*)::int from antiga_repetida where r2 ->> 'protocol' = p and r3 ->> 'protocol' = p), 2, 'tres pedidos seguidos continuam com um protocolo so');
select is((select count(*)::int from antiga_repetida where (r2 ->> 'blockedAt')::timestamptz = now() - interval '2 days' and (r3 ->> 'blockedAt')::timestamptz = now() - interval '2 days'), 2, 'com a data do primeiro, mesmo de quem nao tinha dado nenhum');
select is((select count(*)::int from antiga join site_private.erased_customer_identities i on i.email_sha256 = site_private.email_hash(e) where i.erased_at = now() - interval '2 days' and cardinality(i.protocols) = 1), 2, 'e a data registrada nao muda');
select is((select count(*)::int from site_private.customer_data_vault where source_table = 'erased_customer_identities' and row_data ->> 'email_sha256' = site_private.email_hash('antiga-vazia@example.test')), 1, 'sem guardar a identidade de novo');
select is(current_setting('site.titular_block_protocol', true), '', 'o protocolo nao vaza para a proxima operacao');
select throws_ok($$ select public.erase_customer_data('nao-e-email') $$, '22023', 'invalid_erasure_email', 'e-mail invalido continua recusado');

-- 7. Abrir o cofre deixa rastro, e ninguem abre por API.
select throws_ok($$ select * from site_private.open_customer_vault('Fulano', 'curto', 'BL000000-00000000') $$, '22023', 'vault_access_requires_who_reason_and_target', 'sem motivo o cofre nao abre');
select throws_ok($$ select * from site_private.open_customer_vault('Administrador', 'pedido do juridico, caso 12') $$, '22023', 'vault_access_requires_who_reason_and_target', 'sem alvo tambem nao');
select ok((select count(*) > 0 from site_private.open_customer_vault('Administrador', 'pedido do juridico, caso 12', (select r ->> 'protocol' from resposta))), 'com nome, motivo e protocolo abre');
select ok((select performed_by like 'Administrador (%' and filter like 'protocolo BL% | motivo: pedido do juridico, caso 12' and row_count > 0 and occurred_at = now()
  from site_private.pii_read_audit_log where table_name = 'customer_data_vault'), 'e fica registrado quem, quando, por que e quantas linhas');
select is((select count(*)::int from unnest(array['anon', 'authenticated', 'service_role', 'site_api']) papel
  where has_table_privilege(papel, 'site_private.customer_data_vault', 'select, insert, update, delete')
    or has_function_privilege(papel, 'site_private.open_customer_vault(text,text,text,uuid)', 'execute')
    or has_function_privilege(papel, 'site_private.anonymize_customer_data(text,uuid)', 'execute')), 0, 'navegador, API e chave de servico nao alcancam o cofre');
select ok(not has_function_privilege('authenticated', 'public.erase_customer_data(text,uuid)', 'execute') and has_function_privilege('service_role', 'public.erase_customer_data(text,uuid)', 'execute')
  and has_function_privilege('authenticated', 'public.delete_my_data()', 'execute'), 'as portas do pedido continuam as mesmas');
select is((select count(*)::int from tabelas where not exists (select 1 from pg_trigger where tgrelid = ('site_private.' || t)::regclass and tgname = t || '_keep_deleted')
  or not exists (select 1 from pg_trigger where tgrelid = ('site_private.' || t)::regclass and tgname = t || '_keep_blocked')), 0, 'todas as tabelas com dado de pessoa estao cobertas');
select is((select string_agg(c.relname, ', ') from pg_class c join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'site_private'
  where c.relkind = 'r' and exists (select 1 from pg_constraint f where f.contype = 'f' and f.conrelid = c.oid and f.confdeltype = 'c'
    and f.confrelid in ('auth.users'::regclass, 'site_private.quote_requests'::regclass, 'site_private.contact_requests'::regclass))
    and c.relname not in (select t from tabelas)), null, 'tabela nova ligada a conta ou pedido precisa entrar no cofre');

select * from finish();
rollback;
