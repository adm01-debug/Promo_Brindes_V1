-- Anexo de briefing: a confirmacao D11/PF-35 nao pode fazer a reserva cobrar o
-- arquivo original de novo.
--
-- Sintoma (suporte): o cliente recebe "limite de 10 arquivos ou 50 MB" com uma
-- conta quase vazia.
--
-- Causa real: a confirmacao de 20261202160000_confirm_sanitized_briefing_asset.sql
-- (D11/PF-35) regrava size_bytes com o tamanho do arquivo limpo, mas o cliente
-- (src/lib/briefingAssets.ts) reserva de novo depois de confirmar. A conta de
-- 20260927161243_harden_briefing_assets_and_audits.sql (linhas 52-54) soma
-- size_bytes + p_size_bytes, entao a confirmacao criava um buraco na conta e
-- as reservas seguintes recusavam antes da hora (sintoma do suporte: conta
-- quase vazia recusando o proximo anexo).
--
-- Correcao: quem soma o que existe no Storage nao soma de novo o mesmo
-- conteudo; o tamanho pedido entrou na conta quando foi reservado.
create or replace function public.create_my_briefing_asset(
  p_original_name text,
  p_mime_type text,
  p_size_bytes integer,
  p_kind text default 'reference'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_id uuid := gen_random_uuid();
  v_name text := btrim(pg_catalog.regexp_replace(coalesce(p_original_name, ''), '[[:cntrl:]/\\]+', ' ', 'g'));
  v_extension text;
  v_path text;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  if length(v_name) not between 1 and 160
    or coalesce(p_mime_type, '') not in ('image/png', 'image/jpeg', 'image/webp')
    or coalesce(p_size_bytes, 0) not between 1 and 10485760
    or coalesce(p_kind, '') not in ('logo', 'reference') then
    raise exception using errcode = '22023', message = 'invalid_briefing_asset';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 150922));
  -- size_bytes e o tamanho do arquivo que existe no Storage, ja saneado pela
  -- confirmacao D11/PF-35; nao pode ser somado de novo. A tentativa nova ainda
  -- vai enviar p_size_bytes, que entra uma unica vez na conta.
  if (select count(*) from site_private.customer_briefing_assets where customer_user_id = v_user_id) >= 10
    or coalesce((select coalesce(sum(size_bytes), 0) + coalesce(p_size_bytes, 0) from site_private.customer_briefing_assets where customer_user_id = v_user_id), 0) > 52428800 then
    raise exception using errcode = 'P0001', message = 'briefing_asset_limit_reached';
  end if;

  v_extension := case p_mime_type
    when 'image/png' then 'png'
    when 'image/jpeg' then 'jpg'
    when 'image/webp' then 'webp'
  end;
  v_path := v_user_id::text || '/' || v_id::text || '.' || v_extension;

  insert into site_private.customer_briefing_assets (
    id, customer_user_id, kind, original_name, storage_path, mime_type, size_bytes
  ) values (
    v_id, v_user_id, p_kind, v_name, v_path, p_mime_type, p_size_bytes
  );

  return jsonb_build_object(
    'id', v_id, 'kind', p_kind, 'name', v_name, 'path', v_path,
    'mimeType', p_mime_type, 'sizeBytes', p_size_bytes,
    'expiresAt', now() + interval '30 days'
  );
end;
$$;

revoke all on function public.create_my_briefing_asset(text, text, integer, text) from public;
revoke all on function public.create_my_briefing_asset(text, text, integer, text) from anon;
revoke all on function public.create_my_briefing_asset(text, text, integer, text) from authenticated;
revoke all on function public.create_my_briefing_asset(text, text, integer, text) from service_role;
revoke all on function public.create_my_briefing_asset(text, text, integer, text) from site_api;
grant execute on function public.create_my_briefing_asset(text, text, integer, text) to authenticated;

comment on function public.create_my_briefing_asset(text, text, integer, text) is
  'Titular reserva um anexo de briefing (logo ou referencia). Limite por conta: 10 arquivos e 50 MB somando o tamanho que existe no Storage com o que sera enviado nesta tentativa; a confirmacao D11/PF-35 regrava o arquivo limpo e abate size_bytes, e a reserva nao pode voltar a cobrar o original. Caminho, MIME e nome sao normalizados aqui. Erros: invalid_briefing_asset, briefing_asset_limit_reached.';