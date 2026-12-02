# Regras de Negócio — Promo Brindes V1

**Gerado em:** 2026-11-01
**Revisão de fatos:** 2026-11-10 (SHA origin/main d312cad) — RNs com status alterado nesta revisão citam arquivo:linha do código vigente.
**Revisão de fatos:** 2026-12-01 (SHA origin/main fb05fc7) — 18 RNs vencidas pela auditoria de 20/11 e pela reverificação de 29/11 (NOVO-DOC-09, DV-062..DV-074) foram revistas: 12 passam a RESOLVIDA, 2 a PARCIAL e 4 seguem VIGENTE com o texto corrigido, sempre com a evidência na coluna Fonte; "aplicada" = presente no ledger remoto de `origin/contexto:docs/contexto/supabase/migrations.md`.
**SHA main referência:** b19311989efe273e47dd8949ef126225206ad208
**Fontes:** `AUDITORIA.md` (A-001..A-022), `docs/AUDITORIA_FUNCIONALIDADES_PENDENTES_20261011.md` (PF-01..PF-127), código `src/`, `api/`, `site-supabase/supabase/migrations/`

Legenda de status: **VIGENTE** = aplicada no código · **SUSPEITA** = código diverge do documento · **CONTRADITÓRIA** = documentos afirmam coisas opostas · **RESOLVIDA** = a ausência ou o defeito descrito deixou de existir no código · **PARCIAL** = resolvida em parte, o resto está escrito na linha.

---

## 1. Catálogo

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-CAT-01 | Catálogo público B2B sem checkout; só vitrine + solicitação de orçamento | AUDITORIA.md §1 | VIGENTE |
| RN-CAT-02 | Reconciliação de itens do orçamento contra catálogo canônico (`reconcileQuoteItems`) | `api/_lib/catalogValidation.ts:33-38,102-121` | VIGENTE |
| RN-CAT-03 | Cor sem `variantId` só é reconciliada quando o nome casa inequivocamente (1 match); caso contrário 422 `catalog_variant_unavailable` | `api/_lib/catalogValidation.ts:110-118,120` + AUDITORIA.md A-021 | VIGENTE |
| RN-CAT-04 | Ordenação "Curadoria Promo" aplicada no navegador só sobre a página carregada | `src/pages/CatalogPage.tsx:30,44,64` + PF-18 | SUSPEITA — texto promete curadoria humana inexistente |
| RN-CAT-05 | Descrição padrão "Personalize este produto…" exibida mesmo com `allowsPersonalization=false` | `src/components/ProductCard.tsx:43-49` + PF-19 | SUSPEITA |
| RN-CAT-06 | Faixa de público "Escala: 51–200 un." exibe pessoas como unidades | `src/lib/campaignPresets.ts:98` + PF-20 | SUSPEITA |
| RN-CAT-07 | Contrato público monitorado por sonda diária (36 colunas) | PR #83 `feat/catalog-contract-monitor` | VIGENTE |
| RN-CAT-08 | Recuo temporário para view legada `v_products_public` ativo em 3 pontos (fase B pendente) | `src/lib/catalog.ts:52,326-336` + PF-83 | VIGENTE |
| RN-CAT-09 | `variant_id` tratado no código mas nunca exposto → gera 422 (código morto) | `api/_lib/catalogValidation.ts:38-39,114-115` + PF-83 | SUSPEITA |
| RN-CAT-10 | Catálogo sem prazo máximo de leitura (skeleton infinito se conexão travar) | Prazo de 12 s com `AbortController`: `src/lib/catalog.ts:280,321-323` (`CATALOG_REQUEST_TIMEOUT_MS`) + AUDITORIA.md A-011 | RESOLVIDA |
| RN-CAT-11 | Personalização por família limitada a `allows_personalization` + `min_quantity` | `src/lib/catalog.ts:58-92` + PF-46 | VIGENTE |

## 2. Orçamentos / Brindes

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-ORC-01 | Orçamento anônimo permitido; conta opcional | `src/pages/QuotePage.tsx:369,372` + PF-28 | VIGENTE |
| RN-ORC-02 | Timeout de envio 28 s no cliente (`REQUEST_TIMEOUT_MS=28_000`); servidor encerra em 24 s com janela de confirmação de 8 s | `src/lib/http.ts:3,69` + `api/_lib/leadHandler.ts:9,11` + AUDITORIA.md A-019 | VIGENTE |
| RN-ORC-03 | Idempotência do envio (chave de idempotência; duplicata não cria 2 pedidos) | `api/_lib/leadHandler.ts` | VIGENTE |
| RN-ORC-04 | Timeout aborta via `AbortController` e o timer é mantido vivo durante `response.json()`; limpo no `finally` — trava no corpo está coberta | `src/lib/http.ts:69,85-89,109-111` + AUDITORIA.md A-006 | VIGENTE |
| RN-ORC-05 | Quantidade antiga ajustada ao novo mínimo sem aviso ao repetir orçamento | `src/lib/quoteItems.ts:173` + PF-43 | SUSPEITA |
| RN-ORC-06 | Cliente bloqueado após 3 ajustes pendentes (`too_many_pending_adjustments`); deixou de ser permanente: o back-office muda o status do ajuste | `20260923120000_audit_security_reliability_hardening.sql:202-205` + `reply_site_quote_adjustment` em `20261122030000_add_commercial_backoffice_rpcs.sql:416` + PF-04 | VIGENTE |
| RN-ORC-07 | Pedidos de ajuste atrás de flag `VITE_CUSTOMER_ADJUSTMENTS_ENABLED`; o pedido já enfileira alerta ao comercial (trigger `quote_adjustment_requests_enqueue_commercial_alert`) | `src/lib/siteFeatureFlags.ts:6` + `20261128160000_add_commercial_team_adjustment_alert.sql:124,146` (aplicada) + PF-25 | VIGENTE |
| RN-ORC-08 | Grupos de decisão (principal/alternativa) e links persistentes atrás de flags; o selo da impressão só aparece com a flag ligada (vazamento corrigido em fa7365b, #156) | `siteFeatureFlags.ts:5-7` + `src/pages/QuotePage.tsx:621` (`quote-item__print-decision` sob `quoteDecisionGroupsEnabled`) + PF-51 | VIGENTE |
| RN-ORC-09 | Rascunho "fica salvo" mesmo com falha no `sessionStorage` (`saveQuoteDraft` retorna void) | `src/lib/quoteDraft.ts:52,62-83` + PF-21 | SUSPEITA |
| RN-ORC-10 | Formulário começa por dados pessoais; contexto do briefing só leitura no orçamento | `src/pages/QuotePage.tsx:434,439-446` + PF-41 | VIGENTE |
| RN-ORC-11 | Telefone obrigatório no orçamento, opcional no contato | `src/pages/QuotePage.tsx:442` vs `ConversationForm.tsx:110` + PF-42 | CONTRADITÓRIA — sem decisão do dono |
| RN-ORC-12 | Nenhum aviso ao time comercial quando chega orçamento/contato/ajuste (lead parado no banco) | Os três enfileiram alerta: `20261106150448_add_commercial_team_quote_alert.sql`, `20261117010000_add_commercial_team_contact_alert.sql:56`, `20261128160000_add_commercial_team_adjustment_alert.sql:146` (todas aplicadas); a entrega depende de `COMMERCIAL_TEAM_WEBHOOK_URL` na Vercel (F-01) + PF-01 | PARCIAL — código pronto, destino em produção pendente |
| RN-ORC-13 | Sem responsável, estados operacionais ou SLA por pedido | PF-02 | VIGENTE (ausência) |

## 3. Favoritos

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-FAV-01 | Favoritos por conta (`customer_occasion_favorites`), 24 testes do hook | PRs #33 #35 #36 #44 #45 #47 | VIGENTE |
| RN-FAV-02 | Rollback usa revisão por item + snapshot de intenções no início da leitura; intenção pendente não é liberada por observação antiga | `src/lib/useOccasionFavorites.ts:156-203` + AUDITORIA.md A-003 | VIGENTE |
| RN-FAV-03 | Escrita serializada por cadeia: `enqueueRemoteWrite` usa `mutationKey` por dono+ocasião e fila de intenções | `src/lib/useOccasionFavorites.ts:212-224,371-373` + AUDITORIA.md A-004 | VIGENTE |
| RN-FAV-04 | Cache por conta (chave `account:<id>`); chave anônima mantida só quando dono é `anonymous` (chave legada preservada como `anonymous`) | `src/lib/useOccasionFavorites.ts:11,45,51,69-70` + AUDITORIA.md A-007 | VIGENTE |
| RN-FAV-05 | Promoção do cache anônimo acontece uma única vez por usuário (`promotionKey`); só itens ausentes do remoto e sem intenção pendente; intenção autenticada criada durante a carga vence | `src/lib/useOccasionFavorites.ts:281-289` + AUDITORIA.md A-010 | VIGENTE |
| RN-FAV-06 | Sem e2e multi-aba, sem offline, sem tratamento no limite de 100 | PF-53 | VIGENTE (ausência) |
| RN-FAV-07 | ACL das RPCs endurecida (`20260927103000_harden_occasion_favorites_rpc_acl.sql:6-10`); grants `service_role` divergem local/remoto | AUDITORIA.md A-016 | VIGENTE |

## 4. Autenticação / Conta / LGPD

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-AUTH-01 | `get_my_quote_request` filtra `request.id` + `customer_user_id = auth.uid()`; spam excluído | AUDITORIA.md §2 | VIGENTE |
| RN-AUTH-02 | `claim_my_quote_requests` exige e-mail confirmado; só associa sem titular com e-mail correspondente | AUDITORIA.md §2 | VIGENTE |
| RN-AUTH-03 | Proposta via URL assinada de 60 s vinculada ao titular (`get_my_proposal_document`) | `api/customer-proposals.ts:121-125` | VIGENTE |
| RN-AUTH-04 | Rate limit de propostas/anexos estourado vira 404 em vez de 429 | 429 em `api/customer-proposals.ts:120-121` e `api/briefing-assets.ts:136` (#183) + PF-27 | RESOLVIDA |
| RN-AUTH-05 | Atualização de senha com `pending`/`submittingRef`/`try-catch-finally` e botão/inputs `disabled={pending}` — bloqueio de submit concorrente implementado | `src/pages/SetPasswordPage.tsx:14-36,40` + AUDITORIA.md A-009 | VIGENTE |
| RN-AUTH-06 | `?page` normalizado a inteiro >= 1 (clamp no máximo calculado `834`); URL fracionária/negativa corrigida; `useEffect` reconcilia `page > totalPages` removendo o parâmetro | `src/lib/customerAccount.ts:118` + `src/pages/CustomerAccountPage.tsx:24,34-42,67-75` + AUDITORIA.md A-008 | VIGENTE |
| RN-AUTH-07 | Dados/consentimento persistem após logout (`emailRemainsInForm`, `consentRemainsInForm`) | Troca de titular ou logout em qualquer aba limpa contato, consentimento e rascunho: `src/pages/QuotePage.tsx:201-235`; e2e em `e2e/smoke.spec.ts:945,1011` + REVISAO_FECHAMENTO_20260912 R08 | RESOLVIDA |
| RN-AUTH-08 | `customer_profiles.company` nunca escrito; sem RPC leitura/edição de perfil | `correct_my_data(p_display_name, p_company)` e `get_my_data_access` em `20261121110000_add_titular_lgpd_rights_rpcs.sql:84,261` + PF-24 | RESOLVIDA |
| RN-AUTH-09 | Apagamento `erase_customer_data` não limpa `request_metadata`, `kit_name_snapshot` nem entregas pendentes | `20261117030000_complete_customer_data_erasure.sql` + reparo `20261117030100_repair_incomplete_customer_data_erasure.sql` (ambas aplicadas, #161) + PF-31 | RESOLVIDA |
| RN-AUTH-10 | Sem RPCs de acesso/exportação/correção/autoexclusão; Política promete o que não existe | `get_my_data_access`, `export_my_data`, `correct_my_data`, `delete_my_data` em `20261121110000_add_titular_lgpd_rights_rpcs.sql:84,136,261,301` + PF-17/PF-30 | RESOLVIDA |
| RN-AUTH-11 | Auditoria só de escrita/DDL; sem auditoria de leitura (SELECT em PII) | `20261122110000_add_pii_read_audit.sql`, `20261129100000_log_pii_read_on_customer_history.sql`, `20261129110000_log_pii_read_on_subject_export.sql` + PF-34 | RESOLVIDA |

## 5. Notificações

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-NOT-01 | Confirmação ao cliente desligada (Resend/WhatsApp adiados pelo dono); tela diz "registrada para envio" | `api/notifications.ts:588-593,642-646` + PF-07/PF-14 | VIGENTE |
| RN-NOT-02 | Cron `*/15` retorna 503 antes de `reportQueueHealth()` — ~96 execuções/dia sem log | `reportQueueHealth()` roda antes do 503: `api/notifications.ts:693-704` e `:750-757` (#190) + PF-10 | RESOLVIDA |
| RN-NOT-03 | Payload gigante → 413 `payload_too_large`; assinatura inválida → 401 `invalid_signature`; JSON inválido → 400 `invalid_json`; estrutura errada → 400 `invalid_payload` — sem 500 por JSON enviado | `api/notification-events-resend.ts:36-48,62-63,69-71,73-79` + AUDITORIA.md A-012 | VIGENTE |
| RN-NOT-04 | Sem corte de idade/cancelamento: ao ligar provedores, backlog antigo + `spam` + `@erased.invalid` serão enviados | Janela de 30 dias e exclusão de `spam`/`@erased.invalid` nos claims: `20261122060000_add_notification_backlog_age_cutoff.sql` (aplicada, #234), teste `notification_backlog_cutoff.test.sql` + PF-11 | RESOLVIDA |
| RN-NOT-05 | Sem lista de supressão, sem reprocessamento `exhausted→pending`, sem purga de órfãos | `get_site_notification_suppression`, `reprocess_site_notification_deliveries`, `purge_site_notification_provider_events` em `20261122050000_add_notification_suppression_and_reprocessing.sql:248,518,1004` + PF-12 | RESOLVIDA |
| RN-NOT-06 | Checkbox "cópia pelo WhatsApp" sempre visível; template envia só nome/protocolo/empresa (não é cópia) | `src/pages/QuotePage.tsx:457` + PF-15 | SUSPEITA |
| RN-NOT-07 | Sem vigia independente dos crons (heartbeat/lastRunAt); sem alertas (`OPERATIONS_ALERT_WEBHOOK_URL` ausente) | Vigia existe: `record_cron_heartbeat`/`check_cron_heartbeats` em `20261122040000_add_cron_heartbeat_and_watchdog.sql:42,79` e `/api/cron-watchdog` a cada 30 min (`vercel.json:10`); o alerta ainda depende de `OPERATIONS_ALERT_WEBHOOK_URL` na Vercel + PF-87/PF-88 | PARCIAL — vigia pronta, destino do alerta pendente |

## 6. Finance / Operação

| ID | Regra | Fonte | Status |
|---|---|---|---|
| RN-FIN-01 | Sem ferramenta interna: status, triagem e proposta só via SQL manual | Back-office em `/admin/orcamentos` com as RPCs de `20261122030000_add_commercial_backoffice_rpcs.sql` (#225, F-03) + PF-03 | RESOLVIDA |
| RN-FIN-02 | Retenção diária com drenagem: até 5 passadas por execução e orçamento total de 12 s | `api/retention.ts:18,20` (`TOTAL_TIME_BUDGET_MS`, `MAX_RETENTION_PASSES`) (#184, #189) + PF-85 | VIGENTE |
| RN-FIN-03 | Restore nunca ensaiado; sem RPO/RTO; Storage sem backup | PF-86 | VIGENTE (ausência) |
| RN-FIN-04 | Migrations aplicadas sem fluxo versionado nem recibo (release só lê o ledger) | O `release.yml` aplica as migrations no projeto isolado antes de promover (`release.yml:79-108`, #165, #251) + PF-77 | RESOLVIDA |
| RN-FIN-05 | Preço público consultável direto (`sale_price`, `supplier_id` via chave pública) apesar da view mínima | AUDITORIA.md A-022 | VIGENTE |
| RN-FIN-06 | Domínio oficial indefinido; canonical/sitemap/robots apontam `vercel.app` | PF-59 | VIGENTE |
