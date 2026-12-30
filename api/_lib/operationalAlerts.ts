import { errorClass, logServerWarning } from "./observability.js";
import { internalEmail, internalEmailsOnReserve } from "./internalEmail.js";

/** Alerta de operação: webhook HTTPS quando configurado; sem ele, e-mail interno pelo provedor
 * que o site já usa. Transporta contagens/IDs técnicos, nunca payload de lead. */
export const OPERATIONAL_ALERT_TIMEOUT_MS = 1_800;

const EVENT_LABELS = {
  notification_queue_alert: "Fila de e-mails e WhatsApp com mensagem parada ou esgotada",
  notification_cron_failed: "A rotina de envio de mensagens falhou",
  retention_cron_failed: "A rotina de retenção de dados falhou",
  commercial_alerts_cron_failed: "A rotina que avisa o comercial de pedido novo falhou",
  public_catalog_unavailable: "O catálogo de produtos está indisponível no site",
  retention_backlog_saturated: "A rotina de retenção de dados está acumulando trabalho",
  cron_watchdog_unhealthy: "Uma rotina do site parou de rodar no horário",
  cron_watchdog_failed: "O vigia das rotinas do site falhou",
  ideas_global_budget_near_limit: "O uso de IA da página de ideias está perto do limite",
  site_events_need_attention: "Aviso para outro sistema da Promo parado",
  client_errors_high: "O site está gerando muitos erros numa mesma página",
  site_funnel_failed: "Não foi possível medir o funil do site (pedidos por etapa)",
} as const;
export type OperationalAlertEvent = keyof typeof EVENT_LABELS;

function alertEndpoint(): URL | null {
  const value = process.env.OPERATIONS_ALERT_WEBHOOK_URL?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

/** Uma chave por tipo e hora: quem recebe descarta a repetição, sem depender de a rotina rodar
 * em um minuto certo (o agendamento do GitHub atrasa). */
function hourlyKey(event: OperationalAlertEvent, now: Date): string {
  return `ops-${event}-${now.toISOString().slice(0, 13)}`;
}

/** 409: esta hora já teve alerta deste tipo; quem recebe descartou a chave repetida. */
function delivered(response: Response): boolean {
  return response.ok || response.status === 409;
}

/** Os detalhes já são técnicos; isto impede que um e-mail ou telefone escape por engano. */
function technicalDetails(details: Record<string, unknown>): string {
  return JSON.stringify(details, null, 2)
    .slice(0, 4_000)
    .replace(/[^\s"<>]+@[^\s"<>]+/g, "[e-mail omitido]")
    .replace(/\d{10,}/g, "[número omitido]");
}

async function sendAlertEmail(
  event: OperationalAlertEvent,
  details: Record<string, unknown>,
  now: Date,
  signal: AbortSignal,
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.SITE_EMAIL_FROM?.trim();
  if (process.env.VERCEL_ENV !== "production") return false;
  if (!apiKey || !from) return false;
  const to = internalEmail("OPERATIONS_ALERT_EMAIL");
  const reserve = internalEmailsOnReserve();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": hourlyKey(event, now),
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `Alerta do site: ${EVENT_LABELS[event]}`,
      text: [
        `${EVENT_LABELS[event]}.`,
        "",
        `Quando: ${now.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}`,
        `Código: ${event}`,
        "",
        "Detalhes:",
        technicalDetails(details),
        "",
        "Enquanto o problema durar, este aviso se repete no máximo uma vez por hora.",
        ...(reserve.length
          ? [`Endereço de reserva em uso: configure ${reserve.join(" e ")} na Vercel.`]
          : []),
      ].join("\n"),
    }),
  });
  return delivered(response);
}

export async function sendOperationalAlert(
  event: OperationalAlertEvent,
  details: Record<string, unknown>,
  now = new Date(),
): Promise<boolean> {
  const endpoint = alertEndpoint();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OPERATIONAL_ALERT_TIMEOUT_MS);
  try {
    if (!endpoint) {
      const sent = await sendAlertEmail(event, details, now, controller.signal);
      if (!sent) logServerWarning("operational_alert_not_sent", { event });
      return sent;
    }
    const token = process.env.OPERATIONS_ALERT_WEBHOOK_TOKEN?.trim();
    const response = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": hourlyKey(event, now),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      // E-041: versão do contrato do alerta operacional (campo novo e aditivo).
      body: JSON.stringify({ version: "v1", event, occurredAt: now.toISOString(), details }),
    });
    return delivered(response);
  } catch (error) {
    if (!endpoint)
      logServerWarning("operational_alert_not_sent", { event, errorClass: errorClass(error) });
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
