-- F-30: Direitos do titular (LGPD art. 18) na Area do Cliente.
-- Aplicar exclusivamente no Supabase isolado do site xlzmclcjdncjfdrjxclt.
-- PROIBIDO aplicar no catalogo canonico doufsxqlfjyuvxuezpln.
--
-- Escopo (docs/audits/planejado-x-implementado-20261120/02-pf-23-56-portal-lgpd-experiencia.md,
-- PF-30: "Direitos do titular (exportacao, correcao, autoexclusao, registro)").
-- RPCs autenticadas, security definer, set search_path = '': acesso aos proprios
-- dados (art. 18/I/II), correcao (art. 18/III), eliminacao (art. 18/VI) e registro
-- do exercicio. Todas exigem e-mail confirmado (mesmo criterio de
-- claim_my_quote_requests). O apagamento em si delega para public.erase_customer_data
-- (F-31), que ja anonimiza, enfileira blobs e grava tombstone permanente em
-- site_private.erased_customer_identities.

-- === Registro do exercicio do direito ===========================================
-- Mantem trilha auditavel por titular enquanto a conta existe. No caso de erasure,
-- a linha apaga por cascade junto com auth.users e o registro juridico duradouro e o
-- tombstone SHA-256 de erased_customer_identities (inerentemente irreversivel e sem
-- PII recuperavel). Mesmo padrao de hardening das demais tabelas privadas: RLS
-- ativo, force row level security, sem grant para o frontend (so service_role);
-- o frontend passa exclusivamente pelas RPCs.
create table if not exists site_private.subject_right_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  right_type text not null check (right_type in ('access', 'export', 'correction', 'erasure')),
  requested_at timestamptz not null default now()
);

create index if not exists subject_right_requests_owner_created_idx
  on site_private.subject_right_requests (user_id, requested_at desc);

alter table site_private.subject_right_requests enable row level security;
alter table site_private.subject_right_requests force row level security;
revoke all on site_private.subject_right_requests from public, anon, authenticated;
grant select, insert, update, delete on site_private.subject_right_requests to service_role;

comment on table site_private.subject_right_requests is
  'F-30: registro do exercicio de direitos do titular (acesso, exportacao, correcao, eliminacao); a linha some por cascade no erasure, quando o registro juridico passa ao tombstone SHA-256 de erased_customer_identities.';

-- === Helper interno: e-mail confirmado do titular atual ==========================
-- Espelho da extracao usada em claim_my_quote_requests (o claim cria o perfil; aqui
-- o titular pode ainda nao ter perfil, entao a fonte de verdade e auth.users).
-- Chamado apenas por security definer da propria migracao; sem grant publico,
-- mesma convencao de site_private.erase_titular_request_metadata.
create or replace function site_private.current_titular_verified_email()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'authentication_required';
  end if;
  select lower(user_record.email) into v_email
  from auth.users user_record
  where user_record.id = v_user_id and user_record.email_confirmed_at is not null;
  if v_email is null then
    raise exception using errcode = '42501', message = 'verified_email_required';
  end if;
  return v_email;
end;
$$;

revoke all on function site_private.current_titular_verified_email()
  from public, anon, authenticated, site_api;

comment on function site_private.current_titular_verified_email() is
  'F-30: devolve o e-mail em minusculas do titular autenticado somente com identidade confirmada; nao depende do perfil existir.';

-- === Direito de acesso / informacao (art. 18/I) =================================
-- Resumo divulgavel na Area do Cliente: confirma que ha tratamento e mostra o que
-- o sistema guarda sobre o titular, sem despejar payload completo. Dados em si vao
-- para export_my_data (art. 18/II, portabilidade).
create or replace function public.get_my_data_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_profile jsonb;
begin
  select jsonb_build_object(
    'verifiedEmail', profile.verified_email,
    'displayName', profile.display_name,
    'company', profile.company,
    'createdAt', profile.created_at,
    'updatedAt', profile.updated_at
  ) into v_profile
  from site_private.customer_profiles profile
  where profile.user_id = v_user_id;

  return jsonb_build_object(
    'email', v_email,
    'profile', v_profile,
    'selectionsCount', (select count(*) from site_private.customer_selections selection where selection.customer_user_id = v_user_id),
    'requestsCount', (select count(*) from site_private.quote_requests request where request.customer_user_id = v_user_id),
    'consentsCount', (select count(*) from site_private.consent_receipts receipt where receipt.quote_request_id in (select request.id from site_private.quote_requests request where request.customer_user_id = v_user_id)),
    'rightsExercised', coalesce((select jsonb_agg(jsonb_build_object('type', entry.right_type, 'requestedAt', entry.requested_at) order by entry.requested_at desc) from site_private.subject_right_requests entry where entry.user_id = v_user_id), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_my_data_access() from public, anon;
grant execute on function public.get_my_data_access() to authenticated, service_role;

comment on function public.get_my_data_access() is
  'F-30 (art. 18/I): confirma a existencia do tratamento e resume o que o sistema guarda sobre o titular, incluindo o historico de direitos ja exercidos.';

-- === Direito de portabilidade (art. 18/II): exportacao completa =================
-- JSON com tudo que identifica o titular ou foi produzido a partir dos seus dados:
-- perfil, selecoes salvas, pedidos (com itens, linha do tempo publica, propostas e
-- ajustes), consentimentos e contatos. Propostas sao metadados (sem binario); o
-- documento PDF continua via get_my_proposal_document. O e-mail em minusculas e a
-- chave de juncao porque o titular pode ter pedidos ainda nao reivindicados
-- (customer_user_id null) mas com o mesmo e-mail confirmado.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_requests jsonb;
  v_selections jsonb;
  v_contacts jsonb;
  v_consents jsonb;
begin
  select coalesce(jsonb_agg(entry order by entry.created_at desc), '[]'::jsonb) into v_requests
  from (
    select jsonb_build_object(
      'id', request.id, 'protocol', request.protocol, 'status', request.status,
      'createdAt', request.created_at, 'submittedAt', request.client_submitted_at,
      'retentionUntil', request.retention_until, 'company', request.company,
      'contactName', request.contact_name, 'email', request.email, 'phone', request.phone,
      'city', request.city, 'desiredDeadline', request.desired_deadline, 'notes', request.notes,
      'courseOfTreatment', request.request_metadata,
      'items', coalesce((select jsonb_agg(jsonb_build_object(
        'productId', item.source_product_id, 'slug', item.product_slug, 'name', item.product_name_snapshot,
        'sku', item.sku_snapshot, 'quantity', item.quantity, 'minQuantity', item.minimum_quantity_snapshot,
        'colorName', item.color_name_snapshot, 'colorHex', item.color_hex_snapshot
      ) order by item.position) from site_private.quote_items item where item.quote_request_id = request.id), '[]'::jsonb),
      'events', coalesce((select jsonb_agg(jsonb_build_object(
        'type', event.event_type, 'status', event.status, 'title', event.title,
        'description', event.description, 'createdAt', event.created_at
      ) order by event.created_at desc) from site_private.quote_request_events event where event.quote_request_id = request.id and event.audience = 'customer'), '[]'::jsonb),
      'proposals', coalesce((select jsonb_agg(jsonb_build_object(
        'version', proposal.version, 'title', proposal.title, 'validUntil', proposal.valid_until,
        'publishedAt', proposal.published_at, 'supersededAt', proposal.superseded_at
      ) order by proposal.version desc) from site_private.proposal_documents proposal where proposal.quote_request_id = request.id), '[]'::jsonb),
      'adjustments', coalesce((select jsonb_agg(jsonb_build_object(
        'message', adjustment.message, 'requestedAt', adjustment.created_at
      ) order by adjustment.created_at asc) from site_private.quote_adjustment_requests adjustment where adjustment.quote_request_id = request.id), '[]'::jsonb)
    ) as entry
    from site_private.quote_requests request
    where request.customer_user_id = v_user_id or request.email = v_email
    order by request.created_at desc
  ) entries;

  select coalesce(jsonb_agg(entry order by entry.updated_at desc), '[]'::jsonb) into v_selections
  from (
    select jsonb_build_object(
      'title', selection.title, 'productReferences', selection.product_references,
      'campaign', selection.campaign, 'version', selection.version,
      'archivedAt', selection.archived_at, 'createdAt', selection.created_at, 'updatedAt', selection.updated_at
    ) as entry
    from site_private.customer_selections selection
    where selection.customer_user_id = v_user_id
    order by selection.updated_at desc
  ) entries;

  select coalesce(jsonb_agg(entry order by entry.created_at desc), '[]'::jsonb) into v_contacts
  from (
    select jsonb_build_object(
      'id', contact.id, 'status', contact.status, 'contactName', contact.contact_name,
      'email', contact.email, 'phone', contact.phone,
      'message', contact.message, 'createdAt', contact.created_at
    ) as entry
    from site_private.contact_requests contact
    where contact.email = v_email
    order by contact.created_at desc
  ) entries;

  select coalesce(jsonb_agg(entry order by entry.server_recorded_at desc), '[]'::jsonb) into v_consents
  from (
    select jsonb_build_object(
      'purpose', receipt.purpose, 'noticeVersion', receipt.notice_version,
      'clientAcceptedAt', receipt.client_accepted_at, 'serverRecordedAt', receipt.server_recorded_at
    ) as entry
    from site_private.consent_receipts receipt
    where receipt.quote_request_id in (
      select request.id from site_private.quote_requests request
      where request.customer_user_id = v_user_id or request.email = v_email
    )
    order by receipt.server_recorded_at desc
  ) entries;

  return jsonb_build_object(
    'generatedAt', now(),
    'email', v_email,
    'profile', (select jsonb_build_object(
      'verifiedEmail', profile.verified_email, 'displayName', profile.display_name,
      'company', profile.company, 'createdAt', profile.created_at, 'updatedAt', profile.updated_at
    ) from site_private.customer_profiles profile where profile.user_id = v_user_id),
    'selections', v_selections,
    'quoteRequests', v_requests,
    'contacts', v_contacts,
    'consents', v_consents
  );
end;
$$;

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated, service_role;

comment on function public.export_my_data() is
  'F-30 (art. 18/II): exporta em JSON todos os dados pessoais e registros produzidos a partir deles (perfil, selecoes, pedidos, itens, eventos publicos, propostas, ajustes, contatos e consentimentos) para portabilidade/transparencia. Seno do e-mail: inclui pedidos ainda nao reivindicados com o mesmo e-mail confirmado.';

-- === Direito de correcao (art. 18/III) ==========================================
-- Campos editaveis do perfil (nome de exibicao e empresa) com as mesmas regras da
-- tabela (2..100 e 2..150 caracteres). Um parametro vazio significa "nao mexer";
-- null explicito apaga o valor, respeitando os CHECKs. So atualiza com mudanca real.
create or replace function public.correct_my_data(p_display_name text default null, p_company text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_name text;
  v_company text;
  v_profile site_private.customer_profiles%rowtype;
begin
  -- "" (string vazia) e null sao indistinguiveis de "nao informado" no protocolo RPC:
  -- ambos significam "nao alterar", aplicados com coalesce. A correcao atualiza para
  -- valores validos; limpar um campo e caso da exclusao, nao da correcao.
  v_name := nullif(trim(coalesce(p_display_name, '')), '');
  v_company := nullif(trim(coalesce(p_company, '')), '');

  if v_name is not null and length(v_name) not between 2 and 100 then
    raise exception using errcode = '22023', message = 'invalid_profile_fields';
  end if;
  if v_company is not null and length(v_company) not between 2 and 150 then
    raise exception using errcode = '22023', message = 'invalid_profile_fields';
  end if;
  if v_name is null and v_company is null then
    raise exception using errcode = '22023', message = 'invalid_profile_fields';
  end if;

  update site_private.customer_profiles profile set
    display_name = coalesce(v_name, profile.display_name),
    company = coalesce(v_company, profile.company),
    updated_at = now()
  where profile.user_id = v_user_id and profile.verified_email = v_email
  returning * into v_profile;

  if v_profile.user_id is null then
    -- Perfil ausente (conta confirmada mas nunca reivindicou nada): criar, como o
    -- claim faria, para o titular poder manter seus dados de contato corretos.
    insert into site_private.customer_profiles (user_id, verified_email, display_name, company)
    values (v_user_id, v_email, v_name, v_company)
    on conflict (user_id) do nothing
    returning * into v_profile;
  end if;

  insert into site_private.subject_right_requests (user_id, right_type)
  values (v_user_id, 'correction');

  return jsonb_build_object(
    'verifiedEmail', v_profile.verified_email, 'displayName', v_profile.display_name,
    'company', v_profile.company, 'updatedAt', v_profile.updated_at
  );
end;
$$;

revoke all on function public.correct_my_data(text, text) from public, anon;
grant execute on function public.correct_my_data(text, text) to authenticated, service_role;

comment on function public.correct_my_data(text, text) is
  'F-30 (art. 18/III): atualiza nome de exibicao e/ou empresa do perfil do titular; parametro vazio/null significa nao alterar. Cria o perfil se ainda nao existir (mesmo criterio de claim). Registra o exercicio.';

-- === Direito de eliminacao (art. 18/VI): autoexclusao ============================
-- Delega para public.erase_customer_data (F-31), que anonimiza tudo (incluindo texto
-- livre), cancela entregas reivindaveis, enfileira blobs, grava tombstone e remove a
-- conta. Como a funcao ja existe com grants restritos, esta RPC roda security definer
-- (o proprietario tem execute) e nao amplia nada dos grants existentes. O frontend
-- deve pedir confirmacao explicita antes de chamar.
create or replace function public.delete_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
begin
  insert into site_private.subject_right_requests (user_id, right_type)
  values (v_user_id, 'erasure');
  return public.erase_customer_data(v_email);
end;
$$;

revoke all on function public.delete_my_data() from public, anon;
grant execute on function public.delete_my_data() to authenticated, service_role;

comment on function public.delete_my_data() is
  'F-30 (art. 18/VI): autoexclusao do titular — delega para erase_customer_data (F-31) e nao retorna nada alem do relatorio da operacao, que o frontend nao deve exibir em detalhe.';