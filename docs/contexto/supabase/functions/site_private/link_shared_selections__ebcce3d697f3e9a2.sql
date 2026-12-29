CREATE OR REPLACE FUNCTION site_private.link_shared_selections(p_email_sha256 text, p_links jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_linked integer;
begin
  if coalesce(p_email_sha256, '') !~ '^[0-9a-f]{64}$'
    or jsonb_typeof(coalesce(p_links, 'null'::jsonb)) <> 'array'
    or jsonb_array_length(p_links) > 50
    or exists (
      select 1 from jsonb_array_elements(p_links) link
      where jsonb_typeof(link) <> 'object'
        or coalesce(link ->> 'token', '') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        or coalesce(link ->> 'managementTokenHash', '') !~ '^[0-9a-f]{64}$'
    ) then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_links';
  end if;
  update site_private.shared_selections selection
     set person_email_sha256 = p_email_sha256
    from jsonb_array_elements(p_links) link
   where selection.token = (link ->> 'token')::uuid
     and selection.management_token_hash = link ->> 'managementTokenHash'
     and selection.person_email_sha256 is null;
  get diagnostics v_linked = row_count;
  return v_linked;
end;
$function$
