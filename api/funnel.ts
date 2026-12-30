import { requestSiteRpc } from "./_lib/siteDatabase.js";
import { sendOperationalAlert } from "./_lib/operationalAlerts.js";
import { errorClass, logServerInfo, logServerWarning } from "./_lib/observability.js";
import type { ApiRequest, ApiResponse } from "./_lib/leadHandler.js";

/**
 * E140: retrato do funil do site (quantos pedidos entram e em que passo param).
 *
 * E a "vitrine" da medicao: le `public.site_funnel`, que devolve so numero por
 * etapa, e entrega o mesmo retrato para quem opera. Nao ha dado de pessoa na
 * resposta porque a funcao do banco nao le nem devolve nome, e-mail ou telefone.
 * Mesmo molde do vigia das rotinas (`cron-watchdog`): segredo de cron, 405 fora
 * de GET e falha vira alerta de operacao em vez de tela quebrada.
 */
export const FUNNEL_TIMEOUT_MS = 8_000;
export const JANELA_PADRAO_DIAS = 30;
export const JANELA_MAXIMA_DIAS = 365;

export type EtapaDoFunil = {
  ordem: number;
  etapa: string;
  total: number;
  parados: number;
  mediaSegundos: number;
};

export type FunilDoSite = {
  janelaDias: number;
  geradoEm: string;
  etapas: EtapaDoFunil[];
  porStatus: Record<string, number>;
};

export function janelaValida(valor: unknown): number {
  const dias = Number(valor);
  if (!Number.isFinite(dias)) return JANELA_PADRAO_DIAS;
  return Math.min(Math.max(Math.trunc(dias), 1), JANELA_MAXIMA_DIAS);
}

function matchesSecret(recebido: string | undefined, esperado: string): boolean {
  if (!recebido || recebido.length !== esperado.length) return false;
  let diferenca = 0;
  for (let i = 0; i < esperado.length; i += 1) {
    diferenca |= recebido.charCodeAt(i) ^ esperado.charCodeAt(i);
  }
  return diferenca === 0;
}

function header(request: ApiRequest, nome: string): string | undefined {
  const raw = request.headers[nome] ?? request.headers[nome.toLowerCase()];
  const valor = Array.isArray(raw) ? raw[0] : raw;
  return typeof valor === "string" ? valor.trim() : undefined;
}

export async function lerFunil(signal: AbortSignal, dias: number): Promise<FunilDoSite> {
  return requestSiteRpc(
    "site_funnel",
    { p_days: dias },
    async (response) => {
      if (!response.ok) throw new Error(`site_funnel_${response.status}`);
      return (await response.json()) as FunilDoSite;
    },
    { signal },
  );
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
  const segredo = process.env.CRON_SECRET?.trim();
  if (
    !segredo ||
    segredo.length < 32 ||
    !matchesSecret(header(request, "authorization"), segredo)
  ) {
    response.status(401).json({ error: "unauthorized" });
    return;
  }

  const dias = janelaValida(header(request, "x-funnel-days") ?? JANELA_PADRAO_DIAS);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FUNNEL_TIMEOUT_MS);
  try {
    const funil = await lerFunil(controller.signal, dias);
    logServerInfo("site_funnel_ok", { dias, etapas: funil.etapas?.length ?? 0 });
    response.status(200).json(funil);
  } catch (error) {
    logServerWarning("site_funnel_failed", { errorClass: errorClass(error) });
    const avisou = await sendOperationalAlert("site_funnel_failed", {
      errorClass: errorClass(error),
      dias,
    });
    if (process.env.OPERATIONS_ALERT_WEBHOOK_URL?.trim() && !avisou) {
      logServerWarning("site_funnel_alert_delivery_failed", {});
    }
    response.status(503).json({ error: "site_funnel_unavailable" });
  } finally {
    clearTimeout(timeout);
  }
}
