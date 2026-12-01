-- MG6 + MG7 (decisões delegadas de 01/12/2026): o titular retira consentimentos e
-- corrige o telefone dos próprios pedidos pela Área do Cliente. Só banco: a tela
-- espera mockup aprovado (mudança visual) e as PRs que mexem nos mesmos arquivos.
--
-- ADITIVA, exclusiva do Supabase isolado do site xlzmclcjdncjfdrjxclt.
-- PROIBIDO aplicar no catálogo canônico doufsxqlfjyuvxuezpln.
--
-- O que entra:
--  * subject_right_requests.right_type aceita 'revoke_consent' (MG6);
--  * quote_request_events.event_type aceita 'titular_action' (evento interno). O
--    check é recriado com o conjunto COMPLETO, inclusive 'data_erased' (D10, PR do
--    apagamento): esta migration tem versão maior e não pode estreitar o conjunto;
--  * public.withdraw_my_whatsapp_consent(uuid default null): retira a cópia pelo
--    WhatsApp ("autorização específica", §8 do aviso) de um pedido ou de todos;
--  * public.withdraw_my_quote_contact_consent(uuid): retira o contato comercial
--    sobre um pedido em aberto — o pedido vai para 'closed' pela máquina de estados
--    (20260916100000:104-116). O cliente vê UM evento: 'Solicitação encerrada',
--    gerado pelo gatilho quote_requests_record_customer_event (20260909180000:87-124);
--    nenhum evento de cliente é inserido aqui (objeção MG6);
--  * public.correct_my_quote_phone(uuid, text): corrige o telefone com a mesma
--    regra de api/_lib/contracts.ts:144-153 (trim, caracteres +, dígitos, espaços,
--    ( ) . -, 10 a 24 caracteres, 10 a 15 dígitos). E-mail NÃO se corrige por aqui:
--    é a chave do vínculo com a conta e do apagamento (MG7 item 2).
--
-- Cancelamento de fila: mesmo filtro do núcleo cancel_ineligible_notification_backlog
-- (20261122060000:166-168). Entrega em 'processing' com lease ativo, ou marcada com
-- whatsapp_dispatch_started sem provider_message_id, é envio incerto: fica para a
-- reconciliação em vez de sumir como 'cancelled' (objeções MG5/MG6). Cada cancelamento
-- grava uma linha em admin_audit_log, como o núcleo faz.
--
-- Convenção das RPCs do titular (20261121110000): security definer, search_path
-- vazio, identidade pelo e-mail confirmado (current_titular_verified_email) e trilha
-- em subject_right_requests. Grant de execute só para authenticated.

-- === 1. Checks ampliados ==========================================================

alter table site_private.subject_right_requests
  drop constraint if exists subject_right_requests_right_type_check;
alter table site_private.subject_right_requests
  add constraint subject_right_requests_right_type_check
  check (right_type in ('access', 'export', 'correct', 'delete', 'revoke_consent'));

comment on table site_private.subject_right_requests is
  'Trilha do exercicio dos direitos do titular (LGPD art. 18) na Area do Cliente: access, export, correct, delete e revoke_consent. Vinculada a conta e removida pelo cascade de auth.users; o registo persistente do apagamento e o tombstone irreversivel em erased_customer_identities.';
comment on column site_private.subject_right_requests.right_type is
  'Direito exercido: access (confirmacao de tratamento), export (portabilidade), correct (correcao de perfil ou do telefone de um pedido), delete (autoexclusao) ou revoke_consent (retirada da copia por WhatsApp ou do contato comercial sobre um pedido).';

alter table site_private.quote_request_events
  drop constraint if exists quote_request_events_event_type_check;
alter table site_private.quote_request_events
  add constraint quote_request_events_event_type_check
  check (event_type in (
    'received', 'status_changed', 'message', 'proposal_published',
    'adjustment_requested', 'data_erased', 'titular_action'
  ));

-- === 2. Núcleo interno: cancela a fila de um conjunto de pedidos ====================
--
-- Interno (site_private, sem grant): as três portas públicas abaixo são security
-- definer e o chamam com o conjunto de pedidos já restrito ao titular.
-- p_whatsapp_only = true limita às cópias do cliente pelo WhatsApp (MG6 item 1);
-- false cancela tudo do pedido — confirmações ao cliente, alerta comercial e alertas
-- de ajuste do pedido (MG6 item 2: "cliente e equipe").
create or replace function site_private.cancel_titular_withdrawn_notifications(
  p_quote_ids uuid[],
  p_whatsapp_only boolean,
  p_reason text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_cancelled_ids uuid[] := array[]::uuid[];
begin
  with targets as (
    select delivery.id
    from site_private.notification_deliveries delivery
    where (
        (delivery.request_kind = 'quote' and delivery.request_id = any(p_quote_ids))
        or (not p_whatsapp_only and delivery.request_kind = 'adjustment' and delivery.request_id in (
          select adjustment.id from site_private.quote_adjustment_requests adjustment
          where adjustment.quote_request_id = any(p_quote_ids)))
      )
      and (not p_whatsapp_only or (delivery.channel = 'whatsapp' and delivery.audience = 'customer'))
      and (delivery.status in ('pending', 'failed')
        or (delivery.status = 'processing' and delivery.lease_expires_at <= now()))
      and (delivery.last_error_code is distinct from 'whatsapp_dispatch_started' or delivery.provider_message_id is not null)
    order by delivery.created_at, delivery.id
    for update of delivery skip locked
  ), cancelled as (
    update site_private.notification_deliveries delivery
    set status = 'cancelled', lease_token = null, lease_expires_at = null, updated_at = now()
    from targets
    where delivery.id = targets.id
    returning delivery.id
  )
  select coalesce(array_agg(cancelled.id), array[]::uuid[]) into v_cancelled_ids
  from cancelled;

  if cardinality(v_cancelled_ids) > 0 then
    insert into site_private.admin_audit_log (table_name, operation, row_id, performed_by, application_name)
    select 'notification_deliveries', 'UPDATE', item.id::text, 'titular ' || auth.uid()::text,
           'cancel_titular_withdrawn_notifications: ' || p_reason
    from unnest(v_cancelled_ids) as item(id);
  end if;

  return cardinality(v_cancelled_ids);
end;
$fn$;

revoke all on function site_private.cancel_titular_withdrawn_notifications(uuid[], boolean, text)
  from public, anon, authenticated, service_role, site_api;

comment on function site_private.cancel_titular_withdrawn_notifications(uuid[], boolean, text) is
  'MG6: cancela a fila dos pedidos cujo consentimento o titular retirou. Mesmo filtro do nucleo cancel_ineligible_notification_backlog: pending/failed, ou processing com lease expirado, e nunca envio incerto de WhatsApp (whatsapp_dispatch_started sem provider_message_id). Grava cada cancelamento em admin_audit_log. Interno, chamado so pelas RPCs do titular.';

-- === 3. Retirada da cópia pelo WhatsApp (MG6 item 1) ================================
create or replace function public.withdraw_my_whatsapp_consent(p_request_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_quote_ids uuid[];
  v_updated integer;
  v_cancelled integer;
begin
  -- Identidade confirmada, mesma regra das RPCs F-30 (authentication_required,
  -- verified_email_required). O vinculo do pedido e customer_user_id, nao o e-mail.
  perform site_private.current_titular_verified_email();

  select coalesce(array_agg(request.id order by request.id), array[]::uuid[]) into v_quote_ids
  from site_private.quote_requests request
  where request.customer_user_id = v_user_id
    and (p_request_id is null or request.id = p_request_id);

  if p_request_id is not null and cardinality(v_quote_ids) = 0 then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;

  update site_private.quote_requests request
  set request_metadata = jsonb_set(
        request.request_metadata,
        '{notificationPreferences}',
        case when jsonb_typeof(request.request_metadata -> 'notificationPreferences') = 'object'
          then request.request_metadata -> 'notificationPreferences'
          else '{}'::jsonb
        end || jsonb_build_object('whatsappCopy', false)
      ),
      updated_at = now()
  where request.id = any(v_quote_ids)
    and request.request_metadata #> '{notificationPreferences,whatsappCopy}' is distinct from 'false'::jsonb;
  get diagnostics v_updated = row_count;

  v_cancelled := site_private.cancel_titular_withdrawn_notifications(
    v_quote_ids, true, 'retirada da copia por WhatsApp pelo titular');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  return jsonb_build_object(
    'requests', cardinality(v_quote_ids),
    'preferencesUpdated', v_updated,
    'notificationsCancelled', v_cancelled
  );
end;
$fn$;

comment on function public.withdraw_my_whatsapp_consent(uuid) is
  'MG6: o titular retira a copia pelo WhatsApp de um pedido seu (p_request_id) ou de todos (null). Grava request_metadata.notificationPreferences.whatsappCopy = false, cancela as entregas whatsapp/customer ainda nao enviadas (sem esconder envio incerto) e registra revoke_consent na trilha. Pedido inexistente ou de outra conta: quote_request_not_found.';

-- === 4. Retirada do contato comercial sobre um pedido (MG6 item 2) ==================
create or replace function public.withdraw_my_quote_contact_consent(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  v_status text;
  v_cancelled integer;
begin
  perform site_private.current_titular_verified_email();

  select request.status into v_status
  from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;
  if v_status not in ('new', 'triaged', 'in_progress', 'quoted') then
    raise exception using errcode = 'P0001', message = 'quote_request_not_open';
  end if;

  -- O gatilho quote_requests_record_customer_event publica 'Solicitação encerrada'
  -- para o cliente; aqui entra só o registro interno.
  update site_private.quote_requests request
  set status = 'closed', updated_at = now()
  where request.id = p_request_id;

  insert into site_private.quote_request_events (quote_request_id, event_type, status, title, audience)
  values (p_request_id, 'titular_action', 'closed', 'Titular retirou o consentimento de contato', 'internal');

  v_cancelled := site_private.cancel_titular_withdrawn_notifications(
    array[p_request_id], false, 'retirada do consentimento de contato pelo titular');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  return jsonb_build_object('status', 'closed', 'notificationsCancelled', v_cancelled);
end;
$fn$;

comment on function public.withdraw_my_quote_contact_consent(uuid) is
  'MG6: o titular retira o consentimento de contato comercial sobre um pedido seu em aberto (new, triaged, in_progress ou quoted). O pedido vai para closed (o gatilho de status publica Solicitação encerrada ao cliente), entra um evento interno titular_action, a fila ainda nao enviada do pedido e dos ajustes dele e cancelada (sem esconder envio incerto) e revoke_consent vai para a trilha. Erros: quote_request_not_found, quote_request_not_open. A retencao do pedido nao muda; a eliminacao imediata continua em delete_my_data.';

-- === 5. Correção do telefone de um pedido (MG7 item 1) ==============================
create or replace function public.correct_my_quote_phone(p_request_id uuid, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid := auth.uid();
  -- Mesmo trim de String.prototype.trim() para os espaços ASCII que a regex aceita.
  v_phone text := btrim(coalesce(p_phone, ''), E' \t\n\r\f\v');
  v_digits integer;
  v_status text;
begin
  perform site_private.current_titular_verified_email();

  v_digits := length(regexp_replace(v_phone, '[^0-9]', '', 'g'));
  if char_length(v_phone) not between 10 and 24
    or v_phone !~ '^\+?[0-9[:space:]().-]+$'
    or v_digits not between 10 and 15 then
    raise exception using errcode = '22023', message = 'invalid_phone';
  end if;

  select request.status into v_status
  from site_private.quote_requests request
  where request.id = p_request_id and request.customer_user_id = v_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'quote_request_not_found';
  end if;
  if v_status not in ('new', 'triaged', 'in_progress', 'quoted') then
    raise exception using errcode = 'P0001', message = 'quote_request_not_open';
  end if;

  update site_private.quote_requests request
  set phone = v_phone, updated_at = now()
  where request.id = p_request_id;

  -- Sem o número: a trilha diz que houve correção, não guarda o dado.
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  values (p_request_id, 'titular_action', 'Telefone corrigido pelo titular', 'internal');

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'correct');

  return jsonb_build_object('updated', true, 'phone', v_phone);
end;
$fn$;

comment on function public.correct_my_quote_phone(uuid, text) is
  'MG7: o titular corrige o telefone de um pedido seu em aberto (new, triaged, in_progress ou quoted). Mesma validacao de api/_lib/contracts.ts: trim, so + digitos espacos ( ) . -, 10 a 24 caracteres e 10 a 15 digitos. Registra correct na trilha e um evento interno titular_action sem o numero. Erros: invalid_phone, quote_request_not_found, quote_request_not_open. E-mail nao se corrige por autoatendimento (vinculo e apagamento usam o e-mail).';

-- === Grants =========================================================================
revoke all on function public.withdraw_my_whatsapp_consent(uuid) from public, anon, service_role, site_api;
revoke all on function public.withdraw_my_quote_contact_consent(uuid) from public, anon, service_role, site_api;
revoke all on function public.correct_my_quote_phone(uuid, text) from public, anon, service_role, site_api;
grant execute on function public.withdraw_my_whatsapp_consent(uuid) to authenticated;
grant execute on function public.withdraw_my_quote_contact_consent(uuid) to authenticated;
grant execute on function public.correct_my_quote_phone(uuid, text) to authenticated;
