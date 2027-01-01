# Automação local — Promo_Brindes_V1

O dispatcher `scripts/automation.mjs` liga as suites, o motor de manutenção e o adaptador de grafo. O perfil versionado `scripts/automation.config.json` é a fonte dos aliases e do registro exato de scripts. Apenas ferramentas determinísticas locais: não há chamadas de IA nem cobrança de API de IA. O CI usa minutos do GitHub Actions sujeitos ao plano da conta; execução local usa os recursos da máquina.

## Comandos

| Alias                        | Comando executado                                       | Efeito                                                                                |
| ---------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `automation:doctor`          | `node scripts/automation.mjs doctor`                    | Verifica arquivos, aliases, registros e instalação local de hooks.                    |
| `automation:test`            | `node scripts/automation.mjs test`                      | Roda exclusivamente as suites registradas abaixo.                                     |
| `automation:check`           | `node scripts/automation.mjs check --ref HEAD`          | Inspeciona a referência HEAD em worktree isolada.                                     |
| `automation:heal`            | `node scripts/automation.mjs heal --ref origin/main`    | Propõe e valida correções limitadas a partir de origin/main; não faz push.            |
| `automation:nightly`         | `node scripts/automation.mjs nightly --ref origin/main` | Atualiza o grafo e tenta manutenção isolada; relata as duas falhas independentemente. |
| `automation:graph`           | `node scripts/automation.mjs graph`                     | Encaminha subcomandos do grafo; acrescente status, query, path ou explain.            |
| `automation:status`          | `node scripts/automation.mjs graph status`              | Mostra a situação local do grafo.                                                     |
| `automation:install-hooks`   | `node scripts/automation.mjs install-hooks`             | Instala pontes locais reversíveis, encadeando hooks originais.                        |
| `automation:uninstall-hooks` | `node scripts/automation.mjs uninstall-hooks`           | Restaura o hooksPath anterior, recusando sobrescrever alteração de terceiros.         |

O comando estático para CI é `node scripts/automation.mjs doctor --static`. Ele verifica contratos; não comprova merge, execução remota, timer ou ponte instalada. `doctor` sem `--static` também exige a instalação local. Ausência de dependência é erro explícito; o dispatcher não instala pacotes automaticamente.

## Gatilhos e ativação

| Gatilho                                                  | Cadeia real de execução                                                                                                                                                          | Ativação                                                                                                                                                                                                              |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR para main / push em main / dispatch                   | `.github/workflows/automation-local.yml` → `doctor --static` → `test` → suites exatas do perfil                                                                                  | Workflow versionado; atividade remota depende de publicação/merge e run observado.                                                                                                                                    |
| pre-commit com tooling staged                            | Ponte privada → hook original → `automation.mjs hook pre-commit` → suites registradas                                                                                            | `automation:install-hooks` instala por clone; não há script `prepare` que o instale.                                                                                                                                           |
| pre-push                                                 | Ponte privada → hook original → doctor local → suites registradas                                                                                                                | A mesma instalação local; erro bloqueia a operação.                                                                                                                                                                   |
| Fontes staged / post-commit / post-merge / post-checkout | Ponte privada → hook original → adaptador de grafo marca estado sujo                                                                                                             | Não reconstrói grafo durante commit nem altera staging.                                                                                                                                                               |
| Noturno local, previsto 04:30                            | `repo-maintenance.service` → `repo-automation-nightly` → `repo-automation nightly` → `central.mjs` → suites do snapshot → nightly do snapshot → graph ensure + motor bridge heal | Configuração do timer fica fora do repositório, sob responsabilidade do runtime local. A cadeia instalada usa o snapshot aprovado antes do merge; presença dos arquivos versionados não comprova serviço/timer ativo. |

A ponte privada fica em `.tools/repo-automation/`. Este repositório não usa Husky nem script `prepare` (não há `.husky/` versionado nem `prepare` no `package.json`); se um clone tiver hooks próprios, a ponte encadeia o original em vez de substituí-lo. Preserva erros, argumentos e stdin dos hooks originais, incluindo commit-msg. Para reverter, use `automation:uninstall-hooks`. `nightly.command` declara o comando real do core. O timer instalado usa o snapshot aprovado por projeto antes do merge; o alias `automation:nightly` chama o core versionado manualmente após integração. Não há callback shell redundante no repositório nem `nightly.file` fictício. A existência do perfil não comprova agendamento ativo. O runtime deve conferir `systemctl --user status` e a cadeia do callback instalado antes de declarar o timer ativo.

## Suites efetivamente executadas

Fonte: `testSuites` em `scripts/automation.config.json`.

- `scripts/automation.unit.mjs`
- `scripts/maintenance/maintenance.unit.mjs`
- `scripts/graphify-local.unit.mjs`
- `tests/validate-visual-approvals.node.mjs` (guarda do registro de aprovação visual)
- `tests/validate-commercial-claims.node.mjs` (guarda do inventário de afirmações)
- `tests/validate-persuasion-limits.node.mjs` (guarda dos limites de persuasão)
- `tests/validate-voice.node.mjs` (guarda de `scripts/validate-voice.mjs`, o guia de voz)
- `tests/metrics-weekly.node.mjs` (guarda de `scripts/metrics/weekly.mjs`, a linha de base semanal)
- `tests/content-import-sheet.node.mjs` (guarda de `scripts/content/import-sheet.mjs`, o importador de planilha)
- `tests/generate-product-seo.node.mjs` (guarda de `scripts/generate-product-seo.mjs`, o gerador do SEO dos produtos)
- `tests/metrics-convince.node.mjs` (guarda de `scripts/metrics/convince.mjs`, a métrica "o produto convence?")
- `tests/encode-and-upload.node.mjs` (guarda de `scripts/media/encode-and-upload.mjs`, o pipeline de vídeo de uso)
- `tests/draft-life-guard.node.mjs` (guarda de `scripts/content/draft-life-guard.mjs`, o verificador do rascunho de vida do brinde)

As três primeiras usam fixtures descartáveis e não executam os scripts operacionais do inventário. O motor mantém isolamento de rede, validações obrigatórias, escopo e quotas; um gate herdado vermelho bloqueia o patch. Nenhuma referência, tipo gerado, configuração de produção ou regra de negócio é alterada para forçar verde. O grafo usa o perfil específico `graphify.local.json`; seu estado local fica em `.tools/graphify/local-state/`.

## Registro exato dos demais scripts

Registros do próprio pipeline (`kind` diferente de `legacy`), executados pelo dispatcher:

| Arquivo exato                         | Registro | Invocação                                       |
| ------------------------------------- | -------- | ----------------------------------------------- |
| `scripts/automation.mjs`              | `core`   | `node scripts/automation.mjs doctor`            |
| `scripts/maintenance/run.sh`          | `motor`  | `node scripts/automation.mjs heal --ref origin/main` |
| `scripts/maintenance/run.mjs`         | `motor`  | idem                                            |
| `scripts/maintenance/lib.mjs`         | `motor`  | idem                                            |
| `scripts/maintenance/typecheck.mjs`   | `motor`  | idem                                            |
| `scripts/graphify-local.mjs`          | `graph`  | `node scripts/automation.mjs graph status`      |

`tests/scripts/docs-inventarios.test.ts` reprova arquivo registrado no perfil (ou suíte de `testSuites`) que falte neste documento.

Os registros `legacy` abaixo preservam ferramentas anteriores e seus chamadores; não são incluídos automaticamente no novo pipeline. Para arquivos TypeScript de apoio sem runner comprovado, o comando listado só valida o inventário; os chamadores originais continuam sendo a referência de execução. Referência literal indica onde o arquivo é citado, sem garantir que esse caminho rode nem autorização para executar operações contra serviços. Sem referência, o arquivo é mantido manual porque função, parâmetros e ambiente precisam de revisão antes de ativar qualquer gatilho. Scripts novos não cobertos por registro fazem `doctor --static` falhar; não existe registro genérico `scripts/**` para ocultá-los.

| Arquivo exato                                 | Invocação manual de inventário                       | Chamadores literais / justificativa                                                  |
| --------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `scripts/_lib/supabaseDbQuery.mjs`            | `node scripts/_lib/supabaseDbQuery.mjs`              | Helper importado por `scripts/generate-database-dictionary.mjs:4` e `scripts/generate-database-schema-doc.mjs:4`; teste em `tests/supabase-db-query.node.mjs` (`npm run test:supabase-db-query`). |
| `scripts/ai-context/cenarios.mjs`             | `node scripts/ai-context/cenarios.mjs`               | .github/workflows/contexto.yml                                                       |
| `scripts/build-knowledge.mjs`                 | `node scripts/build-knowledge.mjs --check`           | package.json:scripts (`build`, `content:check`, `content:knowledge`); gera o índice lido por `api/_lib/knowledgeIndex.ts` |
| `scripts/ai-context/gerar.mjs`                | `node scripts/ai-context/gerar.mjs`                  | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/ai-context/gerar.unit.mjs`           | `node --test scripts/ai-context/gerar.unit.mjs`      | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/check-catalog-public-contract.mjs`   | `node scripts/check-catalog-public-contract.mjs`     | package.json:scripts, .github/workflows/catalog-contract.yml                         |
| `scripts/content/draft-life-guard.mjs`      | `node scripts/content/draft-life-guard.mjs`          | Z-151: confere o rascunho de vida do brinde pelo guia de voz; guia em `docs/voz/PROMPT_VIDA_DO_BRINDE.md`, teste em `tests/draft-life-guard.node.mjs` |
| `scripts/check-content-orphans.mjs`           | `node scripts/check-content-orphans.mjs`             | package.json:scripts (`npm run content:orphans`); teste em `tests/check-content-orphans.node.mjs` (Z-284/Q18) |
| `scripts/google-rating.mjs`                   | `node scripts/google-rating.mjs`                     | package.json:scripts (`npm run google:rating`); teste em `tests/google-rating.node.mjs` (Z-220) |
| `scripts/check-content-pr-sla.mjs`            | `node scripts/check-content-pr-sla.mjs`              | package.json:scripts (`npm run conteudo:pendencias`); teste em `tests/check-content-pr-sla.node.mjs` (Z-284/L07) |
| `scripts/check-orphan-refs.mjs`               | `node scripts/check-orphan-refs.mjs`                 | package.json:scripts (`npm run refs:orfaos`)                                         |
| `scripts/check-performance-budget.mjs`        | `node scripts/check-performance-budget.mjs`          | package.json:scripts                                                                 |
| `scripts/ci-health-metrics.mjs`               | `node scripts/ci-health-metrics.mjs`                 | .github/workflows/ci-health.yml                                                      |
| `scripts/ci/render-workflow-docs.mjs`         | `node scripts/ci/render-workflow-docs.mjs --check`   | package.json:scripts (`npm run ci:docs`, `ci:docs:check`), .github/workflows/quality.yml; teste em `tests/render-workflow-docs.node.mjs` |
| `scripts/database-drift-diff.mjs`             | `node scripts/database-drift-diff.mjs`               | .github/workflows/database-drift.yml; teste em `tests/database-drift-diff.node.mjs`                 |
| `scripts/e490/contar-etapas.mjs`                | `node scripts/e490/contar-etapas.mjs`              | E490: contador manual da lista nominal das etapas sem evidencia (so roda quando o dono pede); teste em tests/e490-contador.node.mjs, rodado por npm run test:node. |
| `scripts/gerar-indice-etapas.mjs`             | `node scripts/gerar-indice-etapas.mjs`               | package.json:scripts (`npm run planos:indice`); guarda em `tests/planos-indice.node.mjs`            |
| `scripts/generate-blurhashes.mjs`             | `node scripts/generate-blurhashes.mjs`               | Z-069: preenche o `blurhash` das texturas do feed; guarda em `tests/generate-blurhashes.node.mjs` (`--check` roda sem rede) |
| `scripts/generate-database-dictionary.mjs`    | `node scripts/generate-database-dictionary.mjs`      | package.json:scripts                                                                 |
| `scripts/generate-database-schema-doc.mjs`    | `node scripts/generate-database-schema-doc.mjs`      | package.json:scripts                                                                 |
| `scripts/generate-site-api-jwt.mjs`           | `node scripts/generate-site-api-jwt.mjs`             | package.json:scripts                                                                 |
| `scripts/generate-product-seo.mjs`          | `node scripts/generate-product-seo.mjs`              | Z-025: gera título e descrição de SEO por SKU a partir do catálogo (`--snapshot` para o retrato offline); grava `seo` em `content/produtos/`; teste em `tests/generate-product-seo.node.mjs` |
| `scripts/metrics/convince.mjs`              | `node scripts/metrics/convince.mjs`                  | Z-169: compara o mesmo produto antes e depois de ganhar camada; teste em `tests/metrics-convince.node.mjs` |
| `scripts/media/encode-and-upload.mjs`       | `node scripts/media/encode-and-upload.mjs`           | Z-143: converte o vídeo gravado e publica no R2 (precisa de ffmpeg e credencial R2); teste em `tests/encode-and-upload.node.mjs` |
| `scripts/generate-social-cards.mjs`           | `node scripts/generate-social-cards.mjs`             | package.json:scripts (`npm run assets:social-cards`)                                 |
| `scripts/generate-social-video.mjs`           | `node scripts/generate-social-video.mjs`             | Z-285: monta o cartão aprovado como vídeo vertical 1080×1920 de 6 s no Chromium do Playwright; package.json:scripts (`npm run assets:social-video`) |
| `scripts/graphify-quality.mjs`                | `node scripts/graphify-quality.mjs`                  | scripts/graphify.mjs                                                                 |
| `scripts/graphify.mjs`                        | `node scripts/graphify.mjs`                          | package.json:scripts                                                                 |
| `scripts/inventario/gerar-banco.mjs`          | `node scripts/inventario/gerar-banco.mjs`            | package.json:scripts, .github/workflows/inventario-estado-semanal.yml                |
| `scripts/inventario/mudou-conteudo.mjs`       | `node scripts/inventario/mudou-conteudo.mjs`         | package.json:scripts, .github/workflows/inventario-estado-semanal.yml                |
| `scripts/liberar-preview-e2e.sh`             | `bash scripts/liberar-preview-e2e.sh`                | G009: encerra o dono da porta do vite preview antes do Playwright (roda na imagem do navegador, onde so bash e ss existem); chamado pelos passos WebKit e Firefox do cross-browser em `quality.yml` |
| `scripts/liberar-preview-e2e.mjs`            | `node scripts/liberar-preview-e2e.mjs`               | G009: atalho de Node do mesmo liberador, para Windows e para o registro com chamador explicito |
| `scripts/normalize-vercel-deployment-url.mjs` | `node scripts/normalize-vercel-deployment-url.mjs`   | .github/workflows/release.yml                                                        |
| `scripts/regras_negocio/generate.py`          | `python3 scripts/regras_negocio/generate.py`         | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/regras_negocio/indice.py`            | `python3 scripts/regras_negocio/indice.py`           | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/regras_negocio/publish.sh`           | `sh scripts/regras_negocio/publish.sh`               | .github/workflows/contexto.yml                                                       |
| `scripts/regras_negocio/test_generate.py`     | `python3 scripts/regras_negocio/test_generate.py`    | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/regras_negocio/test_indice.py`       | `python3 scripts/regras_negocio/test_indice.py`      | carregado por scripts/regras_negocio/test_generate.py (`npm run contexto:regras:test`) |
| `scripts/regras_negocio/test_publish.py`      | `python3 scripts/regras_negocio/test_publish.py`     | carregado por scripts/regras_negocio/test_generate.py (`npm run contexto:regras:test`) |
| `scripts/site-operator.mjs`                   | `node scripts/site-operator.mjs`                     | D3: cadastro/desativação de operador do back-office. package.json:scripts (`npm run db:site:operator`); teste em `tests/site-operator.node.mjs`. |
| `scripts/smoke-deployment.mjs`                | `node scripts/smoke-deployment.mjs`                  | package.json:scripts                                                                 |
| `scripts/run-node-tests.mjs`                  | `node scripts/run-node-tests.mjs`                    | package.json:scripts (`npm run test:node`)                                           |
| `scripts/soak-test-notification-queue.mjs`    | `node scripts/soak-test-notification-queue.mjs`      | package.json:scripts                                                                 |
| `scripts/stage-app-shell.mjs`                 | `node scripts/stage-app-shell.mjs`                   | package.json:scripts                                                                 |
| `scripts/stage-content.mjs`                   | `node scripts/stage-content.mjs`                     | package.json:scripts (`npm run build`)                                               |
| `scripts/supabase_snapshot/snapshot.py`       | `python3 scripts/supabase_snapshot/snapshot.py`      | .github/workflows/contexto.yml                                                       |
| `scripts/supabase_snapshot/test_snapshot.py`  | `python3 scripts/supabase_snapshot/test_snapshot.py` | package.json:scripts, .github/workflows/contexto.yml                                 |
| `scripts/validate-agent-instructions.mjs`     | `node scripts/validate-agent-instructions.mjs`       | package.json:scripts                                                                 |
| `scripts/validate-analytics-contract.mjs`     | `node scripts/validate-analytics-contract.mjs`       | package.json:scripts (`npm run analytics:contract:check`)                            |
| `scripts/validate-closure-ledger.mjs`         | `node scripts/validate-closure-ledger.mjs`           | package.json:scripts                                                                 |
| `scripts/validate-commercial-claims.mjs`      | `node scripts/validate-commercial-claims.mjs`        | package.json:scripts (`npm run claims:check`)                                        |
| `scripts/validate-env-example.mjs`            | `node scripts/validate-env-example.mjs`              | package.json:scripts (`npm run env:example:check`)                                   |
| `scripts/validate-encoding.mjs`               | `node scripts/validate-encoding.mjs`                 | package.json:scripts (`npm run encoding:check`)                                       |
| `scripts/validate-error-catalog.mjs`          | `node scripts/validate-error-catalog.mjs`            | package.json:scripts, .github/workflows/database.yml                                 |
| `scripts/validate-migration-names.mjs`        | `node scripts/validate-migration-names.mjs`          | package.json:scripts, .github/workflows/database.yml                                 |
| `scripts/validate-persuasion-limits.mjs`      | `node scripts/validate-persuasion-limits.mjs`        | package.json:scripts (`npm run persuasion:check`)                                    |
| `scripts/validate-product-content.mjs`        | `node scripts/validate-product-content.mjs`          | package.json:scripts (`npm run content:check`), importado por scripts/stage-content.mjs |
| `scripts/check-kit-ai-catalog.mjs`            | `node scripts/check-kit-ai-catalog.mjs`              | package.json:scripts (`npm run kit:check`, dentro de `npm run check`); garante que as estruturas e caixas que o agente de kit pode sugerir existem na tela (Z-177/Z-179) |
| `scripts/validate-site-supabase-target.mjs`   | `node scripts/validate-site-supabase-target.mjs`     | package.json:scripts                                                                 |
| `scripts/validate-visual-approvals.mjs`       | `node scripts/validate-visual-approvals.mjs`         | package.json:scripts (`npm run approvals:visual:check`)                              |
| `scripts/verify-vercel-artifact.mjs`          | `node scripts/verify-vercel-artifact.mjs`            | .github/workflows/release.yml                                                        |

## Hooks e workflows anteriores

Hooks inventariados: `(default do Git)` era o hooksPath observado. A tabela registra os arquivos, sem afirmar bootstrap instalado ou execução efetiva em outro clone. O registro legacy desses hooks limita apenas execução arbitrária pelo dispatcher; o Git e a ponte preservam os gatilhos originais.

| Hook exato                          | Gatilho Git original | Referência de inventário                 |
| ----------------------------------- | -------------------- | ---------------------------------------- |
| Nenhum hook versionado inventariado | —                    | A instalação do novo kit é independente. |

Workflows anteriores preservados: 14. Os gatilhos e condições de cada arquivo continuam definidos no YAML original; esta listagem não os promove ao novo pipeline e não executa suas operações.

- `.github/workflows/catalog-contract.yml`
- `.github/workflows/ci-health.yml`
- `.github/workflows/codeql.yml`
- `.github/workflows/contexto.yml`
- `.github/workflows/database.yml`
- `.github/workflows/dependency-review.yml`
- `.github/workflows/graphify.yml`
- `.github/workflows/inventario-estado-semanal.yml`
- `.github/workflows/production-drift.yml`
- `.github/workflows/quality.yml`
- `.github/workflows/release.yml`
- `.github/workflows/secrets-rotation-reminder.yml`
- `.github/workflows/stale-branches.yml`
- `.github/workflows/workflows-lint.yml`

Os helpers dos corretores anteriores são cobertos por suites de regressão em fixtures; a chamada operacional original continua no respectivo hook/workflow. Os quatro registros principais e helpers ficam explícitos no JSON, sem globs para novos arquivos.
