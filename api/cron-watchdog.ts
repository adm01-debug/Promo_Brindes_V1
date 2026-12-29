import { timingSafeEqual } from "node:crypto";
import type { ApiRequest, ApiResponse } from "./_lib/apiTypes.js";
import { readCronHeartbeats, type CronHeartbeatStatus } from "./_lib/cronHeartbeats.js";
import {
  errorClass,
  logServerError,
  logServerWarning,
  logServerInfo,
} from "./_lib/observability.js";
import { sendOperationalAlert } from "./_lib/operationalAlerts.js";
import {
  alertarErrosDoCliente,
  clientErrorsConfigurado,
  LIMITE_DE_ERROS_POR_JANELA,
  readClientErrors,
} from "./_lib/clientErrorAlerts.js";

/** Orçamento abaixo do maxDuration de 15 s declarado em vercel.json. */
export const CRON_WATCHDOG_TIMEOUT_MS = 8_000;

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

function matchesCronSecret(authorization: string, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

/**
 * Um cron está doente quando está atrasado ou falhando de forma consecutiva.
 *
 * `never_ran` **não** é doença: enquanto a primeira janela não vence, o cron só
 * ainda não teve oportunidade de rodar (é o estado logo após aplicar a migration).
 * Passada a janela, `check_cron_heartbeats` já devolve `late`/`is_late`.
 */
export function isUnhealthy(beat: CronHeartbeatStatus): boolean {
  return beat.isLate || beat.status === "failing" || beat.status === "late";
}

/**
 * Atraso curto é rotina no agendamento do GitHub: em 62 horas medidas, 14 intervalos passaram da
 * tolerância e só um passou desta folga. Ela equivale a mais de duas conferências seguidas
 * (a cada 30 min) com atraso, bem antes de 6 horas. Falha da própria rotina avisa na hora.
 */
export const ATRASO_QUE_AVISA_SEGUNDOS = 90 * 60;

export function mereceAviso(beat: CronHeartbeatStatus): boolean {
  return (
    beat.status === "failing" ||
    beat.secondsSinceActivity - beat.expectedIntervalSeconds >= ATRASO_QUE_AVISA_SEGUNDOS
  );
}

/**
 * E140: l? os erros de cliente da janela e avisa. Falha na leitura n?o pode
 * derrubar o vigia das rotinas: vira registro e o vigia segue.
 */
async function checarErrosDoCliente(
  signal: AbortSignal,
): Promise<{ route: string; errorClass: string; total: number }[]> {
  if (!clientErrorsConfigurado()) return [];
  try {
    const rows = await readClientErrors(signal);
    const alerted = await alertarErrosDoCliente(rows);
    if (!alerted) logServerWarning("client_errors_alert_delivery_failed", {});
    return rows
      .filter((row) => row.total >= LIMITE_DE_ERROS_POR_JANELA)
      .map((row) => ({ route: row.route, errorClass: row.error_class, total: row.total }));
  } catch (error) {
    logServerWarning("client_errors_check_failed", { errorClass: errorClass(error) });
    return [];
  }
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("X-Content-Type-Options", "nosniff");
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    response.status(405).json({ error: "method_not_allowed" });
    return;
  }
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (
    !cronSecret ||
    cronSecret.length < 32 ||
    !matchesCronSecret(header(request, "authorization"), cronSecret)
  ) {
    response.status(401).json({ error: "unauthorized" });
    return;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CRON_WATCHDOG_TIMEOUT_MS);
  try {
    const beats = await readCronHeartbeats(controller.signal);
    const unhealthy = beats.filter(isUnhealthy);
    // E140: mesmo com as rotinas em dia, o site pode estar quebrado para quem
    // visita. O erro do cliente agora vai para o banco e vira aviso aqui.
    const clientErrors = await checarErrosDoCliente(controller.signal);
    if (!unhealthy.length && !clientErrors.length) {
      logServerInfo("cron_watchdog_ok", { checked: beats.length });
      response.status(200).json({ ok: true, checked: beats.length, unhealthy: [] });
      return;
    }
    const detalhe = {
      unhealthy: unhealthy.map((beat) => ({
        cron: beat.name,
        status: beat.status,
        secondsSinceActivity: beat.secondsSinceActivity,
        expectedIntervalSeconds: beat.expectedIntervalSeconds,
        consecutiveFailures: beat.consecutiveFailures,
      })),
    };
    // `console.error` para o log da Vercel e o webhook: este é o único caminho
    // pelo qual um cron silencioso (cron que a plataforma deixou de disparar,
    // ou que passou a falhar antes do próprio `try`) vira alerta.
    logServerError("cron_watchdog_unhealthy", detalhe);
    // O registro e o 503 saem sempre; o e-mail, só quando o atraso deixa de ser do agendador.
    const alerted =
      !unhealthy.some(mereceAviso) ||
      (await sendOperationalAlert("cron_watchdog_unhealthy", detalhe));
    if (process.env.OPERATIONS_ALERT_WEBHOOK_URL?.trim() && !alerted) {
      logServerWarning("cron_watchdog_alert_delivery_failed", {});
    }
    response.status(503).json({ ok: false, checked: beats.length, clientErrors, ...detalhe });
  } catch (error) {
    logServerError("cron_watchdog_failed", { errorClass: errorClass(error) });
    const alerted = await sendOperationalAlert("cron_watchdog_failed", {
      errorClass: errorClass(error),
    });
    if (process.env.OPERATIONS_ALERT_WEBHOOK_URL?.trim() && !alerted) {
      logServerWarning("cron_watchdog_failure_alert_delivery_failed", {});
    }
    response.status(503).json({ error: "cron_watchdog_unavailable" });
  } finally {
    clearTimeout(timeout);
  }
}
