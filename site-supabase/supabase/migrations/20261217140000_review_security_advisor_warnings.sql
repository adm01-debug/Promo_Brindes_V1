-- Issue #703 (segunda leva): o Security Advisor acusa 47 funcoes SECURITY DEFINER
-- executaveis por `authenticated`. O revoke de anon em increment_magazine_open ja
-- esta em 20261217130000. Aqui cada funcao tem a concessao conferida contra o codigo,
-- nao contra a reputacao do alerta.
--
-- Tudo aditivo: nenhuma funcao e reescrita e nenhuma tabela muda. As excecoes
-- continuam concedidas a authenticated porque o navegador as chama e a funcao inteira
-- e o guard (auth.uid(), rate limit, ownership) — sao as policies de RLS:
--
--   * *_my_* / *my_* : o nome diz o que a funcao faz, e o corpo filtra por auth.uid().
--     Sem EXECUTE elas quebrariam a Area do Cliente (dados, revistas, kits, assets).
--     As tres de storage.objects (owns/matches/can_delete) tambem sao chamadas pela
--     policy do proprio Storage durante o download/upload; revogar quebraria o upload
--     de briefing. Rodam com o JWT do cliente, nao com o do operador.
--   * Back-office: publish/reply/update_/list_/get_site_quote_request ja exigem
--     assert_site_operator() no corpo. lookup_site_notification_suppression ja nasceu
--     assim (20261209120000). O Advisor segue apontando as quatro de notificacao e o
--     update_site_quote_status porque o grant e `authenticated` — o guard esta dentro,
--     entao a concessao fica como esta.
--
-- Quatro portas de operador alcancavam qualquer conta logada (qualquer pessoa cria
-- conta no site) so para chegar ao assert_site_operator() e receber 42501. O
-- back-office roda no navegador com o JWT do operador, e o guard e o que autoriza —
-- entao a concessao a authenticated continua necessaria, mas o Advisor segue apontando
-- a funcao. Nao ha o que revogar sem quebrar o painel: o tratamento e o comentario
-- abaixo, que registra a decisao. As funcoes NAO sao reescritas.
--
-- Diferente de claim_my_quote_requests, que NAO entra na lista: ele e do cliente, roda
-- no navegador (src/lib/customerAccount.ts, CustomerAuthContext.claimHistory) e so
-- vincula pedidos de orfaos do proprio e-mail verificado.

-- === 1. anon nao alcanca nenhuma porta de operador ==============================

-- Revogar de anon sozinho derrubaria authenticated junto: authenticated herda anon
-- neste banco. O grant explicito logo depois devolve o acesso do painel.
revoke execute on function public.get_site_notification_delivery_report(integer) from public, anon;
revoke execute on function public.reprocess_site_notification_deliveries(uuid[], text) from public, anon;
revoke execute on function public.cancel_site_notification_backlog(text) from public, anon;
revoke execute on function public.update_site_quote_status(uuid, text) from public, anon;

grant execute on function public.get_site_notification_delivery_report(integer) to authenticated, service_role;
grant execute on function public.reprocess_site_notification_deliveries(uuid[], text) to authenticated, service_role;
grant execute on function public.cancel_site_notification_backlog(text) to authenticated, service_role;
grant execute on function public.update_site_quote_status(uuid, text) to authenticated, service_role;

-- claim_my_quote_requests nunca deveria ter perdido o acesso do cliente: a Area do
-- Cliente o chama no login. Restaurado aqui de forma idempotente para que uma
-- reaplicacao da migration sobre um banco que ja a recebeu nao deixe buraco.
grant execute on function public.claim_my_quote_requests() to authenticated, service_role;

-- === 2. Documentar por que as concessoes a authenticated sao intencionais =======

comment on function public.get_site_notification_delivery_report(integer) is
  'F-12/F-11: visao operacional da fila para o back-office — entregas esgotadas com pseudonimo do e-mail (12 hex), se o endereco esta suprimido/anonimizado e reopenable, que e o mesmo criterio do reprocessamento, inclusive ao separar por audiencia: a supressao do titular nao bloqueia o alerta comercial do mesmo pedido. A lista prioriza o que o operador pode reabrir antes de aplicar o limite. Exige operador ativo. anon sem EXECUTE desde a issue #703.';

comment on function public.reprocess_site_notification_deliveries(uuid[], text) is
  'Back-office: reprocessa entregas esgotadas com motivo auditado. Exige assert_site_operator() no corpo; anon sem EXECUTE desde a issue #703.';

comment on function public.cancel_site_notification_backlog(text) is
  'F-11: porta do back-office para cortar o backlog inelegivel da fila de notificacoes. Exige operador ativo (assert_site_operator) e motivo de 3 a 200 caracteres, que vai para admin_audit_log junto com o nome do operador. Devolve cancelled/scanned/cancelledIds. anon sem EXECUTE desde a issue #703.';

comment on function public.update_site_quote_status(uuid, text) is
  'Back-office: transicao de status do pedido. Exige assert_site_operator() no corpo; anon sem EXECUTE desde a issue #703.';

comment on function public.owns_my_briefing_asset_path(text) is
  'Guard da policy de SELECT do bucket customer-briefing-assets: chamada pelo Storage com o JWT do cliente; filtra por auth.uid(). Concessao a authenticated e intencional (issue #703).';

comment on function public.matches_my_briefing_asset_upload(text, jsonb) is
  'Autoriza apenas o primeiro upload de uma reserva ainda nao verificada; conteudo validado nao pode ser substituido pelo titular. Chamada pela policy de INSERT do bucket customer-briefing-assets com o JWT do cliente; anon sem EXECUTE desde a issue #703.';

comment on function public.can_delete_my_unverified_briefing_asset_path(text) is
  'Permite limpeza direta somente antes da verificacao; depois dela a exclusao ocorre pela fila server-side. Guard da policy de DELETE do bucket customer-briefing-assets; concessao a authenticated e intencional (issue #703).';
