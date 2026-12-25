/**
 * Z-029 · Adaptador do Fator X V2 (ZD-02)
 *
 * A IA do site é o Fator X, não um provedor direto: `widget-proxy/chat` recebe
 * `{ agent_id, message, session_id? }` com `x-api-key` e devolve
 * `{ response, session_id }` (contrato de `supabase/functions/widget-proxy` no
 * repo Fator_X_V2). Nenhuma chave de OpenRouter/DeepSeek entra neste projeto.
 *
 * Segredos na Vercel: FATORX_URL, FATORX_API_KEY, FATORX_AGENT_IDEIAS,
 * FATORX_AGENT_KIT, FATORX_AGENT_COPY. Sem eles, `isAiConfigured()` é falso e a
 * rota responde 503 `ai_unavailable` — nunca um erro de provedor para o cliente.
 *
 * O proxy devolve texto, não JSON garantido: o prompt pede JSON puro, o site
 * valida com Zod e repete até duas vezes antes de desistir (regra de Z-267).
 */

import { z } from 'zod';
import { ApiError } from './apiError.js';
import { logServerWarning } from './observability.js';

export const AI_REQUEST_TIMEOUT_MS = 20_000;
/** Tentativa inicial + duas repetições quando a saída não valida. */
export const AI_JSON_ATTEMPTS = 3;

const replySchema = z.object({
  response: z.string().min(1),
  session_id: z.string().optional(),
});

/** Agentes obrigatórios para o site funcionar. */
export type AiAgentKey = 'ideias' | 'kit' | 'copy';
/** Z-291: agente opcional da busca; sem ele, a busca usa o de ideias. */
export type AiAgentName = AiAgentKey | 'busca';

const AGENT_ENV: Record<AiAgentName, string> = {
  ideias: 'FATORX_AGENT_IDEIAS',
  kit: 'FATORX_AGENT_KIT',
  copy: 'FATORX_AGENT_COPY',
  // Z-291: busca semântica. Sem a variável, cai no agente de ideias (ver
  // `api/_lib/fatorxAgents.ts`) — não é obrigatório criar agente novo.
  busca: 'FATORX_AGENT_BUSCA',
};

export interface AiConfig {
  url: string;
  apiKey: string;
  /** Obrigatórios + `busca` (que, sem variável própria, repete `ideias`). */
  agents: Record<AiAgentKey, string> & Partial<Record<'busca', string>>;
}

function envValue(source: Record<string, string | undefined>, name: string): string {
  return (source[name] ?? '').trim();
}

/**
 * Z-275: chave própria do Preview. Em `VERCEL_ENV=preview`, `FATORX_API_KEY_PREVIEW`
 * tem precedência — a chave de produção nunca é usada para testar mudança.
 */
function isPreview(source: Record<string, string | undefined>): boolean {
  return envValue(source, 'VERCEL_ENV') === 'preview';
}

function aiApiKey(source: Record<string, string | undefined>): string {
  return isPreview(source)
    ? envValue(source, 'FATORX_API_KEY_PREVIEW')
    : envValue(source, 'FATORX_API_KEY');
}

/** Lê a configuração do ambiente; devolve null quando falta qualquer segredo. */
export function readAiConfig(source: Record<string, string | undefined> = process.env): AiConfig | null {
  const url = envValue(source, 'FATORX_URL').replace(/\/+$/, '');
  const apiKey = aiApiKey(source);
  const agents = { ideias: '', kit: '', copy: '' } as Record<AiAgentName, string>;
  for (const key of Object.keys(AGENT_ENV) as AiAgentName[]) agents[key] = envValue(source, AGENT_ENV[key]);
  if (!url || !apiKey || !agents.ideias || !agents.kit || !agents.copy) return null;
  if (!agents.busca) agents.busca = agents.ideias;
  return { url, apiKey, agents };
}

export function isAiConfigured(source: Record<string, string | undefined> = process.env): boolean {
  return readAiConfig(source) !== null;
}

export interface AiCallInput {
  agent: AiAgentName;
  message: string;
  sessionId?: string;
  signal?: AbortSignal;
  config?: AiConfig;
  fetchImpl?: typeof fetch;
}

/** Conversa crua com o agente: devolve o texto do proxy. */
export async function callAgent(input: AiCallInput): Promise<{ response: string; sessionId?: string }> {
  const config = input.config ?? readAiConfig();
  if (!config) {
    logServerWarning('ai_provider_not_configured', { agent: input.agent });
    throw new ApiError('Assistente indisponível no momento; tente em breve.', 503, 'ai_unavailable');
  }
  const doFetch = input.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  input.signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const response = await doFetch(`${config.url}/functions/v1/widget-proxy/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': config.apiKey },
      body: JSON.stringify({ agent_id: config.agents[input.agent], message: input.message, session_id: input.sessionId }),
      signal: controller.signal,
    });
    if (!response.ok) {
      logServerWarning('ai_provider_bad_status', { agent: input.agent, status: response.status });
      throw new ApiError('Assistente indisponível no momento; tente em breve.', 503, 'ai_unavailable');
    }
    const parsed = replySchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) {
      logServerWarning('ai_provider_invalid_envelope', { agent: input.agent });
      throw new ApiError('O assistente respondeu em formato inesperado; tente de novo.', 502, 'ai_invalid_reply');
    }
    return { response: parsed.data.response, sessionId: parsed.data.session_id };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Assistente indisponível no momento; tente em breve.', 503, 'timeout');
    }
    logServerWarning('ai_provider_failure', { agent: input.agent });
    throw new ApiError('Assistente indisponível no momento; tente em breve.', 503, 'ai_unavailable');
  } finally {
    clearTimeout(timer);
    input.signal?.removeEventListener('abort', onAbort);
  }
}

/** Extrai o primeiro objeto JSON de uma resposta que veio com texto em volta. */
export function extractJsonObject(text: string): unknown {
  const clean = text.trim();
  const fenced = clean.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1];
  const candidate = fenced ?? clean;
  try {
    return JSON.parse(candidate);
  } catch {
    // Sem cerca de código: procura do primeiro `{` ao último `}` abaixo.
  }
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * Pede JSON ao agente e devolve já validado pelo `schema`, repetindo até
 * `AI_JSON_ATTEMPTS` vezes (a instrução de formato vai em cada tentativa).
 */
export async function requestJson<T>(options: {
  schema: z.ZodType<T>;
  agent: AiAgentName;
  message: string;
  sessionId?: string;
  signal?: AbortSignal;
  config?: AiConfig;
  fetchImpl?: typeof fetch;
}): Promise<T> {
  const instruction = `${options.message}\n\nResponda apenas com JSON válido, sem comentários e sem cercas de código.`;
  for (let attempt = 1; attempt <= AI_JSON_ATTEMPTS; attempt += 1) {
    const reply = await callAgent({
      agent: options.agent,
      message: attempt === 1 ? instruction : `${instruction}\n\nA resposta anterior não era JSON válido. Devolva somente o objeto.`,
      sessionId: options.sessionId,
      signal: options.signal,
      config: options.config,
      fetchImpl: options.fetchImpl,
    });
    const parsed = options.schema.safeParse(extractJsonObject(reply.response));
    if (parsed.success) return parsed.data;
    logServerWarning('ai_provider_invalid_json', { agent: options.agent, attempt });
  }
  throw new ApiError('O assistente não devolveu o resultado esperado; tente de novo.', 502, 'ai_invalid_output');
}