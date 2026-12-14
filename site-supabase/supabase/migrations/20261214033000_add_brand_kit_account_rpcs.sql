-- Z-243 (bloco I) - kit de marca da conta: liga o estudio da marca (Z-240/Z-241/Z-242)
-- a conta do titular.
--
-- As tabelas do estudio nasceram em 20261212000000 (Z-239) com RLS forcada e acesso
-- exclusivo de service_role, mas nenhuma RPC foi escrita: o estudio gravava o rascunho
-- apenas em localStorage e a propria tela prometia que a ligacao com a conta chegaria
-- "com as tabelas de marca do site". Estas funcoes fecham a ligacao sem abrir leitura
-- direta de site_private para o navegador:
--
--   list_my_brand_kits()                          -> jsonb
--   save_my_brand_kit(p_nome, p_cores, p_logo_asset_id) -> jsonb
--   delete_my_brand_kit(p_id)                     -> boolean
--
-- Regras de negocio:
--   * 5 kits por conta, o mesmo limite documentado em customer_brand_kits;
--   * salvar o mesmo nome atualiza o kit existente em vez de criar outro (a tela
--     oferece "salvar" sobre o rascunho aberto);
--   * o logo precisa ser anexo do proprio titular (customer_briefing_assets);
--   * consent_at e renovado a cada gravacao: e o consentimento que autoriza guardar
--     a marca (G11), e revoke_my_brand_kit_consent esvazia a mesma tabela;
--   * 30 gravacoes por hora e por conta sobre a janela deslizante de site_rate_limits,
--     com a chave terminando em ':<uid>' para erase_customer_data limpar junto.
--
-- Mensagens de erro documentadas em docs/DATABASE_FUNCTION_CONTRACTS.md.

-- 1. Validacao da paleta ---------------------------------------------------------
-- Cores guardadas como {"paleta":["#RRGGBB",...],"principal":"#RRGGBB","secundaria":null}.
-- A validacao vive aqui (e nao so no cliente) porque a RPC e chamavel direto.
create or replace function site_private.brand_kit_colors_are_valid(p_cores jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(p_cores) = 'object'
    and pg_column_size(p_cores) <= 2048
    and not exists (
      select 1 from jsonb_object_keys(p_cores) as chave
      where chave not in ('paleta', 'principal', 'secundaria')
    )
    and coalesce(jsonb_typeof(p_cores -> 'paleta'), 'array') = 'array'
    and coalesce(jsonb_array_length(p_cores -> 'paleta'), 0) between 0 and 5
    and coalesce((
      select bool_and(jsonb_typeof(cor) = 'string' and (cor #>> '{}') ~ '^#[0-9A-Fa-f]{6}$')
      from jsonb_array_elements(coalesce(p_cores -> 'paleta', '[]'::jsonb)) as cor
    ), true)
    and coalesce(
      jsonb_typeof(p_cores -> 'principal') is null
      or jsonb_typeof(p_cores -> 'principal') = 'null'
      or (jsonb_typeof(p_cores -> 'principal') = 'string'
          and (p_cores ->> 'principal') ~ '^#[0-9A-Fa-f]{6}$'),
      true)
    and coalesce(
      jsonb_typeof(p_cores -> 'secundaria') is null
      or jsonb_typeof(p_cores -> 'secundaria') = 'null'
      or (jsonb_typeof(p_cores -> 'secundaria') = 'string'
          and (p_cores ->> 'secundaria') ~ '^#[0-9A-Fa-f]{6}$'),
      true);
$$;

comment on function site_private.brand_kit_colors_are_valid(jsonb) is
  'Z-243: valida o jsonb de cores do kit de marca (paleta de ate 5 hex, principal e secundaria opcionais, nada alem dessas chaves, no maximo 2 kB).';

revoke all on function site_private.brand_kit_colors_are_valid(jsonb) from public, anon, authenticated, service_role, site_api;

-- 2. Listagem do titular ---------------------------------------------------------
create or replace function public.list_my_brand_kits()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', kit.id,
        'nome', kit.nome,
        'cores', kit.cores,
        'logoAssetId', kit.logo_asset_id,
        'consentAt', kit.consent_at,
        'createdAt', kit.created_at,
        'updatedAt', kit.updated_at
      )
      order by kit.created_at desc, kit.id
    )
    from site_private.customer_brand_kits kit
    where kit.owner_id = v_user_id
  ), '[]'::jsonb);
end;
$$;

comment on function public.list_my_brand_kits() is
  'Z-243: kits de marca do auth.uid(), do mais novo para o mais antigo. Devolve [] quando a conta ainda nao guardou nenhum. Exige e-mail confirmado.';

revoke all on function public.list_my_brand_kits() from public, anon, service_role, site_api;
grant execute on function public.list_my_brand_kits() to authenticated;

-- 3. Gravar (criar ou atualizar pelo nome) ---------------------------------------
create or replace function public.save_my_brand_kit(
  p_nome text,
  p_cores jsonb,
  p_logo_asset_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_cores   jsonb := coalesce(p_cores, '{}'::jsonb);
  v_kit_id  uuid;
  v_criado  boolean := false;
  v_total   integer;
begin
  perform site_private.current_titular_verified_email();

  if length(v_nome) < 1 or length(v_nome) > 80 then
    raise exception using errcode = '22023', message = 'brand_kit_name_invalid';
  end if;

  if not site_private.brand_kit_colors_are_valid(v_cores) then
    raise exception using errcode = '22023', message = 'brand_kit_colors_invalid';
  end if;

  if p_logo_asset_id is not null and not exists (
    select 1
    from site_private.customer_briefing_assets asset
    where asset.id = p_logo_asset_id
      and asset.customer_user_id = v_user_id
      and asset.kind = 'logo'
  ) then
    raise exception using errcode = '42501', message = 'brand_kit_logo_not_owned';
  end if;

  if not public.check_site_rate_limit('brand-kit-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'brand_kit_rate_limited';
  end if;

  -- Mesmo nome (sem diferenciar caixa) reaproveita o kit: a tela salva o rascunho aberto.
  select kit.id
    into v_kit_id
  from site_private.customer_brand_kits kit
  where kit.owner_id = v_user_id
    and lower(kit.nome) = lower(v_nome)
  order by kit.created_at asc, kit.id
  limit 1;

  if v_kit_id is null then
    select count(*) into v_total
    from site_private.customer_brand_kits kit
    where kit.owner_id = v_user_id;

    if v_total >= 5 then
      raise exception using errcode = '22023', message = 'brand_kit_limit_reached';
    end if;

    insert into site_private.customer_brand_kits (owner_id, nome, cores, logo_asset_id, consent_at)
    values (v_user_id, v_nome, v_cores, p_logo_asset_id, now())
    returning id into v_kit_id;
    v_criado := true;
  else
    update site_private.customer_brand_kits kit
       set nome = v_nome,
           cores = v_cores,
           -- Logo ausente na chamada preserva o que ja estava guardado.
           logo_asset_id = coalesce(p_logo_asset_id, kit.logo_asset_id),
           consent_at = now(),
           updated_at = now()
     where kit.id = v_kit_id
       and kit.owner_id = v_user_id;
  end if;

  return (
    select jsonb_build_object(
      'id', kit.id,
      'nome', kit.nome,
      'cores', kit.cores,
      'logoAssetId', kit.logo_asset_id,
      'consentAt', kit.consent_at,
      'createdAt', kit.created_at,
      'updatedAt', kit.updated_at,
      'created', v_criado
    )
    from site_private.customer_brand_kits kit
    where kit.id = v_kit_id
  );
end;
$$;

comment on function public.save_my_brand_kit(text, jsonb, uuid) is
  'Z-243: cria ou atualiza o kit de marca do auth.uid() pelo nome (ate 80 caracteres, limite de 5 kits por conta), renovando o consentimento. O logo precisa ser anexo do proprio titular e, quando omitido, o anterior e preservado.';

revoke all on function public.save_my_brand_kit(text, jsonb, uuid) from public, anon, service_role, site_api;
grant execute on function public.save_my_brand_kit(text, jsonb, uuid) to authenticated;

-- 4. Remover --------------------------------------------------------------------
create or replace function public.delete_my_brand_kit(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_removidos integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'brand_kit_id_invalid';
  end if;

  -- O filtro por owner_id e a autorizacao: id de outra conta nao apaga nada e
  -- devolve false, sem revelar se o kit existe.
  with removidos as (
    delete from site_private.customer_brand_kits kit
    where kit.id = p_id
      and kit.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_removidos from removidos;

  return v_removidos > 0;
end;
$$;

comment on function public.delete_my_brand_kit(uuid) is
  'Z-243: remove um kit de marca do auth.uid(). Devolve false quando o id nao pertence a conta (ou ja nao existe). O anexo do logo continua na biblioteca do titular.';

revoke all on function public.delete_my_brand_kit(uuid) from public, anon, service_role, site_api;
grant execute on function public.delete_my_brand_kit(uuid) to authenticated;
