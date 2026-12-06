-- MG9: back-office trata os pedidos de contato (fila + mudança de status).
-- Aplicar exclusivamente no Supabase isolado do site: xlzmclcjdncjfdrjxclt.
-- Nunca aplicar no banco canônico de catálogo: doufsxqlfjyuvxuezpln.
--
-- O contato entra, dispara o alerta comercial e não tinha como ser listado nem
-- tratado: a state machine de contact_requests (20260916100000:117-125) existia
-- sem RPC. Aqui entram as duas portas do operador, no mesmo padrão das de
-- orçamento (assert_site_operator, log de leitura de PII, trilha comercial).
--
-- Tudo aditivo: coluna nova nullable, NOT NULL de quote_request_id trocado por um
-- check equivalente (exatamente um dos dois alvos preenchido) e um valor a mais no
-- check de action. Nenhuma linha existente muda.

-- === 1. Trilha comercial passa a aceitar contato =================================

alter table site_private.commercial_audit_log
  add column if not exists contact_request_id uuid
    references site_private.contact_requests(id) on delete cascade;

comment on column site_private.commercial_audit_log.contact_request_id is
  'MG9: pedido de contato alvo da ação. Exatamente um entre quote_request_id e contact_request_id fica preenchido (commercial_audit_log_single_target_check).';

alter table site_private.commercial_audit_log
  alter column quote_request_id drop not null;

-- O NOT NULL de quote_request_id vira este check: toda linha continua apontando
-- para exatamente um pedido. As linhas existentes têm quote_request_id preenchido
-- e contact_request_id nulo, então a validação passa sem tocar dado.
alter table site_private.commercial_audit_log
  drop constraint if exists commercial_audit_log_single_target_check;
alter table site_private.commercial_audit_log
  add constraint commercial_audit_log_single_target_check
    check (num_nonnulls(quote_request_id, contact_request_id) = 1);

-- O check de action nasceu inline (20261122030000:70), sem nome explícito; o nome
-- gerado pelo Postgres é commercial_audit_log_action_check.
alter table site_private.commercial_audit_log
  drop constraint if exists commercial_audit_log_action_check;
alter table site_private.commercial_audit_log
  add constraint commercial_audit_log_action_check
    check (action in ('status_changed', 'adjustment_replied', 'proposal_published', 'contact_status_changed'));

-- Sem este índice, cada contato apagado pela retenção ou pelo apagamento LGPD
-- varreria a trilha inteira para aplicar o cascade.
create index if not exists commercial_audit_log_contact_created_idx
  on site_private.commercial_audit_log (contact_request_id, created_at desc)
  where contact_request_id is not null;

-- === 2. Fila paginada de contatos ===============================================

create or replace function public.list_site_contact_requests(
  p_status text default null,
  p_search text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_status text := nullif(btrim(coalesce(p_status, '')), '');
  v_rows jsonb;
  v_total integer;
begin
  if v_status is not null and v_status not in ('new', 'triaged', 'in_progress', 'closed', 'spam') then
    raise exception using errcode = '22023', message = 'invalid_status_filter';
  end if;

  select count(*) into v_total
  from site_private.contact_requests request
  where (v_status is null or request.status = v_status)
    and (
      v_search is null
      or request.id::text = v_search
      or request.contact_name ilike '%' || v_search || '%'
      or request.email ilike '%' || v_search || '%'
      or request.phone ilike '%' || v_search || '%'
    );

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', page.id,
    'status', page.status,
    'contactName', page.contact_name,
    'email', page.email,
    'phone', page.phone,
    'preferredChannel', page.preferred_channel,
    'message', page.message,
    'pageUrl', page.page_url,
    'createdAt', page.created_at
  ) order by page.created_at desc, page.id), '[]'::jsonb) into v_rows
  from (
    select
      request.id,
      request.status,
      request.contact_name,
      request.email,
      request.phone,
      request.preferred_channel,
      request.message,
      request.page_url,
      request.created_at
    from site_private.contact_requests request
    where (v_status is null or request.status = v_status)
      and (
        v_search is null
        or request.id::text = v_search
        or request.contact_name ilike '%' || v_search || '%'
        or request.email ilike '%' || v_search || '%'
        or request.phone ilike '%' || v_search || '%'
      )
    order by request.created_at desc, request.id
    limit v_limit offset v_offset
  ) page;

  -- Mesmo registro da fila de orçamentos (20261122110000:281): uma linha por chamada,
  -- actor_kind 'operador', volume de linhas e filtro sem o termo buscado.
  perform site_private.log_pii_read('contact_requests', null, jsonb_array_length(v_rows),
    concat_ws(' ', v_status, 'offset=' || v_offset::text, case when v_search is null then null else 'search' end),
    'operador');

  return jsonb_build_object(
    'operator', v_operator.display_name,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset,
    'rows', v_rows
  );
end;
$fn$;

comment on function public.list_site_contact_requests(text, text, integer, integer) is
  'MG9: fila paginada dos pedidos de contato para o back-office. Só operador ativo (42501 nos demais); limite 1..100; filtro de status validado; busca por id, nome, e-mail ou telefone. Registra a leitura de PII em pii_read_audit_log.';

revoke all on function public.list_site_contact_requests(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.list_site_contact_requests(text, text, integer, integer) to authenticated, service_role;

-- === 3. Mudança de status do contato ============================================
--
-- Modelo: update_site_quote_status vigente (20261122060000:590). Sem a regra de
-- 'quoted' (contato não tem proposta).
create or replace function public.update_site_contact_status(p_request_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_target text := nullif(btrim(coalesce(p_status, '')), '');
  v_previous text;
begin
  if p_request_id is null then
    raise exception using errcode = '22023', message = 'request_id_required';
  end if;
  if v_target is null then
    raise exception using errcode = '22023', message = 'status_required';
  end if;

  select request.status into v_previous
  from site_private.contact_requests request where request.id = p_request_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'contact_request_not_found';
  end if;

  -- O trigger BEFORE UPDATE já recusaria com 22023; antecipar devolve a transição
  -- exata para o cliente em vez de um erro genérico do trigger.
  if v_target <> v_previous and not exists (
    select 1 from site_private.status_transitions transition
    where transition.entity = 'contact_requests'
      and transition.from_status = v_previous
      and transition.to_status = v_target
  ) then
    raise exception using errcode = '22023',
      message = format('invalid_status_transition: %s -> %s', v_previous, v_target);
  end if;

  update site_private.contact_requests request
  set status = v_target
  where request.id = p_request_id and request.status = v_previous;

  if not found then
    raise exception using errcode = '40001', message = 'contact_request_changed_concurrently';
  end if;

  if v_target <> v_previous then
    insert into site_private.commercial_audit_log (actor_user_id, actor_label, action, contact_request_id, detail)
    values (auth.uid(), v_operator.display_name, 'contact_status_changed', p_request_id,
      jsonb_build_object('from', v_previous, 'to', v_target));
  end if;

  -- F-11: spam não recebe alerta comercial. O claim já cancelaria a entrega antes de
  -- enviar; cancelar aqui encerra o job no mesmo instante e deixa a trilha de quem marcou.
  if v_target = 'spam' and v_target <> v_previous then
    perform site_private.cancel_ineligible_notification_backlog(
      'contact', p_request_id, v_operator.display_name,
      'contato marcado como spam', interval '100 years');
  end if;

  return jsonb_build_object('id', p_request_id, 'previousStatus', v_previous, 'status', v_target);
end;
$fn$;

comment on function public.update_site_contact_status(uuid, text) is
  'MG9: muda o status do pedido de contato respeitando status_transitions (entity contact_requests). Update condicionado ao status lido (40001 em concorrência), trilha contact_status_changed em commercial_audit_log; ao entrar em spam, cancela o alerta comercial pendente.';

revoke all on function public.update_site_contact_status(uuid, text) from public, anon, authenticated;
grant execute on function public.update_site_contact_status(uuid, text) to authenticated, service_role;
