CREATE OR REPLACE FUNCTION site_private.lead_captado_montar(p_lead uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select site_private.lead_captado_dados(
    lead.created_at, lead.contact_name, lead.company, lead.phone, lead.email,
    lead.city, lead.page_url, lead.request_metadata #>> '{campaign,occasion,id}'
  )
  from (
    select id, created_at, contact_name, company, phone, email, city, page_url, request_metadata
    from site_private.quote_requests where id = p_lead
    union all
    select id, created_at, contact_name, null, phone, email, null, page_url, request_metadata
    from site_private.contact_requests where id = p_lead
  ) lead
  where site_private.lead_captado_pode_sair(lead.id);
$function$
