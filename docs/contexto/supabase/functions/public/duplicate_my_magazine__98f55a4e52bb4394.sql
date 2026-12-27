CREATE OR REPLACE FUNCTION public.duplicate_my_magazine(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_origem  site_private.customer_magazines;
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  select * into v_origem
  from site_private.customer_magazines revista
  where revista.id = p_id
    and revista.owner_id = v_user_id;

  -- Id de outra conta nao revela nada: devolve null, como se nao existisse.
  if v_origem.id is null then
    return null;
  end if;

  select count(*) into v_total
  from site_private.customer_magazines revista
  where revista.owner_id = v_user_id
    and not revista.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'magazine_limit_reached';
  end if;

  -- O link nunca e copiado: o contador de aberturas casa pelo token.
  insert into site_private.customer_magazines (
    owner_id, nome, modelo, selection_token, branding, items_snapshot
  ) values (
    v_user_id,
    left(v_origem.nome || ' (copia)', 100),
    v_origem.modelo,
    null,
    v_origem.branding,
    v_origem.items_snapshot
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
