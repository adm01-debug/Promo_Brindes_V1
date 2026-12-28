-- O briefing chega a quem vende, e pedido parado e lembrado.
--
-- 1. O aviso de novo orcamento que o comercial recebe passa a levar verba, evento, publico,
--    ocasiao, canal de resposta, situacao da marca e cidade. Hoje leva so contato, itens e
--    prazo, e o resto fica num painel que ninguem abre. Texto livre continua fora (minimizacao
--    de 20261117010000: o e-mail fica onde erase_customer_data nao alcanca); vai so a
--    indicacao de que existe.
-- 2. Pedido sem andamento e lembrado uma vez em cada marco: 24 horas sem ninguem assumir
--    (prazo de prioridade media, DEC-06), 10 e 15 dias parado (RN-20). O lembrete fica na linha
--    do tempo interna do pedido, entao rodada atrasada ou repetida nao duplica nem pula.
--
-- 3. Os quatro pedidos criados por teste automatico em 11 e 14/11 sao encerrados, com registro
--    na linha do tempo e na trilha do comercial, para nao virarem lembrete.
--
-- Nada e apagado e nada vai ao cliente. Aditiva e reaplicavel. Exclusiva do projeto isolado
-- xlzmclcjdncjfdrjxclt. Voltar: estado anterior de commercial_team_alert_payload em
-- 20261226211000 e revogar o execute das duas RPCs novas.

create or replace function site_private.commercial_team_alert_payload(p_delivery_id uuid)
returns jsonb
language sql
set search_path to ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'id', delivery.id,
    'leaseToken', delivery.lease_token,
    'existingProvider', delivery.provider,
    'existingProviderMessageId', delivery.provider_message_id,
    'requestId', request.id,
    'attempt', delivery.attempts,
    'protocol', request.protocol,
    'recipientEmail', request.email,
    'recipientPhone', request.phone,
    'contactName', request.contact_name,
    'company', request.company,
    'submittedAt', request.client_submitted_at,
    'desiredDeadline', request.desired_deadline,
    'city', request.city,
    'campaign', case when jsonb_typeof(request.request_metadata -> 'campaign') = 'object' then
      jsonb_strip_nulls(jsonb_build_object(
        'moment', request.request_metadata #> '{campaign,moment}',
        'audience', request.request_metadata #> '{campaign,audience}',
        'scale', request.request_metadata #> '{campaign,scale}',
        'mood', request.request_metadata #> '{campaign,mood}',
        'occasion', case when request.request_metadata #>> '{campaign,occasion,id}' is not null then jsonb_build_object(
          'name', replace(request.request_metadata #>> '{campaign,occasion,id}', '-', ' '),
          'date', request.request_metadata #> '{campaign,occasion,date}') end
      )) end,
    'briefing', case when jsonb_typeof(request.request_metadata -> 'briefing') = 'object'
      then (request.request_metadata -> 'briefing') - 'actionName' end,
    'hasFreeText', nullif(coalesce(btrim(request.notes), '') <> ''
      or coalesce(btrim(request.request_metadata #>> '{briefing,actionName}'), '') <> '', false),
    'items', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'name', item.product_name_snapshot,
        'sku', item.sku_snapshot,
        'quantity', item.quantity,
        'colorName', item.color_name_snapshot,
        'kitBoxName', item.kit_box_name_snapshot,
        'kitHasMessage', nullif(item.kit_message_snapshot is not null, false),
        'kitCustomPackaging', nullif(item.kit_custom_packaging_snapshot, false)
      )) order by item.position)
      from site_private.quote_items item
      where item.quote_request_id = request.id
    ), '[]'::jsonb)
  ))
  from site_private.notification_deliveries delivery
  join site_private.quote_requests request on request.id = delivery.request_id
  where delivery.id = p_delivery_id
    and delivery.request_kind = 'quote'
    and delivery.audience = 'commercial_team';
$$;

alter table site_private.quote_request_events
  drop constraint if exists quote_request_events_event_type_check;
alter table site_private.quote_request_events
  add constraint quote_request_events_event_type_check
  check (event_type in ('received', 'status_changed', 'message', 'proposal_published', 'adjustment_requested', 'data_erased', 'titular_action', 'followup_reminder'));

-- Marco do tempo parado: 3 = 15 dias, 2 = 10 dias, 1 = 24 horas sem ninguem assumir.
create or replace function site_private.quote_idle_milestone(p_idle interval, p_status text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_idle >= interval '15 days' then 3
    when p_idle >= interval '10 days' then 2
    when p_idle >= interval '24 hours' and p_status = 'new' then 1
    else 0
  end;
$$;
revoke all on function site_private.quote_idle_milestone(interval, text) from public, anon, authenticated;

create or replace function public.site_quotes_without_progress(p_limit integer default 50)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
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
$$;
revoke all on function public.site_quotes_without_progress(integer) from public, anon, authenticated;
grant execute on function public.site_quotes_without_progress(integer) to service_role, site_api;
comment on function public.site_quotes_without_progress(integer) is
  'Pedidos abertos que passaram de um marco (24 h sem ninguem assumir, 10 ou 15 dias parados) e ainda nao foram lembrados nele. So protocolo, marco e horas: sem dado de pessoa.';

create or replace function public.mark_site_quotes_reminded(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_marked integer;
begin
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select request.id, 'followup_reminder', 'Lembrete enviado ao comercial: pedido sem andamento', 'internal'
  from site_private.quote_requests request
  where request.id = any(coalesce(p_ids, '{}'::uuid[]))
    and request.status in ('new', 'triaged', 'in_progress');
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$$;
revoke all on function public.mark_site_quotes_reminded(uuid[]) from public, anon, authenticated;
grant execute on function public.mark_site_quotes_reminded(uuid[]) to service_role, site_api;
comment on function public.mark_site_quotes_reminded(uuid[]) is
  'Registra na linha do tempo interna que o comercial foi lembrado; o mesmo marco nao volta a ser lembrado.';

-- Trava dupla para nunca pegar pedido de cliente: o codigo de envio, gerado pelos roteiros de
-- teste (e2e-, qa-), E o texto de teste escrito por eles. Em outro banco os codigos nao existem e
-- nada acontece; na segunda vez ja estao encerrados.
do $$
declare
  r record;
begin
  for r in
    select id, status from site_private.quote_requests
     where client_request_id in ('e2e-09c534fbb20e', 'e2e-4b75ba74-2d1c-4523-a687-ecd3473d71b3', 'qa-sim-idem-1794671043133', 'qa-it-1794672042943')
       and concat_ws(' | ', contact_name, company, notes) ~* '(teste e2e|teste automat|simulacao qa|qa simulacao|qa test)'
       and status in ('new', 'triaged', 'in_progress')
     for update
  loop
    update site_private.quote_requests set status = 'closed' where id = r.id;
    insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
    values (r.id, 'status_changed', 'Pedido de teste automatico: encerrado sem atendimento', 'internal');
    insert into site_private.commercial_audit_log (actor_label, action, quote_request_id, detail)
    values ('Migration 20261227040000', 'status_changed', r.id,
      jsonb_build_object('from', r.status, 'to', 'closed', 'reason', 'pedido de teste automatico'));
  end loop;
end;
$$;
