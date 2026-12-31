-- desfaz 20261231010000: as duas funcoes voltam ao texto da 20261230113000.

create or replace function public.site_commercial_watch(p_hours integer default 24, p_limit integer default 40)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with espera as (
    select make_interval(hours => least(greatest(coalesce(p_hours, 24), 1), 720)) as prazo
  ),
  pedidos as (
    select 'quote'::text as kind, request.id, request.protocol, request.status, request.created_at
    from site_private.quote_requests request
    where request.contact_name <> '[apagado a pedido do titular]'
  ),
  contatos as (
    select 'contact'::text as kind, contact.id, coalesce(contact.client_request_id, left(contact.id::text, 8)) as protocol,
           contact.status, contact.created_at
    from site_private.contact_requests contact
    where contact.contact_name <> '[apagado a pedido do titular]'
  ),
  -- ultimo sinal de vida do comercial no pedido (o que conta como andamento); a propria
  -- mudanca de status ja e andamento
  andamento as (
    select sinal.id, max(sinal.desde) as desde
    from (
      select event.quote_request_id as id, event.created_at as desde
      from site_private.quote_request_events event
      where event.event_type in ('status_changed', 'message', 'proposal_published')
      union all
      select request.id, request.updated_at
      from site_private.quote_requests request
      where request.status not in ('new', 'spam')
    ) sinal
    group by sinal.id
  ),
  -- retirada de consentimento, aviso ja dado e desfecho registrado
  sinais as (
    select evento.quote_request_id as id,
           max(evento.created_at) filter (where evento.event_type = 'titular_action') as retirada_em,
           max(evento.created_at) filter (where evento.event_type = 'commercial_watch_alert') as avisado_em,
           max(evento.created_at) filter (where evento.event_type = 'commercial_outcome') as desfecho_em
    from site_private.quote_request_events evento
    where evento.event_type in ('titular_action', 'commercial_watch_alert', 'commercial_outcome')
    group by evento.quote_request_id
  ),
  -- quando o pedido virou spam (o status_changed mais recente para spam)
  -- o status do evento nao aceita 'spam' (vocabulario do cliente), entao a marcacao vem
  -- do proprio pedido: o ultimo sinal de status do pedido enquanto ele esta como spam
  virou_spam as (
    select request.id, coalesce(
      (select max(evento.created_at) from site_private.quote_request_events evento
        where evento.quote_request_id = request.id and evento.event_type = 'status_changed'),
      request.updated_at
    ) as spam_em
    from site_private.quote_requests request
    where request.status = 'spam'
  ),
  pendente as (
    -- a) pedido novo esperando alguem assumir
    select p.kind, p.id, p.protocol, 'aguardando_assumir'::text as motivo, p.created_at as desde
    from pedidos p cross join espera
    where p.status = 'new' and p.created_at <= now() - espera.prazo
      and coalesce((select a.desde from andamento a where a.id = p.id), p.created_at) <= now() - espera.prazo
      and coalesce((select s.avisado_em from sinais s where s.id = p.id), '-infinity'::timestamptz)
          < coalesce((select a.desde from andamento a where a.id = p.id), p.created_at)
    union all
    -- b) contato novo esperando alguem assumir
    select c.kind, c.id, c.protocol, 'aguardando_assumir', c.created_at
    from contatos c cross join espera
    where c.status = 'new' and c.created_at <= now() - espera.prazo
    union all
    -- c) o cliente retirou o consentimento e o comercial ainda nao registrou o retorno
    select p.kind, p.id, p.protocol, 'titular_retirou_consentimento', s.retirada_em
    from pedidos p join sinais s on s.id = p.id
    where s.retirada_em is not null
      and (s.desfecho_em is null or s.desfecho_em < s.retirada_em)
      and (s.avisado_em is null or s.avisado_em < s.retirada_em)
    union all
    -- d) virou spam antes de alguem responder: alguem precisa dizer se era lixo mesmo
    select p.kind, p.id, p.protocol, 'marcado_como_spam', v.spam_em
    from pedidos p join virou_spam v on v.id = p.id
    cross join espera
    where p.status = 'spam'
      and v.spam_em <= now() - espera.prazo
      and not exists (select 1 from andamento a where a.id = p.id)
      and coalesce((select s.desfecho_em from sinais s where s.id = p.id), '-infinity'::timestamptz) < v.spam_em
      and coalesce((select s.avisado_em from sinais s where s.id = p.id), '-infinity'::timestamptz) < v.spam_em
    union all
    -- e) ja foi respondido (proposta publicada) e continua aberto: falta o desfecho
    select p.kind, p.id, p.protocol, 'sem_desfecho', a.desde
    from pedidos p join andamento a on a.id = p.id
    left join sinais s on s.id = p.id
    where p.status in ('quoted', 'in_progress')
      and exists (
        select 1 from site_private.quote_request_events evento
        where evento.quote_request_id = p.id and evento.event_type = 'proposal_published'
      )
      and coalesce(s.desfecho_em, '-infinity'::timestamptz) < a.desde
      and coalesce(s.avisado_em, '-infinity'::timestamptz) < a.desde
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'kind', pendente.kind,
    'id', pendente.id,
    'protocol', pendente.protocol,
    'reason', pendente.motivo,
    'idleHours', floor(extract(epoch from now() - pendente.desde) / 3600)::integer
  ) order by pendente.desde), '[]'::jsonb)
  from (
    select distinct on (kind, id, motivo) kind, id, protocol, motivo, desde
    from pendente
    order by kind, id, motivo, desde
    limit least(greatest(coalesce(p_limit, 40), 1), 100)
  ) pendente;
$$;
revoke all on function public.site_commercial_watch(integer, integer) from public, anon, authenticated;
grant execute on function public.site_commercial_watch(integer, integer) to service_role, site_api;
comment on function public.site_commercial_watch(integer, integer) is
  'E262: o que espera uma decisao do comercial, sem dado de pessoa: aguardando_assumir (pedido ou contato novo sem ninguem), titular_retirou_consentimento (retirada sem registro de retorno), marcado_como_spam (virou spam antes de ser respondido) e sem_desfecho (proposta publicada e pedido ainda aberto).';

create or replace function public.mark_site_commercial_watch_seen(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_marked integer;
begin
  perform site_private.assert_site_operator();
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select request.id, 'commercial_watch_alert', 'Comercial avisado: o pedido espera uma decisao', 'internal'
  from site_private.quote_requests request
  where request.id = any(coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$$;
revoke all on function public.mark_site_commercial_watch_seen(uuid[]) from public, anon, authenticated;
grant execute on function public.mark_site_commercial_watch_seen(uuid[]) to site_api, service_role;
comment on function public.mark_site_commercial_watch_seen(uuid[]) is
  'E262: registra na linha do tempo interna que o comercial ja foi avisado da pendencia do pedido, para o mesmo aviso nao se repetir a cada rodada.';
