-- MG4 (ficou incompleta): a função legada public.confirm_site_briefing_asset_verification
-- perde o EXECUTE de todos os papéis, sem ser apagada.
--
-- Por que ela ainda existia com GRANT: foi substituída pela D11
-- (public.confirm_site_briefing_asset_sanitized, 20261202160000), que passou
-- a ser a única chamada de verdade por api/briefing-assets.ts. A legada nunca
-- teve o EXECUTE revogado — o próprio comentário dela (20261202160000:93) já
-- dizia "DESCONTINUADA pela D11/PF-35, sem chamador... a revogação entra
-- junto com a decisão da MG4", mas a migration da MG4
-- (20261202150000_revoke_legacy_briefing_asset_retention.sql) só revogou
-- finalize_briefing_asset_retention — ficou faltando esta aqui.
--
-- Por que isso importa: a legada aceita só tamanho EXATO
-- (asset.size_bytes = p_size_bytes), sem conferir a limpeza de metadados que
-- a D11 passou a exigir. Qualquer chamada manual com a credencial do site ou
-- do serviço confirmaria um anexo sem ter passado pela remoção de GPS/autor/
-- dados de câmera.
--
-- Por que revogar em vez de dropar: mesmo critério da MG4 — o REVOKE se
-- desfaz com um GRANT; o DROP seria mudança destrutiva de schema, e a função
-- continua no catálogo (o tipo gerado em shared/site-database.types.ts não
-- muda: `gen types` lê o catálogo, não os grants).

revoke execute on function public.confirm_site_briefing_asset_verification(uuid, text, text, integer)
  from public, anon, authenticated, site_api, service_role;

comment on function public.confirm_site_briefing_asset_verification(uuid, text, text, integer) is
  'LEGADA, SEM EXECUTE PARA NENHUM PAPEL (D11/PF-35, revogação completada aqui). Substituída por public.confirm_site_briefing_asset_sanitized, a única que api/briefing-assets.ts chama. Mantida no catálogo porque dropar seria mudança destrutiva de schema; reverter é um grant execute. Exigia tamanho idêntico ao reservado, sem a remoção de metadados que a D11 passou a exigir antes da confirmação.';
