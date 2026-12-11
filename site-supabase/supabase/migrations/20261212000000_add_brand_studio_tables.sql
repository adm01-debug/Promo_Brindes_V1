-- Z-239: DDL lote ZD-07 — tabelas do estudio de marca (brand studio)
-- Autorizado em 02/12 pelo dono (docs/decisoes/2026-12-02-zd-respostas.md ZD-07).
-- Depende: PRs #353 e #357 mergeadas (apagamento do titular) OK 03/12.
-- Padrao: todas as tabelas em site_private; acesso exclusivo via RPCs SECURITY DEFINER.
-- Nao depende de nenhuma tela -- gate C nao bloqueia este DDL.
--
-- Tabelas criadas:
--   customer_brand_kits   -- kit de identidade visual (limite 5/conta)
--   customer_kits         -- kit de brindes montado (limite 20/conta)
--   customer_magazines    -- revista digital gerada (limite 20/conta)
--   customer_mockups      -- mockup salvo (limite 50/conta)
--   customer_moments      -- datas da empresa no calendario (limite 50/conta)
--   site_rate_limits      -- janelas deslizantes de uso por chave
--
-- RPCs publicas criadas:
--   check_site_rate_limit(text, interval, int) -> boolean
--   increment_magazine_open(text)
--   revoke_my_brand_kit_consent() -> jsonb  (retirada de consentimento MG6/I21)
--
-- erase_customer_data: estendida para cobrir as tabelas novas e para
--   enfileirar em storage_deletion_queue as imagens do estudio (Z-253).
-- export_my_data: reemitida incluindo os dados do estudio (Z-253).
-- storage_deletion_queue: constraint ampliada para bucket customer-brand-assets (Z-240).

-- 1. customer_brand_kits
create table site_private.customer_brand_kits (
  id            uuid        primary key default gen_random_uuid(),
  owner_id      uuid        not null references auth.users(id) on delete cascade,
  nome          text        not null check (length(nome) between 1 and 80),
  cores         jsonb       not null default '{}' check (jsonb_typeof(cores) = 'object'),
  logo_asset_id uuid        references site_private.customer_briefing_assets(id) on delete set null,
  consent_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index customer_brand_kits_owner_idx
  on site_private.customer_brand_kits (owner_id, created_at desc, id);

alter table site_private.customer_brand_kits enable row level security;
alter table site_private.customer_brand_kits force row level security;
revoke all on site_private.customer_brand_kits from public, anon, authenticated;
grant select, insert, update, delete on site_private.customer_brand_kits to service_role;

comment on table site_private.customer_brand_kits is
  'Identidade visual da empresa do titular: logotipo e cores. Limite 5/conta. '
  'Finalidade: personalizacao de revistas, mockups e kits. Retencao: ate apagamento. '
  'Base legal: consentimento (consent_at). Apagamento: erase_customer_data + cascade.';

-- 2. customer_kits
create table site_private.customer_kits (
  id         uuid        primary key default gen_random_uuid(),
  owner_id   uuid        not null references auth.users(id) on delete cascade,
  nome       text        not null check (length(nome) between 1 and 100),
  identity   jsonb       not null default '{}' check (jsonb_typeof(identity) = 'object'),
  items      jsonb       not null default '[]' check (jsonb_typeof(items) = 'array'),
  box        text        check (length(box) <= 80),
  mensagem   text        check (length(mensagem) <= 500),
  archived   boolean     not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customer_kits_owner_active_idx
  on site_private.customer_kits (owner_id, created_at desc, id)
  where not archived;
create index customer_kits_owner_archived_idx
  on site_private.customer_kits (owner_id, created_at desc)
  where archived;

alter table site_private.customer_kits enable row level security;
alter table site_private.customer_kits force row level security;
revoke all on site_private.customer_kits from public, anon, authenticated;
grant select, insert, update, delete on site_private.customer_kits to service_role;

comment on table site_private.customer_kits is
  'Kit de brindes montado pelo titular. Limite 20/conta. '
  'Retencao: ate apagamento. Apagamento: cascade.';

-- 3. customer_magazines
create table site_private.customer_magazines (
  id              uuid        primary key default gen_random_uuid(),
  owner_id        uuid        not null references auth.users(id) on delete cascade,
  nome            text        not null check (length(nome) between 1 and 100),
  modelo          text        not null check (length(modelo) between 1 and 80),
  selection_token text        check (length(selection_token) <= 160),
  branding        jsonb       not null default '{}' check (jsonb_typeof(branding) = 'object'),
  items_snapshot  jsonb       not null default '[]' check (jsonb_typeof(items_snapshot) = 'array'),
  open_count      integer     not null default 0 check (open_count >= 0),
  archived        boolean     not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index customer_magazines_owner_active_idx
  on site_private.customer_magazines (owner_id, created_at desc, id)
  where not archived;
create index customer_magazines_token_idx
  on site_private.customer_magazines (selection_token)
  where selection_token is not null;

alter table site_private.customer_magazines enable row level security;
alter table site_private.customer_magazines force row level security;
revoke all on site_private.customer_magazines from public, anon, authenticated;
grant select, insert, update, delete on site_private.customer_magazines to service_role;

comment on table site_private.customer_magazines is
  'Revista digital gerada pelo titular. Limite 20/conta. '
  'open_count incrementado via RPC increment_magazine_open. '
  'Retencao: ate apagamento. Apagamento: cascade.';

-- 4. customer_mockups
create table site_private.customer_mockups (
  id             uuid        primary key default gen_random_uuid(),
  owner_id       uuid        not null references auth.users(id) on delete cascade,
  sku            text        not null check (length(sku) between 1 and 80),
  area           jsonb       not null default '{}' check (jsonb_typeof(area) = 'object'),
  logo_asset_id  uuid        references site_private.customer_briefing_assets(id) on delete set null,
  image_asset_id uuid        references site_private.customer_briefing_assets(id) on delete set null,
  created_at     timestamptz not null default now()
);

create index customer_mockups_owner_idx
  on site_private.customer_mockups (owner_id, created_at desc, id);
create index customer_mockups_sku_idx
  on site_private.customer_mockups (sku);

alter table site_private.customer_mockups enable row level security;
alter table site_private.customer_mockups force row level security;
revoke all on site_private.customer_mockups from public, anon, authenticated;
grant select, insert, update, delete on site_private.customer_mockups to service_role;

comment on table site_private.customer_mockups is
  'Mockup "ver com minha marca" salvo. Limite 50/conta. '
  'Produto fora de linha: imagem mantida, SKU indisponivel na tela. '
  'Retencao: ate apagamento. Apagamento: cascade.';

-- 5. site_rate_limits
create table site_private.site_rate_limits (
  key          text        primary key check (length(key) between 1 and 200),
  window_start timestamptz not null default now(),
  used         integer     not null default 0 check (used >= 0),
  updated_at   timestamptz not null default now()
);

create index site_rate_limits_window_idx
  on site_private.site_rate_limits (window_start)
  where used > 0;

alter table site_private.site_rate_limits enable row level security;
alter table site_private.site_rate_limits force row level security;
revoke all on site_private.site_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on site_private.site_rate_limits to service_role;

comment on table site_private.site_rate_limits is
  'Contadores de uso por chave e janela deslizante. '
  'Chave = feature:user_id ou feature:global. Sem dados pessoais. '
  'Portada de check_edge_rate_limit do Promo Gifts V4.';

-- 6. customer_moments
create table site_private.customer_moments (
  id         uuid        primary key default gen_random_uuid(),
  owner_id   uuid        not null references auth.users(id) on delete cascade,
  titulo     text        not null check (length(titulo) between 1 and 100),
  data       date        not null,
  remind_at  timestamptz,
  origem     text        check (length(origem) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index customer_moments_owner_date_idx
  on site_private.customer_moments (owner_id, data asc, id);

alter table site_private.customer_moments enable row level security;
alter table site_private.customer_moments force row level security;
revoke all on site_private.customer_moments from public, anon, authenticated;
grant select, insert, update, delete on site_private.customer_moments to service_role;

comment on table site_private.customer_moments is
  'Datas da empresa salvas pelo titular. Limite 50/conta. '
  'Lembrete (remind_at) so com consentimento (D7). Retencao: ate apagamento.';

-- 7. Ampliar constraint do storage_deletion_queue para brand assets (Z-240)
alter table site_private.storage_deletion_queue drop constraint if exists storage_deletion_queue_bucket_check;
alter table site_private.storage_deletion_queue add constraint storage_deletion_queue_bucket_check
  check (bucket in ('customer-briefing-assets', 'customer-proposals', 'customer-brand-assets'));

-- 8. RPC check_site_rate_limit
-- Verifica e incrementa o contador para a chave informada dentro da janela.
-- TRUE: uso dentro do limite (incrementado). FALSE: limite atingido (nao incrementado).
-- Portada de supabase/functions/rate-limit-check/index.ts + check_edge_rate_limit do V4.
create or replace function public.check_site_rate_limit(
  p_key    text,
  p_window interval,
  p_limit  integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now        timestamptz := now();
  v_window_sec numeric     := extract(epoch from p_window);
  v_new_used   integer;
begin
  if length(coalesce(p_key, '')) not between 1 and 200 then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_key';
  end if;
  if p_limit < 1 or v_window_sec < 1 then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_params';
  end if;

  insert into site_private.site_rate_limits (key, window_start, used, updated_at)
  values (p_key, v_now, 1, v_now)
  on conflict (key) do update
    set
      window_start = case
        when v_now - site_private.site_rate_limits.window_start
             >= make_interval(secs => v_window_sec)
        then v_now
        else site_private.site_rate_limits.window_start
      end,
      used = case
        when v_now - site_private.site_rate_limits.window_start
             >= make_interval(secs => v_window_sec)
        then 1
        else site_private.site_rate_limits.used + 1
      end,
      updated_at = v_now
    where
      v_now - site_private.site_rate_limits.window_start
        >= make_interval(secs => v_window_sec)
      or site_private.site_rate_limits.used < p_limit
  returning used into v_new_used;

  if v_new_used is null then
    return false;
  end if;

  return v_new_used <= p_limit;
end;
$$;

revoke all on function public.check_site_rate_limit(text, interval, integer) from public, anon, authenticated;
grant execute on function public.check_site_rate_limit(text, interval, integer) to service_role, site_api;

comment on function public.check_site_rate_limit(text, interval, integer) is
  'Verifica e incrementa uso para p_key em p_window. '
  'TRUE = dentro do limite; FALSE = limite atingido. '
  'Uso: api/_lib/rateLimit.ts. Portada de check_edge_rate_limit V4.';

-- 9. RPC increment_magazine_open
create or replace function public.increment_magazine_open(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if length(coalesce(p_token, '')) not between 10 and 160 then
    raise exception using errcode = '22023', message = 'invalid_magazine_token';
  end if;

  update site_private.customer_magazines
  set open_count = open_count + 1,
      updated_at = now()
  where selection_token = p_token
    and not archived;
end;
$$;

revoke all on function public.increment_magazine_open(text) from public, anon, authenticated;
grant execute on function public.increment_magazine_open(text) to service_role, site_api, anon, authenticated;

comment on function public.increment_magazine_open(text) is
  'Incrementa open_count na revista via selection_token. '
  'Sem JWT; chamada por api/shared-selections.ts.';

-- 10a. Cancelamento em lote no apagamento (Z-239)
-- Avaliado criar aqui uma funcao dedicada que recebesse arrays de ids. Ela ficaria sem
-- chamador: erase_customer_data ja cancela orcamento, contato e ajuste pelo nucleo
-- cancel_ineligible_notification_backlog, que preserva os guardas de envio incerto
-- (last_error_code/whatsapp_dispatch_started e notification_delivery_is_eligible) e
-- grava a trilha. Uma funcao em lote que ignorasse esses guardas poderia cancelar uma
-- entrega com envio ja iniciado. Portanto nada de funcao nova aqui: quem apaga continua
-- chamando o nucleo, e a assinatura por pedido (text, uuid, text, text, interval) segue
-- unica -- o teste function_catalog_hygiene proibe sobrecarga de nome.

-- 10b. Estender erase_customer_data para cobrir tabelas do estudio (Z-239)
-- Recria a funcao incluindo delete das 5 tabelas novas e limpeza de rate limits.
-- Fonte base: 20261202140000_erasure_quote_backlog_via_core.sql.
create or replace function public.erase_customer_data(p_email text, p_user_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := site_private.normalize_email(p_email);
  v_email_hash text;
  v_quote_ids uuid[];
  v_user_ids uuid[];
  v_erased_ids uuid[];
  v_contact_ids uuid[];
  v_adjustment_ids uuid[];
  v_target_id uuid;
  v_storage_paths jsonb;
  v_quotes integer := 0;
  v_contacts integer := 0;
  v_profiles integer := 0;
  v_documents integer := 0;
  v_users integer := 0;
  v_kit_names integer := 0;
  v_notifications integer := 0;
  v_events integer := 0;
  v_studio_rows integer := 0;
begin
  if length(v_email) not between 5 and 160 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception using errcode = '22023', message = 'invalid_erasure_email';
  end if;
  v_email_hash := encode(sha256(convert_to(v_email, 'UTF8')), 'hex');

  select coalesce(array_agg(distinct candidate.user_id), '{}'::uuid[]) into v_user_ids
  from (
    select profile.user_id from site_private.customer_profiles profile where profile.verified_email = v_email
    union
    select user_record.id from auth.users user_record where lower(user_record.email) = v_email
  ) candidate
  where p_user_id is null or candidate.user_id = p_user_id;
  select coalesce(array_agg(id), '{}'::uuid[]) into v_quote_ids
  from site_private.quote_requests
  where customer_user_id = any(v_user_ids)
     or (email = v_email and (p_user_id is null or customer_user_id is null));

  -- Capturado antes do delete de auth.users: o cascade de requested_by
  -- (20260910130000:8) apaga os ajustes do titular, e as entregas deles ficariam
  -- na fila até o próximo claim.
  select coalesce(array_agg(adjustment.id), '{}'::uuid[]) into v_adjustment_ids
  from site_private.quote_adjustment_requests adjustment
  where adjustment.quote_request_id = any(v_quote_ids)
     or adjustment.requested_by = any(v_user_ids);

  select coalesce(jsonb_agg(jsonb_build_object('bucket', document.storage_bucket, 'path', document.storage_path)), '[]'::jsonb)
  into v_storage_paths from site_private.proposal_documents document
  where document.quote_request_id = any(v_quote_ids);

  insert into site_private.storage_deletion_queue (bucket, object_path)
  select document.storage_bucket, document.storage_path
  from site_private.proposal_documents document
  where document.quote_request_id = any(v_quote_ids)
  on conflict (bucket, object_path) do update
    set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at);

  delete from site_private.proposal_documents where quote_request_id = any(v_quote_ids);
  get diagnostics v_documents = row_count;
  update site_private.quote_adjustment_requests
    set message = '[apagado a pedido do titular]', updated_at = now()
    where requested_by = any(v_user_ids);

  with erased as (
    update site_private.quote_requests request set
      contact_name = '[apagado a pedido do titular]', company = '[apagado a pedido do titular]',
      email = 'titular-' || left(md5(request.id::text), 16) || '@erased.invalid',
      phone = '00000000000', city = null, notes = null, customer_user_id = null,
      request_metadata = site_private.erase_titular_request_metadata(request.request_metadata),
      updated_at = now()
    where request.id = any(v_quote_ids) and request.contact_name <> '[apagado a pedido do titular]'
    returning request.id
  )
  select coalesce(array_agg(erased.id), '{}'::uuid[]) into v_erased_ids from erased;
  v_quotes := cardinality(v_erased_ids);

  -- D10: um evento interno por pedido anonimizado nesta chamada.
  insert into site_private.quote_request_events (quote_request_id, event_type, title, audience)
  select id, 'data_erased', 'Dados pessoais apagados a pedido do titular', 'internal'
  from unnest(v_erased_ids) id;

  update site_private.quote_items item set
    kit_name_snapshot = '[apagado a pedido do titular]'
  where item.quote_request_id = any(v_quote_ids)
    and item.kit_name_snapshot is not null
    and item.kit_name_snapshot <> '[apagado a pedido do titular]';
  get diagnostics v_kit_names = row_count;

  -- F-05: o texto que a equipe escreveu ao cliente pode citar nome, empresa ou
  -- qualquer dado que o titular informou. Sem esta linha a mensagem sobreviveria
  -- ao apagamento e continuaria sendo servida por get_my_quote_request.
  update site_private.quote_request_events event set
    description = '[apagado a pedido do titular]'
  where event.quote_request_id = any(v_quote_ids)
    and event.event_type = 'message'
    and event.audience = 'customer'
    and event.description is not null
    and event.description <> '[apagado a pedido do titular]';
  get diagnostics v_events = row_count;

  -- MG5: a mesma resposta guardada na trilha comercial (20261122070000:87-89).
  update site_private.commercial_audit_log log set
    detail = log.detail || jsonb_build_object('response', '[apagado a pedido do titular]')
  where log.quote_request_id = any(v_quote_ids)
    and log.detail ? 'response';

  with erased as (
    update site_private.contact_requests request set
      contact_name = '[apagado a pedido do titular]',
      email = 'titular-' || left(md5(request.id::text), 16) || '@erased.invalid',
      phone = null, message = '[apagado a pedido do titular]', updated_at = now()
    where request.email = v_email and request.contact_name <> '[apagado a pedido do titular]'
    returning request.id
  )
  select coalesce(array_agg(erased.id), '{}'::uuid[]) into v_contact_ids from erased;
  v_contacts := cardinality(v_contact_ids);
  update site_private.customer_profiles profile set
    display_name = null, company = null,
    verified_email = 'titular-' || left(md5(profile.user_id::text), 16) || '@erased.invalid', updated_at = now()
  where profile.user_id = any(v_user_ids)
    and profile.verified_email !~ '^titular-[0-9a-f]{16}@erased\.invalid$';
  get diagnostics v_profiles = row_count;

  -- Z-253: os logos e as fotos do estudio moram no bucket customer-briefing-assets.
  -- Apagar a conta derruba as linhas por cascade, mas o objeto no Storage fica; sem
  -- esta coleta o arquivo do cliente sobrevive ao apagamento.
  with studio_assets as (
    select asset.storage_bucket as bucket, asset.storage_path as path
    from site_private.customer_briefing_assets asset
    where asset.customer_user_id = any(v_user_ids)
      and (
        exists (
          select 1 from site_private.customer_brand_kits kit
          where kit.owner_id = any(v_user_ids) and kit.logo_asset_id = asset.id
        )
        or exists (
          select 1 from site_private.customer_mockups mockup
          where mockup.owner_id = any(v_user_ids)
            and (mockup.logo_asset_id = asset.id or mockup.image_asset_id = asset.id)
        )
      )
  ), queued as (
    insert into site_private.storage_deletion_queue (bucket, object_path)
    select bucket, path from studio_assets
    on conflict (bucket, object_path) do update
      set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at)
    returning bucket, object_path
  )
  select coalesce(v_storage_paths, '[]'::jsonb) || coalesce(
    jsonb_agg(jsonb_build_object('bucket', bucket, 'path', object_path)), '[]'::jsonb)
  into v_storage_paths
  from queued;

  -- Z-239: apaga os dados do estudio de marca antes de remover a conta (o
  -- delete de auth.users derrubaria os registros por cascade e a contagem
  -- ficaria zerada). O rate limit por titular tambem sai para nao deixar chave
  -- orfa bloqueando um novo cadastro com o mesmo e-mail.
  delete from site_private.site_rate_limits
  where exists (
    select 1 from unnest(v_user_ids) as owner(uid)
    where site_private.site_rate_limits.key like '%:' || owner.uid::text
  );

  with studio as (
    delete from site_private.customer_moments where owner_id = any(v_user_ids) returning 1
  ) select count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_magazines where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_kits where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_mockups where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;
  with studio as (
    delete from site_private.customer_brand_kits where owner_id = any(v_user_ids) returning 1
  ) select v_studio_rows + count(*) into v_studio_rows from studio;

  -- MG5: limpeza imediata da fila de orçamento, de contato e de ajuste, depois
  -- da anonimização (é ela que torna as entregas inelegíveis), sempre pelo
  -- núcleo existente — nunca por UPDATE próprio.
  foreach v_target_id in array v_quote_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'quote', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;
  foreach v_target_id in array v_contact_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'contact', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;
  foreach v_target_id in array v_adjustment_ids loop
    v_notifications := v_notifications + coalesce((site_private.cancel_ineligible_notification_backlog(
      'adjustment', v_target_id, 'erase_customer_data', 'apagamento a pedido do titular', interval '100 years'
    ) ->> 'cancelled')::integer, 0);
  end loop;

  insert into site_private.erased_customer_identities (email_sha256, auth_users_deleted)
  values (v_email_hash, cardinality(v_user_ids))
  on conflict (email_sha256) do update set erased_at = now(),
    auth_users_deleted = greatest(site_private.erased_customer_identities.auth_users_deleted, excluded.auth_users_deleted);
  delete from auth.users where id = any(v_user_ids);
  get diagnostics v_users = row_count;

  return jsonb_build_object(
    'quotesAnonymized', v_quotes, 'contactsAnonymized', v_contacts,
    'profilesAnonymized', v_profiles, 'proposalDocumentsDeleted', v_documents,
    'authUsersDeleted', v_users, 'storagePathsQueued', jsonb_array_length(v_storage_paths),
    'kitNamesAnonymized', v_kit_names, 'notificationsCancelled', v_notifications,
    'messagesAnonymized', v_events,
    'storagePathsToRemove', v_storage_paths,
    'studioRowsDeleted', v_studio_rows
  );
end;
$$;

revoke all on function public.erase_customer_data(text, uuid) from public, anon, authenticated, site_api;
grant execute on function public.erase_customer_data(text, uuid) to service_role;

comment on function public.erase_customer_data(text, uuid) is
  'Apagamento idempotente (F-31, F-30, F-05, MG5, D10) — desde 20261212 (Z-239) tambem apaga customer_brand_kits, customer_kits, customer_magazines, customer_mockups, customer_moments e site_rate_limits, devolvendo studioRowsDeleted:  anonimiza registros e texto livre do titular — inclusive as mensagens que a equipe escreveu na linha do tempo e a resposta guardada em commercial_audit_log.detail.response —, faz a limpeza imediata da fila de orcamento, de contato e de ajuste pelo nucleo cancel_ineligible_notification_backlog (com os guardas de envio incerto e trilha em admin_audit_log), registra um evento interno data_erased por pedido anonimizado na chamada, enfileira blobs, registra tombstone SHA-256 e remove Auth por cascade. Com p_user_id restringe ao auth.uid() do chamador (autoexclusao F-30); sem ele (service_role administrativo) reune todas as contas do e-mail.';

-- 11. Exportacao do titular inclui o estudio (Z-253)
-- A exportacao nasceu antes das tabelas do estudio; sem isto o botao "Baixar meus
-- dados" entrega tudo menos os kits, a marca, as revistas, os mockups e as datas.
-- Reemite a funcao vigente (20261129110000) com o bloco brandStudio e os novos
-- registros de leitura de PII. Grants e comentario da funcao sao preservados.
create or replace function public.export_my_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text := site_private.current_titular_verified_email();
  v_display_name text;
  v_company text;
  v_quotes jsonb;
  v_selections jsonb;
  v_favorites jsonb;
  v_contacts jsonb;
  v_adjustments jsonb;
  v_rights jsonb;
  v_brand_kits jsonb;
  v_kits jsonb;
  v_magazines jsonb;
  v_mockups jsonb;
  v_moments jsonb;
begin
  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'export');

  select profile.display_name, profile.company
    into v_display_name, v_company
  from site_private.customer_profiles profile
  where profile.user_id = v_user_id;

  select coalesce(jsonb_agg(payload order by created_at desc), '[]'::jsonb) into v_quotes
  from (
    select request.created_at, jsonb_build_object(
      'id', request.id, 'protocol', request.protocol,
      'status', request.status, 'createdAt', request.created_at,
      'submittedAt', request.client_submitted_at, 'company', request.company,
      'contactName', request.contact_name, 'email', request.email, 'phone', request.phone,
      'city', request.city, 'desiredDeadline', request.desired_deadline, 'notes', request.notes,
      'retentionUntil', request.retention_until,
      'campaign', request.request_metadata -> 'campaign',
      'briefing', request.request_metadata -> 'briefing',
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'key', item.item_key, 'productId', item.source_product_id, 'slug', item.product_slug,
          'name', item.product_name_snapshot, 'sku', item.sku_snapshot,
          'imageUrl', item.image_url_snapshot, 'quantity', item.quantity,
          'minQuantity', item.minimum_quantity_snapshot, 'variantId', item.variant_id_snapshot,
          'colorName', item.color_name_snapshot, 'colorHex', item.color_hex_snapshot,
          'decisionGroup', item.decision_group_snapshot, 'kitGroupId', item.kit_group_id,
          'kitName', item.kit_name_snapshot, 'kitQuantity', item.kit_quantity_snapshot,
          'unitsPerKit', item.units_per_kit_snapshot
        ) order by item.position)
        from site_private.quote_items item
        where item.quote_request_id = request.id
      ), '[]'::jsonb),
      'events', coalesce((
        select jsonb_agg(jsonb_build_object(
          'type', event.event_type, 'status', event.status, 'title', event.title,
          -- O texto da mensagem e dado pessoal vinculado ao titular (F-05): o
          -- botao "Baixar meus dados" precisa entregar o que a linha do tempo
          -- mostra, nao so o titulo generico. Eventos internos continuam fora
          -- pelo filtro de audiencia abaixo.
          'description', event.description,
          'createdAt', event.created_at
        ) order by event.created_at desc)
        from site_private.quote_request_events event
        where event.quote_request_id = request.id and event.audience = 'customer'
      ), '[]'::jsonb),
      'proposals', coalesce((
        select jsonb_agg(jsonb_build_object(
          'version', proposal.version, 'title', proposal.title,
          'validUntil', proposal.valid_until, 'publishedAt', proposal.published_at,
          'isCurrent', proposal.superseded_at is null
        ) order by proposal.version desc)
        from site_private.proposal_documents proposal
        where proposal.quote_request_id = request.id and proposal.published_at is not null
      ), '[]'::jsonb)
    ) as payload
    from site_private.quote_requests request
    where request.customer_user_id = v_user_id and request.status <> 'spam'
  ) quote_payload;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', selection.id, 'title', selection.title, 'references', selection.product_references,
      'campaign', selection.campaign, 'version', selection.version,
      'archivedAt', selection.archived_at, 'createdAt', selection.created_at,
      'updatedAt', selection.updated_at
    ) order by selection.updated_at desc), '[]'::jsonb)
  into v_selections
  from site_private.customer_selections selection
  where selection.customer_user_id = v_user_id;

  select coalesce(jsonb_agg(occasion_id), '[]'::jsonb)
  into v_favorites
  from site_private.customer_occasion_favorites favorite
  where favorite.customer_user_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', contact.id, 'clientRequestId', contact.client_request_id,
      'name', contact.contact_name, 'email', contact.email, 'phone', contact.phone,
      'message', contact.message, 'pageUrl', contact.page_url, 'source', contact.source
    ) order by contact.created_at desc), '[]'::jsonb)
  into v_contacts
  from site_private.contact_requests contact
  where contact.email = v_email and contact.status <> 'spam';

  select coalesce(jsonb_agg(jsonb_build_object(
      'requestId', adjustment.quote_request_id, 'clientRequestId', adjustment.client_request_id,
      'message', adjustment.message, 'createdAt', adjustment.created_at, 'status', adjustment.status
    ) order by adjustment.created_at desc), '[]'::jsonb)
  into v_adjustments
  from site_private.quote_adjustment_requests adjustment
  where adjustment.requested_by = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'rightType', right_request.right_type, 'requestedAt', right_request.requested_at
    ) order by right_request.requested_at desc), '[]'::jsonb)
  into v_rights
  from site_private.subject_right_requests right_request
  where right_request.subject_user_id = v_user_id;

  -- Z-253: o que o titular guardou no estudio tambem e dado dele.
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', kit.id, 'nome', kit.nome, 'cores', kit.cores,
      'logoAssetId', kit.logo_asset_id, 'consentAt', kit.consent_at,
      'createdAt', kit.created_at, 'updatedAt', kit.updated_at
    ) order by kit.created_at desc), '[]'::jsonb)
  into v_brand_kits
  from site_private.customer_brand_kits kit
  where kit.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', kit.id, 'nome', kit.nome, 'identity', kit.identity, 'items', kit.items,
      'box', kit.box, 'mensagem', kit.mensagem, 'archived', kit.archived,
      'createdAt', kit.created_at, 'updatedAt', kit.updated_at
    ) order by kit.created_at desc), '[]'::jsonb)
  into v_kits
  from site_private.customer_kits kit
  where kit.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', magazine.id, 'nome', magazine.nome, 'modelo', magazine.modelo,
      'branding', magazine.branding, 'itemsSnapshot', magazine.items_snapshot,
      'openCount', magazine.open_count, 'archived', magazine.archived,
      'createdAt', magazine.created_at, 'updatedAt', magazine.updated_at
    ) order by magazine.created_at desc), '[]'::jsonb)
  into v_magazines
  from site_private.customer_magazines magazine
  where magazine.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', mockup.id, 'sku', mockup.sku, 'area', mockup.area,
      'logoAssetId', mockup.logo_asset_id, 'imageAssetId', mockup.image_asset_id,
      'createdAt', mockup.created_at
    ) order by mockup.created_at desc), '[]'::jsonb)
  into v_mockups
  from site_private.customer_mockups mockup
  where mockup.owner_id = v_user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', moment.id, 'titulo', moment.titulo, 'data', moment.data,
      'remindAt', moment.remind_at, 'origem', moment.origem,
      'createdAt', moment.created_at, 'updatedAt', moment.updated_at
    ) order by moment.data asc), '[]'::jsonb)
  into v_moments
  from site_private.customer_moments moment
  where moment.owner_id = v_user_id;

  perform site_private.log_pii_read('quote_requests', v_user_id, jsonb_array_length(v_quotes));
  perform site_private.log_pii_read('contact_requests', v_user_id, jsonb_array_length(v_contacts));
  perform site_private.log_pii_read('subject_right_requests', v_user_id, jsonb_array_length(v_rights));
  perform site_private.log_pii_read('customer_kits', v_user_id, jsonb_array_length(v_kits));
  perform site_private.log_pii_read('customer_brand_kits', v_user_id, jsonb_array_length(v_brand_kits));

  return jsonb_build_object(
    'exportedAt', now(), 'email', v_email,
    'profile', jsonb_build_object('displayName', v_display_name, 'company', v_company),
    'quotes', v_quotes, 'selections', v_selections, 'favorites', v_favorites,
    'contacts', v_contacts, 'adjustments', v_adjustments, 'rights', v_rights,
    'brandStudio', jsonb_build_object(
      'brandKits', v_brand_kits, 'kits', v_kits, 'magazines', v_magazines,
      'mockups', v_mockups, 'moments', v_moments
    )
  );
end;
$$;

-- 12. Retirada de consentimento do estudio (Z-253, MG6/I21)
-- O consentimento registrado em customer_brand_kits.consent_at autoriza guardar a marca
-- do cliente. Retirado, nao faz sentido continuar guardando o logo nem os mockups que o
-- usam: some tudo do titular e os objetos vao para a fila de apagamento do Storage.
create or replace function public.revoke_my_brand_kit_consent()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_brand_kits integer;
  v_mockups integer;
  v_storage_queued integer;
begin
  perform site_private.current_titular_verified_email();

  insert into site_private.subject_right_requests (subject_user_id, right_type)
  values (v_user_id, 'revoke_consent');

  with studio_assets as (
    select asset.storage_bucket as bucket, asset.storage_path as path
    from site_private.customer_briefing_assets asset
    where asset.customer_user_id = v_user_id
      and (
        exists (
          select 1 from site_private.customer_brand_kits kit
          where kit.owner_id = v_user_id and kit.logo_asset_id = asset.id
        )
        or exists (
          select 1 from site_private.customer_mockups mockup
          where mockup.owner_id = v_user_id
            and (mockup.logo_asset_id = asset.id or mockup.image_asset_id = asset.id)
        )
      )
  ), queued as (
    insert into site_private.storage_deletion_queue (bucket, object_path)
    select bucket, path from studio_assets
    on conflict (bucket, object_path) do update
      set queued_at = least(site_private.storage_deletion_queue.queued_at, excluded.queued_at)
    returning 1
  )
  select count(*) into v_storage_queued from queued;

  with removed as (
    delete from site_private.customer_mockups where owner_id = v_user_id returning 1
  ) select count(*) into v_mockups from removed;

  with removed as (
    delete from site_private.customer_brand_kits where owner_id = v_user_id returning 1
  ) select count(*) into v_brand_kits from removed;

  return jsonb_build_object(
    'brandKitsDeleted', v_brand_kits,
    'mockupsDeleted', v_mockups,
    'storagePathsQueued', v_storage_queued
  );
end;
$$;

revoke all on function public.revoke_my_brand_kit_consent() from public, anon;
grant execute on function public.revoke_my_brand_kit_consent() to authenticated, service_role;

comment on function public.revoke_my_brand_kit_consent() is
  'Retirada de consentimento do estudio (Z-253, MG6/I21): apaga a marca e os mockups do titular, '
  'enfileira logo e fotos na storage_deletion_queue e registra revoke_consent em subject_right_requests. '
  'Identidade pelo e-mail confirmado, como as demais RPCs do titular (20261121110000).';
