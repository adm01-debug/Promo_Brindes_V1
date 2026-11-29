# Auditoria de cobertura de testes por camada — 29/11/2026

Repo `adm01-debug/Promo_Brindes_V1`, HEAD `3a436b1` (`origin/main`, 28/11/2026). Baseline da
auditoria anterior: `a9dab6d` (20/11/2026), 46 commits depois (PRs #211–#258). Releitura cética
de código, sem usar `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` nem a seção
"Reverificação de 28/11" dele como prova — cada item abaixo cita arquivo:linha do próprio código
ou dos próprios testes.

Modalidade: (a) e2e × rotas/fluxos, (b) `tests/api` × `api/*.ts`/`api/_lib/*.ts`, (c) pgTAP ×
funções SQL, (d) `tests/*.node.mjs` × `scripts/*.mjs`, (e) `src/**/*.test.*` × módulos/componentes
novos desde `a9dab6d`, (f) `docs/MATRIZ_RISCO_CAMADA_TESTE.md`, (g) `playwright.config.ts`.

## Itens

### 1. Back-office comercial (`/admin/orcamentos`) sem teste em nenhuma camada de front-end — PARCIAL
- **Fonte**: `src/pages/BackofficePage.tsx` (901 linhas, novo desde `a9dab6d`), `src/lib/commercialBackoffice.ts` (142 linhas, novo), `src/App.tsx:128` (rota).
- **Evidência**: `git diff --name-status a9dab6d HEAD -- 'src/**'` lista `BackofficePage.tsx` e `commercialBackoffice.ts` como `A` (adicionados), sem nenhum `*.test.*` junto. Busca negativa com 4 termos (`BackofficePage`, `commercialBackoffice`, `admin/orcamentos`, `back-office`) em `src/`, `tests/`, `e2e/` n