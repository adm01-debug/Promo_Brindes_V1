-- E262 / N25: o motivo da perda deixa de ser texto livre e passa a ser a lista aprovada.
-- Reaproveita close_site_quote_with_outcome (ja em producao): nenhuma funcao existente e alterada,
-- a validacao do motivo entra por gatilho sobre o evento 'commercial_outcome'.

create table if not exists site_private.quote_loss_reasons (
  slug text primary key,
  label text not null,
  position integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into site_private.quote_loss_reasons (slug, label, position) values
  ('preco',        'Preço acima do esperado',      1),
  ('prazo',        'Prazo de entrega',             2),
  ('atendimento',  'Atendimento',                  3),
  ('desistiu',     'Cliente desistiu da compra',   4),
  ('concorrente',  'Fechou com concorrente',       5),
  ('sem_resposta', 'Cliente sem resposta',         6),
  ('sem_estoque',  'Produto sem estoque',          7)
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, is_active = true;

-- site_private nao concede acesso direto a cliente: a lista sai por funcao
-- security definer, como as demais leituras do portal (get_site_*).
alter table site_private.quote_loss_reasons enable row level security;
alter table site_private.quote_loss_reasons force row level security;

-- Sem policy nenhuma: site_private nao expoe tabela a role de cliente, e quem
-- precisa ler passa pela funcao security definer abaixo ou pelo service_role
-- (que atravessa RLS por ser dono das tabelas).

create or replace function public.get_site_loss_reasons()
returns table (slug text, label text)
language sql
security definer
set search_path = ''
stable
as $function$
  select r.slug, r.label
  from site_private.quote_loss_reasons r
  where r.is_active
  order by r.position;
$function$;

-- No Supabase o anon ja recebe EXECUTE direto na funcao criada, entao o revoke
-- de public sozinho nao tira o visitante; vai revogado tambem dele.
revoke all on function public.get_site_loss_reasons() from public, anon;
-- Motivo de perda e informacao interna: o vendedor chama logado. Visitante nao executa.
grant execute on function public.get_site_loss_reasons() to authenticated, site_api, service_role;

-- 'preco' e o motivo aceito hoje por texto livre; o gatilho traduz antes de validar.
create or replace function site_private.assert_quote_loss_reason()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_reason text;
begin
  if new.event_type <> 'commercial_outcome' or new.title <> 'Pedido perdido' then
    return new;
  end if;

  if new.description is null or btrim(new.description) = '' then
    raise exception using errcode = '22023', message = 'loss_reason_required';
  end if;

  v_reason := lower(btrim(replace(new.description, 'Motivo da perda:', '')));

  if not exists (
    select 1 from site_private.quote_loss_reasons r
    where r.slug = v_reason and r.is_active
  ) then
    raise exception using errcode = '22023', message = 'loss_reason_not_approved';
  end if;

  new.description := 'Motivo da perda: ' || v_reason;
  return new;
end;
$function$;

revoke all on function site_private.assert_quote_loss_reason() from public;

drop trigger if exists quote_request_events_loss_reason on site_private.quote_request_events;
create trigger quote_request_events_loss_reason
  before insert on site_private.quote_request_events
  for each row execute function site_private.assert_quote_loss_reason();
