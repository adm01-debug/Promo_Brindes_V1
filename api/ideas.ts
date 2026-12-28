/**
 * Z-267 · "Me dá uma ideia": três caminhos de campanha a partir do texto do cliente
 *
 * O que sai daqui não é texto livre: é uma resposta montada em duas partes. O
 * modelo (Fator X, agente `ideias`) escolhe entre os SKUs que o código filtrou e
 * entre as técnicas da base de conhecimento; preço, prazo e mínimo são copiados
 * do catálogo e da ficha pelo código (ZD-03 ainda em aberto: a função não tem
 * preço para dar). Toda saída passa pelo guard da Z-269 antes de responder.
 *
 * Limite (Z-275): 10 pedidos por visitante por dia e teto diário global; quando
 * o teto fecha, a resposta é "hoje acabou, amanhã volta" em `429` — o mesmo
 * caminho da página, não um erro de provedor.
 */

import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import { fieldsFromZodError } from './_lib/schemas/zodFields.js';
import type { ContractVersion } from './_lib/contractVersion.js';
import { isAiConfigured, requestJson, type AiConfig } from './_lib/aiProvider.js';
import { errorClass, logServerError, logServerInfo, logServerWarning } from './_lib/observability.js';
import { createRateLimiter } from './_lib/rateLimit.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { ideaCandidatesFromRows, loadIdeaCatalogRows, type IdeaCatalogRow } from './_lib/ideaCatalog.js';
import { composeIdeaPaths, fallbackPaths, ideaModelSchema, type IdeaResult } from './_lib/ideasComposer.js';
import { buildIdeaMessage, type IdeaCandidate } from './_lib/ideasPrompt.js';
import {
  IDEA_AUDIENCES,
  IDEA_BUDGET_BANDS,
  IDEA_DEADLINE_BANDS,
  IDEA_ORIGINS,
  IDEA_QUANTITY_BANDS,
  IDEA_TEXT_LIMIT,
} from '../shared/ideaBands.js';
import { techniquesForMaterial, type KnowledgeEntry } from '../shared/knowledge.js';
import { readKnowledgeIndex } from './_lib/knowledgeIndex.js';
import { ideasClosedMessage } from '../shared/ideaResult.js';
import { routePublished } from '../shared/flagRoutes.js';
import { sendOperationalAlert } from './_lib/operationalAlerts.js';

/** Z-267: 10 pedidos por visitante por dia. */
export const IDEA_DAILY_LIMIT = 10;
/** Z-275: teto diário global da função; acima do alerta o time é avisado. */
export const IDEA_GLOBAL_DAILY_LIMIT = 200;
export const IDEA_GLOBAL_ALERT_PERCENT = 80;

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

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function visitorKey(request: ApiRequest): string {
  const forwarded = header(request, 'x-forwarded-for').split(',')[0]?.trim();
  const ip = forwarded || request.socket?.remoteAddress || 'unknown';
  // O IP não é guardado: vira hash salgado antes de chegar ao banco.
  const salt = process.env.SITE_REQUEST_HASH_SALT?.trim() ?? '';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32);
}

function requireOrigin(request: ApiRequest): void {
  const allowed = allowedSiteOrigins();
  const origin = header(request, 'origin');
  if (allowed.size && !allowed.has(origin)) throw new ApiError('Origem não autorizada.', 403, 'origin_not_allowed');
}

/**
 * Técnicas oferecidas ao modelo: as compatíveis com os materiais dos candidatos,
 * e todas as técnicas quando nenhum material casa — o modelo nunca fica sem
 * recomendação de acabamento.
 */
function offeredTechniques(candidates: readonly IdeaCandidate[], entries: readonly KnowledgeEntry[]): KnowledgeEntry[] {
  const byTechnique = new Map<string, KnowledgeEntry>();
  for (const candidate of candidates) {
    for (const material of candidate.materiais) {
      for (const entry of techniquesForMaterial(entries, material)) byTechnique.set(entry.id, entry);
    }
  }
  if (!byTechnique.size) for (const entry of entries) if (entry.tipo === 'tecnica') byTechnique.set(entry.id, entry);
  return [...byTechnique.values()];
}

export interface IdeaDeps {
  /** Alerta ao time; `false` só quando não há canal configurado (Preview, testes). */
  alertTeam?: (event: 'ideas_global_budget_near_limit', details: Record<string, unknown>) => Promise<boolean>;
  /** Candidatos já filtrados; por padrão, lidos do catálogo público. */
  loadCandidates?: (input: IdeaRequest) => Promise<IdeaCandidate[]>;
  knowledge?: readonly KnowledgeEntry[];
  askModel?: typeof requestJson;
  aiConfig?: AiConfig | null;
  rateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> };
  /** `false` desliga o teto global (usado nos testes de caminho feliz). */
  globalLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> } | null;
}

async function runIdeas(input: IdeaRequest, deps: IdeaDeps, signal?: AbortSignal): Promise<IdeaResult> {
  const entries = deps.knowledge ?? readKnowledgeIndex();
  if (!entries.length) throw new ApiError('A base de conhecimento não carregou; tente de novo em instantes.', 503, 'knowledge_unavailable');
  const candidates = deps.loadCandidates
    ? await deps.loadCandidates(input)
    : ideaCandidatesFromRows(await loadIdeaCatalogRows(signal) as IdeaCatalogRow[], input.quantidade);
  if (!candidates.length) throw new ApiError('Não encontramos produto para esse pedido; fale com quem atende.', 404, 'no_candidates');
  const tecnicas = offeredTechniques(candidates, entries);
  const catalogSkus = new Set(candidates.map((candidate) => candidate.sku));
  const ask = deps.askModel ?? requestJson;
  const message = buildIdeaMessage({
    texto: input.texto,
    verba: input.verba,
    quantidade: input.quantidade,
    publico: input.publico,
    prazo: input.prazo,
    candidatos: candidates,
    tecnicas,
    quizAberto: routePublished('/quiz', process.env),
  });
  let modelFailed = false;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const model = await ask({ schema: ideaModelSchema, agent: 'ideias', message, signal, config: deps.aiConfig ?? undefined });
      const result = composeIdeaPaths({ candidates, knowledge: tecnicas, catalogSkus, verba: input.verba, quantidade: input.quantidade, model });
      if (result.caminhos.length === 0) {
        logServerWarning('ideas_no_valid_path', { attempt });
        continue;
      }
      if (result.semTexto && attempt < 2) {
        // Z-269: reprovou o texto, pede de novo uma vez antes de sair sem texto.
        logServerWarning('ideas_guard_rejected', { attempt, descartado: result.descartado });
        continue;
      }
      if (result.semTexto) logServerWarning('ideas_guard_fallback', { descartado: result.descartado });
      return result;
    } catch (error) {
      if (error instanceof ApiError && error.status < 500) throw error;
      modelFailed = true;
      logServerWarning('ideas_model_failed', { attempt, errorClass: errorClass(error) });
      break;
    }
  }
  // Sem modelo não há ideia: sai o aviso honesto, nunca três caminhos sem texto.
  if (modelFailed) throw new ApiError('Não deu para gerar agora; tente de novo em instantes.', 503, 'ai_unavailable');
  return fallbackPaths(candidates, entries, catalogSkus, input.verba, input.quantidade);
}

/** Cria o handler com dependências injetáveis; os testes trocam modelo e catálogo. */
export function createIdeasHandler(deps: IdeaDeps = {}) {
  return async function ideasHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
      return;
    }
    const version: ContractVersion = 'v2';
    try {
      const contentType = header(request, 'content-type').split(';', 1)[0]?.trim().toLowerCase();
      if (contentType !== 'application/json') {
        throw new ApiError('Envie o conteúdo como application/json.', 415, 'unsupported_media_type');
      }
      requireOrigin(request);
      const parsed = ideaRequestSchema.safeParse(request.body ?? null);
      if (!parsed.success) {
        throw new ApiError('Confira o pedido.', 422, 'validation_failed', fieldsFromZodError(parsed.error, request.body ?? null));
      }
      if (deps.aiConfig === null || (deps.aiConfig === undefined && !isAiConfigured())) {
        throw new ApiError('O assistente ainda não está ligado; fale com quem atende.', 503, 'ai_unavailable');
      }
      const key = visitorKey(request);
      if (deps.rateLimit) {
        const rate = await deps.rateLimit.check(key);
        if (!rate.allowed) throw new ApiError('Muitos pedidos em pouco tempo; tente de novo daqui a pouco.', 429, 'rate_limited');
      }
      if (deps.globalLimit !== null) {
        const global = deps.globalLimit ?? createRateLimiter(null, 'ideas-global', 86_400, IDEA_GLOBAL_DAILY_LIMIT);
        const rate = await global.check('all');
        // Z-275: mesmo texto do teto diário que a tela usa.
        if (!rate.allowed) throw new ApiError(ideasClosedMessage(routePublished('/quiz', process.env)), 429, 'ideas_closed');
        const alertFrom = Math.round(IDEA_GLOBAL_DAILY_LIMIT * ((100 - IDEA_GLOBAL_ALERT_PERCENT) / 100));
        // Z-275: o time é avisado ao passar dos 80%, não só no log.
        if (rate.remaining <= alertFrom) {
          logServerWarning('ideas_global_budget_alert', { remaining: rate.remaining, limit: IDEA_GLOBAL_DAILY_LIMIT });
          const alert = deps.alertTeam ?? sendOperationalAlert;
          if (!(await alert('ideas_global_budget_near_limit', { remaining: rate.remaining, limit: IDEA_GLOBAL_DAILY_LIMIT }))) {
            logServerInfo('ideas_global_budget_alert_undelivered', { reason: 'no_channel' });
          }
        }
      }
      const result = await runIdeas(parsed.data, deps);
      // Log sem o texto da pessoa: só faixas, contagem e o que o guard descartou.
      logServerInfo('ideas_result', {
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
      if (apiError.status >= 500) logServerError('ideas_failed', { errorClass: errorClass(error), code: apiError.code });
      sendApiError(response, apiError, version);
    }
  };
}

export default createIdeasHandler();
