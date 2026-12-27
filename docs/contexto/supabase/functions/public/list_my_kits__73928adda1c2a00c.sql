CREATE OR REPLACE FUNCTION public.list_my_kits(p_include_archived boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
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
      order by kit.created_at desc, kit.id
    )
    from site_private.customer_kits kit
    where kit.owner_id = v_user_id
      and (p_include_archived or not kit.archived)
  ), '[]'::jsonb);
end;
$function$
