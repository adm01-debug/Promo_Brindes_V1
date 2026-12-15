-- Z-176b: a leitura do link devolve o instante em que o instantaneo foi criado.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(2);

create temporary table dated_link as
select public.create_site_shared_selection(
  '[{"id":"11111111-1111-4111-8111-111111111111","q":100}]',
  repeat('a', 64), repeat('b', 64)
) result;

select isnt(
  public.get_site_shared_selection((select (result->>'token')::uuid from dated_link), repeat('c',64)) ->> 'createdAt',
  null, 'quem abre o link recebe a data de criacao do instantaneo'
);

select is(
  (public.get_site_shared_selection((select (result->>'token')::uuid from dated_link), repeat('d',64)) ->> 'createdAt')::timestamptz,
  (select selection.created_at
     from site_private.shared_selections selection
    where selection.token = (select (result->>'token')::uuid from dated_link)),
  'a data devolvida e a da criacao registrada'
);

select * from finish();
rollback;
