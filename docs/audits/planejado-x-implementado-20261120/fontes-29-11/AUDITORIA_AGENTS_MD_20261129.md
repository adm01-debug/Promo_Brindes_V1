# Auditoria "planejado × implementado" do AGENTS.md — 29/11/2026

Objeto: `AGENTS.md` (78 linhas, lido integralmente), não os runbooks/auditorias anteriores. Repositório
`adm01-debug/Promo_Brindes_V1`, HEAD auditado `3a436b1` (origin/main, 28/11/2026). Rótulos e regras de
evidência conforme `BRIEF2.md` da sessão de reverificação. `ref_anterior` aponta para
`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` quando o item já constava lá — citado como
referência, não como prova; toda linha abaixo foi conferida de novo no código/API de hoje.

Esta auditoria foi gerada por um agente de IA em sessão somente-leitura separada (sem edição de código)
e commitada aqui a pedido do dono.

## Como ler

- **IMPLEMENTADO**: caminho ponta a ponta confirmado com arquivo:linha ou chamada de API hoje.
- **DIVERGÊNCIA**: o documento (`AGENTS.md` ou o doc de detalhe que ele manda ler) afirma o que o código/config não faz.
- **PARCIAL**: existe, mas incompleto ou com lacuna específica.
- **NÃO VERIFICADO**: sem acesso de leitura ao sistema remoto citado (Vercel, por exemplo).
- **—**: regra de comportamento do agente, não é um artefato de código verificável por grep/diff.

## Governança e postura (comportamento do agente — não verificável em código)

| Item | Estado | Observação |
|---|---|---|
| "Execução ponta a ponta via MCP (GitHub, Supabase, Vercel)" | NÃO VERIFICADO (Vercel) | Nesta sessão existem MCPs de GitHub (`GITHUB - MCP - FOREVER`) e de Supabase (produtos/clientes/Zapp). Nenhum MCP de Vercel foi oferecido a esta sessão; não há como confirmar se existe fora dela. |
| "Decida como dev sênior…", "Verdade acima de validação…", "Diff mínimo…", "`APROVADO` = execute…", "Uma tarefa por vez…" | — | Regras de comportamento do agente, não têm artefato de código para verificar. |
| Segredos só em env/secret do serviço; nunca em `VITE_*` | IMPLEMENTADO | `.env.example` não tem nenhuma variável `VITE_*SECRET*`/`*SERVICE_ROLE*` (busca negativa, 0 ocorrências); segredos de servidor (`SITE_SUPABASE_SECRET_KEY`, `CRON_SECRET`, etc.) estão fora do prefixo `VITE_`. |

## Fluxo Git — `.github/`

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| Branch nunca em `main`; nomenclatura `claude/<tipo>-<slug>-<AAMMDD-HHMM>` | IMPLEMENTADO | PRs abertas hoje usam exatamente o padrão: `claude/feat-ca27-30-32-261129-0025` (PR #260), `claude/feat-pf01-alerta-ajuste-261128-1320` (PR #259) — API GitHub, 29/11. | — |
| Commits curtos PT-BR com prefixo (`fix:`/`feat:`/`docs:`/`chore:`/`infra:`) | IMPLEMENTADO | `git log --oneline -5`: `3a436b1 docs: …`, `87bf876 fix(smoke): …`, `ca4937e feat: …`, `b68f5cc perf: …`, `05855d6 feat: …`. | — |
| PR sempre, com corpo causa/verificação | IMPLEMENTADO | PR #259 e #260 (API GitHub) têm corpo com "Causa", "O que muda" e "Verificação" detalhada. | — |
| Regra 8 — não mergear sozinho DDL/migration em produção | IMPLEMENTADO | PR #259 (migration em `site-supabase/supabase/migrations`) termina com "## Regra 8 — Migration de DDL no banco isolado do site. **Não mergear sem aval do dono.**" e está `state: open` hoje (API GitHub). | — |
| Checks obrigatórios: `validate`, `cross-browser` (quality.yml), `Migrations and pgTAP` (database.yml), `Build structural Graphify map` (graphify.yml) | IMPLEMENTADO | `github_get_branch_protection(main)`: `required_status_checks.contexts = ["Build structural Graphify map","Migrations and pgTAP","validate","cross-browser"]`, `strict: true`. Nomes dos jobs confirmados em `.github/workflows/quality.yml:20,147`, `database.yml:20-21`, `graphify.yml:20-21`. | — |
| CODEOWNERS pede review de `@adm01-debug`, mas merge não exige aprovação | IMPLEMENTADO | `.github/CODEOWNERS:3` = `* @adm01-debug`; `github_get_branch_protection(main).required_pull_request_reviews.required_approving_review_count = 0`, `require_code_owner_reviews: false`. | NOVO-WF-05 |
| `strict` e conversa de review aberta bloqueiam o merge | IMPLEMENTADO | Mesma chamada: `required_status_checks.strict: true`; `required_conversation_resolution.enabled: true`. | — |
| Squash-merge e apaga a branch ao mergear PR própria pronta | IMPLEMENTADO | `github_get_repo`: `allow_squash_merge: true`, `delete_branch_on_merge: true`. | — |
| Permissões de Actions: `allowed_actions: all` + `sha_pinning_required: true`, nunca `local_only`/`selected` | IMPLEMENTADO | `github_get_actions_permissions`: `{"enabled":true,"allowed_actions":"all","sha_pinning_required":true}` hoje. O incidente de 14–16/11 citado no próprio `AGENTS.md` (`selected` travando os 4 checks) já havia sido corrigido em 20/11 10:36 UTC e permanece corrigido. | PF-67 |
| Escrita no GitHub só via MCP `GITHUB - MCP - FOREVER` (padrão dá 403) | NÃO VERIFICADO (parcial) | O MCP citado existe e funciona para leitura (usado nesta auditoria). O comportamento de 403 do MCP padrão em escrita não foi testado porque exigiria uma escrita deliberadamente fora do canal autorizado, fora do escopo desta tarefa. |

## Banco — canônico e isolado

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| Catálogo canônico `doufsxqlfjyuvxuezpln`, somente leitura via `v_site_products_public`/`v_products_public` | IMPLEMENTADO | `mcp__SUPABASE_-_GESTÃO_DE_PRODUTOS__get_project_url` → `https://doufsxqlfjyuvxuezpln.supabase.co` hoje. Views consumidas em `src/lib/catalog.ts:52-53`, `api/_lib/catalogValidation.ts:80`, `api/_lib/publicProductPage.ts:52-96`, `api/sitemap.ts:64-148`. | — |
| Supabase isolado `xlzmclcjdncjfdrjxclt`; migrations em `site-supabase/supabase/migrations`; pgTAP em `site-supabase/supabase/tests/database` | IMPLEMENTADO | `.env.example:27,42`; `src/lib/siteSupabaseConfig.ts:1`; `api/_lib/siteDatabase.ts:6`; 39+ migrations e dezenas de `*.test.sql` presentes nas pastas citadas hoje. | — |
| `npm run db:site:guard` bloqueia o ref canônico | IMPLEMENTADO | `scripts/validate-site-supabase-target.mjs:3,15,31`: compara contra `CANONICAL_CATALOG_PROJECT = 'doufsxqlfjyuvxuezpln'` e sai com `process.exit(1)` se o ref apontar para ele. | — |
| `db:site:dry-run` = guard + `supabase db push --dry-run` | IMPLEMENTADO | `package.json`: `"db:site:dry-run": "npm run db:site:guard && SUPABASE_WORKDIR=site-supabase npx supabase@latest db push --dry-run"`. | — |
| Migration DDL/CI aplicada só via `release.yml` no merge em `main`, exige ledger remoto idêntico | IMPLEMENTADO | `.github/workflows/release.yml`: etapa "Apply versioned migrations…" + "Wait for the isolated Supabase migration ledger" compara `expected-migration-versions.txt` com `supabase_migrations.schema_migrations` via API Supabase, falha o job em diferença. | — |
| Migration `YYYYMMDDHHMMSS_descricao.sql`, aditiva | IMPLEMENTADO | 39+ arquivos listados em `site-supabase/supabase/migrations/` seguem o padrão; guard dedicado `scripts/validate-migration-names.mjs` + `npm run test:migration-names`. | — |
| `docs/GOVERNANCA_FECHAMENTO.md` + `npm run ledger:check` | IMPLEMENTADO | Script existe: `"ledger:check": "node scripts/validate-closure-ledger.mjs && node --test tests/closure-ledger.node.mjs"`; doc presente em `docs/`. | — |
| Preview usa projeto Supabase próprio | IMPLEMENTADO | `.env.example:44` documenta `SITE_PREVIEW_SUPABASE_PROJECT_REF`. | — |

## Serviços — Vercel, GitHub/CI, notificações

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| Deploy Git da Vercel desligado; merge em `main` = produção via `release.yml` | IMPLEMENTADO | `vercel.json`: `"git": {"deploymentEnabled": false}`; `release.yml` tem job "Build and deploy to Vercel production" com build do SHA, promoção condicionada a smoke e "Roll back when post-promotion validation fails". | — |
| Produção `https://promo-brindes-v1.vercel.app` | IMPLEMENTADO (config) / NÃO VERIFICADO (live) | `github_get_repo.homepage = "https://promo-brindes-v1.vercel.app"`; CSP em `vercel.json` referencia o mesmo domínio. Não há MCP Vercel nem acesso HTTP de confirmação nesta sessão para validar que a URL responde 200 agora. | — |
| Notificação: outbox `notification_deliveries` no banco isolado, consumida por `api/notifications.ts`, cron Vercel 15 min | IMPLEMENTADO | `api/notifications.ts:720` chama RPC `claim_site_notification_deliveries`; `vercel.json` cron `"*/15 * * * *"` para `/api/notifications`; `BATCH_SIZE=10`, `OVERALL_TIME_BUDGET_MS=25_000`, `QUEUE_HEALTH_TIMEOUT_MS=3_000` em `api/notifications.ts:9,18,22` somam ≤ `maxDuration: 30` de `vercel.json`. | — |
| Provedores Resend e WhatsApp Cloud API, assinatura verificada em `api/_lib/webhookSignature.ts` | IMPLEMENTADO | `api/_lib/webhookSignature.ts:29` (`verifySvixSignature`, usada por Resend) e `:71` (`verifyMetaSignature`, usada pela WhatsApp Cloud API); importadas em `api/notification-events-resend.ts:13` e `api/notification-events-whatsapp.ts:9`. | — |
| Fila/limite de 5 tentativas antes de `exhausted`, definido no banco | IMPLEMENTADO | `site_private.notification_policy()` em `20260916110000_add_notification_queue_policy_lease_and_backoff.sql`; estado `exhausted` setado em função de fila que usa a política centralizada. | — |
| Contexto a cada **10 min** (branch `contexto`) | **DIVERGÊNCIA** | `AGENTS.md:15` e `:74` repetem "regerado a cada 10 min"/"contexto.yml, 10 min". `.github/workflows/contexto.yml:49`: `cron: '7 * * * *'` — roda **uma vez por hora** (minuto 7), não a cada 10 min. Mesma divergência já registrada em 20/11 e ainda não corrigida em `AGENTS.md` nem em `docs/agentes/contexto-agentes.md:21,38`. | NOVO-DOC-01 |
| PR semanal `automation/inventario-estado` | IMPLEMENTADO | `.github/workflows/inventario-estado-semanal.yml`: `cron: '23 10 * * 1'` (segunda, semanal) e cria/atualiza PR na branch `automation/inventario-estado`. | — |

## Crons da Vercel (doc de detalhe citado pelo `AGENTS.md`)

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| `docs/agentes/vercel-deploy.md` lista os crons da Vercel | **DIVERGÊNCIA** | `AGENTS.md` manda ler esse arquivo "ao mexer em env var, domínio ou cron". O arquivo (linha 12) lista só 2 crons: `/api/retention` e `/api/notifications`. `vercel.json` hoje tem **4**: os dois citados + `/api/commercial-alerts` (`*/5 * * * *`) e `/api/cron-watchdog` (`*/30 * * * *`), ambos adicionados pelas PRs #253–#255 da leva 46 commits. Documento não foi atualizado — já havia 3 reais quando a auditoria de 20/11 flagrou "2 crons" (NOVO-DOC-02); hoje a lacuna aumentou para 2 crons não documentados. | NOVO-DOC-02 |

## Stack, repositório e pastas

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| Repo `adm01-debug/Promo_Brindes_V1`; produção B2B sem preço/pedido | IMPLEMENTADO | `github_get_repo.full_name = "adm01-debug/Promo_Brindes_V1"`; `README.md:11` e `docs/agentes/regras-dominio.md:7-8` confirmam "não exibe preço, não cobra, não cria pedido". | — |
| React 19 + Vite + TypeScript, `supabase-js` | IMPLEMENTADO | `package.json`: `"react": "^19.3.1"`, `"vite": "^8.3.8"`, `"typescript": "^6.0.3"`, `"@supabase/supabase-js": "^2.119.2"`. | — |
| Backend = funções serverless Vercel em `api/*.ts`, sem Supabase Edge Functions | IMPLEMENTADO | `api/` tem 16 arquivos `*.ts` (`health.ts`, `notifications.ts`, `commercial-alerts.ts`, `cron-watchdog.ts`, etc.); `site-supabase/supabase/` só tem `migrations/` e `tests/`, sem pasta `functions/`. | — |
| Node 24.15.0 / npm 11.17.0 | IMPLEMENTADO | `.nvmrc` = `24.15.0`; `package.json`: `"engines": {"node": ">=24.15.0 <25"}`, `"packageManager": "npm@11.17.0"`. | — |
| Vitest, Playwright | IMPLEMENTADO | `package.json`: `"vitest": "^5.0.1"`, `"@playwright/test": "^1.65.1"`; scripts `test`, `test:e2e`, `test:e2e:cross-browser`. | — |
| Pastas `src/`, `api/`, `shared/`, `site-supabase/`, `scripts/`, `tests/`, `e2e/`; `vercel.json`; `.env.example`; `docs/RUNBOOK_*`, `docs/DATABASE_*`; `graphify-out/` ignorado | IMPLEMENTADO | Todas as pastas e arquivos existem na raiz hoje; `.gitignore:13` = `graphify-out/`. | — |
| `npm run dev`/`lint`/`typecheck`/`test`/`test:e2e`/`build`/`check` existem e `check` é o gate completo (igual ao check `validate`) | IMPLEMENTADO | `package.json` define todos; `"check"` encadeia lint, typecheck, test, todos os `validate-*`/`test:*` de agente, inventário, contexto, build, budget e e2e — mesmo gate citado em `quality.yml:88` ("Run npm run check"). | — |
| `.claude/skills/promo-brindes-v1/SKILL.md` idêntico a `.agents/skills/promo-brindes-v1/SKILL.md` | IMPLEMENTADO | `diff` entre os dois arquivos: 0 diferenças. | — |
| Hooks de sessão `.claude/settings.json` + `.claude/hooks/session-start.sh`; baseline do Codex em `.codex/` | IMPLEMENTADO | Os três caminhos existem; `session-start.sh` instala Graphify fixado só com `CLAUDE_CODE_REMOTE=true`, nunca derruba a sessão (linhas 10-12). | — |

## Grafo de código (Graphify)

| Item | Estado | Evidência | ref_anterior |
|---|---|---|---|
| `npm run graph:status`/`graph:query`/`graph:db:query`/`graph:update` existem; nunca `graphify update .` | IMPLEMENTADO | Todos os scripts presentes em `package.json` (`graph:status`, `graph:query`, `graph:db:query`, `graph:update`, mais `graph:build`, `graph:check`, `graph:impact`, `graph:benchmark`, `graph:compare` etc.). | — |
| `docs/agentes/graphify-regras-agentes.md` existe; versão fixada do CLI documentada em `mapa-repo.md` | IMPLEMENTADO | Arquivo presente; `docs/agentes/mapa-repo.md:58` menciona `graphifyVersion` de `.graphify.project.json`, que hoje vale `"0.9.105"` — `npm run graph:doctor` falha se o binário divergir (mesma linha). | — |

## Itens com busca negativa (3+ termos tentados, nada encontrado que contradiga o `AGENTS.md`)

- "Vercel MCP" / "vercel mcp" / tool `mcp__vercel*`: não há MCP de Vercel na lista de ferramentas desta sessão (ver NÃO VERIFICADO acima).
- Secret em `VITE_*`: buscado `VITE_.*SECRET`, `VITE_.*SERVICE_ROLE`, `VITE_.*KEY` com conteúdo de segredo em `.env.example` — 0 ocorrências de segredo de servidor sob `VITE_`.
- Pasta de Supabase Edge Functions: buscado `supabase/functions`, `*function*` e `*functions*` dentro de `site-supabase/` — só um arquivo de teste pgTAP (`function_catalog_hygiene.test.sql`), nenhuma pasta de Edge Function.

## Divergências encontradas (resumo)

1. **Cron do `contexto.yml`**: `AGENTS.md:15,74` e `docs/agentes/contexto-agentes.md:21,38` dizem "a cada 10 min"; o workflow roda uma vez por hora (`cron: '7 * * * *'`). Persiste desde a auditoria de 20/11 (`NOVO-DOC-01`).
2. **Crons documentados da Vercel**: `docs/agentes/vercel-deploy.md:12` lista 2 crons; `vercel.json` tem 4 hoje (`/api/retention`, `/api/notifications`, `/api/commercial-alerts`, `/api/cron-watchdog`). A lacuna cresceu desde `NOVO-DOC-02` (que já apontava 3 reais contra 2 documentados).

## Não verificado (e por quê)

- Estado ao vivo de `https://promo-brindes-v1.vercel.app` (200 OK, SHA ativo): sem MCP de Vercel nem chamada HTTP de confirmação nesta sessão.
- Comportamento de 403 do MCP de GitHub padrão em escrita: exigiria tentar uma escrita fora do canal autorizado, fora do escopo desta auditoria.
- Projeto Vercel exato `juca1/promo-brindes-v1`: coerente com o alias citado em `docs/agentes/vercel-deploy.md:9` (`promo-brindes-v1-git-main-juca1.vercel.app`), mas não confirmado via API da Vercel (sem acesso nesta sessão).
