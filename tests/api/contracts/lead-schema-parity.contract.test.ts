import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkLeadShape } from '../../../api/_lib/schemas/lead.js';
import { normalizeLeadPayload, RequestValidationError } from '../../../api/_lib/contracts.js';
import {
  configureLeadEnvironment, contactPayload, FROZEN_NOW, LEAD_ERROR_CASES, mutate, quotePayload, REMOVE,
} from './leadContractHarness.js';

/**
 * E-006/E-007: o schema Zod (`api/_lib/schemas/lead.ts`) e o normalizador de
 * `contracts.ts` precisam concordar sobre a mesma entidade. Se um deles passa e
 * o outro rejeita, o corte do normalizador para o schema deixaria de ser seguro.
 */
const SHAPE_CASES = [
  'contato-ausente', 'nome-vazio', 'nome-numero', 'email-invalido', 'telefone-curto',
  'telefone-ausente-orcamento', 'mensagem-longa', 'canal-desconhecido', 'canal-exige-telefone', 'origem-payload-errada',
  'submitted-at-ausente', 'client-request-id-curto', 'page-url-hostil', 'page-url-javascript',
  'consentimento-recusado', 'consentimento-versao', 'consentimento-ausente', 'itens-vazios',
  'itens-acima-do-teto', 'quantidade-zero', 'quantidade-texto', 'quantidade-abaixo-do-minimo',
  'imagem-http', 'prazo-invalido', 'quantidade-abaixo-do-minimo', 'preferencias-sem-email',
];

function payloadOf(testCase: { kind: 'quote' | 'contact'; changes?: Array<[string, unknown]> }): unknown {
  const payload = testCase.kind === 'quote' ? quotePayload() : contactPayload();
  for (const [path, value] of testCase.changes ?? []) mutate(payload, path, value);
  return payload;
}

function normalizerAccepts(kind: 'quote' | 'contact', body: unknown): boolean {
  try {
    normalizeLeadPayload(kind, body);
    return true;
  } catch (error) {
    if (error instanceof RequestValidationError) return false;
    throw error;
  }
}

describe('paridade entre o schema Zod e o normalizador do fluxo de lead', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('aceita os payloads válidos dos dois formulários', () => {
    expect(checkLeadShape('quote', quotePayload())).toEqual({ ok: true });
    expect(checkLeadShape('contact', contactPayload())).toEqual({ ok: true });
  });

  it.each(['contato-ausente', 'nome-vazio', 'email-invalido', 'telefone-curto', 'consentimento-recusado', 'itens-vazios', 'quantidade-texto'])(
    'schema aceita o que o normalizador aceita em %s',
    (name) => {
      const testCase = LEAD_ERROR_CASES.find((item) => item.name === name)!;
      const body = payloadOf(testCase);
      expect(checkLeadShape(testCase.kind, body).ok).toBe(normalizerAccepts(testCase.kind, body));
    },
  );

  it.each(SHAPE_CASES)('schema rejeita o que o normalizador rejeita em %s', (name) => {
    const testCase = LEAD_ERROR_CASES.find((item) => item.name === name)!;
    const body = payloadOf(testCase);
    expect(normalizerAccepts(testCase.kind, body)).toBe(false);
    expect(checkLeadShape(testCase.kind, body).ok).toBe(false);
  });

  it('nomeia o primeiro campo inválido no caminho do payload', () => {
    const payload = quotePayload() as Record<string, unknown>;
    mutate(payload, 'contact.email', 'ana@');
    const shape = checkLeadShape('quote', payload);
    expect(shape.ok).toBe(false);
    if (!shape.ok) expect(shape.field).toBe('contact.email');
  });

  it('LEAD_SCHEMA_STRICT=1 recusa pelo schema o payload que o normalizador aceitaria', () => {
    vi.stubEnv('LEAD_SCHEMA_STRICT', '1');
    const payload = mutate(quotePayload(), 'items[0].colorHex', '###');
    expect(normalizerAccepts('quote', payload)).toBe(false);
    const shape = checkLeadShape('quote', payload);
    expect(shape.ok).toBe(false);
    if (!shape.ok) expect(shape.field).toBe('items.0.colorHex');

    const valid = mutate(quotePayload(), 'contact.notes', REMOVE);
    expect(checkLeadShape('quote', valid)).toEqual({ ok: true });
    expect(normalizerAccepts('quote', valid)).toBe(true);
  });
});
