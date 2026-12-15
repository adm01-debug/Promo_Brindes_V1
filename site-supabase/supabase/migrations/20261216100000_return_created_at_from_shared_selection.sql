-- Z-176b: o link compartilhado e um instantaneo e precisa dizer de quando ele e.
-- A tela avisa "este link mostra a versao de <data e hora>; alterou o kit? gere outro".
-- Aplicar exclusivamente no Supabase isolado xlzmclcjdncjfdrjxclt.
-- Sem DDL estrutural: apenas a leitura passa a devolver created_at, que ja existe
-- desde 20260911170000. Criacao e revogacao ficam como estao.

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
      'createdAt', selection.created_at,
      'branding', selection.branding
    )
  into v_result from site_private.shared_selections selection
  where selection.token = p_token and selection.revoked_at is null and selection.expires_at > now();
  return v_result;
end;
$$;

revoke all on function public.get_site_shared_selection(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection(uuid, text) to site_api, service_role;
