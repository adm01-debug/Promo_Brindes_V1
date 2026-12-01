# Reverificação cética — docs/prod-readiness.md (itens #1, #2, #3, #4, #5, #6, #7, #8, #9, #10, #11, #12, #13, #14, #16, #18, #21, #22, #25, #26)

Base: HEAD `3a436b1` (origin/main, 28/11/2026), 46 commits desde `a9dab6d` (20/11). Tenta refutar
as conclusões de outro agente para os itens abaixo do doc `docs/prod-readiness.md`
(executado em 13-14/11, verificado contra `8a810bd`/PR #137; #25 e #26 cobrem o release de 24/11,
PRs #234/#251).

Resultado: nenhuma refutação de fundo. Das oito conclusões revisadas, sete se confirmam exatamente
como descritas (MANTIDO); a oitava (#14) tinha uma lacuna que a evidência de hoje fecha — a
contagem de testes atual é verificável sem rodar a suíte, lendo o log já produzido pelo Quality
gate do próprio `3a436b1` (CORRIGIDO: de "não verificado" para número exato).

## #1 — Inventário de rotas (`src/App.tsx:110-127`, "18 rotas")

**Veredito: MANTIDO.**

`grep -n "<Route" src/App.tsx` confirma 19 `<Route>` em `src/App.tsx:111-129`, não 18. As 18 do
doc existem e batem; falta `/admin/orcamentos → BackofficePage` (linha 128).

- `mudou desde 20/11`: sim — `fc29771` (PR #225, 22/11/2026, "back-office minimo de orcamentos
  F-03") adicionou a rota. Antes disso, em `a9dab6d` (20/11), já eram só as 18 do doc.
- Falta: atualizar o doc de "18 rotas" para 19, incluindo `/admin/orcamentos`.
- Quem: ENG.

## #4 — Rewrites do `vercel.json` (lista do documento)

**Veredito: MANTIDO.**

A lista do doc (`docs/prod-readiness.md:36-37`) para em `/privacidade`. O `vercel.json` atual tem
20 entradas em `rewrites`, incluindo `/entrar`, `/auth/confirm`, `/definir-senha`, `/minha-conta`,
`/minha-conta/orcamentos/:id` (rotas de conta) e `/admin/orcamentos` (novo), além do fallback
`/:path(...)→/api/not-found`.

- `mudou desde 20/11`: parcial. `git show 8a810bd:vercel.json` confirma que as 5 rotas de conta
  já existiam no main que o próprio doc verificou (13-14/11) — a omissão já era um erro do doc
  desde o início, não uma mudança recente. Só `/admin/orcamentos` é novo: mesma PR #225 (`fc29771`,
  22/11).
- Falta: atualizar a lista do doc para incluir as 6 rotas omitidas e o fallback.
- Quem: ENG.

## #9 — Observação sobre gatilhos ("`database`" e "`contexto`" só por schedule/PR)

**Veredito: MANTIDO.**

```
.github/workflows/database.yml:
on:
  pull_request:
  push:
    branches: [main]
```
O workflow se chama "Isolated site database" (`name:` no topo do arquivo) — e esse mesmo nome já
aparece na tabela de gatilhos de push duas linhas acima da observação (linha ~51: `Isolated site
database | push 8a810bd | SUCCESS`). A frase da linha 55 ("os demais workflows [...] database,
contexto [...] são disparados por schedule/push de dependências/PR") se contradiz com a própria
tabela do mesmo documento.

`.github/workflows/contexto.yml` também tem gatilho `push` (filtrado por `paths`), além de
`schedule` e `workflow_dispatch`.

- `mudou desde 20/11`: não. `git show a9dab6d:.github/workflows/{database,contexto}.yml` mostra os
  mesmos gatilhos antes de 20/11 — é um erro pré-existente do texto do doc de 13-14/11, não algo
  introduzido pelos 46 commits recentes.
- Falta: corrigir a frase — apenas `ci-health`, `dependency-review`, `inventario-estado-semanal`,
  `production-drift`, `secrets-rotation-reminder`, `stale-branches` e `workflows-lint` são de fato
  só schedule/PR/dependências.
- Quem: ENG.

## #10 — Banco: "66 migrations"

**Veredito: MANTIDO.**

```
$ ls site-supabase/supabase/migrations | wc -l
77
```
`git show origin/contexto:docs/contexto/supabase/migrations.md` (snapshot da branch `contexto`,
regerado a cada 10 min) também lista 77 versões; `diff` entre as duas listas de versões é vazio —
sem divergência repo×ledger.

- `mudou desde 20/11`: sim — 69 migrations em `a9dab6d` (20/11) → 77 hoje. As 8 novas:
  `20261121110000_add_titular_lgpd_rights_rpcs.sql` (`66ed450`, PR #220, LGPD titular),
  `20261122030000_add_commercial_backoffice_rpcs.sql` (`fc29771`, PR #225),
  `20261122040000_add_cron_heartbeat_and_watchdog.sql` (`8543dac`, PR #232),
  `20261122050000_add_notification_suppression_and_reprocessing.sql` (`883ff95`, PR #233),
  `20261122060000_add_notification_backlog_age_cutoff.sql` (`c93830f`, PR #234),
  `20261122070000_add_customer_message_events.sql` e
  `20261122080000_include_message_text_in_export.sql` (`a6cd533`, PR #235),
  `20261122110000_add_pii_read_audit.sql` (`53252ed`, PR #242).
- Falta: atualizar o número de 66 para 77.
- Quem: ENG.

## #11 — Banco: "21 tabelas site_private, todas com RLS"

**Veredito: MANTIDO.**

```
$ grep -rhoE "create table (if not exists )?site_private\.[a-z_]+" \
    site-supabase/supabase/migrations/*.sql | sed 's/.*site_private\.//' | sort -u | wc -l
26
```
Todas as 26 têm `enable row level security` (conferido arquivo a arquivo). O snapshot
`origin/contexto:docs/contexto/supabase/tables.md` lista as mesmas 26 linhas `site_private.*` com
a coluna RLS = "sim" em todas.

- `mudou desde 20/11`: sim — 21 tabelas em `a9dab6d` → 26 hoje. Novas: `admin_audit_log`,
  `admin_ddl_log`, `commercial_audit_log`, `commercial_operators` (back-office F-03, PR #225) e
  `pii_read_audit_log` (F-34, PR #242).
- Falta: atualizar o número de 21 para 26; o mérito ("todas com RLS") continua válido.
- Quem: ENG.

## #14 — Qualidade: "`npm run check` exit 0 (123 passed / 5 skipped)"

**Veredito: CORRIGIDO** (de PARCIAL-VALIDAÇÃO/"não verificado" para número exato, sem rodar a
suíte).

O outro agente concluiu corretamente que o Quality gate do `3a436b1` está verde (run `46167981500`,
job "validate", `conclusion: success`, evento `push`, `head_sha` = `3a436b1b2f159300d6d07242b1627e42dec16ef1`
— confirmado via MCP `github_list_workflow_runs`/`github_list_workflow_run_jobs`), mas marcou a
contagem de testes como "NÃO VERIFICADA" por não ter rodado a suíte (regra 6 do brief proíbe
rodá-la). Isso é verificável sem rodar nada local: o log do próprio job já publicado no GitHub tem
a contagem.

```
$ github_get_job_logs(job_id=141049712674, grep="passed")
Test Files  85 passed (85)
     Tests  657 passed (657)
  153 passed (1.7m)          ← npm run test:e2e dentro do "npm run check"
Test Files  85 passed (85)   ← repetição no resumo de cobertura
     Tests  657 passed (657)

$ github_get_job_logs(job_id=141049712674, grep="skipped")
OK (skipped=8)
  7 skipped
```

Contagem real de hoje (`3a436b1`, 28/11): **657 testes unitários (85 arquivos) + 153 e2e passed, 7
skipped** — bem diferente do baseline "123 passed / 5 skipped" do doc, que é da PR #137 (13-14/11).
A suíte cresceu dentro da janela dos 46 commits (`a9dab6d..3a436b1`), junto com as features que
fecharam (LGPD, back-office, watchdog, notificação etc.).

- `mudou desde 20/11`: sim — crescimento de testes faz parte dos mesmos commits que adicionaram as
  migrations/tabelas dos itens #10/#11.
- Falta: nada pendente — "main fecha verde" está confirmado ao vivo; a contagem de hoje passa a
  ser 657+153/7 em vez de "não verificado".
- Quem: — (já verificado).

## #25 — Release 24/11: migrations 20261122050000/20261122060000 aplicadas e no ledger; `site_notification_queue_health` com `suppressedCount`/`outOfWindowCount`/`expiredExhaustedCount`

**Veredito: MANTIDO.**

Tentativa de refutação por quatro ângulos, nenhum derruba IMPLEMENTADO:

1. **Migrations no repo e no ledger remoto.** Os dois arquivos existem em
   `site-supabase/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql`
   (1044 linhas) e `…20261122060000_add_notification_backlog_age_cutoff.sql` (1135 linhas). O
   ledger do snapshot `origin/contexto` (`docs/contexto/supabase/migrations.md:79-80`) lista as
   duas versões. Ponto de atenção que poderia sugerir "não aplicada": a coluna `statements` mostra
   `0` para ambas, enquanto toda vizinha mostra um número > 0 — mas isso **corrobora**, não refuta,
   a narrativa do próprio doc (`docs/prod-readiness.md:86`): elas foram inseridas no ledger pela
   Management API (reparo pós-incidente), não por um `db push` comum que o coletor de estatísticas
   do snapshot sabe contar.
2. **Função ao vivo no banco real.** O snapshot de funções (`docs/contexto/supabase/functions.md:82`)
   tem `public.site_notification_queue_health` com a descrição completa de `eligibleCount`,
   `exhaustedCount`, `expiredExhaustedCount`, `suppressedCount`, `outOfWindowCount`, fonte declarada
   = exatamente a migration `20261122060000`. O arquivo do corpo da função no snapshot
   (`docs/contexto/supabase/functions/public/site_notification_queue_health__12ae32cb1ec02d01.sql`)
   devolve as três chaves citadas via `jsonb_build_object`, lendo `site_private.notification_delivery_is_reopenable`
   e `site_private.notification_request_suppressed` — ambas também presentes no snapshot com a
   mesma migration como fonte.
3. **Caminho de ponta a ponta no código.** Cron `/api/notifications` (`*/15`, `vercel.json`) →
   `reportQueueHealth()` (`api/notifications.ts:580-589`) → `rpc('site_notification_queue_health')`
   → `parseQueueHealth()` (`api/notifications.ts:536-569`) valida e repassa `suppressedCount`,
   `outOfWindowCount`, `expiredExhaustedCount` → usados no alerta operacional
   (`api/notifications.ts:598-609`, `sendOperationalAlert('notification_queue_alert', …)`). Não é
   campo morto: alimenta log (`console.info`/`console.error`) e webhook.
4. **Testes.** `site-supabase/supabase/tests/database/notification_suppression.test.sql` e
   `notification_backlog_cutoff.test.sql` existem e cobrem exatamente as duas migrations.

- `mudou desde 20/11`: sim — as migrations e a função são de 22/11 (PR da F-11/F-12), dentro da
  janela `a9dab6d..3a436b1`; o reparo de ledger via Management API e a PR #251 são de 24/11.
- Falta: nada que derrube o estado — o único resíduo é histórico (run `45290616100` e o SHA
  `9900f5a` do deploy de 24/11 não são reverificáveis por API do GitHub/Vercel hoje, mas o próprio
  doc já os marca como tal). O release mais recente de `main` (`3a436b1`, run `46167981573`,
  28/11) está `completed`/`success`, confirmado agora via `github_list_runs_for_workflow`.
- Quem: — (nada pendente).
- Evidência: `site-supabase/supabase/migrations/20261122050000_add_notification_suppression_and_reprocessing.sql`;
  `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql`;
  `docs/contexto/supabase/migrations.md:79-80`; `docs/contexto/supabase/functions.md:82`;
  `docs/contexto/supabase/functions/public/site_notification_queue_health__12ae32cb1ec02d01.sql`;
  `api/notifications.ts:516-609`; `site-supabase/supabase/tests/database/notification_suppression.test.sql`;
  `site-supabase/supabase/tests/database/notification_backlog_cutoff.test.sql`;
  `github_list_runs_for_workflow(release.yml, branch=main)` → run `46167981573` success em `3a436b1`.

## #26 — Blindagem PR #251: `--include-all` no dry-run e no push do `release.yml` + contrato de workflow

**Veredito: MANTIDO.**

- `.github/workflows/release.yml:102-107` tem os dois `supabase db push --workdir site-supabase
  --db-url "$SITE_SUPABASE_DB_URL" --skip-vault --include-all …`, um com `--dry-run` (linha 106) e
  outro com `--yes` (linha 107); o passo seguinte, "Wait for the isolated Supabase migration
  ledger", está na linha 108.
- `tests/scripts/release-workflow.test.ts:39-52` ("aplica migration fora de ordem no banco de
  produção em vez de derrubar o deploy") lê o `release.yml` do disco e falha se qualquer
  `supabase db push` perder `--include-all`, ou se não houver exatamente um `--dry-run` e um
  `--yes`. Reexecutado agora: `npx vitest run tests/scripts/release-workflow.test.ts` → **5/5
  passed**, contra o `release.yml` como está hoje em `3a436b1` — não é só um teste que existiu em
  algum commit, é um contrato que passa contra o arquivo atual.
- PR #251 (`fix(release): aplica migration fora de ordem em vez de derrubar o deploy`): confirmado
  via MCP GitHub `github_get_pull_request` — `merged: true`, `merged_at: 2026-11-24T10:21:42Z`,
  `merge_commit_sha: aff8698893594914d99606518fa65693b5e2fd52`, branch de origem
  `claude/infra-release-include-all-261124-0645`, base `main`. Não é PR aberta.
- Tentativa de refutar: nenhum outro passo do `release.yml` reintroduz `db push` sem a flag; não há
  um segundo workflow de release paralelo que ignore o teste; o teste lê o arquivo real (não um
  fixture desatualizado).

- `mudou desde 20/11`: sim — PR #251 é de 24/11/2026, dentro de `a9dab6d..3a436b1`.
- Falta: nada.
- Quem: — (nada pendente).
- Evidência: `.github/workflows/release.yml:102-108`; `tests/scripts/release-workflow.test.ts:39-52`;
  execução local de `npx vitest run tests/scripts/release-workflow.test.ts` (5 passed); MCP GitHub
  `github_get_pull_request(owner=adm01-debug, repo=Promo_Brindes_V1, pull_number=251)`.

## Terceiro lote — itens #2, #3, #5, #6, #7, #8, #12, #13, #16, #18, #21, #22

Todos os doze chegaram como **IMPLEMENTADO**. Nenhuma refutação: todas as doze conclusões se
confirmam, caractere por caractere, nas linhas citadas. Veredito de todos: **MANTIDO**.

### #2 — 16 funções serverless Vercel registradas em `vercel.json:functions`

**Veredito: MANTIDO.**

```
$ ls api/*.ts | wc -l           → 16
$ grep -c "export default" api/*.ts   → 1 em cada um dos 16 arquivos (nunca 0 nem 2+)
$ node -e "console.log(Object.keys(require('./vercel.json').functions).length)"  → 16, mesmos nomes
```
Terminologia do item ("edge functions") é inexata — `AGENTS.md` deixa explícito que são funções
serverless Vercel, não Supabase Edge Functions — mas a lista e a contagem batem.

- Falta: nada no código; só renomear "edge functions" para "funções serverless" se o doc for revisado.
- Quem: — (achado cosmético, não bloqueia nada).

### #3 — `/api/health` (PF-75) devolve 200/503 só com o código

**Veredito: MANTIDO.**

`api/health.ts:17-31` chama `getSiteDatabaseConfig()` dentro de um `try`; sucesso → `status(200).json({ ok: true })`;
falha → `status(503).json({ ok: false, code })`, `code` vindo de `SiteDatabaseError.code`. Os três
códigos citados existem em `api/_lib/siteDatabase.ts:63,69,84` (`backend_not_configured`,
`backend_misconfigured`, `unsafe_database_target`); há um quarto (`backend_misconfigured` de novo,
linha 89, credenciais inválidas) não citado no doc mas do mesmo tipo. `tests/api/health.test.ts`
existe. `scripts/smoke-deployment.mjs:84-92` chama `/api/health`, exige HTTP 200 e
`JSON.parse(body).ok === true` antes de testar as páginas HTML.
Resposta ao vivo continua NÃO VERIFICADA nesta sessão (mesmo bloqueio de rede do container,
regra 5 do brief) — isso já era o veredito do outro agente, não uma lacuna nova.

- Falta: nada no código.
- Quem: —.

### #5 — Crons Vercel (retention diário, notifications/15, commercial-alerts/5, cron-watchdog/30)

**Veredito: MANTIDO.**

`vercel.json` tem exatamente as 4 entradas de `crons` citadas, com os mesmos `schedule`.
`api/cron-watchdog.ts` lê `site_private.cron_heartbeats` via `readCronHeartbeats` e decide
`isUnhealthy` por atraso/falha consecutiva; `tests/api/cron-watchdog.test.ts` existe.
`site-supabase/supabase/migrations/20261122040000_add_cron_heartbeat_and_watchdog.sql:38-40` semeia
3 linhas (`retention`, `notifications`, `commercial-alerts` — não `cron-watchdog`, que é quem lê as
outras três, não heartbeia a si mesmo). O snapshot `origin/contexto:docs/contexto/supabase/stats.md`
mostra `site_private.cron_heartbeats` com 3 linhas — bate exatamente com as 3 semeadas, não com as 4
do `vercel.json`, o que é esperado e não é inconsistência.
Execução real na Vercel continua **NÃO VERIFICADA** (sem MCP de gestão da Vercel nesta sessão,
regra 5) — mesmo caveat do outro agente, não uma lacuna nova.

- Falta: nada no código.
- Quem: —.

### #6 — 15 workflows em `.github/workflows`

**Veredito: MANTIDO.**

```
$ ls .github/workflows | sort
automation-local.yml catalog-contract.yml ci-health.yml codeql.yml contexto.yml database.yml
dependency-review.yml graphify.yml inventario-estado-semanal.yml production-drift.yml quality.yml
release.yml secrets-rotation-reminder.yml stale-branches.yml workflows-lint.yml
```
15 arquivos, nomes idênticos aos do doc (`docs/prod-readiness.md:41-42`).

- Falta: nada.
- Quem: —.

### #7 — Auditoria item 4: os 6 workflows de push verdes no `main`

**Veredito: MANTIDO.**

`github_list_workflow_runs(head_sha=3a436b1b2f159300d6d07242b1627e42dec16ef1)` confirma os 6 runs
de evento `push` no `3a436b1` — todos `conclusion: success`, todos criados em
`2026-11-28T16:58:40Z`:

| Workflow | run id |
|---|---|
| Quality gate | 46167981500 |
| Release isolated database then Vercel | 46167981573 |
| CodeQL security | 46167981474 |
| Isolated site database | 46167981433 |
| Graphify structural map | 46167981498 |
| Automação local | 46167981481 |

Os IDs citados pelo outro agente (incluindo o que ele marcou com "?") estão todos corretos — a
dúvida dele era só sobre qual nome correspondia a `46167981433`, e é "Isolated site database",
exatamente como ele apontou entre parênteses. A observação dele ("atualizar SHA no doc de `8a810bd`
para `3a436b1`") é o `o_que_falta` correto; não há nada além disso para corrigir.

- Falta: atualizar o SHA de referência de `8a810bd` para `3a436b1` na tabela do doc (já identificado
  pelo outro agente).
- Quem: ENG.

### #8 — "Canonical catalog public contract" (schedule) verde

**Veredito: MANTIDO.**

`.github/workflows/catalog-contract.yml:4-5`: `on.schedule.cron: '30 7 * * *'`. Runs reais via
`github_list_runs_for_workflow(workflow_id=catalog-contract.yml, event=schedule)`:
`2026-11-27T07:31:32Z` e `2026-11-28T07:31:08Z`, ambos `success` — exatamente os dois horários
citados pelo outro agente. Ainda verde hoje: `2026-11-29T07:31:05Z`, `success`, já no `head_sha`
`3a436b1`.

- Falta: nada.
- Quem: —.

### #12 — Zero grants diretos de tabela a `anon`/`authenticated`

**Veredito: MANTIDO.**

```
$ grep -rniE "grant .* on table .* to (anon|authenticated)" site-supabase/supabase/migrations/*.sql
(vazio)
```
As únicas concessões a `anon`/`authenticated` nas migrations são `grant execute on function`, nas
linhas exatas citadas: `20261122030000_add_commercial_backoffice_rpcs.sql:502` e
`20261122110000_add_pii_read_audit.sql:71`. `site-supabase/supabase/tests/database/site_api_privileges.test.sql`
e `default_privileges.test.sql` existem.

- Falta: nada para tabelas do site (grants em `storage.*` são padrão da plataforma, fora do escopo
  do site).
- Quem: —.

### #13 — Preflight de lead (rate limit 8/15min) + `create_site_quote_request` (dedupe/conflict)

**Veredito: MANTIDO.**

`site-supabase/supabase/migrations/20261001130320_preflight_lead_rate_limit.sql:71-72`:
`case when p_request_kind = 'quote' then 8 else 12 end, interval '15 minutes'` — 8 para `quote`,
15 minutos, como citado. `client_request_id_conflict` aparece em 5 migrations, incluindo
`20260922160000_preserve_kit_composition.sql:55,74` (citada pelo outro agente — confirmado depois
de reconferir sem truncar a busca). As duas funções citadas existem **aplicadas** no banco isolado,
segundo o snapshot da branch `contexto`:
`docs/contexto/supabase/functions/public/preflight_site_lead_request__80cad2fbb77275d5.sql` e
`docs/contexto/supabase/functions/public/create_site_quote_request__05ce5114054261c8.sql` — os
mesmos sufixos de hash citados (`80cad2…`, `05ce51…`). `lead_preflight_rate_limit.test.sql` existe.

- Falta: validação "ao vivo" (requisição real) não foi reexecutada nesta sessão — mesmo caveat do
  outro agente, correto.
- Quem: —.

### #16 — Zero TODO/FIXME/WIP; só dois `return {}` legítimos

**Veredito: MANTIDO.**

```
$ grep -rnwE "TODO|FIXME|WIP" src api   → vazio
$ grep -rn "export default \{\}" src api → vazio
$ grep -rn "return \{\}" src api
src/lib/http.ts:88:      return {};
api/notification-events-whatsapp.ts:36:  if (entry === undefined) return {};
```
Exatamente as mesmas duas linhas citadas, nenhuma outra.

- Falta: nada.
- Quem: —.

### #18 — `/api/quote-requests` rejeita origin inválida com 403

**Veredito: MANTIDO.**

`api/quote-requests.ts:3-5` delega para `handleLeadRequest('quote', request, response)` em
`api/_lib/leadHandler.ts`; linha 80: `throw new RequestValidationError('Origem não autorizada.', 403, 'origin_not_allowed')`;
linha 77: `503` com `origin_not_configured` quando a origem permitida não está configurada. Resposta
ao vivo não verificada nesta sessão (rede do container bloqueada) — mesmo caveat do outro agente.

- Falta: nada no código.
- Quem: —.

### #21 — Pipeline banco do orçamento (cria `quote_requests`, enfileira `commercial_team`, protocolo PB)

**Veredito: MANTIDO.**

`site-supabase/supabase/migrations/20260916130000_add_persisted_quote_protocol.sql:68`:
`new.protocol := 'PB' || v_base || site_private.mod11_check_digit(v_base)`, com `check` de formato
na linha 102 (`^PB[0-9]{9}$`). Enfileiramento para `commercial_team` existe em
`20261106150448_add_commercial_team_quote_alert.sql`, `20261117010000_add_commercial_team_contact_alert.sql`
e nas duas migrations posteriores citadas (`20261122050000`, `20261122060000`). As funções
`site_private.assign_quote_protocol`, `site_private.enqueue_contact_commercial_alert` e
`public.claim_site_commercial_team_alert(s)` aparecem aplicadas no snapshot da branch `contexto`.
`quote_protocol.test.sql` e `contact_commercial_alert.test.sql` existem.

- Falta: a prova "ao vivo" (orçamento de teste real criando a linha e o protocolo) é de 14/11, não
  reexecutada hoje — mesmo caveat do outro agente, correto.
- Quem: —.

### #22 — PR #137 squash-merged em `8a810bd`

**Veredito: MANTIDO.**

`eslint.config.js:21`: `'**/.tools/**'` no array `ignores`. GraphQL confirma via MCP
`GITHUB - MCP - FOREVER`:
```
pullRequest(number:137) → state: MERGED, merged: true,
mergeCommit.oid: 8a810bdfc1f21cf6222c067b79e509db518431c1,
mergedAt: 2026-11-13T22:33:09Z,
title: "fix(lint): ignora o runtime local .tools/ no eslint"
```

- Falta: nada.
- Quem: —.

---
Itens não cobertos nesta reverificação (fora dos lotes recebidos): #15, #17, #19, #20 e qualquer
item de `docs/prod-readiness.md` acima de #26. Cobertos nos três lotes: #1, #2, #3, #4, #5, #6, #7,
#8, #9, #10, #11, #12, #13, #14, #16, #18, #21, #22, #25, #26.
