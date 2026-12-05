# Reverificação cética — `docs/RUNBOOK_INCIDENTES.md` (29/11/2026)

> Papel: reler integralmente `docs/RUNBOOK_INCIDENTES.md` (200 linhas) e conferir cada
> funcionalidade, RPC, tabela, env var, comando e número citado contra o código de hoje
> (`main`, HEAD `3a436b1`/`a54b83f`, origin/main 28/11/2026). Base da auditoria anterior:
> `a9dab6d` (20/11) / `docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md`. Nenhum documento
> anterior foi tratado como prova — toda afirmação abaixo foi conferida direto no código.

## Itens verificados

| # | Item do runbook | Estado | Evidência |
|---|---|---|---|
| 1 | Índice de runbooks relacionados (rotação de segredo, pedido do titular, ledger, cutover `site_api`, verificação DB, restore) | IMPLEMENTADO | os 6 arquivos existem: `docs/RUNBOOK_ROTACAO_SEGREDOS.md`, `RUNBOOK_PEDIDO_TITULAR.md`, `RUNBOOK_RECONCILIACAO_LEDGER.md`, `RUNBOOK_SITE_API_CUTOVER.md`, `RUNBOOK_VERIFICACAO_DB.md`, `RUNBOOK_RESTORE_SITE.md` |
| 2 | `site_notification_queue_health()` com `eligibleCount`/`oldestEligibleAgeSeconds`/`exhaustedCount`/`uncertainCount` | IMPLEMENTADO | `site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql:675-681,739` |
| 3 | Passo 1 "confirme cron rodando... `github_api`/logs da função" | DIVERGÊNCIA | `github_api` não é nome de tool/comando usado em nenhum outro lugar do repo (`grep -rn "github_api" docs/` só acha esta linha); o MCP de GitHub real chama-se `GITHUB - MCP - FOREVER` (AGENTS.md) e não lê logs de função Vercel — instrução confusa/sem caminho real para checar logs do cron |
| 4 | Passo 2: sem `RESEND_API_KEY`+`SITE_EMAIL_FROM` nem os 4 `WHATSAPP_*`, `configuredChannels()` vazio → 503 sem processar | IMPLEMENTADO | `api/notifications.ts:391-393` (checa exatamente `RESEND_API_KEY`+`SITE_EMAIL_FROM` e os 4 `WHATSAPP_ACCESS_TOKEN/PHONE_NUMBER_ID/QUOTE_TEMPLATE/GRAPH_API_VERSION`); `api/notifications.ts:684-699` retorna 503 `notification_provider_not_configured` |
| 5 | Passo 5: reabrir fila manualmente invocando `/api/notifications` com `CRON_SECRET` | IMPLEMENTADO | `api/notifications.ts:680-682` exige `Authorization: Bearer` com `CRON_SECRET` (`matchesSecret`); nota: a chamada reprocessa o lote normal (`pending`/`failed` com `next_attempt_at` vencido), não "destrava" um job específico — é o mesmo ciclo do cron disparado fora de hora, o que já atende ao objetivo do passo |
| 6 | Backoff exponencial com jitter (Etapa 11): base 60s, dobra por tentativa, teto 1h, 5 tentativas até `exhausted` | IMPLEMENTADO | `site_private.notification_policy()` retorna `retry_base_seconds=60, retry_cap_seconds=3600, max_attempts=5` (`site-supabase/supabase/migrations/20261122060000_add_notification_backlog_age_cutoff.sql:50`); `site_private.next_retry_at()` aplica `base*2^(attempts-1)` capado e jitter 0-20% (`20260916110000_add_notification_queue_policy_lease_and_backoff.sql:61-93`) |
| 7 | Reset administrativo `exhausted -> pending` com `attempts=0` é transição de primeira classe (Etapa 9), rejeitada se `attempts <> 0` | IMPLEMENTADO | linha inserida em `site_private.status_transitions`: `('notification_deliveries','exhausted','pending')` (`20260916220000_add_notification_delivery_status_machine.sql:48`); trigger `enforce_notification_delivery_lease_and_attempts` exige `attempts=0` nessa transição (`:68-114`); a própria migration cita este runbook como origem da regra (`:20-27`) |
| 8 | Reset fica registrado em `admin_audit_log` "porque não veio de uma RPC" | PARCIAL-VALIDAÇÃO | o trigger `log_admin_write()` audita qualquer escrita em `notification_deliveries` feita por um `current_user` que **não** seja `site_api` nem `service_role` (`20260916210000_add_admin_write_audit.sql:30-57`); a run book diz "rode como `service_role`" — se o operador literalmente autenticar com a role de banco `service_role` (não só a chave service-role do Supabase, que no Studio normalmente conecta como `postgres`), a escrita **não** é logada, contradizendo o texto. Qual role real o SQL Editor do Studio usa não é verificável por este repositório — NÃO VERIFICADO (estado remoto) |
| 9 | `record_site_notification_provider_acceptance` reconcilia WhatsApp incerto por `id`+`lease_token` | IMPLEMENTADO | `site-supabase/supabase/migrations/20260914120000_fix_notification_outbox_contract.sql:231` |
| 10 | Marcador `whatsapp_dispatch_started` grava antes da chamada à Meta; at-most-once | IMPLEMENTADO | usado em 8 pontos de `20261122060000_add_notification_backlog_age_cutoff.sql` (housekeeping, claims, `site_notification_queue_health`) e em `20260923200000_enrich_quote_confirmation_contract.sql:86,102` |
| 11 | Query de liberação manual do job WhatsApp incerto exige exatamente 1 linha retornada | IMPLEMENTADO | predicado da query (`status='processing' and last_error_code='whatsapp_dispatch_started' and provider_message_id is null`) é coerente com o estado gravado por `claim_site_quote_notification`/`deliverJob` (`api/notifications.ts`) |
| 12 | `admin_audit_log` com retenção de 400 dias via cron diário | IMPLEMENTADO | `purge_site_admin_audit_logs(p_retention_days default 400, ...)` (`20260923120000_audit_security_reliability_hardening.sql:88-92`); chamado com `p_retention_days: 400` em `api/retention.ts:197-201`; cron `0 3 * * *` em `vercel.json:7` |
| 13 | `notification_provider_events` deduplicado por `provider`+`provider_event_id` | IMPLEMENTADO | `unique (provider, provider_event_id)` (`20260915150000_add_notification_delivery_events.sql:36-43`) |
| 14 | `notification_request_suppressed(request_kind, request_id)` compara hash do e-mail das **entregas**, não dos eventos | IMPLEMENTADO | `site_private.notification_request_suppressed` definida em `20261122050000_add_notification_suppression_and_reprocessing.sql:200`; `site_private.email_hash` em `:33` |
| 15 | Supressão grava `exhausted`/`recipient_suppressed`, nunca `cancelled`, e não escreve em `admin_audit_log` | IMPLEMENTADO | `site_private.suppress_notification_delivery` (`20261122050000_...sql:674-716`, redefinida em `20261122060000_...sql:863`) — sem `insert into admin_audit_log`; comentário da própria função confirma a razão |
| 16 | `reprocess_site_notification_deliveries` faz `exhausted -> pending`/`attempts=0` só por este caminho, grava motivo+operador em `admin_audit_log` | IMPLEMENTADO | `site_private.reprocess_notification_deliveries_core` (`20261122050000_...sql:433-516`), porta pública exige `assert_site_operator()` (`:518-537`) |
| 17 | Pedido apagado por autoexclusão (F-30) vira `cancelled`/`recipient_erased`, não reabrível | IMPLEMENTADO | `reprocess_notification_deliveries_core` exclui `notification_request_erased(...)` dos candidatos (`:460-469`); `suppress_notification_delivery` usa `cancelled`/`recipient_erased` para esse caso (`20261122050000_...sql:695-700`) |
| 18 | SLA: `oldestEligibleAgeSeconds` > 45 min dispara alerta via `OPERATIONS_ALERT_WEBHOOK_URL`, calibrado como 3x a cadência do cron (15 min) | IMPLEMENTADO | `QUEUE_AGE_ALERT_SECONDS = 45*60` (`api/notifications.ts:37`); cron `*/15 * * * *` (`vercel.json:8`); alerta disparado em `reportQueueHealth()` (`api/notifications.ts:596-611`), chamada **antes** do 503 quando não há provedor configurado (`:685-699`, comentário cita PF-10/#190 explicitamente) |
| 19 | Soak test: 1000 jobs, 10% falha, p95 223-243s (duas rodadas), pior caso ~20 min (4 falhas seguidas) | IMPLEMENTADO | `docs/RELATORIO_SOAK_TEST_FILA_20260916.md:5-6,14,18,27-30` — números batem exatamente (243,3s/223,2s; máximo 1194,0s≈19,9min após 4 tentativas falhas) |

## Divergência e nota de cautela

- **DIV-RB-01** (item 3): a instrução "`github_api`/logs da função `/api/notifications`" não corresponde a nenhum
  comando, MCP ou ferramenta existente no repo ou em AGENTS.md para checar execução de cron da Vercel — quem
  seguir o runbook ao pé da letra não acha como confirmar o cron por essa via. **Quem**: CONTEÚDO (corrigir o
  texto do runbook para apontar ao painel da Vercel/MCP correto).
- **Nota item 8**: a frase "fica registrado... porque não veio de uma RPC" presume que a role de banco usada
  no Studio não é `service_role` (que o próprio trigger de auditoria exclui propositalmente, junto com
  `site_api`, por serem as duas roles do "caminho normal"). Não há como confirmar daqui qual role o SQL Editor
  do Studio usa de fato — **NÃO VERIFICADO (estado remoto/Supabase Studio)**.

## Resumo

19 itens extraídos e verificados; 17 IMPLEMENTADO, 1 DIVERGÊNCIA (DIV-RB-01, instrução de diagnóstico
inexistente), 1 PARCIAL-VALIDAÇÃO com ressalva não verificável remotamente (item 8). Nenhum item estava em
`docs/AUDITORIA_PLANEJADO_X_IMPLEMENTADO_20261120.md` sob um ID próprio, exceto o comportamento do item 18
(alerta "já dispara" antes do 503), que corresponde a **NOVO-RB-02** daquele documento — já então anotado como
corrigido por #190 (merge anterior a 20/11) e confirmado ainda vigente hoje.
