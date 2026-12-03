-- MG4 / PF-81: a funcao legada public.finalize_briefing_asset_retention perde o
-- EXECUTE de todos os papeis, sem ser apagada.
--
-- Por que ela ainda existe: foi substituida por
-- public.finalize_site_storage_retention(jsonb, integer)
-- (20260923120000:393), que e a que o cron chama de verdade
-- (api/retention.ts:182-185). A legada nunca foi dropada e manteve
-- `grant execute ... to site_api, service_role` (20260922150000:327).
--
-- Por que isso importa: a legada apaga a pendencia em
-- site_private.customer_briefing_assets e a linha de
-- site_private.storage_deletion_queue SEM nenhuma garantia de que o arquivo
-- saiu do Storage. A vigente faz a mesma limpeza, mas o cron so a chama depois
-- de remover o blob. Qualquer chamada manual da legada com a credencial do site
-- some com a fila de exclusao e deixa o arquivo do cliente no bucket para
-- sempre, sem rastro.
--
-- Por que revogar em vez de dropar: a decisao MG4
-- (docs/decisoes/2026-12-01-decisoes-delegadas.md, item MG4) escolheu revogar.
-- O REVOKE se desfaz com um GRANT; o DROP seria mudanca destrutiva de schema, e
-- a funcao continua no catalogo (logo o tipo gerado em
-- src/types/site-database.types.ts nao muda: o `gen types` le o catalogo, nao
-- os grants).
--
-- public, anon e authenticated ja estavam revogados em 20260922150000:319;
-- estao aqui de novo porque REVOKE e idempotente e o estado final fica
-- declarado em um lugar so.

revoke execute on function public.finalize_briefing_asset_retention(text[], integer)
  from public, anon, authenticated, site_api, service_role;

comment on function public.finalize_briefing_asset_retention(text[], integer) is
  'LEGADA, SEM EXECUTE PARA NENHUM PAPEL (MG4/PF-81). Substituida por public.finalize_site_storage_retention(jsonb, integer), a unica que o cron de retencao chama (api/retention.ts). Mantida no catalogo porque dropar seria mudanca destrutiva de schema; reverter e um grant execute. Apagava a pendencia e a fila de exclusao sem garantir que o arquivo saiu do Storage.';
