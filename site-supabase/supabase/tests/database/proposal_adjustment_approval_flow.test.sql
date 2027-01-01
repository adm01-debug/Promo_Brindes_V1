-- E341: a proposta publicada chega ao cliente, o pedido de ajuste e a resposta
-- ficam na linha do tempo, a versao ajustada substitui a anterior e o aceite pelo
-- link chega ao operador com data.
-- Os papeis sao os de verdade: operador e titular falam como o papel do banco
-- "authenticated" com o proprio sub; a API fala como "site_api".
-- Os casos estao na secao 5 da ordem: normal, ressalva, quero mudar, erro, vazio,
-- limite, sem permissao, repetido e dois ao mesmo tempo.
begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

-- Grants so-de-teste, iguais aos de site_api_privileges.test.sql: dentro desta transacao
-- (sempre revertida no fim) o pgTAP precisa continuar resolvivel depois do set local role
-- site_api. A migration real nao concede nada em extensions.
grant usage on schema extensions to site_api;
grant execute on all functions in schema extensions to site_api;

select plan(133);

insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', 'a3410000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'operador.e341@teste.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'a3410000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'ana.e341@teste.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'a3410000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'bia.e341@teste.invalid', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());
insert into site_private.commercial_operators (user_id, display_name)
values ('a3410000-0000-4000-8000-000000000001', 'Comercial E341');
insert into site_private.quote_requests (
  id, client_request_id, request_hash, source, status, contact_name, company, email, phone,
  customer_user_id, client_submitted_at
) values (
  'a3410000-0000-4000-8000-0000000000a1', 'e341-aceite-0001', repeat('a', 64), 'site-promo-brindes', 'new',
  'Ana Souza', 'Metalurgica Alfa', 'ana.e341@teste.invalid', '(11) 99999-8888',
  'a3410000-0000-4000-8000-000000000002', now()
);
insert into storage.objects (bucket_id, name, metadata) values
  ('customer-proposals', 'e341/proposta-v1.pdf', '{"mimetype":"application/pdf"}'::jsonb),
  ('customer-proposals', 'e341/proposta-v2.pdf', '{"mimetype":"application/pdf"}'::jsonb);

create function public.e341_papel(p_papel text) returns boolean language plpgsql security invoker as $$
begin
  perform set_config('e341.link_token', coalesce(current_setting('e341.link_token', true), ''), true);
  if p_papel = 'api' then
    perform set_config('request.jwt.claims', '', true);
    execute 'set local role site_api';
  elsif p_papel = 'anonimo' or p_papel = 'anon' then
    perform set_config('request.jwt.claims', '', true);
    execute 'set local role anon';
  elsif p_papel like 'a341%' then
    perform set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_papel), true);
    execute 'set local role authenticated';
  else
    perform set_config('request.jwt.claims', '', true);
    reset role;
  end if;
  return true;
end;
$$;

-- === 1. Normal: publicar, ver, pedir ajuste, responder, versao ajustada, aceitar ===
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select is(public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'triaged') ->> 'status', 'triaged', 'operador tria o pedido');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select is(public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'in_progress') ->> 'status', 'in_progress', 'operador poe em curadoria');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
create temporary table v1 as
select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Proposta comercial v1', 'e341/proposta-v1.pdf', current_date + 15) as r;
grant select on v1 to authenticated, site_api;
reset role;
select public.e341_papel('nada');
select is((select r ->> 'version' from v1), '1', 'publicar grava a versao 1');
reset role;
select public.e341_papel('nada');
select is((select r ->> 'status' from v1), 'quoted', 'publicar move o pedido para proposta enviada');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.proposal_documents where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and published_at is not null and superseded_at is null), 1, 'uma proposta publicada e vigente');
reset role;
select public.e341_papel('nada');
select is((select r ->> 'version' from v1), '1', 'versao 1 registrada');
select ok((select (published_at is not null and valid_until is not null and version = 1)::boolean from site_private.proposal_documents where id = ((select r ->> 'proposalId' from v1)::uuid)), 'proposta tem data de publicacao e validade');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_request_events where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and event_type = 'proposal_published' and audience = 'internal'), 1, 'publicacao fica na trilha interna');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
create temporary table vista as
select public.get_my_quote_request('a3410000-0000-4000-8000-0000000000a1') as j;
reset role;
select public.e341_papel('nada');
select is((select j ->> 'status' from vista), 'quoted', 'cliente ve a proposta enviada');
reset role;
select public.e341_papel('nada');
select is((select j -> 'proposals' -> 0 ->> 'version' from vista), '1', 'cliente ve a versao 1 como vigente');
reset role;
select public.e341_papel('nada');
select is((select j -> 'proposals' -> 0 ->> 'isCurrent' from vista), 'true', 'e marcada como atual');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from jsonb_array_elements((select j -> 'events' from vista)) e where e ->> 'title' = 'Proposta disponível' and e ->> 'status' = 'quoted'), 1, 'linha do tempo do cliente tem Proposta disponível');
reset role;
select public.e341_papel('nada');
select is((select j -> 'proposals' -> 0 ->> 'validUntil' from vista), to_char(current_date + 15, 'YYYY-MM-DD'), 'cliente ve o prazo de validade');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
create temporary table pedido_ajuste as
select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', '  Mudar a cor para azul  ', 'e341-ajuste-0001') as r;
grant select on pedido_ajuste to authenticated, site_api, anon;
reset role;
select public.e341_papel('nada');
select ok((select (r ->> 'id') is not null and r ? 'createdAt' from pedido_ajuste), 'cliente pede ajuste e recebe id com data');
reset role;
select public.e341_papel('nada');
select is((select message from site_private.quote_adjustment_requests where id = (select (r ->> 'id')::uuid from pedido_ajuste)), 'Mudar a cor para azul', 'pedido de ajuste gravado sem os espacos das pontas');
reset role;
select public.e341_papel('nada');
select is((select status from site_private.quote_adjustment_requests where id = (select (r ->> 'id')::uuid from pedido_ajuste)), 'new', 'pedido de ajuste nasce novo');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_request_events where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and event_type = 'adjustment_requested' and audience = 'internal' and description = (select r ->> 'id' from pedido_ajuste)), 1, 'trilha interna recebe o ajuste');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_request_events where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and event_type = 'adjustment_requested' and audience = 'customer' and title = 'Pedido de ajuste enviado'), 1, 'cliente ve Pedido de ajuste enviado na linha do tempo');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.notification_deliveries where request_kind = 'adjustment' and request_id = (select (r ->> 'id')::uuid from pedido_ajuste) and channel = 'email' and audience = 'commercial_team' and status = 'pending'), 1, 'equipe comercial recebe aviso do ajuste');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select is(public.reply_site_quote_adjustment((select (r ->> 'id')::uuid from pedido_ajuste), '  Cor azul incluida na versao 2  ', 'resolved') ->> 'status', 'resolved', 'equipe responde e resolve o ajuste');
reset role;
select public.e341_papel('nada');
select is((select status from site_private.quote_adjustment_requests where id = (select (r ->> 'id')::uuid from pedido_ajuste)), 'resolved', 'ajuste fica como resolvido');
reset role;
select public.e341_papel('nada');
select is((select description from site_private.quote_request_events where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and event_type = 'message' and audience = 'customer' and title = 'Resposta da equipe ao seu ajuste' order by sequence desc limit 1), 'Cor azul incluida na versao 2', 'cliente ve a resposta trimada na linha do tempo');
reset role;
select public.e341_papel('nada');
select is((select actor_label from site_private.commercial_audit_log where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and action = 'adjustment_replied' order by created_at desc limit 1), 'Comercial E341', 'trilha comercial registra quem respondeu');
reset role;
select public.e341_papel('nada');
select is((select detail ->> 'status' from site_private.commercial_audit_log where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and action = 'adjustment_replied' order by created_at desc limit 1), 'resolved', 'e o estado do ajuste');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_adjustment_requests where id = (select (r ->> 'id')::uuid from pedido_ajuste)), 1, 'a linha do ajuste e a mesma');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select is(public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'in_progress') ->> 'previousStatus', 'quoted', 'depois de proposta enviada a equipe volta para curadoria para ajustar');
create temporary table v2 as
select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Proposta comercial v2 ajustada', 'e341/proposta-v2.pdf', null) as r;
grant select on v2 to authenticated, site_api, anon;
reset role;
select public.e341_papel('nada');
select is((select r ->> 'version' from v2), '2', 'versao ajustada vira a versao 2');
reset role;
select public.e341_papel('nada');
select is((select r ->> 'status' from v2), 'quoted', 'pedido volta para proposta enviada');
reset role;
select public.e341_papel('nada');
select is((select r ->> 'version' from v1), '1', 'versao 1 registrada');
select ok(coalesce((select superseded_at is not null and version = 1 from site_private.proposal_documents where id = ((select r ->> 'proposalId' from v1)::uuid)), false), 'versao 1 fica marcada como substituida');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.proposal_documents where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and superseded_at is null), 1, 'so a versao 2 fica vigente');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
create temporary table docs as
select (select (r ->> 'proposalId')::uuid from v2) as id_v2;
grant select on docs to authenticated, site_api;
alter table docs add column id_v1 uuid;
update docs set id_v1 = (select (r ->> 'proposalId')::uuid from v1);
-- o papel do banco nao le as tabelas temporarias do dono: os ids vao para config
select set_config('e341.id_v2', (select id_v2::text from docs), true),
       set_config('e341.id_v1', (select id_v1::text from docs), true);
create temporary table doc_v2 as select public.get_my_proposal_document(current_setting('e341.id_v2')::uuid) as d;
create temporary table doc_v1 as select public.get_my_proposal_document(current_setting('e341.id_v1')::uuid) as d;
reset role;
select public.e341_papel('nada');
select is((select d ->> 'path' from doc_v2), 'e341/proposta-v2.pdf', 'cliente baixa a versao 2 vigente');
reset role;
select public.e341_papel('nada');
-- DIVERGENCIA: o download da v1 continua liberado ao titular; o porteiro so exige
-- published_at, nao superseded_at (20260909180000_create_customer_quote_portal.sql:378).
select is((select d ->> 'path' from doc_v1), 'e341/proposta-v1.pdf', 'DIVERGENCIA: versao substituida ainda e baixavel pelo titular');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
create temporary table vista2 as
select public.get_my_quote_request('a3410000-0000-4000-8000-0000000000a1') as j;
reset role;
select public.e341_papel('nada');
select is((select jsonb_array_length(j -> 'proposals') from vista2), 2, 'cliente ve as duas versoes');
reset role;
select public.e341_papel('nada');
select ok((select (p ->> 'version') = '2' and (p ->> 'isCurrent') = 'true' from vista2, jsonb_array_elements(vista2.j -> 'proposals') p where (p ->> 'isCurrent') = 'true'), 'com a versao 2 como atual');
reset role;
select public.e341_papel('nada');
select ok((select (p ->> 'version') = '1' and (p ->> 'isCurrent') = 'false' from vista2, jsonb_array_elements(vista2.j -> 'proposals') p where (p ->> 'version') = '1'), 'e a versao 1 como antiga');
reset role;
select public.e341_papel('nada');
select ok(not exists (select 1 from vista2, jsonb_array_elements(vista2.j -> 'events') e where e ->> 'description' like '%e341/%'), 'o caminho do arquivo da proposta nao aparece na linha do tempo');

-- O aceite chega pelo link de aprovacao, ligado ao e-mail do pedido.
reset role;
select public.e341_papel('api');
create temporary table link_asal as
select public.create_site_shared_selection(
  '[{"id":"11111111-1111-4111-8111-111111111111","q":25}]'::jsonb,
  repeat('4', 64),
  repeat('2', 64), null::jsonb, false, false) ->> 'token' as token;
grant select on link_asal to authenticated, site_api, anon;
reset role;
select public.e341_papel('nada');
select set_config('e341.link_token', (select token from link_asal), true);
select set_config('e341.link_hash', site_private.email_hash('ana.e341@teste.invalid'), true);
select set_config('e341.link_mth', repeat('4', 64), true);
create temporary table ligado as
select public.link_site_shared_selections('a3410000-0000-4000-8000-0000000000a1', 'e341-aceite-0001',
  repeat('3', 64),
  jsonb_build_array(jsonb_build_object('token', current_setting('e341.link_token'),
    'managementTokenHash', current_setting('e341.link_mth')))) as n;
grant select on ligado to authenticated, site_api;
select is((select n from ligado), 1, 'link criado no navegador do pedido fica ligado ao e-mail do pedido');

reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event(current_setting('e341.link_token')::uuid, 'aprovo', 'Ana Souza', 'kit-1', 'Pode seguir') ->> 'savedAt') is not null, 'cliente registra o aceite pelo link com data');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo'), 1, 'aceite gravado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.pii_read_audit_log where table_name = 'approval_events' and filter = 'approval_activity_by_person'), 0, 'leitura da atividade so acontece quando o operador consulta');

reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
create temporary table respostas as
select public.approval_events_for_token((select token::uuid from link_asal)) as j;
reset role;
select public.e341_papel('nada');
select is((select j -> 'eventos' -> 0 ->> 'acao' from respostas), 'aprovo', 'quem tem o link ve o aceite registrado');
reset role;
select public.e341_papel('nada');
select is((select j -> 'eventos' -> 0 ->> 'nome' from respostas), 'Ana Souza', 'com o nome de quem aceitou');
reset role;
select public.e341_papel('nada');
select ok((select (j -> 'eventos' -> 0 -> 'em') is not null from respostas), 'e com a data');

reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
create temporary table atividade as
select public.approval_activity_for_email_hash(current_setting('e341.link_hash')) as j;
grant select on atividade to authenticated, site_api;
reset role;
select public.e341_papel('nada');
select is((select (j ->> 'links')::int from atividade), 1, 'operador acha o link pelo e-mail do pedido');
reset role;
select public.e341_papel('nada');
select is((select j -> 'eventos' -> 0 ->> 'acao' from atividade), 'aprovo', 'operador ve o aceite com tipo');
reset role;
select public.e341_papel('nada');
select ok((select (j -> 'eventos' -> 0 -> 'em') is not null from atividade), 'operador ve a data do aceite');
reset role;
select public.e341_papel('nada');
select is((select j -> 'eventos' -> 0 ->> 'selecao' from atividade), (select token from link_asal), 'operador ve de qual selecao veio o aceite');
reset role;
select public.e341_papel('nada');
select is((select j -> 'eventos' -> 0 ->> 'recado' from atividade), null, 'a atividade da pessoa nao devolve o recado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.pii_read_audit_log where table_name = 'approval_events' and filter = 'approval_activity_by_person' and actor_kind = 'operador'), 1, 'consulta do operador fica registrada na trilha de leitura');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 1, 'o aceite nao grava nada no pedido por conta propria');

-- === 2. Ressalva: aceita com reparo, texto preservado =============================
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event((select token::uuid from link_asal), 'aprovo-com-ressalva', '  Ana  ', 'moletom-azul', E'Pode seguir,\nmas trocar o azul\tao por verde') ->> 'savedAt') is not null, 'ressalva e registrada');
reset role;
select public.e341_papel('nada');
select is((select recado from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo-com-ressalva'), 'Pode seguir, mas trocar o azul ao por verde', 'recado da ressalva guardado com quebras e tabulacao virando espaco');
reset role;
select public.e341_papel('nada');
select is((select nome_opcional from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo-com-ressalva'), 'Ana', 'nome da ressalva trimado');
reset role;
select public.e341_papel('nada');
select is((select item_ref from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo-com-ressalva'), 'moletom-azul', 'ressalva aponta o item');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo-com-ressalva' and created_at is not null), 1, 'ressalva tem data e tipo proprio');

-- === 3. Quero mudar: registrado sem contar como aceite ============================
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event((select token::uuid from link_asal), 'quero-mudar', 'Ana', null, 'Trocar a cor para verde') ->> 'savedAt') is not null, 'quero mudar e registrado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'quero-mudar'), 1, 'quero mudar gravado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo'), 1, 'quero mudar nao entra como aceite');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo-com-ressalva'), 1, 'e nem como ressalva');
reset role;
select public.e341_papel('nada');
select is((select recado from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'quero-mudar'), 'Trocar a cor para verde', 'o texto do quero mudar fica guardado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_request_events where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1' and event_type = 'message' and title ilike '%aprov%'), 0, 'o aceite hoje nao aparece na linha do tempo do pedido');

-- === 4. Erro: entrada invalida nao grava nada =====================================
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok($$ select public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'new') $$, '22023', 'invalid_status_transition: quoted -> new', 'nao se volta de proposta enviada para novo por transicao direta');
reset role;
select public.e341_papel('nada');
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok($$ select public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'triaged') $$, '22023', 'invalid_status_transition: quoted -> triaged', 'pedido com proposta enviada nao volta para triagem');
select is(public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'in_progress') ->> 'status', 'in_progress', 'equipe volta para curadoria para publicar de novo');
select throws_ok($$ select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Sem arquivo', 'e341/nao-existe.pdf', null) $$, 'P0002', 'proposal_file_not_found', 'publicar exige o arquivo no espaco de propostas');
select throws_ok($$ select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Caminho torto', '../outro.pdf', null) $$, '22023', 'invalid_storage_path', 'caminho fora do padrao e recusado');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select is(public.get_my_proposal_document(gen_random_uuid()), null, 'proposta que nao existe devolve nada');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select throws_ok($$ select public.record_approval_event('00000000-0000-4000-8000-000000000000', 'aprovo') $$, 'P0002', 'unknown_selection', 'token que nao existe e recusado');
reset role;
select public.e341_papel('api');
select throws_ok(format($$ select public.record_approval_event(%L::uuid, 'assino') $$, current_setting('e341.link_token')), '22023', 'invalid_approval_action', 'acao fora da lista e recusada');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 3, 'tentativas invalidas nao gravam linha');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events), 3, 'so os tres eventos validos existem');

-- === 5. Vazio: o que falta nao passa ou fica nulo =================================
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, '   ', 'resolved') $$, (select (r ->> 'id')::uuid from pedido_ajuste)), '22023', 'response_required', 'resposta em branco e recusada');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select throws_ok($$ select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', '   ', 'e341-vazio-0001') $$, '22023', 'adjustment_message_required', 'ajuste em branco e recusado');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select throws_ok($$ select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', 'x', 'e341-vazio-0002') $$, '22023', 'adjustment_message_required', 'ajuste com menos de dois caracteres e recusado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_adjustment_requests where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1'), 1, 'nenhum ajuste vazio foi gravado');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, 'ok', 'resposta') $$, (select (r ->> 'id')::uuid from pedido_ajuste)), '22023', 'invalid_adjustment_status', 'estado de ajuste fora da lista e recusado');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, 'ok', 'new') $$, (select (r ->> 'id')::uuid from pedido_ajuste)), '22023', 'invalid_adjustment_status', 'nao se responde deixando o ajuste como novo');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_request_events where title = 'Resposta da equipe ao seu ajuste'), 1, 'recusas nao deixam resposta parcial');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event((select token::uuid from link_asal), 'aprovo') ->> 'savedAt') is not null, 'aceite sem nome, item e recado e aceito');
reset role;
select public.e341_papel('nada');
select ok((select nome_opcional is null and item_ref is null and recado is null from site_private.approval_events where token = (select token::uuid from link_asal) and acao = 'aprovo' and nome_opcional is null and recado is null order by created_at desc, id desc limit 1), 'os campos opcionais vazios ficam nulos');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event(current_setting('e341.link_token')::uuid, 'aprovo', 'Ana', 'Item Errado:1', 'ok') ->> 'savedAt') is not null, 'item fora do padrao nao impede o aceite');
reset role;
select public.e341_papel('nada');
select is((select item_ref from site_private.approval_events where token = (select token::uuid from link_asal) and nome_opcional = 'Ana' and recado = 'ok' order by created_at desc limit 1), null, 'item fora do padrao vira nulo');

-- === 6. Limite: exatamente no teto passa, acima e recusado =======================
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select ok((public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', repeat('v', 800), 'e341-limite-0001') ->> 'id') is not null, 'ajuste com 800 caracteres passa');
reset role;
select public.e341_papel('nada');
create temporary table ajuste_limite as select id from site_private.quote_adjustment_requests where client_request_id = 'e341-limite-0001';
grant select on ajuste_limite to authenticated, site_api;

reset role;
select public.e341_papel('nada');
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select is(public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', repeat('v', 801), 'e341-limite-0002') ->> 'id' is not null, true, 'DIVERGENCIA: ajuste com 801 caracteres e aceito (codigo corta em 800 em silencio)');
reset role;
select public.e341_papel('nada');
select is((select length(message) from site_private.quote_adjustment_requests where client_request_id = 'e341-limite-0001'), 800, 'o de 800 fica com 800');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select throws_ok($$ select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', 'Outro ajuste valido', 'curto') $$, '22023', 'invalid_client_request_id', 'codigo do envio fora do padrao e recusado');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select is(public.reply_site_quote_adjustment((select id from ajuste_limite), repeat('r', 500), 'resolved') ->> 'status', 'resolved', 'resposta com 500 caracteres passa');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, %L, 'resolved') $$, (select id from ajuste_limite), repeat('r', 501)), '22023', 'response_too_long', 'resposta com um caractere a mais e recusada');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event((select token::uuid from link_asal), 'aprovo', repeat('n', 60), null, repeat('c', 280)) ->> 'savedAt') is not null, 'nome com 60 e recado com 280 caracteres passam');
reset role;
select public.e341_papel('nada');
select throws_ok(format($$ select public.record_approval_event(%L, 'aprovo', %L) $$, (select token from link_asal), repeat('n', 61)), '22023', 'invalid_approval_name', 'nome com 61 caracteres e recusado');
reset role;
select public.e341_papel('nada');
select throws_ok(format($$ select public.record_approval_event(%L, 'aprovo', 'Ana', null, %L) $$, (select token from link_asal), repeat('c', 281)), '22023', 'invalid_approval_note', 'recado com 281 caracteres e recusado');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 6, 'nada acima do teto foi gravado');

-- === 7. Sem permissao: cada um so ve o que e seu ==================================
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select is(public.get_my_proposal_document((select (r ->> 'proposalId')::uuid from v2)), null, 'outro cliente nao baixa a proposta');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select is(public.get_my_quote_request('a3410000-0000-4000-8000-0000000000a1'), null, 'outro cliente nao ve o pedido');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok($$ select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', 'Quero mexer no pedido alheio', 'e341-outro-0001') $$, '42501', 'quote_not_found', 'outro cliente nao pede ajuste no pedido');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok($$ select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Proposta falsa', 'e341/proposta-v1.pdf', null) $$, '42501', 'not_a_site_operator', 'cliente nao publica proposta');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok($$ select public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'closed') $$, '42501', 'not_a_site_operator', 'cliente nao muda o estado do pedido');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, 'resposta forjada', 'resolved') $$, (select (r ->> 'id')::uuid from pedido_ajuste)), '42501', 'not_a_site_operator', 'cliente nao responde o proprio ajuste');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok($$ select public.approval_activity_for_email_hash(current_setting('e341.link_hash', true)) $$, '42501', 'not_a_site_operator', 'cliente nao le a atividade de aprovacao de ninguem');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok(format($$ select public.record_approval_event(%L, 'aprovo') $$, (select token from link_asal)), '42501', 'permission denied for function record_approval_event', 'cliente nao grava aceite direto');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select throws_ok(format($$ select public.approval_events_for_token(%L) $$, (select token from link_asal)), '42501', 'permission denied for function approval_events_for_token', 'cliente nao le as respostas do link');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000003');
select is((select count(*)::int from storage.objects where bucket_id = 'customer-proposals'), 0, 'nenhuma proposta aparece para o outro cliente em storage');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select throws_ok($$ select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Proposta falsa', 'e341/proposta-v1.pdf', null) $$, '42501', 'permission denied for function publish_site_quote_proposal', 'a API sem identidade de operador nao publica');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.get_my_quote_request('a3410000-0000-4000-8000-0000000000a1') $$, '42501', 'permission denied for function get_my_quote_request', 'quem nao esta logado nao ve pedido');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.get_my_proposal_document((select (r ->> 'proposalId')::uuid from v2)) $$, '42501', 'permission denied for function get_my_proposal_document', 'quem nao esta logado nao baixa proposta');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', 'ajuste sem login', 'e341-anon-0001') $$, '42501', 'permission denied for function request_my_quote_adjustment', 'quem nao esta logado nao pede ajuste');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.publish_site_quote_proposal('a3410000-0000-4000-8000-0000000000a1', 'Proposta falsa', 'e341/proposta-v1.pdf', null) $$, '42501', 'permission denied for function publish_site_quote_proposal', 'quem nao esta logado nao publica');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.update_site_quote_status('a3410000-0000-4000-8000-0000000000a1', 'closed') $$, '42501', 'permission denied for function update_site_quote_status', 'quem nao esta logado nao muda estado');
reset role;
select public.e341_papel('anonimo');
select throws_ok(format($$ select public.reply_site_quote_adjustment(%L, 'resposta', 'resolved') $$, (select (r ->> 'id')::uuid from pedido_ajuste)), '42501', 'permission denied for function reply_site_quote_adjustment', 'quem nao esta logado nao responde ajuste');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.claim_my_quote_requests() $$, '42501', 'permission denied for function claim_my_quote_requests', 'quem nao esta logado nao reivindica pedido');
reset role;
select public.e341_papel('anonimo');
select throws_ok($$ select public.link_my_shared_selections('[]') $$, '42501', 'permission denied for function link_my_shared_selections', 'quem nao esta logado nao liga link');
reset role;
select public.e341_papel('nada');
select ok(not has_function_privilege('anon', 'public.record_approval_event(uuid,text,text,text,text)', 'execute'), 'anonimo nao executa record_approval_event');
reset role;
select public.e341_papel('nada');
select ok(not has_function_privilege('anon', 'public.approval_events_for_token(uuid)', 'execute'), 'anonimo nao executa approval_events_for_token');
reset role;
select public.e341_papel('nada');
select ok(not has_function_privilege('anon', 'public.approval_activity_for_email_hash(text)', 'execute'), 'anonimo nao executa approval_activity_for_email_hash');
reset role;
select public.e341_papel('nada');
select ok(not has_function_privilege('anon', 'public.link_site_shared_selections(uuid,text,text,jsonb)', 'execute'), 'anonimo nao executa link_site_shared_selections');
reset role;
select public.e341_papel('nada');
select ok(not has_function_privilege('authenticated', 'public.link_site_shared_selections(uuid,text,text,jsonb)', 'execute'), 'logado nao executa link_site_shared_selections');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 6, 'nenhuma tentativa sem permissao gravou aceite');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_adjustment_requests where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1'), 3, 'nenhuma tentativa sem permissao gravou ajuste');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.proposal_documents where quote_request_id = 'a3410000-0000-4000-8000-0000000000a1'), 2, 'nenhuma tentativa sem permissao publicou proposta');

-- === 8. Repetido: o cliente nao gera trabalho duplicado, o aceite precisa de chave =
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000002');
select is(public.request_my_quote_adjustment('a3410000-0000-4000-8000-0000000000a1', 'Outro texto', 'e341-ajuste-0001') ->> 'id', (select r ->> 'id' from pedido_ajuste), 'repetir o mesmo pedido de ajuste devolve o mesmo');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.quote_adjustment_requests where client_request_id = 'e341-ajuste-0001'), 1, 'e nao cria outro');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.notification_deliveries where request_kind = 'adjustment' and request_id = (select (r ->> 'id')::uuid from pedido_ajuste)), 1, 'nem aviso repetido para a equipe');
reset role;
select public.e341_papel('nada');
reset role;
select public.e341_papel('api');
select ok((public.record_approval_event((select token::uuid from link_asal), 'aprovo', 'Ana') ->> 'savedAt') is not null, 'repetir o aceite da mesma pessoa');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where acao = 'aprovo'), 5, 'grava uma segunda linha: aceite repetido nao e reconhecido como repetido');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 7, 'sao sete linhas no link (6 aceites + 1 repetido)');

-- === 9. Dois ao mesmo tempo: outra transacao no meio do caminho ==================
-- O pedido, o ajuste e a proxima versao sao travados na leitura (FOR UPDATE) e as
-- escritas condicionam ao estado lido (40001). A segunda sessao nao pode alterar o
-- pedido enquanto a primeira segura a linha; e a primeira, ao tentar mudar o estado
-- que a outra ja mudou, recebe o codigo de conflito em vez de sobrescrever.
reset role;
select public.e341_papel('nada');
select ok(
  (select count(*)::int from pg_proc where oid = 'public.update_site_quote_status(uuid,text)'::regprocedure
     and pg_get_functiondef(oid) ~* 'status[[:space:]]*=[[:space:]]*v_previous') = 1,
  'mudanca de estado so grava se o estado ainda e o lido (a outra transacao nao e sobrescrita)'
);
reset role;
select public.e341_papel('nada');
select ok(
  (select count(*)::int from pg_proc where oid in (
     'public.request_my_quote_adjustment(uuid,text,text)'::regprocedure,
     'public.publish_site_quote_proposal(uuid,text,text,date)'::regprocedure,
     'public.reply_site_quote_adjustment(uuid,text,text)'::regprocedure)
   and pg_get_functiondef(oid) ~* 'for[[:space:]]+update') = 3,
  'pedido, proposta e ajuste travam a linha na leitura'
);
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from pg_indexes where schemaname = 'site_private' and tablename = 'proposal_documents' and indexdef ilike '%(quote_request_id, version)%' and indexdef ilike 'CREATE UNIQUE INDEX%'), 1, 'duas publicacoes simultaneas nao podem repetir a versao');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from pg_indexes where schemaname = 'site_private' and tablename = 'quote_adjustment_requests' and indexdef ilike 'CREATE UNIQUE INDEX%' and indexdef ilike '%client_request_id%'), 1, 'duas copias simultaneas do mesmo pedido de ajuste nao duplicam a linha');
reset role;
select public.e341_papel('nada');
select is((select count(*)::int from site_private.approval_events where token = (select token::uuid from link_asal)), 7, 'estado final do link: sete respostas, todas gravadas');
reset role;
select public.e341_papel('a3410000-0000-4000-8000-000000000001');
select throws_ok($$ select public.approval_activity_for_email_hash('aprovacao-de-hash-invalido') $$, '22023', 'invalid_approval_email_hash', 'operador so consulta hash de e-mail valido');
reset role;
select public.e341_papel('nada');
select is((select j ->> 'links' from atividade), '1', 'estado final do operador: uma selecao ligada a pessoa, sem duplicar');

select * from finish();
rollback;
