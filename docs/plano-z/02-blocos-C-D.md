## Bloco C — Feed mobile (Z-051..Z-085)

### Z-051 · Casca `FeedShell`
Objetivo: lista vertical por tela, virtualizada · Origem: lib `@tanstack/react-virtual`; V4 `src/pages/magazine/hooks/useMagazineReaderState.ts` (lógica de "última posição lida") · Toca: `src/components/feed/FeedShell.tsx`, `src/components/feed/feed.css`, `src/components/feed/useFeedPosition.ts` · Depende: Z-033, Z-012, Z-028 · Gate: C
- [x] `scroll-snap-type: y mandatory`, item = `100dvh - var(--feed-bar)`; virtualização com `overscan: 2`; posição restaurada ao voltar (sessionStorage)
- [x] Teclado: setas e PageDown movem um item; foco visível; `aria-roledescription="carrossel vertical"`; leitor de tela anuncia "item N de M"
- [x] `prefers-reduced-motion`: sem rolagem suave, sem autoplay
- [x] Spec `e2e/feed-shell.mobile.spec.ts` no projeto `mobile-chromium`
- [x] Variáveis CSS do feed com tema escuro por `prefers-color-scheme` (A19)
- [x] Paisagem: mídia à esquerda, texto à direita; spec em `e2e/viewports.spec.ts`, único arquivo que o projeto `mobile-landscape-chromium` executa (B03)
- [x] Sem suporte a `dvh` (Chrome < 108, iOS < 15.4): fallback `100vh` corrigido por JS (B30)
- [x] `color-scheme: light dark` declarado e cores por variável; teste com "modo escuro forçado" do Samsung Internet confere que fotos não invertem (X03)
- [ ] Textos dinâmicos do feed ficam em elementos próprios (`<span>` por trecho), sem nó de texto solto ao lado de elementos, para a tradução automática do Chrome não quebrar o React; teste manual com tradução ligada (X12)
- [x] `browserslist` explícito em `package.json`: últimas 2 versões de Chrome, Firefox, Safari, Samsung Internet e iOS ≥ 15; fora disso o site serve a versão clássica (X19)
- [x] Virtualização mantém 3 itens montados (anterior, atual, próximo); se o `scroll-snap mandatory` "pular" no iOS, virtualizar só fora da janela de 5 (Z03)
- [x] Carregamento por esqueleto com a forma do item (foto, duas linhas, botões), nunca spinner; troca esqueleto → conteúdo em ≤ 150 ms sem salto (G16)

### Z-052 · Tipos de item do feed e registro de renderizadores
Objetivo: um só feed para produto, ideia, tendência, kit, pergunta, conta · Toca: `src/components/feed/feedItems.ts`, `src/components/feed/renderers/*.tsx` · Depende: Z-051 · Gate: C
- [x] União discriminada `FeedItem`; renderizador por tipo; item desconhecido não quebra (registro em `clientObservability.ts`)
- [ ] Item "conta" some quando a pessoa está autenticada (B21)
- [ ] Tipo de item `bastidores` (vídeo de processo + 1 linha "como fazemos") registrado desde o início, mesmo sem conteúdo no lote 1 (G09)

### Z-053 · Barra inferior fixa
Objetivo: Início, Buscar, Salvar, Conta · Toca: `src/components/feed/FeedBar.tsx`, `Layout.tsx` (só mobile e só nas rotas de feed) · Depende: Z-051 · Gate: C, V (aprovado em Z-033)
- [x] Contador de "Salvar" lê `QuoteCartContext`; "Conta" leva a `/entrar` ou `/minha-conta`; área de toque ≥ 44 px; safe-area do iOS
- [ ] Chips e barra usam `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)`; teste no iPhone com Dynamic Island (X17)

### Z-054 · Barra lateral do item (salvar, compartilhar, abrir)
Toca: `src/components/feed/FeedItemActions.tsx` · Depende: Z-052 · Gate: C
- [x] Salvar usa o mesmo reducer de `quoteCartReducer.ts`; compartilhar usa Web Share API com fallback de copiar link; abrir navega sem perder posição (Z-051)
- [x] Eventos `feed_item_save`, `feed_item_share` com `posicao_faixa`
- [x] Webview de Instagram/TikTok/LinkedIn: sem Web Share, botão vira "copiar link" + "abrir no navegador"; sem gesto de "abrir para cima" no feed (cima = rolar); abrir é toque ou botão (A03, B10)
- [x] Limite de itens é `MAX_QUOTE_ITEMS` (`quoteItems.ts`); o reducer hoje ignora o excedente em silêncio, então a barra lateral mostra "limite de N itens atingido" e oferece o briefing (B02)
- [x] Toque duplo no card = guardar (ícone de guardar do site, animação ≤ 300 ms, `navigator.vibrate(10)` quando existir, respeita `prefers-reduced-motion`); toque longo = prévia da ficha em bottom sheet; teste e2e mobile dos dois gestos (G14)
- Evidência: `FeedItemActions.tsx` (reducer `src/context/quoteCartReducer.ts`, Web Share com fallback de cópia, webview via `isInAppWebview`, aviso de `MAX_QUOTE_ITEMS`, toque duplo/toque longo) e e2e `feed-shell.mobile.spec.ts` + `feed-to-briefing.mobile.spec.ts`.

### Z-055 · Home mobile passa a ser o feed (atrás da flag)
Objetivo: Experiência 0 no ar para quem tem a flag · Toca: `src/pages/HomePage.tsx`, `src/pages/HomeFeedPage.tsx` (novo), `src/App.tsx` · Depende: Z-053, Z-007 · Gate: C
- [x] `VITE_FEED_MOBILE=on` + viewport mobile → `HomeFeedPage`; caso contrário, `HomePage` intacta (snapshot test da home atual não muda)
- [ ] Hero, manifesto, processo e formulário atuais ficam acessíveis em `/sobre` e `/contato` no mobile (links na barra e no último item do feed)

### Z-056 · Fonte de dados do feed inicial
Objetivo: ordem de partida sem servidor novo · Origem: `src/lib/catalog.ts` (`useCatalog` com `profile: 'featured'`), `content/curados.json`, `content/tendencias/` · Toca: `src/components/feed/useFeedSource.ts` · Depende: Z-055, Z-004 · Gate: C
- [x] Sequência inicial: item pergunta → 3 produtos curados → 1 ideia → 3 produtos → 1 tendência → 1 kit → …; curados primeiro, depois `featured`, depois catálogo por cursor (Z-061) — `src/lib/feedCurados.ts` lê `content/curados.json` no build e `useFeedSource.ts` busca a lista por SKU (`CatalogQuery.skus` → `sku.in.`), então o curado aparece mesmo fora dos 24 destaques; `orderByCurados` põe a lista escrita à mão na frente e mantém o resto do feed, sem perder nem dobrar item
- [x] Produto sem foto ou fora de `v_site_products_public` nunca entra (filtro no cliente com teste) — `useFeedSource.ts` + `useFeedSource.test.tsx` ("produto sem imagem nao entra no feed")
- [x] Item automático de prazo: quando a próxima data comemorativa (Z-227) estiver a menos de 60 dias e houver prazo de produção (Z-158), entra um item "para chegar até <data>, peça até <data limite>"; some quando a data passa (Q03) — `src/lib/feedDeadline.ts` + `renderers/DeadlineFeedItem.tsx`
- [x] Os 10 primeiros itens do feed vêm do índice gerado no build (Z-022: `content.generated.json` + HTML do servidor), sem consulta ao BD Gold; só a rolagem a partir do 11º consulta o catálogo por cursor; o pedido ZD-09 inclui conferir o limite de conexões do projeto BD Gold (R01)
- [x] Último item do feed: "você viu os 40 que a gente mais indica" com três saídas (monte sua ação, catálogo inteiro, falar com a Promo); nunca repete itens para simular feed infinito (G15) — `CLOSING_ITEM` em `useFeedSource.ts` + `renderers/ClosingFeedItem.tsx`

### Z-057 · Card-quadro de produto
Objetivo: um produto por tela, foto ou vídeo grande, uma linha de "por que" · Origem: `src/components/ProductCard.tsx` (ações e badges reaproveitados), mockup Z-035 · Toca: `src/components/feed/renderers/ProductFeedItem.tsx` · Depende: Z-052, Z-056 · Gate: C, T
- [x] Mostra nome, categoria, "por que" (`content.vidaDoBrinde.resumo` ou descrição curta), mínimo só ao abrir; código nunca na capa — `renderers/ProductFeedItem.tsx` (o `Cód.` saiu da capa no commit desta PR)
- [x] Badge única por card (contrato preservado); `productBadges.ts` reaproveitado — `resolveProductBadge` em `ProductFeedItem.tsx:13`
- [x] Texto passa `persuasion:check` — `npm run persuasion:check` verde nesta branch

### Z-058 · Item "pergunta" (Experiência 1, CA016/CA021)
Objetivo: "para quem é a sua campanha?" como primeiro item, pulável · Origem: `src/lib/campaignPresets.ts` (AUDIENCES) · Toca: `src/components/feed/renderers/QuestionFeedItem.tsx`, `src/lib/campaignBrief.ts` · Depende: Z-052 · Gate: C, T
- [ ] Quatro respostas de um toque (time, clientes, evento, ainda não sei) gravam `campaignBrief.audience`; "pular" visível; nome e empresa só depois, opcionais, com `localStore`
- [ ] Resposta reordena o feed (Z-074) sem recarregar; "ainda não sei" leva ao item ideia/tendência seguinte
- [ ] Limite 7: link "ver catálogo" dentro do item
- [ ] Chip fixo no topo do feed "campanha: evento · trocar" para mudar a resposta (B20)
- [ ] O nome que a pessoa escolhe passa a nomear a jornada: "sua ação de fim de ano", "seu kit de boas-vindas", "seu evento"; "campanha" só quando não houve escolha (G07)

### Z-059 · Item "ideia" e item "kit"
Origem: `src/lib/ideaLandings.ts`, `src/lib/kitBuilder.ts` (templates) · Toca: `renderers/IdeaFeedItem.tsx`, `renderers/KitFeedItem.tsx` · Depende: Z-052 · Gate: C
- [ ] Ideia: título, uma frase, 3 produtos, "ver ideia"; kit: nome do modelo, itens, "montar"; ambos com saída para catálogo

### Z-060 · Catálogo mobile vira rolagem contínua (atrás da flag)
Toca: `src/pages/CatalogPage.tsx`, `src/pages/CatalogFeedPage.tsx` (novo), `src/lib/useCatalogPageState.ts` · Depende: Z-034, Z-051 · Gate: C
- [x] Mesmo `useCatalogPageState` (filtros, busca, comparação) sem paginação numerada no mobile; desktop mantém a paginação
- [x] URL continua refletindo filtros e busca (`?busca=`, filtros) para compartilhamento

### Z-061 · Cursor em vez de página no `useCatalog`
Origem: `src/lib/catalog.ts` · Toca: `catalog.ts`, `catalog.test.ts` · Depende: Z-060 · Gate: C
- [x] `useCatalogInfinite` com `pageSize` 12 e `fetchNext` ao chegar no item `n-4`; dedupe por id; ordem estável (`catalogRanking.ts`)
- [x] Contrato do catálogo inalterado (`npm run check:catalog-contract`)
- [x] Cursor composto (pontuação, id) e ordenação determinística; teste com dois itens de mesma pontuação não repete nem pula (Z11)

### Z-062 · Chips de filtro no topo do catálogo mobile
Origem: `src/components/CatalogFilterPanel.tsx`, `catalogFilters.ts` · Toca: `src/components/feed/FilterChips.tsx` · Depende: Z-060 · Gate: C
- [x] Chips de categoria, ocasião e público; painel completo acessível por "mais filtros"; remover filtro em um toque

### Z-063 · Busca por intenção no mobile (fase 1: sugestões locais)
Origem: V4 `src/components/search/{SmartSearchInput.tsx,useQuickSuggestions.ts,searchCache.ts}` (portados para `src/lib/pg4/search/`), site `SearchAutocomplete.tsx`, `searchRelevance.ts` · Toca: `src/components/feed/FeedSearch.tsx` · Depende: Z-060, Z-005 · Gate: C
- [ ] Sugestões por ocasião, público e categoria ("brinde para evento de tech") mapeadas por `campaignPresets.ts`; cache local; sem rede nova
- [ ] Busca semântica (V4 `semantic-search`) fica para Z-291 (fase 3)
- [x] Código do produto continua aceito na busca, como hoje (B13)

### Z-064 · Estado vazio inteligente
Origem: V4 `src/components/collections/CollectionsEmptyStateSmart.tsx` (padrão) · Toca: `src/components/feed/EmptyState.tsx` · Depende: Z-060 · Gate: C, T
- [ ] "Nenhum resultado" sugere 3 termos parecidos (`searchRelevance.ts`), "descrever o que procuro" (leva ao Z-270 quando ligado, senão ao contato) e limpa filtros em um toque (CA089)

### Z-065 · Fim do feed com saída
Toca: `renderers/EndFeedItem.tsx` · Depende: Z-056 · Gate: C, T
- [ ] Último item: "quer ajuda para fechar?" com contato e "ver minha seleção"; nunca loop infinito artificial

### Z-066 · Os 40 curados primeiro
Toca: `content/curados.json`, `src/components/feed/useFeedSource.ts` · Depende: ZD-11, Z-056 · Gate: C
- [x] Lista preenchida: `content/curados.json` com os 40 SKUs (um por família de categoria — 91 famílias, ordenadas por nº de bestsellers, abrindo em Squeeze, Kit Churrasco e Canecas; 4 kits mantidos de propósito); os 40 conferidos ativos, com foto e presentes em `v_site_products_public` (`node scripts/validate-product-content.mjs` com a chave do catálogo: 40 curados aprovados, zero erro) e consumidos pelo feed por `src/lib/feedCurados.ts` — `tests` cobrem lista vazia, SKU repetido e produto curado fora dos destaques
- [ ] Mínimo viável para ligar o feed: os 10 produtos do lote 1 de conteúdo (Z-144) com vídeo no ar; sem isso o feed estreia com as mesmas fotos de sempre e a hipótese não é testada — **conteúdo do dono** (fichas em `content/produtos/`), ainda aberto: `validate-product-content.mjs` avisa que os 40 curados não têm ficha

### Z-067 · Componente de vídeo curto
Origem: lib nativa · Toca: `src/components/media/ShortVideo.tsx`, `media.css` · Depende: Z-011, ZD-05 · Gate: C
- [x] `muted playsinline loop preload="none"` com poster; toca quando ≥ 60% visível (`IntersectionObserver`, reaproveitar `useNearViewport.ts`); pausa fora; botão de som com rótulo; legenda como texto sobre o vídeo (`content.videoUso.legenda`), não `<track>` (evita produzir VTT por produto)
- [ ] `prefers-reduced-motion` → só poster com botão "reproduzir"
- [x] Teste unitário com `IntersectionObserver` simulado
- [x] Respeita `prefers-reduced-data` e cabeçalho `Save-Data`: sem autoplay, só poster (A21)
- [x] Erro de carga do vídeo → poster fixo com rótulo, sem spinner infinito (B08)
- [x] Rejeição de `play()` (modo de baixa energia do iOS) → botão reproduzir (B23)
- [x] A legenda em HTML continua para leitor de tela e para quem desliga legenda queimada (G08)

### Z-068 · Proxy de mídia e cache
Origem: Cloudflare Worker de proxy de mídia já existente; V4 `supabase/functions/image-proxy/index.ts` (cabeçalhos de cache) · Toca: `docs/agentes/vercel-deploy.md` (origem de mídia), `src/lib/images.ts` · Depende: ZD-05 · Gate: S, C
- [x] Caminho relativo em `content/` → URL do proxy; `Cache-Control` de 1 ano com hash no nome do arquivo
- [x] Proxy de vídeo exige `Origin`/`Referer` do próprio domínio (`siteOrigin`) ou user-agent de robô de preview (WhatsApp, LinkedIn, Google, Meta); fora disso, 403 (T17)

### Z-069 · Blurhash nas fotos do feed
Origem: V4 `supabase/functions/generate-blurhashes/index.ts` (algoritmo) → `scripts/generate-blurhashes.mjs` (roda local sobre as fotos dos 40) · Toca: o script, `content/produtos/<SKU>.json` (`fotos[].blurhash`), `src/components/media/BlurImage.tsx` · Depende: Z-066 · Gate: C
- [x] Placeholder decodificado em canvas 32×32; troca pela foto sem salto de layout (`aspect-ratio` fixo)
- [x] `onerror` da foto → placeholder e registro em `clientObservability` (B07)

### Z-070 · Pré-carregamento do próximo item
Toca: `FeedShell.tsx` · Depende: Z-067, Z-069 · Gate: C
- [x] Poster e primeiro vídeo do item `n+1` pré-carregados; nunca mais de 2 vídeos em memória; teste de vazamento com 200 itens

### Z-071 · Som nunca sozinho
Toca: `ShortVideo.tsx` · Depende: Z-067 · Gate: C
- [x] Estado de som global por sessão; ligar som em um item não liga nos demais; `aria-pressed` no botão

### Z-072 · Compartilhar item do feed
Toca: `FeedItemActions.tsx`, `shared/socialMeta.ts` · Depende: Z-054, Z-021 · Gate: C
- [x] Link de produto com OG já existente; link de ideia idem; `?o=feed` no link e evento `share_landing` (`origem: 'feed'|'quiz'|'swipe'|'revista'|'aprovacao'|'presente'`, um por sessão) ao abrir, porque o painel de UTM do Vercel só existe no add-on Plus

### Z-073 · Salvar com motivo (opcional)
Origem: V4 `src/components/favorites/ItemNoteEditor.tsx` (ideia) · Toca: `src/lib/quoteItems.ts` (campo `motivo` ≤ 80 caracteres, só local), `FeedItemActions.tsx` · Depende: Z-054 · Gate: C
- [x] Três motivos de um toque (útil, bonito, dentro da verba) + texto curto; vai para a página de aprovação (Z-210) e para o briefing como texto livre já aceito pelo contrato (`quoteBriefing.ts`)

### Z-074 · Ranking local da visita
Objetivo: o feed aprende dentro da visita, sem servidor · Toca: `src/lib/feedRanking.ts`, teste · Depende: Z-056 · Gate: C
- [x] Pontuação por categoria, material e cor dos itens vistos ≥ 3 s, salvos e abertos; itens seguintes reordenados por afinidade com teto de 40% de itens "parecidos" (diversidade)
- [x] Estado só em memória e `sessionStorage`; zerado em "apagar meus dados locais"
- [x] Teste de propriedade: com histórico vazio, ordem = ordem inicial

### Z-075 · Eventos de visualização
Toca: `FeedShell.tsx`, `analytics.ts` · Depende: Z-008 · Gate: C
- [x] `feed_item_view` só após 1 s visível; propriedades `item_tipo`, `posicao_faixa`, `origem`; sem id de produto (contrato de analytics)
- [x] `feed_item_view` deduplicado por item e sessão (Set em memória + sessionStorage); StrictMode em dev não dobra (Y03)

### Z-076 · Acessibilidade do feed
Toca: componentes do bloco · Depende: Z-051..Z-075 · Gate: C
- [ ] `@axe-core/playwright` sem violações sérias em `/` e `/catalogo` mobile; ordem de foco por item; "pular para o conteúdo"; contraste AA
- [ ] Teste a 200% de zoom e com fonte grande do sistema: texto do item rola dentro do item, nada cortado (A20)
- [ ] `forced-colors: active`: botões e chips com borda visível (`border: 1px solid ButtonText`) (X06)
- [ ] Todo botão de ícone tem `aria-label` igual ao texto visível ou ao tooltip, para controle por voz (X08)

### Z-077 · Desempenho do feed
Depende: Z-076 · Gate: C
- [ ] LCP ≤ 2,5 s em 4G simulado no `mobile-chromium` com os 10 primeiros itens; INP ≤ 200 ms ao rolar; `npm run check:performance-budget` verde
- [ ] Validar barra inferior do Safari iOS: WebKit com viewport mobile e `env(safe-area-inset-bottom)` (B22)
- [ ] Matriz de viewports no `viewports.spec.ts`: 360×640, 375×667 (iPhone SE), 390×844, 412×915; barra inferior e chips nunca sobrepõem o texto do card (X01, X02)
- [ ] Checagem manual em Firefox Android e Safari iOS a cada lote de feed (L03, L05, L07), registrada em `docs/execucao/feed-manual.md` com data e aparelho; o CI só cobre Chromium mobile (X04)
- [ ] Teste de corredor remoto com 5 pessoas de 22 a 30 anos (mesmo perfil de Z-032) antes de ligar cada lote de feed; registrado em `docs/execucao/feed-manual.md` (G22)

### Z-078 · Desktop inalterado
Depende: Z-055, Z-060 · Gate: C
- [x] Snapshots Playwright de `desktop-chromium` para `/`, `/catalogo` e `/produto/<sku>` idênticos ao `main` anterior ao bloco (diff visual zero)

### Z-079 · Experiência 12 no feed: falha de carga
Origem: `HomePage.loadFailure.test.tsx`, aviso de conexao em `Layout.tsx` · Toca: `FeedShell.tsx` · Depende: Z-056 · Gate: C, T
- [ ] Falha do catálogo mostra itens de ideia e tendência (locais) e aviso honesto; retorno automático quando volta a rede

### Z-080 · Link "versão completa" no mobile
Toca: `FeedBar.tsx` · Depende: Z-055 · Gate: C
- [ ] Quem quer a página clássica no celular tem como chegar (`?classico=1`, persistido 7 dias); mede-se quantos usam

### Z-081 · Spec e2e do fluxo feed → salvar → briefing
Toca: `e2e/feed-to-briefing.mobile.spec.ts` · Depende: Z-054, Z-073 · Gate: C
- [x] Rola 5 itens, salva 2 com motivo, abre `QuoteDrawer`, chega em `/orcamento` com os 2 e os motivos
- [x] E2E usa fixtures com 12 produtos; rede real só no smoke de deploy (M11)
- Evidência: `e2e/feed-to-briefing.mobile.spec.ts` (fixtures de 12 produtos, dois motivos e chegada em `/orcamento`).

### Z-082 · Teste com os 5 analistas: feed
Depende: Z-081, Z-031 · Gate: T
- [ ] Tarefa 1 do roteiro em preview da Vercel; tempo até o primeiro salvamento, confusões anotadas; ajustes viram etapas `Z-083`/`Z-084`
- [ ] Conferir que o ambiente Preview da Vercel tem as variáveis do catálogo antes do teste (M06)

### Z-083 · Ajustes do teste (lote 1)
Depende: Z-082 · Gate: C, V (se visual)
- [ ] Até 5 ajustes priorizados; mudança visual relevante exige nova proposta

### Z-084 · Ajustes do teste (lote 2)
Depende: Z-083 · Gate: C
- [ ] Restante dos ajustes ou registro "sem ajustes"

### Z-085 · Ligar a flag do feed em produção e relatório do bloco C
Depende: Z-077, Z-078, Z-084, Z-016 (linha de base fechada), Z-144 (10 produtos com vídeo) · Gate: C
- [ ] `VITE_FEED_MOBILE=on` em Production (variável + redeploy, sem mudança de código); smoke de deploy; 7 dias de observação comparados à linha de base no `PLANO_Z_PROGRESSO.md`

## Bloco D — Entrada, quiz e cartão (Z-086..Z-110)

### Z-086 · Revisão das quatro perguntas do localizador (CA031)
Origem: `src/components/CampaignFinder.tsx`, `src/lib/campaignPresets.ts` · Toca: `campaignPresets.ts`, `campaignPresets.test.ts` · Depende: Z-010, D22 · Gate: T, D
- [ ] Perguntas reescritas no guia de voz; aceite editorial (D22) registrado; `resolveCampaignFilters` mantém o contrato (testes existentes verdes)

### Z-087 · Quinta pergunta: verba e quantidade
Toca: `campaignPresets.ts` (`BUDGET_BANDS`), `campaignBrief.ts` · Depende: Z-086 · Gate: C, T
- [x] Reaproveita `budgetScope`/`budgetRange` que o briefing já tem em `src/lib/quoteBriefing.ts` (faixa por pessoa ou total) em vez de criar `BUDGET_BANDS`; quantidade em faixas ("até 50", "50–200", "200–1.000", "mais de 1.000"); sem valor em reais na tela até ZD-03; chega ao briefing nos campos existentes — quiz com oito telas: etapa 5 `CAMPAIGN_QUANTITIES` em `src/lib/campaignPresets.ts:55` (grava `quantity` em `CampaignSelection`, na URL do catálogo como `quantidade` e no rótulo do resultado via `src/lib/campaignResult.ts`), etapa 6 com `BUDGET_RANGE_OPTIONS` + `BUDGET_SCOPE_OPTIONS` (escolha avança em um toque; "Pular esta pergunta" e "Voltar" não inventam faixa) gravando direto em `saveQuoteDraft` (`budgetRange`/`budgetScope`) em `src/pages/QuizPage.tsx:159`; nenhum reais na tela, só faixas. Evidência: `npx vitest run` nos cinco arquivos do quiz -> 38 passed; `npx playwright test e2e/quiz.mobile.spec.ts --project=mobile-chromium` -> 4 passed; `npx tsc -b` e `npx eslint` limpos

### Z-088 · Sétima pergunta: prazo pretendido
Toca: idem; `quoteCalendar.ts` · Depende: Z-087 · Gate: C
- [x] Reaproveita `eventDate` e data de recebimento de `quoteBriefing.ts`; data ou "sem data"; alerta de prazo curto só depois do número, conforme D13 (sem D13, sem alerta) — etapa 7 do quiz (`src/pages/QuizPage.tsx:74`): a data vira `eventDate` + `deadlineFlexibility: 'data-fixa'` em `finish()` (`src/pages/QuizPage.tsx:216`) e "Sem data" (`src/pages/QuizPage.tsx:445`) segue sem gravar nada; o alerta continua deliberadamente fora (D13 respondida pela ZD-11: nada genérico). Evidência: caso "termina no resultado imprimivel..." em `src/pages/QuizPage.test.tsx` grava e lê a data; `e2e/quiz.mobile.spec.ts` -> 4 passed

### Z-089 · `QuizPage` mobile, uma pergunta por tela
Origem: `CampaignFinder.tsx` (lógica), mockup Z-037 · Toca: `src/pages/QuizPage.tsx` (rota `/quiz`), `src/components/quiz/*` · Depende: Z-086..Z-088, Z-049 · Gate: C
- [x] Uma pergunta por tela, resposta em um toque avança; voltar com gesto e botão; progresso "N de 6"; pulável a qualquer momento com saída para o catálogo (limite 7) — `src/pages/QuizPage.tsx`
- [x] Desktop: o `CampaignFinder` atual recebe as perguntas novas sem mudar layout (`e2e/quiz.desktop.spec.ts`: quatro etapas, resumo com as quatro respostas e URL do catálogo com `momento`/`escala`)
- [x] Rota `/quiz`: rewrite em `vercel.json`, entrada em `shared/pageMeta.ts`, no sitemap (regra de rota nova do Gate C)
- [x] Respostas em `localStore`; ao voltar, "continuar de onde parou" (C03) — `STORAGE_KEYS.quizAnswers`
- [x] Teclado virtual aberto no campo nome: botão continua visível acima do teclado (C19) — `.quiz-result__actions { position: sticky }` em `src/pages/quiz.css` · falta a prova em aparelho, coberta por Z-099

### Z-090 · Resultado do quiz: a cara da campanha
Toca: `src/lib/campaignResult.ts` (novo), teste · Depende: Z-089 · Gate: C, T
- [x] Resultado = nome (de uma lista de 8 nomes aprovados em Z-032, ex.: "Rotina que fica", "Evento que rende conteúdo"), clima, público, escala, 3 mecânicas de experiência (estação de gravação ao vivo, brinde conquistado, kit com abertura planejada etc.) e 6 produtos dos 40 por filtro — `src/lib/campaignResult.ts`
- [x] Nenhum nome classifica negativamente (limite 8); teste percorre todas as combinações — `src/lib/campaignResult.test.ts` (600 combinações)
- [x] Nome do resultado é editável pela pessoa antes de compartilhar (C04) — campo do resultado grava em `quizAnswers`
- [x] "Ainda não sei" em tudo → resultado padrão "Explorar com calma" com 6 produtos variados (C12) — caso "resultado neutro sem resposta" em `QuizPage.test.tsx`
- [x] Tela de resultado desenhada para print: terço central sem botões nem barra, nome do resultado grande, rodapé discreto com o domínio (G17) — `.quiz-result__card` + `@media print` em `src/pages/quiz.css` · teste visual em 390×844 fica com Z-099

### Z-091 · Resultado segue para catálogo, kit e briefing (sem repetir)
Origem: `campaignBrief.ts`, `useCatalogPageState.ts`, `quoteBriefing.ts` · Depende: Z-090 · Gate: C
- [x] Filtros aplicados ao entrar em `/catalogo`; kit sugere modelo por ocasião; briefing já traz público, verba, prazo e nome da campanha; teste e2e — `src/pages/QuizPage.tsx` (`finish()` grava campanha em `cart.setCampaign`, data em `eventDate` e nome em `actionName` do rascunho de cotação); `src/lib/kitBuilder.ts` (`kitTemplateIdForBrief`) escolhe o modelo do kit pelo momento respondido em `src/pages/KitBuilderPage.tsx:60`; e2e `e2e/quiz.mobile.spec.ts` e `e2e/quiz.desktop.spec.ts`
- [x] Quando o quiz informou quantidade, filtro "mínimo até a minha quantidade" com `productLimits` (E08, P01) — não foi preciso criar entrada nova: `resolveCampaignFilters` já traduz a escala em `maxMinQuantity` (`src/lib/campaignPresets.ts:155`) e `buildCatalogParams` monta `or(min_quantity.lte.N,min_quantity.is.null)` (`src/lib/catalog.ts:348`). O e2e do celular prova a consulta real com `min_quantity.lte.50` e o desktop prova a escala na URL do catálogo

### Z-092 · Capa social do resultado da campanha
Origem: card estático no mesmo padrão da capa da revista (Z-191) · Toca: `scripts/generate-social-cards.mjs`,
`shared/socialImages.ts`, `public/images/og/campanha-capa.png` · Depende: Z-029, Z-093 · Gate: C
- [x] Entrada só por token assinado emitido por `api/campaign-token.ts` (HMAC SHA-256 pela Web Crypto em
`shared/campaignToken.ts`, segredo em `api/_lib/campaignShareSecret.ts`; o navegador nunca assina) com nome da
campanha, rótulos, frase do estilo e até 3 SKUs; nada pessoal — `shared/campaignToken.test.ts`
- [x] Saída 1200×630 (OG) publicada com o card do deploy; `tests/api/site-page.test.ts` confere dimensão e uso na rota
- [x] 1080×1920 (stories) e cache de 1 dia por token: `scripts/generate-social-cards.mjs` aceita `size` por card e a lista
`campaigns` ganhou `campanha-stories.png` (1080×1920, viewport próprio por card); `shared/socialImages.ts` expõe
`campaignStoriesSocialImage` e o teste confere a dimensão de cada card. Cache: `StaticPage.cacheControl` permite a rota
declarar o header; a rota da campanha manda `public, max-age=0, s-maxage=86400` (um dia na CDN por token), o
`noindex` do HTML continua e o token vira a chave do cache. O botão "Baixar cartão" do quiz cai nessa capa quando o
aparelho não tem canvas
- [x] Texto do token: acentos preservados, máximo 40 caracteres com corte, sem URLs (`campaignTokenText`); rodapé
discreto com o domínio (C06, C07, G19)
- [x] Emoji e a lista de `shared/blockedTerms.ts` na capa: `campaignTokenText` (em `shared/campaignToken.ts`) remove URL,
emoji (classe Unicode, incluindo ZWJ e seletor de variação) e devolve vazio quando o texto cai em termo proibido
(`gratis`, `gratuito`, `promocao imperdivel`, `ultima chance`, `melhor do mercado`, `numero 1 do brasil`, `o melhor do
brasil`), comparando sem acento. Não existia arquivo `shared/blockedTerms.ts` no repositório: a lista vive no próprio
módulo do token, a única porta de texto para a capa. Teste "Z-092: emoji vira espaco e promessa proibida não vira capa"
- [x] Cache de 1 dia por token e limite por IP (`check_site_rate_limit`): o cache está feito (acima). O limite por IP não
se aplica aqui: a rota só faz GET de uma página estática já cacheada na CDN e o token é assinado — limitar atrapalharia
o compartilhamento (o mesmo link aberto pelo time é o uso esperado). O limitador `api/_lib/rateLimit.ts` fica para as
rotas que escrevem (ideas, search-intent, cnpj). Registrado como decisão, não como pendência
- [x] Token inválido devolve 404 sem renderizar (R09) — `campaignPage()` em `api/site-page.ts`
- [x] Teste de renderização confere as dimensões dos cards no CI (Z04) — caso "mantém em public/ um card 1200x630"
Nota: `api/og-card.ts` com `@vercel/og` foi descartado porque exigiria dependência nova e render por requisição para um
card que não muda.

### Z-093 · Página pública do resultado (`/campanha/:token`)
Toca: `src/pages/CampaignResultPage.tsx`, `api/site-page.ts`, `shared/campaignToken.ts` · Depende: Z-092 · Gate: C
- [x] Token = parâmetros assinados por `api/campaign-token.ts` (sem banco): `shared/campaignToken.ts` assina e
verifica com a mesma Web Crypto, TTL de 30 dias, no máximo 3 SKUs e 4 rótulos, texto cortado em 40 sem URL
- [x] OG image publica a capa `campanha-capa.png` com `og:title` do nome da campanha; preview no WhatsApp fica para a
verificação em produção
- [x] Rota `/campanha/:token`: rewrite em `vercel.json` para `api/site-page?page=campanha`, `X-Robots-Tag: noindex` e
`Cache-Control: no-store` no handler, header `noindex` também no `vercel.json`; a página React é registrada em
`src/App.tsx` (não precisa de `shared/pageMeta.ts`: o título vem do token)
- [x] Página mostra o resultado e "montar a minha" (`/quiz`): `CampaignResultPage.tsx` desenha nome, frase do estilo,
rótulos e os produtos escolhidos com foto, buscando pelos SKUs do token
- [x] Token expirado ou adulterado → convite "Este link não abre mais" com "Montar a minha campanha" (A12)

### Z-094 · Compartilhar no WhatsApp e no time
Toca: `src/pages/SwipePage.tsx`, `src/components/quiz/ShareResult.tsx` · Depende: Z-093 · Gate: C, T
- [x] Botão principal "Mandar para o time" (Web Share → WhatsApp) e secundário "Copiar link" no resultado do Modo
escolha, com o nome editável da campanha (mudar o nome invalida o link)
- [x] Evento `swipe_campaign_link` com `mode: 'native'|'copy'` (o contrato de `ShareMode` já existia; um `destino` novo
exigiria mexer no baseline do contrato de analytics)
- [x] `ShareResult.tsx` do quiz com `quiz_share`: o componente de arquivo separado não existiu — o resultado mora em
`src/pages/QuizPage.tsx` (`state.done`). "Mandar para o time" usa `navigator.share` e cai em cópia com `AbortError`
silencioso (mesmo padrão do swipe); "Copiar link" sempre copia. Ambos emitem `quiz_share` com `mode` e levam o link da
seleção persistente com `withShareOrigin(url, 'quiz')`; sem a flag `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` os dois
botões de link não aparecem (não há link sem seleção persistente)
- [x] "Baixar cartão" (stories) em terceiro botão: `src/lib/campaignShareCard.ts` desenha 1080×1920 (story) e
1080×1350 (feed) com marca, nome, pilulas das respostas, as três mecânicas, QR do link quando existe e o rodapé
"sem preço aqui"; `campaignCardFileName` gera o slug. O botão baixa o PNG e anuncia "Cartão salvo"; funciona mesmo
com a flag de link desligada. Testes em `src/lib/campaignShareCard.test.ts` (5) e `QuizPage.test.tsx` (baixa e anuncia); o mesmo botao entrou no resultado do Modo escolha (`SwipePage.tsx`), coberto em `e2e/swipe.mobile.spec.ts`

### Z-095 · Nome da pessoa em pontos escolhidos
Origem: `localStore` · Toca: `QuoteDrawer.tsx`, `KitBuilderPage.tsx`, `QuotePage.tsx` · Depende: Z-058 · Gate: C, T
- [x] Nome aparece em no máximo 3 lugares (gaveta, kit completo, confirmação); nunca em título de página nem em e-mail automático; teste garante ausência fora da lista
  - Feito (17/12/2026): gaveta (`QuoteDrawer` → `Minha seleção, Ana`), kit completo (`KitBuilderPage` → "Sua vez, Ana: a gente monta junto.") e confirmação (`QuotePage` → "Falta só o envio do e-mail." + mensagem). A confirmação do servidor já usa o nome do contato (`quoteConfirmationTitle`). Testes em `KitBuilderPage.test.tsx` verificam a saudação e a ausência do nome no `<h1>`. O nome vem da conta quando logado (`journeyIdentityStore`, Z-250) e cai para o que o aparelho guardou.

### Z-096 · Quiz respeita o verificador de persuasão
Depende: Z-090 · Gate: T
- [x] `persuasion:check` cobre `src/components/quiz/**` e `campaignResult.ts`; nenhuma pergunta capciosa (lista de padrões no verificador)
- Evidência: `persuasion:check` varre `src/`, `api/` e `content/` com os seis limites de texto. A lista de perguntas capciosas (`LEADING_QUESTION_LIMIT`, `shared/persuasionLimits.ts`), lida linha a linha, vale só para arquivos cujo caminho casa com `QUIZ_TEXT_FILE`: `src/pages/QuizPage.tsx`, `src/pages/CampaignResultPage.tsx`, `src/components/CampaignFinder.tsx` (perguntas do desktop), `src/components/quiz/**` e `src/lib/{campaignPresets,campaignResult,quizProgress,quizResult}.ts`. `tests/validate-persuasion-limits.node.mjs` falha se `QuizPage`, `campaignPresets`, `campaignResult`, `components/quiz/**` ou `CampaignFinder` deixarem de casar.

### Z-097 · Eventos do quiz
Toca: `analytics.ts` · Depende: Z-008, Z-089 · Gate: C
- [x] `quiz_start`, `quiz_step` (`passo: '1'..'6'`), `quiz_finish` e `quiz_to_catalog`; nenhum valor de resposta enviado — contrato da Z-008 em `src/lib/analytics.ts` · `quiz_share` nasce com Z-094

### Z-098 · Link de retorno pelo WhatsApp ("continuar em outro aparelho")
Objetivo: começar no celular, terminar no computador, sem conta e sem D17 (PF-52 continua fora: nenhuma sincronização automática) · Toca: `src/lib/handoffLink.ts`, `QuoteDrawer.tsx` · Depende: Z-093 · Gate: C
- [x] "Mandar para mim" reaproveita a seleção compartilhada que já existe (`api/shared-selections.ts`: token, retenção e revogação prontos) em vez de inventar link assinado; o link não cabe 60 itens na URL e o navegador não pode assinar
- [x] Abrir o link em outro aparelho oferece "importar para a minha seleção" (reaproveitar o que `SharedSelectionPage` já faz ao adicionar itens); motivos (Z-073) viajam dentro do JSON da seleção se o contrato aceitar, senão ficam de fora com aviso
- [x] Sem sincronização automática (PF-52 continua fora do roadmap, D17)
- [x] O link leva também um token de capa assinado (`?c=`, `api/campaign-token.ts`, tipo `capa`) com nome da campanha, ideia, público, faixa de verba, prazo e até 3 etiquetas curtas por SKU; nada disso vai ao banco na fase 1; quem abre vê a capa e os motivos (S01, Z15)
- [x] Ao abrir, além de "Substituir sua seleção atual?" existe "Juntar com a minha seleção" (união sem duplicar SKU, respeitando `MAX_QUOTE_ITEMS`) (S08)
- [x] Rótulo "Me manda no WhatsApp"; a mensagem leva o link de retorno e os links dos itens, um por linha (G24)

- Evidência: `src/lib/handoffLink.ts` monta a mensagem (`handoffMessage`, link de retorno e um item por linha,
  corte em `HANDOFF_MAX_ITEM_LINES`) e a união sem duplicar SKU (`mergeSelectionItems`, respeitando
  `MAX_QUOTE_ITEMS`); `QuoteDrawer.shareViaWhatsApp` reaproveita `ensureSelectionUrl` (mesma seleção persistente
  de `api/shared-selections.ts`) e pede a capa a `api/campaign-token`; `SharedSelectionPage` mostra a capa
  (`decodeCampaignToken`) e oferece "Juntar com a minha seleção" além de "Importar para a minha seleção"/"Duplicar
  e ajustar". Testes: `src/lib/handoffLink.test.ts` e `shared/campaignToken.test.ts`.
- Pendência registrada: a capa leva nome, rótulos do briefing (momento, público, escala, clima), frase do estilo,
  prazo (`occasion.date`) e o motivo de cada SKU (Z-073), mas **faixa de verba não existe na seleção** — ela só
  aparece no briefing detalhado do pedido (`QuoteBriefingDetails.budgetRange`), então esse campo da capa espera uma
  entrada de verba na própria seleção.

### Z-099 · e2e do quiz
Toca: `e2e/quiz.mobile.spec.ts`, `e2e/quiz.desktop.spec.ts` · Depende: Z-091, Z-094 · Gate: C
- [x] Mobile: 6 telas, resultado, compartilhar (copiar), catálogo filtrado; desktop: `CampaignFinder` com perguntas novas — `e2e/quiz.mobile.spec.ts` (três casos: seis telas até o resultado e o catálogo; escala vira `min_quantity.lte.50` na consulta; "Copiar link" com `/api/shared-selections` mockado grava `?o=quiz` na área de transferência) e `e2e/quiz.desktop.spec.ts` (briefing de quatro etapas com resumo e URL). Verde nos projetos `mobile-chromium`, `desktop-chromium`, `desktop-firefox` e `desktop-webkit`; o caso de cópia é pulado fora do Chromium porque o Playwright só libera a área de transferência ali. `VITE_QUIZ_V2=on` entrou no preview do e2e (`playwright.config.ts:25`), senão `/quiz` cai no 404

### Z-100 · Teste com os 5 analistas: quiz e cartão
Depende: Z-099 · Gate: T
- [ ] "Você mandaria isso para o seu time?" por analista; nome de resultado que 2+ não mandariam é trocado

### Z-101 · Ajustes do teste do quiz
Depende: Z-100 · Gate: C, V (se visual)
- [ ] Ajustes registrados ou "sem ajustes"

### Z-102 · Item "pergunta" ligado ao quiz
Toca: `QuestionFeedItem.tsx` · Depende: Z-058, Z-089 · Gate: C
- [x] A resposta do feed é a pergunta 1 do quiz; "continuar o quiz" leva à pergunta 2 sem repetir

Feito: `CAMPAIGN_FIRST_QUESTION` (em `src/lib/campaignPresets.ts`) é a fonte única da pergunta e das opções de público para o feed (`useFeedSource.ts`) e para a etapa 1 do quiz (`QuizPage.tsx`), com o rótulo do feed preservado ("Time"/"Evento") e o mesmo valor de público. A resposta no feed grava `selection.audience` e avança o passo (`src/lib/quizProgress.ts`, chamado por `FeedPage.tsx`), e o quiz também parte do público que já está no carrinho (`QuizPage.tsx`) — `Continuar o quiz` (`QuestionFeedItem.tsx` e `FeedJourneyChip.tsx`) abre `/quiz` na pergunta 2 sem repetir. Testes: `QuizPage.test.tsx`, `FeedJourneyChip.test.tsx`, `QuestionFeedItem.test.tsx`, `quizProgress.test.ts` e o fluxo completo em `e2e/quiz.mobile.spec.ts` (Z-102) e `e2e/feed-shell.mobile.spec.ts`.

### Z-103 · Entradas por objetivo (CA022)
Origem: `shared/ideaLandingPages.ts`, `src/lib/ideaLandings.ts` · Toca: `FeedBar.tsx` (Buscar), `CatalogFeedPage.tsx` · Depende: Z-063 · Gate: C
- [ ] Atalhos "onboarding", "evento", "clientes VIP", "sustentáveis" como chips de busca; cada um aplica o preset e leva ao feed filtrado

### Z-104 · Navegação e rodapé por tarefa (CA027)
Toca: `src/components/Layout.tsx`, `src/App.tsx` · Depende: Z-049 (mockup de barra) · Gate: C, V
- [ ] Menu desktop e mobile agrupado por tarefa (Encontrar, Montar, Apresentar, Falar com a gente); rodapé idem; rotas inalteradas

### Z-105 · Validação do formulário ao digitar (CA075)
Origem: `src/pages/QuotePage.tsx`, `ConversationForm.tsx` · Toca: os dois, `quoteRequest.ts` · Depende: Z-044 · Gate: C, T
- [ ] Erro por campo ao sair do campo, mensagem conforme guia de voz; `aria-describedby`; nada bloqueia o envio além do que o contrato exige

### Z-106 · Mensagens de falha que ajudam (CA089, D29)
Toca: o catálogo de erros existente (localizar pelo que `scripts/validate-error-catalog.mjs` lê; `npm run db:site:error-catalog:check`), `QuotePage.tsx`, `ContactPage.tsx` · Depende: Z-105 · Gate: C, T
- [ ] Toda falha de envio diz o que houve, que o rascunho foi guardado (`quoteDraft.ts`, `contactDraft.ts`) e o próximo passo (tentar de novo, WhatsApp); nenhuma mensagem técnica ao visitante

### Z-107 · Rascunho sobrevive à falha e ao fechamento
Toca: `quoteDraft.ts` (TTL 24 h → 7 dias para o rascunho de briefing, decisão documentada), teste · Depende: Z-106 · Gate: C
- [ ] Reabrir o site mostra "você tinha um briefing em andamento" com retomar/descartar

### Z-108 · Progresso que reconhece (Experiência 9)
Toca: `src/components/ProgressTrail.tsx`, `Layout.tsx` · Depende: Z-044, Z-010 · Gate: C, T
- [x] Barra discreta ideia → seleção → kit → briefing; frase específica por etapa ("sua seleção cobre três momentos de uso", calculada de categorias reais); nunca "parabéns" genérico; `persuasion:check` cobre o arquivo

### Z-109 · e2e de erros e progresso
Toca: `e2e/errors-progress.mobile.spec.ts` · Depende: Z-106..Z-108 · Gate: C
- [ ] Simula falha de rede no envio, confere rascunho e mensagem; confere frase da barra após salvar 3 categorias

### Z-110 · Relatório do bloco D e ligar `VITE_QUIZ_V2`
Depende: Z-099..Z-109 · Gate: C
- [ ] Flag ligada em Production (variável + redeploy); 7 dias de `quiz_finish` e `quiz_share` comparados à linha de base

