-- Acesso por convite: a funcao nova e do cliente, e o ADMINISTRADOR nao pode ser
-- barrado por ela. Complementa security_definer_grants.test.sql.

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(5);

-- anon nao alcanca
select ok(not pg_catalog.has_function_privilege('anon', 'public.get_customer_invite()', 'execute'),
  'anon nao consulta convite');

-- o cliente consulta o proprio convite
select ok(pg_catalog.has_function_privilege('authenticated', 'public.get_customer_invite()', 'execute'),
  'authenticated consulta o proprio convite');

select ok(pg_catalog.has_function_privilege('service_role', 'public.get_customer_invite()', 'execute'),
  'service_role consulta convite');

-- a tabela fica fechada: so as funcoes definer enxergam
select ok(not pg_catalog.has_table_privilege('authenticated', 'site_private.customer_invites', 'select'),
  'authenticated nao le a tabela de convites direto');

select ok(not pg_catalog.has_table_privilege('anon', 'site_private.customer_invites', 'select'),
  'anon nao le a tabela de convites');

select * from finish();

rollback;
