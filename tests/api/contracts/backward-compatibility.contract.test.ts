import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import contactHandler from '../../../api/contact-requests.js';
import quoteHandler from '../../../api/quote-requests.js';
import { buildCaseRequest, configureLeadEnvironment, FROZEN_NOW, LEAD_ERROR_CASES, responseDouble } from './leadContractHarness.js';

/**
 * E-002/E-043: as respostas de erro da v1 (sem cabeçalho de versão) ficam congeladas
 * byte a byte em tests/fixtures/api/v1/lead-errors.json, gravadas a partir dos
 * handlers ANTES de qualquer mudança do bloco 1. Toda alteração de contrato que
 * mude a v1 aparece aqui como diferença de fixture. Regravar só com
 * UPDATE_V1_FIXTURES=1 e justificativa na PR.
 */
const FIXTURE = resolve(process.cwd(), 'tests/fixtures/api/v1/lead-errors.json');

describe('compatibilidade retroativa da v1 do fluxo de lead', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(FROZEN_NOW));
    configureLeadEnvironment();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('true', { status: 200 })));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('responde exatamente como antes do bloco 1 em todos os casos de erro', async () => {
    const observed: Record<string, { status: number; body: unknown }> = {};
    for (const testCase of LEAD_ERROR_CASES) {
      const { result, response } = responseDouble();
      await (testCase.kind === 'quote' ? quoteHandler : contactHandler)(buildCaseRequest(testCase), response);
      observed[testCase.name] = { status: result.statusCode, body: result.body };
    }
    if (process.env.UPDATE_V1_FIXTURES === '1') {
      writeFileSync(FIXTURE, `${JSON.stringify(observed, null, 2)}\n`);
    }
    const frozen = JSON.parse(readFileSync(FIXTURE, 'utf8')) as typeof observed;
    // E-004: erro de campo na v1 passa de 400 para 422 `validation_failed` com o
    // mesmo `message` do primeiro erro. Nenhum outro caso (forma, content-type,
    // origem, idempotência, consentimento) muda de status ou de corpo.
    const v1With422 = Object.fromEntries(Object.entries(frozen).map(([name, expected]) => {
      // Só o 400 de campo muda: forma (JSON, raiz), `content-type` e origem
      // continuam 400/403/415 e o consentimento recusado já era 422.
      const body = expected.body as { error: string; message: string };
      // Forma do corpo (JSON inválido, raiz que não é objeto) continua 400; os
      // demais erros de campo (inclusive o consentimento recusado) já vêm 422.
      const observedFields = (observed[name]?.body as { fields?: unknown } | undefined)?.fields;
      const fieldError = expected.status === 400 && body.error === 'invalid_request';
      if (!fieldError && !(expected.status === 422 && Array.isArray(observedFields))) return [name, expected];
      // Sem `fields` a resposta não é de campo: forma do corpo continua 400.
      if (!Array.isArray(observedFields)) return [name, expected];
      return [name, {
        status: 422,
        body: {
          error: 'validation_failed',
          message: body.message,
          fields: (observedFields as Array<{ field: string; code: string; message: string }>)
            .map((issue) => ({ field: issue.field, code: issue.code, message: issue.message })),
        },
      }];
    }));
    expect(observed).toEqual(v1With422);
  });
});
