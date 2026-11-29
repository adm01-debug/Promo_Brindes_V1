# Reverificação cética — docs/prod-readiness.md (itens #1, #4, #9, #10, #11, #14)

Base: HEAD `3a436b1` (origin/main, 28/11/2026), 46 commits desde `a9dab6d` (20/11). Tenta refutar
as conclusões de outro agente para os seis itens abaixo do doc `docs/prod-readiness.md`
(executado em 13-14/11, verificado contra `8a810bd`/PR #137).

Resultado: nenhuma refutação de fundo. Cinco das seis conclusões se confirmam exatamente como
descritas (MANTIDO); a sexta (#14) tinha uma lacuna que a evidência de hoje fecha — a contagem de
testes atual é verificável sem rodar a suíte, lendo o log já produzido pelo Quality gate do próprio
`3a436b1` (CORRIGIDO: de "não verificado" para número exato).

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

---
Itens não cobertos nesta reverificação (fora do lote recebido): #2, #3, #5, #6, #7, #8, #12, #13 e
demais de `docs/prod-readiness.md`.
