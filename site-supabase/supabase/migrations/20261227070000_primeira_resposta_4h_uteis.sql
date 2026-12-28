-- Primeira resposta em 4 horas uteis (D4, respondida pelo dono em 02/12/2026): o prazo so aparecia
-- no painel. Esta consulta lista os pedidos que ainda esperam a primeira resposta e nunca foram
-- lembrados; o site conta as horas uteis (shared/businessHours.ts, 8h as 18h, sem feriado
-- nacional) e lembra uma vez so por pedido nesse marco. Os marcos de 24 horas, 10 e 15 dias
-- continuam em site_quotes_without_progress (20261227040000).
--
-- So leitura, sem dado de pessoa. Reaplicavel. Depende de 20261227040000. Exclusiva do projeto
-- isolado xlzmclcjdncjfdrjxclt. Voltar: revogar o execute.

create or replace function public.site_quotes_awaiting_first_reply(p_limit integer default 50)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', espera.id, 'protocol', espera.protocol, 'since', espera.created_at
    ) order by espera.created_at), '[]'::jsonb)
  from (
    select request.id, request.protocol, request.created_at
    from site_private.quote_requests request
    where request.status in ('new', 'triaged')
      and request.contact_name <> '[apagado a pedido do titular]'
      -- Ninguem respondeu, e ninguem foi lembrado: qualquer lembrete ja cumpre este marco.
      and not exists (
        select 1 from site_private.quote_request_events event
        where event.quote_request_id = request.id
          and event.event_type in ('message', 'proposal_published', 'followup_reminder')
      )
    order by request.created_at
    limit least(greatest(coalesce(p_limit, 50), 1), 100)
  ) espera;
$$;
revoke all on function public.site_quotes_awaiting_first_reply(integer) from public, anon, authenticated;
grant execute on function public.site_quotes_awaiting_first_reply(integer) to service_role, site_api;
comment on function public.site_quotes_awaiting_first_reply(integer) is
  'Pedidos sem primeira resposta e nunca lembrados, com a hora de chegada. O site decide pelo prazo de 4 horas uteis. Sem dado de pessoa.';
