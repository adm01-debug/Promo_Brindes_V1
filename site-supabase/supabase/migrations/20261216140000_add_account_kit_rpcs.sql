-- Z-248 (bloco J) - "Meus kits" da conta: liga o kit montado na tela /kit a
-- tabela site_private.customer_kits criada em 20261212000000 (Z-239).
--
-- A tabela nasceu com RLS forcada, limite de 20 por conta (indice parcial
-- customer_kits_owner_active_idx where not archived) e comentario de retencao, mas
-- nenhuma RPC gravava nem lia o kit: o montador guardava so o rascunho de sessao no
-- navegador (src/lib/kitDraft.ts). Estas funcoes fecham o ciclo:
--
--   list_my_kits(p_include_archived)                          -> jsonb
--   save_my_kit(p_nome, p_items, p_identity, p_box, p_mensagem) -> jsonb
--   duplicate_my_kit(p_id)                                    -> jsonb
--   set_my_kit_archived(p_id, p_archived)                     -> boolean
--   delete_my_kit(p_id)                                       -> boolean
--
-- Regras de negocio:
--   * o kit guarda copia propria (referencias com id publico, quantidade e unidades
--     por kit), como a selecao salva e a revista: sobrevive a expiracao do rascunho
--     de sessao e nao guarda preco nem estoque;
--   * 20 kits ativos por conta, o mesmo limite documentado na tabela;
--   * duplicar copia itens, identidade, caixa e recado e nasce com " (copia)" no
--     nome; arquivar e reversivel; excluir e definitivo;
--   * 30 gravacoes por hora e por conta sobre site_rate_limits, com a chave
--     terminando em ':<uid>' para erase_customer_data limpar junto.
--
-- Mensagens de erro documentadas em docs/DATABASE_FUNCTION_CONTRACTS.md.

-- 1. Snapshot dos itens ----------------------------------------------------------
-- Mesmas chaves da selecao compartilhada e da revista (id, q, v, c, d, k, kn, kq,
-- ku), ate 50 itens e 16 kB, mais o 'u' (unidades por kit) que o montador usa para
-- dizer "1 caneca por kit". A validacao vive aqui porque a RPC e chamavel direto.
create or replace function site_private.kit_items_are_valid(p_items jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(p_items) = 'array'
    and jsonb_array_length(p_items) between 1 and 50
    and pg_column_size(p_items) <= 16384
    and not exists (
      select 1
      from jsonb_array_elements(p_items) as item
      where jsonb_typeof(item) <> 'object'
        or coalesce(item ->> 'id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
        or coalesce(item ->> 'q', '') !~ '^\d+$'
        or (item ->> 'q')::integer not between 1 and 999999
        or exists (
          select 1 from jsonb_object_keys(item) as chave
          where chave not in ('id', 'q', 'u', 'v', 'c', 'd', 'k', 'kn', 'kq', 'ku', 'km')
        )
        or (item ? 'u' and (jsonb_typeof(item -> 'u') <> 'number' or (item ->> 'u')::numeric not between 1 and 999))
        or (item ? 'v' and (jsonb_typeof(item -> 'v') <> 'string' or length(item ->> 'v') > 100))
        or (item ? 'c' and (jsonb_typeof(item -> 'c') <> 'string' or length(item ->> 'c') > 100))
        or (item ? 'd' and item ->> 'd' <> 'alternative')
        or (item ? 'k' and (jsonb_typeof(item -> 'k') <> 'string' or length(item ->> 'k') > 100))
        or (item ? 'kn' and (jsonb_typeof(item -> 'kn') <> 'string' or length(item ->> 'kn') > 100))
        or (item ? 'km' and (jsonb_typeof(item -> 'km') <> 'string' or length(item ->> 'km') > 140))
        or (item ? 'kq' and jsonb_typeof(item -> 'kq') <> 'number')
        or (item ? 'ku' and jsonb_typeof(item -> 'ku') <> 'number')
    );
$$;

comment on function site_private.kit_items_are_valid(jsonb) is
  'Z-248: valida o snapshot do kit (array de 1 a 50 referencias com id publico, quantidade e unidades por kit, ate 16 kB, sem chave fora do contrato de selecao).';

revoke all on function site_private.kit_items_are_valid(jsonb) from public, anon, authenticated, service_role, site_api;

-- 2. Identidade do kit (Z-178) ---------------------------------------------------
-- {"tag": "...", "cor": "#123456", "icone": "gift"} - tudo opcional, a pessoa pode
-- trocar o que a sugestao deu. Nenhum rotulo negativo entra aqui: o campo e texto.
create or replace function site_private.kit_identity_is_valid(p_identity jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(p_identity) = 'object'
    and pg_column_size(p_identity) <= 1024
    and not exists (
      select 1 from jsonb_object_keys(p_identity) as chave
      where chave not in ('tag', 'cor', 'icone')
    )
    and coalesce(
      jsonb_typeof(p_identity -> 'tag') is null
      or jsonb_typeof(p_identity -> 'tag') = 'null'
      or (jsonb_typeof(p_identity -> 'tag') = 'string' and length(btrim(p_identity ->> 'tag')) <= 40),
      true)
    and coalesce(
      jsonb_typeof(p_identity -> 'cor') is null
      or jsonb_typeof(p_identity -> 'cor') = 'null'
      or (jsonb_typeof(p_identity -> 'cor') = 'string'
          and (p_identity ->> 'cor') ~ '^#[0-9A-Fa-f]{6}$'),
      true)
    and coalesce(
      jsonb_typeof(p_identity -> 'icone') is null
      or jsonb_typeof(p_identity -> 'icone') = 'null'
      or (jsonb_typeof(p_identity -> 'icone') = 'string'
          and (p_identity ->> 'icone') ~ '^[a-z0-9-]{1,40}$'),
      true);
$$;

comment on function site_private.kit_identity_is_valid(jsonb) is
  'Z-248: valida a identidade do kit (tag ate 40 caracteres, cor hex e nome de icone lucide em kebab-case, nada alem dessas chaves, ate 1 kB).';

revoke all on function site_private.kit_identity_is_valid(jsonb) from public, anon, authenticated, service_role, site_api;

-- 3. Listagem do titular ---------------------------------------------------------
create or replace function public.list_my_kits(p_include_archived boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', kit.id,
        'nome', kit.nome,
        'itemCount', jsonb_array_length(kit.items),
        'items', kit.items,
        'identity', kit.identity,
        'box', kit.box,
        'mensagem', kit.mensagem,
        'archived', kit.archived,
        'createdAt', kit.created_at,
        'updatedAt', kit.updated_at
      )
      order by kit.created_at desc, kit.id
    )
    from site_private.customer_kits kit
    where kit.owner_id = v_user_id
      and (p_include_archived or not kit.archived)
  ), '[]'::jsonb);
end;
$$;

comment on function public.list_my_kits(boolean) is
  'Z-248: kits do auth.uid(), do mais novo para o mais antigo, com itens, identidade, caixa e recado. Arquivados ficam fora por padrao. Exige e-mail confirmado.';

revoke all on function public.list_my_kits(boolean) from public, anon, service_role, site_api;
grant execute on function public.list_my_kits(boolean) to authenticated;

-- 4. Gravar o kit ----------------------------------------------------------------
create or replace function public.save_my_kit(
  p_nome text,
  p_items jsonb,
  p_identity jsonb default '{}'::jsonb,
  p_box text default null,
  p_mensagem text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id  uuid := auth.uid();
  v_nome     text := btrim(coalesce(p_nome, ''));
  v_items    jsonb := coalesce(p_items, '[]'::jsonb);
  v_identity jsonb := coalesce(p_identity, '{}'::jsonb);
  v_box      text := nullif(btrim(coalesce(p_box, '')), '');
  v_mensagem text := nullif(btrim(coalesce(p_mensagem, '')), '');
  v_total    integer;
  v_id       uuid;
begin
  perform site_private.current_titular_verified_email();

  if length(v_nome) < 1 or length(v_nome) > 100 then
    raise exception using errcode = '22023', message = 'kit_name_invalid';
  end if;

  if not site_private.kit_items_are_valid(v_items) then
    raise exception using errcode = '22023', message = 'kit_items_invalid';
  end if;

  if not site_private.kit_identity_is_valid(v_identity) then
    raise exception using errcode = '22023', message = 'kit_identity_invalid';
  end if;

  if v_box is not null and length(v_box) > 80 then
    raise exception using errcode = '22023', message = 'kit_box_invalid';
  end if;

  if v_mensagem is not null and length(v_mensagem) > 500 then
    raise exception using errcode = '22023', message = 'kit_message_invalid';
  end if;

  if not public.check_site_rate_limit('kit-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'kit_rate_limited';
  end if;

  select count(*) into v_total
  from site_private.customer_kits kit
  where kit.owner_id = v_user_id
    and not kit.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'kit_limit_reached';
  end if;

  insert into site_private.customer_kits (
    owner_id, nome, identity, items, box, mensagem
  ) values (
    v_user_id, v_nome, v_identity, v_items, v_box, v_mensagem
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', kit.id,
      'nome', kit.nome,
      'itemCount', jsonb_array_length(kit.items),
      'items', kit.items,
      'identity', kit.identity,
      'box', kit.box,
      'mensagem', kit.mensagem,
      'archived', kit.archived,
      'createdAt', kit.created_at,
      'updatedAt', kit.updated_at
    )
    from site_private.customer_kits kit
    where kit.id = v_id
  );
end;
$$;

comment on function public.save_my_kit(text, jsonb, jsonb, text, text) is
  'Z-248: guarda um kit do auth.uid() (nome ate 100, snapshot de 1 a 50 itens, identidade, caixa e recado), ate 20 kits ativos por conta e 30 gravacoes por hora.';

revoke all on function public.save_my_kit(text, jsonb, jsonb, text, text) from public, anon, service_role, site_api;
grant execute on function public.save_my_kit(text, jsonb, jsonb, text, text) to authenticated;

-- 5. Duplicar --------------------------------------------------------------------
create or replace function public.duplicate_my_kit(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_origem  site_private.customer_kits;
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'kit_id_invalid';
  end if;

  select * into v_origem
  from site_private.customer_kits kit
  where kit.id = p_id
    and kit.owner_id = v_user_id;

  -- Id de outra conta nao revela nada: devolve null, como se nao existisse.
  if v_origem.id is null then
    return null;
  end if;

  select count(*) into v_total
  from site_private.customer_kits kit
  where kit.owner_id = v_user_id
    and not kit.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'kit_limit_reached';
  end if;

  insert into site_private.customer_kits (
    owner_id, nome, identity, items, box, mensagem
  ) values (
    v_user_id,
    left(v_origem.nome || ' (copia)', 100),
    v_origem.identity,
    v_origem.items,
    v_origem.box,
    v_origem.mensagem
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', kit.id,
      'nome', kit.nome,
      'itemCount', jsonb_array_length(kit.items),
      'items', kit.items,
      'identity', kit.identity,
      'box', kit.box,
      'mensagem', kit.mensagem,
      'archived', kit.archived,
      'createdAt', kit.created_at,
      'updatedAt', kit.updated_at
    )
    from site_private.customer_kits kit
    where kit.id = v_id
  );
end;
$$;

comment on function public.duplicate_my_kit(uuid) is
  'Z-248: copia um kit do auth.uid() com itens, identidade, caixa e recado, com " (copia)" no nome. Devolve null quando o id nao pertence a conta e respeita o limite de 20 kits ativos.';

revoke all on function public.duplicate_my_kit(uuid) from public, anon, service_role, site_api;
grant execute on function public.duplicate_my_kit(uuid) to authenticated;

-- 6. Arquivar (reversivel) -------------------------------------------------------
create or replace function public.set_my_kit_archived(p_id uuid, p_archived boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_alteradas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'kit_id_invalid';
  end if;

  with alteradas as (
    update site_private.customer_kits kit
       set archived = coalesce(p_archived, false),
           updated_at = now()
     where kit.id = p_id
       and kit.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_alteradas from alteradas;

  return v_alteradas > 0;
end;
$$;

comment on function public.set_my_kit_archived(uuid, boolean) is
  'Z-248: arquiva ou desarquiva um kit do auth.uid(). Devolve false quando o id nao pertence a conta.';

revoke all on function public.set_my_kit_archived(uuid, boolean) from public, anon, service_role, site_api;
grant execute on function public.set_my_kit_archived(uuid, boolean) to authenticated;

-- 7. Excluir (definitivo) --------------------------------------------------------
create or replace function public.delete_my_kit(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_apagadas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'kit_id_invalid';
  end if;

  with apagadas as (
    delete from site_private.customer_kits kit
     where kit.id = p_id
       and kit.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_apagadas from apagadas;

  return v_apagadas > 0;
end;
$$;

comment on function public.delete_my_kit(uuid) is
  'Z-248: apaga definitivamente um kit do auth.uid(). Devolve false quando o id nao pertence a conta.';

revoke all on function public.delete_my_kit(uuid) from public, anon, service_role, site_api;
grant execute on function public.delete_my_kit(uuid) to authenticated;
