-- E262: o vigia do comercial desempata por sequencia, avisa do spam e consegue registrar o aviso.
-- A 20261230113000 ja esta na main e nao se edita; a diferenca vem aqui. O fechamento com
-- desfecho (close_site_quote_with_outcome) nao muda: o vendedor logado continua podendo chamar.
-- Aditiva e reaplicavel. Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.
-- Voltar: supabase/volta/20261231010000_vigia_do_comercial_por_sequencia.volta.sql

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
    select 'quote'::text as kind, request.id, request.protocol, request.status, request.created_at,
           request.updated_at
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
           max(evento.sequence) filter (where evento.event_type = 'titular_action') as retirada_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_watch_alert') as avisado_em,
           max(evento.sequence) filter (where evento.event_type = 'commercial_watch_alert') as avisado_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_watch_alert' and evento.title = 'Comercial avisado: pedido marcado como spam') as spam_visto_em,
           max(evento.created_at) filter (where evento.event_type = 'commercial_outcome') as desfecho_em
    from site_private.quote_request_events evento
    where evento.event_type in ('titular_action', 'commercial_watch_alert', 'commercial_outcome')
    group by evento.quote_request_id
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
      and (s.desfecho_em is null or s.desfecho_em <= s.retirada_em)
      and (s.avisado_seq is null or s.avisado_seq < s.retirada_seq)
    union all
    -- d) virou spam antes de alguem responder: alguem precisa dizer se era lixo mesmo. So a
    -- proposta conta como resposta: marcar como spam ja gera status_changed no proprio pedido
    select p.kind, p.id, p.protocol, 'marcado_como_spam', p.updated_at
    from pedidos p
    cross join espera
    left join sinais s on s.id = p.id
    where p.status = 'spam'
      and p.updated_at <= now() - espera.prazo
      and not exists (
        select 1 from site_private.quote_request_events evento
        where evento.quote_request_id = p.id and evento.event_type = 'proposal_published'
      )
      and coalesce(s.spam_visto_em, '-infinity'::timestamptz) < p.updated_at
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
    select distinct on (kind, id) kind, id, protocol, motivo, desde
    from pendente
    order by kind, id, desde desc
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
  -- Quem chama e o cron, com a credencial do servidor e sem usuario: assert_site_operator()
  -- recusava sempre e o aviso nunca ficava registrado. O execute ja e so de site_api e
  -- service_role. O titulo aparece na linha do tempo do vendedor e diz qual cobranca saiu.
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select (item ->> 'id')::uuid, 'commercial_watch_alert',
         'Comercial avisado: ' || case item ->> 'reason'
           when 'titular_retirou_consentimento' then 'cliente retirou o consentimento'
           when 'marcado_como_spam' then 'pedido marcado como spam'
           when 'sem_desfecho' then 'proposta sem desfecho'
           else 'pedido esperando alguém assumir'
         end, 'internal'
  from jsonb_array_elements(public.site_commercial_watch(24, 100)) item
  where item ->> 'kind' = 'quote' and (item ->> 'id')::uuid = any(coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$$;
revoke all on function public.mark_site_commercial_watch_seen(uuid[]) from public, anon, authenticated;
grant execute on function public.mark_site_commercial_watch_seen(uuid[]) to site_api, service_role;
comment on function public.mark_site_commercial_watch_seen(uuid[]) is
  'E262: registra na linha do tempo interna que o comercial ja foi avisado da pendencia do pedido, para o mesmo aviso nao se repetir a cada rodada.';
