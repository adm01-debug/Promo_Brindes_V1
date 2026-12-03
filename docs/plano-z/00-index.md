# Plano em 300 etapas — Feed mobile, Carnegie e brinde com vida (Promo Brindes V1)

Data: 02/12/2026. Projeto: `adm01-debug/Promo_Brindes_V1`. Prefixo das etapas: `Z-001` a `Z-300`.
Público deste documento: o agente de IA que vai executar, o dono (`adm01-debug`) que decide e aceita, e quem grava conteúdo.

**Estado: planejado. Nenhuma etapa executada.** Este documento autoriza só a si mesmo. Não reabre os planos encerrados por consolidação em 01/12/2026 (`docs/contexto/regras/manual/encerramento-planos-20261201.md`), não acrescenta linhas ao ledger de 230 ids (`npm run ledger:check` continua intacto) e não reescreve `docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md` nem `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md`. Onde uma etapa absorve um id de origem (CA016, CA021, CA022, CA027, CA030, CA031, CA061, CA066, CA067, CA075, CA088, CA089, NOVO-UX-07, PF-52), o id vem citado; a fonte do que falta continua sendo o backlog consolidado de `docs/decisoes/2026-12-01-decisoes-delegadas.md`.

---

## 0. Como ler e executar este plano

### 0.1 Formato de cada etapa

```

### Z-NNN · Título
Objetivo · Origem (de onde vem o código: V4 = Promo_Gifts_V4, lib = pacote npm, novo) · Toca (arquivos) · Depende (etapas) · Gate (tipo de aceite)
- [ ] critérios de "pronto" verificáveis
```

Uma etapa só muda de **planejada** para **entregue** quando todos os itens do checklist estão marcados com evidência (arquivo:linha, SHA, URL de deploy, captura sanitizada, saída de comando). Estados intermediários: `em execução`, `bloqueada (motivo)`, `adiada por decisão`, `dispensada por evidência`. Nenhum deles conta como entregue.

### 0.2 Gates (critérios comuns por tipo de etapa)

| Gate | Quando | O que exige |
| --- | --- | --- |
| **C** código | toda etapa com diff em `src/`, `api/`, `shared/`, `scripts/`, `e2e/` | marcador `Z-NNN` em comentário no código ou teste que a etapa produziu; **rota nova** = rewrite em `vercel.json` para `api/site-page` (o catch-all manda rota desconhecida para `api/not-found`), entrada em `shared/pageMeta.ts` e decisão sitemap/`noindex` (página por token = `X-Robots-Tag: noindex`, como `/selecoes/compartilhada`); `npm run lint && npm run typecheck`; `npx vitest run <arquivos tocados>`; `npm run persuasion:check && npm run claims:check` quando houver texto novo; `npm run check:performance-budget` quando tocar rota ou bundle; spec Playwright no projeto `mobile-chromium` quando tocar tela; PR com evidência no corpo |
| **V** visual | layout, hierarquia, tipografia, cor, espaçamento, animação, responsividade | PNG de proposta (desktop e celular quando os dois mudam) em `docs/aprovacoes-visuais/`, linha em `REGISTRO.md` e `registro.json` com dono, data, PR e SHA-256; `npm run approvals:visual:check` verde; aprovação escrita do dono citada literalmente no corpo da PR (`docs/agentes/aprovacao-visual-design.md`) |
| **B** banco do site | qualquer DDL em `xlzmclcjdncjfdrjxclt` | migration aditiva `site-supabase/supabase/migrations/YYYYMMDDHHMMSS_descricao.sql`; pgTAP em `site-supabase/supabase/tests/database/`; `npm run db:site:guard` e `npm run db:site:dry-run`; artefatos `db:site:types`, `db:site:dictionary`, `db:site:schema-doc` regenerados e commitados; PR **aberta aguardando o dono** (regra 8 do `AGENTS.md`) |
| **G** BD Gold | qualquer leitura nova no catálogo `doufsxqlfjyuvxuezpln` | **ZD-09 (02/12): o agente aplica direto**, só `CREATE VIEW` / `GRANT SELECT TO anon`, nunca tabela, função ou dado; sem custo, margem, fornecedor ou estoque na view; SQL idêntico vai como migration no repo `adm01-debug/Promo_Gifts_V4` por PR (branch própria, título `chore: views do site`) no mesmo dia; `docs/decisoes/` registra o que foi criado; o contrato é conferido por `npm run check:catalog-contract` |
| **T** texto/conteúdo | copy, cartões, camadas de produto, prompts | passa `persuasion:check` e `claims:check`; toda afirmação numérica tem fonte no inventário `docs/inventario-afirmacoes/`; texto de campanha tem aceite editorial (D22) |
| **D** decisão do dono | custo, arquitetura, dado destrutivo, CI, segredos, config de autenticação | registrada em `docs/decisoes/<data>-<assunto>.md` com a frase do dono; sem registro a etapa fica `bloqueada` |
| **S** serviço externo | Cloudflare, provedor de IA, OAuth | chave só em variável de ambiente da Vercel ou segredo; nunca no repo; `npm run env:example:check` atualizado |

### 0.3 Fluxo Git obrigatório (resumo do `AGENTS.md` e de `docs/agentes/github-ci.md`)

1. Antes de cada lote: listar PRs abertas (`github_graphql` com `pullRequests(states:OPEN){ nodes { number files { nodes { path } } } }`). PR aberta nos mesmos arquivos → parar e avisar o dono.
2. Uma branch por lote, de `main` atualizado: `claude/<feat|fix|chore|infra>-<slug>-<AAMMDD-HHMM>`. Nunca em `main`, nunca em branch alheia.
3. Um commit atômico por PR quando possível (`github_push_files`), mensagem curta em PT-BR com prefixo.
4. PR sempre; corpo = por quê + evidência real. Merge pelo agente só com CI verde, sem conflito e escopo comum (front, função Vercel, workflow de teste, config). Fica aberta para o dono: DDL, CI/workflows, segredos, custo, arquitetura, dado destrutivo.
5. Merge em `main` = deploy em produção pela Vercel (`release.yml`). Depois do merge: conferir `github_list_workflow_runs`, `npm run smoke:deployment` contra a URL de produção, e reportar.
6. Lotes e branches sugeridas estão na seção 6.

### 0.4 Regras do domínio que nenhuma etapa pode violar

- O site **não vende online**: não há checkout, carrinho com pagamento ou preço de venda público até a decisão **ZD-03**. O catálogo lê somente `v_site_products_public` (D16); nunca a view legada com preço.
- **Não inferir idade nem traços pessoais** para classificar visitantes. "Geração Z" é hipótese de público para desenhar; não é um segmento calculado no código nem um texto que o site mostra.
- Os seis limites de `docs/inventario-afirmacoes/CHECKLIST-PERSUASAO.md` continuam barrando publicação: urgência falsa, culpa ao recusar, elogio automático, prova social inventada, dado presumido, consentimento disfarçado. Dois limites novos entram em **Z-009**: nenhum jogo esconde o caminho direto para catálogo ou contato; nenhum resultado de quiz classifica a pessoa de forma negativa.
- Frases aprovadas preservadas: "Entender para atender", "Excelência em cada detalhe", "Conectando Marcas e Pessoas", "Encantar pessoas, somos bons nisso!". Atendimento da Promo = "nosso time de especialistas". Tipografia aprovada: Space Grotesk e Inter (Gift Lovers by Promo).
- Fotos, cases, depoimentos e marcas de terceiros só com material identificado e autorização escrita (D15). A existência de um case não autoriza inventar o conteúdo.
- Nenhuma foto ou vídeo de banco de imagens em lugar nenhum do site: só material da Promo ou de cliente autorizado, marcado na camada de conteúdo (`origem`). Rosto só com autorização escrita.
- Nada de dado pessoal, mensagem real de cliente ou segredo no repositório. Logo e respostas ficam no navegador até o envio do briefing ou até a conta existir (seção 3.5).
- Preço, prazo, mínimo, técnica, embalagem e alegação ambiental exigem fonte. Valor desconhecido não vira zero nem promessa.
- O código do Promo Gifts V4 é **copiado para este repo** (mesmo dono), nunca importado em tempo de execução nem alterado lá para servir ao site (`docs/agentes/aprovacao-visual-design.md`, último item).

---

## 1. Análise consolidada (evidências que sustentam as etapas)

### 1.1 O site hoje (lido em `main`, 02/12/2026)

| Frente | Evidência | Consequência |
| --- | --- | --- |
| Celular | Home a 390 px mede ~14.200 px (17 telas); a dobra é badge, kicker, título, parágrafo, dois botões e busca; o primeiro produto aparece após 2,5 telas; "Tendências da vez" é carrossel horizontal de 8 cards (`src/pages/HomePage.tsx:107`, `pageSize: 8`) | A home mobile vira feed vertical (bloco C); desktop não muda |
| Catálogo | paginação "Anterior / Página N / Próxima" (`src/pages/CatalogPage.tsx:87`), 7.994 produtos, painel "Afinar o radar" | Rolagem contínua por cursor, chips no topo, os 40 curados primeiro (Z-060..Z-066) |
| Vídeo e gesto | `<video>` não existe em `src/`; nenhum handler de toque além de rolar | Componente de vídeo mudo com legenda (Z-067..Z-071); swipe (bloco E) |
| Card de produto | `src/components/ProductCard.tsx`: código, descrição truncada, "Mín. 10 un.", "Proposta sob medida", Adicionar | Card-quadro (Z-057) |
| Entrada por intenção | `src/components/CampaignFinder.tsx` + `src/lib/campaignPresets.ts` (momento, público, escala, clima) | Vira o quiz (bloco D); não criar questionário concorrente |
| Seleção e compartilhamento | `QuoteDrawer`, `SharedSelectionPage`, `api/shared-selections.ts`, `api/_lib/sharedSelections.ts`, migrations `add_revocable_shared_selections`, `preserve_kits_in_shared_selections` | Base da página de aprovação e da revista (blocos G e H), sem DDL na fase 1 |
| Kit | `src/pages/KitBuilderPage.tsx`, `src/lib/kitBuilder.ts` (templates essencial/experiencia/completo, `minimumKitQuantity`, `kitPackagingAdvice`) | Ganha modelos por ocasião, caixa e abertura (Z-171..Z-186) |
| Conta | `/entrar` (link, código ou senha; `CustomerLoginPage.tsx`), `/minha-conta` com `SavedSelections`, favoritos de ocasião (`customer_occasion_favorites`), histórico de orçamentos; auth no projeto isolado `xlzmclcjdncjfdrjxclt` (`src/lib/siteSupabase.ts`) | Estúdio da marca (bloco I) nasce aqui; login progressivo, nunca na entrada |
| Medição | `src/lib/analytics.ts` (`FunnelEventMap`, `ALLOWED_PROPERTIES`, redação de URL), Vercel Analytics e Speed Insights | Eventos novos entram no mapa com propriedades em faixas (Z-008; linha de base em Z-014..Z-018); Vercel Analytics é sem cookie, **não reconhece visitante que volta em outro dia** (Z-019) e cobra por evento (ver 3.6) |
| SEO/GEO | `api/_lib/pageShell.ts` injeta título, descrição, canonical, OG, JSON-LD e um `<noscript>` de uma linha; `api/product-page.ts` e `api/site-page.ts` servem o shell; `public/robots.txt` fixa `promo-brindes-v1.vercel.app` como sitemap; não há `llms.txt` | Google lê (executa JS); GPTBot, ClaudeBot e PerplexityBot não executam JS e veem página vazia. Conteúdo de produto passa a sair no HTML do servidor (Z-021..Z-026) |
| Segurança | CSP em `vercel.json`: `script-src 'self'`, `font-src 'self'`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' https: data:`, `connect-src` só os dois Supabase e `va.vercel-scripts.com`; sem `media-src` | Fontes e vídeo precisam ser do próprio domínio ou de origem adicionada à CSP (Z-011, Z-068); script de terceiro (Clarity) exige decisão ZD-04 |
| Stack | React 19, Vite, react-router 7, gsap, @fontsource (Inter, Space Grotesk), lucide; **sem** Tailwind, React Query, Zustand, framer-motion; CSS próprio com classes BEM | Código de UI do V4 precisa de pele nova ou Tailwind prefixado (ZD-01) |
| Verificadores | `scripts/validate-persuasion-limits.mjs`, `validate-commercial-claims.mjs`, `validate-visual-approvals.mjs`, `gerar-indice-etapas.mjs` (só prefixos E e N), `check-performance-budget.mjs`, `validate-agent-instructions.mjs` | Prefixo Z entra no índice (Z-006); todo texto novo passa pelos dois verificadores |
| Decisões pendentes do dono que este plano herda | D4 (SLA de resposta), D12 (horário, e-mail, WhatsApp), D13 (prazo típico), D14 (domínio oficial), D15 (acervo real), D16 (`updated_at` e `personalization_techniques` na view do site), D17 (cinco ideias fora do roadmap, inclui comentários na seleção compartilhada e sincronização entre aparelhos), D22 (aceite editorial) | Cada etapa que depende cita a decisão; o plano não a contorna |

### 1.2 O que vem do Promo Gifts V4 (`adm01-debug/Promo_Gifts_V4`, público, lido em 02/12/2026)

Mesmo dono, mesma base React 19 + Vite + react-router 7 + supabase-js. Diferenças: Tailwind 3.4, React Query, Zustand, framer-motion, radix. Regra de porte: **copiar arquivo por arquivo para `src/lib/pg4/`** com cabeçalho citando o caminho de origem e o SHA do commit lido; nunca `git submodule`, nunca import remoto. Lógica (hooks, helpers, prompts, SQL, esquemas Zod) porta limpa; componentes visuais recebem pele do site ou Tailwind prefixado (ZD-01).

| Capacidade | Arquivos de origem no V4 | Uso no site | Bloco |
| --- | --- | --- | --- |
| Revista (12 modelos, renderizador, impressão, leitor público) | `src/pages/magazine/components/templates/{TemplateRegistry.ts,shared.ts,chrome.tsx,editorial/*,catalog/*,corporate/*}`, `components/MagazinePageRenderer.tsx`, `pagination.ts`, `printReadiness.ts`, `magazine.css`, `MagazinePrintPage.tsx`, `PublicMagazineView.tsx`, `hooks/{useMagazineReaderState,useMagazineBookmarks,usePageZoom,usePresentationMode}.ts`; schema `src/integrations/supabase/magazine-schema.ts`; edge `supabase/functions/magazine-public-view`, `magazine-import-local` | Revista da campanha a partir da seleção compartilhada; fase 2 importa para as tabelas do V4 | G |
| Modo apresentação | `src/components/presentation/PresentationMode.tsx` (esconde preço e menus, um produto por slide) | "Apresentar para o chefe" | H |
| Caixa isométrica, seletor de caixa, volume | `src/components/kit-builder/{KitIsometricPreview,BoxSelector,BoxComparisonDialog,VolumeIndicator,KitVisualPreview}.tsx`, `kitMockupDimensions.ts` | Abertura de caixa com corpo real; cabe/não cabe | G |
| Modelos de kit e biblioteca | `src/components/kit-builder/{KitTemplates,KitOccasionSelector,KitIdentityPicker}.tsx`, `src/components/kit-library/*` | Modelos por ocasião | G |
| Kit por IA e identidade do kit | `supabase/functions/kit-ai-builder/index.ts` (prompt → caixa + itens + tipo + justificativa, tool-calling JSON), `kit-identity-suggest/index.ts` (nome → tag, cor, ícone) | Prompts, esquemas e validação Zod portados para `api/` | G, J |
| Comparador | `src/components/compare/{ComparisonDuelView,ComparisonMobileView,ComparisonHighlights,ComparisonScoreCard}.tsx`; edge `comparison-ai-advisor` | Duelo de brindes | E |
| Mockup com logo | `src/components/mockup/{LogoPositionEditor,MultiAreaManager,MockupColorSelector,MockupBeforeAfter,MockupCompareDialog,ShareMenu,ArtFileUpload}.tsx`; edge `generate-mockup/index.ts` (composição por `OffscreenCanvas`, áreas por produto, limites em `limits.ts`); migrations `*mockups_geometry*`, `*kit_print_areas_anon*` (views de área com leitura anônima) | "Ver com minha marca": modelo de geometria e composição no navegador | I |
| Cores do logo | edge `analyze-logo-colors/index.ts` (Gemini) | Só a ideia; no site a extração é local, sem IA (Z-242) | I |
| Favoritos com nota e reação | `src/components/favorites/{ItemNoteEditor,QuickListPicker,CreateListDialog,FavoritesEmptyStateSmart}.tsx`; migration `*favorite_item_reactions*` | "Por que escolhi" na seleção; reação do chefe (fase 2, ZD-08) | H |
| Estados vazios inteligentes | `src/components/collections/CollectionsEmptyStateSmart.tsx`, `favorites/FavoritesEmptyStateSmart.tsx` | Padrão de tela vazia em vez de tour | C |
| Busca | `src/components/search/{SmartSearchInput,SearchWithSuggestions,useQuickSuggestions.ts,searchCache.ts}`; edge `semantic-search/index.ts` (expansão por Gemini com fallback por palavra), `product-visual-search/index.ts` (Roboflow), `voice-agent` | Busca por intenção na fase 2; por foto e voz na fase 3 | C, K |
| Preço por quantidade | `src/components/pricing/{QuantityPriceCalculator.tsx,calculator/QuantityComparisonTable.tsx}`; migration `*price_tiers*` | Faixas por volume e verba, **só com ZD-03** | F |
| Prazo de produção | `src/components/freight-plan/ProductionLeadTimeCard.tsx` + hook `useProductionLeadTime`; migration `*production_lead_time_calendar*` | "Para chegar até X, peça até Y" (urgência honesta) | F |
| Técnicas de gravação | `src/components/personalization/{TechniqueSelector,TechniqueSLACard}.tsx`, `mockup/TechniqueTooltip.tsx`; migrations `*techniques_public_rebuild_v*`, `*techniques_for_lovable*` | Camada "técnica lado a lado" | F |
| Copy por produto | edge `word-magic/index.ts` (DeepSeek, config por categoria, campos travados, 500–900 caracteres) | Rascunho da camada "vida do brinde", prompt reescrito | F |
| SEO por produto | edge `generate-product-seo/index.ts`; `src/components/seo/PageSEO.tsx` | Título e descrição dos 40 | A |
| Imagens | edge `image-proxy`, `generate-blurhashes`, `backfill-image-dimensions` | Placeholder blurhash e proxy com cache | C |
| Tendências | `src/components/intelligence/{HotSearchesCard,TrendingProducts,UnmetDemandCard,TopCategoriesCard}.tsx`; migrations `*trends_tables*`; edges `trends-insights`, `market-intelligence-insights` | "Mais pedido esta semana" e "empresas do seu setor pedem…" agregados e anônimos | K |
| Novidades | `src/components/novelties/*` | "Chegou esta semana" | K |
| Datas comemorativas | edge `commemorative-dates/index.ts`, `src/components/filters/CommemorativeDateFilter.tsx` | Mesma fonte do calendário do site | H |
| CNPJ | edge `cnpj-lookup/index.ts` | Preencher empresa e setor | I |
| Limite de uso e upload seguro | edges `rate-limit-check/index.ts` (RPC `check_edge_rate_limit`), `secure-upload/index.ts`, `_shared/*` | Padrão da função de IA e do upload de logo (portado para `api/` e para RPC do site) | J, I |
| Assistente de ideias | edge `expert-chat/index.ts` (1.481 linhas: expansão da mensagem em termos de busca, filtros, histórico, TTS por ElevenLabs), `mockup-assistant/index.ts` (persona "Matheus", só orientação) | Orquestração do "Me dá uma ideia"; persona trocada | J |
| Celebração | `src/components/effects/{SuccessCelebration,MiniConfetti}.tsx` | Só em "briefing enviado" e "aprovado" | H |
| Imagem de campanha por IA | `src/pages/magic-up/*`, edge `generate-ad-image` (Gemini imagem), `MagicUpBrandSafetyChecklist.tsx` | Fase 3, só para conta, custo por imagem (ZD-02) | I |

Fica no V4 e não vem: admin (422 componentes), BI, inventário, reposição, clientes, Bitrix sync, MCP server, conexões, cotação com margem, proposta PDF do vendedor, tours de onboarding, QA/dev.

### 1.3 Bibliotecas de terceiros escolhidas (menor peso que resolve)

| Necessidade | Escolha | Por quê | Alternativa rejeitada |
| --- | --- | --- | --- |
| Rolagem por tela e feed infinito | CSS `scroll-snap-type: y mandatory` + `@tanstack/react-virtual` (~3 kB) | nativo no celular; virtualização evita 8 mil nós | `react-window` (sem suporte a altura variável simples), `swiper` (pesado) |
| Gesto de arrastar (swipe, caixa, moodboard) | `@use-gesture/react` (~8 kB) + `gsap` (já no projeto) | gsap já está no bundle; use-gesture cobre toque e mouse e cancela com teclado | `react-tinder-card` (abandonada), `framer-motion` (40 kB, novo runtime) |
| Arrastar e soltar acessível (moodboard) | `@dnd-kit/core` + `@dnd-kit/sortable` | teclado e leitor de tela de fábrica | `react-beautiful-dnd` (descontinuada) |
| Imagem de preview para WhatsApp/OG | `@vercel/og` em função `api/og-*.ts` com `runtime: 'edge'`; fontes lidas com `fetch(new URL('../public/fonts/<arquivo>', import.meta.url))` | gera PNG a partir de JSX com fontes do repo; sem navegador headless | Puppeteer (custo e tempo), `satori` + `resvg` em Node (binário nativo) |
| Vídeo curto | `<video>` nativo, MP4 H.264 ≤ 2 MB, 720×1280, `playsinline muted loop preload="none"` + poster; hospedagem em Cloudflare R2 pelo proxy de mídia já existente (ZD-05) | zero dependência; CSP com `media-src` do domínio | Cloudflare Stream (custo por minuto), HLS (complexidade) |
| Placeholder de imagem | blurhash (`blurhash` ~2 kB) com valores gerados pelo script portado do V4 | evita salto de layout no feed | skeleton cinza (pior percepção) |
| Composição do logo no produto | Canvas 2D nativo (`drawImage` com transform por área) | roda no navegador, logo não sai do aparelho | `fabric.js` (300 kB), edge do V4 (logo sai do aparelho) |
| Fundo branco do logo → transparente | função própria de 40 linhas (threshold em canvas) | cobre o caso comum (JPG em fundo branco) | `@imgly/background-removal` (modelo de 40 MB, CDN bloqueada pela CSP) |
| Cores do logo | quantização median-cut própria em canvas | sem dependência, sem IA, sem rede | `node-vibrant`, Gemini (V4) |
| QR da página do presente | `qrcode` (~15 kB, só na rota) | gera SVG no cliente | serviço externo (CSP) |
| Lembrete de calendário | arquivo `.ics` montado à mão | padrão aberto, abre no celular | `ics` (dependência desnecessária) |
| Confete | `canvas-confetti` (~6 kB, carregado sob demanda) | dois usos no site inteiro | gsap particles (mais código) |
| Limite de uso de IA | RPC `check_site_rate_limit` no banco do site (portada da `check_edge_rate_limit` do V4) | sem KV pago; estado compartilhado entre instâncias | memória da função (não persiste), Vercel KV (custo) |
| Validação de entrada em `api/` | `zod` (já usado nas edges do V4; conferir se o site já tem; senão adicionar) | esquemas copiados do V4 | validação manual |
| Tailwind para código portado | `tailwindcss@3.4` com `prefix: 'pg-'` e `content` limitado a `src/lib/pg4/**` (ZD-01) | não colide com o CSS BEM do site; só carrega nas rotas novas | reescrever cada template em CSS próprio (semanas) |

### 1.4 Pesquisa que orienta as escolhas (fontes no doc de pesquisa da sessão de 02/12/2026)

- 64% dos compradores B2B são Millennials ou Geração Z (Forrester, Buyers' Journey Survey 2025); 67% preferem jornada sem vendedor e 69% validam com um vendedor o que a IA sugere (Gartner, 05/2026). Consequência: autosserviço completo **e** humano a um toque (bloco H).
- WhatsApp é o canal único preferido por 54% dos jovens brasileiros para contato com marca; TikTok 17%, e-mail 13% (CIEE, 08/2026). Consequência: compartilhar e lembrar via WhatsApp, não e-mail (Z-094, Z-226, Z-260).
- Geração Z confia mais em avaliação orgânica (49%) do que em influenciador (5,5%) (Conversion, Pesquisa Gerações). Consequência: prova social só real e agregada (bloco K).
- Descoberta de produto: Google 76%, Instagram 73%, YouTube 69%, TikTok 55% (pesquisa brasileira de consumo digital, 2026). Consequência: conteúdo nasce vertical e vai para Reels/TikTok (Z-285..Z-286).
- GPTBot, ClaudeBot e PerplexityBot não executam JavaScript (Vercel, "The rise of the AI crawler"). Consequência: HTML do servidor com conteúdo (Z-021..Z-026).
- ASI 2026: 85% lembram do anunciante; 78% guardam o brinde útil; SwagDrop: 77% preferem escolher o brinde. Consequência: índice de uso com fonte (Z-121..Z-126) e escolha pelo recebedor como argumento.

---

## 2. Decisões do dono que destravam blocos (ZD)

Cada uma vira um arquivo `docs/decisoes/2026-12-<dd>-<slug>.md` quando respondida. Sem resposta, as etapas dependentes ficam `bloqueadas` e o agente segue nas outras.

| ZD | Decisão | Minha recomendação | Destrava |
| --- | --- | --- | --- |
| ZD-01 | Tailwind prefixado (`pg-`) só em `src/lib/pg4/**` e rotas novas | Sim. É o único jeito de portar revista, caixa e comparador em dias, não semanas | G, E, H, I |
| ZD-02 | Provedor de IA e teto mensal: DeepSeek V4 Flash (já usado no V4) ou Gemini 2.5 Flash via chave própria; teto em reais | DeepSeek Flash para texto, teto inicial de R$ 300/mês, chave na Vercel | J, F (Word Magic), G (kit por IA) |
| ZD-03 | Faixas de preço por volume visíveis ao visitante (sim/não) e view agregada do BD Gold (sem custo, sem margem) | Sim, faixa "a partir de" por 100/300/500 un., produzida pelo dono do Promo Gifts a partir de `price_tiers` | F (Z-153..Z-157), J (verba) |
| ZD-04 | Abrir a CSP para Microsoft Clarity (gravação de sessão, grátis) durante a linha de base | Sim, por 60 dias, com aviso de privacidade atualizado | A (Z-020) |
| ZD-05 | Hospedagem de vídeo e mídia em Cloudflare R2 pelo proxy de mídia existente; custo estimado por GB | Sim | F |
| ZD-06 | Entrar com Google e Microsoft (configuração de provedor no Supabase do site; settings = dono) | Sim, os dois | I (Z-237) |
| ZD-07 | Lote 1 de DDL no banco do site: kit de marca, kits do cliente, revistas do cliente, mockups do cliente, limite de uso, eventos de aprovação | Uma PR única, revisada antes de qualquer tela que dependa | I, J, H |
| ZD-08 | Reabrir D17 para "aprovo" persistido e reação do chefe por item (NOVO-UX-07) com critério: só após 30 páginas de aprovação abertas por terceiros na linha de base | Manter v1 sem persistência; reabrir quando a métrica existir | H (Z-215..Z-218) |
| ZD-09 | Pedido ao dono do Promo Gifts: views anônimas e enxutas no BD Gold para técnicas por produto, calendário de prazo, tendências agregadas e áreas de impressão dos 40 produtos | Pedir já; é o item mais lento depois dos cases | F, I, K |
| ZD-10 | RPC de importação da revista do site para as tabelas `magazines`/`magazine_items` do V4 (fase 2) | Pedir junto com ZD-09 | G (Z-204..Z-205) |
| ZD-11 | Lista dos 40 SKUs curados, quem grava (nome, meio período por duas semanas), cases autorizados (D15), SLA de resposta (D4), horário e WhatsApp (D12), prazo típico (D13), domínio (D14) | Responder em uma mensagem só | F, H, A |
| ZD-12 | Aprovação dos mockups do bloco B em uma rodada com data marcada | Rodada única de 5 dias úteis; o mockup da home-feed (Z-033) vai primeiro e sozinho | C, D, E, G, H, I |
| ZD-13 | Plano da Vercel: confirmar se é Hobby ou Pro; eventos custom e coleta sem pausa só no Pro (detalhe na seção 7.3) | Confirmar antes do bloco C; subir só se for Hobby | A (Z-008), toda a medição |

### 2.1 Respostas do dono (02/12/2026) e efeito no plano

Respondidas uma a uma na conversa de 02/12/2026. Cada linha abaixo vale como o arquivo `docs/decisoes/2026-12-02-zd-respostas.md` até ele ser commitado. Onde a resposta diverge da recomendação, o plano foi ajustado; as 300 etapas foram mantidas (duas canceladas deram lugar ao pedido novo do dono (pack do produto: baixar e mandar)).

| ZD | Resposta do dono | Efeito no plano |
| --- | --- | --- |
| ZD-01 | **Reescrever no padrão do site** (não reaproveitar as telas do V4 como estão) | Não existe `src/lib/pg4` nem Tailwind. O V4 vira fonte de **lógica** (hooks, funções puras, tipos, esquemas Zod, dados de template, SQL, prompts), copiada para `src/lib/pg4/<arquivo>.ts` sem JSX; toda tela é reescrita em React + CSS BEM do site. Onde uma etapa cita `src/lib/pg4/...`, leia `src/lib/pg4/...` (lógica) ou `src/components/<área>/` (tela nova). Z-027 (Tailwind) cancelada; lotes G, E, H, I ganham ~50 % de prazo (semanas, não dias) |
| ZD-02 | **Usar os agentes do Fator X V2** (projeto `qdlnzopxrlsoljcrcmzv`, repo `adm01-debug/Fator_X_V2`) | O site não chama provedor de IA direto. `api/_lib/aiProvider.ts` tem uma implementação só: `POST {FATORX_URL}/functions/v1/widget-proxy/chat` com `x-api-key` do workspace e `agent_id` por função (`FATORX_AGENT_IDEIAS`, `FATORX_AGENT_KIT`, `FATORX_AGENT_COPY`). Estado real em 02/12: o Fator X tem 1 agente em `draft`, 0 chaves de API, 0 bases de conhecimento e 0 orçamento configurado — ver pré-requisitos em Z-029. O teto mensal passa a ser o `workspace_budgets` do Fator X (dono define lá); o site mantém limite por visitante e por dia |
| ZD-03 | Sim, faixa por 100/300/500 un. | Z-153 cria a view `v_site_price_bands` direto no BD Gold (ver ZD-09); Z-154..Z-157 seguem |
| ZD-04 | **Não gravar** (sem Clarity, sem banner) | Z-020 cancelada e reaproveitada para o "pack do produto"; Z-297 vira `dispensada por evidência`; nenhuma mudança de CSP |
| ZD-05 | Cloudflare R2 pelo proxy existente | Sem mudança |
| ZD-06 | Google + Microsoft + e-mail | Z-237 segue; o dono cadastra os dois provedores nos consoles (20 min cada) antes do lote L17 |
| ZD-07 | **Autorizado agora; o agente mergeia com CI verde** | L16 passa de "dono" para "agente"; Z-239 continua só aditiva, com pgTAP, e o dono recebe o link da PR mergeada (exceção registrada à regra 8 do fluxo Git, válida só para esta migration) |
| ZD-08 | Só atalho de WhatsApp; gravar depois, se 30 chefes abrirem o link | Como recomendado; L16b fica bloqueado até a métrica |
| ZD-09 | **Autorizado o agente aplicar direto no BD Gold** | Gate G muda: o agente cria as views (só leitura, `GRANT SELECT TO anon`, sem custo/margem/fornecedor) pelo MCP do projeto do Promo Gifts e abre PR no repo `Promo_Gifts_V4` com a migration espelho; Z-148, Z-153, Z-158 e a view de áreas de impressão deixam de ser "pedido" e viram execução |
| ZD-10 | Eu preparo; o dono aplica | Como no plano (Z-204) |
| ZD-11 | 40 SKUs: **o dono manda a lista**; vídeo: alguém da equipe, meio período por 2 semanas; cases: sem nome até autorização; SLA: **4 horas úteis**; prazo típico: **não mostrar genérico**, só por produto (view); domínio: **promobrindes.com.br**; horário/WhatsApp: manter o que está no site | Z-142/Z-144 ficam `bloqueadas` até a lista chegar (o agente pode propor 40 para acelerar, sem publicar); Z-161 só com legenda anônima; Z-222/Z-226 usam 4 h úteis; Z-158 sem D13 (sem view = camada ausente); Z-024 usa `https://promobrindes.com.br` |
| ZD-12 | Mockups **todos de uma vez, uma rodada** | Z-033..Z-044 apresentados juntos; cenário S3 (home-feed reprovada) continua coberto pela variante B exigida em Z-033 |
| ZD-13 | **Já é Pro** | Z-008 ativa eventos custom; o agente confirma no painel antes de ligar |
| ZD-14 (nova, aberta) | Login por código no WhatsApp (Supabase phone OTP via provedor; custo por mensagem) | Não entra agora; Z-236 deixa o ponto de extensão (revisão geração Z, G21) |

---

## 3. Arquitetura alvo (curta, para o agente não reinventar)

### 3.1 Feed mobile como base
- Breakpoint: `max-width: 767px` → rotas `/` e `/catalogo` renderizam `FeedShell`; acima disso, as páginas atuais sem mudança. Decisão por CSS e por `matchMedia`, nunca por user-agent.
- `FeedShell` = lista virtualizada com `scroll-snap`, cada item ocupa `100dvh - barra`. Tipos de item: `produto`, `ideia`, `tendencia`, `kit`, `pergunta` (Experiência 1), `conta` (convite ao estúdio). Ordem inicial: configuração; ordem seguinte: ranking local da visita (Z-074).
- Barra fixa inferior: Início, Buscar, Salvar (contador do `QuoteCartContext`), Conta. Barra lateral direita no item: salvar, compartilhar, abrir.
- Tudo que o feed precisa está no estado do `QuoteCartContext` e em `sessionStorage`/`localStorage` existentes (`quoteDraft.ts`, `customerSelections.ts`). Nada novo no servidor até o bloco I.
- Flags `VITE_*` são embutidas no build: ligar uma flag = mudar a variável no ambiente da Vercel **e disparar redeploy** (sem mudança de código). Nenhuma etapa promete "liga sem deploy".

### 3.2 Camada de conteúdo por SKU (sem tocar o Promo Gifts V4)
- `content/produtos/<SKU>.json` validado por `scripts/validate-product-content.mjs` (Z-137) com o esquema do anexo A. Campos: `videoUso`, `tamanhoNaMao`, `texturas[]`, `tecnicas[]`, `vidaDoBrinde`, `combinaCom[]`, `naVidaReal[]`, `areaLogo`, `indiceDeUso`, `fontes[]`.
- `content/tendencias/<AAAA-MM-DD>-<slug>.json` (anexo B) e `content/curados.json` (os 40 SKUs com ordem).
- Mídia em R2 pelo proxy existente; o JSON guarda só o caminho relativo. Em build, `scripts/stage-content.mjs` (Z-139) copia o índice para `api/_lib/content.generated.json` para o HTML do servidor.
- Produto some do catálogo (`v_site_products_public`) → a camada some junto, sem erro (Z-141).

### 3.3 Funções Vercel novas (todas em `api/`, padrão de `api/_lib/leadHandler.ts`)
- `api/og-card.ts` (edge, `export const config = { runtime: 'edge' }`, sem entrada em `functions` do `vercel.json`): cartão do quiz, capa da revista, página de aprovação, presente. Só aceita parâmetros assinados por `api/campaign-token.ts` (node), porque o navegador não pode assinar.
- `api/campaign-token.ts` (node): recebe o resultado do quiz/swipe/kit, valida com `zod`, devolve o token assinado (HMAC com segredo da Vercel) usado em `/campanha/:token` e no OG. Sem banco.
- `api/ideas.ts` (node): "Me dá uma ideia", com `zod`, limite por `check_site_rate_limit`, IA pelo Fator X V2 (ZD-02: `widget-proxy/chat` com `x-api-key`), log sem dado pessoal.
- `api/kit-ai.ts` (node): kit por frase, mesmo padrão.
- `api/present-page.ts` (node): página do presente por token.
- Nenhuma delas recebe logo, nome ou e-mail. O que precisa de identidade usa o JWT do site (`api/_lib/siteRpcContract.ts`).

### 3.4 Código portado do V4 (ZD-01 = reescrever)
- **Nada de Tailwind, nada de `src/vendor/`.** O V4 entra só como lógica: hooks, funções puras, tipos, esquemas Zod, dados de template, SQL e prompts, copiados para `src/lib/pg4/<arquivo>.ts` (sem JSX) com `README.md` listando origem (caminho + SHA) e o que mudou. Toda tela é reescrita em React + CSS BEM do site, em `src/components/<área>/`, a partir do mockup aprovado — o componente do V4 é referência de comportamento, não de código.
- Regra de leitura para as etapas: `src/lib/pg4/X.tsx` → `src/components/<área>/X.tsx` reescrito; `src/lib/pg4/X.ts` (sem JSX) → `src/lib/pg4/X.ts`. Lint: `eslint` falha em `className` com utilitário Tailwind e em import de `tailwindcss`.
- Testes do V4 vêm junto quando existirem para a lógica (`*.test.ts`), adaptados ao Vitest do site; testes de componente são novos.

### 3.5 Dados e LGPD
- Anônimo: nome, empresa, logo, respostas, swipe ficam em `localStorage` com prefixo `pb:` e expiram em 30 dias (Z-013); nada vai ao servidor antes do briefing ou do compartilhamento.
- Compartilhar com logo exige consentimento explícito no momento (Z-194); o logo vai para o bucket de anexos de briefing já existente, pelo mesmo caminho de `api/briefing-assets.ts`.
- Conta: kit de marca, kits, revistas e mockups ficam no banco do site (ZD-07), apagáveis pelo fluxo de apagamento já existente (`add_customer_data_erasure`, `complete_customer_data_erasure`), com retenção declarada no aviso de privacidade (processo da D8).

### 3.6 Medição
- Eventos novos no `FunnelEventMap` com propriedades em faixas (nunca texto livre): `feed_item_view`, `feed_item_save`, `feed_item_share`, `quiz_start/finish`, `swipe_start/finish`, `idea_request/idea_to_briefing`, `kit_open_box`, `approval_open/approval_marked`, `magazine_create/open`, `brandkit_create`, `mockup_create`, `present_page_open`.
- "Volta em 30 dias": flag `pb:returning` em `localStorage` (sem identificador), enviada uma vez por sessão no evento `session_start` como `retorno: 'sim'|'nao'` (Z-019), porque o Vercel Analytics não reconhece visitante entre dias.
- Custo e limites: o Vercel Web Analytics cobra por evento coletado (page view ou custom) no plano Pro e **pausa a coleta no Hobby ao passar de 50 mil eventos/mês**; eventos custom só existem no Pro; o painel de UTM só existe com o add-on Plus. Por isso: confirmar o plano antes do bloco C (Z-008), amostrar `feed_item_view` (20 primeiros itens por sessão, 20% das sessões), no máximo 2 propriedades por evento até confirmar o limite do plano, e origem de link compartilhado como evento `share_landing` (um por sessão) em vez de depender do painel de UTM.
- Linha de base: 14 dias antes de qualquer tela nova (Z-015..Z-018), registrada em `docs/metricas/linha-de-base-2026-12.md`.

---

## 4. Mapa dos blocos (300 etapas)

| Bloco | Etapas | Tema | Depende de |
| --- | --- | --- | --- |
| A | Z-001..Z-030 | Fundação: contexto, índice, verificadores, medição, GEO, CSP, vendor | — |
| B | Z-031..Z-050 | Voz, mockups e aprovação visual | A |
| C | Z-051..Z-085 | Feed mobile: casca, catálogo contínuo, card-quadro, vídeo, ranking local | B (ZD-12) |
| D | Z-086..Z-110 | Entrada "quem é você", quiz, cartão OG, compartilhar no WhatsApp | C |
| E | Z-111..Z-135 | Swipe, índice de uso, duelo | C |
| F | Z-136..Z-170 | Brinde além da imagem: camadas por SKU, mídia, técnicas, prazo, preço (ZD-03), SEO | A, ZD-05, ZD-09, ZD-11 |
| G | Z-171..Z-205 | Kit com caixa e abertura, modelos, kit por IA, revista | ZD-01, ZD-02 |
| H | Z-206..Z-235 | Aprovação, apresentação, conversa com contexto, erros, progresso, calendário | D, G |
| I | Z-236..Z-265 | Estúdio da marca: login progressivo, kit de marca, mockups, meus kits, minhas revistas (ZD-06, ZD-07) | H |
| J | Z-266..Z-280 | "Me dá uma ideia" com dados próprios (ZD-02, ZD-03, ZD-09) | F |
| K | Z-281..Z-292 | Feed de tendências, novidades, prova social agregada, página do presente, Reels | C, F |
| L | Z-293..Z-300 | Verificação final, métricas, decisão do que fica, encerramento | tudo |

---

## 5. As 300 etapas

As etapas estão em `docs/plano-z/`, um arquivo por par de blocos, para o agente carregar só o que vai executar:

| Arquivo | Conteúdo |
| --- | --- |
| `docs/plano-z/01-blocos-A-B.md` | Bloco A (Z-001..Z-030) e Bloco B (Z-031..Z-050) |
| `docs/plano-z/02-blocos-C-D.md` | Bloco C (Z-051..Z-085) e Bloco D (Z-086..Z-110) |
| `docs/plano-z/03-blocos-E-F.md` | Bloco E (Z-111..Z-135) e Bloco F (Z-136..Z-170) |
| `docs/plano-z/04-blocos-G-H.md` | Bloco G (Z-171..Z-205) e Bloco H (Z-206..Z-235) |
| `docs/plano-z/05-blocos-I-J-K-L.md` | Blocos I (Z-236..Z-265), J (Z-266..Z-280), K (Z-281..Z-292) e L (Z-293..Z-300) |
| `docs/plano-z/06-lotes-e-anexos.md` | Lotes e branches (seção 6), simulação de cenários de execução (seção 7), registro de revisões (seção 8), anexos A–D |
| `docs/plano-z/07-cenarios-dia-a-dia.md` | 294 cenários do dia a dia (visitante, chefe, vendedor, marketing, recebedor, agente, robô) com veredito e a etapa ajustada (seção 9) |
| `docs/plano-z/09-revisao-genz.md` | Revisão como especialista em geração Z sobre a v5: 24 achados (voz, conteúdo, feed, jornada B2B) e o que não mudar (seção 11) |
| `docs/plano-z/08-cenarios-rodada-2.md` | 195 cenários da rodada 2 (tempo e sazonalidade, carga e incidentes, jornadas de vários dias, adversários, erros humanos, reversão, equipe, dispositivos, métricas, pré-mortem das etapas críticas) (seção 10) |

