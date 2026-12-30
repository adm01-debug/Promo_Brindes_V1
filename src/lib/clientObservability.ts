// N-200: a recusa de medição (GPC/DNT/recusa do visitante) é aplicada dentro
// de trackFunnelEvent, por onde esta função passa — não há segundo caminho.
import { trackFunnelEvent } from "./analytics";
import { clientErrorEntry, enqueueClientError, flushClientErrorQueue } from "./clientErrorReporter";

function errorClass(error: unknown): string {
  return error instanceof Error && error.name ? error.name.slice(0, 80) : "UnknownError";
}

const MAX_REASON_LENGTH = 120;

// Códigos técnicos curtos (`customer_area_unavailable`, `storage_quota`) não
// carregam dado pessoal e são o motivo real da falha. Mensagem longa, e-mail ou
// qualquer texto fora deste alfabeto é descartado para não vazar dado.
const REASON_PATTERN = /^[a-z][a-z0-9_]{2,60}$/;

/**
 * Extrai do erro um código técnico estável para correlacionar com os logs do
 * servidor. Nunca envia a mensagem livre: ela pode conter dado pessoal.
 */
export function describeErrorReason(error: unknown): string | undefined {
  const code = error && typeof error === "object" ? (error as { code?: unknown }).code : undefined;
  if (typeof code === "string" && REASON_PATTERN.test(code))
    return code.slice(0, MAX_REASON_LENGTH);
  const message = error instanceof Error ? error.message.trim().toLowerCase() : "";
  if (REASON_PATTERN.test(message)) return message.slice(0, MAX_REASON_LENGTH);
  return undefined;
}

/** Envia somente metadados não pessoais para o painel de Analytics da Vercel. */
export function reportClientError(error: unknown, incidentId?: string): void {
  if (typeof window === "undefined") return;
  try {
    // E140: o painel da Vercel esta pausado; o erro tambem vai para o banco do
    // site, numa fila local que sobrevive a rede fora e reenvia na proxima visita.
    enqueueClientError(
      clientErrorEntry(error, describeErrorReason, window.location.pathname, incidentId),
    );
    void flushClientErrorQueue();
  } catch {
    // Coletor de erro nunca pode ser a causa de um erro novo na tela.
  }
  const reason = describeErrorReason(error);
  // PF-92/PC-13: passa pelo contrato tipado, que redige a rota, aplica a lista
  // branca de propriedades e engole falha da telemetria.
  trackFunnelEvent("frontend_error", {
    error_class: errorClass(error),
    route: window.location.pathname,
    ...(reason ? { error_reason: reason } : {}),
  });
}
