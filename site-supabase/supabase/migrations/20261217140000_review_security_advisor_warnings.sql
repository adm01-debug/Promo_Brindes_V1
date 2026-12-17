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
-- Ficam expostas sem guard nenhum a qualquer conta logada (qualquer pessoa cria conta
-- no site), e por isso perdem o EXECUTE de authenticated e passam a ser como as outras
-- portas de operador (concedidas a service_role, que o back-office nunca usa):
--
--   public.claim_my_quote_requests()                  -- reivindica orfaos pelo e-mail do JWT
--   public.get_site_notification_delivery_report(int) -- relatorio ja exige operador
--   public.reprocess_site_notification_deliveries()   -- ja exige operador
--   public.cancel_site_notification_backlog(text)     -- ja exige operador
--   public.update_site_quote_status(uuid, text)       -- ja exige operador
--
-- As tres de notificacao e o update_site_quote_status nao precisam de authenticated:
-- quem chama e o back-office, que fala com o banco pelo site_api/service_role do
-- servidor (mesma via de list_site_quote_requests apos a decisao de 20261209120000).
-- claim_my_quote_requests so tem sentido para o dono do pedido, e o claim roda no
-- fluxo de servidor (claim_orfaos em site_private), nunca no navegador.

-- === 1. Portas de operador: sem EXECUTE para authenticated ======================

revoke execute on function public.claim_my_quote_requests() from public, anon, authenticated;
revoke execute on function public.get_site_notification_delivery_report(integer) from public, anon, authenticated;
revoke execute on function public.reprocess_site_notification_deliveries(uuid[], text) from public, anon, authenticated;
revoke execute on function public.cancel_site_notification_backlog(text) from public, anon, authenticated;
revoke execute on function public.update_site_quote_status(uuid, text) from public, anon, authenticated;

-- === 2. Documentar por que as demais concessoes sao intencionais ================

comment on function public.claim_my_quote_requests() is
  'Reivindica pedidos orfaos pelo e-mail do JWT. Porta de servidor: sem EXECUTE para anon/authenticated desde a issue #703.';

comment on function public.get_site_notification_delivery_report(integer) is
  'Back-office: relatorio de entregas esgotadas. Exige assert_site_operator() no corpo; sem EXECUTE para anon/authenticated desde a issue #703.';

comment on function public.reprocess_site_notification_deliveries(uuid[], text) is
  'Back-office: reprocessa entregas esgotadas com motivo auditado. Exige assert_site_operator() no corpo; sem EXECUTE para anon/authenticated desde a issue #703.';

comment on function public.cancel_site_notification_backlog(text) is
  'Back-office: corta backlog inelegivel com motivo auditado. Exige assert_site_operator() no corpo; sem EXECUTE para anon/authenticated desde a issue #703.';

comment on function public.update_site_quote_status(uuid, text) is
  'Back-office: transicao de status do pedido. Exige assert_site_operator() no corpo; sem EXECUTE para anon/authenticated desde a issue #703.';

comment on function public.owns_my_briefing_asset_path(text) is
  'Guard da policy de SELECT do bucket customer-briefing-assets: chamada pelo Storage com o JWT do cliente; filtra por auth.uid(). Concessao a authenticated e intencional (issue #703).';

comment on function public.matches_my_briefing_asset_upload(text, jsonb) is
  'Guard da policy de INSERT do bucket customer-briefing-assets: chamada pelo Storage com o JWT do cliente; confere owner, tamanho e MIME. Concessao a authenticated e intencional (issue #703).';

comment on function public.can_delete_my_unverified_briefing_asset_path(text) is
  'Guard da policy de DELETE do bucket customer-briefing-assets: chamada pelo Storage com o JWT do cliente; filtra por auth.uid(). Concessao a authenticated e intencional (issue #703).';
