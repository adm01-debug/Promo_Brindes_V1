CREATE OR REPLACE FUNCTION public.delete_my_magazine(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_removidas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  with removidas as (
    delete from site_private.customer_magazines revista
    where revista.id = p_id
      and revista.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_removidas from removidas;

  return v_removidas > 0;
end;
$function$
