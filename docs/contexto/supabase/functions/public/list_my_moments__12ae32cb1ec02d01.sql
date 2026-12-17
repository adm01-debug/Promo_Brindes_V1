CREATE OR REPLACE FUNCTION public.list_my_moments()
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
        'id', moment.id,
        'titulo', moment.titulo,
        'data', to_char(moment.data, 'YYYY-MM-DD'),
        'remindAt', moment.remind_at,
        'origem', moment.origem,
        'createdAt', moment.created_at
      )
      order by moment.data asc, moment.id asc
    )
    from site_private.customer_moments moment
    where moment.owner_id = v_user_id
  ), '[]'::jsonb);
end;
$function$
