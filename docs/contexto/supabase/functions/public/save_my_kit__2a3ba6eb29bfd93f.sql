CREATE OR REPLACE FUNCTION public.save_my_kit(p_nome text, p_items jsonb, p_identity jsonb DEFAULT '{}'::jsonb, p_box text DEFAULT NULL::text, p_mensagem text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id  uuid := auth.uid();
  v_nome     text := btrim(coalesce(p_nome, ''));
  v_items    jsonb := coalesce(p_items, '[]'::jsonb);
  v_identity jsonb := coalesce(p_identity, '{}'::jsonb);
  v_box      text := nullif(btrim(coalesce(p_box, '')), '');
  v_mensagem text := nullif(btrim(coalesce(p_mensagem, '')), '');
  v_total    integer;
  v_id       uuid;
begin
  perform site_private.current_titular_verified_email();

  if length(v_nome) < 1 or length(v_nome) > 100 then
    raise exception using errcode = '22023', message = 'kit_name_invalid';
  end if;

  if not site_private.kit_items_are_valid(v_items) then
    raise exception using errcode = '22023', message = 'kit_items_invalid';
  end if;

  if not site_private.kit_identity_is_valid(v_identity) then
    raise exception using errcode = '22023', message = 'kit_identity_invalid';
  end if;

  if v_box is not null and length(v_box) > 80 then
    raise exception using errcode = '22023', message = 'kit_box_invalid';
  end if;

  if v_mensagem is not null and length(v_mensagem) > 500 then
    raise exception using errcode = '22023', message = 'kit_message_invalid';
  end if;

  if not public.check_site_rate_limit('kit-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'kit_rate_limited';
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
    v_user_id, v_nome, v_identity, v_items, v_box, v_mensagem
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
