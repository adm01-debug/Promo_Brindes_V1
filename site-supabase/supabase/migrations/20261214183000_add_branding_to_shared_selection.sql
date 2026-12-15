-- Z-243: a marca da conta viaja com o link compartilhado, para a revista que
-- quem recebeu o link abre nascer com o nome e as cores de quem enviou.
-- Aplicar exclusivamente no Supabase isolado xlzmclcjdncjfdrjxclt.

alter table site_private.shared_selections
  add column if not exists branding jsonb;

alter table site_private.shared_selections
  drop constraint if exists shared_selections_branding_shape;
alter table site_private.shared_selections
  add constraint shared_selections_branding_shape
  check (branding is null
    or (pg_catalog.jsonb_typeof(branding) = 'object' and pg_catalog.pg_column_size(branding) <= 2048));

-- A normalizacao da marca -- incluindo o logo, que so viaja com consentimento
-- explicito (Z-194) -- vive na migration 20261214161000, que roda antes desta.
-- Aqui fica apenas o caminho de leitura que devolve a marca para a revista
-- publica; criar a selecao continua com uma unica assinatura, a de 5 parametros.

create or replace function public.get_site_shared_selection(p_token uuid, p_identifier_hash text)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare v_result jsonb;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 120);
  select pg_catalog.jsonb_build_object(
      'items', selection.items,
      'expiresAt', selection.expires_at,
      'branding', selection.branding
    )
  into v_result from site_private.shared_selections selection
  where selection.token = p_token and selection.revoked_at is null and selection.expires_at > now();
  return v_result;
end;
$$;

revoke all on function public.get_site_shared_selection(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection(uuid, text) to site_api, service_role;
