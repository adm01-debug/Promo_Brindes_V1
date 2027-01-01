# Contexto do projeto para agentes de IA

GERADO AUTOMATICAMENTE por scripts/ai-context/gerar.mjs — não editar à mão; será sobrescrito.
Publicado em `docs/contexto/codigo/` na branch `contexto` (gerada, nunca abra PR dela) a cada push em `main` e a cada 10 minutos pelo workflow `contexto.yml`; índice único das três fontes em `docs/contexto/00-INDEX.md`. Gere local com `node scripts/ai-context/gerar.mjs`. Commit-base: `a3585ab2b51e5565d98e21034c2b6325388cddc5` (2027-01-01T18:32:04Z).

## Como usar (leia antes de planejar ou executar qualquer tarefa)
1. **Tela/rota/menu** → `rotas.json` (url/vista/menu → arquivo → hooks → tabelas → edges; `rotas_http_backend` para APIs) e `modulos.json` (módulo inteiro + dependências entre módulos).
2. **Hook/serviço/lógica** → `hooks.json`, `logica.json` (quem usa, o que toca, se tem teste).
3. **Edge function** → `edge-functions.json` (verify_jwt, tabelas, env, quem chama, órfãs). **Função serverless por arquivo** (Vercel `api/`) → `rotas.json → rotas_http_backend` (método, rpcs/tabelas/env do fecho e `diretos`, rewrites, cron, quem chama).
4. **Banco** → `banco.json` (colunas, RLS, policies, índices, FKs, triggers, cron jobs, buckets, drift migration×types, uso no código) — visão do código; para o banco vivo use o MCP.
5. **Antes de criar arquivo** → `convencoes.json` (onde ficam as coisas, nomenclatura, alias), `componentes.json` (nomes duplicados, órfãos), `grafo.json` (hubs, ciclos de import) e `grafo-graphify.json` (grafo por AST: comunidades, símbolos mais chamados, comunidade de cada arquivo).
6. **CI/scripts/deploy/env/integrações/permissões/flags** → `ferramentas.json` e `scripts.json`.
7. **Antes de abrir PR** → `testes.json` (o que tem e não tem teste, onde os testes ficam), `baseline.json` (alertas, TODOs, hotspots, últimos commits).
Os JSONs são grandes: filtre com `grep`/`jq` pelo caminho/arquivo/tabela da sua tarefa; não carregue tudo.

## Stack
- linguagens: TypeScript (988), Markdown (259), SQL (231), JavaScript (122), JSON (114), CSS (37), YAML (26), Python (8)
- linguagem_principal: TypeScript
- framework: React
- backend_http: vercel-functions
- bundler: Vite
- roteador: react-router
- banco: Supabase
- testes: vitest, playwright
- ui: n/d
- estado: n/d
- gerenciador_pacotes: npm
- node: 24.15.0
- python: n/d
- deploy: vercel
- monorepo: n/d
- pastas_fonte: src, api, shared

## Números
| item | qtd |
|---|---|
| arquivos_total | 2034 |
| arquivos_codigo | 1116 |
| linhas_codigo | 154078 |
| rotas | 66 |
| rotas_http_backend | 29 |
| vistas_por_id | 0 |
| itens_menu | 15 |
| modulos | 27 |
| componentes | 139 |
| hooks | 23 |
| edge_functions | 0 |
| tabelas | 45 |
| migrations | 139 |
| cron_jobs | 0 |
| testes | 649 |
| workflows | 22 |
| scripts | 67 |
| docs_md | 259 |

## Onde ficam as coisas
- telas: src/pages (37)
- componentes: src/components (98), src/pages (37), src/context (3)
- hooks: src/lib (17), src/components (3), src/context (3)
- servicos_logica: src/lib (189), api/_lib (57), src/context (4)
- testes: co-localizado (*.test) (314), tests/ (193), e2e/ (58)
- edge_functions: n/d
- migrations: site-supabase/supabase/migrations
- scripts: scripts/maintenance (4), scripts/inventario (3), scripts/regras_negocio (3)
- docs: docs (86), (raiz) (9), .github (1)
- nomenclatura: {"componentes":"PascalCase (100%)","hooks":"use + PascalCase","servicos":"camelCase (93%)","edge_functions":null,"tabelas":"snake_case (96%)"}
- instruções para agentes no repo: AGENTS.md, CLAUDE.md

## Módulos (menu → domínio)
| módulo | itens de menu | telas/rotas | arquivos | hooks locais | edges | tabelas |
|---|---|---|---|---|---|---|
| api | 0 | 29 | 29 | 0 | 1 | 0 |
| api/_lib | 0 | 0 | 57 | 0 | 1 | 0 |
| components | 0 | 0 | 44 | 23 | 0 | 0 |
| components/account | 0 | 0 | 5 | 4 | 0 | 0 |
| components/feed | 0 | 0 | 19 | 11 | 0 | 0 |
| components/product | 0 | 0 | 14 | 4 | 0 | 0 |
| context | 0 | 0 | 7 | 4 | 0 | 0 |
| lib | 0 | 0 | 178 | 21 | 0 | 0 |
| pages | 11 | 36 | 36 | 24 | 0 | 0 |
| pages/admin | 0 | 1 | 1 | 1 | 0 | 0 |
| shared | 0 | 0 | 36 | 0 | 0 | 0 |

## Rotas (url → arquivo)
- `/` [tela] → src/pages/HomePage.tsx
- `/*` [tela] → src/pages/NotFoundPage.tsx
- `/admin/contatos` [tela] → src/pages/ContactBackofficePage.tsx
- `/admin/marcar-area` [tela] → src/pages/admin/AreaMarkerPage.tsx
- `/admin/orcamentos` [tela] → src/pages/BackofficePage.tsx
- `/api/approval-token` [api] → api/approval-token.ts
- `/api/briefing-assets` [api] → api/briefing-assets.ts
- `/api/campaign-token` [api] → api/campaign-token.ts
- `/api/client-errors` [api] → api/client-errors.ts
- `/api/cnpj` [api] → api/cnpj.ts
- `/api/commercial-alerts` [api] → api/commercial-alerts.ts
- `/api/contact-requests` [api] → api/contact-requests.ts
- `/api/cron-watchdog` [api] → api/cron-watchdog.ts
- `/api/customer-proposals` [api] → api/customer-proposals.ts
- `/api/funnel` [api] → api/funnel.ts
- `/api/health` [api] → api/health.ts
- `/api/ideas` [api] → api/ideas.ts
- `/api/kit-ai` [api] → api/kit-ai.ts
- `/api/llms-full` [api] → api/llms-full.ts
- `/api/not-found` [api] → api/not-found.ts
- `/api/notification-events-resend` [api] → api/notification-events-resend.ts
- `/api/notification-events-whatsapp` [api] → api/notification-events-whatsapp.ts
- `/api/notifications` [api] → api/notifications.ts
- `/api/og-card` [api] → api/og-card.ts
- `/api/present-page` [api] → api/present-page.ts
- `/api/product-page` [api] → api/product-page.ts
- `/api/quote-requests` [api] → api/quote-requests.ts
- `/api/retention` [api] → api/retention.ts
- `/api/robots` [api] → api/robots.ts
- `/api/search-intent` [api] → api/search-intent.ts
- `/api/sector-demand` [api] → api/sector-demand.ts
- `/api/shared-selections` [api] → api/shared-selections.ts
- `/api/site-page` [api] → api/site-page.ts
- `/api/sitemap` [api] → api/sitemap.ts
- `/aprovar/:token` [tela] → src/pages/ApprovalPage.tsx
- `/aprovar/:token/imprimir` [tela] → src/pages/ApprovalPrintPage.tsx
- `/auth/confirm` [tela] → src/pages/AuthConfirmPage.tsx
- `/campanha/:token` [tela] → src/pages/CampaignResultPage.tsx
- `/catalogo` [tela] → src/pages/CatalogPage.tsx
- `/catalogos` [tela] → src/pages/CatalogsPage.tsx
- `/contato` [tela] → src/pages/ContactPage.tsx
- `/datas-comemorativas` [tela] → src/pages/CommemorativeDatesPage.tsx
- `/definir-senha` [tela] → src/pages/SetPasswordPage.tsx
- `/duelo` [tela] → src/pages/DuelPage.tsx
- `/entrar` [tela] → src/pages/CustomerLoginPage.tsx
- `/escolher` [tela] → src/pages/SwipePage.tsx
- `/estudio` [tela] → src/pages/StudioPage.tsx
- `/feed` [tela] → src/pages/FeedPage.tsx
- `/ideia` [tela] → src/pages/IdeaAiPage.tsx
- `/ideias` [tela] → src/pages/IdeaIndexPage.tsx
- `/ideias/:topic` [tela] → src/pages/IdeaLandingPage.tsx
- `/mapa-do-site` [tela] → src/pages/SiteMapPage.tsx
- `/minha-conta` [tela] → src/pages/CustomerAccountPage.tsx
- `/minha-conta/orcamentos/:id` [tela] → src/pages/CustomerQuotePage.tsx
- `/montar-kit` [tela] → src/pages/KitBuilderPage.tsx
- `/orcamento` [tela] → src/pages/QuotePage.tsx
- `/orcamento/enviado/:protocol` [tela] → src/pages/QuoteSentPage.tsx
- `/presente/:token` [tela] → src/pages/PresentPage.tsx
- `/privacidade` [tela] → src/pages/PrivacyPage.tsx
- `/produto/:identifier` [tela] → src/pages/ProductPage.tsx
- `/quiz` [tela] → src/pages/QuizPage.tsx
- `/revista/:token` [tela] → src/pages/MagazinePage.tsx
- `/revista/:token/imprimir` [tela] → src/pages/MagazinePrintPage.tsx
- `/selecoes/compartilhada` [tela] → src/pages/SharedSelectionPage.tsx
- `/sobre` [tela] → src/pages/AboutPage.tsx
- `/tendencias` [tela] → src/pages/TrendsPage.tsx

## Rotas HTTP de backend
- `POST /api/approval-token` → api/approval-token.ts
- `POST /api/briefing-assets` → api/briefing-assets.ts
- `POST /api/campaign-token` → api/campaign-token.ts
- `POST /api/client-errors` → api/client-errors.ts
- `POST /api/cnpj` → api/cnpj.ts
- `GET /api/commercial-alerts` → api/commercial-alerts.ts
- `POST /api/contact-requests` → api/contact-requests.ts
- `GET /api/cron-watchdog` → api/cron-watchdog.ts
- `POST /api/customer-proposals` → api/customer-proposals.ts
- `GET /api/funnel` → api/funnel.ts
- `GET,HEAD /api/health` → api/health.ts
- `POST /api/ideas` → api/ideas.ts
- `POST /api/kit-ai` → api/kit-ai.ts
- `GET,HEAD /api/llms-full` → api/llms-full.ts (rewrites: /llms-full.txt)
- `GET,HEAD /api/not-found` → api/not-found.ts (rewrites: /:path((?!api/|_vercel/|assets/|images/|brand/|fonts/|sitemap\.xml$|robots\.txt$|favicon\.svg$|manifest\.webmanifest$|icons/).*))
- `POST /api/notification-events-resend` → api/notification-events-resend.ts
- `GET,POST /api/notification-events-whatsapp` → api/notification-events-whatsapp.ts
- `GET /api/notifications` → api/notifications.ts (cron 0 4 * * *)
- `GET,HEAD /api/og-card` → api/og-card.ts (rewrites: /og/campanha/:token.svg)
- `GET,HEAD /api/present-page` → api/present-page.ts (rewrites: /presente/:token)
- `GET,HEAD /api/product-page` → api/product-page.ts (rewrites: /produto/:identifier)
- `POST /api/quote-requests` → api/quote-requests.ts
- `GET /api/retention` → api/retention.ts (cron 0 3 * * *)
- `GET,HEAD /api/robots` → api/robots.ts (rewrites: /robots.txt)
- `POST /api/search-intent` → api/search-intent.ts
- `GET /api/sector-demand` → api/sector-demand.ts
- `POST /api/shared-selections` → api/shared-selections.ts
- `GET,HEAD /api/site-page` → api/site-page.ts (rewrites: /, /catalogo, /catalogos, /montar-kit, /datas-comemorativas +29)
- `GET,HEAD /api/sitemap` → api/sitemap.ts (rewrites: /sitemap.xml)

## Vistas por id (menu/ViewRouter → arquivo)
- (nenhum)

## Edge functions
- (nenhum)

## Cron jobs (pg_cron / vercel)
- 0 3 * * * /api/retention
- 0 4 * * * /api/notifications

## Integrações externas
- SDKs: Supabase, Vercel Analytics, zod
- hosts mais citados: api.resend.com, wa.me, cliente.sebraees.com.br, www.un.org, br.pinterest.com, brasilapi.com.br, doufsxqlfjyuvxuezpln.supabase.co, facebook.com, graph.facebook.com, instagram.com, promo-brindes-images.adm01.workers.dev, promo-brindes-v1.vercel.app, promo-brindes.invalid, vercel.com, www.sitemaps.org
- webhooks recebidos: GET,POST /api/notification-events-whatsapp, POST /api/notification-events-resend
- env de integração (só nomes): CAMPAIGN_SHARE_SECRET, COMMERCIAL_TEAM_WEBHOOK_TOKEN, COMMERCIAL_TEAM_WEBHOOK_URL, CRON_SECRET, FATORX_API_KEY, FATORX_API_KEY_PREVIEW, GOOGLE_PLACES_API_KEY, GOOGLE_PLACE_ID, OPERATIONS_ALERT_WEBHOOK_TOKEN, OPERATIONS_ALERT_WEBHOOK_URL, PRESENT_TOKEN_SECRET, R2_BUCKET, R2_SECRET_ACCESS_KEY, RESEND_API_KEY, RESEND_WEBHOOK_SECRET, SITE_SUPABASE_SECRET_KEY, VITE_CONTACT_WHATSAPP, WHATSAPP_ACCESS_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_GRAPH_API_VERSION, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_QUOTE_TEMPLATE, WHATSAPP_WEBHOOK_VERIFY_TOKEN

## Permissões / papéis
- papéis no código: anon (2), papel (1)
- enums de papel: nenhum
- guards: nenhum · rotas protegidas: 0 · públicas: /, /*, /admin/contatos, /admin/marcar-area, /admin/orcamentos, /aprovar/:token, /aprovar/:token/imprimir, /auth/confirm, /campanha/:token, /catalogo, /catalogos, /contato, /datas-comemorativas, /definir-senha, /duelo, /entrar, /escolher, /estudio, /feed, /ideia, /ideias, /ideias/:topic, /mapa-do-site, /minha-conta, /minha-conta/orcamentos/:id, /montar-kit, /orcamento, /orcamento/enviado/:protocol, /presente/:token, /privacidade, /produto/:identifier, /quiz, /revista/:token, /revista/:token/imprimir, /selecoes/compartilhada, /sobre, /tendencias
- feature flags: CUSTOMER_ADJUSTMENTS_ENABLED, EXPERIMENTS_ENABLED, FEATURE_FLAG_VALUES, PERSISTENT_SHARED_SELECTIONS_ENABLED, QUOTE_DECISION_GROUPS_ENABLED

## Alertas (baseline.json → alertas)
- rotas_sem_arquivo: 0
- componentes_ambiguos: 0
- menu_sem_destino: 4 — ex.: Apresentar -> apresentar, Encontrar -> encontrar, Falar com a gente -> falar
- edges_orfas: 0
- edges_chamadas_sem_pasta: 1 — ex.: widget-proxy
- tabelas_sem_rls: 0
- tabelas_usadas_sem_definicao: 0
- tabelas_com_drift_migration_vs_types: 1 — ex.: site_private.site_rate_limits
- rpcs_sem_definicao: 0
- componentes_orfaos: 0
- componentes_com_nome_duplicado: 0
- scripts_orfaos: 0
- env_usadas_nao_declaradas: 1 — ex.: SITE_TEST_APP_SHELL
- ciclos_de_import: 5
- possiveis_segredos_no_codigo: 3 — ex.: src/lib/approval.test.ts:14, src/pages/ApprovalPage.test.tsx:27, src/pages/ApprovalPrintPage.test.tsx:24

## Grafo de código (graphify)
- não gerado neste run. npm run graph:update (wrapper do repositório; não rode o CLI do graphify direto); saída em graphify-out/, não versionada

## Hotspots (arquivos mais alterados, 90 dias)
- docs/INDICE_EXECUCAO_PLANOS_20261122.md (197)
- docs/execucao/PLANO_Z_PROGRESSO.md (69)
- scripts/check-performance-budget.mjs (59)
- src/styles.css (46)
- docs/DATABASE_DICTIONARY.md (27)
- docs/plano-z/04-blocos-G-H.md (26)
- src/pages/QuotePage.tsx (25)
- src/components/QuoteDrawer.tsx (24)
- src/lib/analytics.ts (24)
- src/pages/ProductPage.tsx (24)
- tests/check-performance-budget.node.mjs (22)
- docs/inventario-afirmacoes/afirmacoes.json (21)
- shared/site-database.types.ts (21)
- package.json (20)
- e2e/smoke.spec.ts (19)

## Workflows
- `automation-local.yml` — Automação local (pull_request, push, workflow_dispatch)
- `catalog-contract.yml` — Canonical catalog public contract (schedule, workflow_dispatch; cron 30 7 * * *)
- `ci-health.yml` — CI health report (schedule, workflow_dispatch; cron 0 6 * * *)
- `codeql.yml` — CodeQL security (pull_request, push, schedule; cron 23 4 * * 1)
- `contexto.yml` — Contexto para agentes de IA (de hora em hora) (push, schedule, workflow_dispatch; cron 7 * * * *)
- `cron-commercial-alerts.yml` — Cron comercial-alerts (schedule, workflow_dispatch; cron 2-59/10 * * * *)
- `cron-cron-watchdog.yml` — Cron watchdog (schedule, workflow_dispatch; cron 3,33 * * * *)
- `cron-external-check.yml` — Vigia externo dos crons (de hora em hora) (schedule, workflow_dispatch; cron 41 * * * *)
- `cron-notifications.yml` — Cron notifications (schedule, workflow_dispatch; cron 4-59/20 * * * *)
- `database-drift.yml` — Database drift (Advisor + grants/policies) (schedule, workflow_dispatch; cron 37 5 * * *)
- `database.yml` — Isolated site database (pull_request, push)
- `dependency-review.yml` — Dependency review (pull_request)
- `graphify.yml` — Graphify structural map (pull_request, push)
- `inventario-estado-semanal.yml` — Inventário do estado real (semanal) (schedule, workflow_dispatch; cron 23 10 * * 1)
- `monthly-database-review.yml` — Lembrete da revisão mensal do banco (schedule, workflow_dispatch; cron 23 12 1 * *)
- `production-drift.yml` — Production drift detector (schedule, workflow_dispatch; cron 0 7 * * *)
- `quality.yml` — Quality gate (pull_request, push)
- `release-observation.yml` — Observação pós-release (60 min) (workflow_dispatch, workflow_run)
- `release.yml` — Release isolated database then Vercel (workflow_dispatch)
- `secrets-rotation-reminder.yml` — Secrets rotation reminder (schedule, workflow_dispatch; cron 0 9 1 1,4,7,10 *)
- `stale-branches.yml` — Branches e refs órfãs (semanal) (schedule, workflow_dispatch; cron 17 11 * * 1)
- `workflows-lint.yml` — Workflow lint (pull_request)

## Scripts npm
- `maintenance:doctor`: `sh scripts/maintenance/run.sh doctor --root .`
- `maintenance:check`: `sh scripts/maintenance/run.sh check --root . --ref origin/main`
- `maintenance:heal`: `sh scripts/maintenance/run.sh heal --root . --ref origin/main`
- `test:maintenance`: `node --test scripts/maintenance/maintenance.unit.mjs`
- `dev`: `vite`
- `lint`: `eslint .`
- `build`: `tsc -b && vite build && node scripts/stage-app-shell.mjs && node scripts/stage-content.mjs && node scripts/build-knowledge.mjs`
- `check:performance-budget`: `node scripts/check-performance-budget.mjs`
- `smoke:deployment`: `node scripts/smoke-deployment.mjs`
- `assets:social-cards`: `node scripts/generate-social-cards.mjs`
- `assets:social-video`: `node scripts/generate-social-video.mjs`
- `preview`: `vite preview`
- `typecheck`: `tsc -b --pretty false`
- `test`: `vitest run`
- `test:api`: `vitest run --config vitest.node.config.ts --coverage --coverage.reporter=text --coverage.reportsDirectory=coverage/api-node`
- `test:coverage`: `vitest run --coverage`
- `test:watch`: `vitest`
- `test:e2e`: `playwright test --project=desktop-chromium --project=mobile-chromium --project=tablet-chromium --project=mobile-landscape-chromium`
- `test:e2e:cross-browser`: `playwright test --project=desktop-firefox --project=desktop-webkit --workers=1`
- `check`: `npm run lint && npm run typecheck && npm run test:coverage && npm run test:api && npm run agents:instructions:check && npm run test:node && npm run approvals:visual:check && npm run persuasion:check && npm run voz:check && npm run claims:check && npm run content:check && npm run kit:check && npm run contexto:test && npm run build && npm run check:performance-budget && npm run test:e2e`
- `db:migration-names:check`: `node scripts/validate-migration-names.mjs`
- `test:node`: `node scripts/run-node-tests.mjs`
- `test:migration-names`: `node --test tests/validate-migration-names.node.mjs`
- `db:site:error-catalog:check`: `node scripts/validate-error-catalog.mjs`
- `test:error-catalog`: `node --test tests/validate-error-catalog.node.mjs`
- `env:example:check`: `node scripts/validate-env-example.mjs`
- `encoding:check`: `node scripts/validate-encoding.mjs`
- `test:env-example`: `node --test tests/validate-env-example.node.mjs`
- `test:site-api-jwt`: `node --test tests/generate-site-api-jwt.node.mjs`
- `test:timing-safe-secrets`: `node --test tests/timing-safe-secret-comparisons.node.mjs`
- `test:supabase-db-query`: `node --test tests/supabase-db-query.node.mjs`
- `test:ci-health`: `node --test tests/ci-health-metrics.node.mjs`
- `test:release-url`: `node --test tests/normalize-vercel-deployment-url.node.mjs`
- `test:smoke-deployment`: `node --test tests/smoke-deployment.node.mjs`
- `test:stage-app-shell`: `node --test tests/stage-app-shell.node.mjs`
- `test:performance-budget`: `node --test tests/check-performance-budget.node.mjs`
- `test:site-guard`: `node --test tests/validate-site-supabase-target.node.mjs`
- `test:database-docs`: `node --test tests/generate-database-docs.node.mjs`
- `test:soak-queue`: `node --test tests/soak-test-notification-queue.node.mjs`
- `test:shared-selection-sql`: `node --test tests/verify-shared-selection-contract.node.mjs`
- `test:catalog-contract`: `node --test tests/catalog-public-contract.node.mjs`
- `analytics:contract:check`: `node scripts/validate-analytics-contract.mjs`
- `test:analytics-contract`: `node --test tests/validate-analytics-contract.node.mjs`
- `test:orphan-refs`: `node --test tests/orphan-refs.node.mjs`
- `content:orphans`: `node scripts/check-content-orphans.mjs`
- `google:rating`: `node scripts/google-rating.mjs`
- `conteudo:pendencias`: `node scripts/check-content-pr-sla.mjs`
- `refs:orfaos`: `node scripts/check-orphan-refs.mjs`
- `check:catalog-contract`: `node scripts/check-catalog-public-contract.mjs`
- `agents:instructions:check`: `node scripts/validate-agent-instructions.mjs`
- `test:agent-instructions`: `node --test tests/validate-agent-instructions.node.mjs`
- `db:site:generate-site-api-jwt`: `node scripts/generate-site-api-jwt.mjs`
- `db:site:dictionary`: `node scripts/generate-database-dictionary.mjs`
- `db:site:schema-doc`: `node scripts/generate-database-schema-doc.mjs`
- `test:queue-concurrency`: `node --test tests/queue-concurrency.node.mjs`
- `db:site:soak-test`: `node scripts/soak-test-notification-queue.mjs`
- `db:site:guard`: `node scripts/validate-site-supabase-target.mjs`
- `db:site:operator`: `node scripts/site-operator.mjs`
- `db:site:reset`: `SUPABASE_WORKDIR=site-supabase supabase db reset`
- `db:site:dry-run`: `npm run db:site:guard && SUPABASE_WORKDIR=site-supabase npx supabase@2.115.0 db push --dry-run`
- `db:site:test`: `SUPABASE_WORKDIR=site-supabase supabase test db`
- `db:site:lint`: `SUPABASE_WORKDIR=site-supabase supabase db lint --local --level warning --fail-on warning`
- `db:site:types`: `SUPABASE_WORKDIR=site-supabase supabase gen types typescript --local --schema public,site_private > shared/site-database.types.ts`
- `db:site:stop`: `SUPABASE_WORKDIR=site-supabase supabase stop`
- `ledger:check`: `node scripts/validate-closure-ledger.mjs && node --test tests/closure-ledger.node.mjs`
- `ci:docs`: `node scripts/ci/render-workflow-docs.mjs`
- `ci:docs:check`: `node scripts/ci/render-workflow-docs.mjs --check`
- `test:ci-docs`: `node --test tests/render-workflow-docs.node.mjs`
- `graph:doctor`: `node scripts/graphify.mjs doctor`
- `graph:build`: `node scripts/graphify.mjs build`
- `graph:update`: `node scripts/graphify.mjs update`
- `graph:status`: `node scripts/graphify.mjs status`
- `graph:check`: `node scripts/graphify.mjs check`
- `graph:query`: `node scripts/graphify.mjs query`
- `graph:path`: `node scripts/graphify.mjs path`
- `graph:explain`: `node scripts/graphify.mjs explain`
- `graph:impact`: `node scripts/graphify.mjs impact`
- `graph:tree`: `node scripts/graphify.mjs tree`
- `graph:db:query`: `node scripts/graphify.mjs db-query`
- `graph:db:path`: `node scripts/graphify.mjs db-path`
- `graph:db:explain`: `node scripts/graphify.mjs db-explain`
- `graph:db:tree`: `node scripts/graphify.mjs db-tree`
- `graph:benchmark`: `node scripts/graphify.mjs benchmark`
- `graph:compare`: `node scripts/graphify.mjs compare`
- `test:graphify`: `node --test tests/graphify-tools.node.mjs`
- `contexto:ia`: `node scripts/ai-context/gerar.mjs --out docs/contexto/codigo`
- `contexto:ia:test`: `node --test scripts/ai-context/gerar.unit.mjs`
- `contexto:ia:cenarios`: `node scripts/ai-context/cenarios.mjs`
- `contexto:regras`: `python3 scripts/regras_negocio/generate.py --repo . --out docs/contexto/regras --profile regras --schema-snapshot docs/contexto/supabase --index-path docs/contexto/00-INDEX.md --no-pointer && python3 scripts/regras_negocio/indice.py --repo . --out docs/contexto/00-INDEX.md --remote adm01-debug/Promo_Brindes_V1 --fonte "banco real=docs/contexto/supabase" --fonte "código=docs/contexto/codigo" --fonte "regras de negócio=docs/contexto/regras"`
- `contexto:regras:test`: `python3 scripts/regras_negocio/test_generate.py`
- `contexto:banco:test`: `python3 scripts/supabase_snapshot/test_snapshot.py`
- `contexto:test`: `npm run contexto:ia:test && npm run contexto:regras:test && npm run contexto:banco:test`
- `inventario:banco`: `node scripts/inventario/gerar-banco.mjs`
- `inventario:mudou`: `node scripts/inventario/mudou-conteudo.mjs`
- `test:inventario`: `node --test tests/inventario-estado.node.mjs`
- `automation:doctor`: `node scripts/automation.mjs doctor`
- `automation:test`: `node scripts/automation.mjs test`
- `automation:check`: `node scripts/automation.mjs check --ref HEAD`
- `automation:heal`: `node scripts/automation.mjs heal --ref origin/main`
- `automation:nightly`: `node scripts/automation.mjs nightly --ref origin/main`
- `automation:graph`: `node scripts/automation.mjs graph`
- `automation:status`: `node scripts/automation.mjs graph status`
- `automation:install-hooks`: `node scripts/automation.mjs install-hooks`
- `automation:uninstall-hooks`: `node scripts/automation.mjs uninstall-hooks`
- `test:inventario:banco-sql`: `node --test tests/inventario-banco-sql.node.mjs`
- `approvals:visual:check`: `node scripts/validate-visual-approvals.mjs`
- `test:approvals-visual`: `node --test tests/validate-visual-approvals.node.mjs`
- `claims:check`: `node scripts/validate-commercial-claims.mjs`
- `content:check`: `node scripts/validate-product-content.mjs --skip-network && node scripts/build-knowledge.mjs --check`
- `kit:check`: `node scripts/check-kit-ai-catalog.mjs`
- `content:knowledge`: `node scripts/build-knowledge.mjs`
- `test:content`: `node --test tests/validate-product-content.node.mjs`
- `claims:fix-lines`: `node scripts/validate-commercial-claims.mjs --fix-lines`
- `test:claims`: `node --test tests/validate-commercial-claims.node.mjs`
- `persuasion:check`: `node scripts/validate-persuasion-limits.mjs`
- `voz:check`: `node scripts/validate-voice.mjs`
- `test:voz`: `node --test tests/validate-voice.node.mjs`
- `planos:indice`: `node scripts/gerar-indice-etapas.mjs`
- `test:planos-indice`: `node --test tests/planos-indice.node.mjs`
- `metrics:weekly`: `node scripts/metrics/weekly.mjs`
- `test:persuasion`: `node --test tests/validate-persuasion-limits.node.mjs`
- `vitest:node`: `vitest run --config vitest.node.config.ts`
- `test:e2e:cross-firefox`: `playwright test --project=desktop-firefox --workers=1`
- `test:e2e:cross-webkit`: `playwright test --project=desktop-webkit --workers=1`

## Documentos (raiz e docs/)
- `.github/pull_request_template.md` (23 linhas)
- `AGENTS.md` — AGENTS.md — Promo_Brindes_V1 (91 linhas)
- `AUDITORIA.md` — Auditoria técnica: Promo Brindes V1 (1399 linhas)
- `CLAUDE.md` (2 linhas)
- `PENDENCIAS.md` — Pendências de integração — Promo Brindes V1 (30 linhas)
- `PLANO_100.md` — Plano de correções — Promo Brindes V1 (254 linhas)
- `README.md` — Site Promo Brindes (63 linhas)
- `RELATORIO_CI.md` — Relatório de CI — Promo Brindes V1 (140 linhas)
- `THIRD_PARTY_NOTICES.md` — Créditos de terceiros (14 linhas)
- `UX_AUDIT_REPORT.md` — Auditoria total de design, layout e UX (409 linhas)
- `docs/AUDITORIA_5_ESPECIALISTAS_20260922.md` — Auditoria técnica dos cinco especialistas — 22/09/2026 (65 linhas)
- `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md` — Auditoria de funcionalidades planejadas e não executadas — 11/10/2026 (364 linhas)
- `docs/AUDITORIA_PENDENCIAS_ENG_VERIFICACAO_20261117.md` — Verificação das pendências de engenharia — 17/11/2026 (473 linhas)
- `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` — Auditoria planejado × implementado — 20/11/2026 (535 linhas)
- `docs/AUDITORIA_REFS_AUTOSAVE_20261118.md` — Auditoria do namespace `refs/autosave/*` — 18/11/2026 (90 linhas)
- `docs/AUDITORIA_REFS_REMOTAS_20261217.md` — Auditoria de refs remotas — 17/12/2026 (329 linhas)
- `docs/AUDIT_REPORT_20260908.md` — Auditoria técnica consolidada — 08–09/09/2026 (75 linhas)
- `docs/AUTOMACAO_LOCAL.md` — Automação local — Promo_Brindes_V1 (160 linhas)
- `docs/CONTRATOS_API.md` — Contratos da API do site — versões e envelope de erro (180 linhas)
- `docs/CUSTOMER_PORTAL_IMPLEMENTATION_20260909.md` — Área do Cliente — implementação e critérios de aceite (92 linhas)
- `docs/DATABASE_DICTIONARY.md` — Dicionário de dados — site_private (Etapa 35) (713 linhas)
- `docs/DATABASE_FUNCTION_CONTRACTS.md` — Contratos das funções do banco do site (Etapas 22 e 23) (379 linhas)
- `docs/DATABASE_INVENTORY_PRINCIPAL.md` — Inventário de tabelas — banco principal (`doufsxqlfjyuvxuezpln`) (415 linhas)
- `docs/DATABASE_PUBLIC_CONTRACT.md` — Contrato público de dados do Site Promo Brindes (89 linhas)
- `docs/DATABASE_SCHEMA.md` — Diagrama entidade-relacionamento — site_private (Etapa 48) (77 linhas)
- `docs/EXECUCAO_COMPLEMENTAR_20260922.md` — Execução complementar e correção das evidências — 22/09/2026 (50 linhas)
- `docs/EXECUCAO_CORRECOES_20260912.md` — Execução das correções prioritárias — 12/09/2026 (68 linhas)
- `docs/EXECUCAO_FECHAMENTO_TECNICO_20260922.md` — Fechamento das lacunas técnicas priorizadas — 22/09/2026 (54 linhas)
- `docs/EXECUCAO_LOTE_FAVORITOS_20260924.md` — Execução — lote de favoritos — 24/09/2026 (60 linhas)
- `docs/EXECUCAO_PLANO_FECHAMENTO_20261001.md` — Execução controlada do plano de fechamento — 01/10/2026 (81 linhas)
- `docs/EXECUCAO_UX_20260910.md` — Execução UX — 10 de setembro de 2026 (55 linhas)
- `docs/EXECUCAO_VALIDACOES_UX_EDITORIAL_20260922.md` — Fechamento de navegação, impressão e governança editorial — 22/09/2026 (48 linhas)
- `docs/FREESHOP_BENCHMARK_20260909.md` — Benchmark estratégico — Free Shop × Promo Brindes (322 linhas)
- `docs/GEN_Z_RESEARCH.md` — Pesquisa de audiência — Geração Z no marketing B2B (180 linhas)
- `docs/GOVERNANCA_FECHAMENTO.md` — Governança do fechamento técnico (48 linhas)
- `docs/GRAPHIFY.md` — Graphify no Promo Brindes (102 linhas)
- `docs/GRAPHIFY_09105_EVALUATION_20261117.md` — Avaliação isolada do Graphify 0.9.105 — 17/11/2026 (44 linhas)
- `docs/GRAPHIFY_0968_EVALUATION_20261005.md` — Avaliação isolada do Graphify 0.9.68 (65 linhas)
- `docs/GRAPHIFY_0994_EVALUATION_20261027.md` — Avaliação isolada do Graphify 0.9.94 — 27/10/2026 (21 linhas)
- `docs/GRAPHIFY_IMPLEMENTATION_20260911.md` — Execução da integração Graphify — 11/09/2026 (32 linhas)
- `docs/GUIA_DE_VOZ.md` — Guia de voz da Promo Brindes (92 linhas)
- `docs/INDICE_EXECUCAO_PLANOS_20261122.md` — Índice de execução dos planos de 22/11/2026 (668 linhas)
- `docs/LUKKA_BENCHMARK_PLANO_50_ETAPAS_20260909.md` — Promo Brindes: análise da Lukka e plano de melhorias em 50 etapas (335 linhas)
- `docs/MATRIZ_INDEX.md` — Índice de planos e aceites (79 linhas)
- `docs/MATRIZ_RISCO_CAMADA_TESTE.md` — Matriz risco → camada de teste — 18/11/2026, revista em 01/12/2026 (65 linhas)
- `docs/METRICAS_FUNIL.md` — Métricas do funil — dicionário dos indicadores (51 linhas)
- `docs/PLANO_CARNEGIE_UX_100_ETAPAS_20261005.md` — Plano em 100 etapas para aplicar os princípios de Carnegie à experiência da Promo Brindes (832 linhas)
- `docs/PLANO_CORRECOES_190_ETAPAS_20261122.md` — Plano de correções e melhorias em 190 etapas — Promo Brindes V1 (1355 linhas)
- `docs/PLANO_CORRECOES_50_ETAPAS_20260913.md` — Plano de melhorias e correções — 50 etapas — 13/09/2026 (770 linhas)
- `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260916.md` — Plano de correções e melhorias — 50 etapas (banco de dados, integração e governança) (1522 linhas)
- `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260917.md` — Plano de correções e melhorias — 50 etapas (fase seguinte) (1292 linhas)
- `docs/PLANO_CORRECOES_MELHORIAS_50_ETAPAS_20260924.md` — Plano de melhorias e correções — 50 etapas — 24/09/2026 (505 linhas)
- `docs/PLANO_FECHAMENTO_100_ETAPAS_20261001.md` — Plano de fechamento da implantação em 100 etapas (981 linhas)
- `docs/PLANO_FEED_GENZ_300_ETAPAS_20261202.md` — Plano em 300 etapas — Feed mobile, Carnegie e brinde com vida (Promo Brindes V1) (16 linhas)
- `docs/PLANO_GRAPHIFY_50_ETAPAS_20260911.md` — Plano de integração Graphify — Promo_Brindes_V1 (286 linhas)
- `docs/PLANO_MELHORIAS_CORRECOES_50_ETAPAS_20260923.md` — Plano de melhorias e correções — 50 etapas — 23/09/2026 (604 linhas)
- `docs/PLANO_UX_100_ETAPAS_20260909.md` — Promo Brindes — plano de evolução da experiência em 100 etapas (757 linhas)
- `docs/PLANO_UX_NAVEGACAO_200_ETAPAS_20261122.md` — Plano de navegação e fluidez em 200 etapas — Promo Brindes V1 (1684 linhas)
- `docs/PLANO_WORKFLOWS_100_ETAPAS_20260927.md` — Plano de correções e melhorias — GitHub Actions (100 etapas) (505 linhas)
- `docs/PROVA_E140_MAIN.md` — Prova E140 sobre a main 1b3f572f92eee76093940d1d0c4fc70a504ab8a5 (76 linhas)
- `docs/REACT_BITS_MOTION_AUDIT.md` — Auditoria de movimento — React Bits para Promo Brindes (97 linhas)
- `docs/RELATORIO_EXPERIENCIA_MARKETING_GEN_Z_20260909.md` — Promo Brindes — experiência de uma pessoa de marketing (514 linhas)
- `docs/RELATORIO_SOAK_TEST_FILA_20260916.md` — Relatório do soak test da fila de notificações (Etapa 38) (46 linhas)
- `docs/REVISAO_50_ETAPAS_20260928.md` — Revisão das 50 etapas de 24/09 — posição em 28/09/2026 (116 linhas)
- `docs/REVISAO_FECHAMENTO_PLANOS_20260912.md` — Revisão de fechamento dos planos — 12/09/2026 (231 linhas)
- `docs/REVISAO_IMPLEMENTACAO_ATUAL_20260911.md` — Revisão de completude — estado atual do Promo Brindes (286 linhas)
- `docs/REVISAO_IMPLEMENTACAO_ATUAL_20260912.md` — Revisão de implementação — Promo Brindes — 12/09/2026 (264 linhas)
- `docs/REVISAO_INDEPENDENTE_PLANOS_20260922.md` — Revisão independente dos planos — 22/09/2026 (542 linhas)
- `docs/REVISAO_INTEGRAL_PLANOS_20260911.md` — Revisão integral de implementação — Promo Brindes (566 linhas)
- `docs/REVISAO_PLANOS_20260923.md` — Revisão dos planos — Promo Brindes — 23/09/2026 (233 linhas)
- `docs/REVISAO_PLANOS_20260923_ANEXO_PRODUTO.md` — Anexo — revisão das 230 referências de produto (269 linhas)
- `docs/REVISAO_PLANOS_20260923_ANEXO_TECNICO.md` — Anexo — revisão das 150 referências dos planos técnicos (185 linhas)
- `docs/REVISAO_PLANOS_20260924.md` — Revisão dos planos — 24/09/2026 (215 linhas)
- `docs/REVISAO_PLANOS_20260928.md` — Revisão dos planos — 28/09/2026 (236 linhas)
- `docs/REVISAO_POS_MIGRATIONS_20260912.md` — Revisão dos planos — após reconciliação das migrations (290 linhas)
- `docs/REVISAO_POS_PUBLICACAO_PLANOS_20260922.md` — Revisão dos planos após publicação — 22/09/2026 (241 linhas)
- `docs/REVISAO_PRODUTO_230_20260928.md` — Rastreabilidade das 230 referências de produto — revisão 28/09/2026 (241 linhas)
- `docs/REVISAO_WORKFLOWS_100_20260928.md` — Revisão das 100 etapas de workflows — 28/09/2026 (111 linhas)
- `docs/RUNBOOK_AUTH_EMAIL_REAL.md` — Runbook — login da Área do Cliente com e-mail real (51 linhas)
- `docs/RUNBOOK_BANCO_PRINCIPAL.md` — Runbook — banco principal (`doufsxqlfjyuvxuezpln`) (99 linhas)
- `docs/RUNBOOK_FEED_E_ESTUDIO.md` — Runbook — feed, conteúdo e estúdio (Z-299) (199 linhas)
- `docs/RUNBOOK_INCIDENTES.md` — Runbooks de incidente (Etapa 49) (226 linhas)
- `docs/RUNBOOK_PEDIDO_TITULAR.md` — Runbook — pedido de apagamento do titular (LGPD art. 18, Etapa 32) (160 linhas)
- `docs/RUNBOOK_PREVIEW_ISOLADO.md` — Preview isolado do Site Promo Brindes (19 linhas)
- `docs/RUNBOOK_RECONCILIACAO_LEDGER.md` — Runbook — reconciliação do ledger de migrations (Etapa 1 / Etapa 49) (70 linhas)
- `docs/RUNBOOK_RELEASE.md` — Runbook — release banco isolado → aplicação → smoke (58 linhas)
- `docs/RUNBOOK_RESTORE_SITE.md` — Ensaio de recuperação — banco isolado do Site Promo Brindes (20 linhas)
- `docs/RUNBOOK_REVISAO_MENSAL_BANCO.md` — Runbook — revisão mensal do banco do site (Etapa 18) (163 linhas)
- `docs/RUNBOOK_ROTACAO_SEGREDOS.md` — Runbook — rotação de segredos (Etapa 29) (96 linhas)
- `docs/RUNBOOK_SITE_API_CUTOVER.md` — Runbook — cutover para a role `site_api` (Etapa 25) (101 linhas)
- `docs/RUNBOOK_VERIFICACAO_DB.md` — Runbook — verificação em 5 comandos do banco isolado do site (Etapa 6) (129 linhas)
- `docs/SITE_SUPABASE_IMPLEMENTATION_REPORT_20260908.md` — Relatório de implementação — Supabase exclusivo do site (67 linhas)
- `docs/SITE_SUPABASE_SETUP.md` — Supabase exclusivo do Site Promo Brindes (124 linhas)
- `docs/UX_STRATEGY.md` — Estratégia de experiência — Site Promo Brindes (154 linhas)
- `docs/auditoria-branches-261231.md` — Auditoria de branches remotas e PRs abertas — 31/12/2026 (78 linhas)
- `docs/prod-readiness.md` — Prod Readiness — Promo_Brindes_V1 (96 linhas)
- subpastas de docs/: docs/audits (78), docs/plano-z (13), docs/decisoes (11), docs/agentes (9), docs/contexto (6), docs/conteudo (5), docs/auditoria-design (4), docs/pendencias (4), docs/homologacao (3), docs/voz (3), docs/execucao (2), docs/inventario-afirmacoes (2), docs/aprovacoes-visuais (1), docs/arquivo (1), docs/atendimento (1), docs/ci (1), docs/garimpo (1), docs/metricas (1), docs/volta (1)


## Últimos commits
- 2027-01-01 `a3585ab` fix(erros): o erro do visitante volta a chegar com classe, motivo e versao (#921)
- 2027-01-01 `1b3f572` docs(e490): confere 226 etapas citadas pelo codigo e publica lista unica das 64 restantes (#926)
- 2027-01-01 `3cfe59b` docs(e490): lista nominal das 300 etapas do plano Z, com contador e veredito (#923)
- 2027-01-01 `69cd3b3` fix(comercial): fechar o pedido avisa o cliente com o resumo do atendimento (E262) (#915)
- 2027-01-01 `6ab92bb` fix(z-196): a revista sabe pelo banco se o link nasceu com a conta (#920)
- 2026-12-31 `83237e6` chore(docs): registra Z-217 e Z-218 adiadas por decisao do coordenador em 31/12 (mural 11118) (#919)
- 2026-12-31 `1a9cae5` fix(feed): so promete personalizacao quando o produto permite (PF-19) (#918)
- 2026-12-31 `8a45e94` fix(conteudo): curado sem ficha barra o validador em qualquer pasta (Z-163) (#916)
- 2026-12-31 `a4bd831` fix: vigia do comercial avisa toda retirada, registra o aviso e não tira permissão do vendedor (#899)
- 2026-12-31 `e498f1f` chore: registra a aprovação visual do preço e conclui Z-156 e Z-157 (#912)
- 2026-12-31 `f6afbdc` fix(docs): contrato de erro do desfecho aponta a funcao que existe no banco (#914)
- 2026-12-31 `84cd82e` fix: cadastro livre fechado de verdade na Area do Cliente (recupera a #908) (#913)
- 2026-12-31 `89478ec` feat: preço no card e na carta fica legível e a revista ganha a soma estimada (#909)
- 2026-12-31 `fe21bb8` chore: registra a aprovação visual dos cinco elementos da #904 (#906)
- 2026-12-31 `6e8b749` docs(garimpo): a rodada de 31/12 fecha com a 904 dentro e a 899 como a unica aberta (#907)

## Arquivos deste diretório
- `docs/contexto/codigo/rotas.json`
- `docs/contexto/codigo/modulos.json`
- `docs/contexto/codigo/componentes.json`
- `docs/contexto/codigo/hooks.json`
- `docs/contexto/codigo/edge-functions.json`
- `docs/contexto/codigo/banco.json`
- `docs/contexto/codigo/ferramentas.json`
- `docs/contexto/codigo/scripts.json`
- `docs/contexto/codigo/testes.json`
- `docs/contexto/codigo/logica.json`
- `docs/contexto/codigo/grafo.json`
- `docs/contexto/codigo/grafo-arestas.json`
- `docs/contexto/codigo/convencoes.json`
- `docs/contexto/codigo/grafo-graphify.json`
- `docs/contexto/codigo/baseline.json`
- `docs/contexto/codigo/manifest.json` (commit, data, hashes, erros — único arquivo com data/hora)
