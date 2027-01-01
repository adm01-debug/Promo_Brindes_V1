-- E262: fechar o pedido pela mudanca de estagio nao pode deixar o cliente sem retorno.
-- O gatilho quote_requests_record_customer_event (20260909180000, linha 105) publica
-- so "Solicitacao encerrada": o cliente fica sem saber o que aconteceu, e a resposta
-- que ele recebeu (reply_site_quote_adjustment, audience 'customer') nao explica o fim.
-- O desfecho com ganho/perdido ja existe (close_site_quote_with_outcome), mas a tela
-- ainda oferece o botao de estagio "Encerrada", que fechava em silencio.
-- Daqui em diante, todo fechamento que nao venha do desfecho registra na mesma trilha
-- que o cliente le um resumo do atendimento, com a ultima resposta que ele recebeu.
create or replace function site_private.publicar_resumo_ao_fechar()
returns trigger
language plpgsql
security definer
set search_path = ''
as $t$
declare
  v_resposta text;
begin
  if new.status is not distinct from old.status or new.status <> 'closed' then
    return new;
  end if;

  -- O desfecho grava o proprio evento 'commercial_outcome' (internal) e nao precisa
  -- deste resumo: o que o cliente le ali continua sendo "Solicitacao encerrada".
  if exists (
    select 1 from site_private.quote_request_events evento
    where evento.quote_request_id = new.id
      and evento.event_type = 'commercial_outcome'
  ) then
    return new;
  end if;

  if exists (
    select 1 from site_private.quote_request_events evento
    where evento.quote_request_id = new.id
      and evento.title = 'Resumo do atendimento'
  ) then
    return new;
  end if;

  select evento.description into v_resposta
  from site_private.quote_request_events evento
  where evento.quote_request_id = new.id
    and evento.audience = 'customer'
    and evento.event_type = 'message'
    and evento.description is not null
  order by evento.created_at desc
  limit 1;

  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, description, audience)
  values (
    new.id, 'message', 'closed', 'Resumo do atendimento',
    case
      when v_resposta is null then
        'Seu pedido foi encerrado. Se quiser retomar, responda este pedido e a equipe continua o atendimento.'
      else
        'Seu pedido foi encerrado. Ultima resposta da equipe: ' || v_resposta
    end,
    'customer'
  );

  return new;
end;
$t$;

revoke all on function site_private.publicar_resumo_ao_fechar() from public;

drop trigger if exists quote_requests_resumo_ao_fechar on site_private.quote_requests;
create trigger quote_requests_resumo_ao_fechar
  after update of status on site_private.quote_requests
  for each row execute function site_private.publicar_resumo_ao_fechar();

comment on function site_private.publicar_resumo_ao_fechar() is
  'E262: quando o pedido e encerrado fora do desfecho ganho/perdido, o cliente recebe na propria linha do tempo um resumo do atendimento com a ultima resposta da equipe (titulo Resumo do atendimento, audience customer).';
