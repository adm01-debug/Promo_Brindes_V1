# Auditoria — Feature flags e variáveis de ambiente (29/11/2026)

> Reverificação "planejado × implementado" no `main`, modalidade **feature flags e variáveis de ambiente**.
> Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (origin/main, 28/11/2026). Base da auditoria anterior: `a9dab6d` (20/11),
> ver `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`. Esta auditoria releu o código — o documento de 20/11 não foi tratado como prova.

## Método

- `grep` de `import.meta.env.VITE_*` e `process.env.*` em `src/`, `api/`, `shared/`, `scripts/`, `.github/workflows`, `vercel.json`, excluindo fixtures de teste (`scripts/ai-context/cenarios.mjs`, `scripts/ai-context/gerar.unit.mjs`, `scripts/maintenance/maintenance.unit.mjs`, `tests/`).
- Cruzamento com `.env.example` e `src/vite-env.d.ts`.
- `node scripts/validate-env-example.mjs` (guard existente) executado nesta sessão.
- Snapshot do banco isolado: `git show origin/contexto:docs/contexto/supabase/migrations.md`.
- Secrets e variáveis reais do GitHub via MCP `GITHUB - MCP - FOREVER` (`github_list_actions_secrets`, `github_list_actions_variables`, `github_list_environments`, `github_list_environment_secrets`, `github_list_pull_requests`).
- Vercel (valores reais de env em produção) **não verificável** nesta sessão — sem MCP de gestão da Vercel.

## Achados

### 1. `VITE_CONTACT_WHATSAPP` não está tipada em `src/vite-env.d.ts`
- **Estado:** DIVERGÊNCIA
- **Evidência:** declarada em `.env.example:23`, lida em `src/lib/whatsappContact.ts:11`; ausente das 14 chaves de `ImportMetaEnv` em `src/vite-env.d.ts:3-17`. Não quebra o typecheck porque `node_modules/vite/types/importMeta.d.ts:14` declara `ImportMetaEnv extends Record<string, any>` quando `ViteTypeOptions.strictImportMetaEnv` não está definido — qualquer chave não listada ainda compila.
- **Falta:** adicionar `readonly VITE_CONTACT_WHATSAPP?: string;` à interface.
- **Quem:** ENG

### 2. Nenhum guard de CI cobre as `VITE_*` de `src/` contra `.env.example`
- **Estado:** PARCIAL
- **Evidência:** `scripts/validate-env-example.mjs:16` limita o escopo a `API_DIR = path.join(ROOT, 'api')`; `npm run env:example:check` / `test:env-example` só varrem `api/`. Não há script equivalente para `src/`. É por isso que o achado 1 não foi pego antes.
- **Falta:** estender o guard (ou criar um segundo) para `src/**/*.ts(x)` e para a lista de chaves de `src/vite-env.d.ts`.
- **Quem:** ENG

### 3. Secrets do GitHub Actions sem consumidor: `E2E_PADRAO_EMAIL`, `E2E_PADRAO_PASSWORD`
- **Estado:** NÃO INICIADO
- **Evidência:** `github_list_actions_secrets` retorna os dois (criados 11/11/2026); `grep -rn "E2E_PADRAO"` em `.github/workflows/`, `e2e/`, `tests/` não encontra nenhuma ocorrência; os 6 specs de `e2e/` (`briefing-upload`, `concurrency`, `favorites`, `journey`, `product-detail`, `smoke`) não leem `process.env` em nenhum ponto.
- **Falta:** decisão do dono — criar o teste de login que os consumiria, ou remover os secrets.
- **Quem:** ENG (ou DONO para decidir remoção)

### 4. Secret `RESEND_API_KEY` cadastrado no GitHub Actions sem uso em nenhum workflow
- **Estado:** DIVERGÊNCIA
- **Evidência:** `grep "RESEND_API_KEY" .github/workflows/*.yml` não retorna nada; o único uso real é em runtime da Vercel — `api/notifications.ts:295,391` e `api/_lib/commercialTeamAlerts.ts:30,215`.
- **Falta:** nada no código; confirmar com o dono se é resquício no GitHub ou se há plano de uso em CI.
- **Quem:** ENG-REGRA8 (é secret do GitHub)

### 5. GitHub Actions variables `VERCEL_PROJECT_ID`/`VERCEL_SCOPE` existem mas são ignoradas — `release.yml` usa os mesmos valores hardcoded
- **Estado:** DIVERGÊNCIA
- **Evidência:** `github_list_actions_variables` retorna `VERCEL_PROJECT_ID=prj_LVKX7uhs1VhTjDDznD7KinvjgHXU` e `VERCEL_SCOPE=juca1`; `.github/workflows/release.yml:157-158` define os **mesmos valores** como literais no bloco `env:` do job; nenhuma linha do arquivo lê `vars.VERCEL_PROJECT_ID` ou `vars.VERCEL_SCOPE`.
- **Falta:** trocar os literais por `${{ vars.VERCEL_PROJECT_ID }}` / `${{ vars.VERCEL_SCOPE }}`, ou apagar as variáveis se o hardcode for intencional.
- **Quem:** ENG-REGRA8 (é workflow de release)

### 6. Três GitHub Environments (`copilot`, `Preview`, `Production`) sem secrets e não referenciados por nenhum workflow
- **Estado:** OBSOLETO (provável resquício)
- **Evidência:** `github_list_environments` retorna os três; `github_list_environment_secrets` retorna `total_count: 0` para `Production` e `Preview`; `grep "environment:" .github/workflows/*.yml` não encontra nenhum job usando a chave `environment:` (o deploy real é feito direto via CLI da Vercel em `release.yml`, com secrets de repositório).
- **Falta:** decisão do dono — remover os 3 Environments (Settings → Environments) ou documentar para que servem.
- **Quem:** DONO

### 7. `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` / `VITE_QUOTE_DECISION_GROUPS_ENABLED` / `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` — código e migrations completos, ativação em produção não verificável
- **Estado:** PARCIAL-VALIDAÇÃO
- **Evidência:** `src/lib/siteFeatureFlags.ts:5-7` lê as 3 flags; consumidores reais confirmados em `QuoteDrawer.tsx`, `QuotePage.tsx`, `CustomerQuotePage.tsx`, `SharedSelectionPage.tsx`; as 3 migrations que cada flag exige (`20260910130000`, `20260910140000`, `20260911170000`) aparecem **aplicadas** no ledger remoto (`git show origin/contexto:docs/contexto/supabase/migrations.md`); `.env.example:28,32,35` ainda documenta default `false` para as três. O valor real em produção na Vercel não pôde ser lido (sem MCP de gestão da Vercel nesta sessão).
- **Falta:** o dono decidir ligar as flags em produção (`true`) agora que as migrations estão aplicadas, ou registrar por que seguem desligadas.
- **Ref. anterior:** PF-25, PF-51
- **Quem:** DONO

### 8. PF-01 (alerta comercial também para "ajuste") continua PARCIAL no `main` — PR #259 aberta, bloqueada pela regra 8
- **Estado:** PARCIAL
- **Evidência:** `github_list_pull_requests` (state=open) retorna a PR #259 "feat: alerta comercial tambem para ajuste pedido pelo titular (PF-01)", cujo corpo descreve migration de DDL no banco isolado e termina com "Regra 8 ... Não mergear sem aval do dono"; nas migrations já mergeadas em `main` (`a9dab6d..HEAD`), o `CHECK` de `request_kind` continua `('quote','contact')`, sem `'adjustment'`.
- **Falta:** aval do dono para merge da PR #259 (DDL em produção).
- **Ref. anterior:** PF-01
- **Quem:** DONO

### 9. Guard `scripts/validate-env-example.mjs` cobre 100% das variáveis lidas em `api/` — confirmado
- **Estado:** IMPLEMENTADO
- **Evidência:** `node scripts/validate-env-example.mjs` → `.env.example cita todas as variáveis de ambiente lidas por api/.` (saída medida nesta sessão). Nenhuma variável declarada em `.env.example` ficou sem consumidor identificado em `api/`, `src/` ou `shared/` nas buscas realizadas — ao contrário do cenário de teste do script (`A_KEY=1` sem uso), isso não ocorre no `.env.example` real.
- **Quem:** —

### 10. `codeql.yml` referencia `vars.CODE_SCANNING_ENABLED`, variável não configurada no repositório
- **Estado:** NÃO VERIFICADO
- **Evidência:** `.github/workflows/codeql.yml:32`: `if: github.event.repository.visibility == 'public' || vars.CODE_SCANNING_ENABLED == 'true'`; `github_list_actions_variables` não lista `CODE_SCANNING_ENABLED` (só retorna `VERCEL_PROJECT_ID`, `VERCEL_SCOPE`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`). Como o repositório é público, a primeira condição já é verdadeira — não executei o workflow para confirmar o efeito prático de a variável faltar.
- **Quem:** —

## Divergências

1. `VERCEL_PROJECT_ID`/`VERCEL_SCOPE` existem como GitHub Actions variables, mas `release.yml` ignora-as e usa os mesmos valores hardcoded (achado 5).
2. `RESEND_API_KEY` está cadastrado como secret do GitHub Actions, mas quem de fato a lê é o runtime da Vercel — nenhum workflow a consome (achado 4).

## Não verificado

1. Valor real de `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`, `VITE_QUOTE_DECISION_GROUPS_ENABLED`, `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` em produção na Vercel.
2. Se `COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN`, `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*` e `OPERATIONS_ALERT_WEBHOOK_*`/`_TOKEN` estão de fato configuradas na Vercel em produção.
3. Propósito real de `E2E_PADRAO_EMAIL`/`E2E_PADRAO_PASSWORD` — não encontrei decisão registrada em `docs/` sobre um teste de login planejado que os consumiria.
4. Efeito prático de `vars.CODE_SCANNING_ENABLED` ausente em `codeql.yml` (achado 10) — não executei o workflow.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código; nenhum arquivo do código-fonte foi alterado por esta auditoria.
