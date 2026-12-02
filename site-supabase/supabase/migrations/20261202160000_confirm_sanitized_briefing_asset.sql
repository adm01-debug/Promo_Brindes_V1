-- D11 / PF-35: confirmacao do anexo SANEADO.
--
-- Por que uma funcao nova. A confirmacao vigente
-- public.confirm_site_briefing_asset_verification (20260922220000:56) exige
-- `asset.size_bytes = p_size_bytes` E que o objeto no Storage tenha exatamente
-- esse tamanho. A partir da D11 o servidor remove GPS, autor e dados de camera
-- dos bytes antes de marcar o anexo como verificado, e o arquivo limpo fica
-- MENOR do que o tamanho reservado no momento do upload. Com a funcao vigente,
-- todo anexo que tivesse metadado seria recusado com
-- briefing_asset_verification_conflict — ou seja, a limpeza quebraria o fluxo.
--
-- Esta funcao atualiza o tamanho e marca verificado na MESMA transacao,
-- conferindo o Storage, e so aceita tamanho MENOR OU IGUAL ao reservado: a
-- limpeza remove bytes, nunca acrescenta. Sem essa trava, um chamador com bug
-- poderia inflar o tamanho registrado e furar o teto de MAX_ASSET_BYTES
-- declarado em api/briefing-assets.ts.
--
-- Convencao de versionamento de RPC, item 3
-- (docs/DATABASE_FUNCTION_CONTRACTS.md): mudanca de semantica incompativel
-- ganha nome novo em vez de trocar o comportamento por baixo do mesmo nome. A
-- vigente NAO e dropada (seria mudanca destrutiva de schema); ela fica sem
-- chamador e marcada como descontinuada no comentario.
--
-- Os dois tokens de erro levantados aqui ja existem no catalogo
-- (docs/DATABASE_FUNCTION_CONTRACTS.md): sao os mesmos da vigente, com o mesmo
-- significado, e o chamador ja os trata.

create or replace function public.confirm_site_briefing_asset_sanitized(
  p_id uuid,
  p_storage_path text,
  p_mime_type text,
  p_sanitized_size_bytes integer
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare v_verified_at timestamptz;
begin
  if p_sanitized_size_bytes is null or p_sanitized_size_bytes < 1 then
    raise exception using errcode = '22023', message = 'invalid_briefing_asset_verification';
  end if;

  update site_private.customer_briefing_assets asset
  set size_bytes = p_sanitized_size_bytes,
      verified_at = coalesce(asset.verified_at, now())
  where asset.id = p_id
    and asset.storage_bucket = 'customer-briefing-assets'
    and asset.storage_path = p_storage_path
    and asset.mime_type = p_mime_type
    -- A limpeza so remove bytes. Tamanho maior que o reservado e sinal de
    -- chamador errado, nao de anexo valido.
    and p_sanitized_size_bytes <= asset.size_bytes
    and asset.quote_request_id is null
    and asset.expires_at > now()
    and exists (
      select 1
      from storage.objects object
      where object.bucket_id = asset.storage_bucket
        and object.name = asset.storage_path
        and coalesce(object.metadata ->> 'mimetype', '') = asset.mime_type
        and coalesce(object.metadata ->> 'size', '') ~ '^[1-9][0-9]{0,7}$'
        -- Confere o objeto como ele esta AGORA, depois da regravacao: o
        -- tamanho no Storage tem de ser o do arquivo limpo.
        and (object.metadata ->> 'size')::integer = p_sanitized_size_bytes
    )
  returning asset.verified_at into v_verified_at;

  if v_verified_at is null then
    raise exception using errcode = 'P0001', message = 'briefing_asset_verification_conflict';
  end if;
  return v_verified_at;
exception when invalid_text_representation or numeric_value_out_of_range then
  raise exception using errcode = '22023', message = 'invalid_briefing_asset_verification';
end;
$$;

revoke all on function public.confirm_site_briefing_asset_sanitized(uuid, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.confirm_site_briefing_asset_sanitized(uuid, text, text, integer)
  to site_api, service_role;

comment on function public.confirm_site_briefing_asset_sanitized(uuid, text, text, integer) is
  'D11/PF-35: confirma o anexo de briefing DEPOIS da remocao de metadados no servidor. Atualiza size_bytes para o tamanho do arquivo limpo e marca verified_at na mesma transacao, conferindo mimetype e tamanho em storage.objects. Aceita apenas tamanho menor ou igual ao reservado no upload: a limpeza remove bytes, nunca acrescenta. Substitui confirm_site_briefing_asset_verification, que exigia tamanho identico e por isso recusaria todo anexo com metadado.';

-- A vigente NAO perde o EXECUTE nesta migration, de proposito. Revogar aqui
-- quebraria a assercao de grant de briefing_assets.test.sql e colidiria com a
-- PR da MG4, que trata exatamente de funcao legada com grant sobrando. Ela
-- fica sem chamador e marcada como descontinuada no comentario; a revogacao
-- entra junto com a decisao da MG4.
comment on function public.confirm_site_briefing_asset_verification(uuid, text, text, integer) is
  'DESCONTINUADA pela D11/PF-35, sem chamador. Exigia que o tamanho no Storage fosse identico ao reservado no upload, o que recusa todo anexo depois da remocao de metadados no servidor. Substituida por confirm_site_briefing_asset_sanitized. Mantida no catalogo porque dropar seria mudanca destrutiva de schema.';
