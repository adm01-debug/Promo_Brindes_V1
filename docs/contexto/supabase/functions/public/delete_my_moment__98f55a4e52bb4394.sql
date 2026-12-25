CREATE OR REPLACE FUNCTION public.delete_my_moment(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'moment_id_invalid';
  end if;

  delete from site_private.customer_moments moment
  where moment.id = p_id and moment.owner_id = v_user_id;

  return found;
end;
$function$
