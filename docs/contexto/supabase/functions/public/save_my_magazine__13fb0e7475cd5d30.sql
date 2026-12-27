CREATE OR REPLACE FUNCTION public.save_my_magazine(p_nome text, p_modelo text, p_items jsonb, p_branding jsonb DEFAULT '{}'::jsonb, p_selection_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_modelo  text := btrim(coalesce(p_modelo, ''));
  v_items   jsonb := coalesce(p_items, '[]'::jsonb);
  v_branding jsonb := coalesce(p_branding, '{}'::jsonb);
  v_token   text := nullif(btrim(coalesce(p_selection_token, '')), '');
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if length(v_nome) < 1 or length(v_nome) > 100 then
    raise exception using errcode = '22023', message = 'magazine_name_invalid';
  end if;

  -- Os quatro modelos do porte Z-187; a tela escolhe um deles em Z-193.
  if v_modelo not in ('corporativo', 'grade', 'conjunto', 'editorial') then
    raise exception using errcode = '22023', message = 'magazine_model_invalid';
  end if;

  if not site_private.magazine_items_are_valid(v_items) then
    raise exception using errcode = '22023', message = 'magazine_items_invalid';
  end if;

  if not site_private.magazine_branding_is_valid(v_branding) then
    raise exception using errcode = '22023', message = 'magazine_branding_invalid';
  end if;

  if v_token is not null and v_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception using errcode = '22023', message = 'magazine_token_invalid';
  end if;

  if not public.check_site_rate_limit('magazine-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'magazine_rate_limited';
  end if;

  select count(*) into v_total
  from site_private.customer_magazines revista
  where revista.owner_id = v_user_id
    and not revista.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'magazine_limit_reached';
  end if;

  insert into site_private.customer_magazines (
    owner_id, nome, modelo, selection_token, branding, items_snapshot
  ) values (
    v_user_id, v_nome, v_modelo, v_token, v_branding, v_items
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', revista.id,
      'nome', revista.nome,
      'modelo', revista.modelo,
      'openCount', revista.open_count,
      'itemCount', jsonb_array_length(revista.items_snapshot),
      'hasLink', revista.selection_token is not null,
      'linkToken', revista.selection_token,
      'branding', revista.branding,
      'archived', revista.archived,
      'createdAt', revista.created_at,
      'updatedAt', revista.updated_at
    )
    from site_private.customer_magazines revista
    where revista.id = v_id
  );
end;
$function$
