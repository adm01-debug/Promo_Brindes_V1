import { createHash, createHmac } from 'node:crypto';
import type { LeadKind, NormalizedLeadPayload } from './contracts.js';
import type { SiteRpcArgs, SiteRpcName } from './siteRpcContract.js';
import { UUID_PATTERN } from './identifiers.js';

// Allowlist exata: por definição, o catálogo canônico não pode receber escritas do site.
const SITE_DATABASE_PROJECT = 'xlzmclcjdncjfdrjxclt';
const INTERNAL_DATABASE_PROJECT = 'doufsxqlfjyuvxuezpln';
export const REQUEST_TIMEOUT_MS = 10_000;
export const LEAD_PREFLIGHT_TIMEOUT_MS = 2_500;

export class SiteDatabaseError extends Error {
  constructor(message: string, readonly code = 'database_unavailable', readonly status = 503) {
    super(message);
  }
}

interface SiteDatabaseConfig {
  url: string;
  /**
   * Etapa 25 do plano de correções: SITE_SUPABASE_SERVICE_JWT (role site_api, privilégio
   * mínimo — ver docs/RUNBOOK_SITE_API_CUTOVER.md) tem prioridade sobre
   * SITE_SUPABASE_SECRET_KEY (service_role legado, todas as tabelas). As duas convivem
   * durante o cutover; nenhum caller precisa saber qual das duas está em uso — só que é
   * o que vai em apikey/Authorization.
   */
  serviceCredential: string;
  /** A Storage API exige uma credencial própria para exclusão de propostas. */
  storageDeleteCredential: string | null;
  /**
   * E-060: chave publicável do projeto isolado, usada como `apikey` nas chamadas
   * feitas com o JWT do cliente. O papel do PostgREST vem do `Authorization`
   * (os RPCs do titular são `grant ... to authenticated`), então a `apikey` só
   * abre o portão do Supabase — não precisa ser a credencial de serviço, e
   * mandar a de serviço junto do JWT do visitante é privilégio desnecessário na
   * mesma requisição. Fica `null` onde a variável não está publicada (preview e
   * ambiente local); nesse caso o chamador recua para a credencial de serviço,
   * registrando o aviso, em vez de derrubar a Área do Cliente.
   */
  publishableKey: string | null;
  requestHashSalt: string;
}

export interface RequestMetadata {
  ip: string;
  userAgent: string;
  origin: string;
}

const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function isValidServiceCredential(value: string): boolean {
  if (value.startsWith('sb_secret_')) return true;
  // JWT (Etapa 25): três segmentos base64url; decodifica o header e confirma que é o
  // formato esperado, sem validar a assinatura aqui (isso é papel do gateway do
  // Supabase — se o segredo estiver errado, a chamada volta 401 e falha de forma
  // visível, não silenciosa).
  if (!JWT_SHAPE.test(value)) return false;
  try {
    const headerSegment = value.split('.', 1)[0] ?? '';
    const header = JSON.parse(Buffer.from(headerSegment, 'base64url').toString('utf8')) as { alg?: string; typ?: string };
    return header.typ === 'JWT' && typeof header.alg === 'string';
  } catch {
    return false;
  }
}

export function getSiteDatabaseConfig(): SiteDatabaseConfig {
  const rawUrl = process.env.SITE_SUPABASE_URL?.trim();
  const serviceCredential = process.env.SITE_SUPABASE_SERVICE_JWT?.trim() || process.env.SITE_SUPABASE_SECRET_KEY?.trim();
  const storageDeleteCredential = process.env.SITE_SUPABASE_SECRET_KEY?.trim() || null;
  const requestHashSalt = process.env.SITE_REQUEST_HASH_SALT?.trim();
  // Publicada na Vercel como VITE_SITE_SUPABASE_PUBLISHABLE_KEY (o front usa a
  // mesma chave). Não é segredo: é a chave que o navegador já carrega.
  const rawPublishableKey = process.env.VITE_SITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!rawUrl || !serviceCredential || !requestHashSalt) {
    throw new SiteDatabaseError('O recebimento online ainda não está configurado.', 'backend_not_configured');
  }
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new SiteDatabaseError('Configuração do banco do site inválida.', 'backend_misconfigured');
  }
  const projectHost = /^([a-z0-9]{20})\.supabase\.co$/.exec(url.hostname);
  const isPreview = process.env.VERCEL_ENV === 'preview';
  const expectedProject = isPreview
    ? process.env.SITE_PREVIEW_SUPABASE_PROJECT_REF?.trim()
    : SITE_DATABASE_PROJECT;
  if (url.protocol !== 'https:' || !projectHost || !expectedProject
    || !/^[a-z0-9]{20}$/.test(expectedProject)
    || (isPreview && [SITE_DATABASE_PROJECT, INTERNAL_DATABASE_PROJECT].includes(expectedProject))
    || projectHost[1] !== expectedProject
    // porta explícita muda o host de destino: só o hostname batendo não prova que
    // a API do banco responde nesse endereço. `:443` normaliza para '' e segue aceito.
    || url.port !== ''
    || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new SiteDatabaseError('Destino isolado do banco do site inválido.', 'unsafe_database_target');
  }
  if (!isValidServiceCredential(serviceCredential)
    || (storageDeleteCredential !== null && !storageDeleteCredential.startsWith('sb_secret_'))
    || requestHashSalt.length < 32) {
    throw new SiteDatabaseError('Credenciais server-side do site inválidas.', 'backend_misconfigured');
  }
  // Formato conferido para uma variável trocada por engano não virar `apikey`
  // inválida em toda chamada da Área do Cliente: aceita sb_publishable_ (chave
  // nova) e o JWT anon legado, e descarta qualquer credencial de serviço.
  const publishableKey = rawPublishableKey
    && !rawPublishableKey.startsWith('sb_secret_')
    && (rawPublishableKey.startsWith('sb_publishable_') || JWT_SHAPE.test(rawPublishableKey))
    ? rawPublishableKey
    : null;
  return { url: url.origin, serviceCredential, storageDeleteCredential, requestHashSalt, publishableKey };
}

function identifierHash(ip: string, salt: string): string {
  return createHmac('sha256', salt).update(ip || 'unknown').digest('hex');
}

// E-188: submittedAt e consent.acceptedAt são datados pelo servidor a cada
// chamada. Se entrarem no hash, o reenvio do mesmo pedido vira 409 em vez de
// duplicate:true. O hash cobre só o que a pessoa enviou: o chamador passa o
// pedido de antes da conciliação com o catálogo, que pode mudar entre envios.
function requestHash(payload: NormalizedLeadPayload): string {
  const { submittedAt: _enviado, consent: { acceptedAt: _aceito, ...consent }, ...content } = payload;
  return createHash('sha256').update(JSON.stringify({ ...content, consent })).digest('hex');
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

/**
 * A resposta das RPCs de criação atravessa uma fronteira de confiança: mesmo
 * com types gerados, PostgREST entrega JSON. Nunca permita que um formato
 * inesperado vire protocolo de confirmação, URL de acompanhamento ou chave de
 * uma entrega posterior.
 */
export function parseLeadPersistenceResponse(value: unknown): { requestId: string; duplicate: boolean } {
  const result = record(value);
  const requestId = result?.requestId;
  if (typeof requestId !== 'string' || !UUID_PATTERN.test(requestId) || typeof result?.duplicate !== 'boolean') {
    throw new SiteDatabaseError('O banco não devolveu um protocolo válido.', 'invalid_database_response', 502);
  }
  return { requestId, duplicate: result.duplicate };
}

export type ProviderEventApplyReason = 'duplicate' | 'delivery_not_found' | 'delivery_state_already_set';

export interface ProviderEventApplyResult {
  applied: boolean;
  deliveryId: string | null;
  reason: ProviderEventApplyReason | null;
}

const PROVIDER_EVENT_APPLY_REASONS = new Set<ProviderEventApplyReason>([
  'duplicate',
  'delivery_not_found',
  'delivery_state_already_set',
]);

/**
 * `apply_site_notification_provider_event` também cruza a fronteira JSON do
 * PostgREST. Uma resposta 200 malformada não pode confirmar para Resend ou
 * Meta que o evento foi gravado: isso perderia a chance de reentrega.
 */
export function parseProviderEventApplyResponse(value: unknown): ProviderEventApplyResult {
  const result = record(value);
  const deliveryId = result?.deliveryId;
  const reason = result?.reason;
  if (!result
    || typeof result.applied !== 'boolean'
    || (deliveryId !== null && (typeof deliveryId !== 'string' || !UUID_PATTERN.test(deliveryId)))
    || (reason !== null && (typeof reason !== 'string' || !PROVIDER_EVENT_APPLY_REASONS.has(reason as ProviderEventApplyReason)))
    || (result.applied && (deliveryId === null || reason !== null))
    || (!result.applied && (reason === null || (reason === 'delivery_not_found' && deliveryId !== null)))) {
    throw new SiteDatabaseError('O banco não devolveu um protocolo de evento válido.', 'invalid_database_response', 502);
  }
  // As condições acima validam o contrato; as variáveis explícitas também
  // preservam esse narrowing para o verificador TypeScript da Vercel.
  const safeDeliveryId = typeof deliveryId === 'string' ? deliveryId : null;
  const safeReason = typeof reason === 'string' ? reason as ProviderEventApplyReason : null;
  return { applied: result.applied, deliveryId: safeDeliveryId, reason: safeReason };
}

export function responseErrorDetail(value: unknown): string {
  const result = record(value);
  const message = typeof result?.message === 'string' ? result.message.slice(0, 160) : '';
  const code = typeof result?.code === 'string' ? result.code.slice(0, 80) : '';
  return `${message} ${code}`;
}

export async function enforceLeadPreflightRateLimit(
  kind: LeadKind,
  clientRequestId: string,
  metadata: RequestMetadata,
  externalSignal?: AbortSignal,
) {
  const config = getSiteDatabaseConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LEAD_PREFLIGHT_TIMEOUT_MS);
  const signal = externalSignal ? AbortSignal.any([controller.signal, externalSignal]) : controller.signal;
  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/preflight_site_lead_request`, {
      method: 'POST',
      headers: {
        apikey: config.serviceCredential,
        Authorization: `Bearer ${config.serviceCredential}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        p_request_kind: kind,
        p_identifier_hash: identifierHash(metadata.ip, config.requestHashSalt),
        p_client_request_id: clientRequestId,
      }),
      signal,
    });
    let result: unknown = null;
    try {
      result = await response.json();
    } catch (error) {
      if (signal.aborted) throw error;
    }
    if (!response.ok) {
      if (responseErrorDetail(result).includes('rate_limit_exceeded')) {
        throw new SiteDatabaseError('Muitas tentativas em pouco tempo. Aguarde alguns minutos.', 'rate_limit_exceeded', 429);
      }
      throw new SiteDatabaseError('Não conseguimos validar sua solicitação agora. Tente novamente.', 'database_unavailable');
    }
    if (result !== true) {
      throw new SiteDatabaseError('O banco devolveu uma resposta inválida.', 'invalid_database_response', 502);
    }
  } catch (error) {
    if (error instanceof SiteDatabaseError) throw error;
    throw new SiteDatabaseError('Não conseguimos validar sua solicitação agora. Tente novamente.', 'database_unavailable');
  } finally {
    clearTimeout(timeout);
  }
}

export async function persistLead(kind: LeadKind, payload: NormalizedLeadPayload, metadata: RequestMetadata, externalSignal?: AbortSignal, submitted: NormalizedLeadPayload = payload) {
  const config = getSiteDatabaseConfig();
  const rpcName = kind === 'quote' ? 'create_site_quote_request' : 'create_site_contact_request';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const signal = externalSignal ? AbortSignal.any([controller.signal, externalSignal]) : controller.signal;
  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/${rpcName}`, {
      method: 'POST',
      headers: {
        apikey: config.serviceCredential,
        Authorization: `Bearer ${config.serviceCredential}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        p_payload: payload,
        p_request_meta: {
          identifierHash: identifierHash(metadata.ip, config.requestHashSalt),
          requestHash: requestHash(submitted),
          userAgent: metadata.userAgent.slice(0, 500),
          origin: metadata.origin.slice(0, 300),
          ...(payload.source === 'site-promo-brindes' ? {
            campaign: payload.campaign || null,
            briefing: kind === 'quote' ? payload.briefing || null : null,
            // Z-288/Z-289: o setor digitado vira `request_metadata.sector`, base da
            // view `v_site_demand_by_sector`. Sem ele a prova social nunca tem dado.
            sector: kind === 'quote' ? (payload.contact.sector ?? '').trim().slice(0, 120) || null : null,
            notificationPreferences: payload.notificationPreferences,
          } : {}),
        },
      }),
      signal,
    });
    // O timer cobre também a leitura do corpo. Headers imediatos com JSON
    // pendente não podem deixar uma solicitação presa indefinidamente.
    const result = await response.json().catch(() => null) as unknown;
    if (!response.ok) {
      const detail = responseErrorDetail(result);
      if (detail.includes('rate_limit_exceeded')) {
        throw new SiteDatabaseError('Muitas tentativas em pouco tempo. Aguarde alguns minutos.', 'rate_limit_exceeded', 429);
      }
      if (detail.includes('client_request_id_conflict')) {
        throw new SiteDatabaseError('Esta solicitação entrou em conflito com uma tentativa anterior. Atualize a página.', 'idempotency_conflict', 409);
      }
      throw new SiteDatabaseError('Não conseguimos registrar sua solicitação agora. Tente novamente.', 'database_unavailable');
    }
    return parseLeadPersistenceResponse(result);
  } catch (error) {
    if (error instanceof SiteDatabaseError) throw error;
    throw new SiteDatabaseError('Não conseguimos registrar sua solicitação agora. Tente novamente.', 'database_unavailable');
  } finally {
    clearTimeout(timeout);
  }
}

export interface SiteRpcRequestOptions {
  /** Cancelamento vindo de quem chama (orçamento de tempo do cron ou da requisição). */
  signal?: AbortSignal;
  /** Tempo limite próprio da chamada; com `signal`, o que vencer primeiro cancela. */
  timeoutMs?: number;
  /** Destino e credencial já resolvidos; sem isso, lê getSiteDatabaseConfig(). */
  config?: Pick<SiteDatabaseConfig, 'url' | 'serviceCredential'>;
}

/**
 * E-163/E-164: única chamada HTTP de RPC ao banco isolado, tipada pelo contrato
 * gerado (nome inexistente ou argumento errado não compila). `read` interpreta a
 * resposta ainda dentro do tempo limite, para que cada módulo mantenha o próprio
 * mapeamento de erro sem reimplementar fetch, cabeçalhos e cancelamento.
 */
export async function requestSiteRpc<Name extends SiteRpcName, T>(
  name: Name,
  body: SiteRpcArgs<Name>,
  read: (response: Response) => Promise<T>,
  options: SiteRpcRequestOptions = {},
): Promise<T> {
  const config = options.config ?? getSiteDatabaseConfig();
  const { signal: externalSignal, timeoutMs } = options;
  const controller = timeoutMs === undefined ? null : new AbortController();
  const abort = () => controller?.abort();
  const timeout = controller ? setTimeout(abort, timeoutMs) : undefined;
  if (controller && externalSignal) {
    if (externalSignal.aborted) abort();
    else externalSignal.addEventListener('abort', abort, { once: true });
  }
  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: config.serviceCredential, Authorization: `Bearer ${config.serviceCredential}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: controller?.signal ?? externalSignal,
    });
    return await read(response);
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abort);
  }
}

/** Chamada de RPC genérica ao banco do site (Etapa 30: webhooks de provedor). */
export async function callSiteRpc<Name extends SiteRpcName, T = unknown>(name: Name, body: SiteRpcArgs<Name>, signal: AbortSignal): Promise<T> {
  return requestSiteRpc(name, body, async (response) => {
    if (!response.ok) {
      // PF-09: `22023` (invalid_parameter_value) é a RPC recusando os argumentos,
      // não indisponibilidade do banco. Um 5xx faria o provedor reentregar o mesmo
      // evento para sempre; o chamador traduz este 400 em resposta definitiva.
      const detail = await response.json().catch(() => null) as unknown;
      if (record(detail)?.code === '22023') {
        throw new SiteDatabaseError(`site_rpc_${name}_invalid_input`, 'invalid_rpc_input', 400);
      }
      throw new SiteDatabaseError(`site_rpc_${name}_failed`, 'database_unavailable', 502);
    }
    return response.json() as Promise<T>;
  }, { signal });
}
