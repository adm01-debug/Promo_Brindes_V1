-- Z-249 (bloco J) - "Minhas revistas" da conta: liga a revista digital guardada
-- pelo titular as tabelas do estudio criadas em 20261212000000 (Z-239).
--
-- A tabela site_private.customer_magazines nasceu com RLS forcada, limite de 20 por
-- conta e comentario apontando increment_magazine_open como contador de aberturas, mas
-- nenhuma RPC gravava nem lia a revista: o endpoint de compartilhamento ja chamava
-- increment_magazine_open para um token que nenhuma revista usava (api/_lib/
-- sharedSelections.ts:150). Estas funcoes fecham o ciclo:
--
--   list_my_magazines(p_include_archived)                    -> jsonb
--   save_my_magazine(p_nome, p_modelo, p_items, p_branding, p_selection_token) -> jsonb
--   duplicate_my_magazine(p_id)                              -> jsonb
--   set_my_magazine_archived(p_id, p_archived)               -> boolean
--   delete_my_magazine(p_id)                                 -> boolean
--
-- Regras de negocio:
--   * a revista guarda copia propria (modelo, branding e snapshot dos itens), portanto
--     sobrevive a expiracao do link de selecao compartilhada (S14) - o snapshot nao
--     guarda preco nem estoque, igual a customer_selections;
--   * 20 revistas ativas por conta, o mesmo limite documentado na tabela e na politica
--     de privacidade;
--   * duplicar copia o snapshot e o modelo, mas nunca o link: aberturas de um link sao
--     contadas uma unica vez (increment_magazine_open casa pelo selection_token);
--   * arquivar e reversivel; excluir e definitivo;
--   * 30 gravacoes por hora e por conta sobre site_rate_limits, com a chave terminando
--     em ':<uid>' para erase_customer_data limpar junto.
--
-- Mensagens de erro documentadas em docs/DATABASE_FUNCTION_CONTRACTS.md.

-- 1. Snapshot dos itens ----------------------------------------------------------
-- Mesmas chaves do snapshot de selecao compartilhada (id, q, v, c, d, k, kn, kq, ku),
-- ate 50 itens e 16 kB. A validacao vive aqui porque a RPC e chamavel direto.
create or replace function site_private.magazine_items_are_valid(p_items jsonb)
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
          where chave not in ('id', 'q', 'v', 'c', 'd', 'k', 'kn', 'kq', 'ku')
        )
        or (item ? 'v' and (jsonb_typeof(item -> 'v') <> 'string' or length(item ->> 'v') > 100))
        or (item ? 'c' and (jsonb_typeof(item -> 'c') <> 'string' or length(item ->> 'c') > 100))
        or (item ? 'd' and item ->> 'd' <> 'alternative')
        or (item ? 'k' and (jsonb_typeof(item -> 'k') <> 'string' or length(item ->> 'k') > 100))
        or (item ? 'kn' and (jsonb_typeof(item -> 'kn') <> 'string' or length(item ->> 'kn') > 100))
        or (item ? 'kq' and jsonb_typeof(item -> 'kq') <> 'number')
        or (item ? 'ku' and jsonb_typeof(item -> 'ku') <> 'number')
    );
$$;

comment on function site_private.magazine_items_are_valid(jsonb) is
  'Z-249: valida o snapshot da revista (array de 1 a 50 referencias com id publico e quantidade, ate 16 kB, sem chave fora do contrato de selecao).';

revoke all on function site_private.magazine_items_are_valid(jsonb) from public, anon, authenticated, service_role, site_api;

-- 2. Marca aplicada a revista ----------------------------------------------------
-- {"marca": "Aurora", "paleta": [...], "principal": "#123456", "secundaria": null}
create or replace function site_private.magazine_branding_is_valid(p_branding jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    jsonb_typeof(p_branding) = 'object'
    and pg_column_size(p_branding) <= 2048
    and not exists (
      select 1 from jsonb_object_keys(p_branding) as chave
      where chave not in ('marca', 'paleta', 'principal', 'secundaria')
    )
    and coalesce(
      jsonb_typeof(p_branding -> 'marca') is null
      or jsonb_typeof(p_branding -> 'marca') = 'null'
      or (jsonb_typeof(p_branding -> 'marca') = 'string' and length(p_branding ->> 'marca') <= 80),
      true)
    and site_private.brand_kit_colors_are_valid(p_branding - 'marca');
$$;

comment on function site_private.magazine_branding_is_valid(jsonb) is
  'Z-249: valida a marca aplicada a revista (nome da marca ate 80 caracteres e a mesma paleta do kit de marca, sem chave fora do contrato, ate 2 kB).';

revoke all on function site_private.magazine_branding_is_valid(jsonb) from public, anon, authenticated, service_role, site_api;

-- 3. Listagem do titular ---------------------------------------------------------
create or replace function public.list_my_magazines(p_include_archived boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = ''
stable
as $$
declare
  v_user_id uuid := auth.uid();
begin
  perform site_private.current_titular_verified_email();

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', revista.id,
        'nome', revista.nome,
        'modelo', revista.modelo,
        'openCount', revista.open_count,
        'itemCount', jsonb_array_length(revista.items_snapshot),
        'hasLink', revista.selection_token is not null,
        'linkToken', revista.selection_token,
        'branding', revista.branding,
        'archived', revista.archived,
        'createdAt', revista.created_at,
        'updatedAt', revista.updated_at
      )
      order by revista.created_at desc, revista.id
    )
    from site_private.customer_magazines revista
    where revista.owner_id = v_user_id
      and (p_include_archived or not revista.archived)
  ), '[]'::jsonb);
end;
$$;

comment on function public.list_my_magazines(boolean) is
  'Z-249: revistas digitais do auth.uid(), da mais nova para a mais antiga, com aberturas do link e contagem de itens. Arquivadas ficam fora por padrao. Exige e-mail confirmado.';

revoke all on function public.list_my_magazines(boolean) from public, anon, service_role, site_api;
grant execute on function public.list_my_magazines(boolean) to authenticated;

-- 4. Gravar a revista ------------------------------------------------------------
create or replace function public.save_my_magazine(
  p_nome text,
  p_modelo text,
  p_items jsonb,
  p_branding jsonb default '{}'::jsonb,
  p_selection_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_modelo  text := btrim(coalesce(p_modelo, ''));
  v_items   jsonb := coalesce(p_items, '[]'::jsonb);
  v_branding jsonb := coalesce(p_branding, '{}'::jsonb);
  v_token   text := nullif(btrim(coalesce(p_selection_token, '')), '');
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if length(v_nome) < 1 or length(v_nome) > 100 then
    raise exception using errcode = '22023', message = 'magazine_name_invalid';
  end if;

  -- Os quatro modelos do porte Z-187; a tela escolhe um deles em Z-193.
  if v_modelo not in ('corporativo', 'grade', 'conjunto', 'editorial') then
    raise exception using errcode = '22023', message = 'magazine_model_invalid';
  end if;

  if not site_private.magazine_items_are_valid(v_items) then
    raise exception using errcode = '22023', message = 'magazine_items_invalid';
  end if;

  if not site_private.magazine_branding_is_valid(v_branding) then
    raise exception using errcode = '22023', message = 'magazine_branding_invalid';
  end if;

  if v_token is not null and v_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    raise exception using errcode = '22023', message = 'magazine_token_invalid';
  end if;

  if not public.check_site_rate_limit('magazine-save:' || v_user_id::text, interval '1 hour', 30) then
    raise exception using errcode = '22023', message = 'magazine_rate_limited';
  end if;

  select count(*) into v_total
  from site_private.customer_magazines revista
  where revista.owner_id = v_user_id
    and not revista.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'magazine_limit_reached';
  end if;

  insert into site_private.customer_magazines (
    owner_id, nome, modelo, selection_token, branding, items_snapshot
  ) values (
    v_user_id, v_nome, v_modelo, v_token, v_branding, v_items
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', revista.id,
      'nome', revista.nome,
      'modelo', revista.modelo,
      'openCount', revista.open_count,
      'itemCount', jsonb_array_length(revista.items_snapshot),
      'hasLink', revista.selection_token is not null,
      'linkToken', revista.selection_token,
      'branding', revista.branding,
      'archived', revista.archived,
      'createdAt', revista.created_at,
      'updatedAt', revista.updated_at
    )
    from site_private.customer_magazines revista
    where revista.id = v_id
  );
end;
$$;

comment on function public.save_my_magazine(text, text, jsonb, jsonb, text) is
  'Z-249: guarda uma revista digital do auth.uid() (nome ate 100, um dos quatro modelos, snapshot de 1 a 50 itens, marca aplicada e opcionalmente o token do link compartilhado), ate 20 revistas ativas por conta.';

revoke all on function public.save_my_magazine(text, text, jsonb, jsonb, text) from public, anon, service_role, site_api;
grant execute on function public.save_my_magazine(text, text, jsonb, jsonb, text) to authenticated;

-- 5. Duplicar --------------------------------------------------------------------
create or replace function public.duplicate_my_magazine(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_origem  site_private.customer_magazines;
  v_total   integer;
  v_id      uuid;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  select * into v_origem
  from site_private.customer_magazines revista
  where revista.id = p_id
    and revista.owner_id = v_user_id;

  -- Id de outra conta nao revela nada: devolve null, como se nao existisse.
  if v_origem.id is null then
    return null;
  end if;

  select count(*) into v_total
  from site_private.customer_magazines revista
  where revista.owner_id = v_user_id
    and not revista.archived;

  if v_total >= 20 then
    raise exception using errcode = '22023', message = 'magazine_limit_reached';
  end if;

  -- O link nunca e copiado: o contador de aberturas casa pelo token.
  insert into site_private.customer_magazines (
    owner_id, nome, modelo, selection_token, branding, items_snapshot
  ) values (
    v_user_id,
    left(v_origem.nome || ' (copia)', 100),
    v_origem.modelo,
    null,
    v_origem.branding,
    v_origem.items_snapshot
  )
  returning id into v_id;

  return (
    select jsonb_build_object(
      'id', revista.id,
      'nome', revista.nome,
      'modelo', revista.modelo,
      'openCount', revista.open_count,
      'itemCount', jsonb_array_length(revista.items_snapshot),
      'hasLink', revista.selection_token is not null,
      'linkToken', revista.selection_token,
      'branding', revista.branding,
      'archived', revista.archived,
      'createdAt', revista.created_at,
      'updatedAt', revista.updated_at
    )
    from site_private.customer_magazines revista
    where revista.id = v_id
  );
end;
$$;

comment on function public.duplicate_my_magazine(uuid) is
  'Z-249: copia uma revista do auth.uid() com o snapshot, modelo e marca, sem o link compartilhado e comecando em zero aberturas. Devolve null quando o id nao pertence a conta e respeita o limite de 20 revistas ativas.';

revoke all on function public.duplicate_my_magazine(uuid) from public, anon, service_role, site_api;
grant execute on function public.duplicate_my_magazine(uuid) to authenticated;

-- 6. Arquivar (reversivel) -------------------------------------------------------
create or replace function public.set_my_magazine_archived(p_id uuid, p_archived boolean)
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
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  with alteradas as (
    update site_private.customer_magazines revista
       set archived = coalesce(p_archived, false),
           updated_at = now()
     where revista.id = p_id
       and revista.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_alteradas from alteradas;

  return v_alteradas > 0;
end;
$$;

comment on function public.set_my_magazine_archived(uuid, boolean) is
  'Z-249: arquiva ou desarquiva uma revista do auth.uid(). Devolve false quando o id nao pertence a conta.';

revoke all on function public.set_my_magazine_archived(uuid, boolean) from public, anon, service_role, site_api;
grant execute on function public.set_my_magazine_archived(uuid, boolean) to authenticated;

-- 7. Excluir ---------------------------------------------------------------------
create or replace function public.delete_my_magazine(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_removidas integer;
begin
  perform site_private.current_titular_verified_email();

  if p_id is null then
    raise exception using errcode = '22023', message = 'magazine_id_invalid';
  end if;

  with removidas as (
    delete from site_private.customer_magazines revista
    where revista.id = p_id
      and revista.owner_id = v_user_id
    returning 1
  )
  select count(*) into v_removidas from removidas;

  return v_removidas > 0;
end;
$$;

comment on function public.delete_my_magazine(uuid) is
  'Z-249: exclui uma revista do auth.uid(). Devolve false quando o id nao pertence a conta. O link compartilhado segue a propria retencao.';

revoke all on function public.delete_my_magazine(uuid) from public, anon, service_role, site_api;
grant execute on function public.delete_my_magazine(uuid) to authenticated;
