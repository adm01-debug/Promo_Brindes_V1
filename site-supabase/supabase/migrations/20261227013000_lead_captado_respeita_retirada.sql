-- O aviso lead.captado so sai enquanto o pedido ou contato continua valendo.
--
-- 1. Quem retira o consentimento de contato, e o que o comercial marca como spam depois de
--    recebido, deixam de sair para outro sistema: aviso guardado, na fila, republicado e em
--    nova tentativa. Mesmo criterio que ja vale para e-mail e WhatsApp
--    (site_private.notification_consent_withdrawn, 20261201114944).
-- 2. Falha ao publicar guarda o necessario para publicar de novo e aparece em
--    public.evento_fila_motivos.
--
-- Duas camadas: o gatilho no pedido encerra o que estava para sair, e o gatilho na fila barra
-- qualquer caminho de volta (republicar, reenfileirar, reenviar janela, nova tentativa).
-- Nada e apagado: a linha do aviso fica, com o motivo. Aditiva e reaplicavel. Exclusiva do
-- projeto isolado xlzmclcjdncjfdrjxclt.
-- Voltar: retirar os dois gatilhos *_publicar_lead e desativar o destino. As travas ficam.

create or replace function site_private.lead_captado_pode_sair(p_lead uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from site_private.quote_requests request
    where request.id = p_lead
      and request.status <> 'spam'
      and request.contact_name <> '[apagado a pedido do titular]'
      and not site_private.notification_consent_withdrawn('quote', request.id, 'email', 'commercial_team')
  ) or exists (
    select 1 from site_private.contact_requests contact
    where contact.id = p_lead
      and contact.status <> 'spam'
      and contact.contact_name <> '[apagado a pedido do titular]'
  );
$$;
revoke all on function site_private.lead_captado_pode_sair(uuid) from public, anon, authenticated;
comment on function site_private.lead_captado_pode_sair(uuid) is
  'Verdadeiro enquanto o pedido ou contato existe, nao e spam, nao foi apagado pelo titular e o consentimento de contato nao foi retirado.';

-- Monta o recorte do contrato a partir do registro de agora; nulo quando nao pode sair.
create or replace function site_private.lead_captado_montar(p_lead uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select site_private.lead_captado_dados(
    lead.created_at, lead.contact_name, lead.company, lead.phone, lead.email,
    lead.city, lead.page_url, lead.request_metadata #>> '{campaign,occasion,id}'
  )
  from (
    select id, created_at, contact_name, company, phone, email, city, page_url, request_metadata
    from site_private.quote_requests where id = p_lead
    union all
    select id, created_at, contact_name, null, phone, email, null, page_url, request_metadata
    from site_private.contact_requests where id = p_lead
  ) lead
  where site_private.lead_captado_pode_sair(lead.id);
$$;
revoke all on function site_private.lead_captado_montar(uuid) from public, anon, authenticated;
comment on function site_private.lead_captado_montar(uuid) is
  'Conteudo do lead.captado@1 lido do pedido ou contato no momento; nulo quando o aviso nao pode sair.';

create or replace function site_private.publicar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
  v_chave text := 'lead:' || new.id::text || ':captado';
  v_dados jsonb;
begin
  begin
    v_dados := site_private.lead_captado_montar(new.id);
    if v_dados is null then
      return null;
    end if;
    perform public.eventos_publicar('lead.captado', 'site', v_dados, v_ids, v_chave, 1);
  exception when others then
    -- O pedido do cliente nunca pode falhar por causa do aviso. A falha fica registrada com o
    -- id do pedido, que basta para site_private.lead_captado_republicar() refazer o aviso.
    raise warning 'lead_captado_nao_publicado: %', sqlstate;
    insert into public.evento_publicacao_falha (tipo, versao, chave_negocio, origem, motivo, dados, ids)
    values ('lead.captado', 1, v_chave, 'site', 'erro_ao_publicar:' || sqlstate, v_dados, v_ids);
  end;
  return null;
end;
$$;
revoke all on function site_private.publicar_lead_captado() from public, anon, authenticated;

-- Encerra o que estava para sair. Ordem de proposito: primeiro o aviso guardado, porque uma
-- republicacao em curso o mantem travado; depois a fila, ja enxergando o que ela tiver posto.
create or replace function site_private.segurar_lead_captado(p_lead uuid, p_motivo text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', p_lead::text);
begin
  update public.evento_publicacao_falha f
     set motivo = 'retido: ' || p_motivo
   where f.tipo = 'lead.captado' and f.ids @> v_ids
     and f.republicado_em is null and f.motivo not like 'retido:%';
  update public.outbox_entregas e
     set status = 'morto',
         -- Reservado: o envio pode ter terminado no mesmo instante. Dizer isso e nao fingir.
         ultimo_erro = p_motivo || case when e.status = 'enviando' then '; envio em curso, pode ter chegado' else '' end,
         reservado_em = null
    from public.outbox o
   where o.evento_id = e.evento_id and o.tipo = 'lead.captado' and o.ids @> v_ids
     and e.status in ('pendente', 'erro', 'enviando');
end;
$$;
revoke all on function site_private.segurar_lead_captado(uuid, text) from public, anon, authenticated;
comment on function site_private.segurar_lead_captado(uuid, text) is
  'Tira o lead.captado da fila e do reenvio, guardando o motivo. Nenhuma linha e apagada.';

create or replace function site_private.lead_captado_retido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'quote_request_events' then
    perform site_private.segurar_lead_captado((to_jsonb(new) ->> 'quote_request_id')::uuid, 'consentimento de contato retirado');
  else
    perform site_private.segurar_lead_captado(new.id, 'marcado como spam');
  end if;
  return null;
end;
$$;
revoke all on function site_private.lead_captado_retido() from public, anon, authenticated;

create or replace trigger quote_request_events_segurar_lead
  after insert on site_private.quote_request_events
  for each row when (new.event_type = 'titular_action' and new.status = 'closed')
  execute function site_private.lead_captado_retido();
create or replace trigger quote_requests_segurar_lead
  after update of status on site_private.quote_requests
  for each row when (new.status = 'spam' and old.status is distinct from new.status)
  execute function site_private.lead_captado_retido();
create or replace trigger contact_requests_segurar_lead
  after update of status on site_private.contact_requests
  for each row when (new.status = 'spam' and old.status is distinct from new.status)
  execute function site_private.lead_captado_retido();

-- Apagamento do titular: alem de tirar os dados da copia, encerra tambem o envio reservado.
create or replace function site_private.anonimizar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
begin
  perform site_private.segurar_lead_captado(new.id, 'apagado a pedido do titular');
  update public.evento_publicacao_falha f
     set dados = null
   where f.tipo = 'lead.captado' and f.ids @> v_ids and f.dados is not null;
  update public.outbox o
     set dados = o.dados - array['nome', 'empresa', 'telefone', 'email', 'cidade']
   where o.tipo = 'lead.captado' and o.ids @> v_ids;
  return null;
end;
$$;
revoke all on function site_private.anonimizar_lead_captado() from public, anon, authenticated;

-- A ultima porta: nenhuma entrega de lead.captado entra na fila, volta para ela ou e reservada
-- quando o aviso nao pode sair, seja qual for a funcao que pediu.
create or replace function site_private.barrar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead text;
begin
  select o.ids ->> 'lead_captado_id' into v_lead
    from public.outbox o
   where o.evento_id = new.evento_id and o.tipo = 'lead.captado';
  if not found or site_private.lead_captado_pode_sair(v_lead::uuid) then
    return new;
  end if;
  -- Reenfileirar, reenviar e reservar: a linha fica como estava e a funcao devolve zero.
  if tg_op = 'UPDATE' and new.status in ('pendente', 'enviando') then
    return null;
  end if;
  new.status := 'morto';
  new.reservado_em := null;
  new.ultimo_erro := 'aviso nao pode mais sair';
  return new;
end;
$$;
revoke all on function site_private.barrar_lead_captado() from public, anon, authenticated;

create or replace trigger outbox_entregas_barrar_lead
  before insert or update of status on public.outbox_entregas
  for each row when (new.status in ('pendente', 'enviando', 'erro'))
  execute function site_private.barrar_lead_captado();

-- Republica o que esperava destino e o que falhou, refazendo o conteudo pelo pedido de agora.
-- Um aviso com defeito fica registrado e nao impede os outros.
create or replace function site_private.lead_captado_republicar(p_limite int default 500)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_dados jsonb;
  v_id text;
  v_n int := 0;
begin
  if p_limite is null or p_limite < 1 then
    raise exception 'limite_invalido' using errcode = '22023';
  end if;
  -- Sem destino ativo cada tentativa so criaria outra linha de falha.
  if not exists (
    select 1 from public.evento_destinos d
     where d.ativo and ('lead.captado' = any (d.tipos) or '*' = any (d.tipos))
  ) then
    return 0;
  end if;
  for r in
    select f.id, f.chave_negocio, (f.ids ->> 'lead_captado_id')::uuid as lead
      from public.evento_publicacao_falha f
     where f.tipo = 'lead.captado' and f.republicado_em is null
       and f.ids ? 'lead_captado_id'
       and (f.motivo = 'sem_destino' or f.motivo like 'erro_ao_publicar:%')
     order by f.id
     limit p_limite
       for update of f skip locked
  loop
    begin
      v_dados := site_private.lead_captado_montar(r.lead);
      if v_dados is null then
        update public.evento_publicacao_falha set motivo = 'retido: aviso nao pode mais sair' where id = r.id;
        continue;
      end if;
      v_id := public.eventos_publicar('lead.captado', 'site', v_dados,
        jsonb_build_object('lead_captado_id', r.lead::text), r.chave_negocio, 1);
      update public.evento_publicacao_falha set republicado_em = now(), evento_id = v_id::uuid where id = r.id;
      v_n := v_n + 1;
    exception when others then
      update public.evento_publicacao_falha set motivo = 'erro_ao_publicar:' || sqlstate where id = r.id;
    end;
  end loop;
  return v_n;
end;
$$;
revoke all on function site_private.lead_captado_republicar(int) from public, anon, authenticated;
grant execute on function site_private.lead_captado_republicar(int) to service_role;
comment on function site_private.lead_captado_republicar(int) is
  'Poe na fila os lead.captado que esperavam destino ou falharam ao publicar. Devolve quantos entraram.';

-- Copia da visao do kit 0.23.0 com uma linha a mais (erro_ao_publicar). Subiu a versao do kit:
-- reaplicar este trecho; lead_captado_retirada.test.sql reprova se a linha sumir.
create or replace view public.evento_fila_motivos with (security_invoker = true) as
select 'sem_destino'::text                              as motivo,
       null::text                                       as destino,
       count(*)::bigint                                 as quantidade,
       min(f.criado_em)                                 as mais_antiga
  from public.evento_publicacao_falha f
 where f.motivo = 'sem_destino' and f.republicado_em is null
 group by 1
union all
select 'erro_ao_publicar', null, count(*), min(f.criado_em)
  from public.evento_publicacao_falha f
 where f.motivo like 'erro_ao_publicar:%' and f.republicado_em is null
having count(*) > 0
union all
select 'entrega_morta', e.destino, count(*), min(e.proxima_tentativa_em)
  from public.outbox_entregas e
 where e.status = 'morto'
 group by e.destino
union all
select 'entrega_com_erro', e.destino, count(*), min(e.proxima_tentativa_em)
  from public.outbox_entregas e
 where e.status = 'erro'
 group by e.destino
union all
select 'inbox_com_erro', null, count(*), min(x.primeiro_em)
  from public.evento_inbox_erros x
 where x.resolvido_em is null
having count(*) > 0
union all
select 'sem_tratador', null, count(*), min(i.recebido_em)
  from public.evento_inbox i
 where i.processado_em is null and i.motivo = 'sem_tratador'
having count(*) > 0;
revoke all on public.evento_fila_motivos from public, anon, authenticated;
grant select on public.evento_fila_motivos to service_role;

-- O que ja estava guardado ou na fila quando esta migration entra segue a mesma regra.
do $$
declare
  r record;
begin
  for r in
    select distinct (ids ->> 'lead_captado_id')::uuid as lead
      from (
        select f.ids from public.evento_publicacao_falha f where f.tipo = 'lead.captado' and f.republicado_em is null
        union all
        select o.ids from public.outbox o where o.tipo = 'lead.captado'
      ) avisos
     where ids ? 'lead_captado_id'
  loop
    if not site_private.lead_captado_pode_sair(r.lead) then
      perform site_private.segurar_lead_captado(r.lead, 'aviso nao pode mais sair');
    end if;
  end loop;
end;
$$;
