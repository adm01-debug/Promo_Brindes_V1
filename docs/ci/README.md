# Workflows de CI — o que cada um faz

> **Gerado por `scripts/ci/render-workflow-docs.mjs`.** Não edite à mão: o CI roda
> `--check` e falha se este arquivo divergir do bloco `# docs:` de cada workflow.
> Para mudar o que está aqui, mude o bloco no YAML.

**22 workflows.**

| Workflow | Arquivo | Gatilho | O que prova | Quando falha | Quem é avisado | Custo/sem (min) | Falha (7 d) |
|---|---|---|---|---|---|---|---|
| Automação local | [`automation-local.yml`](../../.github/workflows/automation-local.yml) | PR para main, push em main e execução manual. | Contratos estáticos e suites locais de automação em fixtures isoladas. | O job falha; nenhum patch, commit, publicação ou deploy é executado. | O check fica vermelho no GitHub para o autor da PR e mantenedores. | — | — |
| Canonical catalog public contract | [`catalog-contract.yml`](../../.github/workflows/catalog-contract.yml) | agendado e dispatch manual | que a leitura publica de produtos do site devolve o contrato minimo (campos, ordenacao, limite) contra o banco do site | o contrato publico quebrou e o relatorio aponta o campo divergente | job summary e a issue aberta pelo proprio workflow | — | — |
| CI health report | [`ci-health.yml`](../../.github/workflows/ci-health.yml) | agendado e dispatch manual | a taxa de falha e o custo dos ultimos runs por workflow, para achar CI que gasta sem provar nada | o relatorio nao e publicado; nao bloqueia nada | job summary com a tabela e a issue de saude do CI | — | — |
| CodeQL security | [`codeql.yml`](../../.github/workflows/codeql.yml) | pull_request, push em main e varredura semanal agendada | que nao entrou padrao de injecao/segredo conhecido no JavaScript e TypeScript | achado de severidade alta aparece na aba Security e a PR fica vermelha | aba Security (alertas CodeQL) | — | — |
| Contexto para agentes de IA (de hora em hora) | [`contexto.yml`](../../.github/workflows/contexto.yml) | push em main que toque código, banco, scripts das automações ou docs/contexto/regras/manual/; de hora em hora (minuto 7); dispatch | branch contexto com docs/contexto/{codigo,supabase,regras}/ regerados das três fontes de verdade (código em main, banco do site, código+migrations+manual/) e docs/contexto/00-INDEX.md montado a partir dos manifests | falha fatal de produtor reprova o workflow; fontes com artefato publicam e as demais mantêm a última versão; erro de download impede a publicação | ninguém (a branch contexto é a prova; errors.md em supabase/ e erros_do_gerador em codigo/ listam seções com falha) | — | — |
| Cron comercial-alerts | [`cron-commercial-alerts.yml`](../../.github/workflows/cron-commercial-alerts.yml) | agendado a cada 10 minutos (2-59/10: fora do minuto 0, onde o GitHub atrasa ou descarta a execucao da fila) e dispatch manual | que `/api/commercial-alerts` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario | o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou | aba Actions e o resumo do job, com o status HTTP e o corpo da resposta | — | — |
| Cron watchdog | [`cron-cron-watchdog.yml`](../../.github/workflows/cron-cron-watchdog.yml) | agendado a cada 30 minutos (3,33: fora do minuto 0, que o GitHub descarta) e dispatch manual | que `/api/cron-watchdog` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario | o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou | aba Actions e o resumo do job, com o status HTTP e o corpo da resposta | — | — |
| Vigia externo dos crons (de hora em hora) | [`cron-external-check.yml`](../../.github/workflows/cron-external-check.yml) | agendado de hora em hora (minuto 41) e dispatch manual | de fora da Vercel, que os heartbeats dos crons do site no banco isolado continuam frescos e sem status 'late'/'failing' (inclusive o cron-watchdog) | cron atrasado mantem UMA issue 'Crons do site atrasados' com o conjunto atual | issue 'Crons do site atrasados', comentada so quando o conjunto muda e fechada quando tudo normaliza | — | — |
| Cron notifications | [`cron-notifications.yml`](../../.github/workflows/cron-notifications.yml) | agendado a cada 20 minutos (4-59/20: fora do minuto 0, onde o GitHub atrasa ou descarta a execucao da fila) e dispatch manual | que `/api/notifications` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario | o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou | aba Actions e o resumo do job, com o status HTTP e o corpo da resposta | — | — |
| Database drift (Advisor + grants/policies) | [`database-drift.yml`](../../.github/workflows/database-drift.yml) | diário às 05:37 UTC e workflow_dispatch, só na main; SEM gatilho de PR (decisão R8: segredo fora de job de PR) | resumo do run com o Security Advisor (segurança e performance) do banco do site e o diff de grants, policies (public, site_private, storage.objects, realtime.messages) e EXECUTE/security definer de funções entre o banco montado só com as migrations da main e produção (branch contexto); artefato database-drift-<run> | SUPABASE_ACCESS_TOKEN ausente no Environment automacao-main ou recusado (HTTP 401/403) deixa o job 1 vermelho; Supabase local que não sobe ou snapshot local que não roda deixam o job 2 vermelho | issue 'Banco do site: alerta do Security Advisor' (ERROR/WARN de segurança), fechada quando o Advisor zerar; issue 'Banco do site: produção diverge das migrations' só com scripts/database-drift-allowlist.json em modo abre-issue e retrato de produção confiável, fechada quando a diferença sumir | — | — |
| Isolated site database | [`database.yml`](../../.github/workflows/database.yml) | pull_request e push em main | que todas as migrations aplicam do zero no Postgres isolado e que as suites pgTAP do site passam | migration invalida ou pgTAP vermelho bloqueiam a PR | aba Actions e o resumo do job | — | — |
| Dependency review | [`dependency-review.yml`](../../.github/workflows/dependency-review.yml) | pull_request que altera manifesto de dependencia | que a mudanca de dependencia nao introduz vulnerabilidade conhecida nem licenca incompativel | a PR e bloqueada com o relatorio da dependencia culpada | comentario na PR | — | — |
| Graphify structural map | [`graphify.yml`](../../.github/workflows/graphify.yml) | pull_request e push em main | que o mapa estrutural do Graphify (graphify-out/graph.json) bate com o codigo do commit | o mapa fica defasado e bloqueia a PR | aba Actions e o resumo do job | — | — |
| Inventário do estado real (semanal) | [`inventario-estado-semanal.yml`](../../.github/workflows/inventario-estado-semanal.yml) | agendado (segunda 10:23 UTC) e dispatch | inventario/estado/banco.json regerado do banco do site (somente leitura, Management API) cruzado com o codigo | o job fica vermelho e o inventario nao e atualizado | PR automation/inventario-estado com o inventario novo | — | — |
| Lembrete da revisão mensal do banco | [`monthly-database-review.yml`](../../.github/workflows/monthly-database-review.yml) | agendado mensal e dispatch manual | a issue de revisao mensal do banco existe, com o roteiro de indices, RLS e crescimento de tabela | a issue nao e aberta e o roteiro do mes nao acontece | issue de revisao mensal do banco | — | — |
| Production drift detector | [`production-drift.yml`](../../.github/workflows/production-drift.yml) | agendado e dispatch manual | que o SHA publicado na Vercel e o da main (deploy parado ou rollback acidental aparece aqui) | issue de drift de producao com os dois SHAs | issue de drift de producao | — | — |
| Quality gate | [`quality.yml`](../../.github/workflows/quality.yml) | pull_request e push em main | lint, typecheck, testes com cobertura, e2e, performance budget, ledger de fechamento e os contratos estaticos (env, migration names, claims, persuasao); a segunda etapa repete o e2e em firefox e webkit | a PR fica vermelha e nao entra; push em main fica vermelho e o Release nao roda | aba Actions e o resumo do job; nenhuma notificacao ativa | — | — |
| Observação pós-release (60 min) | [`release-observation.yml`](../../.github/workflows/release-observation.yml) | workflow_run depois do Release terminar | que /api/health da producao responde em 60 min de janela depois de cada release | falha de health abre issue de incidente com o SHA e os codigos de status observados | issue de incidente pos-release | — | — |
| Release isolated database then Vercel | [`release.yml`](../../.github/workflows/release.yml) | dispatch manual (site pausado por decisao do dono; sem gasto de runner por push) | que o SHA da main no isolado do site bate com a URL publicada na Vercel e que as migrations estao aplicadas | a producao nao recebe o deploy e a issue de release fica aberta com o motivo | comentario na conclusao do job e a Observacao pos-release | — | — |
| Secrets rotation reminder | [`secrets-rotation-reminder.yml`](../../.github/workflows/secrets-rotation-reminder.yml) | agendado e dispatch manual | a issue de rotacao de segredos existe com a data da ultima troca de cada secret | a issue nao e aberta e a rotacao fica esquecida | issue de rotacao de segredos | — | — |
| Branches e refs órfãs (semanal) | [`stale-branches.yml`](../../.github/workflows/stale-branches.yml) | semanal agendado | quais branches paradas e refs orfas existem, com o commit de cada uma (nunca apaga: o relatorio e a prova de que o trabalho existe antes de qualquer limpeza) | o relatorio nao e publicado e a limpeza do mes seguinte fica sem base | issue de branches orfas | — | — |
| Workflow lint | [`workflows-lint.yml`](../../.github/workflows/workflows-lint.yml) | pull_request que toca .github/workflows | que os workflows passam no actionlint (sintaxe, expressoes e nomes de contexto validos) | a PR fica vermelha e o workflow quebrado nao entra na main | aba Actions e o resumo do job | — | — |

## Detalhe

### Automação local (`automation-local.yml`)

- **Gatilho:** PR para main, push em main e execução manual.
- **O que prova:** Contratos estáticos e suites locais de automação em fixtures isoladas.
- **Quando falha:** O job falha; nenhum patch, commit, publicação ou deploy é executado.
- **Quem é avisado:** O check fica vermelho no GitHub para o autor da PR e mantenedores.

### Canonical catalog public contract (`catalog-contract.yml`)

- **Gatilho:** agendado e dispatch manual
- **O que prova:** que a leitura publica de produtos do site devolve o contrato minimo (campos, ordenacao, limite) contra o banco do site
- **Quando falha:** o contrato publico quebrou e o relatorio aponta o campo divergente
- **Quem é avisado:** job summary e a issue aberta pelo proprio workflow

### CI health report (`ci-health.yml`)

- **Gatilho:** agendado e dispatch manual
- **O que prova:** a taxa de falha e o custo dos ultimos runs por workflow, para achar CI que gasta sem provar nada
- **Quando falha:** o relatorio nao e publicado; nao bloqueia nada
- **Quem é avisado:** job summary com a tabela e a issue de saude do CI

### CodeQL security (`codeql.yml`)

- **Gatilho:** pull_request, push em main e varredura semanal agendada
- **O que prova:** que nao entrou padrao de injecao/segredo conhecido no JavaScript e TypeScript
- **Quando falha:** achado de severidade alta aparece na aba Security e a PR fica vermelha
- **Quem é avisado:** aba Security (alertas CodeQL)

### Contexto para agentes de IA (de hora em hora) (`contexto.yml`)

- **Gatilho:** push em main que toque código, banco, scripts das automações ou docs/contexto/regras/manual/; de hora em hora (minuto 7); dispatch
- **O que prova:** branch contexto com docs/contexto/{codigo,supabase,regras}/ regerados das três fontes de verdade (código em main, banco do site, código+migrations+manual/) e docs/contexto/00-INDEX.md montado a partir dos manifests
- **Quando falha:** falha fatal de produtor reprova o workflow; fontes com artefato publicam e as demais mantêm a última versão; erro de download impede a publicação
- **Quem é avisado:** ninguém (a branch contexto é a prova; errors.md em supabase/ e erros_do_gerador em codigo/ listam seções com falha)

### Cron comercial-alerts (`cron-commercial-alerts.yml`)

- **Gatilho:** agendado a cada 10 minutos (2-59/10: fora do minuto 0, onde o GitHub atrasa ou descarta a execucao da fila) e dispatch manual
- **O que prova:** que `/api/commercial-alerts` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario
- **Quando falha:** o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou
- **Quem é avisado:** aba Actions e o resumo do job, com o status HTTP e o corpo da resposta

### Cron watchdog (`cron-cron-watchdog.yml`)

- **Gatilho:** agendado a cada 30 minutos (3,33: fora do minuto 0, que o GitHub descarta) e dispatch manual
- **O que prova:** que `/api/cron-watchdog` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario
- **Quando falha:** o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou
- **Quem é avisado:** aba Actions e o resumo do job, com o status HTTP e o corpo da resposta

### Vigia externo dos crons (de hora em hora) (`cron-external-check.yml`)

- **Gatilho:** agendado de hora em hora (minuto 41) e dispatch manual
- **O que prova:** de fora da Vercel, que os heartbeats dos crons do site no banco isolado continuam frescos e sem status 'late'/'failing' (inclusive o cron-watchdog)
- **Quando falha:** cron atrasado mantem UMA issue 'Crons do site atrasados' com o conjunto atual
- **Quem é avisado:** issue 'Crons do site atrasados', comentada so quando o conjunto muda e fechada quando tudo normaliza

### Cron notifications (`cron-notifications.yml`)

- **Gatilho:** agendado a cada 20 minutos (4-59/20: fora do minuto 0, onde o GitHub atrasa ou descarta a execucao da fila) e dispatch manual
- **O que prova:** que `/api/notifications` e invocado com o `CRON_SECRET` mesmo com a Vercel no plano Hobby, que so aceita cron diario
- **Quando falha:** o job fica vermelho quando a rota responde 401 (segredo divergente), 503 ou outro status fora de 200; com o site pausado na Vercel (DEPLOYMENT_PAUSED) sai aviso amarelo e a rotina nao rodou
- **Quem é avisado:** aba Actions e o resumo do job, com o status HTTP e o corpo da resposta

### Database drift (Advisor + grants/policies) (`database-drift.yml`)

- **Gatilho:** diário às 05:37 UTC e workflow_dispatch, só na main; SEM gatilho de PR (decisão R8: segredo fora de job de PR)
- **O que prova:** resumo do run com o Security Advisor (segurança e performance) do banco do site e o diff de grants, policies (public, site_private, storage.objects, realtime.messages) e EXECUTE/security definer de funções entre o banco montado só com as migrations da main e produção (branch contexto); artefato database-drift-<run>
- **Quando falha:** SUPABASE_ACCESS_TOKEN ausente no Environment automacao-main ou recusado (HTTP 401/403) deixa o job 1 vermelho; Supabase local que não sobe ou snapshot local que não roda deixam o job 2 vermelho
- **Quem é avisado:** issue 'Banco do site: alerta do Security Advisor' (ERROR/WARN de segurança), fechada quando o Advisor zerar; issue 'Banco do site: produção diverge das migrations' só com scripts/database-drift-allowlist.json em modo abre-issue e retrato de produção confiável, fechada quando a diferença sumir

### Isolated site database (`database.yml`)

- **Gatilho:** pull_request e push em main
- **O que prova:** que todas as migrations aplicam do zero no Postgres isolado e que as suites pgTAP do site passam
- **Quando falha:** migration invalida ou pgTAP vermelho bloqueiam a PR
- **Quem é avisado:** aba Actions e o resumo do job

### Dependency review (`dependency-review.yml`)

- **Gatilho:** pull_request que altera manifesto de dependencia
- **O que prova:** que a mudanca de dependencia nao introduz vulnerabilidade conhecida nem licenca incompativel
- **Quando falha:** a PR e bloqueada com o relatorio da dependencia culpada
- **Quem é avisado:** comentario na PR

### Graphify structural map (`graphify.yml`)

- **Gatilho:** pull_request e push em main
- **O que prova:** que o mapa estrutural do Graphify (graphify-out/graph.json) bate com o codigo do commit
- **Quando falha:** o mapa fica defasado e bloqueia a PR
- **Quem é avisado:** aba Actions e o resumo do job

### Inventário do estado real (semanal) (`inventario-estado-semanal.yml`)

- **Gatilho:** agendado (segunda 10:23 UTC) e dispatch
- **O que prova:** inventario/estado/banco.json regerado do banco do site (somente leitura, Management API) cruzado com o codigo
- **Quando falha:** o job fica vermelho e o inventario nao e atualizado
- **Quem é avisado:** PR automation/inventario-estado com o inventario novo

### Lembrete da revisão mensal do banco (`monthly-database-review.yml`)

- **Gatilho:** agendado mensal e dispatch manual
- **O que prova:** a issue de revisao mensal do banco existe, com o roteiro de indices, RLS e crescimento de tabela
- **Quando falha:** a issue nao e aberta e o roteiro do mes nao acontece
- **Quem é avisado:** issue de revisao mensal do banco

### Production drift detector (`production-drift.yml`)

- **Gatilho:** agendado e dispatch manual
- **O que prova:** que o SHA publicado na Vercel e o da main (deploy parado ou rollback acidental aparece aqui)
- **Quando falha:** issue de drift de producao com os dois SHAs
- **Quem é avisado:** issue de drift de producao

### Quality gate (`quality.yml`)

- **Gatilho:** pull_request e push em main
- **O que prova:** lint, typecheck, testes com cobertura, e2e, performance budget, ledger de fechamento e os contratos estaticos (env, migration names, claims, persuasao); a segunda etapa repete o e2e em firefox e webkit
- **Quando falha:** a PR fica vermelha e nao entra; push em main fica vermelho e o Release nao roda
- **Quem é avisado:** aba Actions e o resumo do job; nenhuma notificacao ativa

### Observação pós-release (60 min) (`release-observation.yml`)

- **Gatilho:** workflow_run depois do Release terminar
- **O que prova:** que /api/health da producao responde em 60 min de janela depois de cada release
- **Quando falha:** falha de health abre issue de incidente com o SHA e os codigos de status observados
- **Quem é avisado:** issue de incidente pos-release

### Release isolated database then Vercel (`release.yml`)

- **Gatilho:** dispatch manual (site pausado por decisao do dono; sem gasto de runner por push)
- **O que prova:** que o SHA da main no isolado do site bate com a URL publicada na Vercel e que as migrations estao aplicadas
- **Quando falha:** a producao nao recebe o deploy e a issue de release fica aberta com o motivo
- **Quem é avisado:** comentario na conclusao do job e a Observacao pos-release

### Secrets rotation reminder (`secrets-rotation-reminder.yml`)

- **Gatilho:** agendado e dispatch manual
- **O que prova:** a issue de rotacao de segredos existe com a data da ultima troca de cada secret
- **Quando falha:** a issue nao e aberta e a rotacao fica esquecida
- **Quem é avisado:** issue de rotacao de segredos

### Branches e refs órfãs (semanal) (`stale-branches.yml`)

- **Gatilho:** semanal agendado
- **O que prova:** quais branches paradas e refs orfas existem, com o commit de cada uma (nunca apaga: o relatorio e a prova de que o trabalho existe antes de qualquer limpeza)
- **Quando falha:** o relatorio nao e publicado e a limpeza do mes seguinte fica sem base
- **Quem é avisado:** issue de branches orfas

### Workflow lint (`workflows-lint.yml`)

- **Gatilho:** pull_request que toca .github/workflows
- **O que prova:** que os workflows passam no actionlint (sintaxe, expressoes e nomes de contexto validos)
- **Quando falha:** a PR fica vermelha e o workflow quebrado nao entra na main
- **Quem é avisado:** aba Actions e o resumo do job

## O que NÃO é bug

> Comportamentos que parecem erros mas são design intencional.
> Cada item vem do bloco `# nao-e-bug:` do YAML do workflow.

| Workflow | Situação | Por quê não é bug |
|---|---|---|
| [`contexto.yml`](../../.github/workflows/contexto.yml) | **sem-commit** | "nada mudou" no publicar significa que nenhuma das três fontes mudou desde a última publicação |
| [`contexto.yml`](../../.github/workflows/contexto.yml) | **metricas** | métricas/manifests do banco aguardam 60 min desde a coleta publicada; commits de código não reiniciam o prazo; data ausente/inválida/futura e mudanças de saúde/estado do índice publicam sem espera |
| [`contexto.yml`](../../.github/workflows/contexto.yml) | **banco-pulado** | sem o secret SITE_SUPABASE_DB_URL o job do banco sai verde com aviso e a pasta supabase/ fica como estava |
| [`contexto.yml`](../../.github/workflows/contexto.yml) | **sem-grafo** | o grafo do graphify só entra no dispatch com graphify=true (npm ci + pip a cada hora não se paga) |
| [`database-drift.yml`](../../.github/workflows/database-drift.yml) | **advisor-indisponivel** | endpoint /advisors fora do ar (5xx, timeout) vira 'Advisor indisponível' no resumo, sem issue |
| [`database-drift.yml`](../../.github/workflows/database-drift.yml) | **so-relatorio** | no primeiro mês (allowlist em modo so-relatorio) o diff só vai para o resumo e o artefato, nunca para issue |
| [`database-drift.yml`](../../.github/workflows/database-drift.yml) | **retrato-nao-confiavel** | retrato de produção com mais de 6 h, sem idade ou sem a última migration da main no ledger (release pendente) mostra o diff marcado e não abre issue |
| [`database-drift.yml`](../../.github/workflows/database-drift.yml) | **diff-da-plataforma** | Supabase local (CLI) e hospedado diferem em grants padrão da plataforma; essas linhas entram na allowlist |
| [`inventario-estado-semanal.yml`](../../.github/workflows/inventario-estado-semanal.yml) | **sem-pr** | inventario sem mudanca de conteudo (so carimbo de data ou telemetria de 7 dias) nao abre PR |
| [`inventario-estado-semanal.yml`](../../.github/workflows/inventario-estado-semanal.yml) | **checks-action-required** | PR aberto com GITHUB_TOKEN nasce com os checks travados; o passo seguinte os libera |
| [`quality.yml`](../../.github/workflows/quality.yml) | **cobertura-baixa** | o limiar de cobertura e o do vitest.config, nao um numero escolhido aqui |
| [`quality.yml`](../../.github/workflows/quality.yml) | **cross-browser-lento** | a etapa cross-browser espera o validate terminar e leva ~9 min; PR sem ela fica BLOCKED por tempo, nao por erro |
| [`release.yml`](../../.github/workflows/release.yml) | **sem-mudanca** | main sem migration nova ainda publica o front; a verificacao de banco passa sem aplicar nada |
