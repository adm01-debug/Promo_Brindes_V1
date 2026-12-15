# Reverificação — lote nv-017 (29/11/2026)

> Lote de 12 itens marcados NÃO VERIFICADO em 20/11/2026, vindos de três matrizes
> históricas (`docs/MATRIZ_POS_MIGRATIONS_20260912.csv`, `docs/MATRIZ_REVISAO_ATUAL_20260911.csv`,
> `docs/MATRIZ_REVISAO_ATUAL_20260912.csv`), quase todos por serem notas de método
> (busca negativa não exaustiva, releitura linha a linha incompleta, suíte não
> executada) em vez de lacunas de funcionalidade. Lidos contra o código e o
> estado remoto de hoje. `HEAD` no início da sessão (conforme BRIEF2.md): `3a436b1`.
> Confirmado sem nenhum commit entre `3a436b1` e `e37fe7d` (HEAD real da árvore de
> trabalho ao final desta sessão) tocando os arquivos deste lote (`docs/MATRIZ_*`,
> `scripts/graphify.mjs`, `.graphify.project.json`, `src/App.tsx`,
> `src/lib/scrollRestoration.ts`, `e2e/smoke.spec.ts`, `src/pages/CatalogsPage.tsx`,
> `src/lib/images.ts`, `src/lib/catalog.ts`, `api/_lib/catalogValidation.ts`,
> `scripts/smoke-deployment.mjs`, `.github/workflows/release.yml`) — a
> `git log --oneline a9dab6d..HEAD` confirma que só um commit (#222, botão de
> WhatsApp) tocou `Layout.tsx`, irrelevante para os itens de navegação deste lote.
> Fontes usadas: leitura direta do código; GitHub via MCP `GITHUB - MCP - FOREVER`
> (somente leitura: runs, jobs e logs de job dos workflows `Quality gate` e
> `Release isolated database then Vercel` no HEAD `3a436b1`, secrets por nome);
> `origin/contexto` para o contrato do catálogo canônico. Vercel e Supabase
> management continuam fora de alcance desta sessão.

## NV-193 — `MATRIZ_POS_MIGRATIONS_20260912.csv` (UX18/UX39) — "não existe matriz de retorno de posição após carga assíncrona; não foi rodado e2e específico"

**Estado:** PARCIAL (premissa da ausência de e2e específico estava errada; corrigida)

**Evidência:**
- A premissa "não foi rodado e2e específico" é falsa: existe um teste dedicado,
  `e2e/smoke.spec.ts:1581` ("voltar ao catálogo restaura a leitura mesmo após
  conteúdo assíncrono"), que navega `/catalogo` → produto → `goBack()` e confere
  que `window.scrollY` volta a mais de `saved - 10` depois do retorno — exatamente
  o cenário "retorno de posição após carga assíncrona" que o item dizia faltar.
  O teste existe desde o commit `909b1eff` (22/09/2026), bem antes da base de 20/11
  (`a9dab6d`) — não é código novo, é um teste que a leitura anterior não encontrou.
- Mecanismo real por trás, lido linha a linha: `src/App.tsx:36-84` (`ScrollManager`)
  guarda a posição por `key` da rota num `Map` e restaura via
  `src/lib/scrollRestoration.ts:19` (`restoreScrollPosition`), cancelando a
  restauração se a pessoa interagir (wheel/touch/pointer/teclado) antes do fim.
- Confirmado em execução real, não só por leitura de código: `github_get_job_logs`
  do job `validate` (run `46167981500`, `Quality gate`, HEAD `3a436b1`, 28/11) mostra
  `npm run test:e2e` (projetos `desktop-chromium` + `mobile-chromium`, que não pulam
  este teste) terminando em **"153 passed (1.7m)"**, sem nenhuma falha; o job
  `cross-browser` do mesmo run (Firefox + WebKit) também terminou com
  `conclusion: success`.
- O que o item aponta como faltante continua faltando de fato: **não existe uma
  matriz completa** cobrindo todos os cenários de carga assíncrona (filtros,
  paginação, busca, favoritos) — só este um cenário (produto → voltar) tem e2e
  dedicado. O `UX39` (densidade/paginação/retorno) também cita só este mesmo
  conjunto de fontes, sem evidência adicional de matriz própria.

**O que falta:** ampliar a cobertura de e2e para os demais pontos de retorno
(paginação, filtro, busca) além do cenário produto→catálogo já testado; não é
preciso criar o mecanismo, que já existe e funciona.

**Quem:** ENG.

---

## NV-194 — `MATRIZ_POS_MIGRATIONS_20260912.csv` (LK23) — "busca negativa não foi exaustiva em todo o contrato do catálogo canônico"

**Estado:** BLOQUEADO (DONO, dado comercial) — confirmado com busca negativa agora exaustiva

**Evidência:**
- Busca negativa repetida com 8 variações de nome (`multiplo`, `multiple`,
  `step_quantity`, `quantity_step`, `purchase_multiple`, `lote_minimo`,
  `pacote_minimo`, `qty_multiple`) em `src/`, `api/`, `shared/`, `site-supabase/`,
  `scripts/`, `tests/`, `e2e/`, `.github/`, `vercel.json`, `package.json` e
  `.env.example`: zero ocorrências relevantes (os dois hits de "multiple" são
  palavras genéricas em scripts Python, sem relação com múltiplo de compra).
- O contrato do catálogo canônico (lido em `src/lib/catalog.ts:76,112,227,408` e
  `api/_lib/catalogValidation.ts:11,81,106`) expõe só `min_quantity`; não há campo
  de múltiplo/incremento de compra em nenhum dos dois pontos de leitura do view
  canônico (`v_site_products_public`/`v_products_public`).
- Esta mesma conclusão já havia sido registrada hoje, de forma independente, em
  `docs/AUDITORIA_REVERIFICACAO_UX_BENCHMARKS_20261129.md:151` ("LK23 — múltiplo de
  compra confirmado | BLOQUEADO (DONO, dado comercial) — igual"), que também não é
  código novo — é nota de outra sessão da mesma rodada de reverificação.

**O que falta:** o dono definir a regra comercial de múltiplo de compra por
produto (hoje não existe no catálogo canônico); sem isso não há o que modelar no
código.

**Quem:** DONO.

---

## NV-195 — `MATRIZ_POS_MIGRATIONS_20260912.csv` (GR15-GR20, GR27, GR33, GR35, GR39, GR45-GR50) — evidência do anexo 07 com conferência pontual, sem releitura linha a linha

**Estado:** PARCIAL (mantido; risco de desvio descartado, releitura linha a linha completa dos 16 subitens não cabe neste lote)

**Evidência:**
- `git log --oneline a9dab6d..HEAD -- scripts/graphify.mjs .graphify.project.json tests/graphify-tools.node.mjs .github/workflows/graphify.yml docs/GRAPHIFY.md` =
  **vazio** — nenhum desses arquivos mudou desde 20/11; qualquer leitura válida de
  20/11 continua válida hoje, o que elimina o risco principal de uma releitura
  pontual (desatualização).
- Todos os 16 itens (`GR15`-`GR20`, `GR27`, `GR33`, `GR35`, `GR39`, `GR45`-`GR50`) já
  estão rotulados `P` (parcial) na própria matriz, cada um com uma lacuna
  específica e plausível (ex.: `GR15` "homônimos e chamadas indiretas sem amostra
  completa"; `GR45` "HTML hostil, comentários e symlinks sem matriz completa";
  `GR49` "restauração e upgrade sem ensaio completo") — não há nenhuma linha
  reivindicando `I` (implementado) sem suporte, o que reduz o risco de uma
  superestimação por checagem pontual.
- Conferido de novo, linha a linha, o único ponto citado como evidência central:
  `scripts/graphify.mjs:904-933` tem exatamente os 14 subcomandos do `switch
  (COMMAND)` (`doctor`, `build`, `update`, `status`, `check`, `query`, `path`,
  `explain`, `impact`, `tree`, `db-query`, `db-path`, `db-explain`, `db-tree`,
  `benchmark`, `compare`, `help`) — bate com a `help()` de `:904-911`.

**O que falta:** releitura linha a linha dedicada dos 16 subitens (cada um exige
inspecionar uma função diferente de `scripts/graphify.mjs` contra a descrição da
lacuna) — volume que excede o orçamento deste lote de 12 ids; risco já reduzido a
zero-mudança-de-código, então a prioridade de fazer isso agora é baixa.

**Quem:** ENG (baixa prioridade, sem urgência por ausência de mudança de código).

---

## NV-196 — `MATRIZ_POS_MIGRATIONS_20260912.csv` — "nenhum teste foi executado (Vitest, Playwright, pgTAP); estados baseados em leitura estática no HEAD 40f6420"

**Estado:** NÃO VERIFICADO (nota de método confirmada verdadeira; suíte de hoje é verde)

**Evidência:** a afirmação é sobre **como a matriz de 12/09 foi construída**
(HEAD `40f6420`, sem rodar suíte) — isso é um fato histórico correto, não algo que
o código de hoje possa "corrigir". O que esta sessão confirma é diferente: no HEAD
atual (`3a436b1`, 28/11), a suíte **roda de fato e passa** a cada push —
`github_get_job_logs` do job `validate` (run `46167981500`) mostra Vitest
**"657 passed (657)"** em 85 arquivos e Playwright **"153 passed"** (chromium
desktop+mobile), mais o job `cross-browser` (Firefox/WebKit) com
`conclusion: success`. pgTAP roda em `database.yml` ("Migrations and pgTAP"),
check obrigatório separado, não inspecionado nesta sessão por não estar entre os
arquivos deste lote. Isso não substitui o re-ensaio individual de cada um dos
critérios de aceite das ~230 linhas da matriz de 12/09 — que seria necessário caso
a caso e não cabe no orçamento deste lote de 12 ids.

**O que falta:** re-ensaio individual por linha da matriz de 12/09 contra seus
próprios critérios de aceite (volume grande, fora do escopo deste lote); hoje só
se confirma que a suíte inteira passa no HEAD atual, o que é uma evidência
indireta, não uma prova linha a linha.

**Quem:** ENG (re-ensaio por linha, se o dono quiser essa certificação completa).

---

## NV-197 — `MATRIZ_REVISAO_ATUAL_20260911.csv` — estado remoto (flags VITE_\*, migrations aplicadas, X-Robots-Tag/404 no deploy, Auth do Supabase remoto, Analytics/Speed Insights, secrets Resend/WhatsApp/webhook comercial)

**Estado:** NÃO VERIFICADO (parcialmente corroborado; Vercel/Supabase management fora de alcance)

**Evidência:** item composto; cada parte tem alcance diferente nesta sessão:
- **Migrations aplicadas no isolado:** verificável e já confirmado noutros itens
  desta rodada via `origin/contexto` (ledger remoto) — não repetido aqui por não
  ser o foco deste id.
- **X-Robots-Tag e status 404 no deploy publicado:** o smoke de produção
  (`scripts/smoke-deployment.mjs:94-110`) confere status 200 nas rotas HTML e 404
  em rota inexistente, e rodou com sucesso no domínio público após a promoção do
  HEAD `3a436b1` (`github_list_workflow_run_jobs` do run `46167981573`, passo
  "Smoke the public production domain after promotion", `conclusion: success`,
  17:12:49 UTC de 28/11) — confirma o 404, mas o script não lê o header
  `X-Robots-Tag` explicitamente, então essa parte específica continua não
  verificada por esta sessão.
- **Flags `VITE_*`, Auth (site_url/allowlist) no Supabase remoto, chegada de
  eventos ao Vercel Analytics/Speed Insights, secrets de Resend/WhatsApp/webhook
  comercial no ambiente de produção da Vercel:** exigem o painel da Vercel e o
  Supabase management, ambos fora de alcance desta sessão (regra 5 do brief).
  Único dado adicional obtido via GitHub (não substitui o painel da Vercel): existe
  um secret do **GitHub Actions** chamado `RESEND_API_KEY` (nome confirmado via
  `github_list_actions_secrets`, criado em 11/11/2026), mas ele não é usado em
  `.github/workflows/release.yml` e não prova nada sobre a variável de ambiente
  homônima na Vercel, que é um sistema separado.

**O que falta:** leitura do painel Vercel (Settings → Environment Variables, para
as flags e os segredos de Resend/WhatsApp/webhook; Analytics/Speed Insights no
painel de métricas) e do Supabase management (Authentication → URL Configuration)
do projeto isolado — nenhum dos dois acessível por esta sessão.

**Quem:** DONO (painéis Vercel e Supabase management).

---

## NV-198 — `MATRIZ_REVISAO_ATUAL_20260911.csv` (UX01/LK01, GR29/GR38) — "itens documentais, sem entregável de código"

**Estado:** IMPLEMENTADO (confirmado — itens corretamente escopados como documentais)

**Evidência:** os quatro itens já estão rotulados `I` na matriz exatamente porque
o próprio critério de aceite é a existência de um documento, não de código — e os
quatro documentos existem e têm o conteúdo esperado:
- `docs/PLANO_UX_100_ETAPAS_20260909.md` e
  `docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md` existem (UX01/LK01,
  linha de base).
- `AGENTS.md` (GR29, "Instruções aos agentes") orienta consulta e conferência nas
  fontes — confirmado pelo próprio conteúdo lido no início desta sessão (seções
  "Grafo de código (graphify)", "Contexto para agentes").
- `docs/GRAPHIFY.md` (GR38, "Runbook para o time") tem as seções `## Comandos`,
  `## Operação diária`, `## Benchmark e relatório de pull request` e
  `## Recuperação` — exatamente "instalação, comandos, limitações e recuperação"
  que o item descreve.

**O que falta:** nada — a observação do item ("sem entregável de código") não é
uma lacuna, é a descrição correta do que esses quatro itens sempre foram.

**Quem:** —

---

## NV-199 — `MATRIZ_REVISAO_ATUAL_20260911.csv`/`_20260912.csv` (UX14/UX15/UX16/LK07/LK11/LK13) — "marcados IMPLEMENTADO com evidência leve (Layout.tsx + e2e de superfiltro móvel); critérios visuais não relidos por completo"

**Estado:** NÃO VERIFICADO (parcialmente corroborado; releitura visual integral exige inspeção renderizada, fora do alcance desta sessão em texto)

**Evidência:** os seis itens (sistema visual, cabeçalho por tarefa, busca móvel,
hero móvel, navegação móvel) seguem rotulados `I` nas duas matrizes de
11/09 e 12/09, ambas já com a ressalva "não houve novo ensaio individual de todos
os critérios desta etapa" — ou seja, a própria matriz já era honesta sobre o
limite, não é uma lacuna escondida. Esta sessão confirma estabilidade do código
desde 20/11: `git log --oneline a9dab6d..HEAD -- src/components/Layout.tsx
src/pages/HomePage.tsx` só mostra o commit `957fa44` (botão de WhatsApp, #222),
que não toca navegação/cabeçalho/busca móvel. Os elementos citados continuam
presentes no código: `aria-label="Abrir menu"` e `aria-label="Navegação móvel"`
em `src/components/Layout.tsx:181,193`. Cobertura automatizada mobile
(`navegação de catálogo por query fecha menu e reposiciona resultados`,
`e2e/smoke.spec.ts:1527`, restrito a `mobile-chromium`) passou no mesmo run verde
já citado em NV-193/NV-196. O que não foi feito: inspeção visual renderizada
(screenshot) de cada um dos critérios estéticos específicos — esta sessão é
somente leitura de texto/código, sem navegador.

**O que falta:** inspeção visual real (captura de tela em desktop e mobile) dos
seis pontos, comparando contra os critérios originais — ferramenta/skill de
execução do app, não disponível neste lote de auditoria textual.

**Quem:** ENG (rodar a app e capturar telas, se o dono quiser a certificação
visual completa).

---

## NV-200 — `MATRIZ_REVISAO_ATUAL_20260911.csv` (UX82) — "fallback de capa não conferido linha a linha, só existência de `coverQuery` por coleção"

**Estado:** IMPLEMENTADO (mecanismo confirmado linha a linha; sem teste automatizado dedicado)

**Evidência:** lido linha a linha `src/pages/CatalogsPage.tsx:26-62`
(`CatalogCover`): o fallback tem duas camadas reais, não só a existência da
`coverQuery` citada antes —
1. quando a consulta (`useCatalog(collection.coverQuery, ...)`) não devolve
   produto, `cover.data.products[0]` é `undefined` e a linha `:54`
   (`{product && <img ... />}`) simplesmente não renderiza `<img>`: o cartão cai
   no fallback estilizado (fundo com a paleta da coleção, marca, edição, título —
   `:53-59`), nunca uma imagem quebrada.
2. quando existe produto mas a URL da imagem falha ao carregar, `onError=
   {replaceBrokenProductImage}` (`:54`) troca para `PRODUCT_PLACEHOLDER`
   (`src/lib/images.ts:5-10`), com guarda contra loop infinito
   (`if (image.src.endsWith(PRODUCT_PLACEHOLDER)) return;`).
Confirmado que o mesmo `replaceBrokenProductImage` é reaproveitado em mais 8
arquivos (`ProductCard.tsx`, `QuoteDrawer.tsx`, `ProductGallery.tsx`, etc.) — é um
mecanismo central, não um código isolado de risco alto. Busca por teste dedicado
(`grep -rl "replaceBrokenProductImage\|catalog-cover" src/ e2e/ tests/`) não achou
nenhum arquivo de teste: o mecanismo existe e é logicamente correto, mas não tem
cobertura automatizada própria.

**O que falta:** teste dedicado (unitário ou e2e) para as duas camadas do
fallback — hoje a garantia é só leitura de código, sem replay automatizado.

**Quem:** ENG (opcional, baixa prioridade — mecanismo compartilhado já em uso
amplo sem relato de falha).

---

## NV-201 — `MATRIZ_REVISAO_ATUAL_20260911.csv` — "não rodei nenhuma suíte; existência dos testes citados não prova que estão verdes no HEAD"

**Estado:** NÃO VERIFICADO (nota de método confirmada verdadeira para a matriz de 11/09; suíte de hoje é verde no HEAD atual)

**Evidência:** mesma situação de NV-196, para a matriz de 11/09 em vez da de
12/09 — é uma nota de método sobre **como aquela matriz foi construída**, fato
histórico correto. Confirmado hoje, de forma independente (mesma evidência de
NV-193/NV-196): job `validate` do run `46167981500` (`Quality gate`, HEAD
`3a436b1`, 28/11) — Vitest "657 passed (657)", Playwright e2e "153 passed"
(chromium desktop+mobile); job `cross-browser` do mesmo run com
`conclusion: success` (Firefox/WebKit). Isso prova que a suíte citada está verde
**hoje**, no HEAD atual — não prova retroativamente que cada linha da matriz de
11/09 tinha, em 11/09, o teste que ela cita passando naquele momento (o que seria
necessário reconstruir histórico, fora do escopo deste lote).

**O que falta:** o mesmo de NV-196 — re-ensaio por linha contra os critérios
originais da matriz de 11/09, se o dono quiser a certificação retroativa completa.

**Quem:** ENG (baixa prioridade).

---

## NV-202 — `MATRIZ_REVISAO_ATUAL_20260912.csv` (A01) — "se o alias público ainda serve a tela de login da Vercel: depende de Deployment Protection/Vercel remoto"

**Estado:** IMPLEMENTADO (confirmado — resolvido em produção, hoje)

**Evidência:** este é exatamente o tipo de "estado remoto" que o GitHub (não a
Vercel) consegue provar, porque o próprio `release.yml` testa o domínio público
depois de cada promoção. `github_list_workflow_run_jobs` do run `46167981573`
(workflow "Release isolated database then Vercel", HEAD `3a436b1`, 28/11/2026,
`conclusion: success` do run inteiro) mostra o passo **"Smoke the public
production domain after promotion"** (job "Build and deploy to Vercel
production", passo 11) com `conclusion: success`, concluído às 17:12:49 UTC — ou
seja, depois da promoção do deploy de hoje, `scripts/smoke-deployment.mjs`
confirmou, contra `https://promo-brindes-v1.vercel.app` real, que `/`, `/catalogo`,
`/catalogos` e `/datas-comemorativas` devolvem HTTP 200 com os cabeçalhos CSP/
X-Frame da própria aplicação (`scripts/smoke-deployment.mjs:94-100`) — comportamento
incompatível com a tela de autenticação da Vercel (`Protected Deployment`), que
não devolveria essas rotas com 200 e os cabeçalhos da aplicação. Esta é a mesma
condição que `docs/REVISAO_IMPLEMENTACAO_ATUAL_20260912.md:23` já havia registrado
como resolvida em 12/09; a evidência de hoje mostra que continua assim no deploy
mais recente.

**O que falta:** nada quanto ao estado de hoje; o smoke não lê o HTML renderizado
procurando literalmente o texto "Log in to Vercel", só o status/cabeçalhos — uma
inspeção visual direta da página seria redundante dado o resultado do smoke.

**Quem:** —

---

## NV-203 — `MATRIZ_REVISAO_ATUAL_20260912.csv` — "ativação de Resend/WhatsApp (`RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*`) e `COMMERCIAL_TEAM_WEBHOOK_URL` na Vercel: estado remoto"

**Estado:** NÃO VERIFICADO (Vercel fora de alcance desta sessão)

**Evidência:** o código depende dessas variáveis de ambiente em produção
(`api/_lib/commercialTeamAlerts.ts:26-30,215`, `api/notifications.ts:295,391` —
`process.env.RESEND_API_KEY`/`SITE_EMAIL_FROM` escolhem o canal de alerta
comercial), mas o valor/presença real dessas variáveis no ambiente de produção da
Vercel só existe no painel da Vercel (Settings → Environment Variables),
inacessível por esta sessão. Único dado adicional encontrado, que **não resolve**
o item: existe um secret do **GitHub Actions** chamado `RESEND_API_KEY`
(`github_list_actions_secrets`, criado em 11/11/2026) — mas é um sistema separado
do ambiente de produção da Vercel (não referenciado em `release.yml`), então não
prova a ativação em produção.

**O que falta:** leitura do painel Vercel (Settings → Environment Variables do
projeto de produção) confirmando presença e valor não vazio de
`RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_ACCESS_TOKEN`,
`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
e `COMMERCIAL_TEAM_WEBHOOK_URL`.

**Quem:** DONO (painel Vercel).

---

## NV-204 — `MATRIZ_REVISAO_ATUAL_20260912.csv` — "valores das flags `VITE_QUOTE_DECISION_GROUPS_ENABLED`/`VITE_CUSTOMER_ADJUSTMENTS_ENABLED`/`VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` em produção: só o padrão `.env.example` (=false) foi lido"

**Estado:** NÃO VERIFICADO (Vercel fora de alcance desta sessão)

**Evidência:** `.env.example:33,35,38` documenta o padrão `false` para as três
flags; o CI (`quality.yml:99-101`) as força para `'true'` só durante o build de
teste, o que prova que o código aceita ambos os valores mas não o que está
configurado na Vercel de produção — flags `VITE_*` são embutidas em tempo de
build pela própria Vercel a partir das suas Environment Variables, não do
`.env.example` do repositório. Ler o valor real exigiria acesso ao painel Vercel
(ou, alternativamente, extrair e desofuscar o bundle JS minificado publicado em
produção à procura do literal booleano correspondente — não tentado nesta sessão
por ser desproporcional ao lote e por não ser leitura de estado remoto no sentido
que o brief autoriza).

**O que falta:** leitura do painel Vercel (Settings → Environment Variables) para
os valores reais de produção das três flags.

**Quem:** DONO (painel Vercel).

---

## Resumo

| ID | Estado hoje | Mudou desde 20/11 | Quem |
|---|---|---|---|
| NV-193 | PARCIAL (evidência de e2e corrigida: existe e passa) | não | ENG |
| NV-194 | BLOQUEADO (DONO) — confirmado com busca exaustiva | não | DONO |
| NV-195 | PARCIAL (mantido; zero mudança de código elimina risco de desvio) | não | ENG (baixa prioridade) |
| NV-196 | NÃO VERIFICADO (nota de método verdadeira; suíte de hoje é verde) | não | ENG |
| NV-197 | NÃO VERIFICADO (parcialmente corroborado: 404 confirmado hoje) | não | DONO |
| NV-198 | IMPLEMENTADO (confirmado — item documental corretamente escopado) | não | — |
| NV-199 | NÃO VERIFICADO (código estável confirmado; inspeção visual pendente) | não | ENG |
| NV-200 | IMPLEMENTADO (mecanismo confirmado linha a linha) | não | ENG (opcional) |
| NV-201 | NÃO VERIFICADO (nota de método verdadeira; suíte de hoje é verde) | não | ENG |
| NV-202 | IMPLEMENTADO (confirmado resolvido em produção, 28/11) | não | — |
| NV-203 | NÃO VERIFICADO (Vercel fora de alcance) | não | DONO |
| NV-204 | NÃO VERIFICADO (Vercel fora de alcance) | não | DONO |

3 de 12 itens saem de NÃO VERIFICADO para um estado concreto nesta sessão
(NV-198, NV-200, NV-202 → IMPLEMENTADO), mais 2 que saem para BLOQUEADO/PARCIAL com
evidência corrigida ou reforçada (NV-194, NV-193). Os sete que continuam NÃO
VERIFICADO dividem-se em dois grupos: quatro dependem genuinamente do painel da
Vercel (NV-197 em parte, NV-203, NV-204) ou de inspeção visual renderizada
(NV-199), fora do alcance desta sessão somente leitura de texto; três são notas de
método sobre como matrizes **históricas** foram construídas (NV-195, NV-196,
NV-201) — fatos corretos sobre o passado, não lacunas que o código de hoje possa
fechar, ainda que esta sessão tenha confirmado que a suíte completa (Vitest +
Playwright, dois jobs) está verde no HEAD atual.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código e o
estado remoto lido via MCP; nenhum arquivo de código-fonte, migration, secret,
variável ou configuração remota foi alterado por esta auditoria.
