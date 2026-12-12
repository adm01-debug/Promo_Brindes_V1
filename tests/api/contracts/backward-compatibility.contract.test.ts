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
/**
 * E-043: respostas de erro de campo (422 `validation_failed` com `fields`) ficam
 * congeladas numa fixture própria. A comparação é sempre contra o corpo gravado —
 * nunca contra o observado — para que mexer em `fields` apareça como diferença.
 */
const FIELDS_FIXTURE = resolve(process.cwd(), 'tests/fixtures/api/v1/lead-error-fields.json');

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
    const isFieldResponse = (value: { status: number; body: unknown }) =>
      Array.isArray((value.body as { fields?: unknown } | undefined)?.fields);

    if (process.env.UPDATE_V1_FIXTURES === '1') {
      const fieldOnly = Object.fromEntries(Object.entries(observed).filter(([, value]) => isFieldResponse(value)));
      writeFileSync(FIELDS_FIXTURE, `${JSON.stringify(fieldOnly, null, 2)}\n`);
    }

    const frozen = JSON.parse(readFileSync(FIXTURE, 'utf8')) as typeof observed;
    const fieldsFrozen = JSON.parse(readFileSync(FIELDS_FIXTURE, 'utf8')) as typeof observed;

    // Casos de campo: 422 `validation_failed` com `fields` completo (E-004), congelado
    // byte a byte contra o corpo gravado — não contra o observado.
    const fieldNames = new Set(Object.keys(fieldsFrozen));
    const observedFields = Object.fromEntries(Object.entries(observed).filter(([name]) => fieldNames.has(name)));
    expect(observedFields).toEqual(fieldsFrozen);

    // Nenhum outro caso (forma, content-type, origem, idempotência, consentimento
    // recusado) muda de status ou de corpo em relação ao bloco 1.
    const observedPlain = Object.fromEntries(Object.entries(observed).filter(([name]) => !fieldNames.has(name)));
    const frozenPlain = Object.fromEntries(Object.entries(frozen).filter(([name]) => !fieldNames.has(name)));
    expect(observedPlain).toEqual(frozenPlain);

    // Cobertura: a soma das duas fixtures tem exatamente os casos que o harness gera.
    expect(Object.keys(observed).sort()).toEqual([...Object.keys(frozenPlain), ...Object.keys(fieldsFrozen)].sort());
  });
});
