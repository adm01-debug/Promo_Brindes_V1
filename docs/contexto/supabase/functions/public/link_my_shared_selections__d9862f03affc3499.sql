CREATE OR REPLACE FUNCTION public.link_my_shared_selections(p_links jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_hash text := site_private.email_hash(site_private.current_titular_verified_email());
  v_links jsonb;
begin
  if jsonb_typeof(coalesce(p_links, 'null'::jsonb)) <> 'array' or jsonb_array_length(p_links) > 50 then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_links';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'token', link ->> 'token',
      'managementTokenHash', encode(sha256(convert_to(lower(coalesce(link ->> 'managementToken', '')), 'UTF8')), 'hex')
    )), '[]'::jsonb)
    into v_links
    from jsonb_array_elements(p_links) link;
  return site_private.link_shared_selections(v_hash, v_links);
end;
$function$
