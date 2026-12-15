/**
 * Z-267 · "Me dá uma ideia": três caminhos de campanha a partir do texto do cliente
 *
 * O que sai daqui não é texto livre: é uma resposta montada em duas partes. O
 * modelo (Fator X, agente `ideias`) escolhe entre os SKUs que o código filtrou e
 * entre as técnicas da base de conhecimento; preço, prazo e mínimo são copiados
 * do catálogo e da ficha pelo código (ZD-03 ainda em aberto: a função não tem
 * preço para dar). Toda saída passa pelo guard da Z-269 antes de responder.
 *
 * Limite: 10 pedidos por visitante por dia (Z-275) e teto diário global; quando
 * o teto fecha, a resposta é "hoje acabou, amanhã volta" — em `429`, com o texto
 * aprovado em `message`, e não um erro de provedor.
 */

import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import type { ContractVersion } from './_lib/contractVersion.js';
import { isAiConfigured, requestJson, type AiConfig } from './_lib/aiProvider.js';
import { errorClass, logServerError, logServerWarning } from './_lib/observability.js';
import { createRateLimiter } from './_lib/rateLimit.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import {
  composeIdeaPaths,
  fallbackPaths,
  ideaModelSchema,
  type IdeaResult,
} from './_lib/ideasComposer.js';
import { buildIdeaMessage, type IdeaCandidate } from './_lib/ideasPrompt.js';
import { getSiteDatabaseConfig, SiteDatabaseError, type SiteRpcName, type SiteRpcArgs } from './_lib/siteDatabase.js';
import {
  IDEA_AUDIENCES,
  IDEA_BUDGET_BANDS,
  IDEA_DEADLINE_BANDS,
  IDEA_ORIGINS,
  IDEA_QUANTITY_BANDS,
  IDEA_TEXT_LIMIT,
} from '../shared/ideaBands.js';
import { parseKnowledgeIndex, techniqueForProduct, type KnowledgeEntry } from '../shared/knowledge.js';
import knowledgeFile from '../content/conhecimento/index.json' with { type: 'json' };

/** Z-267: 10 pedidos por visitante por dia. */
export const IDEA_DAILY_LIMIT = 10;
/** Z-275: acima de 80% do teto global o time recebe aviso; em 100% a função fecha. */
export const IDEA_GLOBAL_DAILY_LIMIT = 200;
export const IDEA_GLOBAL_ALERT_PERCENT = 80;

export const IDEA_CLOSED_MESSAGE = 'Hoje o limite de ideias acabou; amanhã volta. Enquanto isso, o catálogo e o quiz de campanha continuam abertos.';

const values = <Value extends string>(bands: readonly { value: Value }[]) => bands.map((band) => band.value) as [Value, ...Value[]];

export const ideaRequestSchema = z.object({
  texto: z.string().trim().min(12, 'Conte um pouco mais sobre a campanha.').max(IDEA_TEXT_LIMIT),
  verba: z.enum(values(IDEA_BUDGET_BANDS)).default('a-definir'),
  quantidade: z.enum(values(IDEA_QUANTITY_BANDS)).default('a-definir'),
  publico: z.enum(values(IDEA_AUDIENCES)).default('a-definir'),
  prazo: z.enum(values(IDEA_DEADLINE_BANDS)).optional(),
  origem: z.enum(IDEA_ORIGINS).default('pagina'),
});

export type IdeaRequest = z.infer<typeof ideaRequestSchema>;

const knowledge = parseKnowledgeIndex(knowledgeFile as unknown);

/** Quantas peças cabem na faixa, para filtrar candidatos. */
const QUANTITY_RANGE: Record<string, [number, number]> = {
  'ate-50': [1, 50],
  '51-200': [51, 200],
  '201-500': [201, 500],
  '501-2-mil': [501, 2000],
  'acima-2-mil': [2001, Number.MAX_SAFE_INTEGER],
  'a-definir': [1, Number.MAX_SAFE_INTEGER],
};

interface CatalogRow {
  sku: string;
  name: string;
  min_quantity: number | null;
  materials: string[] | null;
  engraving_type: string | null;
}

interface IdeasDeps {
  /** Candidatos do catálogo; por padrão, lidos do banco do site. */
  loadCandidates?: (input: IdeaRequest) => Promise<IdeaCandidate[]>;
  knowledge?: readonly KnowledgeEntry[];
  askModel?: typeof requestJson;
  aiConfig?: AiConfig | null;
  generateRateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
  dailyRateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
  globalRateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
}

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function visitorKey(request: ApiRequest): string {
  const forwarded = header(request, 'x-forwarded-for').split(',')[0]?.trim();
  const ip = forwarded || request.socket?.remoteAddress || 'unknown';
  // O IP não é guardado: vira hash salgado pelo próprio banco do site.
  const salt = process.env.SITE_REQUEST_HASH_SALT?.trim() ?? '';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

function requireOrigin(request: ApiRequest): void {
  const allowed = allowedSiteOrigins();
  const origin = header(request, 'origin');
  if (allowed.size && !allowed.has(origin)) throw new ApiError('Origem não autorizada.', 403, 'origin_not_allowed');
}

/** O visitante pede, no máximo, o que a faixa comporta: nunca peça abaixo do mínimo. */
function filterCandidates(rows: readonly CatalogRow[], input: IdeaRequest): IdeaCandidate[] {
  const [min, max] = QUANTITY_RANGE[input.quantidade] ?? QUANTITY_RANGE['a-definir'];
  return rows
    .filter((row) => typeof row.sku === 'string' && typeof row.name === 'string')
    // Peça cujo mínimo não cabe na faixa pedida não entra na resposta.
    .filter((row) => (row.min_quantity ?? 0) <= max && max >= Math.max(min, 1))
    .slice(0, 60)
    .map((row) => ({
      sku: row.sku,
      nome: row.name,
      materiais: Array.isArray(row.materials) ? row.materials.slice(0, 4) : [],
      tecnica: row.engraving_type,
    }));
}

async function loadCandidatesFromDatabase(input: IdeaRequest, signal?: AbortSignal): Promise<IdeaCandidate[]> {
  const config = getSiteDatabaseConfig();
  let rows: unknown;
  try {
    rows = await requestSiteRpc(
      'site_idea_products' as SiteRpcName,
      {} as SiteRpcArgs<SiteRpcName>,
      async (response) => {
        if (!response.ok) throw new ApiError('O catálogo não respondeu; tente de novo.', 503, 'catalog_unavailable');
        return response.json() as Promise<unknown>;
      },
      { config, signal },
    );
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof SiteDatabaseError) throw new ApiError('O catálogo não respondeu; tente de novo.', 503, 'catalog_unavailable');
    throw error;
  }
  if (!Array.isArray(rows)) throw new ApiError('O catálogo respondeu em formato inesperado.', 502, 'catalog_invalid');
  return filterCandidates(rows as CatalogRow[], input);
}

function catalogSkuSet(candidates: readonly IdeaCandidate[]): Set<string> {
  return new Set(candidates.map((candidate) => candidate.sku));
}

/**
 * Técnicas oferecidas ao modelo: as compatíveis com os materiais dos candidatos,
 * sempre com pelo menos uma, senão a saída perde a recomendação técnica.
 */
function offeredTechniques(candidates: readonly IdeaCandidate[], entries: readonly KnowledgeEntry[]): KnowledgeEntry[] {
  const materials = new Set(candidates.flatMap((candidate) => candidate.materiais));
  const byTechnique = new Map<string, KnowledgeEntry>();
  for (const material of materials) {
    const found = techniqueForProduct(entries, { material });
    if (found) byTechnique.set(found.id, found);
  }
  if (!byTechnique.size) for (const entry of entries) if (entry.tipo === 'tecnica') byTechnique.set(entry.id, entry);
  return [...byTechnique.values()];
}

async function runIdeas(input: IdeaRequest, deps: IdeasDeps, signal?: AbortSignal): Promise<IdeaResult> {
  const entries = deps.knowledge ?? knowledge;
  const load = deps.loadCandidates ?? ((request: IdeaRequest) => loadCandidatesFromDatabase(request, signal));
  const candidates = await load(input);
  if (!candidates.length) throw new ApiError('Não encontramos produto para esse pedido; fale com quem atende.', 404, 'no_candidates');
  const tecnicas = offeredTechniques(candidates, entries);
  const skus = catalogSkuSet(candidates);
  const base = {
    candidates,
    knowledge: tecnicas,
    catalogSkus: skus,
    verba: input.verba,
    quantidade: input.quantidade,
  };
  const ask = deps.askModel ?? requestJson;
  const message = buildIdeaMessage({
    texto: input.texto,
    verba: input.verba,
    quantidade: input.quantidade,
    publico: input.publico,
    prazo: input.prazo,
    candidatos: candidates,
    tecnicas,
  });
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const model = await ask({ schema: ideaModelSchema, agent: 'ideias', message, signal, config: deps.aiConfig ?? undefined });
      const result = composeIdeaPaths({ ...base, model });
      if (result.caminhos.length === 0) {
        lastError = new Error('nenhum_caminho_valido');
        logServerWarning('ideas_no_valid_path', { attempt });
        continue;
      }
      // Z-269: saída reprovada é regenerada uma vez; reprovou de novo, sai sem o texto.
      if (result.semTexto) {
        logServerWarning('ideas_guard_rejected', { attempt, descartado: result.descartado });
        if (attempt < 2) continue;
        return fallbackPaths(candidates, entries, skus, input.verba, input.quantidade);
      }
      return result;
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      lastError = error;
      logServerWarning('ideas_model_failed', { attempt, errorClass: errorClass(error) });
      break;
    }
  }
  if (lastError) throw new ApiError('Não deu para gerar agora; tente de novo em instantes.', 503, 'ai_unavailable');
  return fallbackPaths(candidates, entries, skus, input.verba, input.quantidade);
}

/** Cria o handler com dependências injetáveis (os testes trocam o modelo e o catálogo). */
export function createIdeasHandler(deps: IdeasDeps = {}, version: ContractVersion = 'v2') {
  const defaultConfig = deps.aiConfig === undefined ? null : deps.aiConfig;
  return async function ideasHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
      return;
    }
    const fail = (error: ApiError) => {
      if (error.status >= 500) logServerError('ideas_failed', { errorClass: errorClass(error), code: error.code });
      sendApiError(response, error, version);
    };
    try {
      requireOrigin(request);
      const parsed = ideaRequestSchema.safeParse(request.body ?? null);
      if (!parsed.success) {
        throw new ApiError('Confira o pedido.', 422, 'validation_failed', parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          code: 'invalid_value' as const,
          message: issue.message,
        })));
      }
      if (defaultConfig === null && !isAiConfigured()) {
        throw new ApiError('O assistente ainda não está ligado; fale com quem atende.', 503, 'ai_unavailable');
      }
      const key = visitorKey(request);
      if (deps.generateRateLimit) {
        const rate = await deps.generateRateLimit.check(key);
        if (!rate.allowed) throw new ApiError('Muitos pedidos em pouco tempo; tente de novo em uma hora.', 429, 'rate_limited');
      }
      const daily = deps.dailyRateLimit ?? (!deps.loadCandidates && isAiConfigured() ? createRateLimiter(null, 'ideas', 86_400, IDEA_DAILY_LIMIT) : null);
      if (daily) {
        const rate = await daily.check(key);
        if (!rate.allowed) throw new ApiError('Limite diário de ideias atingido.', 429, 'ideas_daily_limit', [], false);
      }
      const global = deps.globalRateLimit
        ?? (!deps.loadCandidates && isAiConfigured() ? createRateLimiter(null, 'ideas:global', 86_400, IDEA_GLOBAL_DAILY_LIMIT) : null);
      if (global) {
        const rate = await global.check('all');
        if (!rate.allowed) throw new ApiError(IDEA_CLOSED_MESSAGE, 429, 'ideas_closed');
        if (rate.remaining <= Math.round(IDEA_GLOBAL_DAILY_LIMIT * (1 - IDEA_GLOBAL_ALERT_PERCENT / 100))) {
          logServerWarning('ideas_global_budget_alert', { remaining: rate.remaining, limit: IDEA_GLOBAL_DAILY_LIMIT });
        }
      }
      const result = await runIdeas(parsed.data, deps);
      // Log sem o texto da pessoa: só faixas, contagem e o que o guard descartou.
      logServerWarning('ideas_result', {
        origem: parsed.data.origem,
        verba: parsed.data.verba,
        quantidade: parsed.data.quantidade,
        caminhos: result.caminhos.length,
        descartado: result.descartado,
        skus: result.caminhos.flatMap((path) => path.skus).join(','),
      });
      response.status(200).json({
        caminhos: result.caminhos,
        faixas: result.faixas,
        semTexto: result.semTexto,
        aviso: 'Gerado com IA e revisado pelas regras do site. Preço e prazo são confirmados no atendimento.',
      });
    } catch (error) {
      const apiError = error instanceof ApiError
        ? error
        : new ApiError('Não deu para gerar a ideia agora; tente de novo em instantes.', 503, 'ai_unavailable');
      fail(apiError);
    }
  };
}

export default createIdeasHandler();
