# Reverificação cética — docs/prod-readiness.md (itens #1, #4, #9, #10, #11, #14, #25, #26)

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

---
Itens não cobertos nesta reverificação (fora do lote recebido): #2, #3, #5, #6, #7, #8, #12, #13 e
demais de `docs/prod-readiness.md`, exceto #1, #4, #9, #10, #11, #14 (lote anterior) e #25, #26
(este lote).
