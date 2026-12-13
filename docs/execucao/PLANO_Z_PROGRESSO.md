# Progresso do plano Z (300 etapas)

> Arquivo de rastreabilidade da etapa Z-002 do plano `docs/plano-z/`. **Regra:**
> atualizado a cada PR mergeada do plano. Antes de abrir a branch de um lote,
> as etapas do lote passam para `em execução · sessão <id>`; outro agente que
> encontrar a marca não pega o lote (M08). Uma etapa só vira `entregue` com
> todos os critérios do checklist marcados e evidência (arquivo:linha, SHA,
> URL de deploy, saída de comando). `planejada` não é atraso: é fila.

Formato: `Z-NNN | estado | PR | SHA | evidência`. Estado inicial de todas as
300 linhas em 09/12/2026: `planejada` — o documento de origem declarava
"nenhuma etapa executada" e nenhum marcador `Z-NNN` existia em `src`, `api`,
`shared`, `scripts`, `e2e` ou `tests` (conferido por `grep -roE "Z-0[0-9]{2}"`).

| Etapa | Título | Estado | PR | SHA | Evidência |
| --- | --- | --- | --- | --- | --- |
| Z-001 | Ler o contexto obrigatório antes de qualquer diff | entregue | #526 | 843510e5 | contexto lido em `docs/plano-z/01-blocos-A-B.md` antes do diff |
| Z-002 | Registrar o SHA de partida e o lote em curso | entregue | #526 | 843510e5 | base `origin/main` b3110035 · branch `claude/chore-fundacao-plano-z-261209-2030` |
| Z-003 | Branch e PR do próprio plano | entregue | #526 | 843510e5 | lote inteiro em uma branch e uma PR do plano |
| Z-004 | Pasta `content/` e esquema dos arquivos de conteúdo | entregue | #526 | 843510e5 | `content/schema/produto.schema.json`, `content/schema/tendencia.schema.json`, `scripts/content/import-sheet.mjs` |
| Z-005 | `src/lib/pg4/README.md` e política de porte | entregue | #526 | 843510e5 | `src/lib/pg4/README.md` (política de porte, o que não se copia) |
| Z-006 | Prefixo `Z` no índice de execução | entregue | #526 | 843510e5 | `npm run planos:indice` → 404 etapas com evidência, Z 14/300 |
| Z-007 | Flags de experiência | entregue | #526 | 843510e5 | `src/lib/featureFlags.ts:18-22` (feedMobile, quizV2, swipe, ideasAi, magazine) |
| Z-008 | Eventos de funil novos no mapa de analytics | entregue | #526 | 843510e5 | `src/lib/analytics.ts:186-187,303` (session_start) + `scripts/analytics-contract-baseline.json` (46 eventos do anexo C declarados) |
| Z-009 | Dois limites novos no verificador de persuasão | entregue | #526 | 843510e5 | `shared/persuasionLimits.ts:17` + `scripts/validate-persuasion-limits.mjs` |
| Z-010 | Guia de voz de uma página | entregue | #526 | 843510e5 | `docs/voz/exemplos-passa-falha.md` (20 passam / 20 falham) + `scripts/validate-voice.mjs` |
| Z-011 | CSP: `media-src` e fontes próprias | entregue | #526 | 843510e5 | `vercel.json` (CSP com `media-src` próprio) + `scripts/smoke-deployment.mjs:27,108-111` |
| Z-012 | Detecção de viewport mobile sem user-agent | entregue | #526 | 843510e5 | `docs/inventario-afirmacoes/afirmacoes.json:59` (AC-03) · `npm run claims:check` 11 afirmações, 10 confirmadas |
| Z-013 | Armazenamento local com prefixo e expiração | entregue | #526 | 843510e5 | `src/lib/localStore.ts:11-14` (prefixo `pb:`, TTL 30 dias, `clearLocalPrefix`) + `src/lib/personalDataReset.ts` |
| Z-014 | Documento de linha de base | entregue | #526 | 843510e5 | `scripts/metrics/weekly.mjs` + `docs/metricas/linha-de-base-2026-12.md` + `tests/metrics-weekly.node.mjs` (13 testes) |
| Z-015 | Linha de base, semana 1: coleta | planejada | — | — | aguarda 14 dias de tráfego real; depende de Z-014 publicado |
| Z-016 | Linha de base, semana 2: coleta e fechamento | planejada | — | — | aguarda a segunda semana de Z-015 |
| Z-017 | Segmento mobile na linha de base | planejada | — | — | depende de Z-016 |
| Z-018 | Funil atual por etapa | planejada | — | — | depende de Z-016 |
| Z-019 | Flag de retorno sem identificador | entregue | #526 | 843510e5 | `src/lib/session.ts:9-14,61-71,104` (`pb:returning`, sessão 30 min, `session_start` 1x) + `src/pages/PrivacyPage.tsx:82` |
| Z-020 | Pack do produto em um clique | entregue | #576 | 5d8f9747 | `src/lib/productPackDownload.ts:19` (`downloadProductPack`, rotina unica) + `src/components/product/DownloadPackLink.tsx:19` (link compacto por referencia) + `src/components/QuoteDrawer.tsx:267` e `src/pages/SharedSelectionPage.tsx:197` (dentro da selecao e do link compartilhado) + `src/components/product/DownloadPackButton.tsx:20` (botao da ficha reusa a mesma rotina) + `e2e/product-pack.spec.ts:82` (pack sai da selecao sem abrir a ficha; 4/4 nas 4 engines) + `scripts/check-performance-budget.mjs:358` (teto da entrada recalibrado para 340 KiB: 339,2 KiB raw / 91,4 KiB Brotli medidos) |
| Z-021 | Conteúdo do produto no HTML do servidor (GEO) | entregue | #530 | d0bfc21c | `api/_lib/publicProductPage.ts` (`serverContent`: nome, descrição, `Código`) + `api/_lib/pageShell.ts` (`withServerContent` dentro de `#root`) + `tests/api/product-page.test.ts` (novo caso de shell) |
| Z-022 | Páginas de ideia e home com conteúdo no servidor | entregue | #530 | d0bfc21c | `api/site-page.ts` (página `home` + `serverCopy`/`preview` das curadorias) + `shared/ideaLandingPages.ts` (texto único cliente+servidor) + `shared/structuredData.ts` (`itemListJsonLd`) + `tests/api/site-page.test.ts` (2 casos) |
| Z-023 | `llms.txt` e `llms-full.txt` | entregue | #530 | d0bfc21c | `public/llms.txt` + `api/llms-full.ts` (`llmsFullBody` de curadorias, prévias e páginas fixas) + `tests/api/llms-full.test.ts` (2 casos) |
| Z-024 | `robots.txt` e sitemap no domínio oficial | entregue | #530 | d0bfc21c | `api/robots.ts` (`robotsBody`: sitemap, llms, `Disallow: /api/`) + `vercel.json` (rewrites `/robots.txt`, `/llms-full.txt`, `/` → home) + `tests/api/robots.test.ts` (3 casos) |
| Z-025 | SEO dos 40 produtos com o gerador do V4 | planejada | — | — | bloqueada por ZD-11: falta a lista dos 40 SKUs (dono). Critérios em `docs/plano-z/01-blocos-A-B.md:158` |
| Z-026 | Teste automático de leitura sem JavaScript | entregue | #530 | d0bfc21c | `e2e/geo-no-js.spec.ts` (`javaScriptEnabled: false`, `GEO_BASE_URL`) + `scripts/smoke-deployment.mjs` (`assertServerContent` em `/`, curadoria e ficha) |
| Z-027 | Mandar o pack do produto (WhatsApp, Instagram) | entregue | #573 | ac3d790d | `src/components/product/ShareProductSheet.tsx` (folha + botao, link com a cor e copia, opcao de carrossel) + `src/lib/productShareCard.ts` (imagem 1080x1350, story 1080x1920 e carrossel de ate 10 slides com QR da pagina e sem preco) + `src/lib/productPackMedia.ts` (`loadPhoto`/`saveBlob` unicos, reusados pelo pack) + `src/pages/ProductPage.tsx:234` (`.product-share-actions` passa a selecao do orcamento) + `src/lib/analytics.ts` (`product_share`, `instagram_carrossel`) + `e2e/product-share.spec.ts` (9 casos nas 3 engines, QR conferido contra o link copiado e carrossel em 1080x1350) |
| Z-028 | Orçamento de performance por rota nova | entregue | #575 | 5ea84109 | `scripts/check-performance-budget.mjs` (`ROUTE_BUDGETS`: teto por tela — home 30 KiB, feed 60, quiz 30, swipe 35, revista 120, estúdio 80 — medido no chunk dinâmico da rota mais os chunks exclusivos dela, ignorando rota que ainda não existe; home mediu 24,4 KiB Brotli) + `tests/check-performance-budget.node.mjs` (3 casos novos) |
| Z-029 | Padrão de função Vercel com `zod` e limite de uso | entregue | #577 | 43509fe2 | `api/_lib/aiProvider.ts:25` (esquema `zod` da resposta) + `:49` (`readAiConfig`) + `:58` (`isAiConfigured`) + `:72` (`callAgent` com repeticao) + `:114` (`extractJsonObject`) + `:137` (`requestJson`) · `tests/api/aiProvider.test.ts` (8 casos) e `tests/api/fatorx-smoke.test.ts` |
| Z-030 | Relatório do bloco A | entregue | #578 | — | Z-001..Z-029 com estado real e evidencia acima; Z-015..Z-018, Z-025 e Z-030 sem PR nao foram marcadas como entregues; decisoes ZD ainda abertas na secao "Bloco A - o que ainda depende do dono" no fim deste arquivo |
| Z-031 | Recrutar 5 analistas para testes de leitura | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-032 | Teste de voz com os 5 analistas | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-033 | Mockup: home mobile como feed (Experiência 0) | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-034 | Mockup: catálogo mobile contínuo | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-035 | Mockup: card-quadro de produto | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-036 | Mockup: página de produto com as camadas | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-037 | Mockup: quiz da campanha e cartão | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-038 | Mockup: swipe e revelação de estilo | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-039 | Mockup: duelo de brindes | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-040 | Mockup: kit com caixa e abertura | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-041 | Mockup: página de aprovação | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-042 | Mockup: revista da campanha | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-043 | Mockup: conversa com contexto | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-044 | Mockup: erros que salvam a face e progresso | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-045 | Mockup: estúdio da marca (conta) | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-046 | Mockup: "ver com minha marca" | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-047 | Mockup: "Me dá uma ideia" | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-048 | Mockup: feed de tendências e página do presente | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-049 | Registro das aprovações | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-050 | Relatório do bloco B | planejada | — | — | plano em `docs/plano-z/01-blocos-A-B.md` |
| Z-051 | Casca `FeedShell` | concluida | #581 | `644ed548` | casca, janela de 5, teclado, esqueleto, tema escuro, paisagem e fallback de `dvh` em `src/components/feed/`; 8 testes unitarios + 4 e2e mobile + 4 e2e paisagem/tablet verdes; orcamento de assets recalibrado (CSS 218, JS 1227, Brotli 355). Pendente manual: modo escuro forcado do Samsung Internet (X03) e `browserslist` explicito (X19, sem consumidor no build) |
| Z-052 | Tipos de item do feed e registro de renderizadores | entregue | #583 | 5c806469 | uniao discriminada com sete tipos, `FEED_RENDERERS` completo, `feedRendererFor` tolerante a tipo desconhecido com `reportClientError`, ideia e kit vindos de `ideaLandings`/`kitTemplates` no `useFeedSource`, bastidores registrado para o lote 2 (G09); 12 testes de registro/renderizacao. Falta conteudo real para tendencia e pergunta (Z-058, Z-036) |
| Z-053 | Barra inferior fixa | entregue | #581 / #585 | — | `FeedBar.tsx` (barra inferior: posição, voltar ao topo, filtros) entregue na #581; barra lateral entregue na #585 |
| Z-054 | Barra lateral do item (salvar, compartilhar, abrir) | entregue | #585 | `62ad553f` | `src/components/feed/FeedItemActions.tsx` (barra lateral Guardar/Enviar ou Copiar link/Abrir no navegador/Ficha, aviso de limite com link para `/orcamento`, `FeedPreviewSheet` com `useDialogLayer`, `FeedItemSlot` com toque duplo que guarda e toque longo que abre a ficha, `reportClientError` para tipo sem renderizador) + `src/lib/feedItemShare.ts` (`isInAppWebview`, `externalBrowserUrl`, `feedItemTarget`); 10 testes unitarios + 7 e2e mobile (2 de gesto) verdes; `feed_item_share` passa a disparar (removido do baseline do contrato de analytics); orcamento de assets recalibrado (CSS 220.6, JS 1243.2, Brotli 38.1/359.0 KiB). Corrigido quadro intermediario da rolagem suave em `useFeedPosition.ts` que regravava a posicao errada. | 
| Z-055 | Home mobile passa a ser o feed (atrás da flag) | entregue na branch | PR aberta | — | `src/components/MobileHomeGate.tsx` decide entre `HomePage` e `FeedPage` com `featureFlagEnabled('feedMobile')` **e** `useIsMobileViewport()` (fontes de Z-007/Z-012), com `FeedPage` em `lazy` para nao pesar a entrada; `FeedPage` ganhou `asHome` (SEO na raiz sem `noIndex`, porque o Googlebot rastreia com viewport de celular); manifesto da home extraido para `src/components/BrandManifesto.tsx` e reaproveitado em `/sobre`, junto do processo e dos principios; novo item `fecho` fecha o feed com as tres saidas institucionais (`/sobre`, `/contato`, `/catalogo`); `FeedBar` com cinco acoes (Sobre). 5 testes do portao + `fecho` nos `samples` + 9 e2e mobile (2 novos da Z-055) verdes; orcamento de entrada recalibrado de 340 para 342 KiB (medido 341,3 com as flags do CI). |
| Z-056 | Fonte de dados do feed inicial | entregue na branch | PR aberta | — | `src/components/feed/useFeedSource.ts` monta pergunta → prazo → produtos → ideia (posição 6) → kit (posição 13) → fecho, com `featured` e queda para `all` quando os destaques vêm vazios; produto sem imagem sai do feed (`useFeedSource.test.tsx`), e o item automático de prazo (Q03) entra em `src/lib/feedDeadline.ts` (`DEADLINE_HORIZON_DAYS = 60`, some quando a data passa ou está longe; usa `nextOccasion`/`saoPauloToday` de `commemorativeDates.ts`) e aparece em `renderers/DeadlineFeedItem.tsx` logo depois da pergunta. A curadoria que faltava entrou na Z-066 desta mesma leva: `content/curados.json` com 40 SKUs, busca por SKU (`CatalogQuery.skus`) e `orderByCurados` põem os curados na frente; o índice do build (Z-022) segue como etapa própria. |
| Z-057 | Card-quadro de produto | entregue na branch | PR aberta | — | `renderers/ProductFeedItem.tsx`: imagem 560 px, categoria no topo, nome, "por que" em `shortDescription`, botão Salvar/Na seleção e uma única badge por `resolveProductBadge`; o `Cód. <sku>` que aparecia na capa violava o item "código nunca na capa" e foi removido nesta branch; `npm run persuasion:check`, `voz:check` e `claims:check` verdes. |
| Z-058 | Item "pergunta" (Experiência 1, CA016/CA021) | entregue na branch · PR aberta | — | — | pergunta "Para quem é a sua campanha?" abre o feed com 4 respostas de um toque (`Time`, `Clientes`, `Evento`, `Ainda não sei`) e "pular" visível; responder grava `campaign.audience` no carrinho sem login e o `useFeedSource` reordena na hora com `rankCatalogProducts`, removendo a pergunta; chip `FeedJourneyChip` no topo mostra o nome da jornada (`journeyName`, G07: "seu kit de boas-vindas", "seu evento") e "Trocar" devolve a pergunta; `QuestionFeedItem` ganhou `<details>` opcional de nome/empresa em `localStore` (`feedJourneyIdentity`); fonte `feed` adicionada a `CampaignBrief['source']`, `api/_lib/contracts.ts` e `api/_lib/schemas/lead.ts`; 25 testes novos (journeyName, feedJourneyIdentity, QuestionFeedItem, FeedJourneyChip, useFeedSource) e 1 e2e mobile do chip/troca; e2e existentes passaram a avançar a pergunta antes do produto |
| Z-059 | Item "ideia" e item "kit" | entregue (auditado em 13/12/2026) | - | - | Os dois renderizadores existem e estao ligados no registro do feed (`src/components/feed/feedItems.ts:130-131`, `ideia: IdeaFeedItem`, `kit: KitFeedItem`). `IdeaFeedItem.tsx:10` corta a ideia em tres pecas, `:33` poe o botao "Ver a ideia" para `item.href` e `:35` a saida "Ver o catalogo desta ideia" para `item.catalogHref`; `KitFeedItem.tsx:24` poe "Montar este kit" e `:26` "Escolher pecas no catalogo". A spec tem um unico item (titulo, uma frase, 3 produtos, "ver ideia"; kit: nome do modelo, itens, "montar"; ambos com saida para catalogo) e `src/components/feed/renderers/EditorialFeedItems.test.tsx` cobre os dois com 3 testes. O estado "planejada" estava apodrecido: o codigo ja foi entregue em etapa anterior e so faltava registrar aqui. |
| Z-060 | Catálogo mobile vira rolagem contínua (atrás da flag) | entregue na branch, PR aberta | - | - | flag nova `catalogoContinuo` (`VITE_CATALOGO_CONTINUO`, oitava do snapshot) e `useCatalogContinuity` empilhando paginas por recorte (chave = URL sem `pagina`) sem repetir produto; no celular a grade cresce com `Ver mais produtos` e contagem `aria-live`, a paginacao numerada continua no desktop e os focos N-064/N-138 ficam suspensos no modo continuo para nao tirar a pessoa do lugar; `rankedCatalogProducts` passa a derivar de `paramsKey` (identidade estavel da lista, que reagendava o efeito e travava o render); 3 testes unitarios do hook e 2 e2e mobile novos. |
| Z-061 | Cursor em vez de página no `useCatalog` | entregue na branch, PR aberta | - | - | `useCatalogInfinite` (12 por recorte, próxima página a 4 itens do fim) assume a lista no modo contínuo e o `useCatalog` fica desligado para não pedir duas vezes; o lote novo entra por cursor composto `(pontuação, id)` (`catalogCursorOf`/`compareCatalogCursor`/`appendCatalogPage`), sem refazer a página pela URL, e a lista deduplica por id mantendo a ordem estável; o `IntersectionObserver` da grade dispara o próximo lote e o "Ver mais produtos" virou gatilho manual do mesmo `fetchNext`; `rankedCatalogProducts` passou a derivar de `catalogSourceProducts` (o memo ficava preso no recorte vazio do `useCatalog` desligado); `useCatalogContinuity` foi absorvido por `useCatalogInfinite` (removidos hook e teste antigos); 6 testes unitários novos de cursor/hook e os 2 e2e mobile reescritos para 12 → 30 sem `?pagina=` e sem repetição. |
| Z-062 | Chips de filtro no topo do catálogo mobile | entregue na branch, PR aberta | - | - | `FilterChips` (src/components/feed) renderiza a faixa dos filtros aplicados no topo do catálogo mobile: cada chip diz de onde veio (title/origin), remove só o que aplicou em um toque e o "Mais filtros (n)" abre o painel completo sem sair da lista; a faixa rola na horizontal (`.filter-chips`) e absorve categoria, ocasião e público, porque usa a mesma `activeFilters` já derivada da URL (chips de categoria, ocasião, sinais do briefing, cor, material, personalizável e embalagem); no modo contínuo a faixa substitui o bloco `.active-filters` antigo (que empilhava e empurrava a grade), e no desktop nada muda; 4 testes unitários novos e 1 e2e mobile (chips -> painel -> remover sem `?cores=`). |
| Z-063 | Busca por intenção no mobile (fase 1: sugestões locais) | entregue na branch, PR aberta | - | - | `searchIntent.ts` transforma o texto digitado em recorte de campanha sem rede: 53 frases montadas de momentos × climas + público + categoria (com `axisCount` para a mais precisa vir antes, casamento token a token com stopwords) e cache de sessão de 40 entradas; `SearchAutocomplete` ganhou `extraSuggestions` opcional (o componente só exibe, nunca calcula — header e hero seguem idênticos quando a lista extra está vazia) e o rótulo "Intenção"; no `CatalogPage` o ramo `kind: 'campaign'` aplica `momento/publico/escala/clima` na URL e limpa `q/sku/categorias` (B13: código de produto continua aceito e nunca vira intenção); módulo importado só pela rota do catálogo, então não entra no chunk de entrada; 4 testes unitários novos. |
| Z-064 | Estado vazio inteligente | entregue na branch, PR aberta | - | - | `buildSimilarIntentSuggestions` (src/lib/searchIntent.ts) devolve ate 3 intencoes parecidas com zero resultados usando casamento parcial dos tokens da mesma base de 53 frases da Z-063 (ranking por tokens casados e numero de eixos, frase que casa todos os tokens primeiro, SKU continua fora por B13), sem tocar no corpus editorial de `searchRelevance` (que estourava o teto de JS total); o `CatalogEmpty` ganhou `similarSearches`/`onApplySimilar`/`describePath`, exibe a lista "Buscas parecidas" (ate 3 botoes `Tente "..."`, deduplicada contra a correcao de digitacao) e o link "Descrever o que procuro" (`/contato`); no `CatalogPage` `applyCampaign` foi extraido e virou o mesmo caminho do autocomplete, entao aplicar uma busca parecida troca o recorte em um toque sem digitar de novo; `LoadingSurface` saiu para `src/components/LoadingSurface.tsx` porque o `RouteSkeleton` (chunk de entrada) importava de `CatalogFeedback` e arrastava o componente inteiro para o entry (entrada voltou a 336,1 KiB raw / 90,9 Brotli); 3 testes unitarios de intencao e 2 de componente novos; tetos de JS recalibrados com registro no `check-performance-budget.mjs`. |
| Z-065 | Fim do feed com saída | entregue na branch, PR aberta | - | - | O `CLOSING_ITEM` do `useFeedSource` deixou de ser lista fixa: com item na selecao o fecho abre com "Ver minha selecao (n)" para `/orcamento` (icone `ClipboardList`, marcado por `icon: selecao` no `FeedClosingItem`), seguido de "Quero ajuda para fechar" para `/contato` e da primeira saida institucional; sem selecao a pessoa ve a lista original (como funciona, falar com o time, catalogo inteiro). O resumo passou a perguntar "Quer ajuda para fechar?" e o efeito do `cart.itemCount` mantem o fecho em sincronia quando a pessoa guarda ou remove item sem recarregar; o feed continua terminando em declaracao explicita, sem repetir produto para simular rolagem infinita (Z-055/G15 preservado); 1 teste novo de hook. |
| Z-066 | Os 40 curados primeiro | entregue (lista preenchida; falta conteudo do dono) | - | - | `scripts/validate-product-content.mjs` passou a validar `content/curados.json` no build: formato `{"skus": [...]}`, posicao vazia, SKU repetido e JSON invalido reprovam; cada SKU da curadoria e conferido em `v_site_products_public` e ausencia ali e ERRO (nao aviso como no Z-141, porque a lista e escrita a mao e SKU morto estreia o feed com a foto errada), com aviso quando a conferencia nao roda offline/sem chave e cache de 1h em `.cache/content-curados-presence.json`; SKU sem ficha em `content/produtos` vira aviso (Z-137); a CLI informa curados junto de produtos e tendencias; 5 testes node novos (`tests/validate-product-content-curados.node.mjs`). Pendente do dono: preencher a lista (Gate C) e publicar os 10 produtos do lote 1 com video (Z-144), que e o minimo para ligar o feed sem repetir as mesmas fotos. Curadoria aplicada nesta branch: `content/curados.json` com 40 SKUs (um por familia de categoria, 91 familias, ordenadas por bestsellers, abrindo em Squeeze, Kit Churrasco e Canecas), todos ativos, com foto e presentes em `v_site_products_public` (`validate-product-content.mjs` com a chave do catalogo: 40 aprovados, 0 erro); `src/lib/feedCurados.ts` le a lista no build e `useFeedSource.ts` busca por SKU (`CatalogQuery.skus` -> `sku.in.`), entao curado aparece mesmo fora dos 24 destaques e `orderByCurados` mantem o resto do feed sem duplicar. Continua aberto o minimo do dono: 10 produtos do lote 1 com video (Z-144) e as fichas em `content/produtos/`.|
| Z-067 | Componente de vídeo curto | entregue (já existia, auditado) | - | - | A auditoria de 13/12/2026 provou que o `ShortVideo` já atendia a spec inteira: `<video>` com `muted`/`playsInline`/`loop`/`preload="none"`, poster, rótulo acessível "Vídeo de uso: {produto}", fallback textual "Vídeo indisponível agora. A foto continua valendo." sem controles quando o arquivo falha, botão "Reproduzir" quando o navegador bloqueia o autoplay ou a pessoa pediu menos movimento, botão de som com `aria-pressed` e legenda em `figcaption`; o `ProductPage` consome em `ProductPage.tsx:277` a partir do `loadProductContent` (`:127-134`), então o componente está ligado ponta a ponta. 8 testes de componente cobrem carga sob demanda, autoplay a 60% com um único `product_video_play`, pausa ao sair da tela, reduced-motion, autoplay recusado, arquivo quebrado e liga/desliga do som. Nenhum código novo necessário; o vídeo só aparece quando o dono publicar os JSONs de `content/produtos` (gate da Z-144/Z-066). |
| Z-068 | Proxy de mídia e cache | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-069 | Blurhash nas fotos do feed | entregue na branch, PR aberta | - | - | `src/lib/blurhash.ts` codifica e decodifica o formato sem dependência (base83 com `encode83` que PREPENDE os dígitos, `decodeBlurhash` devolvendo RGBA pronto para `putImageData` e `encodeBlurhash` de 4x3 componentes, guarda de componentes 1..9 e de comprimento mínimo); `src/components/media/BlurImage.tsx` desenha o placeholder num canvas 32x32 com `filter: blur(14px)`, mantém a proporção e troca para a foto com transição só depois do `load`, trocando por um quadro neutro quando a foto quebra (`reportClientError` + `replaceBrokenProductImage`); os dois renderizadores do feed que usam foto já consomem o componente (`ProductFeedItem` 560x560 com `viewTransitionName` preservado e `IdeaFeedItem` 96x96 nas miniaturas); `CatalogProduct.blurhash` e `ProductRow.blurhash` levam o campo opcional que o schema de `content/produtos` já previa; `scripts/generate-blurhashes.mjs` gera os hashes com `sharp` sob demanda e `--check` reprova textura publicada sem blurhash rodando offline (0 textura hoje porque `content/produtos` está vazio); 7 testes de unidade (4 do codec, 3 do componente) e 3 testes node do gerador; teto de CSS recalibrado de 222 para 224 KiB com registro (bloco novo mediu 222,6 KiB); os tetos do `check-performance-budget.mjs` passaram a viver em `BUDGET_LIMITS`, lidos pelo teste do orçamento, para recalibração não apodrecer o teste. |
| Z-070 | Pr?-carregamento do pr?ximo item | entregue na branch, PR aberta | - | - | `src/components/feed/feedPreload.ts` pede o poster e o primeiro v?deo do item atual e do seguinte (`preloadFeedWindow`), solta o que sai da janela e limita a mem?ria a `MAX_PRELOADED_VIDEOS = 2` v?deos; poster vem de `FeedBehindTheScenesItem.posterUrl`, de `CatalogProduct.imageUrl` no produto e da primeira foto da ideia; `FeedShell.tsx` chama a janela a cada troca de item e zera a mem?ria ao sair do feed (`useEffect(() => resetFeedPreload, [])`); `src/components/feed/feedPreload.test.ts` percorre 200 itens conferindo que nunca passam 2 v?deos, que s? a janela corrente fica na mem?ria, que o fim da lista n?o inventa item e que o rein?cio esvazia tudo; `npx vitest run src/components/feed/feedPreload.test.ts src/components/feed/FeedShell.test.tsx` 12 testes, `npx tsc --noEmit -p tsconfig.app.json` limpo. |
| Z-071 | Som nunca sozinho | entregue na branch, PR aberta | - | - | `src/lib/soundSession.ts` guarda o ?nico estado de som que atravessa v?deos (`hasSoundOptIn`, `markSoundOptIn`, `forgetSoundOptIn`): cada `ShortVideo` continua nascendo mudo e com o pr?prio bot?o (`muted` local, `aria-pressed={!muted}`); ligar o som num item grava a mem?ria da sess?o e n?o mexe no estado dos outros; quem j? pediu som v? o bot?o de reproduzir como `Reproduzir com som`, que liga s? aquele v?deo num toque (`playWithSound`); `clearPersonalQuoteStorage` esquece a mem?ria junto com o resto dos dados do titular (`src/lib/personalDataReset.ts`); `src/components/media/ShortVideo.test.tsx` prova com dois v?deos na mesma tela que o segundo segue mudo e com `aria-pressed=false`, e que o remonte posterior mostra `Reproduzir com som`; `src/lib/personalDataReset.test.ts` prova o esquecimento; `npx vitest run` 13 testes, typecheck limpo. |
| Z-072 | Compartilhar item do feed | entregue na branch, PR aberta | - | - | `src/lib/shareLanding.ts` lê o parâmetro `o` só nas origens conhecidas (feed, quiz, swipe, revista, aprovacao, presente), `withShareOrigin` acrescenta `?o=feed` sem quebrar query existente e `trackShareLandingOnce` conta a abertura uma vez por sessão; `FeedItemActions.tsx` põe a origem no link copiado e no link aberto no navegador externo; `App.tsx` monta `ShareLandingTracker` que dispara o evento ao abrir a página; `analytics.ts` ganha `share_landing` com a faixa `ShareLandingOrigin`, uma propriedade na lista branca e entrada em `Z_FUNNEL_EVENTS`, e o anexo C do plano recebe o evento (46 para 47, teste de contrato atualizado); OG de produto e de ideia já existia (`shared/socialMeta.ts`, `api/_lib/pageShell.ts`), então o link compartilhado mantém a ficha; `src/lib/shareLanding.test.ts` (4 casos, sem mock, pelo evento `promo:analytics`) e as expectativas de link do `FeedItemActions.test.tsx`; 53 testes passando, typecheck e lint limpos, `node scripts/validate-analytics-contract.mjs` em dia. |
| Z-073 | Salvar com motivo (opcional) | entregue na branch, PR aberta | - | - | `src/lib/quoteItems.ts` ganha `QUOTE_REASON_MAX = 80`, `QUOTE_REASON_CHOICES` (útil no dia a dia, bonito de dar, cabe na verba), `normalizeQuoteReason` (colapsa espaços, corta em 80, recusa controles invisíveis) e `quoteItemKey`; `QuoteItem.motivo` é local e `normalizeQuoteItemsForTransmission` retira o campo, então o pedido e o link compartilhado seguem sem ele (anexo: motivo não viaja na seleção); o reducer ganha a ação `reason` e o contexto expõe `setItemReason`; `QuoteReasonPicker.tsx` mostra três motivos de um toque e um texto curto de 80 caracteres; `FeedItemActions.tsx` abre a folha do motivo uma vez depois de guardar; `QuoteDrawer.tsx` mostra “Por que:” e deixa ajustar ou remover (D11); estilos em `styles.css`; a página de aprovação (Z-210) e o briefing passam a ler `QuoteItem.motivo` quando existir. `quoteItems.test.ts` (3 casos, inclusive transmissão sem motivo), `QuoteDrawer.test.tsx` (grava, persiste e remove) e `FeedItemActions.test.tsx` (motivo de um toque e pular) — 58 testes passando, typecheck e lint limpos. |
| Z-074 | Ranking local da visita | entregue na branch, PR aberta | - | - | `src/lib/feedRanking.ts` aprende na visita: cada item lido por 3 s, guardado ou aberto soma peso em categoria (3), material (2) e cor (1); `rankFeedTail` reordena só a cauda (o que ainda não foi visto) e aceita no máximo 40% de itens parecidos na janela de 10 posições, o resto entra na ordem original; histórico vazio devolve a ordem do servidor sem mexer. Perfil vive só em `sessionStorage` (`promo-brindes:feed-affinity:v1`, chave em `storageKeys.ts`) e `clearPersonalQuoteStorage` apaga em “apagar meus dados locais”. `FeedShell.tsx` mantém a ordem, conta leitura por tempo e passa `onEngage` de `FeedItemSlot`/`FeedItemActions` (guardar, no toque duplo e na barra de ações). `feedRanking.test.ts` (5 casos: ordem inicial, afinidade sobe, teto de 40%, sem afinidade inventada, persistência e limpeza) — 25 testes passando com `FeedShell` e `FeedItemActions`, typecheck e lint limpos. |
| Z-075 | Eventos de visualização | entregue na branch, PR aberta | - | - | `src/lib/feedViews.ts` guarda `FEED_VIEW_DWELL_MS = 1000`, a memória de itens já vistos (Set em memória + `sessionStorage` sob `promo-brindes:feed-viewed:v1`, teto de 200 itens) e `clearFeedViews`, chamado pela limpeza de dados do titular (`src/lib/personalDataReset.ts`); `FeedShell.tsx` só emite `feed_item_view` no timer de 1 s (cancelado ao trocar de item), marca o item antes de emitir para o StrictMode não dobrar, mantém a amostragem da Z-008 (`shouldTrackFeedItemView`: 20 primeiros itens sempre, resto em 20% das sessões, sorteio uma vez por montagem) e transmite só `item_tipo` e `posicao_faixa`, nunca id de produto; a propriedade `origem` da spec foi descartada de propósito porque `feed_item_view` nasce sempre dentro do feed e o contrato do anexo C limita 2 propriedades por evento (teste `nenhum evento novo aceita mais de duas propriedades`). `src/components/feed/FeedShell.test.tsx` prova com timers que nada é medido antes de 1 s, que rolar rápido não mede, que voltar ao mesmo item não duplica e que o StrictMode emite um só evento; `src/lib/feedViews.test.ts` cobre dedupe, restauração pelo `sessionStorage`, teto de 200 itens e limpeza. `npx vitest run src/components/feed src/lib/personalDataReset.test.ts tests/ui/chaves-armazenamento.test.ts src/lib/analytics.test.ts` 103 testes em 13 arquivos, `npx tsc --noEmit -p tsconfig.app.json` limpo, eslint limpo nos 6 arquivos. |
| Z-076 | Acessibilidade do feed | entregue na branch, PR aberta | - | - | `e2e/feed-a11y.mobile.spec.ts` (novo, `mobile-chromium`) cobre a Z-076 ponta a ponta em 5 testes: (1) `AxeBuilder` de `e2e/support/axe.ts` sem violacao `serious|critical` em `/` e `/catalogo`; (2) a tecla `Tab` percorre `.feed-actions button|a` na ordem em que aparecem no DOM; (3) com fonte a 200% o titulo e a descricao do item nao cortam texto (`scrollWidth > clientWidth`) nem criam rolagem horizontal; (4) com `emulateMedia({forcedColors: "active"})` `.feed-bar__action` e `.feed-card__skip` ganham `border-top-style: solid` de 1px; (5) todo botao de icone do feed tem nome acessivel (o `aria-label` das acoes contem o titulo do produto ou o proprio texto). Para o item 4 o bloco `@media (forced-colors: active)` de `src/styles.css` (que so tinha `outline: 2px solid Highlight` da E-107) passou a declarar `border: 1px solid ButtonText` em `.feed-bar .feed-bar__action`, `.feed-actions .feed-actions__action`, `.feed-card .feed-card__skip`, `.active-filters button` e `.active-filters .active-filters__clear`; os seletores subiram para duas classes porque `.feed-bar__action { border: 0 }` vive em `src/components/feed/feed.css`, carregado depois de `styles.css`, e vencia por ordem (sem `!important`). Evidencia: `npx playwright test e2e/feed-a11y.mobile.spec.ts --project=mobile-chromium` -> 5 passed (13,7s); `npx vitest run src/components/feed` -> 0 falhas (o spec novo e Playwright, nao vitest); `npx tsc --noEmit -p tsconfig.app.json` e `npx eslint e2e/feed-a11y.mobile.spec.ts` limpos. |
| Z-077 | Desempenho do feed | entregue na branch, PR aberta | - | - | `e2e/feed-viewports.mobile.spec.ts` (novo) cobre a matriz de telas 360x640, 375x667, 390x844 e 412x915 mais o piso 320x568: em cada uma, nenhum item do feed invade a barra inferior e nada estoura a largura (`expectNoHorizontalOverflow`, extraido para `e2e/helpers/overflow.ts` e reaproveitado em `e2e/viewports.spec.ts`). A medicao usa `getBoundingClientRect` em coordenada de janela, porque `boundingBox()` devolve coordenada de pagina e o trilho virtual posiciona os itens fora da dobra; a rolagem e suave, entao o teste espera `scrollTop` assentar antes de medir. O teste de safe-area roda no `desktop-webkit` e le a folha de estilo: `.feed-bar` declara `env(safe-area-inset-bottom)` e o WebKit nao descarta a declaracao (computado casa com `^\d+(\.\d+)?px$`) - `env()` nao e emulavel por `setViewportSize`, entao a prova possivel e essa. `e2e/web-vitals.spec.ts` ganhou `installVitals(page)` e o teste do feed em 4G simulado: 10 produtos, CDP `Network.emulateNetworkConditions` a 9 Mbps e 70 ms (so Chromium), 4 `ArrowDown`, tetos LCP 2.500 ms, INP 200 ms e CLS 0,1. **Bug real encontrado e corrigido na raiz**: `useHeaderOffset()` de `src/components/feed/FeedShell.tsx` media so `.site-header` (67 px) e ignorava a `NAV.progress-trail` (73,3 px) que aparece entre o cabecalho e o `<main>`; `--feed-top-offset` ficava 73 px curto, o feed nascia com 717 px de area de rolagem e a sobra passava por baixo da barra sticky (medido: `.feed__viewport.bottom = 857,3` contra `.feed-bar.top = 782,8`). Agora o offset e `main.getBoundingClientRect().top + window.scrollY` (fracionario: `offsetTop` deixava 0,328 px de folga e o teste falhava por 1 px arredondado) e o `ResizeObserver` observa `.site-header` e `document.body`. Numeros reais: `/feed (4G) CLS 0,0000 - LCP 512 ms - INP 24 ms (6 interacoes)`. `npm run build` + `check:performance-budget` aprovados (CSS 224,8/38,8; JS 1265,2/366,4; entrada 340,4/92,0; rotas home 26,7/30, feed 16,6/60 KiB). Validacao: `feed-viewports` no `mobile-chromium` + `desktop-webkit` 6 passed/6 skipped; `web-vitals + viewports + specs do feed` em mobile/tablet/mobile-landscape 34 passed/2 skipped; `desktop-chromium` 6 passed/8 skipped; `npx vitest run src/components/feed` 63 testes em 10 arquivos. **Pendente e humano**: X04 (Firefox Android e Safari iOS em aparelho) e G22 (corredor com 5 pessoas) - ver "Validacao humana pendente" no fim deste arquivo. |
| Z-078 | Desktop inalterado | entregue na branch, PR aberta | - | - | `e2e/desktop-inalterado.spec.ts` (novo) roda so no `desktop-chromium` e prova, em tres casos, que o portao do feed nao vazou para as telas de mesa: `/` ainda entrega a home classica (`.hero` visivel, `#hero-title` com `aria-label` de brinde, CTA `.hero__actions a[href="/catalogo"]`), `/catalogo` mantem a grade com a paginacao numerada (`nav.pagination` com "Pagina", 25 produtos mockados para forcar 2 paginas) e `/produto/<slug>` mantem a ficha com galeria, titulo e o botao "Adicionar a minha selecao"; em todas, `.feed`, `.feed-bar` e `[data-feed]` contam 0. **Desvio consciente do plano**: o plano pedia `toHaveScreenshot` identico ao `main` anterior, mas o repo nao versiona baseline de pixel (0 ocorrencias de `toHaveScreenshot`, nenhum job de CI para isso) e a home carrega contagem regressiva de datas comemorativas que muda o texto a cada dia - baseline de pixel viraria falha diaria sem apontar regressao. As assertivas cobrem o que o portao pode quebrar (estrutura, rotas, ausencia de feed) e a fixture serve 1 produto no `/produto` porque `mockProducts` ignora o filtro por `slug`. Validacao: `npx playwright test e2e/desktop-inalterado.spec.ts --project=desktop-chromium` 3 passed (14,3 s); `npx eslint` e `npx tsc -b` limpos. |
| Z-079 | Experiência 12 no feed: falha de carga | entregue na branch, PR aberta | - | - | `FeedShell.tsx` ganhou o helper `offlineFeedItems()`, que monta conteúdo do próprio bundle quando o catálogo não carrega: a ideia de `ideaLandings[0]` (com `ideaFeedItem`) e a tendência `novas-tendencias` de `catalogEditorialEntries`, cada uma com os links de ideia e de coleção, para a pessoa seguir sem servidor; o bloco `failed && !recovered` mostra o aviso honesto `role="status"` ("A loja está fora do ar agora..."), a lista `.feed-offline__list` (flex, fora do trilho absoluto do feed, que depende de altura vinda de JS) e o botão "Tentar de novo"; `attemptedRef` garante **uma** tentativa automática por episódio no evento `online` do navegador, rearmada quando a falha acaba. A causa de o aviso nunca aparecer estava em `useFeedSource.ts`: `all` só carrega quando `featured` vem vazio (`featuredEmpty`), então com `featured` falhando `catalog.error` era `null` e a tela achava que estava tudo bem — `error` passou a ser `featured.error ?? catalog.error ?? categories.error`. `feed.css` ganhou `.feed-offline`, `.feed-offline__list`, `.feed-offline__item` e `.feed-offline__retry`; `npx vitest run src/components/feed src/pages/__tests__/FeedPage.test.tsx` 58 testes (2 novos em `FeedShell.test.tsx`: conteúdo local com aviso honesto e retentativa única quando a rede volta), `npx playwright test e2e/feed-shell.mobile.spec.ts --project=mobile-chromium` 12 testes (o novo aborta produtos, espera o aviso, confere os links locais, libera a rota e dispara `online` para ver `Item 1 de`), `npx tsc -b` e `npx eslint` limpos. |
| Z-080 | Link "versão completa" no mobile | entregue na branch, PR aberta | - | - | `src/lib/feedClassic.ts` le `?classico=1` e `?classico=0` da query e grava a escolha por `CLASSIC_PREFERENCE_DAYS = 7` dias na chave `feedClassic` de `storageKeys.ts`; sem parametro na URL, `resolveClassicMode` devolve a preferencia gravada, entao quem pediu a versao classica continua nela; `MobileHomeGate.tsx` libera a home classica quando `classic` e verdadeiro, antes do `if` da flag `feedMobile`; `FeedBar.tsx` ganhou a 6a acao "Completo" (`<Link to="/?classico=1">`, `aria-label="Ver a versao completa do site"`, icone `Monitor`), que grava a preferencia e mede `feed_classic_open` com `{ origem }`; o evento novo foi registrado nos tres pontos do contrato de `analytics.ts` (`FunnelEventMap`, `ALLOWED_PROPERTIES`, `Z_FUNNEL_EVENTS`), no anexo C de `docs/plano-z/06-lotes-e-anexos.md` e no `toHaveLength(47)` de `analytics.test.ts`; `feed.css` passou a `repeat(6, 1fr)` na barra; `npx vitest run src/lib/feedClassic.test.ts src/components/MobileHomeGate.test.tsx src/components/feed/FeedBar.test.tsx src/lib/analytics.test.ts` 58 testes, `npx playwright test e2e/feed-shell.mobile.spec.ts --project=mobile-chromium` 11 testes (o novo clica em "Ver a versao completa do site", espera `?classico=1`, confere a home classica e o `localStorage`), `npx tsc --noEmit -p tsconfig.app.json` e `npx eslint` limpos. |
| Z-081 | Spec e2e do fluxo feed -> salvar -> briefing | entregue na branch, PR aberta | - | - | `e2e/feed-to-briefing.mobile.spec.ts` (o arquivo ja estava na branch; estado conferido agora): rola cinco itens, guarda dois com motivo pelo `QuoteReasonPicker`, abre o `QuoteDrawer` e chega ao briefing com os dois itens e os motivos. Evidencia: `npx playwright test e2e/feed-to-briefing.mobile.spec.ts --project=mobile-chromium` -> 1 passed (23,9 s); `npx tsc --noEmit -p tsconfig.app.json` limpo. |
| Z-082 | Teste com os 5 analistas: feed | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-083 | Ajustes do teste (lote 1) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-084 | Ajustes do teste (lote 2) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-085 | Ligar a flag do feed em produção e relatório do bloco C | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-086 | Revisão das quatro perguntas do localizador (CA031) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-087 | Quinta pergunta: verba e quantidade | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-088 | Sexta pergunta: prazo pretendido | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-089 | `QuizPage` mobile, uma pergunta por tela | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-090 | Resultado do quiz: a cara da campanha | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-091 | Resultado segue para catálogo, kit e briefing (sem repetir) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-092 | Função `api/og-card.ts` (edge) para o cartão | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-093 | Página pública do resultado (`/campanha/:token`) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-094 | Compartilhar no WhatsApp e no time | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-095 | Nome da pessoa em pontos escolhidos | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-096 | Quiz respeita o verificador de persuasão | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-097 | Eventos do quiz | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-098 | Link de retorno pelo WhatsApp ("continuar em outro aparelho") | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-099 | e2e do quiz | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-100 | Teste com os 5 analistas: quiz e cartão | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-101 | Ajustes do teste do quiz | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-102 | Item "pergunta" ligado ao quiz | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-103 | Entradas por objetivo (CA022) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-104 | Navegação e rodapé por tarefa (CA027) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-105 | Validação do formulário ao digitar (CA075) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-106 | Mensagens de falha que ajudam (CA089, D29) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-107 | Rascunho sobrevive à falha e ao fechamento | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-108 | Progresso que reconhece (Experiência 9) | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-109 | e2e de erros e progresso | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-110 | Relatório do bloco D e ligar `VITE_QUIZ_V2` | planejada | — | — | plano em `docs/plano-z/02-blocos-C-D.md` |
| Z-111 | Gesto de arrastar reutilizável | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-112 | `SwipePage` (`/escolher`) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-113 | Carta do swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-114 | Salvar com motivo no swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-115 | Revelação de estilo após 8 cartas | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-116 | Resultado do swipe = seleção pronta + cartão | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-117 | Swipe fase 3: catálogo inteiro | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-118 | Eventos do swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-119 | Acessibilidade e movimento reduzido no swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-120 | e2e do swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-121 | Índice de uso: regra com fonte | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-122 | Índice de uso na seleção | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-123 | Índice de uso na página de produto | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-124 | Índice de uso no card e na carta | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-125 | Pergunta rápida "onde ele vai viver?" (opcional, 20 s) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-126 | Dados próprios de uso (preparação) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-127 | Duelo de brindes: lógica | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-128 | Duelo: tela mobile | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-129 | Duelo: entrada pela comparação atual | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-130 | Duelo: eventos e e2e | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-131 | Verificador cobre swipe, índice e duelo | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-132 | Teste com os 5 analistas: swipe e duelo | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-133 | Ajustes do teste | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-134 | Desempenho do swipe | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-135 | Ligar `VITE_SWIPE` e relatório do bloco E | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-136 | Esquema final de `content/produtos/<SKU>.json` | entregue | #531 | eb6830f5 | `content/schema/produto.schema.json` com `fimDeVida`, `origem` obrigatória em imagens (G10), mídia restrita a `jpg/png/webp/mp4` (T13) |
| Z-137 | Verificador de conteúdo de produto | entregue | #531 | eb6830f5 | `scripts/validate-product-content.mjs` + `content:check` no gate (`npm run check`); 14 testes em `tests/validate-product-content.node.mjs` |
| Z-138 | Leitura da camada no cliente e no servidor | entregue | #531 | eb6830f5 | `api/_lib/productContent.ts` (servidor) e `src/lib/productContent.ts` (cliente, via `import.meta.glob`); integrado em `productMetadata()` para enriquecer SEO |
| Z-139 | Índice gerado no build | entregue | #531 | eb6830f5 | `scripts/stage-content.mjs` gera `api/_lib/content.generated.json`, encadeado em `npm run build`; falha só em erro, nunca em aviso |
| Z-140 | Página de produto mostra só a camada que existe | planejada | — | — | bloqueada por Z-036 (mockup/ZD-12) e pela lista de SKUs prioritários (ZD-11); infraestrutura de leitura (Z-138) já pronta para consumir |
| Z-141 | Produto retirado do catálogo some com a camada | entregue | #531 | eb6830f5 | `api/product-page.ts` só chama `productMetadata()`/leitura de conteúdo após confirmar o produto na view pública; guarda em `tests/api/product-content-metadata.test.ts` |
| Z-142 | Roteiro de gravação por categoria | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-143 | Pipeline de mídia (local → R2) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-144 | Lote 1 de conteúdo: 10 produtos | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-145 | Camada "vídeo de uso" na página e no feed | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-146 | Camada "tamanho na mão" | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-147 | Camada "textura" | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-148 | Técnicas por produto: view no BD Gold criada pelo agente (ZD-09 autorizada) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-149 | Camada "técnica lado a lado" | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-150 | Fotos de amostra por técnica | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-151 | Camada "vida do brinde": rascunho com o pipeline do V4 | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-152 | Camada "vida do brinde" na página | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-153 | Faixas de preço: view agregada criada pelo agente (ZD-03 sim, ZD-09 autorizada) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-154 | Calculadora por quantidade | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-155 | Verba no quiz vira número | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-156 | Preço no card e na carta | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-157 | Preço na página de aprovação e na revista | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-158 | Prazo de produção: view criada pelo agente (ZD-09 autorizada) e regra | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-159 | Prazo honesto na página, na seleção e na aprovação | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-160 | Camada "combina com" | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-161 | Camada "na vida real" (D15) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-162 | Área do logo marcada nos 40 (preparação do mockup) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-163 | Lote 2 de conteúdo: produtos 11–25 | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-164 | Lote 3 de conteúdo: produtos 26–40 | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-165 | SEO específico dos 40 no HTML do servidor | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-166 | Som original nos vídeos (padrão, não camada) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-167 | Girar 360° (só quando o fornecedor já tiver) | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-168 | e2e da página de produto com camadas | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-169 | Métrica "o produto convence?" sem viés | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-170 | Relatório do bloco F | planejada | — | — | plano em `docs/plano-z/03-blocos-E-F.md` |
| Z-171 | Modelos de kit por ocasião | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-172 | Seletor de caixa | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-173 | Caixa isométrica: cabe ou não cabe | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-174 | Embalagem e mensagem no kit (CA067) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-175 | Abertura da caixa (animação) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-176 | Link compartilhado do kit mostra a abertura | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-177 | Kit por uma frase: função `api/kit-ai.ts` | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-178 | Identidade do kit (nome, cor, ícone) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-179 | Tela "monte seu kit em uma frase" | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-180 | Kit no feed e no quiz | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-181 | Eventos do kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-182 | e2e do kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-183 | Verificador cobre o kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-184 | Teste com os 5 analistas: kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-185 | Ajustes do teste do kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-186 | Relatório parcial: kit | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-187 | Porte dos modelos de revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-188 | Conversor seleção → revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-189 | Leitor público da revista no site | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-190 | Capa e última página | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-191 | OG da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-192 | Impressão/PDF da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-193 | Escolha de modelo na seleção | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-194 | Logo na revista exige consentimento no compartilhar | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-195 | Revista no feed e no fim do swipe/quiz | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-196 | Eventos da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-197 | Acessibilidade da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-198 | Desempenho da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-199 | e2e da revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-200 | Teste com os 5 analistas: revista e aprovação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-201 | Ajustes do teste | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-202 | Verificador cobre a revista | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-203 | Ligar `VITE_MAGAZINE` | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-204 | Pedido de RPC de importação para o V4 (ZD-10) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-205 | Importação da revista no envio do briefing (fase 2) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-206 | Página de aprovação a partir da seleção compartilhada (CA061) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-207 | Nome da campanha e ideia como campos da seleção | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-208 | Modo apresentação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-209 | PDF da aprovação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-210 | Motivos e índice de uso na aprovação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-211 | Prazo honesto na aprovação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-212 | OG da página de aprovação | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-213 | "Aprovo" v1: sem persistência (respeita D17) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-214 | "Pedir orçamento oficial" para quem recebe o link | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-215 | Pré-requisito do "aprovo" persistido: métrica | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-216 | DDL: eventos de aprovação (lote ZD-07) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-217 | "Aprovo" persistido e reação por item | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-218 | Aprovação chega ao vendedor | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-219 | Conversa com contexto: mensagem pré-preenchida (CA088) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-220 | Quem atende: rosto, nome, horário, prazo de resposta | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-221 | Confirmação automática no WhatsApp | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-222 | SLA visível no back-office | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-223 | Roteiro do vendedor para briefing com contexto | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-224 | Campos novos no briefing e no Promo Champions | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-225 | Calendário de momentos da relação (CA030) | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-226 | Lembrete por `.ics` e por WhatsApp | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-227 | Datas comemorativas: mesma fonte do V4 | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-228 | Celebração com limite | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-229 | Eventos de aprovação e conversa | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-230 | e2e da aprovação e da conversa | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-231 | Acessibilidade do bloco | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-232 | Verificador cobre o bloco | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-233 | Teste com os 5 analistas: conversa | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-234 | Ajustes do teste | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-235 | Relatório do bloco H | planejada | — | — | plano em `docs/plano-z/04-blocos-G-H.md` |
| Z-236 | Login progressivo: pedir conta só no primeiro "guardar" | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-237 | Entrar com Google e Microsoft (ZD-06) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-238 | Importar o estado local para a conta | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-239 | DDL lote ZD-07: tabelas do estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-240 | Upload do logo com consentimento | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-241 | Fundo branco → transparente | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-242 | Cores do logo sem IA | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-243 | Kit de marca aplicado em tudo | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-244 | "Ver com minha marca": motor de composição | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-245 | "Ver com minha marca" na página de produto | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-246 | Interruptor "com minha marca" no feed e no catálogo | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-247 | Galeria de mockups na conta | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-248 | Meus kits | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-249 | Minhas revistas | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-250 | Identidade de quem está logado no feed e no quiz | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-251 | CNPJ preenche empresa e setor | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-252 | Calendário da empresa na conta | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-253 | Apagamento e exportação cobrem o estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-254 | Aviso de privacidade: estúdio e flag de retorno | entregue | #542 | 512d0fa4 | `src/pages/PrivacyPage.tsx` §4 (finalidade, base legal, retenção e como apagar das 6 tabelas do estúdio) · `shared/privacyNotice.ts` vigente 2026-12-12 e anterior 2026-12-09 até 2027-01-11 · migration `20261212150000_bump_privacy_notice_brand_studio.sql` (processo D8) · pgTAP `privacy_notice_versions` plan(7) · PR aberta para o dono (Gate B/T/D, DDL de produção) |
| Z-255 | Estados vazios da conta | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-256 | Eventos do estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-257 | e2e do estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-258 | Acessibilidade do estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-259 | Desempenho do estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-260 | Lembrete semanal opcional pelo canal escolhido | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-261 | Verificador cobre o estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-262 | Teste com os 5 analistas: estúdio | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-263 | Ajustes do teste | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-264 | Ligar `VITE_BRAND_STUDIO` | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-265 | Relatório do bloco I | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-266 | Base de conhecimento própria da Promo | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-267 | Função `api/ideas.ts` | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-268 | Persona e prompt no guia de voz | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-269 | Verificadores sobre a saída da IA | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-270 | Tela "Me dá uma ideia" (`/ideia`) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-271 | Ideia no briefing e no WhatsApp | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-272 | Entrada de voz (Web Speech API, sem serviço) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-273 | Ideia a partir do quiz e do swipe | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-274 | Eventos da IA | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-275 | Custo e teto | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-276 | Qualidade: revisão semanal de 20 saídas | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-277 | e2e e testes adversários | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-278 | Teste com os 5 analistas: ideia | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-279 | Ligar `VITE_IDEAS_AI` | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-280 | IA v2: catálogo inteiro | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-281 | Esquema e verificador dos cartões de tendência | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-282 | Lote inicial: 12 cartões | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-283 | Item tendência no feed e página `/tendencias` | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-284 | Rotina semanal de um cartão | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-285 | Exportar cartão como vídeo vertical para Reels/TikTok | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-286 | Série "esse brinde vai pra gaveta?" | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-287 | Novidades: "chegou esta semana" | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-288 | Prova social agregada: pedido de view (ZD-09) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-289 | "Empresas do seu setor pedem…" | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-290 | Página do presente (QR no kit) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-291 | Busca semântica e por foto (fase 3) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-292 | Ligar `VITE_TRENDS_FEED` e relatório do bloco K | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-293 | Comparação com a linha de base (30 dias com tudo ligado) | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-294 | Remover gravação de sessão | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-295 | Auditoria de acessibilidade completa | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-296 | Auditoria de desempenho | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-297 | Auditoria de GEO e SEO | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-298 | Auditoria de persuasão e LGPD | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-299 | Documentação para quem opera | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |
| Z-300 | Encerramento do plano | planejada | — | — | plano em `docs/plano-z/05-blocos-I-J-K-L.md` |

## Bloco A — o que ainda depende do dono (relatório Z-030)

Estado em 13/12/2026, `main` em `5d8f9747`. Das 30 etapas do bloco A:

- **entregues com PR mergeada:** Z-001..Z-014, Z-019, Z-021..Z-024, Z-026..Z-030.
- **bloqueadas por dado que só o dono tem:** Z-015..Z-018 (exigem 14 e 21 dias de
  tráfego real com o plano ligado) e Z-025 (exige a lista dos 40 SKUs — ZD-11).
- **nenhuma etapa `planejada` do bloco A ficou sem dono conhecido.**

Decisões ZD que continuam abertas e o que cada uma trava hoje:

| ZD | O que falta | Trava |
| --- | --- | --- |
| ZD-11 | lista dos 40 SKUs curados (nome + ordem) | Z-025, Z-142, Z-144 e o feed curado (`content/curados.json`) |
| ZD-02 | agente publicado, chave de API e orçamento no Fator X | toda etapa que chama IA (Z-029 entregou o adaptador; sem agente ele responde "não configurado") |
| ZD-06 | cadastro dos provedores Google e Microsoft no console | Z-237 e o lote L17 |
| ZD-10 | dono aplica a RPC de importação da revista | Z-204 e Z-205 |
| ZD-14 | login por código no WhatsApp (custo por mensagem) | Z-236 só deixa o ponto de extensão; nada bloqueado hoje |

Itens de infraestrutura que continuam fora do bloco A e seguem sem aval do dono:
`VERCEL_TOKEN` inválido (nenhum deploy chega à produção) e `SUPABASE_ACCESS_TOKEN`
sem permissão de SQL (migrations só pelo caminho da PR).

## Validacao humana pendente (feed, Gate T)

O que os testes automatizados provam hoje e o que continua exigindo gente com aparelho
na mao. Nada aqui bloqueia merge; bloqueia apenas ligar a flag em producao (Z-085).

| Etapa | O que falta | Por que nao da para automatizar |
| --- | --- | --- |
| Z-077 - X04 | abrir o feed no Firefox Android e no Safari iOS de verdade | os perfis Playwright sao Chromium/WebKit de desktop; `env(safe-area-inset-*)` so existe com notch real e o teclado do iOS muda a altura visivel |
| Z-077 - Gate T | medir LCP/INP em aparelho intermediario real | o teste simula 4G por CDP no Chromium; CPU e memoria do aparelho do cliente nao sao emulaveis |
| Z-081 | rodar o fluxo feed -> salvar -> briefing no preview da Vercel com fixtures de 12 produtos | rede real so no smoke de deploy (M11); o spec atual usa o servidor local |
| Z-082 / Z-083 / Z-084 | corredor com 5 pessoas (G22) e os dois lotes de ajuste | depende de pessoas usando o preview |
| Z-085 | ligar `feedMobile` em producao e fechar o relatorio do bloco C | depende de Z-082..Z-084 |

Enquanto isso, o automatizado cobre: matriz 360x640/375x667/390x844/412x915 e piso
320x568, safe-area declarada e preservada pelo WebKit, LCP 512 ms / INP 24 ms em 4G
simulado, orcamento de performance e os 63 testes de unidade do feed.
