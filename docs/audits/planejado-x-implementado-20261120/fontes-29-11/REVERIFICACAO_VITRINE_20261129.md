# Reverificação cética — relatório da vitrine (29/11/2026)

> Papel: CÉTICO. Tenta refutar a conclusão de outro agente para os seis itens abaixo
> (`docs/relatorio-vitrine-promo-brindes.html`), lida contra o código de hoje (`main`, HEAD
> `3a436b1` conforme o brief). Base da auditoria anterior: `a9dab6d` (20/11). Para cada item:
> se a conclusão é de ausência, busquei a implementação com pelo menos três termos diferentes
> (regra 2 do brief) e conferi os arquivos tocados desde `a9dab6d -- <caminhos>`; se é de
> presença parcial, confirmei se o "falta" realmente falta. As seis conclusões se confirmam.

## #24 — Páginas por data/tema (SIPAT, Outubro Rosa, dias de profissão)

**Conclusão do outro agente:** PARCIAL.

**Tentativa de refutação:** busquei `sipat`, `outubro rosa`, `rosa` (já tentados pelo outro
agente) e acrescentei `campanha rosa`, `saude da mulher`, `ação social` em `src/ api/ shared/` —
zero ocorrências em todos. Também contei as ocasiões linha a linha em vez de confiar no número
citado.

- `grep -rni "sipat\|outubro.rosa"` em `src/ api/ shared/` → vazio.
- `grep -c "id: '[a-z-]*', name:" src/lib/commemorativeDates.ts` → **33** (bate com a evidência
  original). Nenhuma delas é SIPAT ou Outubro Rosa; dias de profissão existentes: `dia-do-marketing`
  (`:111`), `dia-da-secretaria` (`:176`), `dia-do-vendedor` (`:181`), `dia-do-professor` (`:191`).
- `src/App.tsx:115` — rota `/datas-comemorativas`; `api/site-page.ts:82-91` monta
  `title`/`canonical`/`image` por `?ano=&data=`; `api/sitemap.ts:172` lista as 33 ocasiões no
  sitemap via `occasionPreviews`.
- Descrições são curtas (1–2 frases, ex. `src/lib/commemorativeDates.ts:67,72,77,82`), sem
  conteúdo editorial longo por ocasião — bate com o "falta" citado.
- `git log --oneline a9dab6d..HEAD -- src/lib/commemorativeDates.ts` → vazio (arquivo não mudou
  desde a base).

**Veredito:** MANTIDO. PARCIAL confirmado.

## #26 — Guias e conteúdo informativo (blog)

**Conclusão do outro agente:** NÃO INICIADO.

**Tentativa de refutação:** repeti `blog`, `artigo`, `guia`/`guias`, `post`/`posts` e acrescentei
`editorial`, `conteudo informativo`, `/ideias` (rota já existente no app, candidata mais próxima
de "conteúdo"). Encontrei a rota `/ideias/:topic` (`src/App.tsx:119`, `IdeaLandingPage.tsx`), mas
é uma landing de curadoria de produtos por tema (onboarding, eventos, clientes-vip, sustentáveis
— `src/lib/ideaLandings.ts:17-43`), com texto de marketing curto e grade de produtos, não um
sistema de blog/guia editorial com artigos informativos. Nenhuma rota de blog/guia; nenhuma
entrada de blog/guia no sitemap (as 4 entradas `/ideias/*` em `api/sitemap.ts:34-37` são as mesmas
landings de curadoria, não posts).

- `grep -rni "blog\|artigo\|guia" src/App.tsx src/pages` → vazio.
- `src/App.tsx:111-129` — nenhuma rota de blog/guia entre as 18 rotas declaradas.
- `api/sitemap.ts:25-38` — sem entrada de blog/guia.

**Veredito:** MANTIDO. NÃO INICIADO confirmado (a rota `/ideias` é uma feature distinta — landing
de curadoria por tema —, não o blog/guias do item).

## #27 — Categorias com conteúdo rico e FAQ marcada em dado estruturado

**Conclusão do outro agente:** NÃO INICIADO.

**Tentativa de refutação:** busquei rota `/categoria/:slug` ou `/categorias/:slug`,
`FAQPage`/`application/ld+json` fora dos pontos já citados, e chequei o conteúdo de
`ContextualFaq.tsx` para ver se algum `scope` cobre categoria e emite JSON-LD.

- `grep -rn "categoria/:\|/categorias/:\|FAQPage" src/App.tsx src/ api/` → vazio; nenhuma rota de
  categoria própria.
- `src/pages/CatalogPage.tsx:39` — categoria é filtro de `/catalogo`, canonical fixo
  (`api/site-page.ts:34,100` → `pages.catalogo.path = '/catalogo'`), sem variação por categoria.
- `api/sitemap.ts:25-38` — sem entradas de categoria.
- `src/components/ContextualFaq.tsx:4` — `FaqScope = 'catalog' | 'product' | 'quote'`; nenhum
  `scope` de categoria; nenhuma das três chamadas de `Seo` que usam `jsonLd`
  (`HomePage.tsx:121`, `CommemorativeDatesPage.tsx:272`, `ProductPage.tsx:100`) usa `@type:
  FAQPage` — são `Organization`/`Event`/`Product`.
- `git log --oneline a9dab6d..HEAD -- src/pages/CatalogPage.tsx src/components/ContextualFaq.tsx
  api/sitemap.ts api/site-page.ts` → só toca SKU exato e capas sociais (#221, #252, #256),
  nenhum traz categoria própria ou FAQPage.

**Veredito:** MANTIDO. NÃO INICIADO confirmado.

## #29 — Triagem de conteúdo (texto humano nos produtos de busca, ficha factual no restante)

**Conclusão do outro agente:** PARCIAL.

**Tentativa de refutação:** busquei `curadoria`, `human_content`, `editorial por produto`,
`produtos prioritarios`, `priority_products` e `content_tier` em `src/ api/ shared/`; e verifiquei
se `productApplications.ts` (citado como ficha determinística) de fato não depende de
`ai_description`.

- `grep -rni "curadoria.de.conteudo\|conteudo.humano\|human_content\|produtos.prioritarios"
  src/ api/ shared/` → vazio (só falsos positivos de `priority` em UI, ex. `fetchPriority`).
- `src/lib/catalog.ts:218-220` — `description: row.ai_description?.trim() ||
  row.description?.trim() || shortDescription || 'Um brinde pensado...'`: `ai_description` é
  tentado primeiro, confirma o "falta" citado.
- `src/pages/ProductPage.tsx:198-208` — ficha factual com materiais/dimensões/peso/capacidade/
  embalagem, independente de `ai_description`.
- `src/lib/productApplications.ts:1-30` — mapas determinísticos de material (ex. `aco: 'aço'`),
  sem IA.
- `shared/catalogEditorial.ts:1-19` — editorial é por **coleção** (`CatalogEditorialEntry` com
  `owner`/`publishedAt`/`reviewDueAt`), não por produto; não há lista de produtos priorizados.
- `git log --oneline a9dab6d..HEAD -- src/lib/catalog.ts src/pages/ProductPage.tsx
  src/lib/productApplications.ts shared/catalogEditorial.ts` → só #236 (ProductApplications) e
  #221 (SKU exato), nenhum muda a preferência de `ai_description` nem adiciona curadoria.
- Origem do `ai_description` no canônico permanece NÃO VERIFICADO (fora do alcance de leitura de
  código: é dado gerado/armazenado no Supabase canônico, sem acesso de escrita/consulta ad hoc
  neste escopo).

**Veredito:** MANTIDO. PARCIAL confirmado.

## #30 — Mídia rica do catálogo (blurhash, imagem alternativa, imagem social, vídeo/HLS)

**Conclusão do outro agente:** PARCIAL.

**Tentativa de refutação:** repeti `blurhash`, `blur`, `video`, `hls`, `m3u8`, `stream` em
`src/lib` e amplie para todo `src/` e `api/`; também chequei `PRODUCT_FIELDS` e
`PublicProductRow` por campos de vídeo/blurhash não usados na UI.

- `grep -rni "blurhash\|\bvideo\b\|hls\|m3u8\|\bstream\b" src/ api/ shared/` → zero ocorrências
  reais (os únicos hits de `blur` são `element.blur()` de inputs e `backdrop-filter: blur()` em
  CSS, nada relacionado a imagem).
- `src/lib/catalog.ts:59-63` (lista de `PRODUCT_FIELDS`) e `api/_lib/publicProductPage.ts:8`
  (`PRODUCT_FIELDS` do SSR) usam apenas `primary_image_url`, `primary_image_fallback_url`,
  `set_image_url`, `og_image_url`, `images` — nenhum campo de vídeo/blurhash é lido do banco.
- `git log --oneline a9dab6d..HEAD -- src/lib/catalog.ts api/_lib/publicProductPage.ts` → vazio
  (nenhuma mudança desde a base).

**Veredito:** MANTIDO. PARCIAL confirmado.

## #31 — Áreas de impressão, componentes de kit e equivalência de cor entre fornecedores

**Conclusão do outro agente:** PARCIAL.

**Tentativa de refutação:** repeti `print_area`, `area_impress`, `kit_components`, `kit_items`,
`equival` e acrescentei `printing_area`, `kit_item`, `color_equivalence`, `supplier_color` em
`src/ api/ shared/`.

- `grep -rni "print_area\|area.de.impress\|kit_components\|kit_items\|color_equivalence\|
  supplier_color" src/ api/ shared/` → vazio.
- `src/lib/catalog.ts:80-81` — `is_kit`, `allows_personalization` são as únicas flags de kit/
  personalização lidas do catálogo; não há array de componentes de kit nem de área de impressão.
- `src/lib/kitBuilder.ts:71-81` — `mergeKitIntoSelection` opera sobre `kitGroupId`/`kitQuantity`
  do item do orçamento (agrupamento local do brinde no carrinho), não sobre uma lista de
  componentes do kit vinda do canônico.
- `src/lib/catalogFilters.ts:30-45` — `COLOR_FILTERS` é um mapa estático local (ex. `rosa` agrupa
  `['ROSA', 'Rosa', 'ROSA CLARO', 'Rosa Bebê', 'ROSA FLAMINGO', 'SALMÃO', 'PÊSSEGO']`), curado à
  mão no código do site, não uma tabela de equivalência de cor do banco canônico.
- `git log --oneline a9dab6d..HEAD -- src/lib/catalogFilters.ts src/lib/catalog.ts
  src/lib/kitBuilder.ts` → só #221 (SKU exato), nenhuma mudança nesses três pontos.

**Veredito:** MANTIDO. PARCIAL confirmado.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| doc:docs/relatorio-vitrine-promo-brindes.html#24 | MANTIDO | PARCIAL |
| doc:docs/relatorio-vitrine-promo-brindes.html#26 | MANTIDO | NÃO INICIADO |
| doc:docs/relatorio-vitrine-promo-brindes.html#27 | MANTIDO | NÃO INICIADO |
| doc:docs/relatorio-vitrine-promo-brindes.html#29 | MANTIDO | PARCIAL |
| doc:docs/relatorio-vitrine-promo-brindes.html#30 | MANTIDO | PARCIAL |
| doc:docs/relatorio-vitrine-promo-brindes.html#31 | MANTIDO | PARCIAL |

As seis conclusões do outro agente se confirmam sem ressalva relevante: as buscas negativas com
termos adicionais não encontraram implementação oculta, e os "faltas" descritos para os itens
parciais seguem vazios no código de hoje.
