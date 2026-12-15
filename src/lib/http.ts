import { anyAbortSignal } from './browserCompat';
// O servidor encerra o fluxo de orçamento em 24 s; o navegador guarda uma
// margem para receber o protocolo e não abandonar uma persistência concluída.
export const REQUEST_TIMEOUT_MS = 28_000;

// Um envio que estourou o prazo pode ter sido gravado do outro lado. Pedir
// "tente novamente" convida a duplicata; o texto tem de admitir a duvida.
export const SUBMISSION_TIMEOUT_MESSAGE = 'O envio demorou além do esperado. Não sabemos se a solicitação chegou: confira seus pedidos em Minha conta antes de reenviar.';
const SITE_API_ROUTES = new Set(['/api/contact-requests', '/api/quote-requests']);
const SERVICE_UNAVAILABLE_MESSAGE = 'Não conseguimos enviar agora. Tente novamente em alguns instantes.';

// E-184: as mensagens da validação citam o nome interno do campo
// (`contact.phone`, `items[3].quantity`). Só o texto aprovado destes códigos
// vira frase na tela; o restante cai no genérico, e o campo recusado continua
// marcado pelo envelope `fields` (E-039).
const APPROVED_SERVER_MESSAGES: Record<string, string> = {
  consent_required: 'Precisamos da sua autorização de privacidade para enviar a solicitação.',
};
const FIELD_RECUSADO_MESSAGE = 'Confira os campos destacados e tente novamente.';

export interface SubmissionAttempt {
  id: string;
  submittedAt: string;
}

export function createClientRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `web-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function validHttpsEndpoint(endpoint: string, label: string): string {
  const isRelativeApiRoute = SITE_API_ROUTES.has(endpoint);
  if (isRelativeApiRoute) return endpoint;
  try {
    const url = new URL(endpoint);
    const currentOrigin = typeof window === 'undefined' ? '' : window.location.origin;
    if (url.protocol !== 'https:' || !url.hostname || url.origin !== currentOrigin || !SITE_API_ROUTES.has(url.pathname)) throw new Error();
    return url.href;
  } catch {
    // E-185: configuração errada é indisponibilidade para o visitante; o detalhe
    // técnico fica só na causa, para diagnóstico.
    throw new Error(SERVICE_UNAVAILABLE_MESSAGE, { cause: new Error(`O endpoint de ${label} precisa ser uma URL HTTPS válida.`) });
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function getOrCreateSubmissionAttempt(storageKey: string): SubmissionAttempt {
  const storage = safeSessionStorage();
  try {
    const cached = storage?.getItem(storageKey);
    if (cached) {
      const parsed = JSON.parse(cached) as Partial<SubmissionAttempt>;
      if (typeof parsed.id === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9:._-]{7,99}$/.test(parsed.id)
        && typeof parsed.submittedAt === 'string' && !Number.isNaN(Date.parse(parsed.submittedAt))) {
        return { id: parsed.id, submittedAt: parsed.submittedAt };
      }
    }
  } catch {
    // Um armazenamento indisponível não pode impedir o envio do formulário.
  }
  const attempt = { id: createClientRequestId(), submittedAt: new Date().toISOString() };
  try { storage?.setItem(storageKey, JSON.stringify(attempt)); } catch { /* noop */ }
  return attempt;
}

export function clearSubmissionAttempt(storageKey: string): void {
  try { safeSessionStorage()?.removeItem(storageKey); } catch { /* noop */ }
}

/** Campo recusado pelo servidor no contrato v2 (`fields[]`, ver docs/CONTRATOS_API.md). */
export interface ServerFieldIssue {
  field: string;
  code: string;
  message: string;
}

export class ClientRequestError extends Error {
  constructor(message: string, readonly status?: number, readonly code?: string, readonly fields: ServerFieldIssue[] = [], options?: { cause?: unknown }) {
    super(message, options);
  }
}

function serverFieldIssues(value: unknown): ServerFieldIssue[] {
  if (!Array.isArray(value)) return [];
  return value.filter((issue): issue is ServerFieldIssue => Boolean(issue)
    && typeof issue === 'object'
    && typeof (issue as ServerFieldIssue).field === 'string'
    && typeof (issue as ServerFieldIssue).code === 'string'
    && typeof (issue as ServerFieldIssue).message === 'string');
}

export async function postJson(endpoint: string, payload: unknown, label: string, idempotencyKey?: string, externalSignal?: AbortSignal): Promise<{ requestId: string; confirmations?: unknown }> {
  const url = validHttpsEndpoint(endpoint, label);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  // externalSignal permite ao chamador cancelar por um motivo próprio (ex.:
  // troca de titular em outra aba) sem se misturar com o timeout interno.
  const signal = externalSignal ? anyAbortSignal([controller.signal, externalSignal]) : controller.signal;
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        // E-039: pede o envelope v2, com todos os campos recusados em `fields`.
        'X-Contract-Version': 'v2',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: JSON.stringify(payload),
      signal,
    });
    const body = await response.json().catch(() => {
      if (externalSignal?.aborted) throw new Error('O envio foi cancelado.');
      // D29: timeout do navegador entra na "incerteza" de visitorErrors.ts por
      // código, não mais pela frase — daqui em diante sempre um ClientRequestError.
      if (controller.signal.aborted) throw new ClientRequestError(SUBMISSION_TIMEOUT_MESSAGE, undefined, 'client_timeout');
      return {};
    }) as { id?: string; requestId?: string; error?: string; message?: string; confirmations?: unknown; fields?: unknown };
    if (!response.ok) {
      const message = response.status === 429
        ? 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.'
        : response.status === 409
          ? 'Encontramos uma tentativa anterior. Atualize a página antes de reenviar.'
          : (body.error && APPROVED_SERVER_MESSAGES[body.error])
            ?? ((body.fields as unknown[] | undefined)?.length ? FIELD_RECUSADO_MESSAGE : SERVICE_UNAVAILABLE_MESSAGE);
      throw new ClientRequestError(message, response.status, body.error, serverFieldIssues(body.fields));
    }
    const requestId = body.requestId || body.id;
    if (typeof requestId !== 'string' || !/^[a-zA-Z0-9-]{8,100}$/.test(requestId)) {
      throw new ClientRequestError('O serviço não confirmou um protocolo válido. Sua seleção foi preservada.', response.status, 'invalid_response');
    }
    return { requestId, confirmations: body.confirmations };
  } catch (error) {
    if (error instanceof ClientRequestError) throw error;
    if (externalSignal?.aborted) throw new Error('O envio foi cancelado.', { cause: error });
    if (controller.signal.aborted) throw new ClientRequestError(SUBMISSION_TIMEOUT_MESSAGE, undefined, 'client_timeout', [], { cause: error });
    if (error instanceof Error && error.message === 'O envio foi cancelado.') throw error;
    // D29: falha de rede (fetch nunca chegou ao servidor) ganha código próprio,
    // separado da incerteza — aqui sabemos que nada foi enviado.
    throw new ClientRequestError('Não conseguimos conectar ao serviço de envio. Verifique sua conexão e tente novamente.', undefined, 'client_network_error', [], { cause: error });
  } finally {
    window.clearTimeout(timeout);
  }
}
