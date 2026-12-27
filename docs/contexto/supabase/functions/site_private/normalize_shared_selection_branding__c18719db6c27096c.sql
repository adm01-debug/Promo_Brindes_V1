CREATE OR REPLACE FUNCTION site_private.normalize_shared_selection_branding(p_branding jsonb, p_logo_consent boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_branding jsonb;
begin
  if p_branding is null or pg_catalog.jsonb_typeof(p_branding) = 'null' then
    return null;
  end if;
  if pg_catalog.jsonb_typeof(p_branding) <> 'object'
    or not site_private.shared_selection_branding_is_valid(p_branding) then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_branding';
  end if;
  v_branding := p_branding - 'marca' - 'logo';
  if pg_catalog.length(pg_catalog.btrim(coalesce(p_branding ->> 'marca', ''))) between 1 and 80 then
    v_branding := v_branding || pg_catalog.jsonb_build_object('marca', pg_catalog.btrim(p_branding ->> 'marca'));
  end if;
  -- Sem consentimento explicito o logo nao viaja: a capa sai sem logotipo.
  if coalesce(p_logo_consent, false)
    and (p_branding ->> 'logo') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_branding := v_branding || pg_catalog.jsonb_build_object('logo', pg_catalog.lower(p_branding ->> 'logo'));
  end if;
  if v_branding = '{}'::jsonb then
    return null;
  end if;
  return v_branding;
end;
$function$
