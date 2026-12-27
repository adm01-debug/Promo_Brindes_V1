-- 1. O link compartilhado passa a saber de quem e, para o pedido de apagamento alcancar o
--    que a pessoa escreveu nele (recado da caixa, nome do kit e marca).
--    O vinculo e o hash do e-mail, o mesmo que ja identifica quem pediu para apagar
--    (site_private.erased_customer_identities); o e-mail em claro nao vai para o link. So vincula
--    quem prova a posse com a chave de gestao que ficou no navegador que criou o link.
-- 2. O aviso lead.captado que ainda espera na fila sai com os dados de contato de agora: se a
--    pessoa corrigiu o telefone, vai o corrigido.
--
-- Nada e apagado por prazo. Aditiva e reaplicavel. Exclusiva do projeto isolado
-- xlzmclcjdncjfdrjxclt. Voltar: revogar o execute das duas RPCs e retirar o gatilho
-- quote_requests_atualizar_lead; a coluna e o gatilho de apagamento ficam.

alter table site_private.shared_selections
  add column if not exists person_email_sha256 text;
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'site_private.shared_selections'::regclass and conname = 'shared_selections_person_hash_check'
  ) then
    alter table site_private.shared_selections add constraint shared_selections_person_hash_check
      check (person_email_sha256 is null or person_email_sha256 ~ '^[0-9a-f]{64}$');
  end if;
end
$$;
create index if not exists shared_selections_person_idx
  on site_private.shared_selections (person_email_sha256) where person_email_sha256 is not null;
comment on column site_private.shared_selections.person_email_sha256 is
  'Hash do e-mail de quem criou o link, para o apagamento do titular alcancar o recado e o nome do kit. Nulo enquanto a pessoa nao entrou na conta nem enviou pedido ou contato.';

-- Nucleo: p_links = [{"token": uuid, "managementTokenHash": sha256}]. Link que ja tem dono nao muda.
create or replace function site_private.link_shared_selections(p_email_sha256 text, p_links jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_linked integer;
begin
  if coalesce(p_email_sha256, '') !~ '^[0-9a-f]{64}$'
    or jsonb_typeof(coalesce(p_links, 'null'::jsonb)) <> 'array'
    or jsonb_array_length(p_links) > 50
    or exists (
      select 1 from jsonb_array_elements(p_links) link
      where jsonb_typeof(link) <> 'object'
        or coalesce(link ->> 'token', '') !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        or coalesce(link ->> 'managementTokenHash', '') !~ '^[0-9a-f]{64}$'
    ) then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_links';
  end if;
  update site_private.shared_selections selection
     set person_email_sha256 = p_email_sha256
    from jsonb_array_elements(p_links) link
   where selection.token = (link ->> 'token')::uuid
     and selection.management_token_hash = link ->> 'managementTokenHash'
     and selection.person_email_sha256 is null;
  get diagnostics v_linked = row_count;
  return v_linked;
end;
$$;
revoke all on function site_private.link_shared_selections(text, jsonb) from public, anon, authenticated;

-- Quem entrou na conta: links deste navegador e os das revistas da propria conta.
create or replace function public.link_my_shared_selections(p_links jsonb default '[]'::jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text := site_private.email_hash(site_private.current_titular_verified_email());
  v_user_id uuid := auth.uid();
  v_links jsonb;
  v_linked integer;
begin
  if jsonb_typeof(coalesce(p_links, 'null'::jsonb)) <> 'array' or jsonb_array_length(p_links) > 50 then
    raise exception using errcode = '22023', message = 'invalid_shared_selection_links';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      'token', link ->> 'token',
      'managementTokenHash', encode(sha256(convert_to(lower(coalesce(link ->> 'managementToken', '')), 'UTF8')), 'hex')
    )), '[]'::jsonb)
    into v_links
    from jsonb_array_elements(p_links) link;
  v_linked := site_private.link_shared_selections(v_hash, v_links);

  update site_private.shared_selections selection
     set person_email_sha256 = v_hash
    from site_private.customer_magazines magazine
   where magazine.owner_id = v_user_id
     and selection.token::text = lower(magazine.selection_token)
     and selection.person_email_sha256 is null;
  return v_linked;
end;
$$;
revoke all on function public.link_my_shared_selections(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.link_my_shared_selections(jsonb) to authenticated;
comment on function public.link_my_shared_selections(jsonb) is
  'Liga a conta de quem chama os links que ela prova ter criado (chave de gestao) e os das revistas dela. Serve ao apagamento do titular.';

-- Quem nao tem conta: o pedido ou contato que acabou de enviar diz quem e.
create or replace function public.link_site_shared_selections(
  p_request_id uuid,
  p_client_request_id text,
  p_identifier_hash text,
  p_links jsonb
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  perform site_private.consume_shared_selection_action_limit(p_identifier_hash, 30);
  select lead.email into v_email
  from (
    select id, client_request_id, email, contact_name, created_at from site_private.quote_requests
    union all
    select id, client_request_id, email, contact_name, created_at from site_private.contact_requests
  ) lead
  where lead.id = p_request_id
    and lead.client_request_id = p_client_request_id
    and lead.created_at > now() - interval '1 day'
    and lead.contact_name <> '[apagado a pedido do titular]';
  if not found then
    return 0;
  end if;
  return site_private.link_shared_selections(site_private.email_hash(v_email), p_links);
end;
$$;
revoke all on function public.link_site_shared_selections(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.link_site_shared_selections(uuid, text, text, jsonb) to service_role, site_api;
comment on function public.link_site_shared_selections(uuid, text, text, jsonb) is
  'Liga ao e-mail do pedido ou contato recem-enviado os links que o mesmo navegador prova ter criado. Pedido desconhecido devolve zero.';

-- Todo apagamento de titular grava erased_customer_identities; e ali que o link e alcancado.
create or replace function site_private.erase_shared_selections_of_person()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update site_private.shared_selections selection
     set items = (
           select jsonb_agg(case when item ? 'k'
               then (item - 'km') || jsonb_build_object('kn', '[apagado a pedido do titular]')
               else item end order by position)
             from jsonb_array_elements(selection.items) with ordinality as entry(item, position)
         ),
         branding = null,
         logo_consent_at = null,
         revoked_at = coalesce(selection.revoked_at, now()),
         person_email_sha256 = null
   where selection.person_email_sha256 = new.email_sha256;
  return null;
end;
$$;
revoke all on function site_private.erase_shared_selections_of_person() from public, anon, authenticated;
comment on function site_private.erase_shared_selections_of_person() is
  'Direito do titular: tira recado, nome do kit e marca dos links da pessoa, revoga e desfaz o vinculo. A linha fica, so com os produtos.';
create or replace trigger erased_identity_shared_selections
  after insert or update of erased_at on site_private.erased_customer_identities
  for each row execute function site_private.erase_shared_selections_of_person();

-- 2. Contato corrigido enquanto o aviso espera.
create or replace function site_private.atualizar_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids jsonb := jsonb_build_object('lead_captado_id', new.id::text);
  v_dados jsonb;
begin
  v_dados := site_private.lead_captado_dados(
    new.created_at, new.contact_name, new.company, new.phone, new.email,
    new.city, new.page_url, new.request_metadata #>> '{campaign,occasion,id}'
  );
  update public.evento_publicacao_falha f
     set dados = v_dados
   where f.tipo = 'lead.captado' and f.ids @> v_ids
     and f.republicado_em is null and f.dados is not null;
  -- So o que ainda nao chegou: o conteudo de um aviso entregue e registro do que foi enviado.
  update public.outbox o
     set dados = v_dados
   where o.tipo = 'lead.captado' and o.ids @> v_ids
     and not exists (
       select 1 from public.outbox_entregas e
        where e.evento_id = o.evento_id and e.status = 'entregue');
  return null;
exception when others then
  -- A correcao que a pessoa fez vale mais que o aviso: nunca falha por causa dele.
  raise warning 'lead_captado_nao_atualizado: %', sqlstate;
  return null;
end;
$$;
revoke all on function site_private.atualizar_lead_captado() from public, anon, authenticated;
comment on function site_private.atualizar_lead_captado() is
  'O lead.captado que ainda espera sai com os dados de contato de agora.';
create or replace trigger quote_requests_atualizar_lead
  after update of contact_name, company, email, phone, city on site_private.quote_requests
  for each row
  when (new.contact_name <> '[apagado a pedido do titular]'
    and (old.contact_name, old.company, old.email, old.phone, old.city)
      is distinct from (new.contact_name, new.company, new.email, new.phone, new.city))
  execute function site_private.atualizar_lead_captado();
