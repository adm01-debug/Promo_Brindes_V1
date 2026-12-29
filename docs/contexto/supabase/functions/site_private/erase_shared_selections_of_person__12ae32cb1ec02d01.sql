CREATE OR REPLACE FUNCTION site_private.erase_shared_selections_of_person()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update site_private.shared_selections selection
     set items = (
           select jsonb_agg(case when item ? 'k'
               then (item - 'km') || jsonb_build_object('kn', '[apagado a pedido do titular]')
               else item end order by position)
             from jsonb_array_elements(selection.items) with ordinality as entry(item, position)
         ),
         branding = null,
         logo_consent_at = null,
         revoked_at = coalesce(selection.revoked_at, now()),
         person_email_sha256 = null
   where selection.person_email_sha256 = new.email_sha256;
  return null;
end;
$function$
