CREATE OR REPLACE FUNCTION public.delete_my_kit(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_apagadas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'kit_id_invalid';
  end if;

  with apagadas as (
    delete from site_private.customer_kits kit
     where kit.id = p_id
       and kit.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_apagadas from apagadas;

  return v_apagadas > 0;
end;
$function$
