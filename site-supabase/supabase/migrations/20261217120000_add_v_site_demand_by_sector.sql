-- Z-288 · Prova social agregada: o que empresas de cada setor pedem
-- Decisão registrada em docs/decisoes/2026-12-17-zd-09-view-prova-social.md.
--
-- Por que não nasce no BD Gold: setor é preenchido no formulário do site
-- (QuoteContact.sector) e pedido mora no site_private.quote_requests. O dado
-- que a view expõe nunca existiu no catálogo canônico.
--
-- O que a view NUNCA expõe: cliente, empresa, CNPJ, e-mail, telefone, valor,
-- verba, nota. Só contagem por setor × categoria, e só a partir de 5 pedidos —
-- abaixo disso identificar a empresa é trivial.

create or replace view public.v_site_demand_by_sector
with (security_invoker = true) as
with demand as (
  select
    -- Minúsculas e sem acento: "Fabricação de cosméticos" e "fabricacao de
    -- cosmeticos" são o mesmo setor. O site manda o texto livre do formulário.
    translate(lower(btrim(q.request_metadata #>> '{sector}')),
      'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn') as sector,
    i.product_slug as category,
    q.id
  from site_private.quote_requests q
  join site_private.quote_items i on i.quote_request_id = q.id
  where q.status <> 'spam'
    and q.client_submitted_at >= now() - interval '90 days'
    and length(btrim(q.request_metadata #>> '{sector}')) between 2 and 120
)
select
  sector,
  category,
  count(distinct id)::integer as orders,
  90 as window_days
from demand
group by sector, category
having count(distinct id) >= 5;

comment on view public.v_site_demand_by_sector is
  'Z-288: contagem de pedidos por setor informado e categoria de SKU nos ultimos 90 dias. Sem dado de cliente; linhas com menos de 5 pedidos ficam fora.';

revoke all on public.v_site_demand_by_sector from public;
grant select on public.v_site_demand_by_sector to anon, authenticated, service_role;

-- Sem setor gravado nos pedidos, a view não tem linha nenhuma — e é isso que
-- a Z-289 deve encontrar: "sem dado ainda", nunca número inventado.
