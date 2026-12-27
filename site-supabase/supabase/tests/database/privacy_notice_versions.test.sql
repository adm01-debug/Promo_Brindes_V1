begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(9);

-- D8: a versão seedada pela migration existe com o prazo esperado. A de 28/12
-- (bloqueio em vez de apagamento) é a vigente; a de 27/12 (guarda por tempo
-- indeterminado) ganhou prazo.
select ok(
  exists (select 1 from site_private.privacy_notice_versions where version = '2026-12-28' and accepted_until is null),
  'versão vigente está sem prazo de expiração'
);
select ok(
  exists (select 1 from site_private.privacy_notice_versions where version = '2026-12-27' and accepted_until = timestamptz '2027-01-29T00:00:00.000Z'),
  'versão anterior (2026-12-27) tem data-limite de 30 dias após o merge'
);
select ok(
  exists (select 1 from site_private.privacy_notice_versions where version = '2026-12-12' and accepted_until = timestamptz '2027-01-28T00:00:00.000Z'),
  'versão de 2026-12-12 mantém a data-limite original'
);
select ok(
  exists (select 1 from site_private.privacy_notice_versions where version = '2026-12-09' and accepted_until = timestamptz '2027-01-11T00:00:00.000Z'),
  'versão de 2026-12-09 mantém a data-limite original'
);
select ok(
  exists (select 1 from site_private.privacy_notice_versions where version = '2026-09-08' and accepted_until = timestamptz '2027-01-08T00:00:00.000Z'),
  'versão de 2026-09-08 mantém a data-limite original'
);

-- Versão de teste expirada ontem, só para provar que o prazo é respeitado.
insert into site_private.privacy_notice_versions (version, accepted_until)
values ('2000-01-01', now() - interval '1 day');

select is(
  (public.create_site_quote_request(
    jsonb_build_object(
      'source', 'site-promo-brindes', 'clientRequestId', 'privacy-notice-new-0001', 'submittedAt', now(),
      'pageUrl', 'https://promo.test/orcamento',
      'consent', jsonb_build_object('accepted', true, 'noticeVersion', '2026-12-28', 'acceptedAt', now()),
      'contact', jsonb_build_object('name', 'Cliente Aviso', 'company', 'Empresa Aviso', 'email', 'aviso@example.test', 'phone', '(11) 99999-9999', 'city', '', 'deadline', '', 'notes', ''),
      'items', jsonb_build_array(jsonb_build_object('productId', '11111111-1111-4111-8111-111111111111', 'key', '11111111-1111-4111-8111-111111111111::sem-cor', 'slug', 'produto-a', 'name', 'Produto A', 'sku', 'SKU-A', 'imageUrl', '/a.png', 'quantity', 10, 'minQuantity', 1))
    ),
    jsonb_build_object('requestHash', repeat('a', 64), 'identifierHash', repeat('b', 64))
  ) ->> 'duplicate'),
  'false',
  'RPC aceita a versão vigente do aviso'
);

select is(
  (public.create_site_quote_request(
    jsonb_build_object(
      'source', 'site-promo-brindes', 'clientRequestId', 'privacy-notice-prev-0001', 'submittedAt', now(),
      'pageUrl', 'https://promo.test/orcamento',
      'consent', jsonb_build_object('accepted', true, 'noticeVersion', '2026-12-27', 'acceptedAt', now()),
      'contact', jsonb_build_object('name', 'Cliente Aviso', 'company', 'Empresa Aviso', 'email', 'aviso@example.test', 'phone', '(11) 99999-9999', 'city', '', 'deadline', '', 'notes', ''),
      'items', jsonb_build_array(jsonb_build_object('productId', '11111111-1111-4111-8111-111111111111', 'key', '11111111-1111-4111-8111-111111111111::sem-cor', 'slug', 'produto-a', 'name', 'Produto A', 'sku', 'SKU-A', 'imageUrl', '/a.png', 'quantity', 10, 'minQuantity', 1))
    ),
    jsonb_build_object('requestHash', repeat('c', 64), 'identifierHash', repeat('d', 64))
  ) ->> 'duplicate'),
  'false',
  'RPC aceita a versão anterior do aviso, ainda dentro da data-limite'
);

select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','privacy-notice-exp-0001','submittedAt',now(),'pageUrl','https://promo.test/orcamento','consent',jsonb_build_object('accepted',true,'noticeVersion','2000-01-01','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Aviso','company','Empresa Aviso','email','aviso@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','SKU-A','imageUrl','/a.png','quantity',10,'minQuantity',1))),
    jsonb_build_object('requestHash',repeat('e',64),'identifierHash',repeat('f',64))) $$,
  '22023', 'invalid_quote_payload', 'RPC recusa versão com data-limite já vencida'
);

select throws_ok(
  $$ select public.create_site_quote_request(
    jsonb_build_object('source','site-promo-brindes','clientRequestId','privacy-notice-unk-0001','submittedAt',now(),'pageUrl','https://promo.test/orcamento','consent',jsonb_build_object('accepted',true,'noticeVersion','1999-12-31','acceptedAt',now()),'contact',jsonb_build_object('name','Cliente Aviso','company','Empresa Aviso','email','aviso@example.test','phone','(11) 99999-9999','city','','deadline','','notes',''),'items',jsonb_build_array(jsonb_build_object('productId','11111111-1111-4111-8111-111111111111','key','11111111-1111-4111-8111-111111111111::sem-cor','slug','produto-a','name','Produto A','sku','SKU-A','imageUrl','/a.png','quantity',10,'minQuantity',1))),
    jsonb_build_object('requestHash',repeat('1',64),'identifierHash',repeat('2',64))) $$,
  '22023', 'invalid_quote_payload', 'RPC recusa versão desconhecida'
);

select * from finish();
rollback;
