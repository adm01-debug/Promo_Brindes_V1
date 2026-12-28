/**
 * Z-177/Z-178 · Kit por uma frase e identidade do kit
 *
 * Dois modos na mesma rota, porque a tela pede na mesma conversa:
 *
 * - `mode: 'kit'` (Z-177) — a frase da pessoa vira estrutura, categorias e
 *   caixa. O modelo (Fator X, agente `kit`) escolhe, mas `applyKitSuggestion`
 *   só aceita o que existe: estrutura de `shared/kitAiCatalog.ts`, categoria do
 *   catálogo público e caixa de `kitBoxes`. A justificativa passa por
 *   `sanitizeJustification`, que remove R$, número seguido de "dias" e prazo —
 *   a sugestão é neutra por contrato (ZD-03).
 *
 * - `mode: 'identity'` (Z-178) — o nome que a pessoa deu ao kit vira sugestão
 *   de nome, cor e ícone. Cor e ícone só da lista fechada; nome no teto do
 *   formulário e sem rótulo negativo.
 *
 * Limite: 12 pedidos por visitante por dia e teto global de 600. Sem IA
 * configurada, a rota responde `fallback` com o que o código sabe — nunca um
 * erro de provedor para a tela. O texto da pessoa vai ao Fator X e não é
 * gravado em log.
 */

import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import { fieldsFromZodError } from './_lib/schemas/zodFields.js';
import { AI_REQUEST_TIMEOUT_MS, isAiConfigured, readAiConfig, requestJson, type AiConfig } from './_lib/aiProvider.js';
import { errorClass, logServerWarning } from './_lib/observability.js';
import { createRateLimiter } from './_lib/rateLimit.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { kitBoxesForPrompt, kitTemplatesForPrompt, loadKitCategoryNames } from './_lib/kitCatalog.js';
import { buildKitIdentityMessage, buildKitMessage } from './_lib/kitPrompt.js';
import {
  applyKitIdentitySuggestion,
  applyKitSuggestion,
  KIT_AI_TEXT_LIMIT,
  KIT_IDENTITY_NAME_LIMIT,
  type KitAiRawAnswer,
  type KitIdentitySuggestion,
  type KitSuggestion,
} from '../shared/kitAi.js';

/** Z-177: 12 pedidos por visitante por dia (ZD-02 deixa o mensal no Fator X). */
export const KIT_AI_DAILY_LIMIT = 12;
/** Teto global diário; evita rajada de robô antes do controle mensal. */
export const KIT_AI_GLOBAL_DAILY_LIMIT = 600;

/** Formato aceito: dois modos, um payload cada. */
export const kitAiRequestSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('kit'),
    texto: z.string().trim().min(12, 'Conte um pouco mais sobre o kit.').max(KIT_AI_TEXT_LIMIT),
  }),
  z.object({
    mode: z.literal('identity'),
    nome: z.string().trim().min(2, 'Dê um nome ao kit.').max(KIT_IDENTITY_NAME_LIMIT),
  }),
]);

export type KitAiRequest = z.infer<typeof kitAiRequestSchema>;

/** O que a rota devolve — os dois modos no mesmo envelope, com `mode`. */
export type KitAiResponseBody =
  | ({ mode: 'kit' } & KitSuggestion)
  | ({ mode: 'identity' } & KitIdentitySuggestion);

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function visitorKey(request: ApiRequest): string {
  const forwarded = header(request, 'x-forwarded-for').split(',')[0]?.trim();
  const ip = forwarded || request.socket?.remoteAddress || 'unknown';
  const salt = process.env.SITE_REQUEST_HASH_SALT?.trim() ?? '';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

export interface KitAiDeps {
  askModel?: (input: { schema: z.ZodType<KitAiRawAnswer>; agent: 'kit'; message: string; signal?: AbortSignal; config?: AiConfig }) => Promise<KitAiRawAnswer>;
  aiConfig?: AiConfig | null;
  rateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
  globalLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> } | null;
  /** Categorias do catálogo; `[]` nos testes que não precisam de rede. */
  loadCategories?: (signal?: AbortSignal) => Promise<string[]>;
}

/** O que se guarda da resposta do modelo: só o vocabulário fechado, nada livre. */
const kitAnswerSchema = z.object({
  kitType: z.union([z.string(), z.null()]).optional(),
  justificativa: z.string().optional(),
  categorias: z.array(z.string()).optional(),
  caixa: z.union([z.string(), z.null()]).optional(),
  nome: z.string().optional(),
  cor: z.union([z.string(), z.null()]).optional(),
  icone: z.union([z.string(), z.null()]).optional(),
});

const fallbackKit = (): KitSuggestion => ({ templateId: null, justificativa: '', categorias: [], caixa: null, rejected: [], source: 'fallback' });
const fallbackIdentity = (): KitIdentitySuggestion => ({ nome: null, cor: null, icone: null, rejected: [], source: 'fallback' });

export function createKitAiHandler(deps: KitAiDeps = {}) {
  const ask = deps.askModel ?? (requestJson as unknown as NonNullable<KitAiDeps['askModel']>);
  // Mesma razão do `search-intent`: o teste troca segredos depois de importar.
  const readConfig = () => (deps.aiConfig === undefined ? readAiConfig() : deps.aiConfig);
  const loadCategories = deps.loadCategories ?? loadKitCategoryNames;
  const limiter = deps.rateLimit ?? createRateLimiter(null, 'kit-ai', 86_400, KIT_AI_DAILY_LIMIT);
  const globalLimiter = deps.globalLimit === undefined
    ? createRateLimiter(null, 'kit-ai-global', 86_400, KIT_AI_GLOBAL_DAILY_LIMIT)
    : deps.globalLimit;

  return async function kitAiHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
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
      const rawBody = (request as ApiRequest & { body?: unknown }).body ?? {};
      const parsed = kitAiRequestSchema.safeParse(rawBody);
      if (!parsed.success) {
        // E-004: erro de campo é 422 `validation_failed` com `fields[]`, como no
        // resto da API; antes saía 400 com só a primeira mensagem do Zod.
        throw new ApiError(parsed.error.issues[0]?.message ?? 'Pedido inválido.', 422, 'validation_failed', fieldsFromZodError(parsed.error, rawBody, 'mode'));
      }
      const input = parsed.data;
      const mode = input.mode;

      const config = readConfig();
      // `isAiConfigured()` lê o ambiente; a config injetada (teste) vale sozinha.
      if (!config || (deps.aiConfig === undefined && !isAiConfigured())) {
        // Sem IA o produto continua utilizável: a tela mostra as estruturas.
        response.status(200).json(mode === 'kit' ? { mode, ...fallbackKit() } satisfies KitAiResponseBody : { mode, ...fallbackIdentity() } satisfies KitAiResponseBody);
        return;
      }
      const daily = await limiter.check(visitorKey(request));
      const global = globalLimiter ? await globalLimiter.check('site') : { allowed: true, remaining: 0 };
      if (!daily.allowed || !global.allowed) {
        // Teto fechado não é erro: devolve o caminho sem modelo.
        response.status(200).json(mode === 'kit' ? { mode, ...fallbackKit() } satisfies KitAiResponseBody : { mode, ...fallbackIdentity() } satisfies KitAiResponseBody);
        return;
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);
      let raw: KitAiRawAnswer | null = null;
      try {
        if (mode === 'kit') {
          const templates = kitTemplatesForPrompt();
          const boxes = kitBoxesForPrompt();
          const categories = await loadCategories(controller.signal);
          const answer = await ask({
            schema: kitAnswerSchema,
            agent: 'kit',
            message: buildKitMessage({ text: input.texto, templates, boxes, categories }),
            signal: controller.signal,
            config,
          });
          const suggestion = applyKitSuggestion(answer, { text: input.texto, templates, boxes, allowedCategories: categories });
          if (suggestion.rejected.length) logServerWarning('kit_ai_rejected', { count: suggestion.rejected.length });
          response.status(200).json({ mode, ...suggestion } satisfies KitAiResponseBody);
          return;
        }
        raw = await ask({
          schema: kitAnswerSchema,
          agent: 'kit',
          message: buildKitIdentityMessage({ name: input.nome }),
          signal: controller.signal,
          config,
        });
        const identity = applyKitIdentitySuggestion(raw);
        if (identity.rejected.length) logServerWarning('kit_ai_identity_rejected', { count: identity.rejected.length });
        response.status(200).json({ mode, ...identity } satisfies KitAiResponseBody);
      } catch (error) {
        logServerWarning('kit_ai_model_failed', { errorClass: errorClass(error), mode });
        response.status(200).json(mode === 'kit' ? { mode, ...fallbackKit() } satisfies KitAiResponseBody : { mode, ...fallbackIdentity() } satisfies KitAiResponseBody);
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      // O erro de contrato (422/415/429) tem de chegar ao cliente como ele é; só
      // falha inesperada vira a indisponibilidade genérica.
      if (error instanceof ApiError) {
        sendApiError(response, error, 'v2');
        return;
      }
      logServerWarning('kit_ai_failed', { errorClass: errorClass(error) });
      sendApiError(response, new ApiError('Não deu para sugerir o kit agora.', 503, 'kit_ai_unavailable'), 'v2');
    }
  };
}

export default createKitAiHandler();
