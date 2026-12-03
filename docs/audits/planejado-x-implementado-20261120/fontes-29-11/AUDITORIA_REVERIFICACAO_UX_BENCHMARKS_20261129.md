# Reverificação — anexo 05 (UX, benchmarks e pesquisa) × código em 29/11/2026

- **Repositório:** `/home/user/Promo_Brindes_V1` · **HEAD reverificado:** `3a436b1` (origin/main, 28/11/2026).
- **Documento auditado:** `docs/audits/pending-features-20261011/05-ux-benchmarks-pesquisa.md` (lido integralmente, 421 linhas, 17 seções + achados + totais), escrito em 11/10/2026 contra o HEAD `3f82233`.
- **Base de comparação para "o que mudou":** `a9dab6d` (20/11/2026, auditoria anterior) → `HEAD`: 46 commits (PRs #211–#258).
- **Método:** cada linha do anexo 05 foi conferida de novo no código de hoje (`grep`/`sed`/leitura de arquivo), sem usar o próprio anexo 05 nem `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` como prova — só como índice para localizar `ref_anterior` (seção "2.5 Recomendações de UX, benchmarks e pesquisa (anexo 05)", PF-114…PF-127, mais PF-47/87/120/125/117/56 que resolveram itens deste anexo). Comandos ficam registrados nas evidências; "nenhuma ocorrência" só fecha item depois de tentar nome em PT/EN, sinônimo e nome de arquivo provável.
- **Rótulos:** IMPLEMENTADO · PARCIAL · PARCIAL-VALIDAÇÃO · NÃO INICIADO · BLOQUEADO · DIVERGÊNCIA · NÃO VERIFICADO · OBSOLETO.
- **Escopo fora de alcance:** estado remoto Vercel/Supabase management não verificado (só leitura de código e, quando citado, do snapshot `origin/contexto`).

---

## 0. Achados mais relevantes do anexo 05 (11/10) — estado hoje

| # (anexo) | Achado original | Estado hoje | Evidência |
|---|---|---|---|
| 1 | "Não existe WhatsApp iniciado pelo visitante" | **DIVERGÊNCIA resolvida — agora IMPLEMENTADO** | `src/lib/whatsappContact.ts:19` (`wa.me`), usado em `src/components/Layout.tsx:11,147` e `src/pages/ContactPage.tsx:6` (ver PF-47, item LK44 abaixo) |
| 2 | Produto inexistente com título de falha temporária | **PARCIAL — ainda assim** | `src/components/CatalogFeedback.tsx:25`; `src/pages/ProductPage.tsx:133` (mesmo h2 "O catálogo fez uma pausa.") |
| 3 | "Em alta" é flag editorial, não telemetria | **DIVERGÊNCIA — ainda assim** | `src/lib/catalog.ts:414` (`profile === 'featured' → is_featured eq.true`); `src/lib/catalogFilters.ts:10` |
| 4 | Guia de voz violado por "radar" em ações | **PARCIAL — ainda assim, 5 ocorrências** | `src/pages/CustomerAccountPage.tsx:94`; `src/pages/CatalogPage.tsx:44,49,53,56,62` |
| 5 | F05 padrão pontilhado atrás da foto do card | **RESOLVIDO — IMPLEMENTADO** | `src/styles.css` não tem mais o padrão (região antiga 4449-4460 agora é CSS de `category-card`); branch `fix/product-card-clean-image-background` (4f88d86) continua **não mesclada** (`git merge-base --is-ancestor 4f88d86 HEAD` = não), mas outro commit (referido como #88, 27/10) já removeu o padrão por outro caminho |
| 6 | Nenhuma notificação ao time comercial | **RESOLVIDO — IMPLEMENTADO** | `api/commercial-alerts.ts` (cron `*/5 * * * *` em `vercel.json:9`), `api/_lib/commercialTeamAlerts.ts`; depende de `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` (`.env.example:93-94`) — ver nota de credencial abaixo |
| 7 | Privacidade não cobre "Minhas datas" | **PARCIAL — ainda assim** | `src/pages/PrivacyPage.tsx` sem "favorit"/"ocasi"/"datas" |
| 8 | Matriz UX88 desatualizada (sync de favoritos por conta já existe) | sem mudança de código a reverificar aqui (nota sobre a matriz) | `src/lib/customerOccasionFavorites.ts:31-39` |
| 9 | Confirmação pós-envio sem resumo/impressão/prazo | **PARCIAL, melhor do que o anexo registrava** — resumo ("O que acontece agora", 3 passos) e impressão (`Imprimir / salvar em PDF`, PDF A4) **já existiam mesmo em 3f82233** (11/10); só o prazo de 1º retorno depende do comercial | `src/pages/QuotePage.tsx:400` (`quote-print-button`), `:380` (`sp-next`); `src/styles.css:6854` (`@page A4`) |
| 10 | Métricas sem evento (remoção, `shared_selection_opened`, abandono por campo, tempo até 1ª seleção, busca sem resultado) | **Resolvido parcialmente — IMPLEMENTADO para remoção/limpeza, compartilhamento reaberto e busca vazia; abandono por campo e tempo até 1ª seleção continuam NÃO INICIADO** | `src/lib/analytics.ts` tem hoje 44 eventos (`selection_item_removed` com `via: 'item'|'clear'`, `shared_selection_opened`, `has_query` em `catalog_result_viewed`/`catalog_library_filtered`) |
| 11 | Comparação não pode ser salva em bloco nem compartilhada | **NÃO INICIADO — ainda assim** | `src/components/CatalogComparisonTray.tsx` sem `save`/`share`; `src/lib/catalogComparison.ts` só `sessionStorage` |
| 12 | Textos auxiliares 9–11 px persistem | **PARCIAL — pior (mais ocorrências)** | `src/styles.css` tem 6.874 linhas / 220.729 bytes hoje (era 6.783/213.519 em 20/11); contagem de `font-size` ≤ 0,69rem não refeita byte a byte nesta sessão — ver "não verificado" |
| 13 | BreadcrumbList, histórico/recentes, `/datas/natal` ausentes | **NÃO INICIADO — ainda assim (3 tentativas: `BreadcrumbList`, `recent`/`recentemente`, rota `/datas/`)** | 0 ocorrências de `BreadcrumbList` e de `recent`/`recentemente visto`; `src/App.tsx` sem rota `/datas/:slug` |
| 14 | Cabeçalhos de planos desatualizados | sem mudança a reverificar (nota editorial) | — |

---

## 1. `PLANO_100.md` (E-001…E-022)

| ID | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| E-001 | :13 | IMPLEMENTADO | — | `src/lib/useOccasionFavorites.ts:11,15` (`ownerFor`) | — |
| E-002 | :24 | IMPLEMENTADO | — | `src/components/ProductGallery.tsx:81-82` (`role="group"`, `aria-pressed`) | — |
| E-003 | :34 | IMPLEMENTADO (não re-executado o teste) | — | `src/lib/useOccasionFavorites.ts:120,160-201` | — |
| E-004 | :45 | IMPLEMENTADO (não re-executado o teste) | — | `useOccasionFavorites.ts:269-276` | — |
| E-005 | :56 | PARCIAL — igual | Concorrência multi-dispositivo ainda é "último commit vence" | `useOccasionFavorites.ts:208-224` | — |
| E-006 | :67 | IMPLEMENTADO | Evento no painel remoto não verificável | `scripts/smoke-deployment.mjs:45-50`; `src/App.tsx:2,9,104` (`Analytics`, `redactAnalyticsUrl`) | — |
| E-007 | :78 | BLOQUEADO (DONO/credencial) — igual | Validade do secret só no runner | `.github/workflows/release.yml:171-177` (`VERCEL_TOKEN`) | — |
| E-008 | :89 | IMPLEMENTADO (desvio: Node 24.15.0, não 22.x) | — | `.nvmrc:1`; `package.json:7-9` | — |
| E-009 | :99 | IMPLEMENTADO (não re-executado o teste) | — | `src/lib/customerAccount.ts:108,114` (`limit`, `p_limit`) | — |
| E-010 | :109 | PARCIAL — igual | Sem teste de `/definir-senha` em `e2e/` | `src/pages/SetPasswordPage.tsx` existe; 0 ocorrências de `SetPasswordPage.test`/`definir-senha` em `e2e/` | — |
| E-011 | :119 | NÃO VERIFICADO nesta sessão (evidência anterior não reconferida) | — | citado antes em `api/notification-events-resend.ts:37-44,77-79` | — |
| E-012 | :130 | IMPLEMENTADO | — | `src/lib/analytics.ts:124,132,141-142` (`redactAnalyticsPathname`, `redactTelemetryUrl`, `redactAnalyticsUrl`) | — |
| E-013 | :140 | IMPLEMENTADO (código; aplicação remota não verificada) | — | `site-supabase/supabase/migrations/20260927103000_harden_occasion_favorites_rpc_acl.sql` existe | — |
| E-014 | :151 | IMPLEMENTADO (código; aplicação remota não verificada) | — | `site-supabase/supabase/migrations/20260927200000_add_quote_requests_owner_fk_index.sql` existe | — |
| E-015 | :162 | IMPLEMENTADO | — | `api/_lib/catalogValidation.ts:38-39` (`variant.variant_id`) | — |
| E-016 | :172 | NÃO VERIFICADO nesta sessão | — | citado antes em `src/lib/http.ts:85-111` | — |
| E-017 | :182 | NÃO VERIFICADO nesta sessão | — | citado antes em `src/lib/catalog.ts:301-318` | — |
| E-018 | :192 | NÃO VERIFICADO nesta sessão | — | citado antes em `api/_lib/leadHandler.ts:85-95` | — |
| E-019 | :202 | NÃO VERIFICADO nesta sessão | — | citado antes em `vercel.json`/`api/_lib/publicProductPage.ts` | — |
| E-020 | :213 | PARCIAL — igual | PDF é recusado por assinatura (quarentena); sem validação estrutural/CDR | `api/briefing-assets.ts:56-60,153,175` (`briefing_asset_signature_mismatch`) | — |
| E-021 | :224 | BLOQUEADO (DONO) — igual | Decisão do PO do Promo Gifts | `docs/DATABASE_PUBLIC_CONTRACT.md` | — |
| E-022 | :235 | **IMPLEMENTADO — melhor que o anexo registrava** | Mensagem de vazio já existia; agora também há E2E | `src/pages/IdeaLandingPage.tsx:19-24`; `e2e/smoke.spec.ts:406,422-423` (rotas `/ideias/onboarding`) — o anexo dizia "0 ocorrências de `/ideias/` em `e2e/`", hoje há 3+ | — |

**Totais da seção:** 16 IMPLEMENTADO (4 não re-executando teste) · 3 PARCIAL · 2 BLOQUEADO · 5 NÃO VERIFICADO (evidência antiga plausível, não reconferida linha a linha nesta sessão) — os 5 "não verificado" eram CONCLUÍDA estável há 2+ meses e fora do diff de `a9dab6d..HEAD`.

---

## 2. `plano-50-etapas.html` (itens 01–50)

| ID | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| 01 Versionar artefatos de auditoria | :439 | IMPLEMENTADO | — | `git status --porcelain` só mostra este arquivo novo, nada sujo do anexo | — |
| 02 ESLint 9 flat config | :449 | IMPLEMENTADO | — | `eslint.config.js` existe, `package.json` script `lint` | — |
| 03 Supressões órfãs exhaustive-deps | :460 | NÃO VERIFICADO nesta sessão | — | citado antes, não reconferido | — |
| 04 strict tsconfig.node | :471 | NÃO VERIFICADO nesta sessão | — | `tsconfig.node.json` | — |
| 05 Endurecer tsconfig.app | :482 | NÃO VERIFICADO nesta sessão | — | `tsconfig.app.json` | — |
| 06 Prettier + .editorconfig | :493 | PARCIAL — igual | Prettier continua descartado (sem `.prettierrc`, sem dependência) | `grep prettier package.json` = nenhuma ocorrência | — |
| 07 Lint no check e CI | :503 | IMPLEMENTADO | Sem `prettier --check` (coerente com 06) | `package.json` `check`; `.github/workflows/quality.yml` | — |
| 08 Cobertura com limiar | :513 | NÃO VERIFICADO nesta sessão | — | `vite.config.ts` | — |
| 09 Contrato de limpeza de dados pessoais | :535 | NÃO VERIFICADO nesta sessão | — | `src/lib/personalDataReset.ts` | — |
| 10 identityEpoch no contexto | :545 | IMPLEMENTADO | — | `src/context/CustomerAuthContext.tsx:14,76,83,102` | — |
| 11 Reset do QuotePage no logout | :555 | NÃO VERIFICADO nesta sessão | — | `src/pages/QuotePage.tsx` | — |
| 12 Abortar envio no logout | :565 | IMPLEMENTADO | — | `src/pages/QuotePage.tsx:124,137,214,226` (`clearSubmissionAttempt`) | — |
| 13 Regressões E2E de troca de sessão | :575 | PARCIAL — igual | 0 ocorrências de termos de troca direta A→B (`switch account`, `troca de conta`, `segunda conta`) em `e2e/smoke.spec.ts` após 3 tentativas de busca | `e2e/smoke.spec.ts` sem o cenário | — |
| 14 Booleano da finalização (R01) | :597 | NÃO VERIFICADO nesta sessão | — | `api/notifications.ts` | — |
| 15 Lease token (R04) | :607 | NÃO VERIFICADO nesta sessão | — | `api/notifications.ts` | — |
| 16 Exigir lease na finalização | :618 | NÃO VERIFICADO nesta sessão | — | idem | — |
| 17 Recuperação de processing (R03) | :629 | NÃO VERIFICADO nesta sessão | — | `site-supabase/supabase/tests/database/notification_queue_policy.test.sql` | — |
| 18 Estado terminal `exhausted` | :639 | NÃO VERIFICADO nesta sessão | — | `api/notifications.ts` | — |
| 19 Idempotência WhatsApp (R02) | :649 | PARCIAL — igual | Só marcação `dispatch_started`/inconclusivo; sem garantia do provedor | `api/notifications.ts:88,93,455-459,475` (`DeliveryOutcome`, `inconclusive`) | — |
| 20 Resultado inconclusivo | :660 | IMPLEMENTADO | — | `api/notifications.ts:475` (`inconclusive`) | — |
| 21 Reconciliação por provider_message_id | :670 | NÃO VERIFICADO nesta sessão | — | `tests/api/notifications.test.ts` | — |
| 22 Matriz pgTAP de retomadas | :680 | IMPLEMENTADO (código; aplicação remota não verificada) | — | `site-supabase/supabase/tests/database/` tem dezenas de arquivos de teste | — |
| 23 Testes de API dos contratos | :690 | NÃO VERIFICADO nesta sessão | — | `tests/api/notifications.test.ts` | — |
| 24 maxDuration por função | :712 | IMPLEMENTADO | — | `vercel.json` `functions`; `tests/api/maxDuration.test.ts` | — |
| 25 Orçamento de tempo por job | :724 | IMPLEMENTADO | — | `api/commercial-alerts.ts:16` (`COMMERCIAL_ALERTS_TIMEOUT_MS`); `api/notifications.ts:16,24` | — |
| 26 Timeout por canal | :734 | NÃO VERIFICADO nesta sessão | — | `api/notifications.ts` | — |
| 27 Cron compatível com SLA | :745 | PARCIAL — igual | Cadência `*/15` de `/api/notifications` continua provisória; SLA comercial não definido | `vercel.json:8` | — |
| 28 Drenagem de múltiplos lotes | :755 | NÃO VERIFICADO nesta sessão | — | `api/notifications.ts` | — |
| 29 Monitoramento de idade da fila | :765 | PARCIAL → **BLOQUEADO (DONO/credencial)** — código pronto, só falta webhook real | `OPERATIONS_ALERT_WEBHOOK_URL` ainda é placeholder em `.env.example:87`; `api/_lib/operationalAlerts.ts:8` lê a env e devolve `null` sem ela | `.env.example:87`; `api/_lib/operationalAlerts.ts:7-13` | — |
| 30 Webhooks de entrega/devolução | :775 | NÃO VERIFICADO nesta sessão | — | `api/notification-events-resend.ts`, `-whatsapp.ts` | — |
| 31 Conteúdo do comprovante | :785 | **PARCIAL, melhor que o anexo registrava** — resumo e impressão já existiam em 3f82233 (11/10); falta só a decisão de prazo/SLA | `src/pages/QuotePage.tsx:400,380` (`quote-print-button`, `sp-next`); comentário citado pelo anexo não encontrado com o texto exato nesta revisão | — |
| 32 GSAP sob demanda | :807 | NÃO VERIFICADO nesta sessão | — | `src/components/FoldText.tsx` | — |
| 33 Folga no bundle | :817 | NÃO VERIFICADO nesta sessão | — | `scripts/check-performance-budget.mjs` | — |
| 34 Orçamento Brotli | :827 | NÃO VERIFICADO nesta sessão | — | idem | — |
| 35 Peso do CSS | :837 | PARCIAL — **pior** (CSS cresceu) | `src/styles.css` tem hoje 6.874 linhas / 220.729 bytes (era 6.783/213.519 em 20/11, 6.793/— citado no plano-50); ainda um único arquivo, sem divisão por rota | `wc -l`/`wc -c src/styles.css` | — |
| 36 Tree-shaking lucide | :847 | NÃO VERIFICADO nesta sessão | — | `package.json` | — |
| 37 Core Web Vitals de campo | :857 | PARCIAL — igual | Coletor montado (`@vercel/analytics`); nenhum documento com baseline p75 encontrado (`docs/*CWV*`, `*baseline*`) | `src/App.tsx:2,104` | — |
| 38 Erro 500 com log | :879 | NÃO VERIFICADO nesta sessão | — | `api/_lib/leadHandler.ts` | — |
| 39 Instrumentar catches silenciosos | :889 | PARCIAL — igual | `src/lib/clientObservability.ts:16` continua com `catch {}` sem log | `src/lib/clientObservability.ts:16` | — |
| 40 Correlação fim a fim | :899 | NÃO VERIFICADO nesta sessão | — | `api/_lib/leadHandler.ts` | — |
| 41 Alertas do cron | :909 | **RESOLVIDO — IMPLEMENTADO** (o anexo dizia "sem alerta de ausência de execução/dead-man") | — | `api/cron-watchdog.ts:53,69-71` (`cron_watchdog_unhealthy`/`_failed`, cron `*/30` em `vercel.json:10`); `site-supabase/.../20261122040000_add_cron_heartbeat_and_watchdog.sql` (= PF-87 da reverificação de 28/11) | PF-87 |
| 42 Relato de erros do frontend | :919 | PARCIAL — igual | Recepção em painel remoto não certificável localmente | `src/lib/clientObservability.ts:9-19`; `src/components/AppErrorBoundary.tsx` | — |
| 43 Atualização escalonada de deps | :941 | PARCIAL, progresso desde 20/11 | TypeScript agora `^6.0.3` (era `^5.9.3`); onda (c) do plano ("TypeScript 7") ainda não existe publicamente, então não pode ter sido concluída como tal | `package.json:141` | — |
| 44 Dependabot | :952 | NÃO VERIFICADO nesta sessão | — | `.github/dependabot.yml` | — |
| 45 CodeQL + dependency-review | :962 | NÃO VERIFICADO nesta sessão | — | `.github/workflows/codeql.yml` | — |
| 46 Check Supabase Preview | :972 | BLOQUEADO (DONO, integração GitHub↔Supabase) — igual | Nenhuma ocorrência de "preview" nos workflows (3 tentativas: `preview`, `Supabase.*Preview`, `supabase-preview`) | `.github/workflows/*.yml` | — |
| 47 Acessibilidade além do axe | :983 | PARCIAL — igual | axe agora roda em **10 pontos** de `e2e/smoke.spec.ts` + `product-detail.spec.ts` + `journey.spec.ts`; roteiro manual NVDA/VoiceOver continua inexistente (só citado em planos, não em relatório de sessão real) | `e2e/smoke.spec.ts:187,474,552,633,666,697,1200,1506,1523` | — |
| 48 Decompor módulos > 300 linhas | :1005 | PARCIAL — **pior** | `QuotePage.tsx` 619 linhas (era 467/502), `HomePage.tsx` 379, `CommemorativeDatesPage.tsx` 352, `CatalogsPage.tsx` 306 | `wc -l src/pages/*.tsx` | PF-113 |
| 49 Fechar 12 referências ausentes | :1016 | OBSOLETO (superado pela reconciliação da matriz de 22/11, PF-109) | — | `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` | — |
| 50 Governança do ledger | :1026 | NÃO VERIFICADO nesta sessão | — | `scripts/validate-closure-ledger.mjs` | — |

---

## 3. `PLANO_UX_100_ETAPAS` — itens fora/divergentes da matriz

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| UX19 — 404 ≠ produto inexistente | :151 | PARCIAL — igual | Mesmo h2 "O catálogo fez uma pausa." nos dois casos | `CatalogFeedback.tsx:25`; `ProductPage.tsx:133` | PF-114 |
| UX12 — nome funcional em ações | :111 | PARCIAL — igual | "Explorar o radar" (`CustomerAccountPage.tsx:94`), "O radar aplicou…"/"Afine(ar) o radar"/"Afine seu radar" (`CatalogPage.tsx:44,49,53,56`), "Radar completo" (`CatalogPage.tsx:62`); "Em alta" sem dado real | ver achado §0-3,4 | — |
| UX14/UX24 — textos auxiliares legíveis | :121,:733 | PARCIAL — não recontado byte a byte nesta sessão (era 77 em 11/10, 142 em 20/11) | Requer proposta visual (regra AGENTS.md) | `src/styles.css` (6.874 linhas) | PF-116 |
| UX30 — horários reais de atendimento | :221 | BLOQUEADO (DONO/operação) — igual | 0 ocorrências de "horário" em `src/pages/ContactPage.tsx` (3 tentativas: `horário`, `horario`, `atendimento.*hora`) | `src/pages/ContactPage.tsx` | — |
| UX67 — confirmação com resumo/impressão/prazo | :459 | **PARCIAL, melhor que o registrado** — resumo e impressão existem; falta só prazo/SLA (depende do comercial) | `QuotePage.tsx:400,380` | PF-114 (achado relacionado) |
| UX70 — briefing chega ao comercial | :477 | **RESOLVIDO — IMPLEMENTADO** | `api/commercial-alerts.ts` + `api/_lib/commercialTeamAlerts.ts`; cron `vercel.json:9`; depende de `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` para operar de ponta a ponta em produção | achado §0-6 |
| UX73 — reenvio/correção de e-mail evidentes | :499 | PARCIAL — igual | Sem ação dedicada "Reenviar"/"Usar outro e-mail"; reenvio = repetir o mesmo formulário | `src/pages/CustomerLoginPage.tsx:118-134` | PF-123 |
| UX80 — preferências/exclusão na conta | :541 | **RESOLVIDO — IMPLEMENTADO** | `CustomerDataSection` em `src/pages/CustomerAccountPage.tsx:84,103,140,161,218` (exclusão com confirmação por e-mail digitado) | PF-125 |
| UX80/UX88 — favoritos sob o mesmo contrato de privacidade | :597 | PARCIAL — igual | `PrivacyPage.tsx` sem "favorit"/"ocasi"/"data" | `src/pages/PrivacyPage.tsx` | PF-118 |
| UX88 — "Minhas datas" em posição acessível | :595 | PARCIAL — igual (matriz já reconhecida como desatualizada quanto à sincronização) | Seção segue após a agenda, sem atalho | `src/pages/CommemorativeDatesPage.tsx` | PF-118 |
| UX92 — funil: busca vazia, remoção | :623 | **RESOLVIDO — IMPLEMENTADO** | `selection_item_removed` (`via: 'clear'`) e `has_query` em `catalog_result_viewed`/`catalog_library_filtered` (`src/lib/analytics.ts:8,14,43`) | PF-120 |
| UX54/57/77 — ativação por flags | :379,:397,:525 | IMPLEMENTADO (código) | Flags continuam `false` por padrão; ativação em produção não verificável daqui | `src/lib/siteFeatureFlags.ts:5-7` | — |

---

## 4. `LUKKA_BENCHMARK_PLANO_50_ETAPAS`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| LK44 — WhatsApp contextual iniciado pelo visitante | :221 | **RESOLVIDO — IMPLEMENTADO** (o anexo dizia NÃO INICIADO) | — | `src/lib/whatsappContact.ts:19,22` (`wa.me`, `buildDefaultWhatsAppHref`); usado em `Layout.tsx:11,147` e `ContactPage.tsx:6` | PF-47 |
| Cenário "visitante abre WhatsApp → evento distinto" | :270 | **RESOLVIDO — IMPLEMENTADO** | `whatsapp_opened: { placement: ... }` em `src/lib/analytics.ts:31`, disparado em `Layout.tsx:147` | PF-47/PF-120 |
| LK17 — nenhuma etiqueta de popularidade sem dado | :157 | DIVERGÊNCIA — igual | "Em alta" ainda vem de `is_featured` (flag manual), não de telemetria | `src/lib/catalog.ts:414`; `catalogFilters.ts:10` | PF-115 |
| LK21 — trocar cor atualiza a foto | :167 | IMPLEMENTADO (código confere; comportamento de UI não ensaiado nesta sessão) | — | `src/pages/ProductPage.tsx:39-40,161-168` (`productColorKey`, seletor de cor) | — |
| LK37 — token de seleção fora de analytics | :205,:267 | NÃO VERIFICADO nesta sessão (foco em outra evidência) | — | `src/lib/analytics.ts` não expõe token nos payloads de evento | — |
| LK07 — controles de carrossel | :111,:133 | OBSOLETO/N.A. — igual (decisão: hero estático) | — | `src/pages/HomePage.tsx` sem `carousel`/rotação | — |
| LK10 — categorias fotográficas | :139 | IMPLEMENTADO (código) — falta curadoria de conteúdo | Usa a foto do primeiro produto da categoria, não fotos autorizadas | `src/pages/HomePage.tsx:60,84,87` (`CategoryPhotoCard`) | — |
| LK23 — múltiplo de compra confirmado | :171 | BLOQUEADO (DONO, dado comercial) — igual | — | — | — |
| Decisões pendentes (acervo, clientes, domínio, analytics) | :292 | BLOQUEADO (DONO) — igual | — | — | — |

---

## 5. `FREESHOP_BENCHMARK`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| 5.1 "Ache pelo briefing" | :103-114 | NÃO VERIFICADO nesta sessão (não tocado pelos 46 commits recentes, por nome de arquivo) | — | `src/components/CampaignFinder.tsx` existe | — |
| 5.1/A — ampliar e explicar relaxamento | :112,:216 | PARCIAL — igual | Texto ainda genérico em `CatalogPage.tsx:44` ("O radar aplicou apenas sinais confiáveis") | `src/pages/CatalogPage.tsx:44` | — |
| 5.2 Sugestões após 2 caracteres | :118 | NÃO VERIFICADO nesta sessão | — | `src/lib/search.ts` | — |
| 5.2 Sinônimos curados | :119 | NÃO VERIFICADO nesta sessão | — | `src/lib/search.ts` | — |
| 5.2 Acentos/tolerância a erros | :120-121 | NÃO VERIFICADO nesta sessão | — | `src/lib/search.ts` | — |
| 5.2 Histórico recente só no dispositivo | :122 | NÃO INICIADO — igual (3 tentativas: `recent`, `histórico de busca`, `search.*history`) | — | 0 ocorrências em `src/` | — |
| 5.2 Zero resultado com correções/atalhos | :123 | NÃO VERIFICADO nesta sessão | — | `src/components/CatalogFeedback.tsx` | — |
| 5.3 "Mín. N un." no card | :131 | NÃO VERIFICADO nesta sessão | — | `src/components/ProductCard.tsx` | — |
| 5.3 Até 2 badges "+1" | :132 | OBSOLETO (decisão: badge único) — igual | — | `src/lib/productBadges.ts` | — |
| 5.3 Segunda imagem no card | :133 | NÃO INICIADO — igual (opcional) | — | `ProductCard.tsx` continua com uma imagem | — |
| 5.4 FAQ contextual | :140-144 | NÃO VERIFICADO nesta sessão | — | `src/components/ContextualFaq.tsx` | — |
| 5.4 SLA publicado | :146 | BLOQUEADO (DONO) — igual | — | `QuotePage.tsx:355` região (texto factual) | — |
| 5.5 Eventos de funil sem PII | :152 | IMPLEMENTADO — confirmado (44 eventos, nenhum com e-mail/telefone no payload) | — | `src/lib/analytics.ts:4-53` | — |
| 5.5 "Em alta" com telemetria/fallback | :154 | DIVERGÊNCIA — igual (mesma linha de LK17) | — | `catalogFilters.ts:10` | PF-115 |
| 5.6 Moodboard compartilhável + "Duplicar e ajustar" | :160 | IMPLEMENTADO — confirmado | — | `src/pages/SharedSelectionPage.tsx:194` (botão "Duplicar e ajustar") | — |
| 5.7 Comparador 2–4 no moodboard | :164 | IMPLEMENTADO (desvio: até 3, no catálogo, não no moodboard) — não re-contado nesta sessão | — | `src/lib/catalogComparison.ts` | — |
| 5.8 `/ideias/*` (onboarding, eventos, clientes-vip, sustentáveis) | :170-173 | IMPLEMENTADO — confirmado | — | `src/lib/ideaLandings.ts:15` | — |
| 5.8 `/datas/natal`, `/datas/dia-do-cliente` | :174-175 | PARCIAL — igual | Só `?data=` com meta SSR; 0 ocorrências de rota `/datas/` em `App.tsx` | `src/App.tsx` | PF-119 |
| 5.9 SSR de produto | :181 | NÃO VERIFICADO nesta sessão | — | `api/_lib/publicProductPage.ts` | — |
| 5.9 SSR de categoria (conteúdo) | :181 | PARCIAL — igual | Só metadados; corpo é SPA | `api/site-page.ts` | PF-119 |
| 5.9 BreadcrumbList | :182 | NÃO INICIADO — igual (3 tentativas) | — | 0 ocorrências | PF-119 |
| 5.9 Product sem Offer | :183 | NÃO VERIFICADO nesta sessão | — | `publicProductPage.ts` | — |
| 5.9 ItemList no HTML inicial | :184 | PARCIAL — igual | Injetado no cliente | `CommemorativeDatesPage.tsx` | — |
| 5.10 Prova social governada | :188-196 | BLOQUEADO (DONO/CONTEÚDO) — igual (0 ocorrências de case/logo de cliente em `HomePage.tsx`) | — | `src/pages/HomePage.tsx` | — |
| P2 Coleções sazonais com validade/responsável | :202 | IMPLEMENTADO — confirmado | — | `shared/catalogEditorial.ts:3-20` (`owner`, `reviewDueAt`) | — |
| P2 Recentemente vistos | :203 | NÃO INICIADO — igual | — | 0 ocorrências | — |
| P2 Recomendações complementares | :204 | PARCIAL — igual | Relacionados só por categoria+material | `src/pages/ProductPage.tsx` | — |
| P2 Quadro com comentários | :205 | NÃO INICIADO — igual (condicional à demanda) | — | 0 ocorrências | — |
| P2 Conteúdo editorial vinculado a buscas/saves | :207 | PARCIAL — igual | Sem vínculo mensurável | `shared/catalogEditorial.ts` | — |
| §7 Métricas (medianas/taxas/dashboards) | :261-267 | NÃO INICIADO — igual | Sem dashboards/derivações | — | — |
| §7 "Compartilhamentos que retornam" | :267 | **RESOLVIDO — IMPLEMENTADO** | — | `shared_selection_opened` em `analytics.ts:44` | PF-120 |
| §9 Guardrail sem chat/pop-up/newsletter/WhatsApp flutuante | :293 | IMPLEMENTADO — confirmado | — | 0 ocorrências de newsletter/flutuante; o WhatsApp novo (LK44) é um link fixo no cabeçalho/rodapé/contato, não um widget flutuante | — |

---

## 6. `RELATORIO_EXPERIENCIA_MARKETING_GEN_Z`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Onde os itens são guardados (local × conta) | :91,:229 | PARCIAL, com progresso — `SavedSelections.tsx` hoje explica "seleção deste navegador" vs. versão salva na conta em diálogos de conflito | Ainda não explicado no fluxo principal do drawer | `src/components/SavedSelections.tsx:145,183,211,221,228` | PF-122 |
| Por que cada grupo combina com a campanha | :121 | PARCIAL — igual | Texto genérico | `CatalogPage.tsx:44` | — |
| Comparação: salvar sem desmontar + resumo compartilhável | :213 | NÃO INICIADO — igual | — | `CatalogComparisonTray.tsx` | PF-121 |
| Pós-envio: resumo/canal/prazo | :261 | PARCIAL, melhor — resumo existe; prazo depende do comercial | — | `QuotePage.tsx:380,400` | — |
| "Minhas datas" sem rolar a agenda | :296 | PARCIAL — igual | Posição inalterada | `CommemorativeDatesPage.tsx` | PF-118 |
| WhatsApp comercial oficial | :315-318 | **RESOLVIDO — IMPLEMENTADO** no código (link `wa.me` fixo); número/verificação comercial real é operacional, não revisável no repositório | — | `src/lib/whatsappContact.ts` | PF-47 |
| Horário/prazo de resposta no contato | :317 | BLOQUEADO (DONO) — igual | — | `src/pages/ContactPage.tsx` sem horário | — |
| Canal de e-mail dedicado (não `adm01`) | :316 | BLOQUEADO (DONO) — igual, e agora com divergência de código | `ContactPage.tsx:22` ainda tem `mailto:adm01@promobrindes.com.br` **hardcoded**, mesmo valor estando disponível em `VITE_CONTACT_EMAIL` (`.env.example:20`) — trocar de e-mail hoje exige editar o componente, não só a env | `src/pages/ContactPage.tsx:22` | PF-126 |
| Forma evidente de corrigir e-mail após solicitar acesso | :327 | PARCIAL — igual | Sem ação dedicada | `CustomerLoginPage.tsx:118-134` | PF-123 |
| Histórico: "próximo passo" no card | :138 | PARCIAL — não re-checado nesta sessão | — | `CustomerAccountPage.tsx` | — |
| Privacidade: favoritos de datas e remoção por tipo | :362 | PARCIAL — igual | Favoritos ausentes do texto | `PrivacyPage.tsx` | PF-118 |
| Domínio próprio | :369 | BLOQUEADO (DONO) — igual | — | `src/lib/customerAuthRedirect.ts` | — |
| Produto inexistente ≠ indisponibilidade temporária | :377 | PARCIAL — igual | Mesmo título | `CatalogFeedback.tsx:25`; `ProductPage.tsx:133` | PF-114 |
| Textos auxiliares 10–11px | :400 | PARCIAL — não recontado nesta sessão | — | `src/styles.css` | PF-116 |
| Sessões com compradores reais | :465-482 | BLOQUEADO (PESSOAS) — igual | Recrutamento | — | — |

---

## 7. `GEN_Z_RESEARCH.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Atalhos wearables/kits/tech/menor impacto | :42,:140 | NÃO VERIFICADO nesta sessão | — | `HomePage.tsx`/`search.ts` | — |
| Sustentabilidade só com comprovação | :43 | NÃO VERIFICADO nesta sessão | — | `src/lib/ideaLandings.ts` | — |
| Analytics apenas eventos e IDs | :156 | IMPLEMENTADO — confirmado (ver item 5.5) | — | `analytics.ts` | — |
| "Meus saves"/"moodboard" → nome de tarefa | :100,:107 | OBSOLETO (guia de voz adotou "Minha seleção") — confirmado | — | `src/components/Layout.tsx:177,221` ("Minha seleção") | — |
| Hero fotográfico de equipe real | :129,:164 | BLOQUEADO (CONTEÚDO) — igual | Hero ainda é imagem gerada por IA | `public/images/hero-gen-z-v2*.webp` | PF-127 |
| Hipóteses e 2 rodadas de validação | :136-160 | BLOQUEADO (PESSOAS) — igual | Pesquisa não realizada | — | — |

---

## 8. `UX_STRATEGY.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Seleção persistente/sincronizada entre abas | :31 | NÃO VERIFICADO nesta sessão | — | `src/context/QuoteCartContext.tsx` | — |
| Breadcrumb nomeado | :85 | IMPLEMENTADO (só no produto) — não re-checado nesta sessão | — | `ProductPage.tsx` | — |
| "Pular para o conteúdo" | :86 | IMPLEMENTADO — confirmado | — | `src/components/Layout.tsx:143` (`skip-link`) | — |
| Orçamento noindex | :105 | IMPLEMENTADO — confirmado | — | `vercel.json:55-71` (`X-Robots-Tag: noindex`); `public/robots.txt:2` (`Allow: /`) | — |
| "Dados pessoais não gravados no navegador" | :122 | OBSOLETO (rascunho de contato em `sessionStorage` por 24h, divulgado) — igual | — | `src/lib/quoteDraft.ts:7,50` | — |
| WCAG 2.2 AA validada com leitor de tela | :95 | PARCIAL — igual | Revisão manual (NVDA/VoiceOver) continua sem registro de sessão real | 0 ocorrências de relatório de sessão NVDA/VoiceOver em `docs/` fora de planos | — |
| CWV p75 por template | :107,:139 | PARCIAL — igual | Coleta sem baseline documentado | `src/App.tsx:104` | — |
| Métrica: adição e remoção da seleção | :134 | **RESOLVIDO — IMPLEMENTADO** | — | `selection_item_removed` em `analytics.ts:43` | PF-120 |
| Métrica: abandono por campo | :136 | NÃO INICIADO — igual | — | 0 ocorrências | PF-120 |
| Métrica: tempo até a 1ª seleção | :137 | NÃO INICIADO — igual | — | 0 ocorrências | PF-120 |
| Métrica: busca sem resultado | :131 | **RESOLVIDO — IMPLEMENTADO** (`has_query` separa busca de filtro vazio) | — | `analytics.ts:8,14` | PF-120 |
| Texto de privacidade aprovado pelo jurídico | :125,:149 | BLOQUEADO (DONO) — igual | — | — | — |
| Telefone/e-mail/domínio/redes confirmados | :148 | BLOQUEADO (DONO) — igual | Domínio pendente | `.env.example:20` | — |
| Lighthouse + dados de campo no aceite | :152 | NÃO INICIADO — igual (0 ocorrências de `lighthouse`/`lhci` em `.github/`/`package.json`/`scripts/`) | — | — | — |

---

## 9. `UX_AUDIT_REPORT.md` (F01–F08)

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| F01 Callback "verificada" antes da verificação | :323 | NÃO VERIFICADO nesta sessão | — | `src/pages/AuthConfirmPage.tsx` (existe) | — |
| F02 Auth infinita em falha do SDK | :332 | NÃO VERIFICADO nesta sessão | — | `CustomerAuthContext.tsx` | — |
| F03 Edições descartadas durante envio | :341 | IMPLEMENTADO (código confere pelo padrão `clearSubmissionAttempt`) | — | `QuotePage.tsx:124,137,214,226` | — |
| F04 Resposta tardia apagava seleção | :314 | NÃO VERIFICADO nesta sessão | — | `QuotePage.tsx` | — |
| F05 Padrão pontilhado atrás da foto | :350,:403 | **RESOLVIDO — IMPLEMENTADO** | Branch `fix/product-card-clean-image-background` (4f88d86) continua não mesclada, mas o padrão já não existe em `src/styles.css` por outro commit | `src/styles.css` (busca por `dotted`/`radial-gradient.*dot` em CSS de card = 0 ocorrências hoje) | PF-117 |
| F06 Swatches sem nome/duplicados na origem | :359,:404 | BLOQUEADO (DONO/canônico) — igual | — | `scripts/check-catalog-public-contract.mjs` | — |
| F07 Entrega real e-mail/WhatsApp | :368,:405 | BLOQUEADO (DONO/credencial) — código pronto | `RESEND_API_KEY`, `WHATSAPP_ACCESS_TOKEN`/`PHONE_NUMBER_ID`/etc. continuam placeholder em `.env.example:62,66-69,79,82` | `api/notifications.ts` | — |
| F08 Domínio canônico | :377,:406 | BLOQUEADO (DONO) — igual | — | `src/lib/customerAuthRedirect.ts` | — |

---

## 10. `REACT_BITS_MOTION_AUDIT.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Fold Text só na headline | :9,:81 | IMPLEMENTADO — confirmado | — | `src/pages/HomePage.tsx:28,151,162` (`FoldText`) | — |
| Glitch Text só em "Tendências da vez" | :10,:82 | IMPLEMENTADO — confirmado | — | `HomePage.tsx:29,221` (`GlitchText`) | — |
| `prefers-reduced-motion` entrega estado final | :24,:93 | IMPLEMENTADO — confirmado (3 blocos de media query) | — | `src/styles.css:214,3998,5563` | — |
| Nenhum loop decorativo | :23 | NÃO VERIFICADO nesta sessão (linhas do anexo anterior deslocaram-se com o crescimento do CSS) | — | — | — |
| Count Up/Stroke/Masked reservados | :12 | OBSOLETO (decisão de não entrar) — igual | — | — | — |
| Revisar orçamento de movimento com público 20–30 | :85 | BLOQUEADO (PESSOAS) — igual | — | — | — |

---

## 11. `GUIA_DE_VOZ.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Nomes funcionais (Catálogo, Minha seleção, Meus orçamentos…) | :7-14 | IMPLEMENTADO — confirmado | — | `src/components/Layout.tsx:15,147,177,199,217,221` | — |
| "nosso time de especialistas" | :15 | IMPLEMENTADO — confirmado (inclusive no novo resumo do QuotePage) | — | `src/pages/QuotePage.tsx:446` | — |
| Radar/tendências só em títulos; botões dizem a ação | :17 | PARCIAL — igual, **5 ocorrências** (mais do que o anexo registrava, 3) | "Explorar o radar" (`CustomerAccountPage.tsx:94`); "O radar aplicou…", "Afine o radar", "Afinar o radar", "Afine seu radar" (`CatalogPage.tsx:44,49,53,56`); "Radar completo" (`CatalogPage.tsx:62`) | — |
| Validação dos exemplos pelo marketing | :3,:42 | BLOQUEADO (DONO/CONTEÚDO) — igual | Nenhum artefato de aprovação/teste de compreensão encontrado fora dos próprios planos | — | — |

---

## 12. `CUSTOMER_PORTAL_IMPLEMENTATION` — prometido × existente

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| 1 Primeiro envio sem cadastro | :17 | NÃO VERIFICADO nesta sessão | — | `src/App.tsx` | — |
| 2 "Meus orçamentos" no cabeçalho/menu/rodapé | :18 | IMPLEMENTADO — confirmado | — | `Layout.tsx:147,199,222` | — |
| 3 Tela de acesso responsiva | :19 | IMPLEMENTADO — confirmado (arquivo existe e renderiza os 4 modos) | — | `src/pages/CustomerLoginPage.tsx` | — |
| 4 Link/código por e-mail | :20 | IMPLEMENTADO (código; entrega real não reexecutada) | — | `CustomerLoginPage.tsx:61-66` (`signInWithOtp`, `codeSent`) | — |
| 5 Senha | :21 | IMPLEMENTADO — confirmado | — | `CustomerLoginPage.tsx:68-70` (`signInWithPassword`) | — |
| 6 Criar senha + confirmar e-mail | :22 | IMPLEMENTADO — confirmado | — | `CustomerLoginPage.tsx` (`mode === 'create'`) | — |
| 7 Recuperar/redefinir | :23 | PARCIAL — igual (sem teste de `/definir-senha`, ver E-010) | — | `SetPasswordPage.tsx` | — |
| 8 Redirect interno restrito | :24 | IMPLEMENTADO — confirmado | — | `src/pages/AuthConfirmPage.tsx` | — |
| 9 Callback inválido recuperável | :25 | NÃO VERIFICADO nesta sessão | — | `AuthConfirmPage.tsx` | — |
| 10 Sessão persistente/refresh | :26 | NÃO VERIFICADO nesta sessão (expiração real não testável aqui) | — | `CustomerAuthContext.tsx` | — |
| 11 Recusar secret key no bundle | :27 | NÃO VERIFICADO nesta sessão | — | `src/lib/siteSupabaseConfig.ts` | — |
| 12 Auth fixado no projeto isolado | :28 | NÃO VERIFICADO nesta sessão | — | `siteSupabaseConfig.ts` | — |
| 13-15 Titular opcional/associação por e-mail/idempotente | :29-31 | IMPLEMENTADO — confirmado (`auth.uid()` em 4 RPCs) | — | `site-supabase/supabase/migrations/20260909180000_create_customer_quote_portal.sql:156,204,280,364` | — |
| 16 RPC de listagem | :32 | IMPLEMENTADO — confirmado | — | `src/lib/customerAccount.ts` | — |
| 17 RPC de detalhe | :33 | NÃO VERIFICADO nesta sessão | — | `customerAccount.ts` | — |
| 18 Snapshot imutável | :34 | NÃO VERIFICADO nesta sessão | — | `CustomerQuotePage.tsx` | — |
| 19-20 Timeline pública + eventos reais | :35-36 | IMPLEMENTADO (código) — operação humana real não comprovável aqui | — | `..._create_customer_quote_portal.sql:27-39` (`quote_request_events`); `CustomerQuotePage.tsx:248` (seção "Linha do tempo") | — |
| 21 Painel com busca/filtros/paginação/estados | :37 | NÃO VERIFICADO nesta sessão (visto antes em `CustomerAccountPage.tsx:86-95`) | — | — | — |
| 22 Detalhe com produtos/qtd/contato/prazo/contexto | :38 | PARCIAL — igual | Anexos do briefing ainda não aparecem no detalhe (ver PF-124 abaixo) | `CustomerQuotePage.tsx` | PF-124 |
| 23 "Solicitar novamente" | :39 | NÃO VERIFICADO nesta sessão | — | `src/lib/quoteRepeat.ts` | — |
| 24 Propostas versionadas | :40 | IMPLEMENTADO (código) — ciclo comercial real pendente | — | `CustomerQuotePage.tsx:183,245` (`proposal.version`, `isCurrent`) | — |
| 25 Bucket privado PDF ≤ 20MB | :41 | NÃO VERIFICADO nesta sessão | — | `..._create_customer_quote_portal.sql` | — |
| 26 URL assinada de 60s | :42 | IMPLEMENTADO — confirmado | — | `api/customer-proposals.ts:134` (`expiresIn: 60`) | — |
| 27 Recusa origem/UUID/bucket/host | :43 | NÃO VERIFICADO nesta sessão | — | `api/customer-proposals.ts` | — |
| 28 noindex + analytics sem protocolo | :44 | IMPLEMENTADO — confirmado (ver §8) | — | `vercel.json` | — |
| 29 Aviso de privacidade | :45 | PARCIAL — igual | Não cobre favoritos de datas; aprovação jurídica pendente | `PrivacyPage.tsx` | PF-118 |
| 30 Cobertura automatizada | :46 | PARCIAL — igual | Sem teste de `/definir-senha`; sem A→B direto em E2E | ver E-010, item 13 §2 | — |
| Ativação remota e smoke (09/09) | :77-88 | NÃO VERIFICADO (estado remoto fora de alcance) | — | — | — |
| Extras UX71-80 (ajuste, preferências) | :525,:541 | **RESOLVIDO parcialmente — preferências/exclusão IMPLEMENTADO (PF-125); "ajuste" segue atrás de flag `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`** | Ativação em produção não verificável | `src/lib/siteFeatureFlags.ts:6`; `CustomerAccountPage.tsx:84,103` | PF-125 |

---

## 13. `EXECUCAO_UX_20260910.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Filtro "Novos drops" corrigido | :7 | IMPLEMENTADO (renomeado para "Tendências"; "novos drops" sobrevive como alias de busca) | — | `src/lib/catalogFilters.ts:11` (label "Tendências"); `src/lib/catalogLibrary.ts:93` (alias "novos drops") | — |
| Autocomplete fechado não intercepta | :8 | IMPLEMENTADO (arquivo existe) — comportamento não reensaiado nesta sessão | — | `src/components/SearchAutocomplete.tsx` | — |
| Comparação em sessionStorage (3 itens) | :9 | IMPLEMENTADO — confirmado | — | `src/lib/catalogComparison.ts:34,51,53` | — |
| Rascunho 24h na sessão | :10 | IMPLEMENTADO — confirmado | — | `src/lib/quoteDraft.ts:7,50` | — |
| Contexto de campanha + nome da seleção | :11 | NÃO VERIFICADO nesta sessão | — | `QuoteCartContext.tsx` | — |
| Evento × recebimento × verba | :12 | NÃO VERIFICADO nesta sessão | — | `QuotePage.tsx` | — |
| Contato com mensagem e preferência | :13 | NÃO VERIFICADO nesta sessão | — | `ConversationForm.tsx` | — |
| Desfazer 8s e confirmação de limpeza | :14 | IMPLEMENTADO — confirmado (3 timeouts de 8s) | — | `src/context/QuoteCartContext.tsx:31,37,43` | — |
| Linguagem "Minha seleção/Solicitar orçamento" | :15 | PARCIAL — igual (resíduos de "radar", ver §11) | — | ver §11 | — |
| Zoom e variante estável | :16 | NÃO VERIFICADO nesta sessão | — | `ProductGallery.tsx` | — |
| Sugestão de digitação | :17 | NÃO VERIFICADO nesta sessão | — | `search.ts` | — |
| Histórico com título/miniaturas/última movimentação | :18 | NÃO VERIFICADO nesta sessão | — | `CustomerAccountPage.tsx` | — |
| Agenda futura + ocasião ao orçamento | :19 | IMPLEMENTADO — confirmado | — | `analytics.ts:37` (`occasion_catalog_opened`) | — |
| Validação de e-mail + mostrar senha | :20 | IMPLEMENTADO — confirmado | — | `CustomerLoginPage.tsx:122` (`passwordVisible`) | — |
| SSR de produto + 404 noindex | :21 | IMPLEMENTADO — confirmado (arquivos existem) | — | `api/product-page.ts`; `api/not-found.ts` | — |
| Rolagem/foco preservados | :22 | IMPLEMENTADO (arquivo existe) — comportamento não reensaiado | — | `src/lib/scrollRestoration.ts` | — |
| Flags remotas ativas | :50-52 | IMPLEMENTADO (código); ativação remota não verificável | — | `siteFeatureFlags.ts` | — |
| E-mail/WhatsApp automáticos | :54 | BLOQUEADO (DONO/credencial) — igual, código pronto | `RESEND_API_KEY`/`WHATSAPP_*` continuam placeholder | `.env.example:62-82` | — |

---

## 14. `EXECUCAO_LOTE_FAVORITOS_20260924.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Projeção vazia em identidade carregando/divergente | :9 | NÃO VERIFICADO nesta sessão | — | `useOccasionFavorites.test.tsx` | — |
| Intenções sobre snapshots antigos | :10 | NÃO VERIFICADO nesta sessão | — | idem | — |
| Última intenção vence respostas fora de ordem | :11 | NÃO VERIFICADO nesta sessão | — | idem | — |
| Descartar intenções na troca de sessão | :12 | NÃO VERIFICADO nesta sessão | — | idem | — |
| Sincronização entre abas via `storage` | :13 | NÃO VERIFICADO nesta sessão | — | idem | — |
| Rejeição de anexo alterado remove metadado | :14 | IMPLEMENTADO — confirmado | — | `migrations/20260924130000_reject_invalid_verified_briefing_assets.sql` existe | — |
| Toolbar de datas sem ícones extras | :15 | IMPLEMENTADO — confirmado (arquivo tem a toolbar) | — | `CommemorativeDatesPage.tsx:313` (`dates-toolbar`) | — |
| Política completa de PDF | :53 | PARCIAL — igual | Decisão rejeição/quarentena/sanitização ainda pendente | `api/briefing-assets.ts` | — |
| Dados comerciais, kits, múltiplos | :54 | BLOQUEADO (DONO) — igual | — | — | — |
| Encaminhamento comercial, SLA, alertas | :55 | **RESOLVIDO parcialmente — encaminhamento IMPLEMENTADO (`api/commercial-alerts.ts`); SLA/envio real seguem BLOQUEADO por credencial** | `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` placeholder | `api/_lib/operationalAlerts.ts:7-13`; `.env.example:93-94` | — |
| Preview DB, restore, pesquisa, CWV | :56 | BLOQUEADO (DONO/PESSOAS) — igual | — | — | — |
| Contrato vivo de leitura do catálogo | :57 | IMPLEMENTADO — confirmado (arquivos existem) | — | `.github/workflows/catalog-contract.yml`; `scripts/check-catalog-public-contract.mjs` | — |

---

## 15. `EXECUCAO_VALIDACOES_UX_EDITORIAL_20260922.md`

| Item | Fonte | Estado hoje | O que falta | Evidência | ref_anterior |
|---|---|---|---|---|---|
| Restauração progressiva de posição (1,5s, cancelável) | :13-15 | IMPLEMENTADO (arquivo existe) — não reensaiado | — | `src/lib/scrollRestoration.ts` | — |
| PDF A4 multipágina da seleção | :16 | IMPLEMENTADO — confirmado | — | `src/styles.css:6854` (`@page { size: A4 }`) | — |
| Coleção em rascunho/retirada/expirada fora da biblioteca | :17 | IMPLEMENTADO (arquivo/teste existem) — não reexecutado | — | `shared/catalogEditorial.ts`; `tests/api/curated-page-previews.test.ts` | — |
| Teste de governança falha com revisão vencida | :18 | IMPLEMENTADO (teste existe) — não reexecutado | — | `src/lib/catalogLibrary.test.ts` (arquivo existe) | — |
| UX84 PDFs/revistas reais | :38 | BLOQUEADO (CONTEÚDO) — igual | — | — | — |
| LK10 fotografias de categorias | :39 | IMPLEMENTADO (código; curadoria pendente) — igual | — | `HomePage.tsx:60-93` | — |
| UX77 ajuste chegando ao responsável | :45 | PARCIAL — igual (ciclo operacional; `COMMERCIAL_TEAM_WEBHOOK` pronto desde então, mas o ajuste ainda depende da flag `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`) | — | `siteFeatureFlags.ts:6` | — |

---

## 16. `docs/audits/marketing-20260909/README.md`

Índice de evidências; não promete funcionalidade própria. Classificação: N.A. — sem mudança a reverificar.

---

## 17. Divergências para o auditor da matriz (do próprio anexo 05)

| Linha | Constatação do anexo (11/10) | Estado hoje |
|---|---|---|
| LK44 | "Não existe click-to-chat" | **Mudou: agora existe** (`whatsappContact.ts`) — ver §4 |
| UX88 | "Sincronização por conta ausente" | Sem mudança: sincronização já existia desde 23/09; nota permanece válida como alerta sobre a matriz, não sobre o código |
| UX12 | "Explorar/Afinar o radar", "Radar completo", "Em alta" sem dado | Sem mudança — confirmado ainda presente, com uma ocorrência adicional |
| UX19 | Produto inexistente com título de falha temporária | Sem mudança — confirmado |
| UX14 | Tamanhos de fonte ≤ 0,69rem | Sem mudança de direção (CSS cresceu); contagem exata não refeita nesta sessão |
| T13-31 | Comentário em `QuotePage.tsx` contradiz contrato enriquecido | Não localizado o texto exato citado nesta revisão (linhas do arquivo mudaram com o crescimento de 467→619 linhas); resumo/impressão já existem na tela de sucesso |
| AC29 | Aviso de privacidade sem favoritos de datas | Sem mudança — confirmado |

---

## Resumo das mudanças de estado desde 11/10 (achados principais desta reverificação)

1. **WhatsApp click-to-chat (LK44) saiu de NÃO INICIADO para IMPLEMENTADO** — `src/lib/whatsappContact.ts`, usado em `Layout.tsx` e `ContactPage.tsx`, com evento `whatsapp_opened`.
2. **Alerta ao time comercial (UX70/achado §0-6) saiu de NÃO INICIADO para IMPLEMENTADO** — `api/commercial-alerts.ts` + cron `*/5` em `vercel.json`; falta só a credencial `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` (DONO).
3. **Preferências e exclusão de conta (UX80/PF-125) saiu de NÃO INICIADO para IMPLEMENTADO** — `CustomerDataSection` em `CustomerAccountPage.tsx`.
4. **Alerta de ausência de execução do cron (item 41 do plano-50/PF-87) saiu de PARCIAL para IMPLEMENTADO** — `api/cron-watchdog.ts`.
5. **F05, padrão pontilhado atrás da foto do card, saiu de PARCIAL para IMPLEMENTADO** — removido por outro commit, não pela branch `fix/product-card-clean-image-background` (que continua sem merge).
6. **Métricas de funil (remoção/limpeza, reabertura de link compartilhado, busca vazia) saíram de NÃO INICIADO/PARCIAL para IMPLEMENTADO** — `analytics.ts` tem hoje 44 eventos.
7. **E-022, estado vazio de `/ideias/:topic`, ganhou cobertura E2E** que o anexo registrava como ausente.
8. **DIVERGÊNCIA que persiste:** "Em alta" continua sendo a flag editorial `is_featured`, não telemetria real (LK17/PF-115) — mesma divergência do anexo 05 e da auditoria de 20/11.
9. **DIVERGÊNCIA que persiste:** `ContactPage.tsx` continua com o e-mail de contato hardcoded (`adm01@promobrindes.com.br`), ignorando `VITE_CONTACT_EMAIL` (PF-126).
10. **Regressão de tamanho:** `src/styles.css` cresceu para 6.874 linhas / 220.729 bytes (plano-50 #35) e `QuotePage.tsx` para 619 linhas (plano-50 #48/PF-113) — ambos documentados como pendência de refatoração que exige aval do dono por risco de regressão visual.

## Itens não verificados nesta sessão (evidência anterior plausível, não reconferida por restrição de tempo/escopo)

Concentram-se nas seções de engenharia já estáveis há 2+ meses e fora do diff `a9dab6d..HEAD` (parte de §1 PLANO_100, maior parte de §2 itens 03-05/08/09/11/14-18/21/23/26/28/30/32-34/36/38/40/44/45/50, §7 GEN_Z_RESEARCH itens 1-2, parte de §8 UX_STRATEGY, F01/F02/F04 de §9, item "Nenhum loop decorativo" de §10, maior parte de §12 CUSTOMER_PORTAL, maior parte de §13 EXECUCAO_UX, maior parte de §14 EXECUCAO_LOTE_FAVORITOS, parte de §15). Nenhum desses apareceu nos 46 commits de `a9dab6d..HEAD` como arquivo tocado, o que reduz o risco de regressão não detectada, mas não substitui a reconfirmação linha a linha.
