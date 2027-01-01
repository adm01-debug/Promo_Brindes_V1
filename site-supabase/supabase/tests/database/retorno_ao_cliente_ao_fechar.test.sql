begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

-- Fixtures: um operador do comercial e pedidos abertos do cliente.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values ('11111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'operador@example.com', 'x', now(), now(), now(), '{}'::jsonb, '{}'::jsonb)
on conflict (id) do nothing;

insert into site_private.commercial_operators (user_id, display_name, is_active)
values ('11111111-1111-4111-8111-111111111111', 'Operador do teste', true)
on conflict (user_id) do update set is_active = true;

create function pg_temp.novo_pedido(p_status text) returns uuid language plpgsql as $f$
declare
  v_id uuid;
  v_marca text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
begin
  insert into site_private.quote_requests (
    client_request_id, request_hash, source, contact_name, company, email, phone,
    client_submitted_at, protocol, status
  ) values (
    'e262-' || v_marca, encode(sha256(convert_to(v_marca, 'UTF8')), 'hex'), 'site-promo-brindes', 'Cliente Teste', 'Empresa Teste', 'cliente-' || v_marca || '@example.com',
    '11999990000', now(), 'PB' || lpad((floor(random() * 999999999))::bigint::text, 9, '0'), p_status
  )
  returning id into v_id;
  return v_id;
end;
$f$;

set local request.jwt.claims = '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}';

-- 1. Fechar sem nenhuma resposta anterior: o cliente recebe o resumo com o texto padrao.
select set_config('e262.sem_resposta', pg_temp.novo_pedido('in_progress')::text, true);

update site_private.quote_requests set status = 'closed'
where id = current_setting('e262.sem_resposta')::uuid;

select is(
  (select count(*)::int from site_private.quote_request_events
   where quote_request_id = current_setting('e262.sem_resposta')::uuid
     and title = 'Resumo do atendimento'
     and audience = 'customer'),
  1,
  'fechar o pedido publica um resumo do atendimento para o cliente'
);

select is(
  (select description from site_private.quote_request_events
   where quote_request_id = current_setting('e262.sem_resposta')::uuid
     and title = 'Resumo do atendimento'),
  'Seu pedido foi encerrado. Se quiser retomar, responda este pedido e a equipe continua o atendimento.',
  'sem resposta anterior, o resumo traz o texto padrao'
);

-- 2. O fechamento continua entrando na linha do tempo do cliente.
select ok(
  (select count(*) from site_private.quote_request_events
   where quote_request_id = current_setting('e262.sem_resposta')::uuid
     and status = 'closed'
     and audience = 'customer') >= 1,
  'o fechamento continua sendo publicado na linha do tempo do cliente'
);

-- 3. Quando houve resposta, o resumo leva a ultima resposta da equipe.
select set_config('e262.com_resposta', pg_temp.novo_pedido('in_progress')::text, true);

insert into site_private.quote_request_events (quote_request_id, event_type, status, title, description, audience)
values (current_setting('e262.com_resposta')::uuid, 'message', 'in_progress', 'Resposta da equipe', 'Conseguimos o prazo em 12 dias uteis.', 'customer');

update site_private.quote_requests set status = 'closed'
where id = current_setting('e262.com_resposta')::uuid;

select is(
  (select description from site_private.quote_request_events
   where quote_request_id = current_setting('e262.com_resposta')::uuid
     and title = 'Resumo do atendimento'),
  'Seu pedido foi encerrado. Ultima resposta da equipe: Conseguimos o prazo em 12 dias uteis.',
  'o resumo leva a ultima resposta que o cliente recebeu'
);

-- 4. Fechar duas vezes (status repetido) nao duplica o resumo.
update site_private.quote_requests set status = 'closed'
where id = current_setting('e262.com_resposta')::uuid;

select is(
  (select count(*)::int from site_private.quote_request_events
   where quote_request_id = current_setting('e262.com_resposta')::uuid
     and title = 'Resumo do atendimento'),
  1,
  'gravar de novo o mesmo estagio nao repete o resumo'
);

-- 5. O desfecho ganho/perdido nao ganha resumo repetido.
select set_config('e262.desfecho', pg_temp.novo_pedido('quoted')::text, true);
select public.close_site_quote_with_outcome(current_setting('e262.desfecho')::uuid, 'won', null);

select is(
  (select count(*)::int from site_private.quote_request_events
   where quote_request_id = current_setting('e262.desfecho')::uuid
     and title = 'Resumo do atendimento'),
  1,
  'pedido fechado pelo desfecho fala com o cliente uma vez so'
);

-- 6. Mudanca que nao fecha o pedido nao publica resumo.
select set_config('e262.aberto', pg_temp.novo_pedido('new')::text, true);

update site_private.quote_requests set status = 'triaged'
where id = current_setting('e262.aberto')::uuid;

select is(
  (select count(*)::int from site_private.quote_request_events
   where quote_request_id = current_setting('e262.aberto')::uuid
     and title = 'Resumo do atendimento'),
  0,
  'trocar de estagio sem fechar nao publica resumo'
);

-- 7. A funcao do gatilho so roda como gatilho, nunca por chamada direta.
select throws_ok(
  $$select site_private.publicar_resumo_ao_fechar()$$,
  '0A000',
  null,
  'a funcao do gatilho nao pode ser chamada diretamente'
);

-- 8. Cliente comum nao fecha o pedido de outro: quem fecha e o operador.
set local request.jwt.claims = '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}';
select throws_ok(
  format($$select public.close_site_quote_with_outcome(%L::uuid, 'won', null)$$, current_setting('e262.aberto')),
  '42501',
  null,
  'usuario sem cadastro de operador nao registra desfecho'
);

select * from finish();
rollback;
