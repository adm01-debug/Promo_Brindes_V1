-- O comercial recebe o briefing no aviso e e lembrado do pedido parado, sem texto livre.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(30);

create function pg_temp.pedido(p_id text, p_idade interval, p_status text default 'new', p_meta jsonb default '{}'::jsonb, p_notes text default null) returns uuid language sql as $$
  insert into site_private.quote_requests (client_request_id, request_hash, source, contact_name, company, email, phone, city, client_submitted_at, status, request_metadata, notes, created_at)
  values ('pedido-' || p_id, repeat('c', 64), 'site-promo-brindes', 'Fulana', 'Empresa', p_id || '@example.test', '(11) 95555-0001', 'Campinas', now(), p_status, p_meta, p_notes, now() - p_idade)
  returning id;
$$;
create temp table p (nome text primary key, id uuid);
create function pg_temp.marco(p_nome text) returns int language sql as $$
  select (e ->> 'milestone')::int from jsonb_array_elements(public.site_quotes_without_progress(100)) e join p on p.id = (e ->> 'id')::uuid where p.nome = p_nome;
$$;
-- A linha do tempo nasce com a hora de agora; aqui ela acompanha a idade do pedido.
create function pg_temp.envelhecer() returns void language sql as $$
  update site_private.quote_request_events e set created_at = q.created_at from site_private.quote_requests q where q.id = e.quote_request_id;
$$;
create function pg_temp.aviso(p_nome text) returns jsonb language sql as $$
  select site_private.commercial_team_alert_payload(d.id) from site_private.notification_deliveries d join p on p.id = d.request_id where p.nome = p_nome and d.audience = 'commercial_team';
$$;

-- 1. O aviso leva o briefing.
insert into p select 'completo', pg_temp.pedido('completo', '1 hour', 'new',
  '{"campaign":{"source":"finder","moment":"evento","audience":"colaboradores","scale":"51-200","mood":"premium","occasion":{"id":"dia-das-maes","name":"Texto livre do navegador","date":"2027-05-09"}},
    "briefing":{"actionName":"Festa da Beltrana","budgetRange":"51-100","budgetScope":"por-pessoa","eventDate":"2027-05-08","responseChannel":"whatsapp","brandAssetStatus":"logo-pronto"}}', 'Meu CPF e 000.000.000-00');
select is(pg_temp.aviso('completo') #>> '{briefing,budgetRange}', '51-100', 'verba');
select is(pg_temp.aviso('completo') #>> '{briefing,responseChannel}', 'whatsapp', 'canal de resposta');
select is(pg_temp.aviso('completo') #>> '{campaign,audience}', 'colaboradores', 'publico');
select is(pg_temp.aviso('completo') #> '{campaign,occasion}', '{"date":"2027-05-09","name":"dia das maes"}'::jsonb, 'ocasiao pelo codigo, nao pelo texto do navegador');
select is(pg_temp.aviso('completo') ->> 'city', 'Campinas', 'cidade');
select is(pg_temp.aviso('completo') ->> 'hasFreeText', 'true', 'diz que ha observacoes');
select ok(pg_temp.aviso('completo')::text !~ 'Beltrana|000\.000|Texto livre', 'mas nao leva o texto livre');
insert into p select 'simples', pg_temp.pedido('simples', '1 hour');
select ok(not (pg_temp.aviso('simples') ?| array['campaign', 'briefing', 'hasFreeText']), 'pedido sem briefing continua como era');
insert into p select 'torto', pg_temp.pedido('torto', '1 hour', 'new', '{"campaign":"x","briefing":[1]}');
select ok(not (pg_temp.aviso('torto') ?| array['campaign', 'briefing']) and pg_temp.aviso('torto') ->> 'contactName' = 'Fulana', 'briefing malformado nao derruba o aviso');

-- 2. Marcos.
insert into p select 'novo23h', pg_temp.pedido('novo23h', '23 hours');
insert into p select 'novo25h', pg_temp.pedido('novo25h', '25 hours');
insert into p select 'assumido', pg_temp.pedido('assumido', '3 days', 'in_progress');
insert into p select 'dez', pg_temp.pedido('dez', '11 days', 'in_progress');
insert into p select 'quinze', pg_temp.pedido('quinze', '40 days');
insert into p select 'proposta', pg_temp.pedido('proposta', '40 days', 'quoted');
insert into p select 'encerrado', pg_temp.pedido('encerrado', '40 days', 'closed');
insert into p select 'spam', pg_temp.pedido('spam', '40 days', 'spam');
select pg_temp.envelhecer();
select is(pg_temp.marco('novo23h'), null, 'antes de 24 horas ninguem e lembrado');
select is(pg_temp.marco('novo25h'), 1, '24 horas sem ninguem assumir');
select is(pg_temp.marco('assumido'), null, 'assumido ha 3 dias nao e lembrado');
select is(pg_temp.marco('dez'), 2, '10 dias parado');
select is(pg_temp.marco('quinze'), 3, 'mais de 15 dias parado, um lembrete so');
select ok(pg_temp.marco('proposta') is null and pg_temp.marco('encerrado') is null and pg_temp.marco('spam') is null, 'com proposta, encerrado e spam ficam de fora');
select ok(public.site_quotes_without_progress(100)::text !~ 'Fulana|example\.test|95555|Empresa', 'a lista nao leva dado de pessoa');
select is(jsonb_array_length(public.site_quotes_without_progress(1)), 1, 'respeita o limite');

-- 3. Uma vez por marco.
select is(public.mark_site_quotes_reminded(array(select id from p where nome in ('novo25h', 'dez', 'quinze', 'encerrado'))), 3, 'marca so os que seguem abertos');
select is(public.site_quotes_without_progress(100), '[]'::jsonb, 'lembrado uma vez, nao repete');
update site_private.quote_request_events e set created_at = q.created_at + interval '25 hours' from site_private.quote_requests q join p on p.id = q.id where e.quote_request_id = q.id and e.event_type = 'followup_reminder' and p.nome = 'novo25h';
update site_private.quote_requests set created_at = now() - interval '10 days 1 hour' where id = (select id from p where nome = 'novo25h');
update site_private.quote_request_events e set created_at = now() - interval '10 days 1 hour' where e.quote_request_id = (select id from p where nome = 'novo25h') and event_type <> 'followup_reminder';
update site_private.quote_request_events e set created_at = now() - interval '9 days' where e.quote_request_id = (select id from p where nome = 'novo25h') and event_type = 'followup_reminder';
select is(pg_temp.marco('novo25h'), 2, 'chegou ao marco seguinte: lembra de novo');
insert into site_private.quote_request_events (quote_request_id, event_type, title, audience, created_at) values ((select id from p where nome = 'quinze'), 'message', 'Retorno ao cliente', 'customer', now() - interval '1 hour');
select is(pg_temp.marco('quinze'), null, 'andamento novo zera a contagem');

-- O cliente mexer no proprio pedido nao e atendimento.
insert into p select 'cliente', pg_temp.pedido('cliente', '25 hours');
update site_private.quote_request_events e set created_at = now() - interval '25 hours' where e.quote_request_id = (select id from p where nome = 'cliente');
insert into site_private.quote_request_events (quote_request_id, event_type, title, audience) select id, 'titular_action', 'Telefone corrigido pelo titular', 'internal' from p where nome = 'cliente';
select is(pg_temp.marco('cliente'), 1, 'telefone corrigido pelo cliente nao zera a contagem');
insert into site_private.quote_request_events (quote_request_id, event_type, title, audience) select id, 'adjustment_requested', 'Ajuste pedido', 'customer' from p where nome = 'cliente';
select is(pg_temp.marco('cliente'), 1, 'ajuste pedido pelo cliente tambem nao');
update site_private.quote_requests set status = 'triaged' where id = (select id from p where nome = 'cliente');
select is(pg_temp.marco('cliente'), null, 'o comercial assumir, sim');

-- 4. O lembrete e interno.
select is((select count(*)::int from site_private.quote_request_events where event_type = 'followup_reminder' and audience <> 'internal'), 0, 'o cliente nao ve o lembrete');
select ok(has_function_privilege('site_api', 'public.site_quotes_without_progress(integer)', 'execute') and has_function_privilege('site_api', 'public.mark_site_quotes_reminded(uuid[])', 'execute'), 'a API pode');
select ok(not has_function_privilege('anon', 'public.site_quotes_without_progress(integer)', 'execute') and not has_function_privilege('authenticated', 'public.site_quotes_without_progress(integer)', 'execute')
  and not has_function_privilege('anon', 'public.mark_site_quotes_reminded(uuid[])', 'execute') and not has_function_privilege('authenticated', 'public.mark_site_quotes_reminded(uuid[])', 'execute'), 'o navegador nao');
select is(public.mark_site_quotes_reminded(null), 0, 'lista vazia nao marca nada');
select public.erase_customer_data('dez@example.test');
select is(pg_temp.marco('dez'), null, 'pedido apagado pelo titular nao e lembrado');
select throws_ok($$ insert into site_private.quote_request_events (quote_request_id, event_type, title) select id, 'inventado', 'xx' from p limit 1 $$, '23514', null, 'tipo de evento desconhecido continua recusado');

select * from finish();
rollback;
