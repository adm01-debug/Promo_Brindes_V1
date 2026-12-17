# Views


## public.v_site_demand_by_sector (view)

| campo | valor |
|---|---|
| owner | postgres |
| security_invoker | sim |
| opções | security_invoker=true |
| depende de | site_private.quote_items, site_private.quote_requests |
| populada | n/a |
| comentário | Z-288: contagem de pedidos por setor informado e categoria de SKU nos ultimos 90 dias. Sem dado de cliente; linhas com menos de 5 pedidos ficam fora. |


```sql
WITH demand AS (
         SELECT translate(lower(btrim(q.request_metadata #>> '{sector}'::text[])), 'áàâãäéèêëíìîïóòôõöúùûüçñ'::text, 'aaaaaeeeeiiiiooooouuuucn'::text) AS sector,
            i.product_slug AS category,
            q.id
           FROM site_private.quote_requests q
             JOIN site_private.quote_items i ON i.quote_request_id = q.id
          WHERE q.status <> 'spam'::text AND q.client_submitted_at >= (now() - '90 days'::interval) AND length(btrim(q.request_metadata #>> '{sector}'::text[])) >= 2 AND length(btrim(q.request_metadata #>> '{sector}'::text[])) <= 120
        )
 SELECT sector,
    category,
    count(DISTINCT id)::integer AS orders,
    90 AS window_days
   FROM demand
  GROUP BY sector, category
 HAVING count(DISTINCT id) >= 5;
```
