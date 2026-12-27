CREATE OR REPLACE FUNCTION site_private.lead_captado_retido()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_table_name = 'quote_request_events' then
    perform site_private.segurar_lead_captado((to_jsonb(new) ->> 'quote_request_id')::uuid, 'consentimento de contato retirado');
  else
    perform site_private.segurar_lead_captado(new.id, 'marcado como spam');
  end if;
  return null;
end;
$function$
