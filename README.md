# Site Promo Brindes

[![Quality gate](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/quality.yml)
[![Database](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/database.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/database.yml)
[![Release](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/release.yml)
[![Graphify](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/graphify.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/graphify.yml)
[![CodeQL](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/codeql.yml)
[![Automação local](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/automation-local.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/automation-local.yml)
[![Catalog contract](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/catalog-contract.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/catalog-contract.yml)
[![CI health](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/ci-health.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/ci-health.yml)
[![Contexto para agentes](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/contexto.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/contexto.yml)
[![Cron externo](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-external-check.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-external-check.yml)
[![Cron comercial-alerts](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-commercial-alerts.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-commercial-alerts.yml)
[![Cron notifications](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-notifications.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-notifications.yml)
[![Cron watchdog](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-cron-watchdog.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/cron-cron-watchdog.yml)
[![Drift do banco](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/database-drift.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/database-drift.yml)
[![Dependency review](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/dependency-review.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/dependency-review.yml)
[![Inventário semanal](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/inventario-estado-semanal.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/inventario-estado-semanal.yml)
[![Revisão mensal do banco](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/monthly-database-review.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/monthly-database-review.yml)
[![Production drift](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/production-drift.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/production-drift.yml)
[![Observação pós-release](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/release-observation.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/release-observation.yml)
[![Secrets rotation](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/secrets-rotation-reminder.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/secrets-rotation-reminder.yml)
[![Stale branches](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/stale-branches.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/stale-branches.yml)
[![Workflow lint](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/workflows-lint.yml/badge.svg?branch=main)](https://github.com/adm01-debug/Promo_Brindes_V1/actions/workflows/workflows-lint.yml)

Site público B2B da Promo Brindes para descoberta de produtos e solicitação de orçamento. Não é uma loja virtual: não exibe preço, não cobra e não cria pedidos. O visitante pesquisa o catálogo, reúne produtos em uma seleção persistente e envia um briefing comercial.

Este projeto é independente do sistema interno `Promo_Gifts_V4`. Ele apenas lê o catálogo público do mesmo projeto Supabase canônico (`doufsxqlfjyuvxuezpln`). O contrato público mínimo foi aplicado em 08/09/2026 após autorização explícita, sem duplicar dados nem alterar tabelas do sistema interno.

## Rodar localmente

Requer Node.js 24.15.0 e npm 11.17.0 (veja `.nvmrc` e `package.json`).

```bash
npm install
cp .env.example .env.local
npm run dev
```

A URL do catálogo é fixada defensivamente no projeto canônico. A chave publicável deve ser declarada no ambiente local e na hospedagem conforme `.env.example`; nenhuma credencial, mesmo publicável, fica gravada no código-fonte.

## Verificações

Gate completo — o mesmo comando do check obrigatório `validate`:

```bash
npm run check
```

Por partes, para iterar mais rápido:

```bash
npm run lint        # ESLint, 0 erros
npm run typecheck   # tsc -b
npm run test        # Vitest (unitário e funções serverless)
npm run test:e2e    # Playwright, Chromium desktop e celular
npm run build       # build de produção + shell da aplicação
```

Firefox e WebKit rodam só no CI (`npm run test:e2e:cross-browser`, check `cross-browser`). Os quatro checks obrigatórios para merge são `validate` e `cross-browser` (`quality.yml`), `Migrations and pgTAP` (`database.yml`) e `Build structural Graphify map` (`graphify.yml`); o `release.yml` espera os mesmos quatro antes de promover para produção (`docs/RUNBOOK_RELEASE.md`). Os badges acima cobrem todos os workflows de `.github/workflows/`.

Onde fica cada coisa: `docs/agentes/mapa-repo.md`. Grafo de código: `docs/GRAPHIFY.md`. Automação local: `docs/AUTOMACAO_LOCAL.md`.
