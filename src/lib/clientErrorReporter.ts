/**
 * E140 ? fila local de erros do cliente.
 *
 * O Analytics da Vercel est? pausado, ent?o `reportClientError` n?o avisava
 * ningu?m. Aqui o erro sai do navegador e vira linha em
 * `site_private.client_errors` (via /api/client-errors) para quem opera ver.
 *
 * Regras que o produto exige:
 * - nada de dado pessoal: s? classe, rota j? redigida, motivo t?cnico curto e
 *   o c?digo do incidente (mesmo crit?rio de `describeErrorReason`);
 * - erro de coletor nunca vira erro novo na tela de quem j? est? com erro;
 * - rede caiu? fica numa fila curta no `localStorage` e sai na pr?xima visita.
 */

export const CLIENT_ERROR_QUEUE_KEY = "promo:client-errors";
export const CLIENT_ERROR_QUEUE_LIMIT = 20;
/** Lote da requisi??o; o endpoint aceita at? 10 (CLIENT_ERROR_BATCH_LIMIT). */
export const CLIENT_ERROR_BATCH_SIZE = 10;

export interface QueuedClientError {
  occurrence: string;
  incidentId?: string;
  errorClass?: string;
  route?: string;
  reason?: string;
  occurredAt?: string;
  userAgentKind?: "mobile" | "desktop" | "unknown";
  commit?: string;
}

type Storage = Pick<Window["localStorage"], "getItem" | "setItem">;

function safeStorage(): Storage | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    // Navegador em modo privado pode lan?ar ao tocar em localStorage.
    return null;
  }
}

function newOccurrence(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  // Sem randomUUID (WebView antiga): monta um v4 s?lido com getRandomValues.
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes.set([((bytes[6] ?? 0) & 0x0f) | 0x40], 6);
  bytes.set([((bytes[8] ?? 0) & 0x3f) | 0x80], 8);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function readClientErrorQueue(storage: Storage | null = safeStorage()): QueuedClientError[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(CLIENT_ERROR_QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedClientError =>
        Boolean(item) && typeof (item as QueuedClientError).occurrence === "string",
    );
  } catch {
    return [];
  }
}

function writeClientErrorQueue(queue: QueuedClientError[], storage: Storage | null): void {
  if (!storage) return;
  try {
    storage.setItem(CLIENT_ERROR_QUEUE_KEY, JSON.stringify(queue.slice(-CLIENT_ERROR_QUEUE_LIMIT)));
  } catch {
    // Cota cheia: a fila ? descart?vel, o erro j? foi registrado uma vez no console.
  }
}

export function enqueueClientError(
  entry: QueuedClientError,
  storage: Storage | null = safeStorage(),
): QueuedClientError[] {
  const queue = [...readClientErrorQueue(storage), entry].slice(-CLIENT_ERROR_QUEUE_LIMIT);
  writeClientErrorQueue(queue, storage);
  return queue;
}

function userAgentKind(): "mobile" | "desktop" | "unknown" {
  if (typeof navigator === "undefined") return "unknown";
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop";
}

function appCommit(): string | undefined {
  const value = import.meta.env?.VITE_VERCEL_GIT_COMMIT_SHA;
  return typeof value === "string" && value ? value.slice(0, 40) : undefined;
}

/** Monta a entrada sem dado pessoal a partir do erro cru. */
export function clientErrorEntry(
  error: unknown,
  describeReason: (value: unknown) => string | undefined,
  route: string,
  incidentId?: string,
): QueuedClientError {
  const name = error instanceof Error && error.name ? error.name.slice(0, 80) : "UnknownError";
  const reason = describeReason(error);
  const commit = appCommit();
  return {
    occurrence: newOccurrence(),
    occurredAt: new Date().toISOString(),
    errorClass: name,
    route: route.slice(0, 200),
    userAgentKind: userAgentKind(),
    ...(incidentId ? { incidentId: incidentId.slice(0, 16) } : {}),
    ...(reason ? { reason } : {}),
    ...(commit ? { commit } : {}),
  };
}

/** Manda a fila em lotes; o que n?o saiu continua guardado. */
export async function flushClientErrorQueue(
  options: { fetchImpl?: typeof fetch; storage?: Storage | null; endpoint?: string } = {},
): Promise<number> {
  const storage = options.storage === undefined ? safeStorage() : options.storage;
  const queue = readClientErrorQueue(storage);
  if (!queue.length) return 0;
  const doFetch = options.fetchImpl ?? (typeof fetch === "function" ? fetch : null);
  if (!doFetch) return 0;
  const endpoint = options.endpoint ?? "/api/client-errors";

  let sent = 0;
  const rest: QueuedClientError[] = [];
  for (let index = 0; index < queue.length; index += CLIENT_ERROR_BATCH_SIZE) {
    const batch = queue.slice(index, index + CLIENT_ERROR_BATCH_SIZE);
    try {
      const response = await doFetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: batch }),
        keepalive: true,
      });
      if (response.ok) sent += batch.length;
      else rest.push(...batch);
    } catch {
      rest.push(...batch);
    }
  }
  writeClientErrorQueue(rest, storage);
  return sent;
}
