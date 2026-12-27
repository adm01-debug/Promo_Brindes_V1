-- A fila de avisos para outros sistemas cuida de si a cada rodada do despachante (5 min).
--
-- 1. Pedido ou contato removido com aviso pendente: o aviso e encerrado e perde os dados da
--    pessoa. Antes ele ficava na vez para sempre, porque a trava da fila recusa a reserva, e
--    dez deles parariam a fila inteira (o lote e de dez).
-- 2. public.eventos_cuidar() encerra o que nao pode mais sair, refaz o que falhou ao publicar e
--    diz o que precisa de gente. Sem dado de pessoa: so motivo, destino, contagem e data.
--
-- Nenhuma linha e apagada. Aditiva e reaplicavel. Depende de 20261227013000. Exclusiva do
-- projeto isolado xlzmclcjdncjfdrjxclt. Voltar: revogar o execute de eventos_cuidar; os
-- gatilhos ficam.

create or replace function site_private.lead_captado_removido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', old.id::text);
begin
  perform site_private.segurar_lead_captado(old.id, 'pedido ou contato removido');
  update public.evento_publicacao_falha f
     set dados = null
   where f.tipo = 'lead.captado' and f.ids @> v_ids and f.dados is not null;
  update public.outbox o
     set dados = o.dados - array['nome', 'empresa', 'telefone', 'email', 'cidade']
   where o.tipo = 'lead.captado' and o.ids @> v_ids;
  return null;
end;
$$;
revoke all on function site_private.lead_captado_removido() from public, anon, authenticated;
comment on function site_private.lead_captado_removido() is
  'Pedido ou contato removido: encerra o lead.captado que esperava e tira os dados da pessoa da copia.';

create or replace trigger quote_requests_lead_removido
  after delete on site_private.quote_requests
  for each row execute function site_private.lead_captado_removido();
create or replace trigger contact_requests_lead_removido
  after delete on site_private.contact_requests
  for each row execute function site_private.lead_captado_removido();

create or replace function public.eventos_cuidar()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_retidos integer := 0;
  v_republicados integer;
  v_problemas jsonb;
begin
  for r in
    select distinct (o.ids ->> 'lead_captado_id')::uuid as lead
      from public.outbox_entregas e
      join public.outbox o on o.evento_id = e.evento_id
     where o.tipo = 'lead.captado' and e.status in ('pendente', 'erro', 'enviando')
  loop
    if not site_private.lead_captado_pode_sair(r.lead) then
      perform site_private.segurar_lead_captado(r.lead, 'aviso nao pode mais sair');
      v_retidos := v_retidos + 1;
    end if;
  end loop;

  v_republicados := site_private.lead_captado_republicar(50);

  -- Esperar destino nao e problema: e o estado normal ate o outro sistema ficar pronto. Aviso
  -- encerrado de proposito (retirada, spam, apagamento) tambem nao.
  select coalesce(jsonb_agg(to_jsonb(p) order by p.motivo, p.destino), '[]'::jsonb) into v_problemas
    from (
      select 'erro_ao_publicar' as motivo, null::text as destino, count(*) as quantidade, min(f.criado_em) as mais_antiga
        from public.evento_publicacao_falha f
       where f.motivo like 'erro_ao_publicar:%' and f.republicado_em is null
      having count(*) > 0
      union all
      select case e.status when 'morto' then 'entrega_morta' else 'entrega_atrasada' end, e.destino, count(*), min(o.ocorrido_em)
        from public.outbox_entregas e
        join public.outbox o on o.evento_id = e.evento_id
        join public.evento_destinos d on d.nome = e.destino and d.ativo
       where (e.status = 'morto' or (e.status in ('pendente', 'erro', 'enviando') and o.ocorrido_em < now() - interval '1 hour' and e.tentativas > 0))
         and (o.tipo <> 'lead.captado' or site_private.lead_captado_pode_sair((o.ids ->> 'lead_captado_id')::uuid))
       group by 1, 2
    ) p;

  return jsonb_build_object('retidos', v_retidos, 'republicados', v_republicados, 'problemas', v_problemas);
end;
$$;
revoke all on function public.eventos_cuidar() from public, anon, authenticated;
grant execute on function public.eventos_cuidar() to service_role, site_api;
comment on function public.eventos_cuidar() is
  'Rodada de cuidado da fila de avisos: encerra o que nao pode mais sair, refaz o que falhou ao publicar e devolve o que precisa de gente, sem dado de pessoa.';
