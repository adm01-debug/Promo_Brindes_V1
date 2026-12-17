CREATE OR REPLACE FUNCTION public.list_my_magazines(p_include_archived boolean DEFAULT false)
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
        'id', revista.id,
        'nome', revista.nome,
        'modelo', revista.modelo,
        'openCount', revista.open_count,
        'lastOpenAt', revista.last_open_at,
        'openDays', coalesce(revista.open_days, '{}'::jsonb),
        'itemCount', jsonb_array_length(revista.items_snapshot),
        'hasLink', revista.selection_token is not null,
        'linkToken', revista.selection_token,
        'branding', revista.branding,
        'archived', revista.archived,
        'createdAt', revista.created_at,
        'updatedAt', revista.updated_at
      )
      order by revista.created_at desc, revista.id
    )
    from site_private.customer_magazines revista
    where revista.owner_id = v_user_id
      and (p_include_archived or not revista.archived)
  ), '[]'::jsonb);
end;
$function$
