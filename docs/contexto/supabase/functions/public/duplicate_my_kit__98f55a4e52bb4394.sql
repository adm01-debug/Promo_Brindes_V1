CREATE OR REPLACE FUNCTION public.duplicate_my_kit(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_origem  site_private.customer_kits;
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'kit_id_invalid';
  end if;

  select * into v_origem
  from site_private.customer_kits kit
  where kit.id = p_id
    and kit.owner_id = v_user_id;

  -- Id de outra conta nao revela nada: devolve null, como se nao existisse.
  if v_origem.id is null then
    return null;
  end if;

  select count(*) into v_total
  from site_private.customer_kits kit
  where kit.owner_id = v_user_id
    and not kit.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'kit_limit_reached';
  end if;

  insert into site_private.customer_kits (
    owner_id, nome, identity, items, box, mensagem
  ) values (
    v_user_id,
    left(v_origem.nome || ' (copia)', 100),
    v_origem.identity,
    v_origem.items,
    v_origem.box,
    v_origem.mensagem
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', kit.id,
      'nome', kit.nome,
      'itemCount', jsonb_array_length(kit.items),
      'items', kit.items,
      'identity', kit.identity,
      'box', kit.box,
      'mensagem', kit.mensagem,
      'archived', kit.archived,
      'createdAt', kit.created_at,
      'updatedAt', kit.updated_at
    )
    from site_private.customer_kits kit
    where kit.id = v_id
  );
end;
$function$
