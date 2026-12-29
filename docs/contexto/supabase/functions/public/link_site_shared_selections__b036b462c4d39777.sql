CREATE OR REPLACE FUNCTION public.link_site_shared_selections(p_request_id uuid, p_client_request_id text, p_identifier_hash text, p_links jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_email text;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 30);
  select lead.email into v_email
  from (
    select id, client_request_id, email, contact_name, created_at from site_private.quote_requests
    union all
    select id, client_request_id, email, contact_name, created_at from site_private.contact_requests
  ) lead
  where lead.id = p_request_id
    and lead.client_request_id = p_client_request_id
    and lead.created_at > now() - interval '1 day'
    and lead.contact_name <> '[apagado a pedido do titular]';
  if not found then
    return 0;
  end if;
  return site_private.link_shared_selections(site_private.email_hash(v_email), p_links);
end;
$function$
