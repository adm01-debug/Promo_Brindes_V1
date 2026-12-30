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
      -- o status pode ser alterado pelo back-office sem deixar evento: nesse caso a propria
      -- linha do pedido e o sinal de vida, e a mudanca de status ja e andamento
      select request.id, request.updated_at
      from site_private.quote_requests request
      -- a linha do pedido so entra quando ela data um fato que pode nao ter evento: a mudanca
      -- de status de um pedido ja assumido ou um spam. Pedido novo nao e sinal de vida, e o
      -- filtro vai aqui dentro para o planejador nao empurrar a condicao para fora do union all
      -- e deixar o agrupamento sem linha nenhuma
      where request.status in ('triaged', 'quoted', 'in_progress', 'won', 'lost')
    ) sinal
    group by sinal.id
  ),
  -- retirada de consentimento, aviso ja dado e desfecho registrado; a retirada de consentimento
  -- pode chegar como encerramento do pedido (titular_action) ou como a acao do proprio titular
  sinais as (
    select evento.quote_request_id as id,
           max(evento.created_at) filter (where evento.event_type in ('titular_action', 'data_erased')) as retirada_em,
           max(evento.sequence) filter (where evento.event_type in ('titular_action', 'data_erased')) as retirada_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_watch_alert') as avisado_em,
           max(evento.sequence) filter (where evento.event_type = 'commercial_watch_alert') as avisado_seq,
           max(evento.created_at) filter (where evento.event_type = 'commercial_outcome') as desfecho_em,
           -- a chegada do pedido no banco de entrada; o relogio da transacao carimba criacao e aviso
           -- com a mesma hora, entao o que decide se o aviso e anterior e a sequence
           min(evento.sequence) filter (where evento.event_type = 'received') as chegada_seq
    from site_private.quote_request_events evento
    where evento.event_type in ('titular_action', 'data_erased', 'commercial_watch_alert', 'commercial_outcome', 'received')
    group by evento.quote_request_id
  ),
  -- quando o pedido virou spam (o status_changed mais recente para spam)
  virou_spam as (
    select evento.quote_request_id as id, max(evento.created_at) as spam_em
    from site_private.quote_request_events evento
    where evento.event_type = 'status_changed' and evento.status = 'spam'
    group by evento.quote_request_id
    union all
    -- o pedido pode entrar em spam pelo back-office sem deixar evento de mudanca
    select request.id, request.updated_at
    from site_private.quote_requests request
    where request.status = 'spam'
      and not exists (
        select 1 from site_private.quote_request_events evento
        where evento.quote_request_id = request.id
          and evento.event_type = 'status_changed' and evento.status = 'spam'
      )
  ),
  pendente as (
    -- a) pedido novo esperando alguem assumir
    select p.kind, p.id, p.protocol, 'aguardando_assumir'::text as motivo, p.created_at as desde
    from pedidos p cross join espera
    where p.status = 'new' and p.created_at <= now() - espera.prazo
      and not exists (select 1 from andamento a where a.id = p.id)
      -- quem ja foi avisado de uma pendencia deste pedido nao e cobrado de novo pela mesma
      -- chegada: o 0 mantem o pedido nunca avisado, que nao tem sequence a comparar
      and coalesce((select s.avisado_seq from sinais s where s.id = p.id), 0)
          < coalesce((select s.chegada_seq from sinais s where s.id = p.id), 9223372036854775807)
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
      and (s.retirada_seq is null or s.retirada_seq >= s.avisado_seq)
    union all
    -- d) virou spam antes de alguem responder: alguem precisa dizer se era lixo mesmo.
    -- A linha do pedido nao guarda a hora em que virou spam, mas guarda a do ultimo fato do
    -- pedido que nao e aviso; e so quando o spam ja passou do prazo sem resposta que a
    -- confirmacao e cobrada
    -- o spam nao aparece no andamento (a lista dele e de quem esta vivo), entao os fatos vem
    -- do proprio evento; o spam marca a linha do pedido e e por updated_at que a espera corre
    -- o spam nao deixa evento de mudanca e a propria linha do pedido e o sinal; a espera
    -- conta do spam, entao o ultimo fato sem resposta (received, status_changed, message)
    -- vem so da linha do tempo, e nao da linha do pedido
    select p.kind, p.id, p.protocol, 'marcado_como_spam', v.spam_em
    from pedidos p join virou_spam v on v.id = p.id
    cross join espera
    where p.status = 'spam'
      and coalesce(
            (select max(evento.created_at) from site_private.quote_request_events evento
             where evento.quote_request_id = p.id
               and evento.event_type in ('received', 'status_changed', 'message')),
            p.created_at
          ) <= now() - espera.prazo
      and not exists (
        -- se o pedido chegou a ser respondido, spam nao e novidade: quem trata e o sem_desfecho
        select 1 from site_private.quote_request_events evento
        where evento.quote_request_id = p.id and evento.event_type = 'proposal_published'
      )
      -- o aviso que confirma o spam e o feito depois dele; o da chegada tratava de assumir
      -- o pedido e nao responde por um spam que veio depois
      and coalesce((select s.avisado_em from sinais s where s.id = p.id), '-infinity'::timestamptz) < (
            select max(aviso.created_at) from site_private.quote_request_events aviso
            where aviso.quote_request_id = p.id
              and aviso.event_type = 'commercial_watch_alert'
              and aviso.audience = 'internal'
              and aviso.created_at > v.spam_em)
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
    -- o mais recente manda: um pedido pode ter sido cobrado (aguardando_assumir) e depois o
    -- titular ter retirado o consentimento; o que vale e o motivo de agora
    select distinct on (kind, id) kind, id, protocol, motivo, desde
    from (select * from pendente order by desde desc) mais_novo
    order by kind, id
    limit least(greatest(coalesce(p_limit, 40), 1), 100)
  ) pendente;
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
revoke all on function public.close_site_quote_with_outcome(uuid, text, text) from public, anon;
grant execute on function public.close_site_quote_with_outcome(uuid, text, text) to authenticated, service_role;
comment on function public.close_site_quote_with_outcome(uuid, text, text) is
  'E262: fecha o pedido registrando ganho ou perdido. Perdido exige o motivo entre os sete aprovados (invalid_quote_outcome, loss_reason_required, won_has_no_loss_reason, quote_request_not_open).';
