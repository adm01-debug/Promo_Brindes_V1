-- Acesso por convite (ordem do dono de 31/12, mural 10049).
--
-- O cadastro livre esta fechado na producao: quem cria conta agora e o administrador,
-- pelo site_supabase.auth.admin.createUser, e o cliente recebe o link para definir a
-- senha. Falta o lugar onde esse endereco fica guardado antes do envio: sem a tabela,
-- a promessa da tela de acesso ("peca acesso ao administrador") nao tem o que registrar
-- e o administrador nao consegue provar o que pediu.
--
-- O que entra aqui:
--   1. site_private.customer_invites: um pedido por endereco, com o estado do convite.
--   2. public.get_customer_invite(): o cliente consulta o proprio convite pelo link que
--      chegou no e-mail. Recebe so o estado e o nome do site, nada de dado de outra pessoa.
--
-- Sem chave de convite no corpo do endereco: o link leva o token da sessao do Supabase,
-- que o site ja valida. Aditiva, reaplicavel e sem dado pessoal em claro alem do e-mail
-- que o administrador digitou.
--
-- Exclusiva do projeto isolado xlzmclcjdncjfdrjxclt.

create table if not exists site_private.customer_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) between 5 and 160),
  invited_by uuid references auth.users(id) on delete set null,
  state text not null default 'pending' check (state in ('pending', 'sent', 'accepted', 'failed', 'cancelled')),
  reason text,
  last_error text,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Um convite aberto por endereco: reenviar atualiza a linha em vez de duplicar.
create unique index if not exists customer_invites_open_email_idx
  on site_private.customer_invites (lower(email))
  where state in ('pending', 'sent', 'failed');

create index if not exists customer_invites_created_idx
  on site_private.customer_invites (created_at desc);

comment on table site_private.customer_invites is
  'Pedidos de acesso criados pelo administrador enquanto o cadastro livre esta fechado.';

-- Etapa 26: toda tabela de site_private nasce fechada para o dono tambem.
alter table site_private.customer_invites enable row level security;
alter table site_private.customer_invites force row level security;

revoke all on site_private.customer_invites from public, anon, authenticated;

-- === Consulta do proprio convite ==================================================
create or replace function public.get_customer_invite()
returns jsonb
language plpgsql
stable
security definer
set search_path = site_private, pg_temp
as $$
declare
  v_email text;
  v_row site_private.customer_invites;
begin
  if auth.uid() is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = auth.uid();

  if v_email is null then
    return jsonb_build_object('state', 'none');
  end if;

  select * into v_row
  from site_private.customer_invites c
  where lower(c.email) = v_email
  order by c.created_at desc
  limit 1;

  if not found then
    return jsonb_build_object('state', 'none', 'email', v_email);
  end if;

  return jsonb_build_object(
    'state', v_row.state,
    'email', v_email,
    'sentAt', v_row.sent_at,
    'acceptedAt', v_row.accepted_at
  );
end;
$$;

revoke all on function public.get_customer_invite() from public, anon;
grant execute on function public.get_customer_invite() to authenticated, service_role;

comment on function public.get_customer_invite() is
  'Diz ao cliente convidado em que pe esta o acesso dele. Nao revela convite de outra pessoa.';
