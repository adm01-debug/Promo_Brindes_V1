-- Z-288: v_site_demand_by_sector — contagem por setor x categoria, piso de 5 pedidos
-- e nenhuma coluna de cliente.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(10);

select has_view('public', 'v_site_demand_by_sector', 'a view existe');
select columns_are(
  'public', 'v_site_demand_by_sector', array['sector', 'category', 'orders', 'window_days'],
  'so quatro colunas: setor, categoria, contagem e janela'
);
select hasnt_column('public', 'v_site_demand_by_sector', 'company', 'nunca o nome da empresa');
select hasnt_column('public', 'v_site_demand_by_sector', 'email', 'nunca e-mail');
select hasnt_column('public', 'v_site_demand_by_sector', 'phone', 'nunca telefone');
select hasnt_column('public', 'v_site_demand_by_sector', 'cnpj', 'nunca CNPJ');
select hasnt_column('public', 'v_site_demand_by_sector', 'notes', 'nunca a observacao do pedido');
select table_privs_are(
  'public', 'v_site_demand_by_sector', 'anon', array['SELECT'],
  'anon so le'
);

do $seed$
declare
  g integer;
  pedido uuid;
  setor text;
  slug text;
begin
  for g in 1..9 loop
    setor := case when g <= 6 then 'Industria' else 'Varejo' end;
    -- Metade com acento e maiúscula: a view tem que somar igual.
    if g <= 3 then setor := 'Indústria'; end if;
    slug := case when g <= 6 then 'caneca-porcelana' else 'caneca-vidro' end;
    insert into site_private.quote_requests
      (client_request_id, request_hash, source, contact_name, company, email, phone,
       client_submitted_at, request_metadata)
    values
      ('z288-pedido-' || g, repeat('a', 64), 'site-promo-brindes', 'Fulano ' || g, 'Empresa ' || g,
       'fulano' || g || '@exemplo.com', '1199999' || lpad(g::text, 4, '0'),
       now() - interval '10 days', jsonb_build_object('sector', setor))
    returning id into pedido;
    insert into site_private.quote_items
      (quote_request_id, position, source_product_id, item_key, product_slug,
       product_name_snapshot, sku_snapshot, quantity, minimum_quantity_snapshot)
    values
      (pedido, 1, 'produto-0001', 'z288-pedido-' || g, slug, 'Produto ' || slug, 'SKU-' || g, 100, 50);
  end loop;
end
$seed$;

select is(
  (select orders from public.v_site_demand_by_sector where sector = 'industria' and category = 'caneca-porcelana'),
  6,
  'seis pedidos do mesmo setor e produto viram uma linha com 6'
);

select is(
  (select count(*) from public.v_site_demand_by_sector where sector = 'varejo'),
  0::bigint,
  'setor com menos de 5 pedidos do mesmo produto fica fora'
);

rollback;
