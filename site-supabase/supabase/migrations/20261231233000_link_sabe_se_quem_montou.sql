-- Z-196: a revista aberta por quem montou o link precisa saber que o link e dele.
--
-- Problema medido: a RPC de criacao devolvia somente token, expiresAt e
-- managementToken. O navegador que criava o link sabia disso pela chave de gestao
-- guardada localmente (src/lib/sharedSelection.ts, MANAGED_LINK_PREFIX); quem abria
-- o mesmo endereco em qualquer navegador limpo -- ou depois que a chave local
-- expirou e foi removida (isManagementTokenActive) -- era tratado como visitante
-- anonimo. A unica saida do front era expor a chave de gestao na URL, o que
-- entregaria o poder de revogar e de ligar o link a outra pessoa para quem recebeu.
--
-- Solucao: o link guarda se a pessoa que o criou estava na conta. A RPC de leitura
-- devolve esse unico booleano (`criadoPelaConta`) e a revista marca a abertura como
-- 'propria' ou 'link'. Nada de dado pessoal viaja: sem conta o valor e false e o
-- formato da resposta nao muda. Idempotente, aditiva e reaplicavel. Exclusiva do
-- projeto isolado xlzmclcjdncjfdrjxclt.

alter table site_private.shared_selections
  add column if not exists created_with_account boolean not null default false;

comment on column site_private.shared_selections.created_with_account is
  'Z-196: verdadeiro quando quem criou o link estava com a conta aberta. Vai ao navegador como criadoPelaConta para a revista medir a abertura como propria ou link. Nao identifica pessoa.';

-- A assinatura de 5 argumentos sai: manter as duas deixaria o caminho de 5
-- argumentos gravando created_with_account = false mesmo com conta aberta.
drop function if exists public.create_site_shared_selection(jsonb, text, text, jsonb, boolean);

create or replace function public.create_site_shared_selection(
  p_items jsonb,
  p_management_token_hash text,
  p_identifier_hash text,
  p_branding jsonb default null,
  p_logo_consent boolean default false,
  p_created_with_account boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_clean_items jsonb;
  v_branding jsonb;
  v_token uuid;
  v_count integer;
begin
  if coalesce(p_management_token_hash, '') !~ '^[0-9a-f]{64}$'
    or coalesce(p_identifier_hash, '') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_payload';
  end if;
  begin
    v_clean_items := site_private.normalize_selection_references(p_items);
  exception when sqlstate '22023' then
    if sqlerrm = 'duplicate_selection_reference' then
      raise exception using errcode = '22023', message = 'duplicate_shared_selection_item';
    elsif sqlerrm = 'invalid_kit_reference_set' then
      raise exception using errcode = '22023', message = 'invalid_kit_reference_set';
    end if;
    raise exception using errcode = '22023', message = 'invalid_shared_selection_item';
  end;

  v_branding := site_private.normalize_shared_selection_branding(p_branding, p_logo_consent);

  insert into site_private.shared_selection_rate_limits as bucket (identifier_hash, window_started_at, request_count, updated_at)
  values (p_identifier_hash, now(), 1, now())
  on conflict (identifier_hash) do update
  set request_count = case when bucket.window_started_at <= now() - interval '1 hour' then 1 else bucket.request_count + 1 end,
      window_started_at = case when bucket.window_started_at <= now() - interval '1 hour' then now() else bucket.window_started_at end,
      updated_at = now()
  returning request_count into v_count;
  if v_count > 12 then raise exception using errcode = 'P0001', message = 'shared_selection_rate_limit_exceeded'; end if;

  insert into site_private.shared_selections (management_token_hash, items, branding, logo_consent_at, created_with_account)
  values (
    p_management_token_hash,
    v_clean_items,
    v_branding,
    case when v_branding ? 'logo' then now() else null end,
    coalesce(p_created_with_account, false)
  ) returning token into v_token;
  return pg_catalog.jsonb_build_object(
    'token', v_token,
    'expiresAt', now() + interval '30 days',
    -- Quem recebe a revista deste navegador ja sabe que montou o link; a resposta
    -- devolve o mesmo fato que a leitura devolvera (uma fonte so).
    'criadoPelaConta', coalesce(p_created_with_account, false)
  );
end;
$$;

comment on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean, boolean) is
  'Z-194/Z-196: cria o link revogavel de uma selecao (1 a 50 referencias), guarda a marca da revista, registra o consentimento de uso do logo e marca se quem criou estava na conta. Limite de 12 links por hora por solicitante.';

revoke all on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean, boolean) from public, anon, authenticated;
grant execute on function public.create_site_shared_selection(jsonb, text, text, jsonb, boolean, boolean) to site_api, service_role;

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
      'branding', selection.branding,
      'criadoPelaConta', selection.created_with_account
    )
  into v_result from site_private.shared_selections selection
  where selection.token = p_token and selection.revoked_at is null and selection.expires_at > now();
  return v_result;
end;
$$;

revoke all on function public.get_site_shared_selection(uuid, text) from public, anon, authenticated;
grant execute on function public.get_site_shared_selection(uuid, text) to site_api, service_role;

-- Z-196: quem montou o link, conferido pelo banco. Reaproveita a mesma prova de
-- identidade do vinculo existente (e-mail do titular confirmado, Z-198): o link
-- so nasce "proprio" quando essa prova existe no instante da criacao. Sem
-- sessao ou sem e-mail confirmado a resposta e false (a API so marca o link
-- quando recebe true, entao a recusa nunca deixa o link pela metade).
create or replace function public.has_site_customer_session()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  return site_private.current_titular_verified_email() is not null;
exception
  when sqlstate '42501' then
    return false;
end;
$$;

comment on function public.has_site_customer_session() is
  'Z-196: true quando quem chama tem conta de titular com e-mail confirmado. Marca no link que ele nasceu com a conta aberta; nao devolve dado algum.';

revoke all on function public.has_site_customer_session() from public, anon;
grant execute on function public.has_site_customer_session() to authenticated, site_api, service_role;
