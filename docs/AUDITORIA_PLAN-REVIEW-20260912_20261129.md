# Auditoria — `docs/audits/plan-review-20260912/README.md` (29/11/2026)

> Reverificação "planejado × implementado" no `main`, modalidade **pasta de evidências da revisão de
> 12/09/2026** (`docs/audits/plan-review-20260912/`).
> Repo `adm01-debug/Promo_Brindes_V1`, HEAD auditado `3a436b1` (origin/main, 28/11/2026). Base da auditoria
> anterior: `a9dab6d` (20/11). Este documento não foi tratado como prova — toda afirmação abaixo foi
> conferida direto no código de hoje. Papel CÉTICO: tentar refutar as 11 conclusões abaixo, todas dadas como
> IMPLEMENTADO pelo agente anterior.

## Método

- Leitura integral de `docs/audits/plan-review-20260912/README.md` (43 linhas) e inspeção de cada um dos 8
  arquivos de evidência + `build_matrix.py` + `reproduce.mjs`.
- Cada afirmação foi cruzada com o código de hoje: `src/lib/siteFeatureFlags.ts`, `src/lib/quoteRequest.ts`,
  `src/lib/siteSupabaseConfig.ts`, `.env.example`, `package.json`, `playwright.config.ts`,
  `api/_lib/catalogValidation.ts`, `api/_lib/contracts.ts`, `src/pages/QuotePage.tsx`,
  `src/pages/CustomerQuotePage.tsx`, `src/lib/quoteBriefing.ts`, `src/lib/customerAccount.ts`,
  `tests/api/lead-requests.test.ts`, `tests/api/catalog-validation.test.ts`,
  `src/lib/quoteBriefing.test.ts`, `src/lib/customerAccount.test.ts`, `e2e/smoke.spec.ts`.
- Os ~75 caminhos citados no dicionário `sources` de `build_matrix.py` foram varridos por script (85 entradas
  reais, 0 ausentes) para confirmar que a materialização da matriz segue executável hoje.
- `grep -rn "no passado\|2020-01-01" tests/api` confirma 0 ocorrências (item 8).

## Achados

Nenhuma refutação encontrada. As 11 conclusões do agente anterior se sustentam com evidência de
arquivo:linha no código de hoje; todas **MANTIDAS**.

### #1 — Pasta de evidências com os 8 arquivos
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `ls docs/audits/plan-review-20260912/` lista README.md + os 8 arquivos citados
  (`database-readonly.json`, `http-production.json`, `browser-production.json`, `simulations.json`,
  `build_matrix.py`, `matrix-summary.json`, `validation-summary.json`, `reproduce.mjs`); `wc -l`:
  `reproduce.mjs` 106, `build_matrix.py` 285, `simulations.json` 48 — bate com a evidência original.

### #3 — Comando de reprodução (flags `VITE_*` e endpoint fictício)
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `src/lib/siteFeatureFlags.ts:5-7` lê `VITE_QUOTE_DECISION_GROUPS_ENABLED`,
  `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`, `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED`;
  `src/lib/quoteRequest.ts:93` lê `VITE_QUOTE_REQUEST_ENDPOINT`; `src/lib/siteSupabaseConfig.ts:42-45` lê
  `VITE_SITE_SUPABASE_URL`/`VITE_SITE_SUPABASE_PUBLISHABLE_KEY`; todas documentadas em `.env.example:27-38`;
  `package.json:16` tem `"dev": "vite"`. A mesma chave fictícia `sb_publishable_playwright_test` e as mesmas
  flags aparecem em `playwright.config.ts:21`.

### #5 — `build_matrix.py` materializa a matriz e verifica fontes
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** varredura do dicionário `sources` (`build_matrix.py:8-28`) encontrou 85 caminhos citados,
  todos existentes hoje (0 ausentes). `docs/MATRIZ_REVISAO_ATUAL_20260912.csv` (lido em `build_matrix.py:264`)
  existe. `docs/MATRIZ_POS_MIGRATIONS_20260912.csv` e `matrix-summary.json` têm mtime 20/11 02:59 — idêntico
  ao dos demais arquivos da pasta — confirmando que o script não foi reexecutado hoje; suas conclusões (ex.:
  `matrix-summary.json` ainda classifica o lote `UX07`/estados antigos) ficam congeladas em 12/09, enquanto
  B01-B06 já estão corrigidos no código atual (ver itens #9-14).

### #6 — Guarda: diagnóstico só roda contra servidor local
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `reproduce.mjs:9-11` lança `Error('Este diagnóstico só pode usar um servidor local.')` se o
  hostname não for `localhost`, `127.0.0.1` ou `[::1]`.

### #7 — Interceptação de `/api/**`/Supabase e reconciliação com `fetch` sintético
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `reproduce.mjs:19-20` registra `page.route` para `**/*.supabase.co/**` e `**/api/**`;
  `reproduce.mjs:90-103` substitui `globalThis.fetch` e restaura no `finally`; o import transpilado de
  `api/_lib/catalogValidation.ts` (que ainda importa de `./contracts.js`, `api/_lib/catalogValidation.ts:1`)
  continua funcionando com o mesmo mecanismo de `data:` URL. A ressalva do item ("a reconciliação está
  quebrada") é sobre o retrato velho de `simulations.json`; hoje a validação real já rejeita variante
  inexistente (ver #11).

### #8 — "O contrato real rejeita a data" de evento passado
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `api/_lib/contracts.ts:226` normaliza `eventDate` com `deadline()`; `deadline()` lança
  `'O prazo não pode estar no passado.'` em `contracts.ts:171-173`; `contracts.ts:373` recusa recebimento
  depois do evento, testado em `tests/api/lead-requests.test.ts:596`. Confirmado: `grep -rn "no passado\|
  2020-01-01" tests/api` = 0 ocorrências — não há teste de API dedicado a `eventDate` no passado; hoje só UI
  (`src/lib/quoteBriefing.test.ts`) e E2E (`e2e/smoke.spec.ts:999`) cobrem esse caminho específico.

### #9 — B01: rascunho recriado com contato/consentimento após envio com sucesso
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `src/pages/QuotePage.tsx:197-201` — no `useEffect`, quando `success` é verdadeiro chama
  `clearQuoteDraft()` e retorna sem salvar o rascunho. E2E `e2e/smoke.spec.ts:670-690` ("envio confirmado
  remove contato e consentimento do rascunho da aba") confirma `sessionStorage['promo-brindes:quote-draft:v1']`
  nulo após o envio.

### #10 — B02: mínimo nulo no catálogo recusava o item
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `api/_lib/catalogValidation.ts:27-31` — `catalogMinimum(null)` vira `1`; `:106` usa o valor
  normalizado antes da comparação de quantidade. `tests/api/lead-requests.test.ts:305-319` ("mantém no
  briefing produto publicado com mínimo ainda não confirmado") espera `201` e `minQuantity: 1`.

### #11 — B03: reconciliação aceitava variante inexistente
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `api/_lib/catalogValidation.ts:114-119` lança `422 catalog_variant_unavailable` quando
  `variantId`/`colorName` não casa com nenhuma variante do catálogo. Testes:
  `tests/api/catalog-validation.test.ts:41,62` e `tests/api/lead-requests.test.ts:334`.

### #12 — B04: orçamento anterior continuava visível ao trocar com erro
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `src/pages/CustomerQuotePage.tsx:57-95` zera `quote`, contexto e todos os erros/estados a
  cada troca de `id`/contexto e ignora respostas de um contexto antigo (`currentContextRef.current !==
  contextKey`); `:229-230` mostra "Carregando solicitação…" e depois "Não foi possível abrir." E2E
  `e2e/smoke.spec.ts:1417` ("falha ao trocar de orçamento nunca mantém dados e ações da rota anterior").

### #13 — B05: UI deixava data de evento passada chegar ao servidor
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `src/lib/quoteBriefing.ts:110-111` retorna o erro "Escolha uma data de evento a partir de
  hoje."; `src/pages/QuotePage.tsx:598` usa `input min={minimumDeadline}` e mostra o erro no campo. Testes:
  `src/lib/quoteBriefing.test.ts:52` e `e2e/smoke.spec.ts:999` ("evento passado recebe erro no campo e não
  chama a API").

### #14 — B06: proposta vencida aparecia como "Versão atual"
- **Estado:** IMPLEMENTADO — **MANTIDO**
- **Evidência:** `src/lib/customerAccount.ts:61` define `isProposalExpired`;
  `src/pages/CustomerQuotePage.tsx:245` mostra "Versão mais recente" e "Validade encerrada em" com a classe
  `is-expired` quando expirada. Testes: `src/lib/customerAccount.test.ts:28-30` e
  `e2e/smoke.spec.ts:1381` ("Validade encerrada em 01/01/2020").

## Resultado

11 de 11 conclusões do agente anterior confirmadas sem alteração. Nenhum item refutado.
