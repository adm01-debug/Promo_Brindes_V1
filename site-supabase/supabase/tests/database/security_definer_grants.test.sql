-- Issue #703: cada WARN do Security Advisor sobre SECURITY DEFINER precisa de uma
-- decisao registrada. Onde a funcao e a propria guarda (auth.uid(), rate limit,
-- assert_site_operator), a concessao a authenticated fica — e este teste a fixa para
-- que ninguem a revogue "para zerar o Advisor" e quebre a Area do Cliente ou o painel.
-- Onde o EXECUTE era desnecessario, ele sai e o teste tambem fixa isso.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(19);

-- === 1. anon nao alcanca nenhuma porta =========================================

select ok(not pg_catalog.has_function_privilege('anon', 'public.update_site_quote_status(uuid,text)', 'execute'),
  'anon nao muda status de orcamento');
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_site_notification_delivery_report(integer)', 'execute'),
  'anon nao le o relatorio de entregas');
select ok(not pg_catalog.has_function_privilege('anon', 'public.reprocess_site_notification_deliveries(uuid[],text)', 'execute'),
  'anon nao reprocessa entregas');
select ok(not pg_catalog.has_function_privilege('anon', 'public.cancel_site_notification_backlog(text)', 'execute'),
  'anon nao corta o backlog de notificacoes');
select ok(not pg_catalog.has_function_privilege('anon', 'public.increment_magazine_open(text)', 'execute'),
  'anon nao incrementa abertura de revista');
select ok(not pg_catalog.has_function_privilege('anon', 'public.matches_my_briefing_asset_upload(text,jsonb)', 'execute'),
  'anon nao valida upload');

-- === 2. authenticated continua alcancando (o guard esta dentro) ==================

select ok(pg_catalog.has_function_privilege('authenticated', 'public.update_site_quote_status(uuid,text)', 'execute'),
  'painel alcanca update_site_quote_status (assert_site_operator decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.get_site_notification_delivery_report(integer)', 'execute'),
  'painel alcanca o relatorio de entregas (assert_site_operator decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.reprocess_site_notification_deliveries(uuid[],text)', 'execute'),
  'painel alcanca o reprocessamento (assert_site_operator decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.cancel_site_notification_backlog(text)', 'execute'),
  'painel alcanca o corte de backlog (assert_site_operator decide)');

-- claim_my_quote_requests e do cliente: Area do Cliente reivindica o historico no
-- login (CustomerAuthContext.claimHistory) e so vincula orfaos do proprio e-mail.
select ok(pg_catalog.has_function_privilege('authenticated', 'public.claim_my_quote_requests()', 'execute'),
  'cliente reivindica o proprio historico no login');
select ok(not pg_catalog.has_function_privilege('anon', 'public.claim_my_quote_requests()', 'execute'),
  'anon nao reivindica historico');

-- === 3. Guards de storage continuam para authenticated (policy do Storage) ======

select ok(pg_catalog.has_function_privilege('authenticated', 'public.owns_my_briefing_asset_path(text)', 'execute'),
  'authenticated continua validando o proprio asset no download');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.matches_my_briefing_asset_upload(text,jsonb)', 'execute'),
  'authenticated continua validando o proprio upload');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.can_delete_my_unverified_briefing_asset_path(text)', 'execute'),
  'authenticated continua validando a exclusao do proprio asset');

-- === 4. service_role continua sendo a via de servidor ==========================

select ok(pg_catalog.has_function_privilege('service_role', 'public.get_site_notification_delivery_report(integer)', 'execute'),
  'service_role continua lendo o relatorio de entregas');
select ok(pg_catalog.has_function_privilege('service_role', 'public.update_site_quote_status(uuid,text)', 'execute'),
  'service_role continua mudando status de orcamento');

-- === 5. O guard do storage recusa caminho que nao e do usuario ================

set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee","role":"authenticated"}';

select is(public.owns_my_briefing_asset_path('briefing/00000000-0000-4000-8000-000000000000/arquivo.pdf'), false,
  'asset que nao existe no nome do usuario nao autoriza o Storage');
select is(public.can_delete_my_unverified_briefing_asset_path('briefing/00000000-0000-4000-8000-000000000000/arquivo.pdf'), false,
  'caminho fora do proprio asset nao pode ser apagado');

select * from finish();
rollback;
