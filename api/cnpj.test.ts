import { describe, expect, it, vi } from 'vitest';
import { cnpjCompanyFromSource, createCnpjHandler, formatCnpj, isValidCnpj } from './cnpj.js';
import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';

function mockResponse() {
  const state = { status: 0, body: null as unknown, headers: {} as Record<string, string> };
  const response: ApiResponse = {
    setHeader: (name, value) => { state.headers[name] = value; },
    status: (code) => { state.status = code; return response; },
    json: (body) => { state.body = body; },
  };
  return { state, response };
}

function request(body: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }): ApiRequest {
  return { method: 'POST', headers, body };
}

const CNPJ = '11222333000181';

describe('api/cnpj (Z-251)', () => {
  it('valida dígitos verificadores e rejeita número repetido', () => {
    expect(isValidCnpj(CNPJ)).toBe(true);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11222333000182')).toBe(false);
    expect(isValidCnpj('00000000000000')).toBe(false);
    expect(isValidCnpj('123')).toBe(false);
  });

  it('aplica a máscara progressiva', () => {
    expect(formatCnpj('11')).toBe('11');
    expect(formatCnpj('11222')).toBe('11.222');
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('recusa CNPJ inválido sem chamar a fonte externa', async () => {
    const lookup = vi.fn();
    const handler = createCnpjHandler({ lookup, rateLimit: null });
    const { state, response } = mockResponse();
    await handler(request({ cnpj: '11222333000182' }), response);
    expect(state.status).toBe(422);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('preenche empresa e setor a partir da fonte', async () => {
    const handler = createCnpjHandler({
      rateLimit: null,
      lookup: async () => ({
        razao_social: 'PROMO BRINDES LTDA',
        nome_fantasia: 'Promo',
        atividade_principal: [{ code: '3299099', text: 'Fabricação de produtos diversos' }],
        municipio: 'São Paulo',
        uf: 'SP',
      }),
    });
    const { state, response } = mockResponse();
    await handler(request({ cnpj: CNPJ }), response);
    expect(state.status).toBe(200);
    expect(state.body).toEqual({
      company: {
        cnpj: CNPJ,
        company: 'PROMO BRINDES LTDA',
        tradeName: 'Promo',
        cnae: '32.99-0-99',
        sector: 'Fabricação de produtos diversos',
        city: 'São Paulo',
        state: 'SP',
      },
    });
  });

  it('responde 404 quando o cadastro não existe', async () => {
    const handler = createCnpjHandler({ rateLimit: null, lookup: async () => null });
    const { state, response } = mockResponse();
    await handler(request({ cnpj: CNPJ }), response);
    expect(state.status).toBe(404);
  });

  it('responde 429 acima do limite diário', async () => {
    const lookup = vi.fn();
    const handler = createCnpjHandler({ lookup, rateLimit: { check: async () => ({ allowed: false, remaining: 0 }) } });
    const { state, response } = mockResponse();
    await handler(request({ cnpj: CNPJ }), response);
    expect(state.status).toBe(429);
    expect(lookup).not.toHaveBeenCalled();
  });

  it('exige POST e JSON', async () => {
    const handler = createCnpjHandler({ rateLimit: null });
    const get = mockResponse();
    await handler({ method: 'GET', headers: {} }, get.response);
    expect(get.state.status).toBe(405);
    const text = mockResponse();
    await handler(request({ cnpj: CNPJ }, { 'content-type': 'text/plain' }), text.response);
    expect(text.state.status).toBe(415);
  });

  it('ignora payload sem razão social', () => {
    expect(cnpjCompanyFromSource({}, CNPJ)).toBeNull();
    expect(cnpjCompanyFromSource(null, CNPJ)).toBeNull();
  });
});
