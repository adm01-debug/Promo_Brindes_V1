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
  ('preco',        'Preco acima do esperado',      1),
  ('prazo',        'Prazo de entrega',             2),
  ('atendimento',  'Atendimento',                  3),
  ('desistiu',     'Cliente desistiu da compra',   4),
  ('concorrente',  'Fechou com concorrente',       5),
  ('sem_resposta', 'Cliente sem resposta',         6),
  ('sem_estoque',  'Produto sem estoque',          7)
on conflict (slug) do update
  set label = excluded.label, position = excluded.position, is_active = true;

alter table site_private.quote_loss_reasons enable row level security;

drop policy if exists quote_loss_reasons_read on site_private.quote_loss_reasons;
create policy quote_loss_reasons_read on site_private.quote_loss_reasons
  for select to authenticated, anon
  using (is_active);

grant select on site_private.quote_loss_reasons to authenticated, anon;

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
