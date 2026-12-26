/**
 * Z-291 · Busca semântica assistida (fase 3, só texto)
 *
 * O cliente manda a consulta e o que o dicionário achou (`knownGroups`). O
 * servidor só chama o agente quando sobra palavra desconhecida; a resposta passa
 * por `applySearchIntent`, que recusa termo fora do léxico, número e preço.
 *
 * Foto fica `adiada`: o serviço de visão do V4 é terceiro e não foi aprovado
 * aqui — não há chave própria nem custo combinado para ligar isso.
 *
 * Teto: 60 consultas/dia por visitante e 300/dia no site (ZD-02 manda o teto
 * mensal para o Fator X; esta camada evita rajada antes de chegar lá).
 */

import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import { AI_REQUEST_TIMEOUT_MS, isAiConfigured, readAiConfig, requestJson, type AiAgentName, type AiConfig } from './_lib/aiProvider.js';
import { searchIntentAgent } from './_lib/fatorxAgents.js';
import { createRateLimiter } from './_lib/rateLimit.js';
import { searchIntentRequestSchema } from './_lib/schemas/searchIntentRequest.js';
import { errorClass, logServerWarning } from './_lib/observability.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { applySearchIntent, buildSearchIntentMessage, type SearchIntentAnswer, type SearchIntentPlan } from '../shared/searchIntent.js';
import { stripSearchIntentFillers } from '../shared/searchLexicon.js';

/** Mesma normalização de `src/lib/search.ts` (o servidor não importa o cliente). */
function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

export const SEARCH_INTENT_DAILY_LIMIT = 60;
export const SEARCH_INTENT_SITE_DAILY_LIMIT = 300;
export const SEARCH_INTENT_QUERY_LIMIT = 200;

/** Só o formato: quais termos passam é decisão de `applySearchIntent`. */
export const searchIntentSchema = z.object({
  termos: z.array(z.string().trim().max(60)).max(5).optional(),
  foraDoTema: z.boolean().optional(),
});

export interface SearchIntentDeps {
  askModel?: (input: { schema: typeof searchIntentSchema; agent: AiAgentName; message: string; signal?: AbortSignal; config?: AiConfig }) => Promise<z.infer<typeof searchIntentSchema>>;
  aiConfig?: AiConfig | null;
  rateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
  siteLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> } | null;
}

interface SearchIntentRequest extends ApiRequest {
  body?: unknown;
}

function normalizeGroup(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => (typeof item === 'string' ? [normalizeSearchText(item)] : [])).filter(Boolean);
}

/** Texto do corpo vira plano: dicionário do cliente + sobra por palavra. */
export function planFromRequest(raw: unknown): { query: string; plan: SearchIntentPlan } | null {
  // A forma do corpo vem do schema (`searchIntentRequestSchema`); corpo fora do
  // contrato devolve `null`, que o handler já traduz no plano do dicionário —
  // mesma resposta 200 de antes, agora com o formato declarado num lugar só.
  const parsed = searchIntentRequestSchema.safeParse(raw ?? {});
  if (!parsed.success) return null;
  const query = normalizeSearchText(parsed.data.query).slice(0, SEARCH_INTENT_QUERY_LIMIT);
  if (query.length < 3) return null;
  const groups = (parsed.data.knownGroups ?? []).map(normalizeGroup).filter((group) => group.length);
  const covered = new Set(groups.flat());
  const unknown = stripSearchIntentFillers(query.split(' ').filter(Boolean))
    .filter((token) => !covered.has(token) && !/^\d+$/.test(token));
  return { query, plan: { groups, unknown: [...new Set(unknown)] } };
}

export function createSearchIntentHandler(deps: SearchIntentDeps = {}) {
  const ask = deps.askModel ?? requestJson;
  // O ambiente é lido por requisição: o teste troca segredos depois de importar
  // e a configuração não pode ficar congelada na importação do módulo.
  const readConfig = () => (deps.aiConfig === undefined ? readAiConfig() : deps.aiConfig);
  const limiter = deps.rateLimit ?? createRateLimiter(null, 'search-intent', 86_400, SEARCH_INTENT_DAILY_LIMIT);
  // `null` desliga o teto global (testes); não configurado, ele existe.
  const siteLimiter = deps.siteLimit === undefined
    ? createRateLimiter(null, 'search-intent-site', 86_400, SEARCH_INTENT_SITE_DAILY_LIMIT)
    : deps.siteLimit;

  return async function searchIntentHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
      return;
    }
    try {
      const allowedOrigins = allowedSiteOrigins();
      if (!allowedOrigins.size || !allowedOrigins.has(header(request, 'origin'))) {
        response.status(403).json({ error: 'origin_not_allowed', message: 'Origem não autorizada.' });
        return;
      }
      const parsed = planFromRequest((request as SearchIntentRequest).body ?? {});
      if (!parsed) {
        response.status(200).json({ groups: [], inScope: true, source: 'fallback', rejected: [] });
        return;
      }
      // Sem palavra sobrando ou sem IA configurada não há o que pedir: devolve o
      // que o dicionário achou, para a busca por palavra seguir como hoje.
      const config = readConfig();
      if (!parsed.plan.unknown.length || !isAiConfigured() || !config) {
        response.status(200).json(applySearchIntent(parsed.plan, null));
        return;
      }
      const identifier = header(request, 'x-forwarded-for').split(',')[0]?.trim() || 'anon';
      const daily = await limiter.check(identifier);
      const site = siteLimiter ? await siteLimiter.check('site') : { allowed: true, remaining: 0 };
      if (!daily.allowed || !site.allowed) {
        response.status(200).json(applySearchIntent(parsed.plan, null));
        return;
      }
      let answer: SearchIntentAnswer | null = null;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
      try {
        answer = await ask({
          schema: searchIntentSchema,
          agent: searchIntentAgent(),
          message: buildSearchIntentMessage(parsed.query, parsed.plan.unknown),
          // `requestJson` já limita a chamada; aqui só garantimos o corte caso
          // a implementação injetada ignore o sinal.
          signal: controller.signal,
          config,
        }) as SearchIntentAnswer;
      } catch (error) {
        logServerWarning('search_intent_model_failed', { errorClass: errorClass(error) });
      } finally {
        clearTimeout(timeout);
      }
      const result = applySearchIntent(parsed.plan, answer);
      if (result.rejected.length) logServerWarning('search_intent_rejected', { count: result.rejected.length });
      response.status(200).json(result);
    } catch (error) {
      logServerWarning('search_intent_failed', { errorClass: errorClass(error) });
      sendApiError(response, new ApiError('Não deu para entender a busca agora.', 503, 'search_intent_unavailable'), 'v2');
    }
  };
}

export default createSearchIntentHandler();
