# Reverificação — lote nv-003 (29/11/2026)

> Lote de itens marcados NÃO VERIFICADO em 20/11/2026 (`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`),
> quase todos por dependerem de estado remoto. Lidos contra o código e o estado remoto de hoje
> (`main`, HEAD `3a436b1`, origin/main 28/11/2026, mais o commit local `fd51f99` de reverificação).
> Fontes usadas: GitHub via MCP `GITHUB - MCP - FOREVER` (somente leitura: settings, runs, logs, PRs,
> secrets/variables por nome, environments, branch protection) e o snapshot do banco isolado em
> `origin/contexto`. Vercel e Supabase management continuam fora de alcance desta sessão.

## NV-025 — RELATORIO_CI.md:16 — "nenhuma configuração remota/banco foi alterada" durante a auditoria de 27–29/10

**Estado:** NÃO VERIFICADO (parcialmente corroborado)

**Evidência:**
- `RELATORIO_CI.md:3-16`: auditoria datada de 27/10/2026, branch `fix/ci-workflows`, commit-base `4c60959`.
- `github_list_actions_secrets`: nenhum dos 6 secrets tem `updated_at` dentro da janela 27–29/10/2026
  (`E2E_PADRAO_EMAIL`/`_PASSWORD`, `RESEND_API_KEY`, `SITE_SUPABASE_DB_URL` → 11/11/2026;
  `SUPABASE_ACCESS_TOKEN` → 23/09/2026; `VERCEL_TOKEN` → 28/09/2026).
- `github_list_actions_variables`: as 4 variáveis têm `updated_at` em 29/09, 01/10 e 14/11/2026 — nenhuma na janela.
- `github_list_environments` mostra o Environment `copilot` criado em `2026-10-27T15:20:28Z`, mesma data da
  auditoria; mas `github_list_workflows` mostra os workflows dinâmicos `Copilot` e `Copilot cloud agent`
  criados em `2026-10-27T12:20:26-03:00` (= `15:20:26Z`) — mesmo instante. É o registro automático do
  GitHub ao habilitar o Copilot coding agent, não uma mudança manual de configuração feita pela sessão de CI.
- Nenhuma migration em `site-supabase/supabase/migrations/` tem timestamp entre `20261006134751` e
  `20261106150448` (a janela de 27–29/10 fica vazia), consistente com "nenhuma DDL".

**O que falta:** confirmar a ausência de DDL fora do fluxo de migrations (linhas em
`site_private.admin_ddl_log`/`admin_audit_log`) e de mudança de variável de ambiente na Vercel exige
log de auditoria do Supabase (service_role) e o histórico de deploys/env da Vercel — nenhum dos dois
está acessível por esta sessão (Supabase management e Vercel não têm MCP aqui).

**Quem:** ENG-REGRA8 (ler `admin_ddl_log`/`admin_audit_log` do período via Supabase) · DONO (histórico de env vars na Vercel).

---

## NV-026 — UX_AUDIT_REPORT.md:129,295,306 — estado remoto do banco isolado (21 tabelas, grants, ledger 64, fila eligible=0)

**Estado:** DIVERGÊNCIA

**Evidência:** o documento é datado de **2026-10-05**, auditando o commit `13c5238` (`UX_AUDIT_REPORT.md:3-4`) —
um estado antigo, bem anterior à base de 20/11 (`a9dab6d`). Comparando contra o estado remoto **de hoje**,
lido no snapshot `origin/contexto` (`docs/contexto/supabase/`, regerado a cada 10 min):
- Tabelas: `tables.md` lista **26** tabelas em `site_private` hoje (não 21); todas as 26 têm
  `force row level security` — confirmado por `git log -S"force row level security" -- site-supabase/supabase/migrations`,
  que mostra as 26 tabelas sendo forçadas ao longo de várias migrations (não só as 21 de
  `20260916170000_force_row_level_security.sql`).
- Ledger: `migrations.md` lista **77** versões hoje; `ls site-supabase/supabase/migrations/*.sql` no HEAD
  também dá 77 — ledger=repo hoje é **77=77**, não 64=64 (em `a9dab6d`/20-11 já eram 69, crescendo para 77
  com 8 migrations novas: `20261121110000`…`20261122110000`, dos PRs #220/#225/#232/#233/#234/#242).
- Grants: `grants.md` mostra **13** linhas de tabela com `site_api` (não 22); `functions.md` mostra
  **33** funções com `authenticated` no EXECUTE (não 19) e nenhuma função com `site_api` no EXECUTE
  (site_api só recebe grant de tabela, não de função).
- Fila `site_notification_queue_health eligible=0`: não verificável aqui — exige chamar a RPC
  `site_notification_queue_health()` ao vivo (Supabase management/service_role), fora de alcance.

**O que falta:** os números citados eram de um estado de outubro e já estavam defasados em 20/11; hoje a
divergência é maior. Não há correção de código a fazer — é um documento histórico citado como se fosse
estado atual. Quem usar esse documento para decisão operacional deve reler o snapshot `origin/contexto`
em vez do documento. A fila `eligible=0` continua precisando de uma chamada real à RPC.

**Quem:** ENG-REGRA8 (confirmar `eligible/exhausted/uncertain` via Supabase) · — (demais pontos resolvidos nesta sessão).

---

## NV-027 — UX_AUDIT_REPORT.md — flags `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`/`VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` e credenciais Resend/WhatsApp na Vercel

**Estado:** NÃO VERIFICADO

**Evidência:** confirmado pelo levantamento paralelo desta mesma sessão de reverificação,
`docs/AUDITORIA_FLAGS_ENV_20261129.md` (achado 7 e seção "Não verificado" #1–2): os valores reais das
flags e das credenciais de provedor em produção na Vercel não são legíveis sem MCP de gestão da Vercel.
As migrations que cada flag depende (`20260910130000`, `20260910140000`, `20260911170000`) estão
aplicadas no ledger remoto (`origin/contexto:docs/contexto/supabase/migrations.md`), então o código está
pronto; falta só o valor real do ambiente.

**O que falta:** ler `vercel env ls` / painel da Vercel para as flags e para
`COMMERCIAL_TEAM_WEBHOOK_URL`/`_TOKEN`, `RESEND_API_KEY`, `SITE_EMAIL_FROM`, `WHATSAPP_*`.

**Quem:** DONO (acesso à Vercel) ou ENG-REGRA8 se houver MCP de gestão da Vercel liberado depois.

---

## NV-028 — UX_AUDIT_REPORT.md:303 — catálogo canônico "7.748 produtos, 2 swatches sem nome, 84 duplicados"

**Estado:** DIVERGÊNCIA (resolvido hoje — números atualizados obtidos)

**Evidência:** o workflow `Canonical catalog public contract` (`.github/workflows/catalog-contract.yml`)
roda diariamente contra a view pública `v_site_products_public` do canônico `doufsxqlfjyuvxuezpln` e grava
o resultado no log do job. Última execução na `main`, run `46238362054`, 2026-11-29T07:31Z, HEAD `3a436b1`
(mesmo HEAD desta reverificação) — lido via `github_get_job_logs`:

> "Contrato público aprovado: 36 colunas, **7984 produtos** inspecionados, nenhuma coluna proibida."
> "Avisos de qualidade da origem: **2 swatch(es) sem nome** e **83 nome(s) duplicado(s)**."

Isso substitui, com dado real e atual, os números de 05/10/2026 citados no documento (7.748/2/84): o
catálogo cresceu (7.748 → 7.984 produtos) e o número de nomes duplicados caiu em 1 (84 → 83); swatches
sem nome continua em 2. O problema em si (qualidade de dado na origem) persiste e continua fora do
alcance deste site — já registrado como BLOQUEADO (canônico), dono Promo Gifts, em
`docs/audits/planejado-x-implementado-20261120/05-pf-114-127-ux-benchmarks.md:30`.

**O que falta:** nada de código aqui; a divergência é só o número citado no documento histórico, agora
atualizado. A correção da qualidade de dado (swatches/duplicados) continua bloqueada no canônico.

**Quem:** — (verificado) · DONO (encaminhar à equipe do Promo Gifts se quiser agir sobre os 2+83 avisos).

---

## NV-029 — UX_AUDIT_REPORT.md:256 — status não comunicado só por cor e alvos de toque ≥24px

**Estado:** NÃO VERIFICADO

**Evidência:** o próprio item (20/11) já identificou que isso exige inspeção visual/axe ao vivo, não
leitura estática de código. Esta sessão é somente leitura e a regra 6 do brief proíbe rodar a suíte E2E
completa; não há navegador/axe disponível aqui para reexecutar `Checkpoint 7` do `UX_AUDIT_REPORT.md`.
Busquei por um componente central de status (`StatusBadge`, `statusLabel`) em `src/components`/`src/pages`
e não encontrei um único ponto — os indicadores de status parecem espalhados por página
(`BackofficePage.tsx`, `CustomerQuotePage.tsx` etc.), o que tornaria a verificação ainda mais demorada
sem rodar Playwright/Axe de verdade.

**O que falta:** rodar a suíte Axe/Playwright de acessibilidade (`npm run test:e2e`, cenários de
`Checkpoint 7`) ou inspeção visual manual.

**Quem:** PESSOAS (QA visual) ou ENG (rerun da suíte Axe, fora do escopo somente-leitura desta sessão).

---

## NV-030 — UX_AUDIT_REPORT.md — branch `audit/ux-master-100-stages` e execução dos 102 E2E/440 unitários

**Estado:** NÃO VERIFICADO (parcialmente resolvido)

**Evidência:** `github_get_branch` para `audit/ux-master-100-stages` devolve **404** — a branch não existe
mais em `origin` (consistente com squash-merge + apagar branch, regra 7 do fluxo Git; o conteúdo da
branch já está em `main` desde o commit `3f82233`, PR #89). A branch só aparece em remotos locais
(`autosave/...`), que não são `origin`. A reexecução dos 102 E2E/440 unitários citados está fora do
escopo desta sessão (regra 6: não rodar a suíte inteira; a própria tarefa já assume isso ao dizer
"não reexecutados (somente leitura)").

**O que falta:** rerodar `npm run check`/`test:e2e` para confirmar as contagens atuais (hoje o repo já
tem mais testes do que em 05/10/2026, dado o volume de PRs mergeadas desde então).

**Quem:** ENG (rerun da suíte completa, fora do escopo somente-leitura desta sessão).

---

## NV-031 — UX_AUDIT_REPORT.md:256 — rejeição explícita de `'spam'` no parser público do front

**Estado:** IMPLEMENTADO (ponto exato encontrado)

**Evidência:** o grep anterior em `customerAccount.ts` não achou nada porque o parser correto está em
**outro arquivo**: `src/lib/customerQuoteContract.ts:6` define
`const STATUS_VALUES: CustomerQuoteStatus[] = ['new', 'triaged', 'in_progress', 'quoted', 'closed']` —
`'spam'` não está na lista (nem no tipo `CustomerQuoteStatus` em `:8`). A validação em
`src/lib/customerQuoteContract.ts:107`:
`if (typeof value !== 'string' || !STATUS_VALUES.includes(value as CustomerQuoteStatus)) invalid();`
lança `invalid_customer_quote_response` (`:71-72`) para qualquer status fora da lista, `'spam'` incluído.
Confirmado pelo teste `src/lib/customerQuoteContract.test.ts:52`:
`expect(() => parseCustomerQuotePage({ items: [summary({ status: 'spam' })], ... })).toThrow('invalid_customer_quote_response');`

**O que falta:** nada.

**Quem:** —

---

## NV-032 — analise-prs/RELATORIO_PRS.md — A-001 validade do `VERCEL_TOKEN` e sucesso dos runs do release

**Estado:** IMPLEMENTADO (verificado hoje)

**Evidência:** `github_list_actions_secrets` → `VERCEL_TOKEN` existe, `updated_at` 2026-09-28 (não expirado
sem uso: ver abaixo). `github_list_runs_for_workflow` para `release.yml`: a execução mais recente na
`main`, run `46167981573`, 2026-11-28T16:58:40Z, HEAD `3a436b1`, **concluiu com sucesso** nos 3 jobs,
incluindo o job "Build and deploy to Vercel production" — passos "Build and create an unpromoted
production candidate", "Smoke the unpromoted production candidate", "Promote only the candidate that
passed smoke", "Verify the production alias after promotion" todos `success`. Isso só é possível com um
`VERCEL_TOKEN` válido fazendo chamadas reais à API da Vercel.

**O que falta:** nada.

**Quem:** —

---

## NV-033 — analise-prs/RELATORIO_PRS.md — A-013 Web Analytics 200 em produção (`scripts/smoke-deployment.mjs:114-116`)

**Estado:** IMPLEMENTADO (verificado hoje, request real confirmado)

**Evidência:** no mesmo run `46167981573` (job "Build and deploy to Vercel production"), o log do passo
de smoke mostra, com timestamp real:
> `2026-11-28T17:12:49.2601904Z Smoke aprovado em https://promo-brindes-v1.vercel.app: páginas HTML
> (CSP+X-Frame em todas as rotas), sitemap XML, Analytics 200, rota desconhecida 404, crons sem
> credencial 401, configuração do banco saudável.`

`https://promo-brindes-v1.vercel.app` é o domínio de produção real (não um preview). O script
(`scripts/smoke-deployment.mjs:114-116`) faz `fetch('/_vercel/insights/script.js')` e exige `status === 200`
e `content-type` com `javascript` — o log confirma que essa requisição HTTP real foi feita e passou.

**O que falta:** nada.

**Quem:** —

---

## NV-034 — analise-prs/RELATORIO_PRS.md — PF-66/PF-67/PF-70 (secret scanning, push protection, Dependabot security, `strict`, `delete_branch_on_merge`)

**Estado:** IMPLEMENTADO (confirmado ao vivo nas settings do GitHub)

**Evidência:** `github_get_repo` → `security_and_analysis`: `secret_scanning.status = "enabled"`,
`secret_scanning_push_protection.status = "enabled"`, `dependabot_security_updates.status = "enabled"`;
`delete_branch_on_merge = true`. `github_get_automated_security_fixes` → `{"enabled":true,"paused":false}`.
`github_get_vulnerability_alerts_status` → `204` (alertas de vulnerabilidade ligados).
`github_get_branch_protection` para `main` → `required_status_checks.strict = true`, com os 4 checks
obrigatórios (`validate`, `cross-browser`, `Migrations and pgTAP`, `Build structural Graphify map`)
presentes em `contexts`.

**O que falta:** nada — os cinco ajustes de PF-66/67/70 estão todos ativos hoje.

**Quem:** —

---

## NV-035 — analise-prs/RELATORIO_PRS.md:185 — PF-80 coerência dos contratos documentados

**Estado:** DIVERGÊNCIA (residual contínuo — citações de linha seguem desatualizando; conteúdo funcional correto)

**Evidência:** conferido o conteúdo de `docs/DATABASE_FUNCTION_CONTRACTS.md` contra o código atual (regra 3
do brief: para item de documentação, conferir contra o código, não contra outro documento).
- O nome de função já está correto: `docs/DATABASE_FUNCTION_CONTRACTS.md:51` cita
  `purge_site_admin_audit_logs` (plural), que é o nome real da função
  (`docs/contexto/supabase/functions/public/purge_site_admin_audit_logs__230c8f480b0f9d3f.sql` no
  snapshot remoto) — a divergência de nome (`..._log` singular) relatada em 11/10/2026 foi corrigida
  pelo PR #185, como já registrado em 17/11.
- As citações de linha de `api/retention.ts` continuam desatualizando e **o desvio cresceu desde 20/11**:
  o documento cita `api/retention.ts:169` para `get_briefing_asset_retention_candidates`, `:182` para
  `finalize_site_storage_retention` e `:286` para o erro 503 `retention_unavailable`. No HEAD atual, essas
  chamadas estão em `api/retention.ts:177-180`, `:190-193` e `:322` respectivamente — já tinham
  desatualizado para `167-170`/`180-183`/`287` segundo a reconciliação de 17/11 (PR #189), e desde então
  `api/retention.ts` ganhou mais 35 linhas (`git log --oneline a9dab6d..HEAD -- api/retention.ts` →
  `883ff95` F-12 e `8543dac` F-87; `wc -l`: 289 em `a9dab6d` → 324 hoje).

**O que falta:** atualizar as 3 citações de linha em `DATABASE_FUNCTION_CONTRACTS.md` para
`177-180`/`190-193`/`322`; isso vai voltar a desatualizar no próximo PR que tocar `api/retention.ts` —
é um padrão de manutenção, não um bug único.

**Quem:** ENG (diff de 3 linhas no documento).

---

## NV-036 — analise-prs/RELATORIO_PRS.md:12 — "Abertas restantes: 0"

**Estado:** DIVERGÊNCIA (confirmado falso hoje)

**Evidência:** `github_list_pull_requests` (state=open) devolve **8** PRs abertas agora:
#259 a #266 (incluindo #260, "feat(ficha): limites reais do item na ficha do produto (CA 055)",
criada 2026-11-29T00:35Z, da branch `claude/feat-ca27-30-32-261129-0025` — trabalho em andamento não
relacionado a esta reverificação). Isso não é regressão do item em si (o "0" valia para o momento em
que `RELATORIO_PRS.md` foi escrito) — é a natureza do campo: uma contagem de PRs abertas desatualiza a
cada PR nova. `github_get_pull_request` confirma que #212 e #213 (citadas no brief para reconferir)
estão `state: "closed"`, `merged: true` desde 20/11/2026 — não contam como abertas.

**O que falta:** nada de código; é um número que só reflete o instante da escrita do relatório. Releitura
viva via MCP é o caminho (feito aqui).

**Quem:** — (verificado).

---

## Resumo

| ID | Estado hoje | Mudou desde 20/11 | Quem |
|---|---|---|---|
| NV-025 | NÃO VERIFICADO (corroborado em parte) | não | ENG-REGRA8 / DONO |
| NV-026 | DIVERGÊNCIA | sim (ledger 69→77; tabelas crescendo) | ENG-REGRA8 / — |
| NV-027 | NÃO VERIFICADO | não | DONO |
| NV-028 | DIVERGÊNCIA (resolvido: 7984/2/83 hoje) | sim (7.748→7.984 produtos) | — / DONO |
| NV-029 | NÃO VERIFICADO | não | PESSOAS / ENG |
| NV-030 | NÃO VERIFICADO (branch confirmada apagada) | não | ENG |
| NV-031 | IMPLEMENTADO | não | — |
| NV-032 | IMPLEMENTADO | não | — |
| NV-033 | IMPLEMENTADO | não | — |
| NV-034 | IMPLEMENTADO | não | — |
| NV-035 | DIVERGÊNCIA (residual contínuo) | sim (+35 linhas em api/retention.ts) | ENG |
| NV-036 | DIVERGÊNCIA (confirmado falso hoje: 8 PRs abertas) | sim (novas PRs desde a escrita) | — |

6 de 12 itens saíram de NÃO VERIFICADO para um estado concreto nesta sessão (NV-028, NV-031 a NV-034,
NV-036), usando apenas leitura — GitHub MCP (settings, runs, logs de job, PRs) e o snapshot
`origin/contexto` do banco isolado. Os que continuam NÃO VERIFICADO (NV-025, NV-027, NV-029, NV-030)
dependem de acesso que esta sessão não tem (Supabase management/audit log, Vercel, navegador/Axe ao
vivo) ou de reexecutar a suíte completa, fora do escopo somente-leitura desta tarefa.

---
Gerado por agente de IA em sessão de reverificação read-only sobre o código e o estado remoto lido via
MCP; nenhum arquivo de código-fonte, migration, secret, variável ou configuração remota foi alterado por
esta auditoria.
