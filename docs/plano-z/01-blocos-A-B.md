## Bloco A — Fundação (Z-001..Z-030)

### Z-001 · Ler o contexto obrigatório antes de qualquer diff
Objetivo: o agente parte do estado real, não da memória · Origem: novo · Toca: nada · Depende: — · Gate: —
- [ ] Lidos `AGENTS.md`, `docs/agentes/{mapa-repo,banco,github-ci,vercel-deploy,aprovacao-visual-design,graphify-regras-agentes}.md`, `docs/decisoes/2026-12-01-decisoes-delegadas.md` (seções "O que depende do dono" e D16/D17), `docs/inventario-afirmacoes/CHECKLIST-PERSUASAO.md`
- [ ] `npm run graph:status`; se defasado, `npm run graph:update`; `npm run graph:query -- "quem toca QuoteCartContext"` executada e saída anexada ao primeiro relatório
- [ ] PRs abertas listadas; nenhuma toca `docs/PLANO_FEED_GENZ_300_ETAPAS_20261202.md`, `src/components/feed/`, `src/lib/pg4/`, `content/`

### Z-002 · Registrar o SHA de partida e o lote em curso
Objetivo: rastreabilidade · Origem: novo · Toca: `docs/execucao/PLANO_Z_PROGRESSO.md` (novo) · Depende: Z-001 · Gate: C
- [ ] Arquivo criado com tabela `Z-NNN | estado | PR | SHA | evidência`, todas as 300 linhas em `planejada`
- [ ] Atualizado a cada PR mergeada do plano (regra registrada no topo do arquivo)
- [ ] Antes de abrir a branch de um lote, marcar as etapas como "em execução · sessão <id>"; outro agente que encontrar a marca não pega o lote (M08)

### Z-003 · Branch e PR do próprio plano
Objetivo: versionar este documento · Origem: novo · Toca: `docs/PLANO_FEED_GENZ_300_ETAPAS_20261202.md`, `docs/MATRIZ_INDEX.md` · Depende: Z-002 · Gate: C
- [ ] Linha no `docs/MATRIZ_INDEX.md` apontando o plano como "complementar; não altera o ledger"
- [ ] `npm run ledger:check` e `npm run agents:instructions:check` verdes sem alteração do CSV

### Z-004 · Pasta `content/` e esquema dos arquivos de conteúdo
Objetivo: existir o lugar do conteúdo por SKU · Origem: novo · Toca: `content/README.md`, `content/produtos/.gitkeep`, `content/tendencias/.gitkeep`, `content/curados.json` (vazio: `{"skus":[]}`), `content/schema/produto.schema.json`, `content/schema/tendencia.schema.json` · Depende: Z-003 · Gate: C
- [ ] Esquemas conforme anexos A e B; `README` explica quem edita (marketing via PR) e o que o verificador barra
- [ ] `tsconfig`/`eslint` ignoram `content/` como código, mas `scripts/validate-product-content.mjs` (Z-137) o lê
- [ ] Planilha padrão (CSV) para marketing preencher + `scripts/content/import-sheet.mjs` que gera os JSON; o agente abre a PR (L02)

### Z-005 · `src/lib/pg4/README.md` e política de porte
Objetivo: regra única para código vindo do V4 · Origem: novo · Toca: `src/lib/pg4/README.md`, `.eslintrc`/`eslint.config.js` (regra de cabeçalho obrigatório) · Depende: Z-003 · Gate: C
- [ ] Cabeçalho obrigatório em todo arquivo portado: `// Portado de Promo_Gifts_V4/<caminho> @ <sha> em <data>; alterações: ...`
- [ ] Regra ESLint `header` (ou teste `tests/vendor-pg4-headers.node.mjs`) reprova arquivo em `src/lib/pg4/` sem cabeçalho

### Z-006 · Prefixo `Z` no índice de execução
Objetivo: as etapas deste plano aparecem no índice gerado · Origem: `scripts/gerar-indice-etapas.mjs` · Toca: o script, `docs/INDICE_EXECUCAO_PLANOS_20261122.md`, `tests/planos-indice.node.mjs` · Depende: Z-003 · Gate: C
- [ ] `TOTAL.Z = 300`, `PLANS.Z` apontando para a pasta `docs/plano-z/` (o script passa a aceitar pasta e concatena `0*.md` em ordem); regex de marcador passa a aceitar `[ENZ]-\d{3}`; `DIRS` inclui `content` e `src/vendor`
- [ ] `npm run planos:indice` regenera sem diff espúrio; `npm run test:planos-indice` verde

### Z-007 · Flags de experiência
Objetivo: ligar cada experiência por ambiente sem redeploy de código · Origem: novo (padrão de `src/lib/siteSupabaseConfig.ts` para env) · Toca: `src/lib/featureFlags.ts` (novo), `.env.example`, `docs/agentes/vercel-deploy.md` · Depende: Z-003 · Gate: C
- [x] Flags `VITE_FEED_MOBILE`, `VITE_QUIZ_V2`, `VITE_SWIPE`, `VITE_IDEAS_AI`, `VITE_MAGAZINE`, `VITE_BRAND_STUDIO`, `VITE_TRENDS_FEED`, todas `off` por padrão; leitura tipada; teste unitário
- Nota de auditoria (17/12/2026): as flags existiam, mas `quizV2`, `swipe` e `brandStudio` **não tinham porta** — `featureFlagEnabled` só era chamado para `ideasAi`, `trendsFeed`, `feedMobile` e `catalogoContinuo`, então ligar `VITE_QUIZ_V2`/`VITE_SWIPE`/`VITE_BRAND_STUDIO` não mudava nada. As rotas `/quiz`, `/escolher` e `/estudio` passam a ser condicionais (`src/App.tsx:218-219`, `:248`) e o cartão da marca na conta só aparece com a flag ligada (`src/pages/CustomerAccountPage.tsx:115`), porque ele leva a `/estudio`. `src/lib/featureFlags.test.ts` ganhou o teste "nenhuma flag fica sem porta de leitura em src/ ou api/", que reprova nomeando as três sem a correção. `magazine` fica fora do teste por decisão registrada na #695: `/revista/:token` é pública sem gate e a flag só mediria abertura no banco.
- [ ] `npm run env:example:check` verde
- [ ] Flag só muda em produção de terça a quinta, de manhã, com alguém acompanhando o smoke e `/api/health` por 60 min; a regra fica no runbook (Z-299) (Q13)

### Z-008 · Eventos de funil novos no mapa de analytics
Objetivo: medir cada experiência desde o primeiro deploy · Origem: `src/lib/analytics.ts` · Toca: `analytics.ts`, `analytics.test.ts` · Depende: Z-003 · Gate: C
- [ ] **Todos** os eventos do anexo C entram nesta etapa, de uma vez, com `ALLOWED_PROPERTIES` em faixas (`item_tipo`, `posicao_faixa: '1-5'|'6-20'|'21+'`, `origem: 'feed'|'catalogo'|'quiz'|'swipe'`, `retorno`); nenhum lote posterior edita `analytics.ts` (evita conflito entre agentes)
- [ ] Plano do Vercel Analytics confirmado no painel (Hobby pausa em 50 mil eventos/mês e não tem evento custom; Pro cobra por evento); registrado em `docs/metricas/linha-de-base-2026-12.md`
- [ ] Amostragem: `feed_item_view` só nos 20 primeiros itens da sessão e em 20% das sessões; `session_start` uma vez por sessão; máximo 2 propriedades por evento até confirmar o limite do plano
- [ ] Teste garante que nenhuma propriedade aceita string livre; `redactAnalyticsUrl` cobre as rotas novas
- [ ] ZD-13 (02/12): plano Pro confirmado pelo dono; antes de ativar eventos custom o agente confere no painel da Vercel (Settings → Billing) e anota no relatório do bloco

### Z-009 · Dois limites novos no verificador de persuasão
Objetivo: regra antes do código · Origem: `scripts/validate-persuasion-limits.mjs`, `docs/inventario-afirmacoes/CHECKLIST-PERSUASAO.md` · Toca: os dois + `tests/validate-persuasion-limits.node.mjs` · Depende: Z-003 · Gate: C, T
- [ ] Limite 7: todo componente com `data-experiencia` precisa de link visível `[data-saida="catalogo"|"contato"]` (o verificador procura o par no JSX)
- [ ] Limite 8: lista proibida de rótulos de resultado negativo (ex.: "básico", "sem graça", "errado") nos arquivos de resultado de quiz/swipe
- [ ] `LIMITS` sai de `scripts/validate-persuasion-limits.mjs` para `shared/persuasionLimits.ts` (o script importa de lá), porque o verificador hoje varre só `src/` e `api/`, `content/` e a função de IA (Z-269) precisam das mesmas regras
- [ ] Checklist atualizado com exemplos que passam e que falham; testes verdes

### Z-010 · Guia de voz de uma página
Objetivo: evitar tom infantil ou gíria forçada · Origem: novo · Toca: `docs/voz/GUIA_DE_VOZ.md`, `docs/voz/exemplos-passa-falha.md` · Depende: Z-009 · Gate: T, D (aceite do dono)
- [ ] Princípios: seca, específica, confiante; sem gíria forçada; sem emoji decorativo; reconhecimento só específico; nunca "você errou"; perguntas em vez de ordens; as quatro frases aprovadas preservadas
- [ ] 20 exemplos de frases que passam e 20 que falham; cada experiência cita o guia no PR
- [ ] Aceite do dono registrado em `docs/decisoes/`
- [ ] Glossário interno → visível (G01, G02, G24): `briefing` → "pedido"; "pedir orçamento oficial" → **"Pedir preço"** (antes do aprovo) e **"Fechar com a Promo"** (depois); "mandar para mim" → "Me manda no WhatsApp"; "nosso time de especialistas" → "quem atende você"; o validador de voz (`voz:check`, novo em `scripts/`) falha em qualquer string visível com os termos internos
- [ ] Proibidos em texto visível (G05): gíria de rede, "geração Z", "jovem", "descolado", "incrível", "imperdível", emoji em botão, exclamação dupla; humor só por situação, nunca por vocabulário; exemplo passa/falha de cada um em `exemplos-passa-falha.md`
- [ ] Gênero (G06): "quem decide", "seu time", "a pessoa que aprova", "você" sempre; nunca "x", "@" ou "e" neutro; nunca "senhor/senhora"

### Z-011 · CSP: `media-src` e fontes próprias
Objetivo: vídeo e fontes serifadas sem quebrar a CSP · Origem: `vercel.json` · Toca: `vercel.json`, `tests/smoke-deployment.node.mjs` · Depende: ZD-05 · Gate: C (merge pelo agente com nota de segurança no corpo da PR)
- [ ] `media-src 'self' https://<domínio do proxy de mídia>`; `img-src` mantido; nada de `unsafe-*` novo em `script-src`
- [ ] Smoke de deploy confere o cabeçalho; nenhuma regressão no `npm run smoke:deployment`

### Z-012 · Detecção de viewport mobile sem user-agent
Objetivo: mesma regra em CSS e em JS · Origem: novo · Toca: `src/lib/useIsMobileViewport.ts`, teste · Depende: Z-003 · Gate: C
- [ ] `matchMedia('(max-width: 767px)')` com listener e valor inicial no servidor = `false`; teste com `jsdom`
- [ ] Documentado em `docs/agentes/mapa-repo.md` como a única forma de decidir "celular"

### Z-013 · Armazenamento local com prefixo e expiração
Objetivo: tudo que é anônimo expira · Origem: `src/lib/quoteDraft.ts` (padrão de 24 h) · Toca: `src/lib/localStore.ts` (novo), teste · Depende: Z-003 · Gate: C
- [ ] API `getLocal/setLocal/removeLocal` com prefixo `pb:` e TTL de 30 dias; varredura de expirados na carga
- [ ] `personalDataReset.ts` passa a limpar também o prefixo `pb:` (botão existente "apagar meus dados locais")
- [ ] Falha de `localStorage` (webview restrita, cota cheia) nunca quebra a tela: `localStore` cai para memória e avisa uma vez (A03, I20)
- [ ] Logo anônimo nunca vai para `localStorage` (cota de 5 MB): fica em IndexedDB ou em URL de objeto da sessão (I20)
- [ ] Logo anônimo em IndexedDB pode sumir (iOS apaga após 7 dias sem uso): ausência vira "envie o logo de novo", sem erro e sem quebrar a composição (R15)

### Z-014 · Documento de linha de base
Objetivo: comparar depois com antes · Origem: novo · Toca: `docs/metricas/linha-de-base-2026-12.md` · Depende: Z-008 · Gate: C
- [ ] Tabela das métricas da seção 3.6 com célula vazia para "antes" e "depois", fonte de cada número (Vercel Analytics, Promo Champions, eventos)
- [ ] Regra de decisão escrita: experiência que, após 30 dias ligada, não mover briefing/visita nem tempo por visita em pelo menos 10% é desligada pela flag e vai para "adiada"
- [ ] Toda comparação usa taxas (briefing por visita, conclusão por início, aprovação por link aberto), nunca volumes; o documento anota o mês e a sazonalidade e, quando houver dado, o mesmo período do ano anterior (Q12, Y01)
- [ ] Testes internos da equipe só em Preview; produção é só visitante real — o documento registra a regra e o IP do escritório fica filtrado no painel da Vercel (W04)
- [ ] `scripts/metrics/weekly.mjs` lê a API do Web Analytics com token do dono (segredo `VERCEL_ANALYTICS_TOKEN`) e grava a tabela semanal em `docs/metricas/<ano>-<semana>.md`; o Hobby guarda só 1 mês, então a exportação mensal é o que preserva a linha de base (W09, Y19)
- [ ] Métricas de ideia → briefing contam dentro da sessão; com conta (fase 3), por usuário; jornada de vários dias sem conta é limite declarado (Y07)

### Z-015 · Linha de base, semana 1: coleta
Objetivo: 14 dias de dados do site como está · Origem: Vercel Analytics · Toca: `docs/metricas/linha-de-base-2026-12.md` · Depende: Z-014 · Gate: —
- [ ] Visitas, tempo médio, páginas por visita, por dispositivo, 7 dias, exportados da Vercel e colados na tabela
- [ ] Briefings enviados por visita (eventos atuais) e briefings que viraram orçamento (Promo Champions) no mesmo período

### Z-016 · Linha de base, semana 2: coleta e fechamento
Objetivo: idem, 14 dias · Depende: Z-015 · Gate: —
- [ ] Segunda semana colada; média das duas registrada como "antes"
- [ ] Registro de `CA010` como absorvido por esta etapa no `PLANO_Z_PROGRESSO.md`

### Z-017 · Segmento mobile na linha de base
Objetivo: saber quanto do tráfego é celular antes de redesenhar · Depende: Z-016 · Gate: —
- [ ] Participação mobile em visitas e em briefings; se mobile < 25% das visitas, registrar e seguir mesmo assim (a hipótese do plano é mobile-first; a decisão de escopo é do dono)

### Z-018 · Funil atual por etapa
Objetivo: ponto de partida do funil · Depende: Z-016 · Gate: —
- [ ] Taxas catálogo → seleção → briefing → orçamento → pedido, com números absolutos, na linha de base
- [ ] Tabela de status do Promo Champions → "briefing", "orçamento enviado", "pedido" escrita na linha de base; sem ela "briefing que vira pedido" não é mensurável (Y06)

### Z-019 · Flag de retorno sem identificador
Objetivo: medir "volta" apesar do analytics sem cookie · Origem: novo · Toca: `src/lib/analytics.ts`, `src/lib/localStore.ts`, aviso de privacidade (`shared/privacyNotice.ts`, processo D8) · Depende: Z-013 · Gate: C, T
- [ ] `pb:returning` = data da primeira visita (sem id); evento `session_start` (um por sessão, nunca por página, para não dobrar a conta de eventos) recebe `retorno: 'sim'|'nao'` e `faixa_dias: '1-7'|'8-30'|'31+'`
- [ ] Linha no aviso de privacidade descrevendo a flag; versão do aviso segue o processo de migration da D8
- [ ] "Sessão" definida: nova após 30 min sem interação ou em nova aba; `session_start` segue essa regra (Y16)

### Z-020 · Pack do produto em um clique (pedido do dono, 02/12; número reaproveitado da etapa Clarity, cancelada por ZD-04)
Objetivo: botão "Baixar o pack" na página do produto gera e baixa na hora um PDF de 1 página (A4 retrato) com cara de peça comercial — não de ficha de cadastro: foto grande da cor selecionada, ficha técnica, técnicas de gravação, prazo de produção, QR para a página do produto, logo e contato da Promo · Origem: novo; `qrcode` (já no plano, Z-290); `pdf-lib` (~250 kB, carregado só ao clicar); dados de `v_site_products_public`, `v_site_product_techniques` (Z-148) e `v_site_lead_time` (Z-158) · Toca: `src/components/product/DownloadPackButton.tsx`, `src/lib/productPack.ts` (motor: monta o documento a partir de um objeto `PackData`, reutilizado por Z-027), `src/lib/productPackData.ts` (junta view + camada de conteúdo), `e2e/product-pack.spec.ts` · Depende: Z-148, Z-158 (sem as views, o pack sai sem gravação/prazo e com "consulte gravação e prazo com nosso time") · Gate: C, V, T · **Lote: L12b**, não L0
- [ ] Nomes na tela, no tom do público (passam pelo guia de voz, Z-010): botão "Baixar o pack"; na folha de compartilhar, "Mandar no WhatsApp", "Post pronto pro Instagram", "Story pronto"; nunca "ficha técnica", "folder", "lâmina" ou "material institucional" em texto visível
- [ ] Mockup do pack (PNG) aprovado antes do código (gate V), direção de arte publicitária (foto como herói, título curto de benefício, hierarquia de revista — a ficha técnica é rodapé, não o centro): logo no topo, foto ocupando ~60 % da página, nome da cor selecionada, código do produto, ficha técnica (medidas, material, peso, embalagem — só campos que a view já tem), tabela de técnicas (nome, área, cores máx.), prazo em dias úteis, QR (nível M, 2,5 cm) com a URL canônica do produto em `siteOrigin`, rodapé com WhatsApp e horário (D12 = o que está no site hoje)
- [ ] Geração 100 % no navegador (sem função nova, sem custo); `pdf-lib` e `qrcode` em chunk separado — `check:performance-budget` sem impacto na página de produto antes do clique; fonte Inter embutida (acentos corretos)
- [ ] Foto via proxy com CORS (regra de Z-244), reduzida a 1.600 px no lado maior antes de embutir; PDF ≤ 1,5 MB; nome `promo-brindes-<slug>-<cor>.pdf`; cor selecionada vem do estado atual da página (`?cor=` quando existir)
- [ ] Sem preço (D16), mesmo depois de ZD-03: a faixa fica na tela, não num PDF que circula sem data (decisão registrada em `docs/decisoes/`)
- [ ] Evento `product_pack_download` com `sku` (enum dos 40 ou `outro`) e `cor` em slug; botão também aparece na seleção (um pack por item) e na ficha aberta pelo link compartilhado
- [ ] Teste e2e: clica, arquivo baixa, PDF tem 1 página e contém o SKU (`pdf-parse` no teste); teste visual do PDF renderizado contra o mockup (tolerância 5 %); falha de rede na foto → pack sai com placeholder e aviso, nunca trava

### Z-021 · Conteúdo do produto no HTML do servidor (GEO)
Objetivo: IAs e robôs sem JS leem o produto · Origem: `api/_lib/pageShell.ts`, `api/_lib/publicProductPage.ts` · Toca: os dois + `tests/api/product-page.test.ts` · Depende: Z-004 · Gate: C
- [x] `withCrawlerContent` deixa de ser só `<noscript>`: o shell recebe `<section id="server-content">` dentro de `#root` com nome, descrição, categoria, mínimo, técnicas (quando `personalization_techniques` existir, D16) e as camadas de `content/produtos/<SKU>.json` em texto
- [x] React substitui `#server-content` ao montar sem flash (teste e2e `mobile-chromium` confere ausência de duplicidade)
- [ ] `curl -A "GPTBot" https://<prod>/produto/<sku>` devolve o texto; evidência no PR
- [x] `#root` com `min-height` igual ao bloco servido e esqueleto da mesma altura; CLS medido antes/depois da hidratação (Z01)

### Z-022 · Páginas de ideia e home com conteúdo no servidor
Objetivo: idem para `/ideias/:topic` e `/` · Origem: `api/site-page.ts`, `api/_lib/curatedPagePreviews.ts`, `shared/ideaLandingPages.ts` · Depende: Z-021 · Gate: C
- [x] Home serve os 10 primeiros itens do feed como lista HTML; ideias servem título, texto e produtos da curadoria
- [x] JSON-LD `ItemList` nas duas

### Z-023 · `llms.txt` e `llms-full.txt`
Objetivo: resumo da empresa para agentes de IA · Origem: convenção llms.txt · Toca: `public/llms.txt`, `api/llms-full.ts` (gera a partir de `content/` e das páginas de ideia) · Depende: Z-022 · Gate: C, T
- [ ] Texto passa `claims:check`; sem preço, sem promessa de prazo até D13
- [x] `robots.txt` cita os dois

### Z-024 · `robots.txt` e sitemap no domínio oficial
Objetivo: robôs recebem o endereço certo · Origem: `public/robots.txt`, `api/sitemap.ts`, `shared/siteOrigin.ts` · Depende: D14 · Gate: C
- [x] `robots.txt` passa a ser servido por `api/robots.ts` usando `configuredSiteOrigin()` (mesma origem do sitemap); rewrite em `vercel.json`
- [x] D14 respondida (02/12): `siteOrigin` = `https://promobrindes.com.br`; QR, OG e links de WhatsApp só saem com esse domínio

### Z-025 · SEO dos 40 produtos com o gerador do V4
Objetivo: título e descrição específicos · Origem: V4 `supabase/functions/generate-product-seo/index.ts` (prompt e esquema) · Toca: `scripts/generate-product-seo.mjs` (roda local, grava em `content/produtos/<SKU>.json` → campo `seo`), `shared/pageMeta.ts` · Depende: Z-004, ZD-02, ZD-11 (lista dos 40) · Gate: C, T, S
- [ ] Gerado offline, revisado por pessoa, commitado; nada roda em produção
- [ ] `productSeo.ts` prefere `content.seo` quando existir; teste

### Z-026 · Teste automático de leitura sem JavaScript
Objetivo: não regredir o GEO · Toca: `e2e/geo-no-js.spec.ts`, `scripts/smoke-deployment.mjs` · Depende: Z-021 · Gate: C
- [x] Playwright com `javaScriptEnabled: false` abre `/`, `/produto/<sku curado>`, `/ideias/onboarding` e encontra nome e descrição no DOM
- [ ] Smoke de deploy faz o mesmo com `curl` em produção

### Z-027 · Mandar o pack do produto (WhatsApp, Instagram) (pedido do dono, 02/12; número reaproveitado da etapa Tailwind, cancelada por ZD-01)
Objetivo: ao tocar "compartilhar" no produto, o visitante sai com o **mesmo pack** de Z-020 pronto para mandar: no WhatsApp vai o PDF (ou o link com preview), no Instagram vai a versão imagem (feed 1080×1350 e story 1080×1920), sempre com a foto da cor selecionada, destaques da ficha, gravação, prazo, QR + link curto e logo da Promo · Origem: motor `src/lib/productPack.ts` (Z-020) com saída PNG via canvas (motor de Z-244); `api/og-card.ts` (Z-092) ganha o tipo `produto` para o preview do link; `navigator.share({ files })` · Toca: `src/components/product/ShareProductSheet.tsx`, `src/lib/productShareCard.ts`, `api/og-card.ts` (tipo `produto`), `api/_lib/publicProductPage.ts` (OG aceita `?cor=`), `e2e/product-share.spec.ts` · Depende: Z-020, Z-092, Z-244 · Gate: C, V, T · **Lote: L12b**
- [ ] Mockup dos 3 formatos (PDF/WhatsApp, feed, story) aprovado antes do código (gate V), mesma identidade visual do pack
- [ ] WhatsApp: opção padrão = compartilhar o PDF do pack por `navigator.share({ files: [pdf] })`; alternativa "só o link" manda `https://promobrindes.com.br/produto/<slug>?cor=<slug>` e a página devolve OG tipo `produto` com a foto daquela cor (o preview já é um cartão); evento `share_landing: produto`
- [ ] Instagram: imagem gerada no aparelho (canvas, foto via proxy com CORS, QR nível M, texto em Inter) e entregue por `navigator.share({ files: [png] })`; sem suporte a arquivos (desktop, Firefox Android) o botão vira "baixar imagem" + instrução de 1 linha
- [ ] Texto do cartão passa `persuasion:check`; sem preço (D16); sem termos do usuário (texto é do catálogo), então `blockedTerms` não se aplica
- [ ] Eventos: `product_share` com `formato: whatsapp_pdf|whatsapp_link|instagram_feed|instagram_story|copiar_link`, `sku` em enum dos 40 ou `outro`
- [ ] Teste e2e mobile: abre a folha, gera o PNG do feed (1080×1350, QR legível por `jsqr` no teste); teste de `api/og-card.ts` tipo `produto` com `?cor=` renderiza a foto da cor; sem `navigator.share` cai no download sem erro
- [ ] "Carrossel pronto" para Instagram: até 10 imagens 1080×1350 (capa, 1 por item do kit ou da seleção, fechamento com QR), entregues juntas por `navigator.share({ files })`; evento `product_share` com `formato: instagram_carrossel` (G11)

### Z-028 · Orçamento de performance por rota nova
Objetivo: cada experiência carrega só quando chega · Origem: `scripts/check-performance-budget.mjs` · Toca: o script e sua lista de limites · Depende: Z-027 · Gate: C
- [x] Limites por chunk: feed ≤ 60 kB gz, quiz ≤ 30 kB, swipe ≤ 35 kB, revista ≤ 120 kB, estúdio ≤ 80 kB; home continua dentro do limite atual
- [x] Rotas novas em `lazy()` no `src/App.tsx` como as demais
- Feito: os limites vivem em `ROUTE_BUDGETS`, dentro do próprio script, e são medidos no chunk dinâmico do módulo da rota mais os chunks que só ela importa (o que está na carga inicial não conta duas vezes). Rota cujo módulo ainda não existe no manifest é ignorada, então o teto de feed/quiz/swipe/revista/estúdio passa a valer sozinho no dia em que a tela entrar. Home medida em 24,4 KiB Brotli contra o teto de 30. `tests/check-performance-budget.node.mjs` cobre o teto por tela, a rota ausente e o chunk compartilhado com a entrada. A lista ficou no script (e não num JSON) porque o harness dos testes copia só o `.mjs` para um workspace temporário.

### Z-029 · Padrão de função Vercel com `zod` e limite de uso
Objetivo: base para `api/ideas.ts`, `api/kit-ai.ts`, `api/og-card.ts` · Origem: V4 `supabase/functions/_shared/*` (validação, CORS, timeout de IA) e `rate-limit-check` · Toca: `api/_lib/validatedHandler.ts` (novo), `api/_lib/rateLimit.ts` (novo, chama a RPC de ZD-07 quando existir; antes, limite por IP em memória com aviso de "melhor esforço") · Depende: Z-005 · Gate: C
- [x] Timeout de chamada externa ≤ 20 s com degradação explícita (`503` com envelope de `api/_lib/apiError.ts`)
- [x] Testes em `tests/api/validatedHandler.test.ts`
- [x] ZD-02 (02/12): a IA do site é o **Fator X V2**. `api/_lib/aiProvider.ts` chama `POST ${FATORX_URL}/functions/v1/widget-proxy/chat` com cabeçalho `x-api-key` e corpo `{ agent_id, message, session_id? }` → `{ response, session_id }` (contrato lido em `supabase/functions/widget-proxy/index.ts` do repo `Fator_X_V2`, commit 672d9d3); segredos na Vercel: `FATORX_URL`, `FATORX_API_KEY`, `FATORX_AGENT_IDEIAS`, `FATORX_AGENT_KIT`, `FATORX_AGENT_COPY`; nenhuma chave de provedor (OpenRouter/DeepSeek) no site
- [x] Pr?-requisitos no Fator X CONCLUIDOS em 29/12/2026: (1) agentes `Ideias de campanha` (`23f12419-dd22-445f-a6f7-a940d1fe9a72`) e `Kit por frase` (`62c84112-dcf8-4368-af62-607d2027426b`) criados em `agents` com status `production` e o prompt que exige o JSON do schema do site; (2) 2 chaves bcrypt em `api_keys` restritas a cada agente; (3) `workspace_budgets` do workspace com teto US$ 30/mes e US$ 5/dia, `hard_stop` ligado. Prova: `verify_api_key` devolve `valid: true` e o `widget-proxy/chat` respondeu JSON no formato de `ideaModelSchema`. BUG CORRIGIDO no Fator X: `gen_random_bytes`, `pgcrypto.crypt` e `pgcrypto.gen_salt` estavam fora do `search_path` (o schema e `extensions`) e `verify_api_key` lia a coluna `key_method`, que nao existe em producao - as 4 funcoes foram reescritas via `exec_sql`. Segredos na Vercel: `FATORX_URL`, `FATORX_API_KEY`, `FATORX_AGENT_IDEIAS`, `FATORX_AGENT_KIT` (production e preview). `FATORX_AGENT_COPY` nao entra: nao existe endpoint de copy no site
- [ ] O `widget-proxy` devolve texto, não JSON garantido: o prompt pede JSON puro, o site valida com Zod e repete até 2 vezes (regra de Z-267); se o Fator X ganhar `response_format` no `widget-proxy` (PR pequena no repo dele, opcional), o adaptador passa a usá-lo sem mudar o site

### Z-030 · Relatório do bloco A
Objetivo: dono vê o que mudou · Toca: `docs/execucao/PLANO_Z_PROGRESSO.md` · Depende: Z-001..Z-029 · Gate: —
- [ ] Linhas Z-001..Z-029 com estado real e evidência; decisões ZD ainda abertas listadas; nada marcado como entregue sem PR mergeada

## Bloco B — Voz, mockups e aprovação visual (Z-031..Z-050)

Regra do bloco: mockups são imagens separadas do código (Figma, Design artifact ou PNG renderizado de um protótipo fora do repo), identificadas como **proposta/rascunho**, desktop e celular quando os dois mudam. Nenhum código de design antes da aprovação escrita (ZD-12). Cada mockup entra em `docs/aprovacoes-visuais/` com registro e hash.

### Z-031 · Recrutar 5 analistas para testes de leitura
Objetivo: testar tom e telas com o público real · Origem: novo · Toca: `docs/pesquisa/recrutamento-2026-12.md` · Depende: ZD-11 · Gate: D
- [ ] 5 pessoas de 22 a 30 anos que já compraram ou cotaram brinde (clientes recentes do Promo Champions, estagiários de marketing de clientes, universidade parceira); sem coleta de idade no site, só no convite
- [ ] Roteiro de 20 min: 3 tarefas (achar um brinde para evento, montar um kit, mandar para o chefe) e 5 perguntas de tom

### Z-032 · Teste de voz com os 5 analistas
Objetivo: validar o guia antes dos mockups · Depende: Z-010, Z-031 · Gate: T
- [ ] 10 frases do guia lidas; cada analista marca "soa a empresa" / "soa forçado"; frase com 2+ "forçado" sai do guia
- [ ] Resultado em `docs/pesquisa/teste-voz-2026-12.md`; guia revisado
- [ ] Perfil fixo dos 5 testadores: 22 a 30 anos, analistas de marketing ou RH, 15 min por videochamada de WhatsApp; perguntas fixas "mandaria para o seu chefe?" e "parece empresa ou pessoa?" (G22)

### Z-033 · Mockup: home mobile como feed (Experiência 0)
Objetivo: a base de tudo · Depende: Z-010 (o teste de voz Z-032 corre em paralelo e só ajusta textos; recrutar analistas não trava os mockups) · Gate: V
- [ ] Telas: primeiro item (pergunta "para quem é a campanha?"), item produto com vídeo, item ideia, item tendência, item kit, barra inferior e lateral; estados vazio, carregando, erro
- [ ] Desktop: captura mostrando que nada muda
- [ ] Feed em modo escuro por `prefers-color-scheme`, só nas rotas de feed (A19)
- [ ] ZD-12 (02/12): apresentado junto com Z-034..Z-044 numa rodada única; por isso leva variante B (feed com cards menores) já na primeira entrega

### Z-034 · Mockup: catálogo mobile contínuo
Depende: Z-033 · Gate: V
- [ ] Chips de filtro no topo, card-quadro, fim de lista com saída para contato, estado "nenhum resultado" com sugestões

### Z-035 · Mockup: card-quadro de produto
Depende: Z-033 · Gate: V
- [ ] Variantes: com vídeo, só foto, com índice de uso, com faixa de preço (condicional a ZD-03), com badge "chegou esta semana"

### Z-036 · Mockup: página de produto com as camadas
Depende: Z-035 · Gate: V
- [ ] Ordem: vídeo, "ver com minha marca", tamanho na mão, textura, técnicas lado a lado, vida do brinde + índice de uso, combina com, na vida real, ficha técnica
- [ ] Versão sem nenhuma camada (produto fora dos 40) idêntica à atual

### Z-037 · Mockup: quiz da campanha e cartão
Depende: Z-033 · Gate: V
- [ ] 5 telas de pergunta, tela de resultado, cartão 1080×1920 e 1080×1080, preview do link no WhatsApp

### Z-038 · Mockup: swipe e revelação de estilo
Depende: Z-033 · Gate: V
- [ ] Pilha, gesto, botões equivalentes, tela de "salvar com motivo", revelação, saída para seleção

### Z-039 · Mockup: duelo de brindes
Depende: Z-038 · Gate: V
- [ ] Dois produtos, deslize, veredito, "levar os dois"

### Z-040 · Mockup: kit com caixa e abertura
Depende: Z-033 · Gate: V
- [ ] Modelos por ocasião, seletor de caixa, caixa isométrica com cabe/não cabe, sequência de abertura (fechada → itens → mensagem), versão com movimento reduzido

### Z-041 · Mockup: página de aprovação
Depende: Z-033 · Gate: V
- [ ] Capa com resumo de 30 s (nome da campanha, ideia, itens, quantidade, prazo pretendido, o que aprovar), itens com "por que", modo apresentação, botões "aprovo" (v1: abre WhatsApp) e "pedir orçamento oficial", mobile e desktop

### Z-042 · Mockup: revista da campanha
Depende: Z-041 · Gate: V
- [ ] Escolha entre 3 modelos (Corporativo Hero, Catálogo 2×3, Gift Set), capa com marca, leitor por deslize no celular, última página "o que aprovar"

### Z-043 · Mockup: conversa com contexto
Depende: Z-033 · Gate: V
- [ ] Rosto e nome de quem atende (D12), horário, prazo de resposta (D4), prévia da mensagem do WhatsApp já preenchida

### Z-044 · Mockup: erros que salvam a face e progresso
Depende: Z-033 · Gate: V
- [ ] Busca sem resultado, envio com falha com rascunho guardado, validação ao digitar, barra de progresso com frase específica

### Z-045 · Mockup: estúdio da marca (conta)
Depende: Z-033 · Gate: V
- [ ] Convite ao login no primeiro "guardar", kit de marca (logo, cores, nome), galeria de mockups, meus kits, minhas revistas, calendário da empresa

### Z-046 · Mockup: "ver com minha marca"
Depende: Z-045 · Gate: V
- [ ] Upload, fundo branco → transparente, posicionamento, antes/depois, salvar, aviso "prévia aproximada"

### Z-047 · Mockup: "Me dá uma ideia"
Depende: Z-033 · Gate: V
- [ ] Campo livre com exemplo, pergunta de verba e quantidade, três caminhos, combinar dois, "mandar para quem atende"

### Z-048 · Mockup: feed de tendências e página do presente
Depende: Z-033 · Gate: V
- [ ] Cartão de tendência com data e fonte; página do presente (QR) com "quem te mandou e por quê" e pedido de foto

### Z-049 · Registro das aprovações
Objetivo: cumprir PF-56 · Toca: `docs/aprovacoes-visuais/REGISTRO.md`, `registro.json`, PNGs · Depende: Z-033..Z-048, ZD-12 · Gate: V
- [ ] Cada PNG com dono, data, PR e SHA-256; `npm run approvals:visual:check` verde
- [ ] Rodada única: itens não aprovados viram `bloqueada (mockup reprovado)` com o motivo do dono

### Z-050 · Relatório do bloco B
Depende: Z-049 · Gate: —
- [ ] Lista do que foi aprovado, reprovado e ajustado; etapas dos blocos C..K marcadas `bloqueada` quando o mockup correspondente foi reprovado

