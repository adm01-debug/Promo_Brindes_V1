-- Pedido de apagamento passa a BLOQUEAR: nada se perde, e os dados saem de uso.
-- Decisao do dono de 27/12/2026, provisoria ate o juridico responder.
--
-- 1. site_private.customer_data_vault: cada linha que o pedido muda ou exclui e guardada
--    inteira antes, com protocolo e data. Ninguem le por API nem pelo painel. Quem administra
--    abre por site_private.open_customer_vault, que exige nome e motivo e registra a abertura.
--    LIMITE: papeis administrativos com leitura geral (postgres, supabase_read_only_user,
--    supabase_etl_admin) alcancam a tabela direto, sem esse registro. Nao foi cifrado de
--    proposito: um backup restaurado sem a chave perderia os dados.
-- 2. public.erase_customer_data (atendimento) e public.delete_my_data (a propria pessoa)
--    guardam primeiro e depois tiram os dados das tabelas em uso, pelo mesmo caminho ja provado:
--    painel, fila de avisos, lembrete, links e conta deixam de enxerga-los.
-- 3. O que a pessoa exclui na conta (arquivo, revista, kit, mockup, marca, data, selecao) tambem
--    vai para o cofre. O arquivo no Storage fica: a fila de exclusao so anda se a limpeza
--    automatica for ligada (site_private.apagamento_automatico_ligado, 20261226230000).
--
-- Desfazer um bloqueio: roteiro no RUNBOOK_PEDIDO_TITULAR, pelo protocolo.
-- Aditiva e reaplicavel. Depende de 20261226230000 e 20261227050000. Exclusiva do projeto
-- isolado xlzmclcjdncjfdrjxclt.

create table if not exists site_private.customer_data_vault (
  id bigint generated always as identity primary key,
  protocol text check (protocol is null or protocol ~ '^BL[0-9]{6}-[0-9A-F]{8}$'),
  source_table text not null,
  operation text not null check (operation in ('UPDATE', 'DELETE', 'SNAPSHOT')),
  row_data jsonb not null check (jsonb_typeof(row_data) = 'object'),
  actor_user_id uuid,
  stored_at timestamptz not null default now()
);
create index if not exists customer_data_vault_protocol_idx
  on site_private.customer_data_vault (protocol, id) where protocol is not null;
alter table site_private.customer_data_vault enable row level security;
alter table site_private.customer_data_vault force row level security;
revoke all on site_private.customer_data_vault from public, anon, authenticated, service_role, site_api;
comment on table site_private.customer_data_vault is
  'Cofre: copia integral de cada linha mudada por pedido de apagamento (com protocolo) ou excluida pela pessoa na conta (sem protocolo). Sem acesso por API, painel ou service_role; so o administrador do banco.';
comment on column site_private.customer_data_vault.protocol is
  'Protocolo do pedido de apagamento; nulo quando foi exclusao comum na conta.';

alter table site_private.erased_customer_identities add column if not exists protocols text[] not null default '{}';
comment on column site_private.erased_customer_identities.protocols is
  'Todos os protocolos de bloqueio desta identidade, do primeiro ao ultimo; cada um aponta para customer_data_vault.';

create or replace function site_private.keep_customer_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
  values (nullif(current_setting('site.titular_block_protocol', true), ''),
    case tg_table_schema when 'site_private' then tg_table_name else tg_table_schema || '.' || tg_table_name end,
    tg_op, to_jsonb(old), auth.uid());
  return null;
end;
$$;
revoke all on function site_private.keep_customer_row() from public, anon, authenticated;
comment on function site_private.keep_customer_row() is
  'Guarda no cofre a linha como estava: toda exclusao, e toda mudanca feita por um bloqueio em curso.';

-- Abrir o cofre deixa rastro: quem, quando, por que e quantas linhas.
create or replace function site_private.open_customer_vault(
  p_who text, p_reason text, p_protocol text default null, p_user_id uuid default null
)
returns setof site_private.customer_data_vault
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rows integer;
begin
  if length(btrim(coalesce(p_who, ''))) < 3 or length(btrim(coalesce(p_reason, ''))) < 10
    or (p_protocol is null) = (p_user_id is null) then
    raise exception using errcode = '22023', message = 'vault_access_requires_who_reason_and_target';
  end if;
  select count(*) into v_rows from site_private.customer_data_vault guardado
   where guardado.protocol = p_protocol or guardado.actor_user_id = p_user_id;
  insert into site_private.pii_read_audit_log (table_name, subject, performed_by, actor_kind, filter, row_count, application_name)
  values ('customer_data_vault', p_user_id, btrim(p_who) || ' (' || session_user || ')', 'operador',
    coalesce('protocolo ' || p_protocol, 'conta') || ' | motivo: ' || btrim(p_reason), v_rows, current_setting('application_name', true));
  return query select * from site_private.customer_data_vault guardado
   where guardado.protocol = p_protocol or guardado.actor_user_id = p_user_id order by guardado.id;
end;
$$;
revoke all on function site_private.open_customer_vault(text, text, text, uuid) from public, anon, authenticated, service_role, site_api;
comment on function site_private.open_customer_vault(text, text, text, uuid) is
  'Unica porta de leitura do cofre: exige nome, motivo e um alvo (protocolo ou conta) e registra a abertura em pii_read_audit_log.';

-- commercial_operators entra porque sai em cascata com a conta; os avisos e a fila de eventos,
-- porque o bloqueio muda o estado deles e apaga o conteudo da copia.
do $$
declare
  t text;
begin
  foreach t in array array[
    'commercial_operators', 'notification_deliveries', 'quote_requests', 'quote_items', 'quote_adjustment_requests', 'quote_request_events', 'proposal_documents',
    'commercial_audit_log', 'contact_requests', 'consent_receipts', 'approval_events', 'subject_right_requests',
    'customer_profiles', 'customer_selections', 'customer_briefing_assets', 'customer_brand_kits', 'customer_kits',
    'customer_magazines', 'customer_mockups', 'customer_moments', 'customer_occasion_favorites', 'shared_selections'
  ] loop
    execute format('create or replace trigger %I after delete on site_private.%I for each row execute function site_private.keep_customer_row()', t || '_keep_deleted', t);
    execute format('create or replace trigger %I after update on site_private.%I for each row when (coalesce(current_setting(''site.titular_block_protocol'', true), '''') <> '''' and old is distinct from new) execute function site_private.keep_customer_row()', t || '_keep_blocked', t);
  end loop;
  foreach t in array array['outbox', 'outbox_entregas', 'evento_publicacao_falha'] loop
    execute format('create or replace trigger %I after update on public.%I for each row when (coalesce(current_setting(''site.titular_block_protocol'', true), '''') <> '''' and old is distinct from new) execute function site_private.keep_customer_row()', t || '_keep_blocked', t);
  end loop;
end;
$$;

-- O corpo provado do apagamento continua o mesmo, agora interno: ele tira os dados de uso.
do $$
begin
  if to_regprocedure('site_private.anonymize_customer_data(text, uuid)') is null then
    alter function public.erase_customer_data(text, uuid) rename to anonymize_customer_data;
    alter function public.anonymize_customer_data(text, uuid) set schema site_private;
  end if;
end;
$$;
revoke all on function site_private.anonymize_customer_data(text, uuid) from public, anon, authenticated, service_role, site_api;
comment on function site_private.anonymize_customer_data(text, uuid) is
  'Tira os dados do titular das tabelas em uso. Interna: chamar por public.erase_customer_data, que guarda tudo no cofre antes.';

create or replace function public.erase_customer_data(p_email text, p_user_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := site_private.normalize_email(p_email);
  v_hash text := site_private.email_hash(p_email);
  v_protocol text := 'BL' || to_char(now() at time zone 'America/Sao_Paulo', 'YYMMDD') || '-'
    || upper(substr(md5(gen_random_uuid()::text), 1, 8));
  v_previous text;
  v_blocked_at timestamptz := now();
  v_user_ids uuid[];
  v_identities regclass := to_regclass('auth.identities');
  v_identity jsonb;
  v_result jsonb;
begin
  -- Dois pedidos da mesma pessoa ao mesmo tempo: o segundo espera e encontra tudo ja guardado.
  perform pg_advisory_xact_lock(hashtextextended('titular_block:' || coalesce(v_hash, ''), 0));
  perform set_config('site.titular_block_protocol', v_protocol, true);

  -- A conta e excluida no fim; tudo dela fica no cofre, menos senha e codigos de acesso.
  select coalesce(array_agg(conta.id), '{}'::uuid[]) into v_user_ids
  from auth.users conta
  where (lower(conta.email) = v_email
      or conta.id in (select profile.user_id from site_private.customer_profiles profile where profile.verified_email = v_email))
    and (p_user_id is null or conta.id = p_user_id);
  insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
  select v_protocol, 'auth.users', 'SNAPSHOT', to_jsonb(conta) - array['encrypted_password', 'confirmation_token', 'recovery_token',
      'email_change_token_new', 'email_change_token_current', 'phone_change_token', 'reauthentication_token'], auth.uid()
  from auth.users conta where conta.id = any(v_user_ids);
  if v_identities is not null then
    execute format('insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
      select $1, ''auth.identities'', ''SNAPSHOT'', to_jsonb(identidade), auth.uid() from %s identidade where identidade.user_id = any($2)', v_identities)
      using v_protocol, v_user_ids;
  end if;

  -- Quem ja tinha pedido antes: a data do pedido anterior e trocada a seguir, entao vai ao cofre.
  select to_jsonb(identidade) into v_identity
  from site_private.erased_customer_identities identidade where identidade.email_sha256 = v_hash;

  v_result := site_private.anonymize_customer_data(p_email, p_user_id);
  perform set_config('site.titular_block_protocol', '', true);

  -- Pedido repetido nao guarda linha nova: vale o protocolo que ja existe, o que leva aos dados.
  if exists (select 1 from site_private.customer_data_vault where protocol = v_protocol) then
    update site_private.erased_customer_identities set protocols = protocols || v_protocol where email_sha256 = v_hash;
  else
    select identidade.protocols[cardinality(identidade.protocols)] into v_previous
    from site_private.erased_customer_identities identidade where identidade.email_sha256 = v_hash;
    if v_previous is not null then
      v_protocol := v_previous;
      -- Repetir nao muda a data: vale a do pedido que bloqueou.
      v_blocked_at := (v_identity ->> 'erased_at')::timestamptz;
      update site_private.erased_customer_identities set erased_at = v_blocked_at where email_sha256 = v_hash;
    else
      -- Nada havia para guardar: o pedido fica registrado com protocolo proprio.
      update site_private.erased_customer_identities set protocols = array[v_protocol] where email_sha256 = v_hash;
    end if;
  end if;
  if v_identity is not null and v_previous is null then
    insert into site_private.customer_data_vault (protocol, source_table, operation, row_data, actor_user_id)
    values (v_protocol, 'erased_customer_identities', 'SNAPSHOT', v_identity, auth.uid());
  end if;

  update site_private.quote_request_events event
     set title = 'Dados bloqueados a pedido do titular (protocolo ' || v_protocol || ')'
    from site_private.customer_data_vault guardado
   where guardado.protocol = v_protocol and guardado.source_table = 'quote_requests'
     and event.quote_request_id = (guardado.row_data ->> 'id')::uuid
     and event.event_type = 'data_erased' and event.created_at = now();

  -- Nenhum arquivo e para remover: a lista antiga orientava a exclusao manual no Storage.
  return v_result || jsonb_build_object('protocol', v_protocol, 'blockedAt', v_blocked_at, 'storagePathsToRemove', '[]'::jsonb);
end;
$$;
revoke all on function public.erase_customer_data(text, uuid) from public, anon, authenticated, service_role, site_api;
grant execute on function public.erase_customer_data(text, uuid) to service_role;
comment on function public.erase_customer_data(text, uuid) is
  'Pedido de apagamento do titular: BLOQUEIA. Guarda tudo em customer_data_vault com protocolo e tira os dados de uso. Nada e excluido de vez (decisao do dono de 27/12/2026, ate o juridico responder).';

-- A propria pessoa: a trava vem antes de qualquer escrita, senao dois cliques se esperam em circulo.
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
  perform pg_advisory_xact_lock(hashtextextended('titular_block:' || site_private.email_hash(v_email), 0));
  -- Registra que o direito foi exercido pela propria pessoa. No segundo clique a conta ja saiu.
  insert into site_private.subject_right_requests (subject_user_id, right_type)
  select conta.id, 'delete' from auth.users conta where conta.id = v_user_id;
  return public.erase_customer_data(v_email, v_user_id);
end;
$$;

-- Arquivo excluido pela pessoa tambem fica: a fila so anda com a limpeza automatica ligada.
create or replace function public.get_briefing_asset_retention_candidates(p_batch_size integer default 100)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_items jsonb;
begin
  if p_batch_size not between 1 and 500 then raise exception using errcode = '22023', message = 'invalid_batch_size'; end if;
  if not site_private.apagamento_automatico_ligado() then
    return jsonb_build_object('objects', '[]'::jsonb);
  end if;
  with raw_candidates as (
    select queued.bucket, queued.object_path, queued.queued_at
    from site_private.storage_deletion_queue queued
    union all
    select asset.storage_bucket, asset.storage_path, asset.expires_at
    from site_private.customer_briefing_assets asset
    where asset.expires_at <= now()
  ), candidates as (
    select candidate.bucket, candidate.object_path, min(candidate.queued_at) as queued_at
    from raw_candidates candidate
    group by candidate.bucket, candidate.object_path
    order by min(candidate.queued_at), candidate.bucket, candidate.object_path
    limit p_batch_size
  )
  select coalesce(jsonb_agg(jsonb_build_object('bucket', candidate.bucket, 'path', candidate.object_path)
    order by candidate.queued_at, candidate.bucket, candidate.object_path), '[]'::jsonb)
  into v_items
  from candidates candidate;
  return jsonb_build_object('objects', v_items);
end;
$$;

-- O texto da Privacidade e da conta muda junto (mesmo processo D8 da 20261227050000).
update site_private.privacy_notice_versions
   set accepted_until = timestamptz '2027-01-29T00:00:00.000Z'
 where version = '2026-12-27' and accepted_until is null;
-- Reaplicar depois de uma volta tira a data-limite da versao vigente; sem isso ela venceria e o
-- site recusaria todo pedido. Nao mexe se ja houver versao mais nova.
insert into site_private.privacy_notice_versions (version, accepted_until)
values ('2026-12-28', null)
on conflict (version) do update set accepted_until = null
where not exists (select 1 from site_private.privacy_notice_versions nova where nova.version > excluded.version);
