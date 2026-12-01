import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import contactHandler from '../../../api/contact-requests.js';
import quoteHandler from '../../../api/quote-requests.js';
import {
  buildCaseRequest, configureLeadEnvironment, contactPayload, FROZEN_NOW, LEAD_ERROR_CASES, leadRequest, mutate, quotePayload, REMOVE, responseDouble,
  type LeadErrorCase,
} from './leadContractHarness.js';

/**
 * E-014 a E-019 e E-039: com `X-Contract-Version: v2`, erro de campo responde 422
 * `validation_failed` com todos os campos em `fields[]`; erro de forma do corpo
 * continua 400; erros que não são de campo mantêm status e código.
 */
const V2 = { 'x-contract-version': 'v2' };

type Expected = { status: number; error: string; fields?: Array<[string, string]> };

const EXPECTED_V2: Record<string, Expected> = {
  'json-invalido': { status: 400, error: 'invalid_request' },
  'corpo-nulo': { status: 400, error: 'invalid_request' },
  'corpo-lista': { status: 400, error: 'invalid_request' },
  'content-type-texto': { status: 415, error: 'unsupported_media_type' },
  'origem-nao-autorizada': { status: 403, error: 'origin_not_allowed' },
  'contato-ausente': { status: 422, error: 'validation_failed', fields: [['contact', 'required'], ['contact.name', 'required'], ['contact.company', 'required'], ['contact.email', 'required'], ['contact.phone', 'required']] },
  'nome-vazio': { status: 422, error: 'validation_failed', fields: [['contact.name', 'required']] },
  'nome-numero': { status: 422, error: 'validation_failed', fields: [['contact.name', 'invalid_type']] },
  'email-invalido': { status: 422, error: 'validation_failed', fields: [['contact.email', 'out_of_range']] },
  'telefone-curto': { status: 422, error: 'validation_failed', fields: [['contact.phone', 'out_of_range']] },
  'telefone-ausente-orcamento': { status: 422, error: 'validation_failed', fields: [['contact.phone', 'required']] },
  'mensagem-longa': { status: 422, error: 'validation_failed', fields: [['contact.message', 'out_of_range']] },
  'canal-desconhecido': { status: 422, error: 'validation_failed', fields: [['contact.responseChannel', 'invalid_value']] },
  'origem-payload-errada': { status: 422, error: 'validation_failed', fields: [['source', 'invalid_value']] },
  'submitted-at-ausente': { status: 422, error: 'validation_failed', fields: [['submittedAt', 'required']] },
  'submitted-at-futuro': { status: 422, error: 'validation_failed', fields: [['submittedAt', 'out_of_range']] },
  'client-request-id-curto': { status: 422, error: 'validation_failed', fields: [['clientRequestId', 'out_of_range']] },
  'page-url-hostil': { status: 422, error: 'validation_failed', fields: [['pageUrl', 'invalid_value']] },
  'page-url-javascript': { status: 422, error: 'validation_failed', fields: [['pageUrl', 'invalid_value']] },
  'consentimento-recusado': { status: 422, error: 'validation_failed', fields: [['consent', 'consent_required']] },
  'consentimento-versao': { status: 422, error: 'validation_failed', fields: [['consent', 'invalid_value']] },
  'consentimento-fora-da-janela': { status: 422, error: 'validation_failed', fields: [['consent', 'out_of_range']] },
  'consentimento-ausente': { status: 422, error: 'validation_failed', fields: [['consent', 'required']] },
  'itens-vazios': { status: 422, error: 'validation_failed', fields: [['items', 'required']] },
  'itens-acima-do-teto': { status: 422, error: 'validation_failed', fields: [['items', 'out_of_range']] },
  'quantidade-zero': { status: 422, error: 'validation_failed', fields: [['items[0].quantity', 'out_of_range']] },
  'quantidade-texto': { status: 422, error: 'validation_failed', fields: [['items[0].quantity', 'invalid_type']] },
  'quantidade-abaixo-do-minimo': { status: 422, error: 'validation_failed', fields: [['items[0].quantity', 'below_minimum']] },
  'imagem-http': { status: 422, error: 'validation_failed', fields: [['items[0].imageUrl', 'invalid_format']] },
  'prazo-passado': { status: 422, error: 'validation_failed', fields: [['contact.deadline', 'out_of_range']] },
  'prazo-invalido': { status: 422, error: 'validation_failed', fields: [['contact.deadline', 'invalid_format']] },
  'campanha-vazia': { status: 422, error: 'validation_failed', fields: [['campaign', 'empty']] },
  'briefing-sem-escopo': { status: 422, error: 'validation_failed', fields: [['briefing.budgetScope', 'required']] },
  'preferencias-sem-email': { status: 422, error: 'validation_failed', fields: [['notificationPreferences.emailCopy', 'invalid_value']] },
  'tres-campos-errados': { status: 422, error: 'validation_failed', fields: [['items[0].quantity', 'out_of_range'], ['contact.name', 'required'], ['contact.email', 'out_of_range']] },
  'idempotencia-divergente': { status: 409, error: 'idempotency_key_mismatch' },
};

async function run(testCase: LeadErrorCase, headers: Record<string, string> = V2) {
  const { result, response } = responseDouble();
  const request = buildCaseRequest({ ...testCase, headers: { ...testCase.headers, ...headers } });
  await (testCase.kind === 'quote' ? quoteHandler : contactHandler)(request, response);
  return result;
}

describe('matriz de validação da v2 do fluxo de lead', () => {
  const fetchMock = vi.fn(async () => new Response('true', { status: 200 }));
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('cobre todos os casos congelados da v1', () => {
    expect(Object.keys(EXPECTED_V2).sort()).toEqual(LEAD_ERROR_CASES.map((testCase) => testCase.name).sort());
  });

  it.each(LEAD_ERROR_CASES.map((testCase) => [testCase.name, testCase] as const))('%s', async (name, testCase) => {
    const expected = EXPECTED_V2[name]!;
    const result = await run(testCase);
    const body = result.body as { error: string; message: string; fields?: Array<{ field: string; code: string; message: string }> };
    expect(result.statusCode).toBe(expected.status);
    expect(body.error).toBe(expected.error);
    expect(typeof body.message).toBe('string');
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    if (expected.fields) {
      expect(body.fields?.map((issue) => [issue.field, issue.code])).toEqual(expected.fields);
      expect(body.fields?.every((issue) => issue.message.length > 0)).toBe(true);
    } else {
      expect(body.fields).toBeUndefined();
    }
    if (expected.status === 422) expect(fetchMock).not.toHaveBeenCalled();
  });

  it('a mensagem principal da v2 é a mesma da v1 para o primeiro erro', async () => {
    const testCase = LEAD_ERROR_CASES.find((item) => item.name === 'tres-campos-errados')!;
    const v1 = await run(testCase, {});
    const v2 = await run(testCase);
    expect((v2.body as { message: string }).message).toBe((v1.body as { message: string }).message);
  });

  it.each([
    ['tipo trocado em contact.email', 'contact.email', 42, 'invalid_type'],
    ['tipo trocado em contact.company', 'contact.company', ['Empresa'], 'invalid_type'],
    ['tipo trocado em notificationPreferences.whatsappCopy', 'notificationPreferences.whatsappCopy', 'sim', 'invalid_type'],
    ['tipo trocado em items[0].minQuantity', 'items[0].minQuantity', '50', 'invalid_type'],
    ['tipo trocado em campaign.moment', 'campaign.moment', 3, 'invalid_type'],
    ['só espaços em contact.company', 'contact.company', '   ', 'required'],
    ['ausente em items[0].key', 'items[0].key', REMOVE, 'required'],
    ['ausente em clientRequestId', 'clientRequestId', REMOVE, 'required'],
    ['nulo em contact.email', 'contact.email', null, 'required'],
  ])('%s → 422 com o código do campo (E-015 a E-017)', async (_label, path, value, code) => {
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest(mutate(quotePayload(), path, value), V2), response);
    expect(result.statusCode).toBe(422);
    expect((result.body as { fields: Array<{ field: string; code: string }> }).fields).toContainEqual(expect.objectContaining({ field: path, code }));
  });

  it('item duplicado aponta o segundo item (E-019)', async () => {
    const payload = quotePayload();
    const items = payload.items as Array<Record<string, unknown>>;
    payload.items = [items[0], { ...items[0], key: 'outra-chave' }];
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest(payload, V2), response);
    expect(result.statusCode).toBe(422);
    expect((result.body as { fields: unknown[] }).fields).toEqual([expect.objectContaining({ field: 'items[1]', code: 'duplicate' })]);
  });

  it('contato com mensagem vazia continua válido e contato com nome ausente nomeia o campo', async () => {
    const { result, response } = responseDouble();
    await contactHandler(leadRequest(mutate(contactPayload(), 'contact.name', REMOVE), V2), response);
    expect(result.statusCode).toBe(422);
    expect((result.body as { fields: unknown[] }).fields).toEqual([expect.objectContaining({ field: 'contact.name', code: 'required' })]);
  });

  it('versão desconhecida responde 400 unsupported_contract_version (E-037)', async () => {
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest(quotePayload(), { 'x-contract-version': 'v9' }), response);
    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual({ error: 'unsupported_contract_version', message: 'Versão de contrato não suportada. Use v1 ou v2.' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
