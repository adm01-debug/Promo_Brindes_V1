CREATE OR REPLACE FUNCTION public.save_my_brand_kit(p_nome text, p_cores jsonb, p_logo_asset_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
