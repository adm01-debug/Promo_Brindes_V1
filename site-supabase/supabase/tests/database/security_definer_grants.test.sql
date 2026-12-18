-- Issue #703: cada WARN do Security Advisor sobre SECURITY DEFINER precisa de uma
-- decisao registrada. Onde a funcao e a propria guarda (auth.uid(), rate limit,
-- assert_site_operator), a concessao a authenticated fica — e este teste a fixa para
-- que ninguem a revogue "para zerar o Advisor" e quebre a Area do Cliente ou o painel.
-- Onde o EXECUTE era desnecessario, ele sai e o teste tambem fixa isso.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(41);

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

-- === 3b. Kits, mockups e momentos da conta (issue #726) =========================
-- As onze RPCs da conta que o Advisor passou a apontar em 18/12/2026 nascem com
-- `security definer`, filtram por auth.uid() no corpo e so concedem a
-- authenticated (revoke all + grant execute na propria migration). A concessao
-- fica — revogar quebraria Meus kits, Mockups e Momentos — e o teste fixa os
-- dois lados: anon nao alcanca nenhuma e authenticated alcanca todas.

select ok(not pg_catalog.has_function_privilege('anon', 'public.list_my_kits(boolean)', 'execute'),
  'anon nao lista kits');
select ok(not pg_catalog.has_function_privilege('anon', 'public.save_my_kit(text,jsonb,jsonb,text,text)', 'execute'),
  'anon nao grava kit');
select ok(not pg_catalog.has_function_privilege('anon', 'public.duplicate_my_kit(uuid)', 'execute'),
  'anon nao duplica kit');
select ok(not pg_catalog.has_function_privilege('anon', 'public.set_my_kit_archived(uuid,boolean)', 'execute'),
  'anon nao arquiva kit');
select ok(not pg_catalog.has_function_privilege('anon', 'public.delete_my_kit(uuid)', 'execute'),
  'anon nao apaga kit');
select ok(not pg_catalog.has_function_privilege('anon', 'public.list_my_mockups()', 'execute'),
  'anon nao lista mockups');
select ok(not pg_catalog.has_function_privilege('anon', 'public.save_my_mockup(text,jsonb,uuid,uuid,uuid)', 'execute'),
  'anon nao grava mockup');
select ok(not pg_catalog.has_function_privilege('anon', 'public.delete_my_mockup(uuid)', 'execute'),
  'anon nao apaga mockup');
select ok(not pg_catalog.has_function_privilege('anon', 'public.list_my_moments()', 'execute'),
  'anon nao lista momentos');
select ok(not pg_catalog.has_function_privilege('anon', 'public.save_my_moment(text,date,timestamptz,text)', 'execute'),
  'anon nao grava momento');
select ok(not pg_catalog.has_function_privilege('anon', 'public.delete_my_moment(uuid)', 'execute'),
  'anon nao apaga momento');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.list_my_kits(boolean)', 'execute'),
  'cliente alcanca lista kits (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.save_my_kit(text,jsonb,jsonb,text,text)', 'execute'),
  'cliente alcanca grava kit (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.duplicate_my_kit(uuid)', 'execute'),
  'cliente alcanca duplica kit (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.set_my_kit_archived(uuid,boolean)', 'execute'),
  'cliente alcanca arquiva kit (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.delete_my_kit(uuid)', 'execute'),
  'cliente alcanca apaga kit (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.list_my_mockups()', 'execute'),
  'cliente alcanca lista mockups (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.save_my_mockup(text,jsonb,uuid,uuid,uuid)', 'execute'),
  'cliente alcanca grava mockup (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.delete_my_mockup(uuid)', 'execute'),
  'cliente alcanca apaga mockup (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.list_my_moments()', 'execute'),
  'cliente alcanca lista momentos (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.save_my_moment(text,date,timestamptz,text)', 'execute'),
  'cliente alcanca grava momento (auth.uid() decide)');
select ok(pg_catalog.has_function_privilege('authenticated', 'public.delete_my_moment(uuid)', 'execute'),
  'cliente alcanca apaga momento (auth.uid() decide)');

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
