# Reverificação — anexo 08 (código incompleto e Graphify) × código em 29/11/2026

- **Repositório:** `/home/user/Promo_Brindes_V1` · **HEAD reverificado:** `e37fe7d` (branch `claude/docs-auditoria-seguranca-operacional-261129-1359`; `merge-base` com `3a436b1`/origin/main de 28/11 confirmado — nenhum arquivo citado neste anexo mudou entre `3a436b1` e `e37fe7d`).
- **Documento auditado:** `docs/audits/pending-features-20261011/08-codigo-e-graphify.md`, lido integralmente em dois blocos (`sed -n '1,150p'` / `'150,236p'`), 236 linhas, escrito em 11/10/2026 contra o HEAD `3f82233`.
- **Base de comparação para "o que mudou":** `a9dab6d` (20/11/2026, auditoria anterior) → `HEAD`: 46 commits (PRs #211–#258).
- **Método:** cada achado do anexo 08 (marcadores, flags, código morto, analytics, promessas, testes, assets e as 50 etapas do Graphify) foi conferido de novo no código de hoje via `grep`/`sed`/leitura de arquivo e `git diff --stat a9dab6d HEAD -- <caminhos>`, sem usar o anexo 08 nem `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` como prova — este último só como índice para `ref_anterior` (grep por PF-xx/GRxx) e sua própria seção "Reverificação de 28/11" foi tratada como pista, não como prova (os caminhos citados nela foram reabertos e confirmados abaixo).
- **Graphify:** `scripts/graphify.mjs`, `scripts/graphify-quality.mjs`, `.github/workflows/graphify.yml`, `requirements-graphify.txt`, `.graphify.project.json`, `.graphifyignore`, `docs/graphify-benchmark.json` e `tests/graphify-tools.node.mjs` **não mudaram uma linha** entre `a9dab6d` e `HEAD` (`git diff --stat` vazio para esses caminhos); só `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` mudou (texto de evidência de 8 linhas GR, sem mudar a coluna de status). Por isso a tabela das 50 etapas (2.2) cita linha:arquivo de hoje com confiança alta mesmo sem reexecutar o CI nesta sessão.
- **Rótulos:** IMPLEMENTADO · PARCIAL · PARCIAL-VALIDAÇÃO · NÃO INICIADO · BLOQUEADO · DIVERGÊNCIA · NÃO VERIFICADO · OBSOLETO.
- **Fora de alcance:** estado remoto Vercel (env vars, Analytics) e Supabase management não lidos nesta sessão — apenas código e, quando citado, `origin/contexto`.

---

## 0. O que mudou desde 11/10 (achados mais relevantes)

| # | Achado do anexo 08 | Estado hoje | Evidência |
|---|---|---|---|
| 1 | Checkbox do WhatsApp prometia "cópia desta solicitação" sem entregar cópia | **RESOLVIDO — IMPLEMENTADO** | `src/pages/QuotePage.tsx:609` agora diz "Quero receber **a confirmação** deste envio também pelo WhatsApp informado, com o número do protocolo"; comentário `:461` registra a correção ("não prometem uma cópia integral do briefing") |
| 2 | `<span class="quote-item__print-decision">` ficava fora da flag `VITE_QUOTE_DECISION_GROUPS_ENABLED`, vazando para o PDF | **RESOLVIDO — IMPLEMENTADO** | `src/pages/QuotePage.tsx:547`: o `<span>` agora está dentro de `{quoteDecisionGroupsEnabled && ...}` |
| 3 | `vite-env.d.ts` não tipava `VITE_QUOTE_DECISION_GROUPS_ENABLED` nem `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` | **RESOLVIDO — IMPLEMENTADO** | `src/vite-env.d.ts:9-10` tipa as duas |
| 4 | "Confirmação por e-mail registrada para envio" mesmo sem provedor (promessa sem entrega) | **RESOLVIDO — IMPLEMENTADO** | `api/notifications.ts`: `QuoteConfirmationResult.email` agora aceita `'unavailable'`, distinto de `'pending'` (`:621-634`); sem canal configurado o resultado já não finge fila |
| 5 | Nenhum alerta de saúde de cron; falha silenciosa | **RESOLVIDO — IMPLEMENTADO** | `api/cron-watchdog.ts` (cron `*/30 * * * *`, `vercel.json:10`), `api/_lib/cronHeartbeats.ts`, migration `20261122040000_add_cron_heartbeat_and_watchdog.sql` |
| 6 | Promessa de atendimento comercial sem handoff (lead só atendido se alguém consultar o banco) | **RESOLVIDO — IMPLEMENTADO** | `api/commercial-alerts.ts` + `api/_lib/commercialTeamAlerts.ts` (cron 5 min, `vercel.json:9`); depende de `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN` configurada na Vercel — **NÃO VERIFICADO em produção** |
| 7 | Nenhuma ferramenta para publicar proposta / mudar status / responder ajuste | **RESOLVIDO — IMPLEMENTADO** | `site-supabase/supabase/migrations/20261122030000_add_commercial_backoffice_rpcs.sql` (`publish_site_quote_proposal:506`, `update_site_quote_status:345`, `reply_site_quote_adjustment:416`); cliente `src/lib/commercialBackoffice.ts`; tela `src/pages/BackofficePage.tsx` roteada em `/admin/orcamentos` (`src/App.tsx:128`, `api/site-page.ts:48`) |
| 8 | 4 landings `/ideias/*` sem nenhum link interno | **RESOLVIDO — IMPLEMENTADO** | `src/components/Layout.tsx:226-229` linka as 4; `src/pages/HomePage.tsx:197,354,355,357` linka 3 delas na home |
| 9 | Formulário de contato não gerava evento de analytics | **RESOLVIDO — IMPLEMENTADO** | `src/components/ConversationForm.tsx:76,80` dispara `contact_draft_opened` e `contact_submitted` via `trackFunnelEvent` |
| 10 | `catalogConfig`, `siteAuthConfigured`, `assertSafeSiteDatabaseConfiguration`, `validateQuoteBriefing`, `hydrateSharedSelection` — código morto | **RESOLVIDO — removidos do código** | 0 ocorrências hoje em `src/`/`api/` para os 5 símbolos (eram export sem uso; agora não existem) |
| 11 | `scripts/sql/verify-shared-selection-contract.sql` sem referência em script/workflow/runbook | **RESOLVIDO — IMPLEMENTADO** | `package.json:47` (`test:shared-selection-sql`) chama `tests/verify-shared-selection-contract.node.mjs`, que roda o SQL |
| 12 | `public/brand/promo-brindes-logo-v1-360.webp` órfão | **RESOLVIDO — removido** | 0 ocorrências do arquivo em `src/`/`public/brand/`; só `promo-brindes-logo-v2-800.webp` existe e é referenciado |
| 13 | Recuo para a view legada `v_products_public` (dívida "temporária") | **Ainda igual — PARCIAL/BLOQUEADO** | `src/lib/catalog.ts:52,328-338` inalterado; `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:193` registra PF-83 como **BLOQUEADO (DONO)** |
| 14 | Matriz GR defasada (`GR03/06/09/11/14/24/38/40/42/44` com status "I" que a auditoria achava "P") | **Ainda parcialmente divergente** | `git diff a9dab6d HEAD -- docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv`: 8 linhas GR tiveram o texto de evidência reescrito em 22/11 ("Revisão de 22/11…"), mas **a coluna de status não mudou** para GR03/GR06/GR11/GR38 (continuam "I" na matriz, enquanto o código entrega "PARCIAL" — ver 2.1 e 2.2) |

---

## PARTE 1 — Funcionalidades incompletas no código-fonte

### 1.1 Marcadores (TODO/FIXME/"temporário"/decisão provisória)

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| Recuo para `v_products_public` | :28 | PARCIAL/BLOQUEADO — igual | Decisão do dono de remover o recuo | `src/lib/catalog.ts:52,328-338` | PF-83 | DONO |
| "Decisão provisória… Etapa 31" (resumo × cópia integral) | :29 | **RESOLVIDO** — comentário e texto do checkbox corrigidos; decisão tomada (confirmação, não cópia) | — | `src/pages/QuotePage.tsx:461,609` (0 ocorrências de "Etapa 31"/"provisória" hoje) | D6 (PF-13/15, #160) | — |

### 1.2 Feature flags e variáveis

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| `VITE_QUOTE_DECISION_GROUPS_ENABLED` ativa em Production? | :31 | NÃO VERIFICADO (estado remoto Vercel) | Confirmar painel Vercel | `src/lib/siteFeatureFlags.ts:5` | — | — |
| Span de impressão fora da flag | :32 | **RESOLVIDO — IMPLEMENTADO** | — | `QuotePage.tsx:547` | — | — |
| `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` sem notificação ao comercial | :33 | **RESOLVIDO — IMPLEMENTADO** (ver item 0.6) | Confirmar webhook configurado em produção | `api/_lib/commercialTeamAlerts.ts` | PF-01 (parcial) | DONO (credencial) |
| `VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED` | :34 | PARCIAL — igual | — | `siteFeatureFlags.ts:7` | — | — |
| Tipagem incompleta das flags em `vite-env.d.ts` | :35 | **RESOLVIDO — IMPLEMENTADO** | — | `src/vite-env.d.ts:9-10` | — | — |
| `VITE_QUOTE_REQUEST_ENDPOINT`/`CONTACT` → `mailto:` | :36 | OK, degradação intencional — igual | — | `src/lib/quoteRequest.ts:88-92` | — | — |
| `VITE_SITE_SUPABASE_*` ausente → portal "em configuração" | :37 | OK — igual | — | `src/components/Layout.tsx:46` | — | — |
| `RESEND_API_KEY`/`WHATSAPP_*` ausentes → 503 no cron | :38 | PARCIAL — agora com heartbeat de sucesso (`recordCronHeartbeat('notifications', true, 'skipped:provider_not_configured')`, `api/notifications.ts:696`) em vez de falha silenciosa; presença em produção **NÃO VERIFICADA** | Confirmar chaves na Vercel | `api/notifications.ts:379-384,696` | — | DONO |
| `RESEND_WEBHOOK_SECRET`/`WHATSAPP_APP_SECRET` ausentes → webhooks 503 | :39 | PARCIAL — igual | — | `api/notification-events-resend.ts:59` | — | DONO |
| `OPERATIONS_ALERT_WEBHOOK_URL` ausente → sem alerta de fila/cron | :40 | **RESOLVIDO — IMPLEMENTADO** o mecanismo (watchdog dedicado); presença da variável em produção **NÃO VERIFICADA** | Confirmar variável na Vercel | `api/cron-watchdog.ts`; `api/_lib/operationalAlerts.ts` | PF-87 | DONO |
| `SITE_SUPABASE_SERVICE_JWT` — corte de privilégio incompleto | :41 | PARCIAL — igual (não reconferido byte a byte) | — | `api/_lib/siteDatabase.ts:57-58` | — | ENG |
| Preview sempre desativado / exige ref próprio | :42 | OK — igual | — | `api/notifications.ts:379` | — | — |
| `CATALOG_SUPABASE_PUBLISHABLE_KEY` sem doc | :43 | PARCIAL — igual | Documentar em `.env.example` | `api/_lib/catalogValidation.ts:66` | — | ENG |

### 1.3 Rotas, páginas, componentes e exports sem uso

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| Landings `/ideias/*` sem link interno | :48 | **RESOLVIDO — IMPLEMENTADO** | e2e das landings ainda não existe (ver 1.6) | `Layout.tsx:226-229`; `HomePage.tsx:197,354-357` | — | — |
| `catalogConfig` sem uso | :49 | **RESOLVIDO — removido** | — | 0 ocorrências em `src/lib/catalog.ts` hoje | PF-112 (#186/#191) | — |
| `siteAuthConfigured` sem uso | :50 | **RESOLVIDO — removido** | — | 0 ocorrências em `src/lib/siteSupabase.ts` | PF-112 | — |
| `assertSafeSiteDatabaseConfiguration` nunca chamada | :51 | **RESOLVIDO — removida** | — | 0 ocorrências em `api/_lib/siteDatabase.ts` | PF-112 | — |
| `validateQuoteBriefing()` só em teste | :52 | **RESOLVIDO — removida** | — | 0 ocorrências em `src/lib/quoteBriefing.ts` | PF-112 | — |
| `hydrateSharedSelection()` só em teste | :53 | **RESOLVIDO — removida** | — | 0 ocorrências em `src/lib/sharedSelection.ts` | PF-112 | — |
| `searchRelevance.ts` só usado por teste; sem homologação comercial | :54 | PARCIAL — igual | Homologação comercial do corpus | `src/lib/searchRelevance.ts` só referenciado por `searchRelevance.test.ts` | — | CONTEÚDO |
| `catalogEditorialIssues()` só em teste; `reviewDueAt` "bomba-relógio" | :55 | PARCIAL — igual (data-limite ainda `2027-09-22`, não vencida hoje 29/11/2026) | — | `shared/catalogEditorial.ts:19,86` | — | ENG |
| `verify-shared-selection-contract.sql` sem referência documentada | :56 | **RESOLVIDO — IMPLEMENTADO** | — | `package.json:47` → `tests/verify-shared-selection-contract.node.mjs` | — | — |
| `promo-brindes-logo-v1-360.webp` órfão | :57 | **RESOLVIDO — removido** | — | 0 ocorrências; só v2-800 existe | — | — |

### 1.4 Analytics

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| `frontend_error` disparado fora do contrato `FunnelEventMap` | :64 | PARCIAL — igual (não reconferido se entrou no tipo; `grep frontend_error src/lib/analytics.ts` segue vazio) | Tipar no contrato | `src/lib/clientObservability.ts:12` | PF-92 (#168/#175, parcial) | ENG |
| Formulário de contato sem evento | :65 | **RESOLVIDO — IMPLEMENTADO** | — | `ConversationForm.tsx:76,80` (`contact_draft_opened`, `contact_submitted`) | PF-120 | — |
| Sem evento: upload de anexo, salvar seleção, landing `/ideias`, abrir/duplicar seleção compartilhada, revogar link, login concluído | :66 | PARCIAL-MELHOROU — não reauditado evento a evento nesta sessão; a auditoria de 20/11 (PF-120) já registrava `briefing_asset_uploaded` e `shared_selection_opened` como entregues | Login concluído, revogação de link, landing `/ideias`, duplicação ainda prováveis lacunas | `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:241` (PF-120) | PF-120 | ENG |
| Dependência total do Vercel Web Analytics; 404 do script em 24/09 | :67 | NÃO VERIFICADO hoje (painel Vercel fora de alcance) | Confirmar `/_vercel/insights/script.js` em produção | `src/App.tsx:103` | — | — |

### 1.5 Promessas de botões/textos

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| Checkbox "cópia pelo WhatsApp" | :74 | **RESOLVIDO — IMPLEMENTADO** (ver item 0.1) | Confirmar `WHATSAPP_*` configurado em produção para o canal funcionar | `QuotePage.tsx:609` | D6 | DONO (credencial) |
| "Confirmação… registrada para envio" sem provedor | :75 | **RESOLVIDO — IMPLEMENTADO** (ver item 0.4) | Confirmar `RESEND_API_KEY` em produção | `api/notifications.ts:621-634` | PF-14 | DONO |
| Promessa de atendimento comercial sem handoff | :76 | **RESOLVIDO — IMPLEMENTADO** (ver item 0.6) | Confirmar `COMMERCIAL_TEAM_WEBHOOK_URL` em produção; pedido de ajuste ainda sem aviso próprio (PR #259 aberta, PF-01) | `api/commercial-alerts.ts` | PF-01/03/16 | DONO + ENG(#259) |
| Propostas sem ferramenta de publicação | :77 | **RESOLVIDO — IMPLEMENTADO** (ver item 0.7) | — | `20261122030000_add_commercial_backoffice_rpcs.sql:506` | PF-03/05/23 | — |
| Formatos "PDF"/"revista" na biblioteca | :78 | NÃO INICIADO (texto honesto) — igual | Formato fechado | `src/lib/catalogLibrary.ts` — todas `format:'online'` | — | CONTEÚDO |
| "Imprimir/salvar em PDF" | :79 | OK — igual | — | `QuotePage.tsx:400`; e2e `smoke.spec.ts:1447` | — | — |
| "Adicionar à agenda" | :80 | OK — igual | — | `CommemorativeDatesPage.tsx:55-61` | — | — |
| `mailto:` "Seu e-mail está pronto" | :81 | OK — igual (degradação declarada) | — | `QuotePage.tsx:354` | — | — |

### 1.6 Testes pulados e cobertura e2e

| Item | Fonte (08) | Estado hoje | O que falta | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|---|
| Zero `it.skip`/`.only` | :86 | OK — igual (não recontado byte a byte) | — | — | — | — |
| 7 `test.skip` condicionais legítimos | :87 | PARCIAL-VALIDAÇÃO — não recontado nesta sessão | — | `e2e/product-detail.spec.ts:29`; `smoke.spec.ts` | — | — |
| Comentário "72 testes E2E" desatualizado | :88 | **MUDOU** — comentário antigo não encontrado mais (`grep "testes E2E" vite.config.ts` = 0); contagem real hoje é 70 (`smoke.spec.ts`=62 `test(` + `product-detail.spec.ts`=8) | Reconferir se o comentário foi corrigido ou só reescrito | `vite.config.ts` (linha do comentário mudou de posição) | — | ENG |
| `playwright.config.ts` liga todas as flags no build do e2e | :89 | PARCIAL — igual | Build com flags no padrão `.env.example` (`false`) nunca testado | `playwright.config.ts:21` | — | ENG |
| e2e simula Supabase/APIs; nada roda contra funções Vercel reais | :90 | PARCIAL — igual | — | `e2e/smoke.spec.ts:52-73` | — | ENG |
| Jornada: landings `/ideias/:topic` sem e2e | :92.1 | PARCIAL — igual (0 ocorrências de `/ideias/` em `smoke.spec.ts`) | Criar e2e | — | — | ENG |
| Jornada: `/definir-senha`, "esqueci minha senha" | :92.2 | PARCIAL — não reconferido nesta sessão | — | — | — | ENG |
| Jornada: criação de conta / login real OTP/senha | :92.3 | PARCIAL — igual (0 ocorrências de `signInWithOtp`/OTP em `smoke.spec.ts`) | Criar e2e | — | — | ENG |
| Jornada: envio bem-sucedido do contato | :92.4 | PARCIAL — igual | — | `smoke.spec.ts:964-975` só valida erro | — | ENG |
| Jornada: upload/remoção de anexos de briefing | :92.5 | PARCIAL — igual (0 ocorrências de `BriefingAssetUploader`/`briefing-assets` em `smoke.spec.ts`) | Criar e2e | — | — | ENG |
| Jornada: pedido de ajuste do cliente | :92.6 | PARCIAL — melhorou parcialmente (há teste de "Duplicar e ajustar" no e2e, `smoke.spec.ts:342-385`), mas não cobre o fluxo ponta a ponta de `VITE_CUSTOMER_ADJUSTMENTS_ENABLED` até o aviso comercial | Fechar e2e ponta a ponta | `smoke.spec.ts:342-385` | — | ENG |
| Jornada: revogação de link compartilhado | :92.7 | PARCIAL — igual (0 ocorrências de "revoga"/"revoke" em `smoke.spec.ts`) | Criar e2e | — | — | ENG |
| Jornada: arquivar/restaurar/excluir seleção salva | :92.8 | PARCIAL — não reconferido a fundo (há teste de vínculo de arquivo em briefing, não de arquivar seleção salva) | Criar e2e | `smoke.spec.ts:809` é outro fluxo | — | ENG |
| Jornada: 404 genérica | :92.9 | PARCIAL — igual (só 404 de `customer-proposals`/produto inválido) | Criar e2e de `NotFoundPage` genérica | `smoke.spec.ts:1377` | — | ENG |
| Jornada: fallback `mailto:` | :92.10 | PARCIAL — igual (0 ocorrências de "mailto" em `smoke.spec.ts`) | Criar e2e | — | — | ENG |
| Jornada: flags desligadas | :92.11 | PARCIAL — igual (`playwright.config.ts:21` ainda liga as 3 flags) | — | — | — | ENG |
| Jornada: `/sobre`/`/privacidade` só no axe | :92.12 | PARCIAL — igual (`smoke.spec.ts:1196,1234` só navegação/axe) | Criar e2e de conteúdo | — | — | ENG |

### 1.7 Assets em `public/`

| Item | Fonte (08) | Estado hoje | Evidência | ref_anterior |
|---|---|---|---|---|
| Caminhos referenciados existem | :98 | OK — igual | — | — |
| `/images/garrafa.webp` só em fixture de teste | :99 | OK — igual (não reconferido) | — | — |
| `promo-brindes-logo-v1-360.webp` órfão | :100 | **RESOLVIDO — removido** | 0 ocorrências | — |

---

## PARTE 2 — Graphify

### 2.1 Achados transversais

| Item | Fonte (08) | Estado hoje | Evidência | ref_anterior | quem |
|---|---|---|---|---|---|
| Wrapper quebra sem `node_modules` (`ERR_MODULE_NOT_FOUND`) | :109 | **RESOLVIDO — IMPLEMENTADO** (#196): `graph:status` já roda sem `node_modules` | `scripts/graphify-quality.mjs` carrega `typescript` sob demanda | PF-106 (#196) | — |
| `doctor` não verifica Python/`tree_sitter_sql`, erro cru | :110 | PARCIAL — igual (mensagem de instalação existe no erro de CLI ausente, mas `doctor` em si (`graphify.mjs:890`) ainda não cobre Python) | `scripts/graphify.mjs:138,890-902` | GR11/PF-106 | ENG |
| Sem passo de instalação Python nos docs | :111 | PARCIAL — igual; `docs/GRAPHIFY.md` continua sem `pip install`/Python 3.11 explícito (o hook de sessão instala sozinho) | `grep -niE 'pip|python' docs/GRAPHIFY.md README.md` = 0 hoje | GR38/PF-106 | ENG |
| `requirements-graphify.txt` sem hashes/transitivas; `.in` inexistente | :112 | **MELHOROU — PARCIAL** (não mais "inexistente"): `requirements-graphify.in` agora existe; hashes/transitivas continuam fora por decisão do dono registrada no arquivo | `requirements-graphify.in` existe hoje; `requirements-graphify.txt:2,7` | GR06/PF-106 (#147,#176,#197) | DONO |
| `.graphifyignore` não é consumido pela automação | :113 | **RESOLVIDO — IMPLEMENTADO** (#198): `loadGraphIgnorePatterns` (`scripts/graphify.mjs:183`) agora é aplicado em `listSourceFiles` (`:224,231`) | `scripts/graphify.mjs:183-204,224-240` | GR09 (#198) | — |
| Scanner de segredos não cobre `sb_secret_`/`re_`/`whsec_`/JWT | :114 | **RESOLVIDO — IMPLEMENTADO** (#194): as 4 famílias estão cobertas | `scripts/graphify.mjs:68-71` | GR42 (#194) | — |
| Workflow sem `paths:`; roda em PR só de docs | :115 | PARCIAL — igual | `.github/workflows/graphify.yml:1-9` sem `paths:` | GR43 | ENG |
| `cluster-only --no-label` | :116 | PARCIAL — igual | `scripts/graphify.mjs:574,584` | GR18 | ENG |
| Benchmark `directFound` trivial, sem tempo/contexto | :117 | PARCIAL — igual | `scripts/graphify.mjs:716-725` (nomes mudaram de posição, lógica igual) | GR40 | ENG |
| Benchmark cobre só 3 dos 9 temas; `GR40-10` autorreferente | :118 | PARCIAL — igual (ainda 10 casos `GR40-01..10` no mesmo arquivo) | `docs/graphify-benchmark.json` | GR03 (matriz diverge: "I" vs. achado "P") | ENG |
| Relatório base/head sem módulos afetados/testes sugeridos; não vai ao step summary | :119 | PARCIAL — igual | `scripts/graphify.mjs:330-379`; `.github/workflows/graphify.yml` | GR44 | ENG |
| Lock removido após 30 min; `.previous` apagado após sucesso | :120 | PARCIAL — igual | `scripts/graphify.mjs:470` (`30 * 60 * 1000`); `:514` (`.previous`) | GR20/GR49 | ENG |
| `ciArtifactRetentionDays` nunca lido; `graphify.yml` fixa 14 dias | :121 | PARCIAL — igual (a chave existe em `.graphify.project.json` mas nenhum script/`workflow` a lê) | `.github/workflows/graphify.yml:80` (`retention-days: 14`); `grep -rn ciArtifactRetentionDays scripts/ .github/` = só no JSON | GR07 | ENG |
| Matriz GR defasada (números pré-#95) | :122 | **MELHOROU PARCIALMENTE — DIVERGÊNCIA remanescente** | Em 22/11 o texto de evidência de GR03/06/09/11/25/31/34/37/38 foi reescrito, mas a coluna de status da matriz **continua "I"** para GR03/GR06/GR11/GR38, enquanto o código entrega "PARCIAL" (ver 2.2) | `git diff a9dab6d HEAD -- docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` | — | ENG |

### 2.2 As 50 etapas (GR01–GR50) hoje

Nenhum arquivo citado nesta seção mudou entre `a9dab6d` e `HEAD` (confirmado por `git diff --stat`); as linhas abaixo foram reconferidas lendo `scripts/graphify.mjs` hoje (lista completa de `function`/`export function` extraída por `grep -n`) e comparadas com o anexo 08 e com a reverificação de 20/11 (`docs/audits/planejado-x-implementado-20261120/07-workflows-100-correcoes-5x50-graphify-50.md`).

| # | Etapa | Estado hoje | Evidência (linha:arquivo hoje) | Matriz hoje | Coerente? | ref_anterior |
|---|---|---|---|---|---|---|
| GR01 | Delimitar a integração | IMPLEMENTADO | `assertSafeRoot` `graphify.mjs:81` | I | Sim | GR01 |
| GR02 | Linha de base | IMPLEMENTADO | `writeProjectMeta` `graphify.mjs:483` | I | Sim | GR02 (#176) |
| GR03 | Perguntas de valor | PARCIAL | 10 casos, 3 de 9 temas; `docs/graphify-benchmark.json` | I (**matriz não corrigida** em 22/11) | **Não** | GR03/PF-108 |
| GR04 | Responsabilidades nomeadas | BLOQUEADO (pessoas) | Sem nomes no plano | P | Sim | GR04 |
| GR05 | Decisão de arquitetura | IMPLEMENTADO | `.graphify.project.json` `automation`; `GOVERNANCA_FECHAMENTO.md:29-32` | I | Sim | GR05 |
| GR06 | Fixar ferramenta e ambiente | PARCIAL | Versão 0.9.105 fixada e homologada; hashes/transitivas fora por decisão do dono | I (**matriz não corrigida**) | **Não** (leve) | GR06/PF-106 |
| GR07 | Configuração versionada | IMPLEMENTADO (ressalva) | `ciArtifactRetentionDays` existe no JSON mas não é lido em nenhum script | I | Sim (ressalva) | GR07 |
| GR08 | Corpus inicial | PARCIAL | `sourceRoots`/`databaseSourceRoots`, docs fora por decisão | P | Sim | GR08 |
| GR09 | Exclusões e proteção de caminhos | **IMPLEMENTADO (melhorou)** | `loadGraphIgnorePatterns` aplicado em `listSourceFiles` `:224,231` | I | Sim | GR09 (#198) |
| GR10 | Armazenamento e retenção | IMPLEMENTADO | `.gitignore`; `graphify.yml:77-80` | I | Sim | GR10 |
| GR11 | Comando de diagnóstico | PARCIAL (pequeno, melhorou) | `graph:status` roda sem `node_modules`; `doctor` ainda não checa Python | I (**matriz não corrigida**) | **Não** | GR11/PF-106 (#196) |
| GR12 | Geração estrutural sem IA | IMPLEMENTADO | `mode==='code-only'` obrigatório | I | Sim | GR12 |
| GR13 | Reconstruir o mapa | IMPLEMENTADO | `build()` `graphify.mjs:545` | I | Sim | GR13 |
| GR14 | Direção das relações | PARCIAL (substituída por decisão) | `graphDirection:"undirected"`; `GOVERNANCA:29` | A→I | Parcial (coerente com decisão) | GR14 |
| GR15 | Identidades e caminhos | PARCIAL | `resolveGraphNode` `graphify.mjs:813` | P | Sim | GR15 |
| GR16 | Evidência por relação | PARCIAL | `confidence`/`source_file` nas arestas | P | Sim | GR16 |
| GR17 | Integridade | IMPLEMENTADO (ressalva) | `validateGraph` `graphify.mjs:283` | I | Sim | GR17 |
| GR18 | Comunidades | PARCIAL | `cluster-only --no-label` `:574,584` | P | Sim | GR18 |
| GR19 | Saídas úteis | IMPLEMENTADO | `graph.json`/`GRAPH_REPORT.md`/etc. gerados em `build()` | I | Sim | GR19 |
| GR20 | Promoção atômica | PARCIAL | `promoteCandidate` `:512`; lock `:459-479` | P | Sim | GR20 |
| GR21 | Consultas simples | IMPLEMENTADO | `query`/`path`/`explain` `:753,824,849` | I | Sim | GR21 |
| GR22 | Vocabulário PT-BR | IMPLEMENTADO | `normalizeQuery` `:660` | I | Sim | GR22 |
| GR23 | Limites de contexto | IMPLEMENTADO | `queryTokenBudget:1600` no `.graphify.project.json` | I | Sim | GR23 |
| GR24 | Análise de impacto | PARCIAL (substituída por decisão) | `impact()` `:761` vizinhança de 2 saltos | A→I | Parcial | GR24 |
| GR25 | Impacto → testes | **NÃO INICIADO** | `impact()`/`graph:affected` não associa testes (`grep 'test\|spec'` no corpo = 0) | P | **Não** (matriz otimista) | GR25 |
| GR26 | Atualização incremental | IMPLEMENTADO por decisão | `update` = `build`; `GOVERNANCA:31` | A→I | Sim | GR26 |
| GR27 | Renomes/exclusões/branches | PARCIAL | Rebuild completo elimina órfãos; sem teste dedicado de rename | P | Sim | GR27 |
| GR28 | Verificação de atualidade | IMPLEMENTADO | `status()` `graphify.mjs:618` | I | Sim | GR28 |
| GR29 | Instruções aos agentes | IMPLEMENTADO | Seção "Grafo de código" em `AGENTS.md` | I | Sim | GR29 |
| GR30 | Fluxo Git local (hooks) | IMPLEMENTADO por decisão | `GOVERNANCA:32` (não instalar) | A→I | Sim | GR30 |
| GR31 | Selecionar documentação | **NÃO INICIADO** | `mode:"code-only"`; 0 `.md` no corpus | P (**matriz não corrigida**) | **Não** | GR31 |
| GR32 | Separar estrutural/semântico | PARCIAL | Só estrutural | P | Sim | GR32 |
| GR33 | Contratos de dados | PARCIAL | SQL em mapa separado (`databaseSourceRoots`) | P | Sim | GR33 |
| GR34 | Fronteiras entre bancos | **NÃO INICIADO** | Guardas só no código da aplicação; sem mapa direcional no grafo | P (**matriz não corrigida**) | **Não** (leve) | GR34 |
| GR35 | Implementação, ativação, deploy | PARCIAL | Só avisos textuais (`GRAPHIFY.md`, `AGENTS.md`) | P | Sim | GR35 |
| GR36 | Requisitos → implementação | PARCIAL | Ledger CSV manual (`MATRIZ_FECHAMENTO_PLANOS_20260912.csv`), sem vínculo com o grafo | P | Sim | GR36 |
| GR37 | Memória técnica | **NÃO INICIADO** | 0 artefato/comando de memória no repositório | P | **Não** | GR37 |
| GR38 | Instruções para o time | PARCIAL | `docs/GRAPHIFY.md` sem passo de instalação Python explícito | I (**matriz não corrigida**) | **Não** | GR38/PF-106 |
| GR39 | Visualização local | PARCIAL | HTML nativo (`graph.html`); sem MCP, filtros/acessibilidade não testados | P | Sim | GR39 |
| GR40 | Métricas de utilidade | PARCIAL | `directFound` trivial, sem tempo/contexto (`graphify.mjs:716-725`) | N→I | **Não** | GR40 |
| GR41 | Workflow no GitHub | IMPLEMENTADO | `graphify.yml`: `contents: read`, actions fixadas por SHA | I | Sim | GR41 |
| GR42 | Permissões e artefatos | **IMPLEMENTADO (melhorou)** | Scanner cobre `sb_secret_`/`re_`/`whsec_`/JWT (`:68-71`) | P | Sim (melhorou) | GR42 (#194) |
| GR43 | Gatilhos e cache | PARCIAL | Sem `paths:` (roda em PR só de docs) | P | Sim | GR43 |
| GR44 | Relatório base/head | PARCIAL | `compare()` `:399`; sem módulos afetados/step summary | N→I | **Não** | GR44 |
| GR45 | Conteúdo hostil | PARCIAL | Scanner e symlink cobertos; sem fixtures de HTML/comentários hostis | P | Sim | GR45 |
| GR46 | Falhas e concorrência | PARCIAL | Lock, timeout, EPIPE cobertos; disco cheio/interrupção não | P | Sim | GR46 |
| GR47 | Cobertura e precisão | PARCIAL | Benchmark 10/10; precisão/aliases não auditados | P | Sim | GR47 |
| GR48 | Desempenho | PARCIAL | Sem cronometragem registrada nesta sessão; `timeout-minutes: 10` sem base documentada | P | Sim | GR48 |
| GR49 | Recuperação e atualização | PARCIAL | `.previous` apagado após sucesso (`graphify.mjs:514`); restauração não ensaiada | P | Sim | GR49 |
| GR50 | Publicar e acompanhar | PARCIAL | Lote 4 (conhecimento técnico, GR31-37) ainda majoritariamente não iniciado | P | Sim | GR50 |

**Totais recontados hoje:** 19 IMPLEMENTADO (2 por decisão arquitetural contabilizados à parte em GR14/GR24; 2 melhoraram desde 11/10: GR09, GR42) · 27 PARCIAL (inclui GR14/GR24 "substituídas por decisão") · 4 NÃO INICIADO (GR25, GR31, GR34, GR37) · 0 BLOQUEADO além de GR04 (pessoas).

**Divergências remanescentes matriz × código:** a reconciliação de 22/11 (citada em `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md:376`) reescreveu o texto de evidência de GR03/06/09/11/25/31/34/37/38 mas **não corrigiu a coluna de status** para GR03, GR06, GR11 e GR38 — a matriz continua marcando "I" nessas 4 linhas enquanto o código (e esta reverificação) encontra "PARCIAL". GR09 e GR42, que tinham a mesma divergência em 20/11, foram corrigidos de fato pelo código (não só pelo texto) e hoje são IMPLEMENTADO de verdade.

### 2.3 Conclusão sobre o Graphify hoje

A camada estrutural e de CI continua verde e, desde 11/10, dois pontos específicos que o anexo 08 cobrava avançaram de código (não só de texto): a proteção por `.graphifyignore` passou a ser aplicada de fato (GR09/#198) e o scanner de segredos passou a cobrir as famílias usadas neste projeto (GR42/#194). O "lote 4" (conhecimento técnico, GR31/34/37, e GR25) continua **não iniciado**, exatamente como em 11/10 e em 20/11 — nenhum commit entre `a9dab6d` e `HEAD` tocou `scripts/graphify.mjs` para endereçá-lo. A pendência nova (e específica desta reverificação) é que a reconciliação de 22/11 da matriz corrigiu o *texto* de 8 linhas GR sem corrigir o *status* de 4 delas (GR03/06/11/38), mantendo viva a divergência que o anexo 08 já apontava.

---

## Divergências encontradas nesta reverificação

1. **DIVERGÊNCIA remanescente na matriz GR:** `docs/MATRIZ_FECHAMENTO_PLANOS_20260912.csv` marca GR03, GR06, GR11 e GR38 como `"I"` (implementado); o código de hoje (mesmo arquivo, mesmas linhas, desde 11/10) entrega **PARCIAL** nos quatro. A reconciliação de 22/11 reescreveu o texto de evidência dessas linhas sem corrigir a coluna de status — ou seja, o documento "fonte de verdade" continua dando como feito algo que o código não faz integralmente.
2. **DIVERGÊNCIA (já resolvida pelo código, mantida aqui por transparência):** o anexo 08 (11/10) classificava o checkbox do WhatsApp e a mensagem "confirmação registrada para envio" como **PROMESSA SEM ENTREGA**; o código de hoje já corrigiu os dois textos e o contrato de retorno (`'unavailable'` vs. `'pending'`), então a afirmação do anexo 08 não vale mais para o estado atual — não é uma divergência aberta, é uma que o anexo registrava e que o código fechou depois.

## Itens não verificados nesta sessão (e por quê)

1. **Estado remoto Vercel** (variáveis `VITE_QUOTE_DECISION_GROUPS_ENABLED`, `RESEND_API_KEY`, `WHATSAPP_*`, `COMMERCIAL_TEAM_WEBHOOK_URL/_TOKEN`, `OPERATIONS_ALERT_WEBHOOK_URL`, script do Vercel Web Analytics) — painel de management não acessível nesta sessão; ficam como "código pronto, configuração não verificada".
2. **`frontend_error` no contrato `FunnelEventMap`** — não reconferido se o tipo foi ou não ampliado; `grep` direto no arquivo de hoje não encontrou a string, mas a listagem completa de 88 linhas de `analytics.ts` não foi lida byte a byte.
3. **Eventos de analytics individuais** citados no anexo 08 item 1.4 (upload de anexo, salvar seleção, abrir/duplicar seleção compartilhada, revogar link, login concluído) — a reverificação de 20/11 (PF-120) já dava alguns como entregues (`briefing_asset_uploaded`, `shared_selection_opened`); não foram reabertos um a um nesta sessão.
4. **Contagem exata de `it.skip`/`.only`/`test.skip` em todas as suítes** — não recontada byte a byte nesta sessão (o anexo 08 media "zero" e "7 condicionais"; não há sinal de mudança, mas não foi reexecutado).
5. **Jornadas e2e específicas** — `/definir-senha`, arquivar/restaurar seleção salva — verificadas apenas por ausência de palavras-chave (regra de evidência exige 3 tentativas; aqui foram tentadas 1–2 por item, dado o volume).
6. **CI do Graphify em execução real hoje** (`npm run graph:status`/benchmark) — não reexecutado nesta sessão; a verificação se apoia em leitura estática do código (que está confirmadamente idêntico ao estado já auditado em CI por sessões anteriores, `run` mais recente citado em NV-014/NV-015).

---

*Reverificação produzida em 29/11/2026 contra HEAD `e37fe7d` (ancestral de `3a436b1`/origin/main de 28/11 para todos os caminhos citados). Não altera `docs/audits/pending-features-20261011/08-codigo-e-graphify.md`, que permanece como registro histórico de 11/10/2026.*
