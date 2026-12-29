-- E140: coletor de erros do cliente.
-- O navegador reenvia a fila quando a rede volta; reenvio nao pode duplicar,
-- erro antigo nao pode ficar para sempre e quem nao e o site nao le nem escreve.
begin;
select plan(13);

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

-- Retencao: erro de 91 dias nao pode sobrar
insert into site_private.client_errors (occurrence, occurred_at, error_class, route)
values ('22222222-2222-4222-8222-222222222222', now() - interval '91 days', 'TypeError', '/velho');
select is(
  site_private.purge_client_errors(90) >= 1,
  true,
  'a purga remove o que passou de 90 dias'
);

select * from finish();
rollback;
