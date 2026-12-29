-- O link sabe de quem e, e o apagamento da pessoa alcanca o que ela escreveu nele.
-- O aviso que ainda espera sai com o contato de agora.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(35);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-00000000000a', 'dona@example.test', now()),
  ('bbbbbbbb-0000-4000-8000-00000000000b', 'outra@example.test', now()),
  ('dddddddd-0000-4000-8000-00000000000d', 'sem-confirmar@example.test', null);
create function pg_temp.como(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_user), true);
$$;
create function pg_temp.chave(p_n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(p_n::text, 12, '0'))::uuid $$;
create function pg_temp.hash(p_n int) returns text language sql as $$ select encode(sha256(convert_to(pg_temp.chave(p_n)::text, 'UTF8')), 'hex') $$;
create temp table links (n int, token uuid);
-- Cria como a API cria: a mesma RPC, com o hash da chave de gestao.
create function pg_temp.novo_link(p_n int) returns void language sql as $$
  insert into links select p_n, (public.create_site_shared_selection(jsonb_build_array(
    jsonb_build_object('id', '11111111-1111-4111-8111-111111111111', 'q', 50, 'k', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kn', 'Kit da Fulana', 'kq', 50, 'ku', 1, 'km', 'Recado secreto'),
    jsonb_build_object('id', '22222222-2222-4222-8222-222222222222', 'q', 50, 'k', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kn', 'Kit da Fulana', 'kq', 50, 'ku', 1, 'km', 'Recado secreto'),
    jsonb_build_object('id', '33333333-3333-4333-8333-333333333333', 'q', 10)
  ), pg_temp.hash(p_n), repeat(p_n::text, 64), '{"marca":"Marca da Fulana","paleta":["#112233"],"principal":"#112233","secundaria":"#AABBCC"}'::jsonb) ->> 'token')::uuid;
$$;
create function pg_temp.tk(p_n int) returns uuid language sql as $$ select token from links where n = p_n $$;
create function pg_temp.dono(p_n int) returns text language sql as $$ select person_email_sha256 from site_private.shared_selections where token = pg_temp.tk(p_n) $$;
create function pg_temp.texto(p_n int) returns text language sql as $$ select to_jsonb(s)::text from site_private.shared_selections s where token = pg_temp.tk(p_n) $$;
create function pg_temp.meu(p_n int, p_chave int default null) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('token', pg_temp.tk(p_n), 'managementToken', pg_temp.chave(coalesce(p_chave, p_n))));
$$;
create function pg_temp.api(p_n int, p_chave int default null) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('token', pg_temp.tk(p_n), 'managementTokenHash', pg_temp.hash(coalesce(p_chave, p_n))));
$$;
select pg_temp.novo_link(n) from generate_series(1, 6) n;

-- 1. Conta.
select pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
select is(public.link_my_shared_selections(pg_temp.meu(1)), 1, 'quem entrou na conta liga o link que criou');
select is(pg_temp.dono(1), site_private.email_hash('dona@example.test'), 'o vinculo e o hash do e-mail');
select ok(position('dona@example.test' in pg_temp.texto(1)) = 0, 'o e-mail em claro nao vai para o link');
select is(public.link_my_shared_selections(pg_temp.meu(2, 1)), 0, 'sem a chave de gestao certa nao liga');
select is(pg_temp.dono(2), null, 'e o link segue sem dono');
select pg_temp.como('bbbbbbbb-0000-4000-8000-00000000000b');
select is(public.link_my_shared_selections(pg_temp.meu(1)), 0, 'link que ja tem dono nao troca de pessoa');
select is(pg_temp.dono(1), site_private.email_hash('dona@example.test'), 'continua da primeira');
select pg_temp.como('dddddddd-0000-4000-8000-00000000000d');
select throws_ok($$ select public.link_my_shared_selections('[]') $$, '42501', 'verified_email_required', 'e-mail nao confirmado nao liga nada');
select pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
insert into site_private.customer_magazines (owner_id, nome, modelo, selection_token) values ('aaaaaaaa-0000-4000-8000-00000000000a', 'Revista', 'editorial', pg_temp.tk(3)::text);
select public.link_my_shared_selections('[]');
select is(pg_temp.dono(3), null, 'link de outra pessoa salvo numa revista nao passa a ser de quem salvou');

-- 2. Pedido e contato de quem nao tem conta.
insert into site_private.quote_requests (id, client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at)
values ('e0000000-0000-4000-8000-000000000001', 'visitante-1', repeat('a', 64), 'site-promo-brindes', 'Visitante', 'Empresa', 'visitante@example.test', '(11) 95555-0001', 'Campinas', now());
insert into site_private.contact_requests (id, client_request_id, request_hash, source, contact_name, email, client_submitted_at)
values ('e0000000-0000-4000-8000-000000000002', 'visitante-2', repeat('b', 64), 'site-promo-brindes-contact', 'Contato', 'contato@example.test', now());
select is(public.link_site_shared_selections('e0000000-0000-4000-8000-000000000001', 'visitante-1', repeat('f', 64), pg_temp.api(4)), 1, 'o pedido enviado liga o link do mesmo navegador');
select is(pg_temp.dono(4), site_private.email_hash('visitante@example.test'), 'ao e-mail do pedido');
select is(public.link_site_shared_selections('e0000000-0000-4000-8000-000000000002', 'visitante-2', repeat('f', 64), pg_temp.api(5)), 1, 'o contato tambem');
select is(public.link_site_shared_selections('e0000000-0000-4000-8000-000000000001', 'chute-errado', repeat('f', 64), pg_temp.api(6)), 0, 'id do pedido sem o codigo do envio nao liga');
select is(public.link_site_shared_selections('e0000000-0000-4000-8000-000000000001', 'visitante-1', repeat('f', 64), pg_temp.api(6, 1)), 0, 'nem sem a chave do link');
select is(pg_temp.dono(6), null, 'o link 6 segue sem dono');
select throws_ok($$ select public.link_site_shared_selections('e0000000-0000-4000-8000-000000000001', 'visitante-1', repeat('f', 64), '[{"token":"x"}]') $$, '22023', 'invalid_shared_selection_links', 'lista malformada e recusada');

-- 3. Permissoes.
select ok(
  has_function_privilege('authenticated', 'public.link_my_shared_selections(jsonb)', 'execute')
  and not has_function_privilege('anon', 'public.link_my_shared_selections(jsonb)', 'execute')
  and has_function_privilege('site_api', 'public.link_site_shared_selections(uuid,text,text,jsonb)', 'execute')
  and not has_function_privilege('anon', 'public.link_site_shared_selections(uuid,text,text,jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.link_site_shared_selections(uuid,text,text,jsonb)', 'execute'),
  'cada porta com o seu papel; o navegador sem conta nao fala direto com o banco'
);
select is((public.get_site_shared_selection(pg_temp.tk(1), repeat('9', 64)) ? 'personEmailSha256') or (public.get_site_shared_selection(pg_temp.tk(1), repeat('9', 64)) ? 'person_email_sha256'), false, 'quem abre o link nao recebe o vinculo');

-- 4. Apagamento.
select ok(pg_temp.texto(1) like '%Recado secreto%' and pg_temp.texto(4) like '%Kit da Fulana%', 'antes: o texto esta no link');
select pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
select lives_ok($$ select public.delete_my_data() $$, 'a dona apaga os proprios dados');
select ok(pg_temp.texto(1) !~ 'Recado secreto|Fulana', 'conta: recado, nome do kit e marca saem do link');
select ok(pg_temp.texto(3) like '%Recado secreto%', 'conta: o link alheio que estava numa revista dela segue inteiro');
select is(pg_temp.dono(1), null, 'o vinculo com a pessoa tambem sai');
select is(public.get_site_shared_selection(pg_temp.tk(1), repeat('8', 64)), null, 'o link para de abrir');
select is((select jsonb_array_length(items) from site_private.shared_selections where token = pg_temp.tk(1)), 3, 'a linha fica, com os produtos');
select ok(pg_temp.texto(4) like '%Recado secreto%' and pg_temp.texto(6) like '%Recado secreto%', 'link de outra pessoa nao e tocado');
select set_config('request.jwt.claims', '', true);
select lives_ok($$ select public.erase_customer_data('visitante@example.test') $$, 'apagamento por e-mail de quem nunca teve conta');
select ok(pg_temp.texto(4) !~ 'Recado secreto|Fulana', 'pedido: o link do visitante e alcancado');
select public.erase_customer_data('contato@example.test');
select ok(pg_temp.texto(5) !~ 'Recado secreto|Fulana', 'contato: o link tambem');

-- 5. Telefone corrigido enquanto o aviso espera.
create function pg_temp.fone(p_id text) returns text language sql as $$
  select coalesce((select dados ->> 'telefone' from public.outbox where ids ->> 'lead_captado_id' = q.id::text),
    (select dados ->> 'telefone' from public.evento_publicacao_falha where ids ->> 'lead_captado_id' = q.id::text))
  from site_private.quote_requests q where client_request_id = p_id;
$$;
create function pg_temp.pedido(p_id text) returns void language sql as $$
  insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at, customer_user_id)
  values (p_id, repeat('c', 64), 'site-promo-brindes', p_id, 'Empresa', 'outra@example.test', '(11) 95555-0001', 'Campinas', now(), 'bbbbbbbb-0000-4000-8000-00000000000b');
$$;
create function pg_temp.corrigir(p_id text) returns void language plpgsql as $$ begin
  perform pg_temp.como('bbbbbbbb-0000-4000-8000-00000000000b');
  perform public.correct_my_quote_phone((select id from site_private.quote_requests where client_request_id = p_id), '(19) 97777-1234');
end $$;
select pg_temp.pedido('fone-guardado'); select pg_temp.corrigir('fone-guardado');
select is(pg_temp.fone('fone-guardado'), '19977771234', 'aviso guardado leva o telefone corrigido');
select public.eventos_destino_salvar('singu', 'https://singu.example.test/i', array['lead.captado'], 'PROMO_EVENTOS_HMAC_SINGU');
select pg_temp.pedido('fone-na-fila'); select pg_temp.corrigir('fone-na-fila');
select is((select e #>> '{envelope,dados,telefone}' from jsonb_array_elements(public.eventos_reservar_lote(1)) e), '19977771234', 'aviso na fila sai com o corrigido');
select public.eventos_finalizar(evento_id, destino, true) from public.outbox_entregas where status = 'enviando';
select pg_temp.pedido('fone-falhou'); select public.eventos_reservar_lote(1);
select public.eventos_finalizar(evento_id, destino, false, 'http_500') from public.outbox_entregas where status = 'enviando';
select pg_temp.corrigir('fone-falhou');
update public.outbox_entregas set proxima_tentativa_em = now() - interval '1 minute' where status = 'erro';
select is((select e #>> '{envelope,dados,telefone}' from jsonb_array_elements(public.eventos_reservar_lote(1)) e), '19977771234', 'a nova tentativa tambem');
select public.eventos_finalizar(evento_id, destino, true) from public.outbox_entregas where status = 'enviando';
select pg_temp.pedido('fone-entregue'); select public.eventos_reservar_lote(1);
select public.eventos_finalizar(evento_id, destino, true) from public.outbox_entregas where status = 'enviando';
select pg_temp.corrigir('fone-entregue');
select is(pg_temp.fone('fone-entregue'), '11955550001', 'o que ja chegou guarda o que foi enviado');
create or replace function site_private.lead_captado_dados(p_captado_em timestamptz, p_nome text, p_empresa text, p_telefone text, p_email text, p_cidade text, p_pagina text, p_campanha text) returns jsonb language plpgsql as $$ begin raise exception 'defeito'; end $$;
select pg_temp.pedido('fone-defeito');
select lives_ok($$ select pg_temp.corrigir('fone-defeito') $$, 'defeito no aviso nao impede a pessoa de corrigir o telefone');
select is((select phone from site_private.quote_requests where client_request_id = 'fone-defeito'), '(19) 97777-1234', 'e a correcao fica');

select * from finish();
rollback;
