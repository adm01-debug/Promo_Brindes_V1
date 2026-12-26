begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(28);

select has_column('site_private', 'quote_items', 'kit_group_id', 'item preserva o grupo do kit');
select has_column('site_private', 'quote_items', 'kit_name_snapshot', 'item preserva o nome do kit');
select has_column('site_private', 'quote_items', 'kit_quantity_snapshot', 'item preserva a quantidade de kits');
select has_column('site_private', 'quote_items', 'units_per_kit_snapshot', 'item preserva unidades por kit');
select ok(exists (select 1 from pg_catalog.pg_constraint
  where conrelid = 'site_private.quote_items'::regclass and conname = 'quote_items_kit_composition_check'),
  'banco protege a aritmética do kit');
-- Z-174: a caixa escolhida, o recado que vai dentro dela e o pedido de
-- embalagem personalizada eram coletados na tela e validados na função
-- serverless, mas nenhuma coluna os guardava.
select has_column('site_private', 'quote_items', 'kit_box_name_snapshot', 'item preserva a caixa escolhida');
select has_column('site_private', 'quote_items', 'kit_message_snapshot', 'item preserva o recado da caixa');
select has_column('site_private', 'quote_items', 'kit_custom_packaging_snapshot', 'item preserva o pedido de embalagem personalizada');

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values (
  '00000000-0000-0000-0000-000000000000', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'authenticated', 'authenticated', 'kit@example.test', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()
);

create temporary table created_kit_quote as
select public.create_site_quote_request(
  jsonb_build_object(
    'source', 'site-promo-brindes', 'clientRequestId', 'kit-composition-0001', 'submittedAt', now(),
    'pageUrl', 'https://promo.test/montar-kit',
    'consent', jsonb_build_object('accepted', true, 'noticeVersion', '2026-09-08', 'acceptedAt', now()),
    'contact', jsonb_build_object('name', 'Cliente Kit', 'company', 'Empresa Kit', 'email', 'kit@example.test', 'phone', '(11) 99999-9999', 'city', '', 'deadline', '', 'notes', ''),
    'items', jsonb_build_array(
      jsonb_build_object('productId', '11111111-1111-4111-8111-111111111111', 'key', '11111111-1111-4111-8111-111111111111::sem-cor', 'slug', 'produto-a', 'name', 'Produto A', 'sku', 'KIT-A', 'imageUrl', '/a.png', 'quantity', 200, 'minQuantity', 100, 'kitGroupId', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kitName', 'Kit Cultura', 'kitQuantity', 100, 'unitsPerKit', 2, 'kitBoxName', 'Caixa Média', 'kitMessage', 'Obrigado por 2026, equipe!', 'kitCustomPackaging', true),
      jsonb_build_object('productId', '22222222-2222-4222-8222-222222222222', 'key', '22222222-2222-4222-8222-222222222222::sem-cor', 'slug', 'produto-b', 'name', 'Produto B', 'sku', 'KIT-B', 'imageUrl', '/b.png', 'quantity', 100, 'minQuantity', 50, 'kitGroupId', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'kitName', 'Kit Cultura', 'kitQuantity', 100, 'unitsPerKit', 1, 'kitBoxName', 'Caixa Média', 'kitMessage', 'Obrigado por 2026, equipe!', 'kitCustomPackaging', true)
    )
  ),
  jsonb_build_object('requestHash', repeat('a', 64), 'identifierHash', repeat('b', 64))
) as result;

select ok((select result ->> 'requestId' from created_kit_quote) is not null, 'RPC aceita composição íntegra');
select is((select count(*) from site_private.quote_items item
  where item.quote_request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)), 2::bigint, 'dois componentes são persistidos');
select is((select sum(item.kit_quantity_snapshot * item.units_per_kit_snapshot) from site_private.quote_items item
  where item.quote_request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)), 300::bigint, 'snapshot preserva kits × unidades');

select is((select count(distinct item.kit_box_name_snapshot) from site_private.quote_items item
  where item.quote_request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
    and item.kit_box_name_snapshot = 'Caixa Média'), 1::bigint, 'a caixa escolhida chega ao banco');
select is((select count(*) from site_private.quote_items item
  where item.quote_request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
    and item.kit_message_snapshot = 'Obrigado por 2026, equipe!'), 2::bigint, 'o recado da caixa chega ao banco');
select is((select count(*) from site_private.quote_items item
  where item.quote_request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
    and item.kit_custom_packaging_snapshot), 2::bigint, 'o pedido de embalagem personalizada chega ao banco');

select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','kit-composition-bad1','submittedAt',now(),'pageUrl','https://promo.test/montar-kit','consent',jsonb_build_object('accepted',true,'noticeVersion','2026-09-08','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Kit','company','Empresa Kit','email','kit@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','KIT-A','imageUrl','/a.png','quantity',199,'minQuantity',100,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Kit Cultura','kitQuantity',100,'unitsPerKit',2))),
    jsonb_build_object('requestHash',repeat('c',64),'identifierHash',repeat('d',64))) $$,
  '22023', 'invalid_kit_composition', 'RPC recusa aritmética adulterada');

select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','kit-composition-one1','submittedAt',now(),'pageUrl','https://promo.test/montar-kit','consent',jsonb_build_object('accepted',true,'noticeVersion','2026-09-08','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Kit','company','Empresa Kit','email','kit@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','KIT-A','imageUrl','/a.png','quantity',200,'minQuantity',100,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Kit Cultura','kitQuantity',100,'unitsPerKit',2))),
    jsonb_build_object('requestHash',repeat('e',64),'identifierHash',repeat('f',64))) $$,
  '22023', 'invalid_kit_composition', 'RPC recusa kit com um único componente');

select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','kit-composition-mix1','submittedAt',now(),'pageUrl','https://promo.test/montar-kit','consent',jsonb_build_object('accepted',true,'noticeVersion','2026-09-08','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Kit','company','Empresa Kit','email','kit@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','KIT-A','imageUrl','/a.png','quantity',200,'minQuantity',100,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Kit Cultura','kitQuantity',100,'unitsPerKit',2),jsonb_build_object('productId','22222222-2222-4222-8222-222222222222','key','22222222-2222-4222-8222-222222222222::sem-cor','slug','produto-b','name','Produto B','sku','KIT-B','imageUrl','/b.png','quantity',99,'minQuantity',50,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Outro nome','kitQuantity',99,'unitsPerKit',1))),
    jsonb_build_object('requestHash',repeat('1',64),'identifierHash',repeat('2',64))) $$,
  '22023', 'invalid_kit_composition', 'RPC recusa componentes do mesmo grupo com metadados divergentes');

-- Z-174: caixa, recado e embalagem são do kit inteiro. Divergiram entre
-- componentes do mesmo grupo, o payload foi adulterado no caminho.
select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','kit-composition-box1','submittedAt',now(),'pageUrl','https://promo.test/montar-kit','consent',jsonb_build_object('accepted',true,'noticeVersion','2026-09-08','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Kit','company','Empresa Kit','email','kit@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','KIT-A','imageUrl','/a.png','quantity',200,'minQuantity',100,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Kit Cultura','kitQuantity',100,'unitsPerKit',2,'kitBoxName','Caixa Média'),jsonb_build_object('productId','22222222-2222-4222-8222-222222222222','key','22222222-2222-4222-8222-222222222222::sem-cor','slug','produto-b','name','Produto B','sku','KIT-B','imageUrl','/b.png','quantity',100,'minQuantity',50,'kitGroupId','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kitName','Kit Cultura','kitQuantity',100,'unitsPerKit',1,'kitBoxName','Caixa Grande'))),
    jsonb_build_object('requestHash',repeat('3',64),'identifierHash',repeat('4',64))) $$,
  '22023', 'invalid_kit_composition', 'RPC recusa caixas divergentes no mesmo kit');

-- Z-174: item avulso não carrega personalização de kit. Se carregar, o payload
-- não veio da tela.
select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','kit-composition-solo1','submittedAt',now(),'pageUrl','https://promo.test/produto','consent',jsonb_build_object('accepted',true,'noticeVersion','2026-09-08','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Kit','company','Empresa Kit','email','kit@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','KIT-A','imageUrl','/a.png','quantity',200,'minQuantity',100,'kitMessage','Recado sem kit'))),
    jsonb_build_object('requestHash',repeat('5',64),'identifierHash',repeat('6',64))) $$,
  '22023', 'invalid_kit_composition', 'RPC recusa recado em item avulso');

update site_private.quote_requests set customer_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
where id = (select (result ->> 'requestId')::uuid from created_kit_quote);
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}';
select is((public.get_my_quote_request((select (result ->> 'requestId')::uuid from created_kit_quote)) #>> '{items,0,kitName}'), 'Kit Cultura', 'histórico devolve a semântica do kit');
select is((public.get_my_quote_request((select (result ->> 'requestId')::uuid from created_kit_quote)) #>> '{items,0,kitBoxName}'), 'Caixa Média', 'área do cliente devolve a caixa escolhida');
select is((public.get_my_quote_request((select (result ->> 'requestId')::uuid from created_kit_quote)) #>> '{items,0,kitMessage}'), 'Obrigado por 2026, equipe!', 'área do cliente devolve o recado da caixa');

-- Z-174: a confirmação vai para o próprio titular, então leva o recado inteiro
-- (api/_lib/notificationProviders.ts já o imprime).
select is(
  (select site_private.quote_notification_payload(delivery.id) #>> '{items,0,kitMessage}'
   from site_private.notification_deliveries delivery
   where delivery.request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
     and delivery.audience = 'customer' and delivery.request_kind = 'quote'
   order by delivery.created_at, delivery.id limit 1),
  'Obrigado por 2026, equipe!', 'confirmação do cliente leva o recado da caixa');
select is(
  (select site_private.quote_notification_payload(delivery.id) #>> '{items,0,kitBoxName}'
   from site_private.notification_deliveries delivery
   where delivery.request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
     and delivery.audience = 'customer' and delivery.request_kind = 'quote'
   order by delivery.created_at, delivery.id limit 1),
  'Caixa Média', 'confirmação do cliente leva a caixa escolhida');

-- Z-174 + minimização de 20261117010000: o alerta do comercial sai do banco
-- isolado rumo a um webhook onde erase_customer_data não alcança, então leva a
-- caixa e o ponteiro do recado, nunca o texto que o titular escreveu.
select is(
  (select site_private.commercial_team_alert_payload(delivery.id) #>> '{items,0,kitBoxName}'
   from site_private.notification_deliveries delivery
   where delivery.request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
     and delivery.audience = 'commercial_team' and delivery.request_kind = 'quote'
   order by delivery.created_at, delivery.id limit 1),
  'Caixa Média', 'alerta do comercial leva a caixa escolhida');
select is(
  (select site_private.commercial_team_alert_payload(delivery.id) #>> '{items,0,kitHasMessage}'
   from site_private.notification_deliveries delivery
   where delivery.request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
     and delivery.audience = 'commercial_team' and delivery.request_kind = 'quote'
   order by delivery.created_at, delivery.id limit 1),
  'true', 'alerta do comercial avisa que existe recado');
select ok(
  (select site_private.commercial_team_alert_payload(delivery.id)::text not like '%Obrigado por 2026%'
   from site_private.notification_deliveries delivery
   where delivery.request_id = (select (result ->> 'requestId')::uuid from created_kit_quote)
     and delivery.audience = 'commercial_team' and delivery.request_kind = 'quote'
   order by delivery.created_at, delivery.id limit 1),
  'texto do recado não sai no envelope do comercial');

select is((public.save_my_selection('Kit salvo', jsonb_build_array(
  jsonb_build_object('id','11111111-1111-4111-8111-111111111111','q',200,'k','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kn','Kit Cultura','kq',100,'ku',2),
  jsonb_build_object('id','22222222-2222-4222-8222-222222222222','q',100,'k','cccccccc-cccc-4ccc-8ccc-cccccccccccc','kn','Kit Cultura','kq',100,'ku',1)
)) ->> 'version')::integer, 1, 'rascunho sincronizado aceita a composição');

select * from finish();
rollback;
