-- E140: coletor de erros do cliente.
-- O navegador reenvia a fila quando a rede volta; reenvio nao pode duplicar.
-- Nada e apagado: a regra do dono e guardar todo o historico de erro.
begin;
select plan(21);

select has_table('site_private', 'client_errors', 'tabela de erros do cliente existe');
select col_is_pk('site_private', 'client_errors', 'id', 'chave primaria e o id');
select has_column('site_private', 'client_errors', 'occurrence', 'guarda a ocorrencia para idempotencia');
select has_column('site_private', 'client_errors', 'error_class', 'guarda a classe do erro');
select has_column('site_private', 'client_errors', 'route', 'guarda a rota (sem query string)');

-- Gravacao de um lote
select is(
  public.record_site_client_errors(
    '[{"occurrence":"11111111-1111-4111-8111-111111111111","errorClass":"TypeError","route":"/catalogo","userAgentKind":"desktop"}]'::jsonb
  ),
  1,
  'lote novo grava uma linha'
);

-- Reenvio da mesma occurrence (rede caiu e o navegador tentou de novo)
select is(
  public.record_site_client_errors(
    '[{"occurrence":"11111111-1111-4111-8111-111111111111","errorClass":"TypeError","route":"/catalogo","userAgentKind":"desktop"}]'::jsonb
  ),
  0,
  'reenvio da mesma ocorrencia nao duplica'
);

select is(
  (select count(*)::integer from site_private.client_errors where occurrence = '11111111-1111-4111-8111-111111111111'),
  1,
  'continua existindo exatamente uma linha'
);

select is(
  (select count(*)::integer from public.client_errors_since(60) where route = '/catalogo'),
  1,
  'o agrupado por rota devolve o erro recente'
);

select is(
  (select total from public.client_errors_since(60) where route = '/catalogo'),
  1::bigint,
  'e conta so uma vez'
);

-- O coletor (api/client-errors.ts, toRow) manda a chave da coluna, em snake_case.
-- Antes desta correcao a funcao lia camelCase e gravava classe e motivo nulos.
select is(
  public.record_site_client_errors(
    '[{"occurrence":"22222222-2222-4222-8222-222222222222","occurred_at":"2027-01-01T00:00:00.000Z","error_class":"TypeError","route":"/orcamento","user_agent_kind":"mobile","error_reason":"network_failed","incident_id":"inc-42","app_commit":"83237e614"}]'::jsonb
  ),
  1,
  'lote no formato do coletor grava uma linha'
);

select is(
  (select error_class from site_private.client_errors where occurrence = '22222222-2222-4222-8222-222222222222'),
  'TypeError',
  'a classe do erro que o navegador mandou fica gravada (nao vira nula)'
);

select is(
  (select error_reason from site_private.client_errors where occurrence = '22222222-2222-4222-8222-222222222222'),
  'network_failed',
  'o motivo tecnico fica gravado'
);

select is(
  (select incident_id from site_private.client_errors where occurrence = '22222222-2222-4222-8222-222222222222'),
  'inc-42',
  'o codigo do incidente fica gravado'
);

select is(
  (select app_commit from site_private.client_errors where occurrence = '22222222-2222-4222-8222-222222222222'),
  '83237e614',
  'a versao que estava no ar fica gravada'
);

select is(
  (select occurred_at from site_private.client_errors where occurrence = '22222222-2222-4222-8222-222222222222'),
  '2027-01-01T00:00:00Z'::timestamptz,
  'o instante do erro vem do navegador e nao do relogio do banco'
);

-- Fila antiga no navegador de alguem continua valendo: camelCase e aceito.
select is(
  public.record_site_client_errors(
    '[{"occurrence":"33333333-3333-4333-8333-333333333333","errorClass":"RangeError","route":"/datas-comemorativas","reason":"chunk_expirado","userAgentKind":"desktop"}]'::jsonb
  ),
  1,
  'lote antigo em camelCase continua entrando'
);

select is(
  (select error_class from site_private.client_errors where occurrence = '33333333-3333-4333-8333-333333333333'),
  'RangeError',
  'e a classe do lote antigo tambem fica gravada'
);

select throws_ok(
  $$select public.record_site_client_errors('"nao e array"'::jsonb)$$,
  '22023',
  null,
  'corpo que nao e array e recusado'
);

select is(
  public.record_site_client_errors('[]'::jsonb),
  0,
  'lote vazio nao grava nada'
);

-- Regra do dono: nada e apagado. A migration nao pode criar funcao de limpeza.
select is(
  (select count(*)::integer from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'site_private' and p.proname = 'purge_client_errors'),
  0,
  'nao existe funcao que apague erro do cliente'
);

select * from finish();
rollback;
