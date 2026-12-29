CREATE OR REPLACE FUNCTION public.site_quotes_without_progress(p_limit integer DEFAULT 50)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', parado.id, 'protocol', parado.protocol, 'milestone', parado.marco,
      'idleHours', floor(extract(epoch from now() - parado.desde) / 3600)::integer
    ) order by parado.desde), '[]'::jsonb)
  from (
    select request.id, request.protocol, andamento.desde,
      site_private.quote_idle_milestone(now() - andamento.desde, request.status) as marco
    from site_private.quote_requests request
    cross join lateral (
      select greatest(request.created_at, max(event.created_at)) as desde
      from site_private.quote_request_events event
      -- So o que o comercial faz e andamento: correcao de telefone ou ajuste pedido pelo
      -- cliente nao pode esconder que ninguem respondeu.
      where event.quote_request_id = request.id
        and event.event_type in ('status_changed', 'message', 'proposal_published')
    ) andamento
    where request.status in ('new', 'triaged', 'in_progress')
      and request.contact_name <> '[apagado a pedido do titular]'
      and site_private.quote_idle_milestone(now() - andamento.desde, request.status) > coalesce((
        select max(site_private.quote_idle_milestone(lembrete.created_at - andamento.desde, request.status))
        from site_private.quote_request_events lembrete
        where lembrete.quote_request_id = request.id and lembrete.event_type = 'followup_reminder'
          and lembrete.created_at >= andamento.desde
      ), 0)
    order by andamento.desde
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) parado;
$function$
