# Views do BD Gold lidas pelo site: técnicas por produto (Z-148)

Projeto canônico `doufsxqlfjyuvxuezpln`, conferido somente por leitura em 26/12/2026 (MCP
`SUPABASE - GESTÃO DE PRODUTOS` e uma leitura REST com a chave pública). Nada foi criado nem
alterado no banco.

## `public.v_site_product_techniques`

| Coluna | Tipo | Origem na definição viva |
| --- | --- | --- |
| `sku` | text | `products.sku` |
| `tecnica` | varchar | `tabela_preco_gravacao_oficial.codigo_tabela` |
| `nome_amigavel` | varchar | `tabela_preco_gravacao_oficial.nome` |
| `area` | text | `print_area_techniques.location_code` |
| `area_nome` | text | `print_area_techniques.location_name` |
| `cores_maximas` | int4 | `tabela_preco_gravacao_oficial.max_cores` |
| `minimo_unidades` | int4 | menor `quantidade_minima` de `tabela_preco_gravacao_oficial_faixa` |
| `prazo_dias_uteis` | int4 | constante `0` |

Filtros da view: `print_area_techniques.is_active` e `tabela_preco_gravacao_oficial.ativo`. Não há
coluna de custo, preço, margem ou fornecedor.

Permissão: `anon` e `authenticated` têm `SELECT`; `anon` não tem escrita.

## O que há nela

- 27.908 linhas, 4.175 SKUs, 49 técnicas; nenhuma chave `(sku, tecnica, area)` repetida.
- Os 4.175 SKUs existem em `v_site_products_public` (8.147 linhas). Os demais produtos não têm
  técnica cadastrada: a página precisa tratar "sem técnica" como camada ausente.
- `area_nome` nulo em 732 linhas. `cores_maximas` vai de 1 a 10.

## Limites para quem for consumir (Z-149 em diante)

- `prazo_dias_uteis` é sempre `0`, que significa "não mapeado". Nunca mostrar "0 dias úteis".
- `minimo_unidades` é `1` em todas as linhas.
- A view não filtra `products.is_active`. Hoje nenhum SKU fora da vitrine aparece, mas nada garante.
- A view não tem `security_invoker` nem `security_barrier` (dono `postgres`): roda com a permissão
  do dono e não passa pelo RLS das tabelas de origem. Mudar isso é DDL no V4, decisão do dono.
- A D16 pedia `personalization_techniques`: a view nova não expõe `id` nem código daquela tabela, e
  `v_personalization_techniques_public` continua separada. A unificação não está feita.

## Migration espelho

O ledger do BD Gold registra `20261212010000_create_site_views_zd09`,
`20261223100000_restaura_v_products_min_price_e_views_site` e `20261227170000_linter_views_e_backups`.
A busca de código no `Promo_Gifts_V4` encontra a view em
`supabase/migrations/20261212010000_create_site_views_zd09.sql`; o conteúdo do arquivo não foi lido
(repositório fora do escopo desta sessão) e o ledger não guarda o texto SQL.

## Vigilância

`npm run check:catalog-contract` passa a conferir as oito colunas, os tipos e a leitura anônima, numa
amostra de 1.000 linhas. O script só roda no workflow `catalog-contract.yml` (diário e manual); não
faz parte de `release.yml` nem de `quality.yml`, então não bloqueia release.

Em 26/12/2026 a sonda já falhava antes da etapa das técnicas, na de produtos: 156 produtos de
`v_site_products_public` têm objetos (500 itens) dentro de `colors`, que o contrato exige como texto.
A execução agendada de 25/12 falhou com essa mesma mensagem; as de 20 a 24/12 também falharam (motivo
de cada uma não conferido). Enquanto isso não for resolvido, a execução diária para antes de chegar
às técnicas. A função das técnicas, chamada sozinha contra o banco vivo, passou.
