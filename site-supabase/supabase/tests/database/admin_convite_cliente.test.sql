-- Convites pelo administrador: o admin cria, lista e cancela o pedido de acesso.
-- Junto com a migration 20261231180000 (sobre a tabela da 20261231170000).

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(16);

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('a1111111-1111-4aaa-8aaa-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'operador@promobrindes.com.br', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now()),
  ('b2222222-2222-4bbb-8bbb-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'cliente@alfa.com.br', crypt('senha-de-teste', gen_salt('bf')), now(), now(), now());

insert into site_private.commercial_operators (user_id, display_name)
values ('a1111111-1111-4aaa-8aaa-111111111111', 'Comercial PB');

-- anon nao alcanca as funcoes do administrador
select ok(not pg_catalog.has_function_privilege('anon', 'public.admin_invite_customer(text, text)', 'execute'), 'anon nao cria convite');
select ok(not pg_catalog.has_function_privilege('anon', 'public.admin_list_customer_invites(text, text, integer, integer)', 'execute'), 'anon nao lista convites');

-- operador ativo cria o pedido e recebe o link publico
set local request.jwt.claims = '{"sub":"a1111111-1111-4aaa-8aaa-111111111111","role":"authenticated"}';

select is(
  public.admin_invite_customer('Nova@Cliente.com.br', 'indicou interesse') ->> 'state',
  'pending',
  'administrador cria o convite como pendente'
);

select matches(
  public.admin_invite_customer('nova@cliente.com.br') ->> 'acceptLink',
  '^/definir-senha\?email=[A-Za-z0-9+/=]+$',
  'convite devolve o link de definicao de senha'
);

select is(
  (select count(*) from site_private.customer_invites where email = 'nova@cliente.com.br'),
  1::bigint,
  'mesmo endereco com convite aberto atualiza a linha em vez de duplicar'
);

-- endereco que ja tem conta e recusado
select throws_ok(
  $$select public.admin_invite_customer('cliente@alfa.com.br')$$,
  '23505', null,
  'endereco com conta existente recebe 23505'
);

-- endereco invalido e recusado
select throws_ok(
  $$select public.admin_invite_customer('nao-e-email')$$,
  '22023', null,
  'endereco invalido recebe 22023'
);

-- filtro de estado invalido na fila
select throws_ok(
  $$select public.admin_list_customer_invites('qualquer', null, 10, 0)$$,
  '22023', null,
  'filtro de estado invalido recebe 22023'
);

-- a fila lista o pedido criado, com o total e a busca por endereco
select is(
  public.admin_list_customer_invites(null, null, 10, 0) ->> 'total',
  '1',
  'fila conta o pedido criado'
);

select is(
  public.admin_list_customer_invites(null, 'nova@cliente', 10, 0) -> 'items' ->> 0,
  (select jsonb_build_object(
    'id', id, 'email', email, 'state', state, 'reason', reason, 'lastError', last_error,
    'createdAt', created_at, 'sentAt', sent_at, 'acceptedAt', accepted_at)::text
   from site_private.customer_invites where email = 'nova@cliente.com.br'),
  'busca por endereco devolve o convite correspondente'
);

-- pode cancelar o pedido pelo administrador
select is(
  (select public.admin_mark_customer_invite(
    (select id from site_private.customer_invites where email = 'nova@cliente.com.br'),
    'cancelled') ->> 'state'),
  'cancelled',
  'administrador cancela o pedido'
);

select throws_ok(
  $$select public.admin_mark_customer_invite('00000000-0000-0000-0000-000000000000', 'sent')$$,
  'P0002', null,
  'convite inexistente recebe P0002'
);

-- usuario autenticado que nao e operador e barrado
set local request.jwt.claims = '{"sub":"b2222222-2222-4bbb-8bbb-222222222222","role":"authenticated"}';

select throws_ok(
  $$select public.admin_invite_customer('outro@cliente.com.br')$$,
  '42501', null,
  'cliente comum nao cria convite'
);

select throws_ok(
  $$select public.admin_list_customer_invites(null, null, 10, 0)$$,
  '42501', null,
  'cliente comum nao lista convites'
);

select throws_ok(
  $$select public.admin_mark_customer_invite(gen_random_uuid(), 'sent')$$,
  '42501', null,
  'cliente comum nao marca convite'
);

-- operador desativado perde o acesso
set local request.jwt.claims = '{"sub":"a1111111-1111-4aaa-8aaa-111111111111","role":"authenticated"}';
update site_private.commercial_operators set is_active = false where user_id = 'a1111111-1111-4aaa-8aaa-111111111111';

select throws_ok(
  $$select public.admin_invite_customer('novo2@cliente.com.br')$$,
  '42501', null,
  'operador desativado perde o acesso'
);

select * from finish();
rollback;