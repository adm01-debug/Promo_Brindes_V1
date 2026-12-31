import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALERTABLE_CHANNELS, OVERALL_TIME_BUDGET_MS as NOTIFICATIONS_DELIVERY_BUDGET_MS, QUEUE_HEALTH_TIMEOUT_MS, TOTAL_TIME_BUDGET_MS as NOTIFICATIONS_BUDGET_MS } from '../../api/notifications.js';
import { LEAD_PREFLIGHT_TIMEOUT_MS, REQUEST_TIMEOUT_MS as SITE_DATABASE_TIMEOUT_MS } from '../../api/_lib/siteDatabase.js';
import { REQUEST_TIMEOUT_MS as CATALOG_VALIDATION_TIMEOUT_MS } from '../../api/_lib/catalogValidation.js';
import { TIMEOUT_MS as SHARED_SELECTIONS_TIMEOUT_MS } from '../../api/_lib/sharedSelections.js';
import { NETWORK_TIMEOUT_MS as PUBLIC_PRODUCT_PAGE_TIMEOUT_MS } from '../../api/_lib/publicProductPage.js';
import { REQUEST_TIMEOUT_MS as RETENTION_TIMEOUT_MS, TOTAL_TIME_BUDGET_MS as RETENTION_BUDGET_MS } from '../../api/retention.js';
import { CRON_HEARTBEAT_TIMEOUT_MS } from '../../api/_lib/cronHeartbeats.js';
import { OPERATIONAL_ALERT_TIMEOUT_MS } from '../../api/_lib/operationalAlerts.js';
import { REQUEST_TIMEOUT_MS as CUSTOMER_PROPOSALS_TIMEOUT_MS } from '../../api/customer-proposals.js';
import { REQUEST_TIMEOUT_MS as BRIEFING_ASSETS_TIMEOUT_MS } from '../../api/briefing-assets.js';
import { REQUEST_TIMEOUT_MS as SITEMAP_TIMEOUT_MS } from '../../api/sitemap.js';
import { COMMERCIAL_ALERTS_TIMEOUT_MS as COMMERCIAL_ALERTS_BUDGET_MS } from '../../api/commercial-alerts.js';
import { EVENTOS_TIMEOUT_MS } from '../../api/_lib/eventosDespachante.js';
import { EVENTOS_VIGIA_TIMEOUT_MS } from '../../api/_lib/eventosVigia.js';
import { PEDIDOS_PARADOS_TIMEOUT_MS } from '../../api/_lib/pedidosParados.js';
import { VIGIA_DO_COMERCIAL_TIMEOUT_MS } from '../../api/_lib/vigiaDoComercial.js';
import { CRON_WATCHDOG_TIMEOUT_MS } from '../../api/cron-watchdog.js';
import { LEAD_TOTAL_TIME_BUDGET_MS, MIN_CONFIRMATION_WINDOW_MS } from '../../api/_lib/leadHandler.js';
import { COMMERCIAL_ALERT_TIMEOUT_MS } from '../../api/_lib/commercialTeamAlerts.js';

// deliverQuoteConfirmationsNow (api/notifications.ts): 7s por canal, mas os
// canais rodam em paralelo (Etapa 26) — soma uma vez só, não uma por canal.
const QUOTE_CONFIRMATION_CHANNEL_TIMEOUT_MS = 7_000;

function vercelFunctionsConfig(): Record<string, { maxDuration: number }> {
  // Vitest roda com a raiz do repositório como cwd (vite.config.ts referencia
  // ./src/test/setup.ts do mesmo jeito).
  const path = join(process.cwd(), 'vercel.json');
  const config = JSON.parse(readFileSync(path, 'utf8')) as { functions?: Record<string, { maxDuration: number }> };
  return config.functions ?? {};
}

/**
 * Etapa 24: vercel.json não tinha bloco `functions`, então toda rota usava o
 * maxDuration padrão da plataforma — inferior ao timeout interno de 20s (na
 * época) de api/notifications.ts. Sem esta trava, um deploy futuro pode
 * reduzir o maxDuration declarado, ou aumentar um timeout interno, sem que
 * ninguém perceba que a relação essencial (interno < plataforma) quebrou —
 * exatamente o mecanismo que produz jobs presos em 'processing' (R03) na
 * prática, não só na teoria.
 */
describe('Etapa 24: maxDuration em vercel.json cobre o pior caso real de cada rota', () => {
  const functions = vercelFunctionsConfig();

  function maxDurationMs(path: string): number {
    const entry = functions[path];
    expect(entry, `vercel.json não declara functions["${path}"]`).toBeDefined();
    if (!entry) throw new Error(`Função ${path} não declarada.`);
    return entry.maxDuration * 1_000;
  }

  it('api/quote-requests.ts: catalogValidation + siteDatabase + confirmação (canais em paralelo)', () => {
    // As dependências compartilham um sinal global de 24 s; não podem mais
    // consumir 5+10+7 s em sequência e atravessar a janela da plataforma.
    expect(LEAD_TOTAL_TIME_BUDGET_MS).toBeLessThan(maxDurationMs('api/quote-requests.ts'));
    expect(MIN_CONFIRMATION_WINDOW_MS).toBeGreaterThanOrEqual(QUOTE_CONFIRMATION_CHANNEL_TIMEOUT_MS);
    expect(CATALOG_VALIDATION_TIMEOUT_MS).toBeLessThan(LEAD_TOTAL_TIME_BUDGET_MS);
    expect(SITE_DATABASE_TIMEOUT_MS).toBeLessThan(LEAD_TOTAL_TIME_BUDGET_MS);
  });

  it('api/contact-requests.ts: preflight + siteDatabase + alerta comercial (sem catalogValidation nem confirmação)', () => {
    // O contato passou a disparar o alerta comercial síncrono (PF-01, migration
    // 20261117010000) com o MESMO deadline de 24 s do orçamento, então a rota
    // não cabe mais em 15 s: preflight (2,5 s) + persistência (10 s) + webhook
    // (7 s) = 19,5 s, e o guard do handler autoriza iniciar o webhook até
    // deadline - 7 s = 17 s. Sem este par de asserções, a função é morta pela
    // plataforma depois de reivindicar a entrega — o job preso em 'processing'
    // (R03) que este arquivo existe para impedir.
    expect(LEAD_TOTAL_TIME_BUDGET_MS).toBeLessThan(maxDurationMs('api/contact-requests.ts'));
    expect(LEAD_PREFLIGHT_TIMEOUT_MS + SITE_DATABASE_TIMEOUT_MS + COMMERCIAL_ALERT_TIMEOUT_MS)
      .toBeLessThan(LEAD_TOTAL_TIME_BUDGET_MS);
  });

  it('api/notification-events-resend.ts (Etapa 30): apenas uma chamada de RPC (callSiteRpc)', () => {
    expect(SITE_DATABASE_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/notification-events-resend.ts'));
  });

  it('api/notification-events-whatsapp.ts (Etapa 30): chamadas de RPC por status rodam em paralelo (Promise.all)', () => {
    expect(SITE_DATABASE_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/notification-events-whatsapp.ts'));
  });

  it('api/notifications.ts: orçamento total já inclui drenagem de múltiplos lotes (Etapa 28) e o sinal de saúde da fila (Etapa 29)', () => {
    expect(NOTIFICATIONS_BUDGET_MS).toBeLessThan(maxDurationMs('api/notifications.ts'));
  });

  it('api/notifications.ts (E-051): a cauda depois da entrega entra no orçamento, nos dois ramos', () => {
    // O que roda em série DEPOIS da entrega, caminho de sucesso: batimento,
    // RPC de saúde da fila e um alerta operacional por canal insalubre
    // (api/notifications.ts, reportQueueHealth).
    const piorSucesso = NOTIFICATIONS_DELIVERY_BUDGET_MS + CRON_HEARTBEAT_TIMEOUT_MS
      + QUEUE_HEALTH_TIMEOUT_MS + ALERTABLE_CHANNELS * OPERATIONAL_ALERT_TIMEOUT_MS;
    // Caminho de falha: batimento e o alerta de cron falhado.
    const piorFalha = NOTIFICATIONS_DELIVERY_BUDGET_MS + CRON_HEARTBEAT_TIMEOUT_MS
      + OPERATIONAL_ALERT_TIMEOUT_MS;
    // A fórmula exportada tem de ser o pior dos dois: se alguém aumentar
    // qualquer um destes timeouts sem reduzir a entrega, este caso reprova.
    expect(NOTIFICATIONS_BUDGET_MS).toBe(Math.max(piorSucesso, piorFalha));
    expect(piorSucesso).toBeLessThan(maxDurationMs('api/notifications.ts'));
    expect(piorFalha).toBeLessThan(maxDurationMs('api/notifications.ts'));
  });

  // E-053: os crons gravam batimento e podem disparar alerta operacional em série
  // depois do trabalho principal; o pior caso é a soma, não só o tempo da rede.
  const cronTail = CRON_HEARTBEAT_TIMEOUT_MS + OPERATIONAL_ALERT_TIMEOUT_MS;

  it('api/retention.ts: orçamento + batimento + alerta cabem com folga (E-052/E-053)', () => {
    expect(RETENTION_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/retention.ts'));
    expect(RETENTION_BUDGET_MS + cronTail).toBeLessThan(maxDurationMs('api/retention.ts'));
  });

  it('api/commercial-alerts.ts (PF-01): pior caso com batimento e alerta (E-053)', () => {
    // Os avisos entre sistemas correm em paralelo: vale o maior dos dois orçamentos.
    expect(Math.max(COMMERCIAL_ALERTS_BUDGET_MS, EVENTOS_TIMEOUT_MS, EVENTOS_VIGIA_TIMEOUT_MS, PEDIDOS_PARADOS_TIMEOUT_MS, VIGIA_DO_COMERCIAL_TIMEOUT_MS) + cronTail).toBeLessThan(maxDurationMs('api/commercial-alerts.ts'));
  });

  it('api/cron-watchdog.ts (F-87): leitura + batimento + alerta cabem no maxDuration (E-053)', () => {
    expect(CRON_WATCHDOG_TIMEOUT_MS + cronTail).toBeLessThan(maxDurationMs('api/cron-watchdog.ts'));
  });

  it('api/customer-proposals.ts', () => {
    expect(CUSTOMER_PROPOSALS_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/customer-proposals.ts'));
  });

  it('api/briefing-assets.ts', () => {
    expect(BRIEFING_ASSETS_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/briefing-assets.ts'));
  });

  it('api/sitemap.ts', () => {
    expect(SITEMAP_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/sitemap.ts'));
  });

  it('api/product-page.ts (via publicProductPage)', () => {
    expect(PUBLIC_PRODUCT_PAGE_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/product-page.ts'));
  });

  it('api/site-page.ts (via publicProductPage)', () => {
    expect(PUBLIC_PRODUCT_PAGE_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/site-page.ts'));
  });

  it('api/shared-selections.ts', () => {
    expect(SHARED_SELECTIONS_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/shared-selections.ts'));
  });

  it('api/not-found.ts (via publicProductPage)', () => {
    expect(PUBLIC_PRODUCT_PAGE_TIMEOUT_MS).toBeLessThan(maxDurationMs('api/not-found.ts'));
  });

  it('funções de HTML inicial carregam o shell publicado no próprio deploy', () => {
    for (const path of ['api/site-page.ts', 'api/not-found.ts']) {
      const entry = functions[path] as { includeFiles?: string } | undefined;
      expect(entry?.includeFiles).toBe('api/_lib/app-shell.generated.html');
    }
  });

  it('api/product-page.ts também empacota o índice de conteúdo por SKU (Z-139)', () => {
    const entry = functions['api/product-page.ts'] as { includeFiles?: string } | undefined;
    expect(entry?.includeFiles).toContain('app-shell.generated.html');
    expect(entry?.includeFiles).toContain('content.generated.json');
  });
});
