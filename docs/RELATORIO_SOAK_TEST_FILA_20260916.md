# Relatório do soak test da fila de notificações (Etapa 38)

Gerado por `npm run db:site:soak-test` contra o banco local em 2026-09-16T18:06:32.768Z.

- Jobs sintéticos enfileirados: **30** (via `quote_requests` reais → trigger `enqueue_quote_confirmations`, canal `email`).
- Taxa de falha injetada no "provedor" simulado: **30%** por tentativa (latência simulada de 50–300 ms).
- Drenado com o contrato real: `claim_site_notification_deliveries`/`finalize_site_notification_delivery`, backoff exponencial real (`site_private.next_retry_at`, sem aceleração).
- Duração total do drain: **212s**.

## Resultado

| Métrica | Valor |
|---|---|
| Entregues (`sent`) | 30 |
| Esgotados (`failed`, 5 tentativas) | 0 |
| Não concluídos até o fim do teste | 0 |
| Tempo de fila p50 | 4.1s |
| Tempo de fila p95 | 209.1s |
| Tempo de fila máximo observado | 212.4s |

## Calibração de `QUEUE_AGE_ALERT_SECONDS` (`api/notifications.ts`)

O valor de 45 min (2700s) já tinha uma justificativa (3x a cadência do cron de 15 min, tolerando duas invocações perdidas), mas nunca fora comparado ao tempo real de processamento sob carga — este teste supre esse segundo eixo, independente do primeiro.
p95 medido (209.1s) sob 30% de falha injetada é a base para confirmar ou ajustar o limiar — ver valor atual e justificativa no comentário ao lado da constante em `api/notifications.ts`.

## Reprodução

```bash
npm run db:site:reset
npm run db:site:soak-test
```

Parâmetros ajustáveis via env: `SOAK_JOB_COUNT` (padrão 30), `SOAK_FAILURE_RATE` (padrão 0.3).
