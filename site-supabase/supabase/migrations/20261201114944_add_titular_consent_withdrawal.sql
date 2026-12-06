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
-- A retirada também vale DEPOIS do cancelamento (seção 2b): as claims, a supressão e
-- o reprocessamento passam a consultar notification_consent_withdrawn, então a entrega
-- que estava em envio e falhou, ou a esgotada, não volta a sair.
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

-- === 2b. A fila confere a retirada em todo envio e reabertura =====================
--
-- Cancelar a fila no instante da retirada não basta (revisão da PR #335): a entrega que
-- estava em envio (processing com lease ativo) volta para a fila se o provedor falhar,
-- e a esgotada ('exhausted') pode ser reaberta pelo painel — a matriz de transições não
-- tem exhausted -> cancelled. Nenhuma porta de reivindicação nem o reprocessamento
-- olhavam a preferência do pedido. O predicado abaixo entra nos pontos únicos que todas
-- as portas já consultam:
--  * notification_delivery_is_claimable — filtro das 4 claims (2 de cron, 2 pontuais);
--  * suppress_notification_delivery — encerra como 'cancelled' (consent_withdrawn) o
--    que as claims recusam, para não ficar em loop;
--  * notification_delivery_is_reopenable + reprocess_notification_deliveries_core — o
--    painel mostra reopenable = false e o reprocessamento recusa com consent_withdrawn.
-- Só o envio que já estava com o provedor no instante da retirada pode sair (não há
-- como desfazê-lo); nenhuma nova tentativa depois disso é reivindicada.
--
-- Retirada do WhatsApp: whatsappCopy = false explícito, só para a cópia ao cliente pelo
-- WhatsApp (o enfileiramento já exige whatsappCopy = true, 20260912170000:25).
-- Retirada do contato: o evento interno titular_action/closed que
-- withdraw_my_quote_contact_consent grava; vale para tudo do pedido e dos ajustes dele.
create or replace function site_private.notification_consent_withdrawn(
  p_request_kind text,
  p_request_id uuid,
  p_channel text,
  p_audience text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select case p_request_kind
    when 'quote' then exists (
      select 1
      from site_private.quote_requests request
      where request.id = p_request_id
        and ((p_channel = 'whatsapp' and p_audience = 'customer'
              and request.request_metadata #> '{notificationPreferences,whatsappCopy}' = 'false'::jsonb)
          or exists (
            select 1 from site_private.quote_request_events event
            where event.quote_request_id = request.id
              and event.event_type = 'titular_action'
              and event.status = 'closed'))
    )
    when 'adjustment' then exists (
      select 1
      from site_private.quote_adjustment_requests adjustment
      join site_private.quote_request_events event on event.quote_request_id = adjustment.quote_request_id
      where adjustment.id = p_request_id
        and event.event_type = 'titular_action'
        and event.status = 'closed'
    )
    else false
  end;
$fn$;

revoke all on function site_private.notification_consent_withdrawn(text, uuid, text, text) from public, anon, authenticated;
grant execute on function site_private.notification_consent_withdrawn(text, uuid, text, text) to site_api, service_role;

comment on function site_private.notification_consent_withdrawn(text, uuid, text, text) is
  'MG6: verdadeiro quando o titular retirou o consentimento de que a entrega depende — a copia por WhatsApp ao cliente com whatsappCopy = false, ou qualquer entrega do pedido (e dos ajustes dele) cujo contato comercial foi retirado (evento titular_action com status closed). Consultado pelas claims, pela supressao e pelo reprocessamento.';

-- Mesmo corpo de 20261122050000:643-656, com a retirada valendo para as duas audiências.
create or replace function site_private.notification_delivery_is_claimable(p_delivery_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when delivery.audience = 'customer'
      then not site_private.notification_request_erased(delivery.request_kind, delivery.request_id)
       and not site_private.notification_request_suppressed(delivery.request_kind, delivery.request_id)
    else not site_private.notification_request_erased(delivery.request_kind, delivery.request_id)
  end
  and not site_private.notification_consent_withdrawn(
    delivery.request_kind, delivery.request_id, delivery.channel, delivery.audience)
  from site_private.notification_deliveries delivery
  where delivery.id = p_delivery_id;
$$;

comment on function site_private.notification_delivery_is_claimable(uuid) is
  'F-12/MG6: predicado unico consultado pelas quatro claims. Falso para destinatario suprimido (bounce/complaint), pedido apagado pela autoexclusao do titular e entrega cujo consentimento o titular retirou (notification_consent_withdrawn).';

-- Mesmo corpo de 20261122060000:863-909, com o ramo da retirada depois do apagamento.
create or replace function site_private.suppress_notification_delivery(p_delivery_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_delivery site_private.notification_deliveries%rowtype;
begin
  select * into v_delivery
  from site_private.notification_deliveries delivery
  where delivery.id = p_delivery_id
  for update;

  if not found then return false; end if;
  if v_delivery.status in ('sent', 'cancelled', 'exhausted') then return false; end if;
  if v_delivery.status = 'processing' and v_delivery.lease_expires_at > now() then return false; end if;
  -- Envio pode ter saido e o provedor nao confirmou. Cancelar aqui apagaria o
  -- marcador de reconciliacao do runbook; a duvida tem de continuar visivel.
  if v_delivery.last_error_code = 'whatsapp_dispatch_started'
    and v_delivery.provider_message_id is null then
    return false;
  end if;

  if site_private.notification_request_erased(v_delivery.request_kind, v_delivery.request_id) then
    update site_private.notification_deliveries delivery
    set status = 'cancelled', last_error_code = 'recipient_erased',
        lease_token = null, lease_expires_at = null, claimed_at = null, updated_at = now()
    where delivery.id = v_delivery.id;
    return true;
  end if;

  -- MG6: a retirada e definitiva para a entrega — 'cancelled', nao 'exhausted', para o
  -- painel nao oferecer reabertura. Trilha igual a do cancelamento feito na retirada.
  if site_private.notification_consent_withdrawn(
    v_delivery.request_kind, v_delivery.request_id, v_delivery.channel, v_delivery.audience) then
    update site_private.notification_deliveries delivery
    set status = 'cancelled', last_error_code = 'consent_withdrawn',
        lease_token = null, lease_expires_at = null, claimed_at = null, updated_at = now()
    where delivery.id = v_delivery.id;
    insert into site_private.admin_audit_log (table_name, operation, row_id, performed_by, application_name)
    values ('notification_deliveries', 'UPDATE', v_delivery.id::text, 'notification worker',
            'suppress_notification_delivery: consentimento retirado pelo titular');
    return true;
  end if;

  if v_delivery.audience = 'customer'
    and site_private.notification_request_suppressed(v_delivery.request_kind, v_delivery.request_id) then
    -- 'exhausted' (reabrivel pelo painel via reprocess_site_notification_deliveries),
    -- nao 'cancelled': 'cancelled' e terminal por omissao na matriz de transicoes e
    -- deixaria a confirmacao ao titular morta depois de um bounce temporario.
    update site_private.notification_deliveries delivery
    set status = 'exhausted', last_error_code = 'recipient_suppressed',
        lease_token = null, lease_expires_at = null, claimed_at = null, updated_at = now()
    where delivery.id = v_delivery.id;
    return true;
  end if;

  return false;
end;
$$;

comment on function site_private.suppress_notification_delivery(uuid) is
  'F-12/MG6: cancela entrega cujo destinatario esta suprimido (bounce/complaint), cujo pedido foi apagado pela autoexclusao ou cujo consentimento o titular retirou (last_error_code consent_withdrawn, com trilha em admin_audit_log). Idempotente, restrita a estado nao terminal e nunca toca o envio de WhatsApp incerto (whatsapp_dispatch_started sem provider_message_id).';

-- Mesmo corpo de 20261122060000:114-131, com a retirada.
create or replace function site_private.notification_delivery_is_reopenable(p_delivery_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select coalesce(
    site_private.notification_delivery_is_eligible(
      delivery.request_kind, delivery.request_id, delivery.created_at, policy.max_age)
    and not site_private.notification_request_erased(delivery.request_kind, delivery.request_id)
    and (delivery.audience <> 'customer'
      or not site_private.notification_request_suppressed(delivery.request_kind, delivery.request_id))
    and not site_private.notification_consent_withdrawn(
      delivery.request_kind, delivery.request_id, delivery.channel, delivery.audience),
    false)
  from site_private.notification_deliveries delivery
  cross join lateral (select policy.max_age from site_private.notification_policy() policy) as policy
  where delivery.id = p_delivery_id;
$fn$;

comment on function site_private.notification_delivery_is_reopenable(uuid) is
  'F-11/MG6: criterio unico do que o operador consegue reabrir no painel — dentro da janela, pedido existente/nao spam/nao anonimizado, supressao de bounce aplicada so a quem recebe (audience = customer) e consentimento do titular nao retirado. Sem a separacao por audiencia o alerta comercial era bloqueado pelo bounce do e-mail do cliente.';

-- Mesmo corpo de 20261122060000:1045-1133: o reprocessamento recusa a entrega cujo
-- consentimento o titular retirou e devolve o motivo consent_withdrawn em skipped.
create or replace function site_private.reprocess_notification_deliveries_core(
  p_delivery_ids uuid[],
  p_reason text,
  p_actor_label text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_policy record;
  v_ids uuid[];
  v_reason text := btrim(coalesce(p_reason, ''));
  v_actor text := left(btrim(coalesce(p_actor_label, 'notification worker')), 160);
  v_reopened_ids uuid[] := array[]::uuid[];
  v_skipped jsonb;
begin
  select array_agg(distinct item.id) into v_ids
  from unnest(coalesce(p_delivery_ids, array[]::uuid[])) as item(id);

  if v_ids is null or cardinality(v_ids) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'invalid_notification_reprocessing_input';
  end if;
  if length(v_reason) not between 3 and 200 then
    raise exception using errcode = '22023', message = 'invalid_notification_reprocessing_input';
  end if;

  select * into v_policy from site_private.notification_policy();

  -- Reabrir o que o corte de backlog cancela deixa a fila inconsistente: o painel
  -- confirma "N entregas voltaram para a fila" e o cron as cancela minutos depois.
  -- Aqui a recusa acontece antes, com o motivo devolvido em skipped.
  with candidates as (
    select delivery.id
    from site_private.notification_deliveries delivery
    where delivery.id = any(v_ids)
      and delivery.status = 'exhausted'
      and not site_private.notification_request_erased(delivery.request_kind, delivery.request_id)
      -- Supressao NAO entra aqui: docs/RUNBOOK_INCIDENTES.md manda o operador
      -- reprocessar justamente depois de resolver o bounce, e o banco encerra a
      -- supressao antes ("UPDATE ... delivery_state = 'pending', complained_at = NULL").
      -- Recusar por supressao tiraria do painel o unico caminho de recuperacao.
      and site_private.notification_delivery_is_eligible(
        delivery.request_kind, delivery.request_id, delivery.created_at, v_policy.max_age)
      -- MG6: retirada do titular nao se desfaz pelo painel.
      and not site_private.notification_consent_withdrawn(
        delivery.request_kind, delivery.request_id, delivery.channel, delivery.audience)
    for update skip locked
  ), reopened as (
    update site_private.notification_deliveries delivery
    set status = 'pending', attempts = 0, next_attempt_at = now(),
        last_error_code = null, last_error_at = null,
        lease_token = null, lease_expires_at = null, claimed_at = null,
        updated_at = now()
    from candidates
    where delivery.id = candidates.id
    returning delivery.id
  )
  select coalesce(array_agg(reopened.id), array[]::uuid[]) into v_reopened_ids
  from reopened;

  if cardinality(v_reopened_ids) > 0 then
    insert into site_private.admin_audit_log (table_name, operation, row_id, performed_by, application_name)
    select 'notification_deliveries', 'UPDATE', item.id::text, v_actor,
           'reprocess_site_notification_deliveries: ' || v_reason
    from unnest(v_reopened_ids) as item(id);
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'deliveryId', delivery.id,
    'status', delivery.status,
    'reason', case
      when delivery.status <> 'exhausted' then 'not_exhausted'
      when site_private.notification_request_erased(delivery.request_kind, delivery.request_id) then 'erased'
      when site_private.notification_consent_withdrawn(
        delivery.request_kind, delivery.request_id, delivery.channel, delivery.audience) then 'consent_withdrawn'
      when delivery.created_at < now() - v_policy.max_age then 'out_of_window'
      when not site_private.notification_delivery_is_eligible(
        delivery.request_kind, delivery.request_id, delivery.created_at, v_policy.max_age) then 'ineligible'
      else 'locked'
    end
  )), '[]'::jsonb)
  into v_skipped
  from site_private.notification_deliveries delivery
  where delivery.id = any(v_ids) and not (delivery.id = any(v_reopened_ids));

  return jsonb_build_object(
    'reopened', cardinality(v_reopened_ids),
    'reopenedIds', to_jsonb(v_reopened_ids),
    'skipped', v_skipped
  );
end;
$$;

comment on function site_private.reprocess_notification_deliveries_core(uuid[], text, text) is
  'F-11/F-12/MG6: nucleo do reprocessamento (exhausted -> pending, attempts = 0, trilha em admin_audit_log). So reabre entrega que o corte de backlog nao cancelaria e cujo consentimento o titular nao retirou; as recusas voltam em "skipped" com reason not_exhausted, erased, consent_withdrawn, out_of_window ou ineligible (spam).';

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
  'MG6: o titular retira a copia pelo WhatsApp de um pedido seu (p_request_id) ou de todos (null). Grava request_metadata.notificationPreferences.whatsappCopy = false, cancela as entregas whatsapp/customer ainda nao enviadas (sem esconder envio incerto), faz a fila recusar qualquer nova tentativa ou reabertura dessa copia (notification_consent_withdrawn) e registra revoke_consent na trilha. Pedido inexistente ou de outra conta: quote_request_not_found.';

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
  'MG6: o titular retira o consentimento de contato comercial sobre um pedido seu em aberto (new, triaged, in_progress ou quoted). O pedido vai para closed (o gatilho de status publica Solicitação encerrada ao cliente), entra um evento interno titular_action, a fila ainda nao enviada do pedido e dos ajustes dele e cancelada (sem esconder envio incerto), a fila passa a recusar nova tentativa ou reabertura dessas entregas (notification_consent_withdrawn) e revoke_consent vai para a trilha. Erros: quote_request_not_found, quote_request_not_open. A retencao do pedido nao muda; a eliminacao imediata continua em delete_my_data.';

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
