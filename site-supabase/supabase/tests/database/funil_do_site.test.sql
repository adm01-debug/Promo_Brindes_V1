-- E140: funil do site medido sem dado pessoal.
-- O retrato conta pedidos por etapa; nao pode devolver id, nome, e-mail nem telefone.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

-- Semente: um pedido em cada passo do funil, e um spam que NAO pode contar.
delete from site_private.quote_request_events
 where quote_request_id in (select id from site_private.quote_requests where client_request_id like 'funil-teste-%');
delete from site_private.proposal_documents
 where quote_request_id in (select id from site_private.quote_requests where client_request_id like 'funil-teste-%');
delete from site_private.quote_items
 where quote_request_id in (select id from site_private.quote_requests where client_request_id like 'funil-teste-%');
delete from site_private.quote_requests where client_request_id like 'funil-teste-%';

insert into site_private.quote_requests
  (client_request_id, request_hash, source, status, contact_name, company, email, phone,
   client_submitted_at, created_at, customer_user_id)
values
  ('funil-teste-1', repeat('a', 64), 'site-promo-brindes', 'new',        'Teste Um',   'Empresa A', 'funil1@exemplo.com.br', '11999990001', now() - interval '1 day', now() - interval '1 day', null),
  ('funil-teste-2', repeat('b', 64), 'site-promo-brindes', 'in_progress','Teste Dois', 'Empresa B', 'funil2@exemplo.com.br', '11999990002', now() - interval '2 day', now() - interval '2 day', null),
  ('funil-teste-3', repeat('c', 64), 'site-promo-brindes', 'quoted',     'Teste Tres', 'Empresa C', 'funil3@exemplo.com.br', '11999990003', now() - interval '3 day', now() - interval '3 day', null),
  ('funil-teste-4', repeat('d', 64), 'site-promo-brindes', 'closed',     'Teste Quat', 'Empresa D', 'funil4@exemplo.com.br', '11999990004', now() - interval '4 day', now() - interval '4 day', null),
  ('funil-teste-9', repeat('e', 64), 'site-promo-brindes', 'spam',       'Teste Spam', 'Empresa Z', 'funil9@exemplo.com.br', '11999990009', now() - interval '5 day', now() - interval '5 day', null);

insert into auth.users (id, email) values
  ('dddddddd-0000-4000-8000-00000000000d', 'funil@example.test')
on conflict (id) do nothing;

update site_private.quote_requests set customer_user_id = 'dddddddd-0000-4000-8000-00000000000d'
 where client_request_id in ('funil-teste-2', 'funil-teste-3', 'funil-teste-4');

insert into site_private.proposal_documents
  (quote_request_id, version, title, storage_path, published_at)
select id, 1, 'Proposta teste', 'funil-teste/' || client_request_id || '.pdf', now() - interval '10 hours'
  from site_private.quote_requests
 where client_request_id in ('funil-teste-3', 'funil-teste-4');

select has_function('public', 'site_funnel', array['integer'], 'o funil existe como funcao do banco');

select ok(
  (public.site_funnel(30) ? 'etapas') and (public.site_funnel(30) ? 'porStatus'),
  'o retrato tem as etapas e a contagem por status'
);

select is(
  (select count(*)::integer from jsonb_array_elements(public.site_funnel(30) -> 'etapas')),
  5,
  'sao cinco etapas, na ordem do que o cliente vive'
);

select is(
  (public.site_funnel(30) -> 'etapas' -> 0 ->> 'etapa'),
  'recebidos',
  'a primeira etapa e o pedido recebido'
);

select is(
  (public.site_funnel(30) -> 'etapas' -> 4 ->> 'etapa'),
  'fechados',
  'a ultima etapa e o pedido fechado'
);

select is(
  (public.site_funnel(30) -> 'porStatus' ->> 'spam'),
  null::text,
  'pedido marcado como spam nao entra no funil'
);

select is(
  (select total from jsonb_to_recordset(public.site_funnel(30) -> 'etapas')
            as x(etapa text, total bigint) where etapa = 'fechados'),
  1::bigint,
  'o pedido fechado aparece em fechados'
);

select is(
  (select parados from jsonb_to_recordset(public.site_funnel(30) -> 'etapas')
            as x(etapa text, parados bigint) where etapa = 'com_proposta'),
  1::bigint,
  'so o pedido da semente que nao fechou fica parado na proposta'
);

select ok(
  not (public.site_funnel(30)::text ~* 'funil[0-9]@|1199999|Teste Um|Empresa A'),
  'o retrato nao devolve nome, empresa, e-mail nem telefone'
);

select * from finish();
rollback;
