-- Acesso por convite: o administrador cria, lista, reenvia e cancela o pedido do cliente.
--
-- Ordem do dono (mural 10049): o cadastro livre esta fechado e quem chega precisa do
-- administrador. A tabela site_private.customer_invites (20261231170000) guarda o pedido e o
-- cliente ja consulta o proprio convite. Faltava o lado de quem convida -- e, sem ele, a
-- frase da tela ("peca acesso ao administrador") nao tinha como ser cumprida.
--
-- Quem e administrador: quem esta no back-office comercial, que ja e a lista de operadores
-- ativos (site_private.assert_site_operator). A checagem e feita aqui, no banco, e nao no
-- navegador: a tela so reage ao 42501.
--
--   1. admin_invite_customer(): registra o pedido para o endereco e devolve o registro e o
--      link publico de definicao de senha (/definir-senha). O envio do e-mail fica com quem
--      opera o back-office, e o resultado entra por admin_mark_customer_invite.
--   2. admin_list_customer_invites(): fila paginada com busca por endereco e filtro de estado.
--   3. admin_mark_customer_invite(): marca enviado / aceito / cancelado / falhou (com o
--      motivo do envio), sem apagar nada.
--
-- Aditiva e reaplicavel. Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.

create or replace function public.admin_invite_customer(
  p_email text,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
  v_row site_private.customer_invites;
begin
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' or length(v_email) > 160 then
    raise exception 'invalid_invite_email' using errcode = '22023';
  end if;
  if v_reason is not null and length(v_reason) > 200 then
    raise exception 'invalid_invite_reason' using errcode = '22023';
  end if;

  if exists (select 1 from auth.users member where lower(member.email) = v_email) then
    raise exception 'invite_email_already_has_account' using errcode = '23505';
  end if;

  insert into site_private.customer_invites (email, invited_by, state, reason)
  values (v_email, v_operator.user_id, 'pending', v_reason)
  on conflict (lower(email)) where state in ('pending', 'sent', 'failed') do update
    set invited_by = v_operator.user_id,
        reason = coalesce(v_reason, site_private.customer_invites.reason),
        state = 'pending',
        last_error = null,
        updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'email', v_row.email,
    'state', v_row.state,
    'reason', v_row.reason,
    'createdAt', v_row.created_at,
    'sentAt', v_row.sent_at,
    'acceptLink', '/definir-senha?email=' || rtrim(encode(convert_to(v_row.email, 'UTF8'), 'base64'), '=')
  );
end;
$$;

revoke all on function public.admin_invite_customer(text, text) from public, anon;
grant execute on function public.admin_invite_customer(text, text) to authenticated;
comment on function public.admin_invite_customer(text, text) is
  'Administrador registra o pedido de acesso do cliente; endereco com conta recebe 23505.';

create or replace function public.admin_list_customer_invites(
  p_state text default null,
  p_search text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_search text := lower(nullif(btrim(coalesce(p_search, '')), ''));
  v_state text := nullif(btrim(coalesce(p_state, '')), '');
  v_total integer;
  v_items jsonb;
begin
  if v_state is not null and v_state not in ('pending', 'sent', 'accepted', 'failed', 'cancelled') then
    raise exception 'invalid_invite_state' using errcode = '22023';
  end if;

  select count(*) into v_total
  from site_private.customer_invites invited
  where (v_state is null or invited.state = v_state)
    and (v_search is null or lower(invited.email) like '%' || v_search || '%');

  select coalesce(jsonb_agg(item), '[]'::jsonb) into v_items
  from (
    select jsonb_build_object(
      'id', invited.id,
      'email', invited.email,
      'state', invited.state,
      'reason', invited.reason,
      'lastError', invited.last_error,
      'createdAt', invited.created_at,
      'sentAt', invited.sent_at,
      'acceptedAt', invited.accepted_at
    ) as item
    from site_private.customer_invites invited
    where (v_state is null or invited.state = v_state)
      and (v_search is null or lower(invited.email) like '%' || v_search || '%')
    order by invited.created_at desc
    limit v_limit offset v_offset
  ) ranked;

  return jsonb_build_object(
    'total', v_total,
    'offset', v_offset,
    'limit', v_limit,
    'operator', v_operator.display_name,
    'items', v_items
  );
end;
$$;

revoke all on function public.admin_list_customer_invites(text, text, integer, integer) from public, anon;
grant execute on function public.admin_list_customer_invites(text, text, integer, integer) to authenticated;
comment on function public.admin_list_customer_invites(text, text, integer, integer) is
  'Fila paginada dos pedidos de acesso, com busca por endereco e filtro por estado.';

create or replace function public.admin_mark_customer_invite(
  p_invite_id uuid,
  p_state text,
  p_error text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_operator site_private.commercial_operators := site_private.assert_site_operator();
  v_state text := btrim(coalesce(p_state, ''));
  v_error text := nullif(btrim(coalesce(p_error, '')), '');
  v_row site_private.customer_invites;
begin
  if v_state not in ('sent', 'accepted', 'cancelled', 'failed') then
    raise exception 'invalid_invite_state' using errcode = '22023';
  end if;
  if v_error is not null and length(v_error) > 300 then
    v_error := left(v_error, 300);
  end if;

  update site_private.customer_invites invited
  set state = v_state,
      last_error = case when v_state = 'failed' then coalesce(v_error, invited.last_error) else invited.last_error end,
      sent_at = case when v_state = 'sent' then now() else invited.sent_at end,
      accepted_at = case when v_state = 'accepted' then now() else invited.accepted_at end,
      updated_at = now()
  where invited.id = p_invite_id
  returning * into v_row;

  if not found then
    raise exception 'invite_not_found' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_row.id,
    'state', v_row.state,
    'sentAt', v_row.sent_at,
    'acceptedAt', v_row.accepted_at
  );
end;
$$;

revoke all on function public.admin_mark_customer_invite(uuid, text, text) from public, anon;
grant execute on function public.admin_mark_customer_invite(uuid, text, text) to authenticated;
comment on function public.admin_mark_customer_invite(uuid, text, text) is
  'Marca o pedido como enviado, aceito, cancelado ou falhou (com o motivo do envio).';