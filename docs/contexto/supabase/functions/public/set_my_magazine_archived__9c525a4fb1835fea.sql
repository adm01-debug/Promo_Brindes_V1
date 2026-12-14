CREATE OR REPLACE FUNCTION public.set_my_magazine_archived(p_id uuid, p_archived boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_alteradas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  with alteradas as (
    update site_private.customer_magazines revista
       set archived = coalesce(p_archived, false),
           updated_at = now()
     where revista.id = p_id
       and revista.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_alteradas from alteradas;

  return v_alteradas > 0;
end;
$function$
