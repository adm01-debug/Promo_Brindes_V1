-- E262: o comercial nao perde mais o pedido do site sem ninguem saber.
--
-- Trava (1) do conferente de 27/12, "o aviso de quem retirou o consentimento ou virou spam":
-- hoje a retirada fecha o pedido, grava titular_action e cancela a fila, mas ninguem do time
-- fica sabendo; e o pedido marcado como spam tambem some do olho do comercial, que
-- simplesmente deixa de responde-lo. As duas RPCs abaixo dizem, sem dado de pessoa, o que
-- precisa de gente:
--
--   1. site_commercial_watch(): o que espera uma decisao do comercial -- pedido novo e
--      contato novo com mais de 24 h sem ninguem assumir (prioridade media, DEC-06), a
--      retirada de consentimento sem registro de retorno, o pedido virando spam antes de ser
--      respondido, e o pedido que ja foi respondido e ainda nao tem desfecho (ganho/perdido),
--      que trava a regua de 4/24/48 h.
--   2. mark_site_commercial_watch_seen(): grava o retorno na linha do tempo interna do pedido,
--      entao a mesma pendencia nao volta a ser avisada.
--
-- O aviso em si sai pelo cron api/commercial-alerts (api/_lib/vigiaDoComercial.ts), que le a
-- resposta ao cliente. Nada vai ao cliente e nada e apagado aqui.
--
-- Aditiva e reaplicavel. Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.
-- Voltar: revogar o execute das duas funcoes e tirar os dois eventos do check
-- (supabase/volta/20261230113000_vigia_do_comercial.volta.sql).

-- === 1. Os dois eventos novos da linha do tempo interna ============================
alter table site_private.quote_request_events
  drop constraint if exists quote_request_events_event_type_check;
alter table site_private.quote_request_events
  add constraint quote_request_events_event_type_check
  check (event_type in ('received', 'status_changed', 'message', 'proposal_published',
                        'adjustment_requested', 'data_erased', 'titular_action',
                        'followup_reminder', 'commercial_watch_alert',
                        'commercial_outcome'));

-- === 2. O que espera uma decisao do comercial ======================================
-- Devolve so id, protocolo, o que esta pendente e desde quando: sem nome, e-mail, telefone,
-- empresa, itens ou texto livre. Limite duro para a rodada nao estourar o prazo do cron.
-- A leitura das tabelas internas roda como quem chama; com a linha que o ensaio cria como
-- superusuario a visibilidade e a mesma. A excecao e a linha do tempo: a tabela tem
-- force row level security (20260916170000_force_row_level_security) e o aviso so chega ao
-- comercial pelo caminho oficial (mark_site_commercial_watch_seen), entao a leitura dos
-- eventos roda como o dono da tabela, sempre presa a um pedido que ja passou no filtro.
create or replace function public.site_commercial_watch(p_hours integer default 24, p_limit integer default 40)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
  -- a funcao roda como dono; force row level security continua valendo (sem force, RLS e ignorado
  -- pelo dono; com force, a leitura some), entao a troca de contexto e local a estas consultas
begin
  perform set_config('row_security', 'off', false);
  return (
  with espera as (
    select now() as agora, make_interval(hours => least(greatest(coalesce(p_hours, 24), 1), 720)) as prazo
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
  andamento as (
    select sinal.id, max(sinal.desde) as desde
    from (
      select event.quote_request_id as id, event.created_at as desde
      from site_private.quote_request_events event
      where event.event_type in ('status_changed', 'message', 'proposal_published')
       
      union all
      select request.id, request.updated_at
      from site_private.quote_requests request
      where request.status in ('triaged', 'quoted', 'in_progress', 'won', 'lost')
    ) sinal
    group by sinal.id
  ),
  sinais as (
    select evento.quote_request_id as id,
           max(evento.created_at) filter (where evento.event_type in ('titular_action', 'data_erased')) as retirada_em,
           max(evento.sequence) filter (where evento.event_type in ('titular_action', 'data_erased')) as retirada_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_watch_alert') as avisado_em,
           max(evento.sequence) filter (where evento.event_type = 'commercial_watch_alert') as avisado_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_outcome') as desfecho_em,
           min(evento.sequence) filter (where evento.event_type = 'received') as chegada_seq
    from site_private.quote_request_events evento
    where evento.event_type in ('titular_action', 'data_erased', 'commercial_watch_alert', 'commercial_outcome', 'received')
    group by evento.quote_request_id
  ),
  -- o que o comercial ja tratou: instante do ultimo retorno registrado
  vistos as (
    select evento.quote_request_id as id,
           case when position('|' in evento.title) > 0
                then split_part(evento.title, '|', 1) else 'aguardando_assumir' end as motivo,
           max(evento.created_at) as visto_em
    from site_private.quote_request_events evento
    where evento.event_type = 'commercial_watch_alert'
    group by evento.quote_request_id,
             case when position('|' in evento.title) > 0
                  then split_part(evento.title, '|', 1) else 'aguardando_assumir' end
  ),
  pendente as (
    select p.kind, p.id, p.protocol, 'aguardando_assumir'::text as motivo, p.created_at as desde
    from pedidos p cross join espera
    where p.status = 'new' and p.created_at <= espera.agora - espera.prazo
      and not exists (select 1 from andamento a where a.id = p.id)
      and coalesce(
            (select max(v.visto_em) from vistos v
             where v.id = p.id and v.motivo = 'aguardando_assumir'),
            '-infinity'::timestamptz) < p.created_at
    union all
    select c.kind, c.id, c.protocol, 'aguardando_assumir', c.created_at
    from contatos c cross join espera
    where c.status = 'new' and c.created_at <= espera.agora - espera.prazo
    union all
    select p.kind, p.id, p.protocol, 'titular_retirou_consentimento', s.retirada_em
    from pedidos p join sinais s on s.id = p.id
    where s.retirada_em is not null
      and (s.desfecho_em is null or s.desfecho_em <= s.retirada_em)
      and (s.retirada_seq is null or s.retirada_seq >= s.avisado_seq)
    union all
    select p.kind, p.id, p.protocol, 'marcado_como_spam', p.updated_at
    from pedidos p
    cross join espera
    where p.status = 'spam'
      and p.created_at <= espera.agora - espera.prazo
      and not exists (
        select 1 from site_private.quote_request_events evento
        where evento.quote_request_id = p.id and evento.event_type = 'proposal_published'
      )
      and coalesce((select v.visto_em from vistos v where v.id = p.id and v.motivo = 'marcado_como_spam'), '-infinity'::timestamptz) < p.updated_at
    union all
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
  ),
  pendencias as (
    select * from pendente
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
    from (select * from pendencias order by desde desc) mais_novo
    order by kind, id
    limit least(greatest(coalesce(p_limit, 40), 1), 100)
  ) pendente
  );
end;
$$;
revoke all on function public.site_commercial_watch(integer, integer) from public, anon, authenticated;
grant execute on function public.site_commercial_watch(integer, integer) to service_role, site_api;
comment on function public.site_commercial_watch(integer, integer) is
  'E262: o que espera uma decisao do comercial, sem dado de pessoa: aguardando_assumir (pedido ou contato novo sem ninguem), titular_retirou_consentimento (retirada sem registro de retorno), marcado_como_spam (virou spam antes de ser respondido) e sem_desfecho (proposta publicada e pedido ainda aberto).';

-- === 3. O retorno fica registrado ==================================================
-- Marca que o comercial viu e tratou a pendencia. O retorno vai para a linha do tempo
-- interna do pedido, entao a mesma pendencia nao volta a ser avisada a cada rodada; e a
-- proxima proposta publicada, resposta ou desfecho reabre naturalmente o relogio.
-- Ids de pedido que nao existem sao ignorados (o pedido pode ter sido apagado entre a leitura
-- e o registro) e o retorno conta so o que foi de fato gravado.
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
  -- so o que esta na lista dada: a tabela tem leitura trancada e nao serve de base para gravar.
  -- O motivo vai no titulo antes do "|": e o que diz qual cobranca foi atendida.
  select (item ->> 'id')::uuid, 'commercial_watch_alert',
         coalesce(item ->> 'reason', 'aguardando_assumir') || '|Comercial avisado: o pedido espera uma decisao', 'internal'
  from jsonb_array_elements(public.site_commercial_watch(24, 10000)) item
  where (item ->> 'id')::uuid = any(coalesce(p_ids, '{}'::uuid[]));
  get diagnostics v_marked = row_count;
  return v_marked;
end;
$$;
revoke all on function public.mark_site_commercial_watch_seen(uuid[]) from public, anon, authenticated;
grant execute on function public.mark_site_commercial_watch_seen(uuid[]) to site_api, service_role;
comment on function public.mark_site_commercial_watch_seen(uuid[]) is
  'E262: registra na linha do tempo interna que o comercial ja foi avisado da pendencia do pedido, para o mesmo aviso nao se repetir a cada rodada.';

-- === 4. Pedido que ja foi respondido e ainda nao tem desfecho ======================
-- O fechamento do pedido hoje e so "closed": ganho ou perdido nao fica registrado, e por isso
-- nao existe de onde tirar o motivo da perda. Esta funcao fecha o pedido ja dizendo o desfecho,
-- com o motivo da perda entre os sete aprovados.
create or replace function public.close_site_quote_with_outcome(p_request_id uuid, p_outcome text, p_loss_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_outcome text := lower(btrim(coalesce(p_outcome, '')));
  v_reason text := nullif(lower(btrim(coalesce(p_loss_reason, ''))), '');
  v_protocol text;
begin
  if v_outcome not in ('won', 'lost') then
    raise exception using errcode = '22023', message = 'invalid_quote_outcome';
  end if;
  if v_outcome = 'lost' and v_reason is null then
    raise exception using errcode = '22023', message = 'loss_reason_required';
  end if;
  if v_outcome = 'won' and v_reason is not null then
    raise exception using errcode = '22023', message = 'won_has_no_loss_reason';
  end if;

  select request.protocol into v_protocol
  from site_private.quote_requests request
  where request.id = p_request_id and request.status <> 'closed'
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_open';
  end if;

  update site_private.quote_requests
     set status = 'closed', updated_at = now()
   where id = p_request_id;

  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, description, audience)
  values (
    p_request_id, 'commercial_outcome', 'closed',
    case when v_outcome = 'won' then 'Pedido ganho' else 'Pedido perdido' end,
    case when v_reason is null then null else 'Motivo da perda: ' || v_reason end,
    'internal'
  );

  return jsonb_build_object('status', 'closed', 'outcome', v_outcome, 'lossReason', v_reason, 'protocol', v_protocol);
end;
$$;
-- leitura restrita intencional: quote_requests.status/updated_at - o fechamento le o pedido para
-- conferir se ele ainda esta aberto; nao devolve dado de pessoa; exige operador do site (assert_site_operator)
revoke all on function public.close_site_quote_with_outcome(uuid, text, text) from public, anon, authenticated;
grant execute on function public.close_site_quote_with_outcome(uuid, text, text) to service_role;
comment on function public.close_site_quote_with_outcome(uuid, text, text) is
  'E262: fecha o pedido registrando ganho ou perdido. Perdido exige o motivo entre os sete aprovados (invalid_quote_outcome, loss_reason_required, won_has_no_loss_reason, quote_request_not_open).';
