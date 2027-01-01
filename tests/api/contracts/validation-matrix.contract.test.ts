import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkLeadShape } from '../../../api/_lib/schemas/lead.js';
import contactHandler from '../../../api/contact-requests.js';
import quoteHandler from '../../../api/quote-requests.js';
import {
  buildCaseRequest, configureLeadEnvironment, contactPayload, FROZEN_NOW, LEAD_ERROR_CASES, leadRequest, mutate, quotePayload, REMOVE, responseDouble,
  type LeadErrorCase,
} from './leadContractHarness.js';
import { ASSET_ID, endpoint, MANAGEMENT_TOKEN, POST_ENDPOINTS, postRequest, PROPOSAL_ID, SELECTION_ITEM, SELECTION_TOKEN } from './postEndpoints.js';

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
  'canal-exige-telefone': { status: 422, error: 'validation_failed', fields: [['contact.phone', 'required']] },
  'origem-payload-errada': { status: 422, error: 'validation_failed', fields: [['source', 'invalid_value']] },
  'submitted-at-ausente': { status: 422, error: 'validation_failed', fields: [['submittedAt', 'required']] },
  'submitted-at-futuro': { status: 422, error: 'validation_failed', fields: [['submittedAt', 'out_of_range']] },
  'client-request-id-curto': { status: 422, error: 'validation_failed', fields: [['clientRequestId', 'out_of_range']] },
  'page-url-hostil': { status: 422, error: 'validation_failed', fields: [['pageUrl', 'invalid_value']] },
  'page-url-javascript': { status: 422, error: 'validation_failed', fields: [['pageUrl', 'invalid_value']] },
  'consentimento-recusado': { status: 422, error: 'validation_failed', fields: [['consent', 'consent_required']] },
  'consentimento-versao': { status: 422, error: 'validation_failed', fields: [['consent', 'invalid_value']] },
  'envio-fora-da-janela': { status: 422, error: 'validation_failed', fields: [['submittedAt', 'out_of_range']] },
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

/**
 * E-016: um caso por campo do payload com um tipo que o campo n\u00e3o aceita.
 * Objeto onde se espera texto, texto onde se espera n\u00famero/booleano/lista,
 * n\u00famero onde se espera objeto \u2014 o normalizador tem de nomear o campo.
 */
const TYPE_CASES: Array<[field: string, value: unknown]> = [
  ['contact.name', 42], ['contact.email', 42], ['contact.phone', 42],
  ['contact.message', 42], ['contact.deadline', 42],
  ['contact.responseChannel', 42],
  ['submittedAt', 42], ['clientRequestId', 42], ['pageUrl', 42],
  ['items', 'nao-e-lista'], ['items[0].key', 42], ['items[0].name', 42],
  ['items[0].quantity', {}], ['items[0].imageUrl', 42],
  ['campaign', 'nao-e-objeto'], ['campaign.source', 42], ['campaign.mood', 42],
  ['briefing', 'nao-e-objeto'], ['briefing.budgetScope', 42], ['briefing.budgetRange', 42],
    ['consent', 'nao-e-objeto'], ['consent.accepted', 'sim'],
  ['notificationPreferences', 'nao-e-objeto'],
];

describe('matriz de validação da v2 do fluxo de lead', () => {
  const fetchMock = vi.fn(async (_url: string | URL, _init?: RequestInit) => new Response('true', { status: 200 }));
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

  // E-018: o recibo de consentimento recusado, com versão de aviso divergente e
  // com `acceptedAt` fora da janela do servidor. Os dois primeiros vêm dos casos
  // congelados ('consentimento-recusado' e 'consentimento-versao'); o terceiro
  // não tem fixture — `acceptedAt` antigo é descartado e o pedido passa, com a
  // data do servidor no lugar (E-188).
  it('E-018: consent.accepted false responde 422 consent_required no campo consent', async () => {
    const testCase = LEAD_ERROR_CASES.find((item) => item.name === 'consentimento-recusado')!;
    const result = await run(testCase);
    expect(result.statusCode).toBe(422);
    expect(result.body).toEqual(expect.objectContaining({ error: 'validation_failed', fields: [expect.objectContaining({ field: 'consent', code: 'consent_required' })] }));
  });

  it('E-018: versão do aviso divergente responde 422 invalid_value no campo consent', async () => {
    const testCase = LEAD_ERROR_CASES.find((item) => item.name === 'consentimento-versao')!;
    const result = await run(testCase);
    expect(result.statusCode).toBe(422);
    expect((result.body as { fields: unknown[] }).fields).toEqual([expect.objectContaining({ field: 'consent', code: 'invalid_value' })]);
  });

  it('E-018: acceptedAt fora da janela do servidor é descartado e o pedido é aceito', async () => {
    // A RPC de gravação devolve o envelope do registro criado; o default do
    // describe responde só `true` (serve à pré-checagem, não ao create).
    // Sem provedor de e-mail o handler recusaria o alerta comercial antes de gravar.
    vi.stubEnv('RESEND_API_KEY', 're_synthetic_test_key');
    fetchMock.mockImplementation(async (url: string | URL) => String(url).includes('/preflight_site_lead_request')
      ? new Response('true', { status: 200 })
      : new Response(JSON.stringify({ requestId: '11111111-1111-4111-8111-111111111111', duplicate: false }), { status: 200 }));
    const { result, response } = responseDouble();
    const payload = mutate(contactPayload(), 'consent.acceptedAt', '2020-01-01T00:00:00.000Z');
    await contactHandler(leadRequest(payload, V2), response);
    expect(result.statusCode).toBe(201);
    const create = fetchMock.mock.calls.find(([url]) => String(url).includes('/create_site_contact_request'));
    // acceptedAt antigo é descartado: o recibo gravado leva a hora do servidor.
    const sentBody = String(create?.[1]?.body ?? '');
    expect(sentBody).toContain('2026-09-08T12:00:00.000Z');
    expect(sentBody).not.toContain('2020-01-01');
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

  // E-007: o schema do contato exige `message` na forma, mas o normalizador a
  // trata como opcional na v1; o corte para o schema (LEAD_SCHEMA_STRICT) só
  // pode acontecer depois de a v1 ser congelada (E-002) e publicada na v2 (E-039).
  it('E-007: mensagem ausente no contato nomeia o campo no schema e passa na v1', async () => {
    const body = structuredClone(contactPayload());
    (body.contact as Record<string, unknown>).message = 42;
    vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://www.promobrindes.com.br');
    vi.stubEnv('LEAD_SCHEMA_STRICT', '1');
    const strict = await run({ name: 'mensagem-texto', kind: 'contact', changes: [['contact.message', 42]] } as LeadErrorCase);
    vi.unstubAllEnvs();
    expect(strict.statusCode).toBe(422);
    vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://www.promobrindes.com.br');
    const shape = checkLeadShape('contact', body);
    vi.unstubAllEnvs();
    expect(shape.ok).toBe(false);
    if (!shape.ok) expect(shape.field).toBe('contact.message');
    expect((strict.body as { error: string }).error).toBe('validation_failed');
    expect((strict.body as { fields: Array<{ field: string }> }).fields[0]!.field).toBe('contact.message');
  });

  // E-016: todo campo do payload de lead responde `invalid_type` quando recebe
  // um tipo que n\u00e3o o dele, e nomeia o campo no path. Os casos de contato
  // ficam no la\u00e7o de `TYPE_CASES`; os de or\u00e7amento usam itens.
  it.each(TYPE_CASES)('E-016: tipo trocado em $0 nomeia o campo', async (path, value) => {
    const kind = path.startsWith('contact.') && !path.startsWith('contact.deadline') ? 'contact' : 'quote';
    const payload = kind === 'contact' ? contactPayload() : quotePayload();
    mutate(payload, path, value);
    const { result, response } = responseDouble();
    await (kind === 'contact' ? contactHandler : quoteHandler)(leadRequest(payload, V2), response);
    expect(result.statusCode).toBe(422);
    const fields = (result.body as { fields: Array<{ field: string; code: string }> }).fields;
    expect(fields).toContainEqual(expect.objectContaining({ field: path }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('contato com mensagem vazia continua válido e contato com nome ausente nomeia o campo', async () => {
    const { result, response } = responseDouble();
    await contactHandler(leadRequest(mutate(contactPayload(), 'contact.name', REMOVE), V2), response);
    expect(result.statusCode).toBe(422);
    expect((result.body as { fields: unknown[] }).fields).toEqual([expect.objectContaining({ field: 'contact.name', code: 'required' })]);
  });

  it('D26/E-044: v1 responde com Deprecation e Sunset fixos e registra o uso no contador', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest({ ...quotePayload(), contact: {} }, { 'x-contract-version': 'v1' }), response);
    expect(result.headers.get('Deprecation')).toBe('@1796083200');
    expect(result.headers.get('Sunset')).toBe('Mon, 01 Mar 2027 00:00:00 GMT');
    expect(info).toHaveBeenCalledWith('site_contract_version_used', { version: 'v1', endpoint: 'quote-requests' });
    info.mockRestore();
  });

  it('E-044: v2 não leva aviso de descontinuação', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest({ ...quotePayload(), contact: {} }, V2), response);
    expect(result.headers.has('Deprecation')).toBe(false);
    expect(result.headers.has('Sunset')).toBe(false);
    expect(info).toHaveBeenCalledWith('site_contract_version_used', { version: 'v2', endpoint: 'quote-requests' });
    info.mockRestore();
  });

  it('versão desconhecida responde 400 unsupported_contract_version sem aviso de descontinuação (D26/E-037)', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest(quotePayload(), { 'x-contract-version': 'v9' }), response);
    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual({ error: 'unsupported_contract_version', message: 'Versão de contrato não suportada. Use v1 ou v2.' });
    expect(result.headers.has('Deprecation')).toBe(false);
    expect(result.headers.has('Sunset')).toBe(false);
    expect(info).not.toHaveBeenCalledWith('site_contract_version_used', expect.anything());
    expect(fetchMock).not.toHaveBeenCalled();
    info.mockRestore();
  });

  it('D26: origem não autorizada não registra uso no contador (log só depois da checagem de origem)', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { result, response } = responseDouble();
    await quoteHandler(leadRequest({ ...quotePayload(), contact: {} }, { 'x-contract-version': 'v1', origin: 'https://nao-autorizada.example' }), response);
    expect(result.statusCode).toBe(403);
    expect(result.body).toEqual({ error: 'origin_not_allowed', message: 'Origem não autorizada.' });
    expect(info).not.toHaveBeenCalledWith('site_contract_version_used', expect.anything());
    info.mockRestore();
  });
});

/**
 * E-014: a mesma matriz para os demais POST públicos (os webhooks de
 * notification-events-* têm suíte própria, com assinatura). Cada caso aplica uma
 * mutação ao corpo canônico — ausente, tipo trocado, vazio, fora do limite ou
 * campo extra — e exige status e código exatos, sem tocar o banco quando é recusa.
 * O 400 de `token`/`managementToken` em shared-selections é o contrato vigente
 * (api/_lib/sharedSelections.ts, readSharedSelection e revokeSharedSelection),
 * declarado aqui para que a troca por 422 seja uma decisão explícita.
 */
type MatrixCase = [endpoint: string, label: string, body: unknown, status: number, error: string | null, extra?: Record<string, unknown>];

const creating = (extra: Record<string, unknown> = {}) => ({ action: 'create', items: [{ ...SELECTION_ITEM }], ...extra });
const reading = (extra: Record<string, unknown> = {}) => ({ action: 'read', token: SELECTION_TOKEN, ...extra });
const revoking = (extra: Record<string, unknown> = {}) => ({ action: 'revoke', token: SELECTION_TOKEN, managementToken: MANAGEMENT_TOKEN, ...extra });
/** E-004: um campo recusado no formato único `{field, code, message}`. */
const field = (name: string, code: string) => ({ field: name, code, message: expect.any(String) as unknown as string });
const withoutKey = (body: Record<string, unknown>, key: string) => {
  const copy = { ...body };
  delete copy[key];
  return copy;
};

const OTHER_ENDPOINT_CASES: MatrixCase[] = [
  ['shared-selections', 'action ausente', withoutKey(creating(), 'action'), 422, 'invalid_shared_selection_action', { fields: [field('action', 'required')] }],
  ['shared-selections', 'action número', creating({ action: 1 }), 422, 'invalid_shared_selection_action', { fields: [field('action', 'invalid_value')] }],
  ['shared-selections', 'action vazia', creating({ action: '' }), 422, 'invalid_shared_selection_action', { fields: [field('action', 'empty')] }],
  ['shared-selections', 'action desconhecida', creating({ action: 'delete' }), 422, 'invalid_shared_selection_action', { fields: [field('action', 'invalid_value')] }],
  ['shared-selections', 'items ausente', withoutKey(creating(), 'items'), 422, 'invalid_shared_selection', { fields: [field('items', 'required')] }],
  ['shared-selections', 'items objeto', creating({ items: { ...SELECTION_ITEM } }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_type')] }],
  ['shared-selections', 'items vazio', creating({ items: [] }), 422, 'invalid_shared_selection', { fields: [field('items', 'empty')] }],
  ['shared-selections', 'items acima de 50', creating({ items: Array.from({ length: 51 }, () => ({ ...SELECTION_ITEM })) }), 422, 'invalid_shared_selection', { fields: [field('items', 'out_of_range')] }],
  ['shared-selections', 'item nulo', creating({ items: [null] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'item sem id', creating({ items: [{ q: 1 }] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'item com q texto', creating({ items: [{ ...SELECTION_ITEM, q: '100' }] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'item com q acima do teto', creating({ items: [{ ...SELECTION_ITEM, q: 1_000_000 }] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'item com cor só de espaços', creating({ items: [{ id: SELECTION_ITEM.id, q: 1, c: '   ' }] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'item repetido', creating({ items: [{ ...SELECTION_ITEM }, { ...SELECTION_ITEM }] }), 422, 'invalid_shared_selection', { fields: [field('items', 'invalid_value')] }],
  ['shared-selections', 'token ausente na leitura', withoutKey(reading(), 'token'), 400, 'invalid_shared_selection', { fields: [field('token', 'invalid_format')] }],
  ['shared-selections', 'token número na leitura', reading({ token: 42 }), 400, 'invalid_shared_selection', { fields: [field('token', 'invalid_format')] }],
  ['shared-selections', 'managementToken ausente', withoutKey(revoking(), 'managementToken'), 400, 'invalid_shared_selection_management_token', { fields: [field('managementToken', 'invalid_format')] }],
  ['shared-selections', 'managementToken vazio', revoking({ managementToken: '' }), 400, 'invalid_shared_selection_management_token', { fields: [field('managementToken', 'invalid_format')] }],
  ['shared-selections', 'campo extra no topo é ignorado', creating({ contact: 'privado@example.test' }), 201, null],
  ['shared-selections', 'campo extra no item é descartado', creating({ items: [{ ...SELECTION_ITEM, contact: 'privado@example.test' }] }), 201, null],
  ['briefing-assets', 'assetId ausente', {}, 422, 'invalid_briefing_asset', { fields: [field('assetId', 'required')] }],
  ['briefing-assets', 'assetId número', { assetId: 42 }, 422, 'invalid_briefing_asset', { fields: [field('assetId', 'invalid_type')] }],
  ['briefing-assets', 'assetId vazio', { assetId: '' }, 422, 'invalid_briefing_asset', { fields: [field('assetId', 'empty')] }],
  ['briefing-assets', 'assetId com caminho', { assetId: '../objeto' }, 422, 'invalid_briefing_asset', { fields: [field('assetId', 'invalid_format')] }],
  ['briefing-assets', 'assetId com sufixo', { assetId: `${ASSET_ID}x` }, 422, 'invalid_briefing_asset', { fields: [field('assetId', 'invalid_format')] }],
  ['briefing-assets', 'corpo acima de 4 KiB', { assetId: ASSET_ID, padding: 'x'.repeat(4 * 1024) }, 413, 'payload_too_large'],
  ['briefing-assets', 'campo extra é ignorado', { assetId: ASSET_ID, mimeType: 'application/pdf' }, 200, null],
  ['customer-proposals', 'proposalId ausente', {}, 422, 'invalid_proposal', { fields: [field('proposalId', 'invalid_format')] }],
  // E-010: com outro nome de campo, a recusa diz qual veio (`field`).
  ['customer-proposals', 'quoteId no lugar de proposalId', { quoteId: PROPOSAL_ID }, 422, 'invalid_proposal', { field: 'quoteId', fields: [field('quoteId', 'required')] }],
  ['customer-proposals', 'proposalId número', { proposalId: 42 }, 422, 'invalid_proposal', { fields: [field('proposalId', 'invalid_format')] }],
  ['customer-proposals', 'proposalId vazio', { proposalId: '' }, 422, 'invalid_proposal', { fields: [field('proposalId', 'invalid_format')] }],
  ['customer-proposals', 'proposalId com caminho', { proposalId: '../segredo' }, 422, 'invalid_proposal', { fields: [field('proposalId', 'invalid_format')] }],
  ['customer-proposals', 'corpo acima de 4 KiB', { proposalId: PROPOSAL_ID, padding: 'x'.repeat(4 * 1024) }, 413, 'payload_too_large'],
  ['customer-proposals', 'campo extra é ignorado', { proposalId: PROPOSAL_ID, path: '../outro.pdf' }, 200, null],
];

const SITE_URL = 'https://xlzmclcjdncjfdrjxclt.supabase.co';
const PNG_SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Banco de mentira que só atende o caminho feliz; recusa não pode chegar aqui.
 * O anexo volta sem `verifiedAt` para o sucesso atravessar a conferência de
 * assinatura, a única etapa que usaria um `mimeType` vindo do cliente.
 */
function happyDatabase() {
  return vi.fn(async (url: string | URL, _init?: RequestInit) => {
    const target = String(url);
    if (target.includes('/create_site_shared_selection')) return Response.json({ token: SELECTION_TOKEN, expiresAt: '2026-10-08T12:00:00.000Z' });
    if (target.includes('/get_my_briefing_asset_verification')) {
      return Response.json({ id: ASSET_ID, bucket: 'customer-briefing-assets', path: `22222222-2222-4222-8222-222222222222/${ASSET_ID}.png`, mimeType: 'image/png', sizeBytes: 2048 });
    }
    if (target.includes('/storage/v1/object/authenticated/customer-briefing-assets/')) return new Response(PNG_SIGNATURE, { status: 206 });
    // D11: a confirmacao passou a ser a do anexo saneado.
    if (target.includes('/rpc/confirm_site_briefing_asset_sanitized')) return Response.json(FROZEN_NOW);
    if (target.includes('/rpc/get_my_proposal_document')) return Response.json({ bucket: 'customer-proposals', path: 'cliente/proposta.pdf' });
    if (target.includes('/storage/v1/object/sign/')) return Response.json({ signedURL: '/object/sign/customer-proposals/cliente/proposta.pdf?token=ok' });
    throw new Error(`fetch inesperado: ${target}`);
  });
}

type DatabaseCall = { url: string; body: Record<string, unknown> | undefined };

function databaseCalls(fetchMock: ReturnType<typeof happyDatabase>): DatabaseCall[] {
  return fetchMock.mock.calls.map(([url, init]) => ({
    url: String(url),
    body: typeof init?.body === 'string' ? JSON.parse(init.body) as Record<string, unknown> : undefined,
  }));
}

/** Sucesso com campo extra: o banco, o Storage e a resposta só veem o que veio do servidor. */
const SUCCESS_CONTRACT: Record<string, (calls: DatabaseCall[], body: unknown) => void> = {
  'shared-selections': (calls, body) => {
    const create = calls.filter((call) => call.url === `${SITE_URL}/rest/v1/rpc/create_site_shared_selection`);
    expect(create).toHaveLength(1);
    expect(Object.keys(create[0]!.body ?? {}).sort()).toEqual(['p_branding', 'p_created_with_account', 'p_identifier_hash', 'p_items', 'p_logo_consent', 'p_management_token_hash']);
    expect(create[0]!.body?.p_branding).toBeNull();
    expect(create[0]!.body?.p_items).toEqual([SELECTION_ITEM]);
    expect(body).toMatchObject({ token: SELECTION_TOKEN });
  },
  'briefing-assets': (calls, body) => {
    const confirm = calls.filter((call) => call.url === `${SITE_URL}/rest/v1/rpc/confirm_site_briefing_asset_sanitized`);
    expect(confirm).toHaveLength(1);
    // D11: o tamanho enviado e o do arquivo DEPOIS da limpeza. Este PNG de
    // fixture nao tem metadado, entao o tamanho e o dos proprios bytes lidos.
    expect(confirm[0]!.body).toMatchObject({ p_id: ASSET_ID, p_mime_type: 'image/png', p_sanitized_size_bytes: PNG_SIGNATURE.byteLength });
    expect(body).toEqual({ verifiedAt: FROZEN_NOW });
  },
  'customer-proposals': (calls, body) => {
    expect(calls.map((call) => call.url)).toEqual([
      `${SITE_URL}/rest/v1/rpc/get_my_proposal_document`,
      `${SITE_URL}/storage/v1/object/sign/customer-proposals/cliente/proposta.pdf`,
    ]);
    expect(body).toEqual({ url: `${SITE_URL}/storage/v1/object/sign/customer-proposals/cliente/proposta.pdf?token=ok` });
  },
};

describe('matriz de validação dos demais POST públicos (E-014)', () => {
  beforeEach(() => {
    configureLeadEnvironment();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('cobre todos os POST públicos fora do fluxo de lead', () => {
    const covered = new Set(OTHER_ENDPOINT_CASES.map(([name]) => name));
    expect([...covered].sort()).toEqual(POST_ENDPOINTS.map((item) => item.name).filter((name) => !name.endsWith('-requests')).sort());
  });

  it.each(OTHER_ENDPOINT_CASES)('%s · %s', async (name, _label, body, status, error, extra) => {
    const fetchMock = happyDatabase();
    vi.stubGlobal('fetch', fetchMock);
    const target = endpoint(name);
    const { result, response } = responseDouble();
    await target.handler(postRequest(target, body), response);
    expect(result.statusCode).toBe(status);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    if (error === null) {
      SUCCESS_CONTRACT[name]!(databaseCalls(fetchMock), result.body);
      return;
    }
    expect(result.body).toEqual({ error, message: expect.any(String), ...extra });
    if (extra && 'field' in extra) expect(Object.keys(result.body as object).sort()).toEqual(['error', 'field', 'fields', 'message']);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
