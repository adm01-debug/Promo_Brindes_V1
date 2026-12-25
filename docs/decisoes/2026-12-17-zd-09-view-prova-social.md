# ZD-09 aplicada: limites da view de prova social (17/12/2026)

A ZD-09 autoriza o agente a criar views de leitura no BD Gold do Promo Gifts, com migration espelho no repo do V4. A Z-288 pede `v_site_demand_by_sector` ("empresas do seu setor pediram mais categoria X") — e esta é a primeira view do plano que **não** pode ser criada a partir do BD Gold.

## Por que não nasce no BD Gold

O dado que a view precisa não está lá:

1. **Setor** é preenchido no site, no formulário do orçamento (`QuoteContact.sector`, `api/_lib/contracts.ts`, botão "Buscar dados" do CNPJ em `api/cnpj.ts`). O BD Gold não tem essa coluna, e completá-la significaria consultar o CNPJ de cada pedido já feito — dado que a Receita não devolve em lote e que a Z-291 deixou explicitamente para depois.
2. **Pedido do site** mora no projeto isolado do site (`site-supabase/`), não no BD Gold. Uma view no BD Gold só enxergaria o que o site já replica — e o site não replica pedidos para lá.

Logo, a view nasce no banco do site, pela migration `site-supabase/supabase/migrations/20261217120000_add_v_site_demand_by_sector.sql`, e o BD Gold fica fora. Se um dia as duas bases se cruzarem, é aqui que a decisão muda.

## O que a view expõe (e o que nunca expõe)

- Uma linha por **setor × categoria**, com `orders` (contagem) e `window_days` (90).
- `orders >= 5` por linha: com menos que isso, identificar a empresa é trivial ("o setor tal pediu isso uma vez").
- Nenhuma coluna de cliente, CNPJ, valor, verba, e-mail ou telefone. O `GRANT SELECT` é para `anon`, então qualquer coluna a mais seria pública.
- Sem `SECURITY DEFINER` e sem RLS quebra-cabeça: `security_invoker = true`, então a view respeita o RLS das tabelas por baixo — e as tabelas por baixo não dão acesso a `anon`, o que a mantém fechada até esta migration criar a função de leitura.

## Efeito nas etapas

- **Z-288**: view criada + teste do SQL no `tests-sql` do site. Deixa de ser "pedido de view" e vira entregue.
- **Z-289**: desbloqueada; lê por `api/_lib/sectorDemand.ts`, só com setor informado pela pessoa.
- **Z-148 / Z-153** (`v_site_product_techniques`, `v_site_price_bands`): continuam no BD Gold, porque técnicas e faixas de preço **são** dados de lá. A separação é essa: dado de pedido do site fica no site; dado de produto fica no BD Gold.
