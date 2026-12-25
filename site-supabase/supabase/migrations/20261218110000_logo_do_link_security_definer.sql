-- Z-194 (conclusao): a RPC do logo do link compartilhado nascia SECURITY INVOKER.
--
-- `public.get_site_shared_selection_logo` le `site_private.customer_briefing_assets`
-- e `site_private.customer_brand_kits`. Como INVOKER, o corpo roda com o papel que
-- chama -- `site_api`, o JWT das funcoes serverless -- e nenhuma das duas tabelas
-- concede acesso a esse papel (`customer_briefing_assets` so tem grant para
-- `postgres`, por desenho: todo acesso passa por RPC). Resultado em producao: a
-- chamada falhava com "permission denied for table customer_briefing_assets" e
-- `api/_lib/sharedSelections.ts:206` engolia o erro no `.catch`, registrando
-- `shared_selection_logo_lookup_failed` e devolvendo null. O link compartilhado
-- simplesmente nunca mostrava o logo, mesmo com consentimento ativo, arquivo no
-- lugar e kit do titular valido -- sem nenhum erro visivel ao visitante.
--
-- As outras 22 funcoes publicas que tocam `customer_briefing_assets` sao todas
-- SECURITY DEFINER; esta era a unica excecao. A alternativa (conceder select da
-- tabela inteira a `site_api`) abriria a leitura dos anexos de todos os titulares,
-- entao a correcao e alinhar a funcao as irmas: o corpo roda como dono e os
-- filtros da propria funcao (token valido, nao revogado, nao expirado,
-- consentimento do link e do kit, dono do arquivo, `kind = 'logo'`, retencao)
-- continuam sendo o unico caminho para o par bucket/path.
--
-- Corpo identico ao de producao (pg_get_functiondef), com `security definer`
-- como unica adicao; `set search_path to ''` e as chamadas qualificadas com
-- `pg_catalog.` ja estavam no lugar, o que a funcao SECURITY DEFINER exige.

CREATE OR REPLACE FUNCTION public.get_site_shared_selection_logo(p_token uuid, p_identifier_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_logo uuid;
  v_bucket text;
  v_path text;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 180);

  select nullif(selection.branding ->> 'logo', '')::uuid
  into v_logo
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now()
    and selection.logo_consent_at is not null;

  if v_logo is null then
    return null;
  end if;

  select asset.storage_bucket, asset.storage_path
  into v_bucket, v_path
  from site_private.customer_briefing_assets asset
  join site_private.customer_brand_kits kit
    on kit.logo_asset_id = asset.id
   and kit.owner_id = asset.customer_user_id
   and kit.consent_at is not null
  where asset.id = v_logo
    and asset.kind = 'logo'
    and asset.expires_at > now()
  limit 1;

  if v_path is null then
    return null;
  end if;

  return pg_catalog.jsonb_build_object('bucket', v_bucket, 'path', v_path);
end;
$function$;
