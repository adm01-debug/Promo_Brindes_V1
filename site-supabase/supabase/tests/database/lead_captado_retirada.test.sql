-- Quem retira o consentimento de contato, ou e marcado como spam depois, nao sai do site em
-- nenhum caminho; e a falha ao publicar se enxerga e se refaz.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(36);

insert into auth.users (id, email, email_confirmed_at) values
  ('aaaaaaaa-0000-4000-8000-00000000000a', 'dona@example.test', now()),
  ('cccccccc-0000-4000-8000-00000000000c', 'comercial@example.test', now());
insert into site_private.customer_profiles (user_id, verified_email, display_name)
values ('aaaaaaaa-0000-4000-8000-00000000000a', 'dona@example.test', 'Dona') on conflict do nothing;
insert into site_private.commercial_operators (user_id, display_name, is_active)
values ('cccccccc-0000-4000-8000-00000000000c', 'Comercial', true);

create function pg_temp.pedido(p_id text) returns uuid language sql as $$
  insert into site_private.quote_requests (
    client_request_id, request_hash, source, contact_name, company, email, phone, city, page_url, client_submitted_at, customer_user_id
  ) values (p_id, repeat('a', 64), 'site-promo-brindes', p_id, 'Empresa', 'dona@example.test', '(11) 95555-0001', 'Campinas', '/orcamento', now(),
    'aaaaaaaa-0000-4000-8000-00000000000a') returning id;
$$;
create function pg_temp.contato(p_id text) returns uuid language sql as $$
  insert into site_private.contact_requests (client_request_id, request_hash, source, contact_name, email, client_submitted_at)
  values (p_id, repeat('b', 64), 'site-promo-brindes-contact', p_id, 'beto@example.test', now()) returning id;
$$;
create function pg_temp.lead(p_id text) returns uuid language sql as $$
  select id from site_private.quote_requests where client_request_id = p_id
  union all select id from site_private.contact_requests where client_request_id = p_id;
$$;
create function pg_temp.como(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', p_user), true);
$$;
create function pg_temp.retirar(p_id text) returns jsonb language plpgsql as $$ begin
  perform pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
  return public.withdraw_my_quote_contact_consent(pg_temp.lead(p_id));
end $$;
create function pg_temp.entrega(p_id text) returns text language sql as $$
  select e.status || coalesce(' | ' || e.ultimo_erro, '') from public.outbox_entregas e join public.outbox o using (evento_id)
   where o.ids ->> 'lead_captado_id' = pg_temp.lead(p_id)::text;
$$;
create function pg_temp.reservados() returns text[] language sql as $$
  select coalesce(array_agg(e #>> '{envelope,dados,nome}' order by e #>> '{envelope,dados,nome}'), '{}')
    from jsonb_array_elements(public.eventos_reservar_lote(50)) e;
$$;
create function pg_temp.vencer() returns void language sql as $$
  update public.outbox_entregas set reservado_em = now() - interval '6 minutes' where status = 'enviando';
  update public.outbox_entregas set proxima_tentativa_em = now() - interval '1 minute' where status = 'erro';
$$;

-- 1. Aviso guardado (ainda sem destino): retirar, cadastrar o destino, republicar. Nao sai nada.
select pg_temp.pedido('guardado-retira'), pg_temp.pedido('guardado-spam-q'), pg_temp.contato('guardado-spam-c'), pg_temp.pedido('guardado-vale');
select lives_ok($$ select pg_temp.retirar('guardado-retira') $$, 'a dona retira o consentimento de contato');
select pg_temp.como('cccccccc-0000-4000-8000-00000000000c');
select lives_ok($$ select public.update_site_quote_status(pg_temp.lead('guardado-spam-q'), 'spam') $$, 'o comercial marca o pedido como spam');
select lives_ok($$ select public.update_site_contact_status(pg_temp.lead('guardado-spam-c'), 'spam') $$, 'o comercial marca o contato como spam');
select public.eventos_destino_salvar('singu', 'https://singu.example.test/eventos-inbox', array['lead.captado'], 'PROMO_EVENTOS_HMAC_SINGU');
select is(public.eventos_republicar_sem_destino('lead.captado'), 1, 'republicar pelo kit poe na fila so o que continua valendo');
select is(site_private.lead_captado_republicar(), 0, 'republicar pelo site nao encontra mais nada para enviar');
select is(pg_temp.reservados(), array['guardado-vale'], 'so o pedido que vale sai');
select is(
  (select count(*) from public.evento_publicacao_falha where motivo like 'retido:%' and dados is not null), 3::bigint,
  'os tres avisos retidos continuam guardados, com o motivo'
);

-- 2. Na fila, esperando a vez.
select pg_temp.pedido('fila-retira'), pg_temp.pedido('fila-spam-q'), pg_temp.contato('fila-spam-c'), pg_temp.pedido('fila-vale');
select is(pg_temp.entrega('fila-retira'), 'pendente', 'com destino o aviso entra na fila');
select pg_temp.retirar('fila-retira');
select pg_temp.como('cccccccc-0000-4000-8000-00000000000c');
select public.update_site_quote_status(pg_temp.lead('fila-spam-q'), 'spam'), public.update_site_contact_status(pg_temp.lead('fila-spam-c'), 'spam');
select is(pg_temp.entrega('fila-retira'), 'morto | consentimento de contato retirado', 'retirar encerra a entrega e diz por que');
select is(pg_temp.entrega('fila-spam-q'), 'morto | marcado como spam', 'spam encerra a entrega do pedido');
select is(pg_temp.entrega('fila-spam-c'), 'morto | marcado como spam', 'spam encerra a entrega do contato');
select is(pg_temp.reservados(), array['fila-vale'], 'a reserva so leva o que vale');

-- 3. Em envio, com falha depois: nao ha nova tentativa.
select pg_temp.pedido('envio-retira'), pg_temp.pedido('envio-vale');
select is(pg_temp.reservados(), array['envio-retira', 'envio-vale'], 'os dois estao sendo enviados');
select pg_temp.retirar('envio-retira');
select is(pg_temp.entrega('envio-retira'), 'morto | consentimento de contato retirado; envio em curso, pode ter chegado', 'o registro nao finge que o envio em curso foi impedido');
select is(
  (select public.eventos_finalizar(o.evento_id, 'singu', false, 'http_500') from public.outbox o where o.ids ->> 'lead_captado_id' = pg_temp.lead('envio-retira')::text),
  null, 'a resposta do envio nao reabre a entrega'
);
select public.eventos_finalizar(o.evento_id, 'singu', false, 'http_500') from public.outbox o where o.ids ->> 'lead_captado_id' = pg_temp.lead('envio-vale')::text;
select pg_temp.vencer();
select is(pg_temp.reservados(), array['envio-vale', 'fila-vale', 'guardado-vale'], 'a nova tentativa so leva o que vale');

-- 4. Em nova tentativa.
select pg_temp.pedido('tentativa-retira');
select pg_temp.reservados();
select public.eventos_finalizar(o.evento_id, 'singu', false, 'http_500') from public.outbox o where o.ids ->> 'lead_captado_id' = pg_temp.lead('tentativa-retira')::text;
select is(pg_temp.entrega('tentativa-retira'), 'erro | http_500', 'falhou e espera a vez');
select pg_temp.retirar('tentativa-retira');
select pg_temp.vencer();
select ok(not ('tentativa-retira' = any (pg_temp.reservados())), 'retirou: nao ha outra tentativa');

-- 5. Os caminhos manuais de volta tambem nao abrem.
select is(
  (select sum(public.eventos_reenfileirar(o.evento_id)) from public.outbox o
    where o.ids ->> 'lead_captado_id' in (pg_temp.lead('fila-retira')::text, pg_temp.lead('fila-spam-q')::text, pg_temp.lead('fila-spam-c')::text, pg_temp.lead('envio-retira')::text)),
  0::bigint, 'reenfileirar um aviso retido devolve zero'
);
select is(pg_temp.entrega('fila-retira'), 'morto | consentimento de contato retirado', 'e o motivo original continua la');
select pg_temp.pedido('entregue-retira');
select pg_temp.reservados();
select public.eventos_finalizar(o.evento_id, 'singu', true) from public.outbox o where o.ids ->> 'lead_captado_id' = pg_temp.lead('entregue-retira')::text;
select pg_temp.retirar('entregue-retira');
select is(pg_temp.entrega('entregue-retira'), 'entregue', 'o que ja tinha chegado continua registrado como entregue');
select is(public.eventos_reenviar_janela('singu', now() - interval '1 hour', now() + interval '1 hour'), 0, 'reenviar a janela nao manda de novo quem retirou');
select is(
  public.eventos_publicar('lead.captado', 'site', '{}'::jsonb, jsonb_build_object('lead_captado_id', pg_temp.lead('guardado-retira')::text), 'lead:' || pg_temp.lead('guardado-retira') || ':captado') is not null
  and pg_temp.entrega('guardado-retira') = 'morto | aviso nao pode mais sair', true,
  'publicar a mao um aviso retido nasce encerrado'
);

-- 6. Outros pedidos da fila nao sao afetados.
insert into public.outbox (evento_id, tipo, origem, chave_unica) values ('99999999-0000-4000-8000-000000000009', 'outro.tipo', 'site', 'outro:1');
insert into public.outbox_entregas (evento_id, destino) values ('99999999-0000-4000-8000-000000000009', 'singu');
select is((select status from public.outbox_entregas where evento_id = '99999999-0000-4000-8000-000000000009'), 'pendente', 'aviso de outro tipo segue normal');

-- 7. Retirar a copia do WhatsApp nao e retirar o contato.
select pg_temp.pedido('so-whatsapp');
select pg_temp.como('aaaaaaaa-0000-4000-8000-00000000000a');
select public.withdraw_my_whatsapp_consent(pg_temp.lead('so-whatsapp'));
select is(pg_temp.entrega('so-whatsapp'), 'pendente', 'retirar so a copia do WhatsApp nao segura o aviso');

-- 8. Falha ao publicar: guarda, aparece e se refaz; um defeito nao trava os outros.
select is((select count(*) from public.evento_fila_motivos where motivo = 'erro_ao_publicar'), 0::bigint, 'sem falha nao ha linha');
alter table public.outbox add constraint ensaio_quebra check (tipo <> 'lead.captado') not valid;
select lives_ok($$ select pg_temp.pedido('falha-pub-1'), pg_temp.pedido('falha-pub-2') $$, 'o pedido entra mesmo com o aviso quebrado');
select is(
  (select count(*) from public.evento_publicacao_falha
    where motivo = 'erro_ao_publicar:23514' and versao = 1 and dados ->> 'nome' in ('falha-pub-1', 'falha-pub-2') and ids ? 'lead_captado_id'),
  2::bigint, 'a falha guarda conteudo, id e versao'
);
select is((select quantidade from public.evento_fila_motivos where motivo = 'erro_ao_publicar'), 2::bigint, 'e aparece no painel da fila');
select is(site_private.lead_captado_republicar(), 0, 'com o defeito presente, nada entra e nada se perde');
select is((select quantidade from public.evento_fila_motivos where motivo = 'erro_ao_publicar'), 2::bigint, 'as duas continuam no painel');
alter table public.outbox drop constraint ensaio_quebra;
alter table public.outbox add constraint ensaio_quebra check (dados ->> 'nome' is distinct from 'falha-pub-1') not valid;
select is(site_private.lead_captado_republicar(), 1, 'um aviso com defeito nao impede o outro');
alter table public.outbox drop constraint ensaio_quebra;
select is(site_private.lead_captado_republicar(), 1, 'corrigido o defeito, o que faltava entra');
select is(site_private.lead_captado_republicar(), 0, 'repetir nao duplica');
select is((select count(*) from public.evento_fila_motivos where motivo = 'erro_ao_publicar'), 0::bigint, 'o painel fica limpo');
update public.evento_destinos set ativo = false;
select pg_temp.pedido('sem-destino-ativo');
select site_private.lead_captado_republicar();
select is(
  (select count(*) from public.evento_publicacao_falha where ids ->> 'lead_captado_id' = pg_temp.lead('sem-destino-ativo')::text),
  1::bigint, 'republicar sem destino ativo nao empilha tentativas'
);

select * from finish();
rollback;
