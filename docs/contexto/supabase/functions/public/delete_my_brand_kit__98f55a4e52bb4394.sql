CREATE OR REPLACE FUNCTION public.delete_my_brand_kit(p_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_removidos integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'brand_kit_id_invalid';
  end if;

  -- O filtro por owner_id e a autorizacao: id de outra conta nao apaga nada e
  -- devolve false, sem revelar se o kit existe.
  with removidos as (
    delete from site_private.customer_brand_kits kit
    where kit.id = p_id
      and kit.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_removidos from removidos;

  return v_removidos > 0;
end;
$function$
