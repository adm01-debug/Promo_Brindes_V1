/**
 * Z-251 · CNPJ preenche empresa e setor
 *
 * A pessoa digita o CNPJ no orçamento e recebe razão social, nome fantasia e o
 * setor (descrição do CNAE principal) prontos e editáveis. A consulta é feita
 * no servidor para não expor o visitante a provedores de terceiros e para caber
 * no limite de uso: 20 consultas por visitante por dia (Z-029/Z-239 usam o mesmo
 * limitador de `check_site_rate_limit`).
 *
 * Nada é gravado: o número vai e volta na resposta, o rascunho que guarda o que
 * a pessoa digitou é do navegador (Z-107).
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import { fieldsFromZodError } from './_lib/schemas/zodFields.js';
import type { ContractVersion } from './_lib/contractVersion.js';
import { errorClass, logServerError, logServerWarning } from './_lib/observability.js';
import { createRateLimiter } from './_lib/rateLimit.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';

/** Z-251: 20 consultas por visitante por dia — a pessoa corrige o número sem esbarrar. */
export const CNPJ_DAILY_LIMIT = 20;
/** Tempo máximo da consulta externa; passou disso, a tela segue digitando à mão. */
export const CNPJ_TIMEOUT_MS = 6_000;

export const cnpjRequestSchema = z.object({
  cnpj: z.string().trim(),
});

export interface CnpjCompany {
  /** 14 dígitos, sem máscara. */
  cnpj: string;
  /** `razao_social` do cadastro. */
  company: string;
  /** `nome_fantasia`; vazio quando o cadastro não tem. */
  tradeName: string;
  /** CNAE fiscal principal, formatado (`XX.XX-X-XX`). */
  cnae: string;
  /** Descrição do CNAE principal; é o que o formulário chama de setor. */
  sector: string;
  city: string;
  state: string;
}

/** Valida os dígitos verificadores; CNPJ digitado errado não gasta consulta externa. */
export function isValidCnpj(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(digits)) return false;
  const check = (slice: string): number => {
    let weight = slice.length - 7;
    let sum = 0;
    for (const char of slice) {
      sum += Number(char) * weight;
      weight -= 1;
      if (weight === 1) weight = 9;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(digits.slice(0, 12)) === Number(digits[12]) && check(digits.slice(0, 13)) === Number(digits[13]);
}

/** Máscara de exibição: `00.000.000/0000-00`. */
export function formatCnpj(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

/** Formata o CNAE (pode vir com ou sem pontuação da fonte). */
function formatCnae(raw: string | number | undefined): string {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length !== 7) return String(raw ?? '').trim();
  return `${digits.slice(0, 2)}.${digits.slice(2, 4)}-${digits.slice(4, 5)}-${digits.slice(5)}`;
}

/**
 * Converte a resposta da fonte pública num registro só nosso — o formato da
 * fonte muda (campo vazio, número como texto, `atividade_principal` como lista),
 * e o cliente não deve depender disso.
 */
export function cnpjCompanyFromSource(payload: unknown, digits: string): CnpjCompany | null {
  if (!payload || typeof payload !== 'object') return null;
  const source = payload as Record<string, unknown>;
  const company = String(source.razao_social ?? source.nome ?? '').trim();
  if (!company) return null;
  const principal = Array.isArray(source.atividade_principal) ? source.atividade_principal[0] : undefined;
  const activity = (principal && typeof principal === 'object' ? principal : {}) as Record<string, unknown>;
  return {
    cnpj: digits,
    company: company.slice(0, 150),
    tradeName: String(source.nome_fantasia ?? '').trim().slice(0, 150),
    cnae: formatCnae((activity.code ?? source.cnae_fiscal ?? source.cnae_fiscal_principal) as string | number | undefined),
    sector: String(activity.text ?? source.cnae_fiscal_descricao ?? '').trim().slice(0, 120),
    city: String(source.municipio ?? '').trim().slice(0, 100),
    state: String(source.uf ?? '').trim().slice(0, 2),
  };
}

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

function requireOrigin(request: ApiRequest): void {
  const allowed = allowedSiteOrigins();
  const origin = header(request, 'origin');
  if (allowed.size && !allowed.has(origin)) throw new ApiError('Origem não autorizada.', 403, 'origin_not_allowed');
}

export interface CnpjDeps {
  /** Consulta externa injetável; os testes trocam por um stub. */
  lookup?: (digits: string, signal: AbortSignal) => Promise<unknown>;
  rateLimit?: { check(key: string): Promise<{ allowed: boolean; remaining: number }> } | null;
}

/** Fonte pública do cadastro (mesma do V4). Retorna `null` para CNPJ inexistente. */
async function lookupCnpj(digits: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`cnpj_source_${response.status}`);
  return response.json();
}

export function createCnpjHandler(deps: CnpjDeps = {}) {
  return async function cnpjHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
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
      const parsed = cnpjRequestSchema.safeParse(request.body ?? null);
      if (!parsed.success) {
        throw new ApiError('Confira o CNPJ.', 422, 'validation_failed', fieldsFromZodError(parsed.error, request.body ?? null, 'cnpj'));
      }
      const digits = parsed.data.cnpj.replace(/\D/g, '');
      if (!isValidCnpj(digits)) {
        throw new ApiError('Esse CNPJ não confere; confira os números.', 422, 'validation_failed', [
          { field: 'cnpj', code: 'invalid_format', message: 'Esse CNPJ não confere; confira os números.' },
        ]);
      }
      if (deps.rateLimit !== null) {
        const limiter = deps.rateLimit ?? createRateLimiter(null, 'cnpj', 86_400, CNPJ_DAILY_LIMIT);
        const rate = await limiter.check(visitorKey(request));
        if (!rate.allowed) throw new ApiError('Muitas consultas hoje; preencha à mão ou peça no atendimento.', 429, 'rate_limited');
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CNPJ_TIMEOUT_MS);
      let payload: unknown;
      try {
        payload = await (deps.lookup ?? lookupCnpj)(digits, controller.signal);
      } finally {
        clearTimeout(timer);
      }
      const company = cnpjCompanyFromSource(payload, digits);
      if (!company) {
        logServerWarning('cnpj_not_found', {});
        throw new ApiError('Não encontramos esse CNPJ; preencha empresa e setor à mão.', 404, 'cnpj_not_found');
      }
      response.status(200).json({ company });
    } catch (error) {
      const apiError = error instanceof ApiError
        ? error
        : new ApiError('A consulta de CNPJ não respondeu; preencha empresa e setor à mão e siga.', 503, 'cnpj_unavailable');
      if (apiError.status >= 500) logServerError('cnpj_failed', { errorClass: errorClass(error) });
      sendApiError(response, apiError, version);
    }
  };
}

export default createCnpjHandler();
