-- O pedido de orcamento e o contato do site passam a avisar o Singu, dono do cadastro
-- de clientes, pelo contrato `lead.captado@1` do kit de eventos 0.23.0.
--
-- Sem destino cadastrado nada sai: a tentativa fica em public.evento_publicacao_falha com
-- o conteudo, e public.eventos_republicar_sem_destino('lead.captado') a poe na fila quando
-- o destino existir. O e-mail de hoje para o comercial continua igual.
--
-- So vai o que o contrato pede para reconhecer a pessoa. Itens, verba, prazo, observacao e
-- mensagem livre NAO vao: o comercial le no painel do site pelo lead_captado_id.
-- `aceita_contato` fica ausente ("nao perguntado"): a copia por WhatsApp que o formulario
-- autoriza vale so para aquele atendimento.
--
-- Aditiva e reaplicavel. Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.
-- Voltar: drop trigger das quatro (publicar_lead e lead_apagado); tabelas e avisos ficam.

create or replace function site_private.lead_captado_dados(
  p_captado_em timestamptz, p_nome text, p_empresa text, p_telefone text, p_email text,
  p_cidade text, p_pagina text, p_campanha text
)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  with limpo as (
    -- so digitos com DDD; o 55 do pais sai quando sobra numero brasileiro inteiro.
    select case when d ~ '^55[0-9]{10,11}$' then substr(d, 3) else d end as telefone
    from (select regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g') as d) bruto
  )
  select jsonb_strip_nulls(jsonb_build_object(
    'captado_em', to_char(p_captado_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
    'origem_sistema', 'site',
    'canal', 'formulario',
    'nome', nullif(btrim(coalesce(p_nome, '')), ''),
    'empresa', nullif(btrim(coalesce(p_empresa, '')), ''),
    'telefone', case when length(limpo.telefone) between 10 and 15 then limpo.telefone end,
    'email', case when length(btrim(coalesce(p_email, ''))) >= 5 then lower(btrim(p_email)) end,
    'cidade', nullif(btrim(coalesce(p_cidade, '')), ''),
    -- So o primeiro pedaco do caminho: o resto pode ter codigo de link compartilhado.
    'campanha', coalesce(
      nullif(btrim(coalesce(p_campanha, '')), ''),
      substring(coalesce(p_pagina, '') from '^(?:https?://[^/?#]+)?(/[a-zA-Z0-9_-]+)')
    )
  ))
  from limpo;
$$;
revoke all on function site_private.lead_captado_dados(timestamptz, text, text, text, text, text, text, text) from public, anon, authenticated;

comment on function site_private.lead_captado_dados(timestamptz, text, text, text, text, text, text, text) is
  'Recorte do contrato lead.captado@1: so o necessario para o Singu reconhecer a pessoa.';

create or replace function site_private.publicar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_linha jsonb := to_jsonb(new);
  v_chave text := 'lead:' || new.id::text || ':captado';
begin
  if v_linha ->> 'status' = 'spam' then
    return null;
  end if;
  begin
    perform public.eventos_publicar(
      'lead.captado',
      'site',
      site_private.lead_captado_dados(
        new.created_at, new.contact_name, v_linha ->> 'company', new.phone, new.email,
        v_linha ->> 'city', new.page_url, new.request_metadata #>> '{campaign,occasion,id}'
      ),
      jsonb_build_object('lead_captado_id', new.id::text),
      v_chave,
      1
    );
  exception when others then
    -- O pedido do cliente nunca pode falhar por causa do aviso. A falha fica registrada.
    raise warning 'lead_captado_nao_publicado: %', sqlstate;
    insert into public.evento_publicacao_falha (tipo, chave_negocio, origem, motivo)
    values ('lead.captado', v_chave, 'site', 'erro_ao_publicar:' || sqlstate);
  end;
  return null;
end;
$$;
revoke all on function site_private.publicar_lead_captado() from public, anon, authenticated;

comment on function site_private.publicar_lead_captado() is
  'Publica lead.captado@1 na mesma transacao do pedido ou do contato; falha aqui nunca derruba o envio do cliente.';

create or replace trigger quote_requests_publicar_lead
  after insert on site_private.quote_requests
  for each row execute function site_private.publicar_lead_captado();
create or replace trigger contact_requests_publicar_lead
  after insert on site_private.contact_requests
  for each row execute function site_private.publicar_lead_captado();

-- Quem pede para apagar os proprios dados: a copia que ficou no aviso perde os dados da
-- pessoa junto, e o que ainda nao saiu deixa de sair. A linha do aviso continua existindo.
create or replace function site_private.anonimizar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
begin
  update public.outbox o
     set dados = o.dados - array['nome', 'empresa', 'telefone', 'email', 'cidade']
   where o.tipo = 'lead.captado' and o.ids @> v_ids;
  update public.outbox_entregas e
     set status = 'morto', ultimo_erro = 'apagado a pedido do titular', reservado_em = null
    from public.outbox o
   where o.evento_id = e.evento_id and o.tipo = 'lead.captado' and o.ids @> v_ids
     and e.status in ('pendente', 'erro');
  -- Sem conteudo a tentativa sem destino nao e republicada.
  update public.evento_publicacao_falha f
     set dados = null
   where f.tipo = 'lead.captado' and f.ids @> v_ids and f.dados is not null;
  return null;
end;
$$;
revoke all on function site_private.anonimizar_lead_captado() from public, anon, authenticated;

comment on function site_private.anonimizar_lead_captado() is
  'Direito do titular: ao anonimizar o pedido, tira nome, empresa, telefone, e-mail e cidade do aviso lead.captado.';

create or replace trigger quote_requests_lead_apagado
  after update of contact_name on site_private.quote_requests
  for each row
  when (new.contact_name = '[apagado a pedido do titular]' and old.contact_name is distinct from new.contact_name)
  execute function site_private.anonimizar_lead_captado();
create or replace trigger contact_requests_lead_apagado
  after update of contact_name on site_private.contact_requests
  for each row
  when (new.contact_name = '[apagado a pedido do titular]' and old.contact_name is distinct from new.contact_name)
  execute function site_private.anonimizar_lead_captado();

-- O site ainda nao trata nenhum aviso que chega. O kit prevê esta resposta: o que chegar fica
-- guardado com motivo 'sem_tratador' e aparece em public.evento_inbox_sem_tratador. Mesma
-- assinatura do modulo de tarefas do kit, que a substitui se um dia for adotado aqui.
create or replace function public.tarefas_processar_evento(
  p_evento_id uuid, p_tipo text, p_origem text, p_dados jsonb
)
returns jsonb
language sql
immutable
set search_path = ''
as $$ select '{"sem_tratador": true}'::jsonb $$;
revoke all on function public.tarefas_processar_evento(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.tarefas_processar_evento(uuid, text, text, jsonb) to service_role;
comment on function public.tarefas_processar_evento(uuid, text, text, jsonb) is
  'Kit promo-tarefas: o site nao trata aviso recebido; tudo o que chega fica visivel como sem tratador.';

-- O despachante do site e uma funcao da API (papel site_api), nao uma edge do Supabase.
grant execute on function public.eventos_reservar_lote(int) to site_api;
grant execute on function public.eventos_finalizar(uuid, text, boolean, text) to site_api;
grant execute on function public.eventos_segredo_destino(text) to site_api;

insert into public.contratos_produzidos (tipo, versao, dono, chave_negocio)
values ('lead.captado', 1, 'Promo_Brindes_V1', 'lead:{lead_captado_id}:captado')
on conflict (tipo) do nothing;
