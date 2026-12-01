# Reverificação cética — lote code:scripts-comandos (29/11/2026)

> Papel: CÉTICO. Tenta refutar as conclusões de outro agente para os seis itens abaixo, lida
> contra o código de hoje (`main`; a pasta de trabalho desta sessão já estava em `85fdace`,
> adiante do `3a436b1` do brief — os commits entre os dois são todos reverificações céticas de
> lotes anteriores desta mesma leva, nenhum toca os arquivos discutidos aqui). Base da auditoria
> anterior: `a9dab6d` (20/11). Nenhuma conclusão foi corrigida — todas se sustentam.

## code:scripts-comandos#1 — Três workflows agendados desativados manualmente desde 16/11, sem registro

**Conclusão do outro agente:** DIVERGÊNCIA.

**Tentativa de refutação:** tentei achar um registro da decisão de desligar `ci-health.yml`,
`inventario-estado-semanal.yml` e `stale-branches.yml`, e tentei achar evidência de que eles
continuam rodando apesar do estado reportado.

- `github_list_workflows` (leitura, MCP `GITHUB - MCP - FOREVER`) confirma hoje os três
  `state":"disabled_manually"`, com os mesmos timestamps do outro agente: `ci-health.yml`
  (`updated_at":"2026-11-16T18:33:49-03:00"`), `inventario-estado-semanal.yml`
  (`18:33:52`), `stale-branches.yml` (`18:33:50"`). Os três `cron:` continuam presentes no
  código (`ci-health.yml:6`, `stale-branches.yml:6`, `inventario-estado-semanal.yml:27`), ou
  seja, o desligamento é só no painel do GitHub, não uma remoção do agendamento no YAML.
- `git log --oneline a9dab6d..HEAD -- .github/workflows/` não toca nenhum dos três arquivos
  (só `release.yml` e `quality.yml`, por outros motivos), então a divergência já existia na
  base de 20/11 e segue intacta.
- Busquei registro da decisão com termos adicionais aos do outro agente — `grep -rniE
  "disabled_manually|desativad|deslig|pausad|desabilitad"` em `docs/`, `AGENTS.md` e
  `docs/agentes/*.md` — e nenhuma ocorrência menciona esses três workflows especificamente
  (as ocorrências que aparecem são sobre feature flags, Web Analytics, secret scanning etc.,
  assuntos diferentes). Confirma "sem registro".
- Não encontrei PR nem issue sobre o desligamento: `github_list_pull_requests` (state=all,
  acessível via MCP) e a lista de branches `automation/*` (`git ls-remote origin
  'refs/heads/automation/*'` = vazio) não trazem nada relacionado.

**Veredito:** MANTIDO. DIVERGÊNCIA confirmada: os três workflows estão desativados no GitHub
desde 16/11 (mesmos timestamps), os YAMLs continuam prometendo os crons, e nenhum documento ou
PR registra a decisão.

## code:scripts-comandos#2 — Contexto prometido a cada 10 min, mas roda de hora em hora

**Conclusão do outro agente:** DIVERGÊNCIA.

**Tentativa de refutação:** tentei achar uma atualização recente que tivesse corrigido o cron
de volta para 10 min, ou que tivesse alinhado os textos para "hora em hora", e tentei achar se a
mudança para 1x/hora tinha sido registrada em algum lugar que tornasse "sem registro" uma
alegação errada.

- `.github/workflows/contexto.yml:49` tem `cron: '7 * * * *'` (hora em hora, minuto 7) — igual
  ao citado. O nome do workflow (linha 11) continua `"Contexto para agentes de IA (10 min)"` e o
  cabeçalho de comentário (linha 2) continua dizendo "a cada 10 min", confirmado também por
  `github_list_workflows` (nome remoto idêntico).
- `AGENTS.md:15,74` e `docs/agentes/contexto-agentes.md:21,38` continuam afirmando "10 minutos"
  sem ressalva — nenhum commit entre `a9dab6d` e `HEAD` toca esses trechos.
  (`git log --oneline a9dab6d..HEAD -- AGENTS.md docs/agentes/contexto-agentes.md` = vazio).
- Encontrei a origem da mudança, que o outro agente já tinha citado (`713ebe4`): o commit
  **`15d0af6`** ("chore: contexto agendado de 10 min para 1x/hora (#140)", 14/11) trocou
  `7-57/10 * * * *` por `7 * * * *` deliberadamente, com motivo explícito no corpo do commit
  ("Alivia a fila de jobs simultâneos do GitHub Actions da conta"). Isso é uma decisão real e
  intencional — mas é registro só no commit/comentário do YAML, nunca propagado para
  `AGENTS.md`, `docs/agentes/contexto-agentes.md` nem para o nome do workflow, que é exatamente
  a divergência apontada (texto para humano/agente promete 10 min; o código entrega 1x/hora).
  Não encontrei nenhum commit posterior que tenha feito essa propagação.
- Confirmei a cadência real na branch `contexto`: os commits de hoje (`git log origin/contexto
  --oneline`) mostram regenerações espaçadas por mais de uma hora (ex.: `6d9d451` @ `main
  3a436b1`), consistente com cron horário, não de 10 em 10 minutos.

**Veredito:** MANTIDO. DIVERGÊNCIA confirmada, com uma correção de nuance: a mudança de cadência
foi uma decisão real e justificada (aliviar a fila do GitHub Actions, commit `15d0af6`/PR #140),
não um desligamento acidental — mas essa decisão nunca chegou a `AGENTS.md`, a
`docs/agentes/contexto-agentes.md` nem ao nome do workflow, que ainda prometem "10 min". O
`o_que_falta` do outro agente (alinhar textos/nome, ou devolver o cron a 10 min, mudança de
workflow sob regra 8) continua correto.

## code:scripts-comandos#4 — README.md truncado desde 27/09

**Conclusão do outro agente:** DIVERGÊNCIA.

**Tentativa de refutação:** tentei achar conteúdo além da linha 25, e tentei achar se o commit
`a8000ad` tinha movido as seções para outro arquivo em vez de apagá-las.

- `wc -l README.md` = 25 hoje, e a linha 25 é `## Verificações` sem nenhuma linha depois — igual
  ao relatado. `git log --oneline a9dab6d..HEAD -- README.md` = vazio: nenhum commit desde 20/11
  tocou o arquivo.
- `git show a8000ad^:README.md | wc -l` = 116, confirmando que a versão anterior ao commit tinha
  ~90 linhas a mais. Procurei se esse conteúdo foi movido para outro arquivo em vez de apagado —
  `git show a8000ad` (diff completo do README) mostra remoção pura, sem arquivo novo
  correspondente criado no mesmo commit; não há `docs/VERIFICACOES.md` nem equivalente no repo
  hoje (`ls docs/ | grep -i verifica` só acha `docs/RUNBOOK_VERIFICACAO_DB.md`, sobre banco, não
  sobre os comandos de verificação do README).
- Os comandos citados como perdidos continuam existindo no `package.json` de hoje
  (`check:performance-budget`, `test:e2e`, `graph:check`/`graph:update`/`graph:query` via
  `scripts/graphify.mjs`), ou seja, o README ficou desatualizado em relação a comandos que
  seguem válidos — não é um caso de comandos removidos que tornariam a restauração obsoleta.

**Veredito:** MANTIDO. DIVERGÊNCIA confirmada: o README continua truncado em "## Verificações"
vazio, sem nenhum commit desde 20/11 que o tenha tocado, e o conteúdo perdido em `a8000ad` não foi
movido para outro arquivo — foi apagado.

## code:scripts-comandos#5 — Alias `npm run ci:local` ausente

**Conclusão do outro agente:** NÃO INICIADO.

**Tentativa de refutação:** busquei o alias com termos adicionais aos do outro agente e conferi
se `npm run check` já é, na prática, equivalente ao gate `validate`.

- Termos buscados (além dos do outro agente): `reproduce.mjs`, `reproduz.*ci`, `mesma.*ci`,
  `igual.*CI`, `replica.*ci` em `scripts/*.mjs` e `package.json` — nenhuma ocorrência; não existe
  `scripts/reproduce.mjs` nem script equivalente (`ls scripts/ | grep -i reprod` vazio).
- Comparei `package.json:29` (`check`) linha a linha com o job `validate` de `quality.yml`: o
  `validate` roda, além do `check`, `npm audit` (três chamadas, linhas 44/50/53), `npm run
  ledger:check` (:54), `AGENT_INSTRUCTIONS_BASE=FETCH_HEAD node
  scripts/validate-agent-instructions.mjs` (:58, com comparação contra uma base, que `npm run
  agents:instructions:check` dentro do `check` não faz), `npm run test:coverage` (:93, com
  thresholds de cobertura) e uma segunda chamada de `check:performance-budget` com variáveis de
  ambiente de produção simulada (:94-110) e rejeição de sourcemap (:112). Nenhuma dessas seis
  etapas está no alias `check`, confirmando que ele não é equivalente ao gate completo.
- `npm run check` em si já executa `build` e `test:e2e` (linha 29), então mesmo um alias que só
  chamasse `check` ainda ficaria mais barato que o `validate` real — reforça que falta algo
  dedicado, não que `check` já cumpra o papel sob outro nome.

**Veredito:** MANTIDO. NÃO INICIADO confirmado: não existe alias `ci:local` (nem equivalente sob
outro nome) que reproduza o gate `validate` inteiro; `check` é um subconjunto real, faltando
`ledger:check`, a validação de instruções com base e a cobertura/budget extra do CI.

## code:scripts-comandos#6 — `npm run db:principal:schema-doc` ausente

**Conclusão do outro agente:** NÃO INICIADO.

**Tentativa de refutação:** busquei o script com termos adicionais e conferi se algum script
existente já cobre esse dump sob outro nome.

- Termos buscados (além dos do outro agente): `doufsxqlfjyuvxuezpln` (ref do projeto canônico)
  em `scripts/`, `package.json` e `.github/workflows/` — aparece em
  `scripts/validate-site-supabase-target.mjs`, `scripts/inventario/gerar-banco.mjs`,
  `scripts/check-catalog-public-contract.mjs`, `scripts/supabase_snapshot/README.md`,
  `contexto.yml` e `release.yml`; nenhum desses faz dump de schema — são guarda de alvo,
  inventário do banco **isolado**, contrato das views públicas e guarda de migration,
  respectivamente (confirmado lendo cada um por nome).
- O único `schema-doc` real do repo é `db:site:schema-doc`
  (`package.json:56` → `scripts/generate-database-schema-doc.mjs`), que gera
  `docs/DATABASE_SCHEMA.md` a partir de `pg_constraint` do banco **local/isolado**
  (`site-supabase`), não do canônico — confirmado pelo próprio texto do script
  (`scripts/generate-database-schema-doc.mjs:62`: "a partir de `pg_constraint` no banco local")
  e por `.github/workflows/database.yml:67-69`, que só o roda contra o banco isolado.
- `docs/sql/canonical-principal/` tem só os 4 SQLs pendentes já citados pelo outro agente
  (confirmei a listagem: `URGENTE_revogar_mcp_kv_get.sql`,
  `pendente_consolidar_policy_system_settings.sql`, `pendente_dropar_pg_graphql.sql`,
  `pendente_indices_fk_kit.sql`) e nenhum dump de schema.

**Veredito:** MANTIDO. NÃO INICIADO confirmado: existe dump de schema só para o banco isolado do
site (`db:site:schema-doc`), nenhum para o canônico; `docs/sql/canonical-principal/` só tem SQLs
pendentes, sem dump.

## code:scripts-comandos#8 — Teste de contrato dos nomes de gate ausente

**Conclusão do outro agente:** NÃO INICIADO.

**Tentativa de refutação:** busquei o teste com termos adicionais e conferi se algum teste
existente já cobre essa comparação de nomes sob outro arquivo.

- `ls tests/workflow-gates.node.mjs` confirma inexistência.
- Termos adicionais buscados e sem ocorrência: `requiredChecks`, `required_status_checks`,
  `gate.*contrato`, `branch_protection.*test`, `checks.*obrigator` em `tests/` e `scripts/`.
- `required=('validate' 'cross-browser' 'Migrations and pgTAP' 'Build structural Graphify
  map')` continua só em `release.yml:53`; os nomes de job `Migrations and pgTAP` e `Build
  structural Graphify map` não aparecem em nenhum arquivo de teste (`grep -rln` em `tests/`,
  `scripts/`, `e2e/`, `src/` retorna vazio para ambas as strings fora do próprio `.github/`).
- `tests/scripts/release-workflow.test.ts` tem 5 `it(...)` (linhas 9, 15, 25, 39, 54 — confirmado
  lendo o arquivo), todos sobre o comportamento de release (Web Analytics, smoke/rollback, alias
  git-main, migration fora de ordem), nenhum sobre a lista de gates/nomes de job.

**Veredito:** MANTIDO. NÃO INICIADO confirmado: não existe teste que compare o `required=(...)`
de `release.yml` com os nomes de job reais de `quality.yml`/`database.yml`/`graphify.yml`, nem
sob outro nome de arquivo.

## Resumo

| ID | Veredito do cético | Estado correto |
|---|---|---|
| code:scripts-comandos#1 | MANTIDO | DIVERGÊNCIA |
| code:scripts-comandos#2 | MANTIDO | DIVERGÊNCIA |
| code:scripts-comandos#4 | MANTIDO | DIVERGÊNCIA |
| code:scripts-comandos#5 | MANTIDO | NÃO INICIADO |
| code:scripts-comandos#6 | MANTIDO | NÃO INICIADO |
| code:scripts-comandos#8 | MANTIDO | NÃO INICIADO |

Nenhuma das seis conclusões foi refutada. Única nuance acrescentada: no item #2, a mudança de
cadência de 10 min para 1x/hora foi uma decisão real e justificada (commit `15d0af6`/PR #140,
"aliviar a fila de jobs simultâneos do GitHub Actions"), não um drift acidental — mas essa decisão
nunca foi propagada para `AGENTS.md`, `docs/agentes/contexto-agentes.md` ou o nome do workflow, o
que mantém a DIVERGÊNCIA como o rótulo correto.
