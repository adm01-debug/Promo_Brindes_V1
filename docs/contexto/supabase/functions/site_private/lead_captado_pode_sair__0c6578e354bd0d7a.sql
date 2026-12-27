CREATE OR REPLACE FUNCTION site_private.lead_captado_pode_sair(p_lead uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from site_private.quote_requests request
    where request.id = p_lead
      and request.status <> 'spam'
      and request.contact_name <> '[apagado a pedido do titular]'
      and not site_private.notification_consent_withdrawn('quote', request.id, 'email', 'commercial_team')
  ) or exists (
    select 1 from site_private.contact_requests contact
    where contact.id = p_lead
      and contact.status <> 'spam'
      and contact.contact_name <> '[apagado a pedido do titular]'
  );
$function$
