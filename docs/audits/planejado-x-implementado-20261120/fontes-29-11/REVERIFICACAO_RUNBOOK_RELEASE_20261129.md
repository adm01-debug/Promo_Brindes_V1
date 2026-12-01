# Reverificação planejado × implementado — `docs/RUNBOOK_RELEASE.md` (29/11/2026)

Base: `main` = `origin/main`, HEAD local no momento desta tarefa = `a70bd00` (branch
`claude/docs-auditoria-seguranca-operacional-261129-1359`, PR #268 aberta — commits de
outras tarefas paralelas do mesmo workflow sobre docs de auditoria; nenhuma toca
`docs/RUNBOOK_RELEASE.md` nem `.github/workflows/release.yml`). O brief cita HEAD
`3a436b1` (`origin/main`, 28/11/2026); `git diff --stat 3a436b1..a70bd00 -- docs/RUNBOOK_RELEASE.md
.github/workflows/release.yml .github/workflows/quality.yml .github/workflows/database.yml
.github/workflows/graphify.yml vercel.json api/health.ts scripts/smoke-deployment.mjs
docs/RUNBOOK_ROTACAO_SEGREDOS.md` não mostra nenhuma diferença — a evidência abaixo vale
para `3a436b1` sem ressalva. Base da auditoria anterior (só para `ref_anterior`, nunca como
prova): `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` (`a9dab6d`, 20/11).

Documento sob reverificação lido na íntegra (41 linhas, um único `sed -n`):
`docs/RUNBOOK_RELEASE.md`.

Estado remoto GitHub lido via `GITHUB - MCP - FOREVER` (somente leitura: branch
protection, segredos por nome, execuções e jobs de `release.yml`, PRs abertas). Vercel e
Supabase Management API não foram chamados (sem MCP de escrita nem de leitura nesta
sessão para esses dois serviços) — itens que dependem deles ficam **NÃO VERIFICADO**.

PRs abertas verificadas (`github_graphql`, `pullRequests(states:OPEN)`): nenhuma das 13
PRs abertas (#259, #260, #261, #262, #263, #264, #265, #266, #267, #268, #269, #270,
#271) toca `docs/RUNBOOK_RELEASE.md`, `.github/workflows/release.yml`,
`.github/workflows/quality.yml`, `.github/workflows/database.yml`,
`.github/workflows/graphify.yml`, `vercel.json`, `api/health.ts` ou
`scripts/smoke-deployment.mjs`. Nenhum item abaixo depende de código de PR aberta.

## Itens verificados

| # | Item do runbook | Fonte | Estado hoje | Evidência | Quem destrava |
|---|------------------|-------|-------------|-----------|----------------|
| 1 | Escopo exclusivo (GitHub `adm01-debug/Promo_Brindes_V1`, Supabase `xlzmclcjdncjfdrjxclt`, Vercel `juca1/promo-brindes-v1`); catálogo canônico fora do pipeline | `RUNBOOK_RELEASE.md:1-5` | IMPLEMENTADO | `release.yml:36` (`SUPABASE_PROJECT_REF: xlzmclcjdncjfdrjxclt`), `release.yml:151-154` (`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID`/`VERCEL_SCOPE: juca1`); guard explícito em `release.yml:85-91` rejeita `SITE_SUPABASE_DB_URL` que contenha `doufsxqlfjyuvxuezpln` (catálogo canônico) antes de qualquer DDL | — |
| 2 | Gate de 4 checks obrigatórios (`validate`, `cross-browser`, `Migrations and pgTAP`, `Build structural Graphify map`) + branch sempre atualizada | `RUNBOOK_RELEASE.md:7-8` | IMPLEMENTADO | `github_get_branch_protection(main)`: `required_status_checks.contexts = ["Build structural Graphify map","Migrations and pgTAP","validate","cross-browser"]`, `strict: true`. Nomes conferem com job ids/`name:` em `.github/workflows/quality.yml:20,147` (`validate`, `cross-browser` — sem `name:`, logo o check é o próprio job id), `.github/workflows/database.yml:20-21` (`name: Migrations and pgTAP`), `.github/workflows/graphify.yml:20-21` (`name: Build structural Graphify map`). `release.yml:51-74` espera os mesmos 4 nomes antes de aplicar qualquer migration | — |
| 3 | Integração Supabase aplica `site-supabase/supabase/migrations` no banco isolado | `RUNBOOK_RELEASE.md:9` | IMPLEMENTADO | `release.yml:79-103` (`supabase db push --workdir site-supabase --db-url ... --include-all`), precedido de guard de destino (item 1) | — (ref. `NOVO-RB-01` da auditoria 20/11, confirmado novamente) |
| 4 | `release.yml` consulta ledger administrativo pelo Management API e exige igualdade exata remoto × migrations versionadas; versão ausente, remota órfã, timeout ou erro bloqueiam | `RUNBOOK_RELEASE.md:10-11` | IMPLEMENTADO | `release.yml:104-130`: lista local (`find ... -name '*.sql'` → `expected-migration-versions.txt`) × `select version from supabase_migrations.schema_migrations` via `api.supabase.com/.../database/query` → `remote-migration-versions.txt`; `comm -3` captura os dois sentidos da divergência; `exit 1` em timeout (60×15s = 15 min) ou erro de curl/jq | — (ref. `PF-77` IMPLEMENTADO na auditoria 20/11, confirmado) |
| 5 | Deploy automático Git da Vercel desabilitado em `vercel.json`; workflow constrói exatamente o SHA validado e promove só após o ledger confirmado | `RUNBOOK_RELEASE.md:12-13` | IMPLEMENTADO | `vercel.json:3-5` (`"git": {"deploymentEnabled": false}`); `release.yml:150` (`deploy-vercel` com `needs: verify-db`); `release.yml:197-209` confere `readyState == READY` e `meta.githubCommitSha == $GITHUB_SHA` antes de promover | — |
| 6 | Smoke exige páginas públicas 200, rota desconhecida 404, crons sem segredo 401, CSP, `nosniff`, proteção contra framing, `/api/health` → `{"ok":true}` (config. do banco conferida antes da promoção; endpoint só devolve código do problema), feito antes e depois da promoção | `RUNBOOK_RELEASE.md:14-17` | IMPLEMENTADO | `scripts/smoke-deployment.mjs:84-123` confere todos os itens citados literalmente (linhas 85, 92, 97-100, 104-105, 110, 115, 120); `api/health.ts:17-29` nunca inclui URL/projeto/credencial no corpo, só `{ok:false, code}`; ordem no workflow: smoke do candidato (`release.yml:222-228`, antes de `vercel promote`) → promoção → smoke do domínio público e do alias `git-main` (`release.yml:282-294`, depois) | — |
| 7 | "Evidências ficam 90 dias" | `RUNBOOK_RELEASE.md:17-18` | IMPLEMENTADO | `release.yml:139` e `release.yml:361` (`retention-days: 90` nos dois `upload-artifact`, `db-verify-*` e `production-release-*`) | — |
| 8 | Segredo `SUPABASE_ACCESS_TOKEN`: PAT administrativo usado para consultar o ledger do projeto isolado | `RUNBOOK_RELEASE.md:21-22` | PARCIAL | Uso confirmado em `release.yml:108-109` (consulta ao ledger via Management API, exatamente como descrito); secret existe no repo (`github_list_actions_secrets`: `SUPABASE_ACCESS_TOKEN`, criado 23/09/2026). "Acesso somente aos projetos autorizados da conta" é propriedade do token no Supabase Management, não verificável por código — **NÃO VERIFICADO** (estado remoto: escopo do PAT) | DONO (ref. `PF-71` da auditoria 20/11: já apontava "ledger e inventário ainda com `SUPABASE_ACCESS_TOKEN`" como PARCIAL; situação inalterada) |
| 9 | Segredo `VERCEL_TOKEN`: token da conta/time que controla o projeto da Vercel | `RUNBOOK_RELEASE.md:23` | PARCIAL | Uso confirmado em todo o job `deploy-vercel` (`release.yml:166-320`) com `VERCEL_ORG_ID`/`VERCEL_PROJECT_ID` do projeto `juca1/promo-brindes-v1`; secret existe no repo (criado 23/09, atualizado 28/09/2026). Escopo real da conta/time não é verificável por código — **NÃO VERIFICADO** (estado remoto: Vercel) | DONO |
| 10 | "Rotacione ambos [`SUPABASE_ACCESS_TOKEN`, `VERCEL_TOKEN`] conforme `RUNBOOK_ROTACAO_SEGREDOS.md`" | `RUNBOOK_RELEASE.md:25-26` | **DIVERGÊNCIA** | `docs/RUNBOOK_ROTACAO_SEGREDOS.md` (48 linhas, lido na íntegra) declara escopo só "variáveis server-side da Vercel do projeto" e lista exatamente 6 segredos de runtime (`CRON_SECRET`, `SITE_REQUEST_HASH_SALT`, `RESEND_WEBHOOK_SECRET`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, credencial de serviço Supabase) mais a seção "O que este runbook não cobre" (`VITE_*`, `VERCEL_OIDC_TOKEN`). **Nenhuma linha menciona `SUPABASE_ACCESS_TOKEN` ou `VERCEL_TOKEN`** nem dá ordem de rotação para eles. O runbook de release manda seguir um documento que não contém o procedimento prometido | ENG (escrever o procedimento que falta em `RUNBOOK_ROTACAO_SEGREDOS.md`, ou apontar para outro runbook correto) |
| 11 | "Nunca use chaves do banco canônico nem exponha os valores em logs, artefatos ou variáveis `VITE_*`" | `RUNBOOK_RELEASE.md:26-27` | IMPLEMENTADO | `.env.example:2-28`: todas as 11 variáveis `VITE_*` são URLs públicas, chaves *publishable* ou flags — nenhuma parece segredo; `release.yml` nunca referencia `VITE_*` ao lidar com `SUPABASE_ACCESS_TOKEN`/`VERCEL_TOKEN`/`SITE_SUPABASE_DB_URL`; guard de destino (item 1) impede uso do projeto canônico `doufsxqlfjyuvxuezpln` neste pipeline | — |
| 12 | "Gate falhou: corrija em novo commit; não force promoção" | `RUNBOOK_RELEASE.md:30-31` | IMPLEMENTADO | `release.yml:51-74` bloqueia (`exit 1`) em qualquer gate `failure`/`cancelled`/`timed_out`/`action_required`; não há `workflow_dispatch` com bypass de gates (o único `workflow_dispatch` em `release.yml:6` ainda passa por `authorize-main` → `verify-db` → espera dos 4 checks) | — |
| 13 | "Migration não apareceu: verifique a integração Supabase e reconcilie o ledger pelo runbook específico" | `RUNBOOK_RELEASE.md:32-33` | IMPLEMENTADO | `docs/RUNBOOK_RECONCILIACAO_LEDGER.md` existe no repo; o comportamento de bloqueio por divergência de ledger é o mesmo verificado no item 4 | — |
| 14 | "Deploy falhou: a versão anterior continua servida, pois a promoção é posterior ao build" | `RUNBOOK_RELEASE.md:34-35` | IMPLEMENTADO | Ordem real em `release.yml`: `vercel build` (linha 191) → `vercel deploy --prebuilt --prod --skip-domain` cria candidato sem mexer no alias público (linha 194-199) → só então `vercel promote` (linha 227). Uma falha de build/deploy do candidato nunca chega a `promote`, então o alias de produção continua apontando para o deployment anterior | — |
| 15 | "Smoke falhou depois da promoção: faça rollback instantâneo na Vercel para a última implantação saudável, preserve os logs, e trate migrations só com migration corretiva aditiva; nunca reverta schema destrutivamente" | `RUNBOOK_RELEASE.md:36-38` | PARCIAL-VALIDAÇÃO | Código do rollback automático existe e está íntegro: `release.yml:245-245` (`if: failure() && steps.promote.outputs.attempted == 'true'`) restaura os dois aliases (produção e `git-main`) para os deployments capturados antes da promoção (`release.yml:168-181`) e confere o resultado; teste estrutural `tests/scripts/release-workflow.test.ts:15-61` trava a presença e a ordem desse bloco. **Nunca foi exercitado de verdade**: nas execuções de `release.yml` desde 20/11 (`github_list_runs_for_workflow`, 198 execuções no total), as falhas amostradas (`c93830fe`, run 45290616100, 23/11 23:38; `883ff959`, run 45058870620, 22/11 19:06) pararam no job `Verify DB migration and gates` (passo "Apply versioned migrations…", corrigido depois pelo PR #251) com `Build and deploy to Vercel production` como `skipped` — o job que contém o passo de rollback nunca chegou a rodar nessas amostras, e não foi encontrada execução em que o rollback saiu de `skipped`. "Migration corretiva aditiva" e "nunca destrutivo" são política operacional para humanos, sem gate automático que bloqueie uma migration destrutiva no pipeline | ENG (ref. `PF-93` da auditoria 20/11: "Ensaio do rollback automático — NÃO INICIADO — nunca exercitado"; nesta reverificação o código amadureceu, mas o ensaio real continua sem evidência — rebaixado para PARCIAL-VALIDAÇÃO) |
| 16 | Secrets do GitHub Actions usados por `release.yml` — lista completa | `RUNBOOK_RELEASE.md:20-27` (seção "Segredos do GitHub Actions") | **DIVERGÊNCIA** | A seção só documenta `SUPABASE_ACCESS_TOKEN` e `VERCEL_TOKEN`, mas `release.yml:83` também exige `SITE_SUPABASE_DB_URL` (`secrets.SITE_SUPABASE_DB_URL`) para aplicar migrations — sem ele o job falha explicitamente (`::error::SITE_SUPABASE_DB_URL ausente`). O secret existe no repo (`github_list_actions_secrets`: `SITE_SUPABASE_DB_URL`, criado 11/11/2026) e não está documentado nem em `RUNBOOK_RELEASE.md` nem no escopo de `RUNBOOK_ROTACAO_SEGREDOS.md` | ENG (ref. `NOVO-WF-02` da auditoria 20/11: "`SITE_SUPABASE_DB_URL` fora de lembrete, runbooks e preflight — PARCIAL"; gap confirmado ainda presente) |

## Divergências

1. **Item 10** — `RUNBOOK_RELEASE.md` manda rotacionar `SUPABASE_ACCESS_TOKEN` e
   `VERCEL_TOKEN` conforme `RUNBOOK_ROTACAO_SEGREDOS.md`, mas esse documento (lido na
   íntegra) não menciona nenhum dos dois nem dá qualquer procedimento para eles; seu
   escopo declarado é só variáveis server-side da Vercel usadas em runtime pela
   aplicação.
2. **Item 16** — a seção "Segredos do GitHub Actions" de `RUNBOOK_RELEASE.md` lista 2
   segredos; o workflow real depende de um terceiro (`SITE_SUPABASE_DB_URL`) que não
   aparece ali. Mesmo gap já registrado como `NOVO-WF-02` em 20/11, ainda não corrigido.

## Não verificado

- Escopo real de autorização do PAT `SUPABASE_ACCESS_TOKEN` ("acesso somente aos
  projetos autorizados da conta") — propriedade do token no Supabase Management,
  Management API não chamada nesta sessão.
- Escopo real do `VERCEL_TOKEN` ("token da conta/time que controla o projeto") —
  Vercel API não chamada nesta sessão (só os workflows já executados, lidos via GitHub).
- Cobertura exaustiva de todas as 198 execuções históricas de `release.yml`: a conclusão
  do item 15 usa uma amostra de 2 execuções que falharam após 20/11; não foi lida cada
  uma das 198 para excluir com certeza absoluta qualquer execução passada em que o
  rollback tenha disparado.
