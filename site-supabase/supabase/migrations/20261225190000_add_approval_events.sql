-- Z-216: eventos de aprovacao da selecao compartilhada (lote ZD-07).
--
-- Hoje o "aprovo" morre no navegador: `ApprovalPage` mostra a selecao e nao
-- devolve nada a quem enviou o link. Esta migration cria o registro do
-- evento, com o mesmo desenho do resto do schema privado: RLS forcada,
-- nada de grant para anon/authenticated e um unico caminho de escrita
-- (`record_approval_event`) que fala so por token.
--
-- Privacidade (aviso D8, plano Z):
--   - a linha NAO guarda o que a pessoa aprovou, so a acao e o "quando";
--   - o nome e opcional, no maximo 60 caracteres, sem exigir cadastro;
--   - a retencao e a mesma do link (30 dias contados do evento mais
--     recente) e quem apaga e `purge_expired_site_data`, no cron que ja
--     roda.

-- 1. Tabela de eventos.
create table site_private.approval_events (
  id uuid primary key default gen_random_uuid(),
  token uuid not null references site_private.shared_selections (token) on delete cascade,
  acao text not null check (acao in ('aprovo', 'quero-mudar', 'aprovo-com-ressalva')),
  nome_opcional text check (nome_opcional is null or char_length(nome_opcional) between 1 and 60),
  item_ref text check (item_ref is null or item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$'),
  created_at timestamptz not null default now()
);

create index approval_events_token_created_idx
  on site_private.approval_events (token, created_at desc);

alter table site_private.approval_events enable row level security;
alter table site_private.approval_events force row level security;
revoke all on site_private.approval_events from public, anon, authenticated;
grant select, insert, update, delete on site_private.approval_events to service_role;

comment on table site_private.approval_events is
  'Z-216: reacoes de quem abriu o link de aprovacao (aprovo, quero-mudar, aprovo-com-ressalva). Sem dado pessoal obrigatorio; some com o link.';

-- 2. Novo balde de limite: o link e publico, entao a RPC precisa do proprio
--    contador por token, igual ao resto do site.
alter table site_private.rate_limit_buckets
  drop constraint if exists rate_limit_buckets_request_kind_check;
alter table site_private.rate_limit_buckets
  add constraint rate_limit_buckets_request_kind_check
  check (request_kind in (
    'quote', 'contact', 'quote_preflight', 'contact_preflight', 'adjustment',
    'briefing_asset_verification', 'proposal_download', 'approval_event'
  ));

create or replace function site_private.consume_rate_limit(
  p_request_kind text,
  p_identifier_hash text,
  p_limit integer,
  p_window interval
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare v_count integer;
begin
  if p_request_kind not in (
      'quote', 'contact', 'quote_preflight', 'contact_preflight', 'adjustment',
      'briefing_asset_verification', 'proposal_download', 'approval_event'
    )
    or p_identifier_hash !~ '^[0-9a-f]{64}$'
    or p_limit < 1 or p_window <= interval '0 seconds' then
    raise exception using errcode = '22023', message = 'invalid_rate_limit_input';
  end if;
  insert into site_private.rate_limit_buckets as bucket (
    request_kind, identifier_hash, window_started_at, request_count, updated_at
  ) values (p_request_kind, p_identifier_hash, now(), 1, now())
  on conflict (request_kind, identifier_hash) do update set
    request_count = case when bucket.window_started_at <= now() - p_window then 1 else bucket.request_count + 1 end,
    window_started_at = case when bucket.window_started_at <= now() - p_window then now() else bucket.window_started_at end,
    updated_at = now()
  returning request_count into v_count;
  if v_count > p_limit then
    raise exception using errcode = 'P0001', message = 'rate_limit_exceeded';
  end if;
end;
$$;

-- 3. O caminho de escrita: `record_approval_event(token, acao, nome, item)`.
--    Token invalido, expirado ou revogado responde `unknown_selection` (nunca
--    revela se o link existiu). O nome e limpo antes de gravar: nada de
--    controlar caracteres, espaco no fim ou texto gigante.
create or replace function public.record_approval_event(
  p_token uuid,
  p_acao text,
  p_nome_opcional text default null,
  p_item_ref text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text;
  v_saved_at timestamptz;
  v_selection site_private.shared_selections;
begin
  if p_acao is null or p_acao not in ('aprovo', 'quero-mudar', 'aprovo-com-ressalva') then
    raise exception using errcode = '22023', message = 'invalid_approval_action';
  end if;

  v_nome := nullif(
    btrim(regexp_replace(coalesce(p_nome_opcional, ''), '[[:cntrl:]]+', ' ', 'g')),
    ''
  );
  if v_nome is not null and char_length(v_nome) > 60 then
    raise exception using errcode = '22023', message = 'invalid_approval_name';
  end if;

  select * into v_selection
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();

  if not found then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  perform site_private.consume_rate_limit(
    'approval_event', encode(sha256(p_token::text::bytea), 'hex'), 20, interval '1 hour'
  );

  insert into site_private.approval_events (token, acao, nome_opcional, item_ref)
  values (
    p_token, p_acao, v_nome,
    case when p_item_ref ~ '^[a-z0-9][a-z0-9:-]{0,63}$' then p_item_ref else null end
  )
  returning created_at into v_saved_at;

  return jsonb_build_object('savedAt', v_saved_at);
end;
$$;

revoke all on function public.record_approval_event(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_approval_event(uuid, text, text, text) to anon, authenticated;

comment on function public.record_approval_event(uuid, text, text, text) is
  'Z-216: grava a reacao de quem abriu o link de aprovacao. Token invalido responde unknown_selection.';

-- 4. Leitura para quem enviou: quantos e quais reacoes o link recebeu.
create or replace function public.approval_events_for_token(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_events jsonb;
  v_existe boolean;
begin
  select true into v_existe
  from site_private.shared_selections selection
  where selection.token = p_token
    and selection.revoked_at is null
    and selection.expires_at > now();
  if v_existe is not true then
    raise exception using errcode = 'P0002', message = 'unknown_selection';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'acao', event.acao,
    'nome', event.nome_opcional,
    'item', event.item_ref,
    'em', event.created_at
  ) order by event.created_at desc), '[]'::jsonb)
  into v_events
  from site_private.approval_events event
  where event.token = p_token;

  return jsonb_build_object('eventos', v_events);
end;
$$;

revoke all on function public.approval_events_for_token(uuid) from public, anon, authenticated;
grant execute on function public.approval_events_for_token(uuid) to anon, authenticated;

-- 5. Retencao: o evento vive enquanto o link vive. `purge_expired_site_data`
--    ja apaga `shared_selections` vencidos (e o cascade leva os eventos);
--    a limpeza extra cobre evento antigo cujo link foi prorrogado.
create or replace function site_private.expire_approval_events(p_now timestamptz default now())
returns integer
language sql
security definer
set search_path = ''
as $$
  with removed as (
    delete from site_private.approval_events event
    where event.created_at <= p_now - interval '30 days'
    returning 1
  )
  select count(*)::integer from removed;
$$;

revoke all on function site_private.expire_approval_events(timestamptz) from public, anon, authenticated;
grant execute on function site_private.expire_approval_events(timestamptz) to service_role;
