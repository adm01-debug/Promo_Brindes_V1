import { vi } from 'vitest';
import type { ApiRequest, ApiResponse } from '../../../api/_lib/leadHandler.js';

/** Base compartilhada pelos testes de contrato do fluxo de lead (bloco 1 do plano de 190 etapas). */
export function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: undefined as unknown };
  const response: ApiResponse = {
    setHeader(name, value) { result.headers.set(name, value); },
    status(code) { result.statusCode = code; return response; },
    json(body) { result.body = body; },
  };
  return { result, response };
}

export function leadRequest(body: unknown, headers: Record<string, string> = {}): ApiRequest {
  return {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://www.promobrindes.com.br',
      'user-agent': 'Vitest',
      ...headers,
    },
    body,
  };
}

export const FROZEN_NOW = '2026-09-08T12:00:00.000Z';

const common = {
  consent: { accepted: true, noticeVersion: '2026-09-08', acceptedAt: FROZEN_NOW },
  submittedAt: FROZEN_NOW,
  pageUrl: 'https://www.promobrindes.com.br/',
};

export function contactPayload(): Record<string, unknown> {
  return structuredClone({
    ...common,
    source: 'site-promo-brindes-contact',
    clientRequestId: 'contact-request-123',
    contact: { name: 'Ana Silva', email: 'ana@empresa.com.br', phone: '(11) 99999-9999', message: 'Quero um kit para onboarding.', responseChannel: 'whatsapp' },
  });
}

export function quotePayload(): Record<string, unknown> {
  return structuredClone({
    ...common,
    source: 'site-promo-brindes',
    clientRequestId: 'quote-request-123',
    contact: {
      name: 'Ana Silva', company: 'Empresa Exemplo', email: 'ana@empresa.com.br',
      phone: '(11) 99999-9999', city: 'São Paulo / SP', deadline: '2026-12-01', notes: 'Evento',
    },
    items: [{
      key: '11111111-1111-4111-8111-111111111111::verde',
      productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila',
      sku: 'MO-42', imageUrl: 'https://cdn.example.test/mochila.webp', quantity: 100, minQuantity: 50,
      colorName: 'Verde', colorHex: '#00aa66', decisionGroup: 'alternative',
    }],
    campaign: { source: 'finder', moment: 'onboarding', audience: 'colaboradores', scale: '51-200', mood: 'sustentavel' },
    briefing: { actionName: 'Boas-vindas 2026', budgetRange: '51-100', budgetScope: 'por-pessoa', responseChannel: 'whatsapp', brandAssetStatus: 'logo-pronto' },
    notificationPreferences: { emailCopy: true, whatsappCopy: true },
  });
}

export function configureLeadEnvironment() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
  vi.stubEnv('SITE_PUBLIC_ORIGIN', 'https://www.promobrindes.com.br');
  vi.stubEnv('CATALOG_SUPABASE_PUBLISHABLE_KEY', `sb_publishable_${'x'.repeat(40)}`);
}

/** Muta uma cópia do payload por caminho com pontos e colchetes (ex.: `items[0].quantity`). */
export function mutate(payload: Record<string, unknown>, path: string, value: unknown | typeof REMOVE): Record<string, unknown> {
  const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cursor: Record<string, unknown> = payload;
  for (const part of parts.slice(0, -1)) cursor = cursor[part] as Record<string, unknown>;
  const last = parts[parts.length - 1]!;
  if (value === REMOVE) delete cursor[last];
  else cursor[last] = value;
  return payload;
}

export const REMOVE = Symbol('remove');

export interface LeadErrorCase {
  name: string;
  kind: 'quote' | 'contact';
  /** Corpo bruto, quando o caso testa a forma do corpo e não um campo. */
  body?: unknown;
  changes?: Array<[string, unknown]>;
  headers?: Record<string, string>;
}

/** Casos de erro congelados em `tests/fixtures/api/v1/lead-errors.json` (E-002/E-043). */
export const LEAD_ERROR_CASES: LeadErrorCase[] = [
  { name: 'json-invalido', kind: 'quote', body: '{invalido' },
  { name: 'corpo-nulo', kind: 'quote', body: 'null' },
  { name: 'corpo-lista', kind: 'contact', body: '[]' },
  { name: 'content-type-texto', kind: 'quote', headers: { 'content-type': 'text/plain' } },
  { name: 'origem-nao-autorizada', kind: 'contact', headers: { origin: 'https://evil.test' } },
  { name: 'contato-ausente', kind: 'quote', changes: [['contact', REMOVE]] },
  { name: 'nome-vazio', kind: 'quote', changes: [['contact.name', '   ']] },
  { name: 'nome-numero', kind: 'contact', changes: [['contact.name', 42]] },
  { name: 'email-invalido', kind: 'quote', changes: [['contact.email', 'ana@']] },
  { name: 'telefone-curto', kind: 'quote', changes: [['contact.phone', '1234']] },
  { name: 'telefone-ausente-orcamento', kind: 'quote', changes: [['contact.phone', REMOVE]] },
  { name: 'mensagem-longa', kind: 'contact', changes: [['contact.message', 'x'.repeat(801)]] },
  { name: 'canal-desconhecido', kind: 'contact', changes: [['contact.responseChannel', 'telegram']] },
  { name: 'canal-exige-telefone', kind: 'contact', changes: [['contact.phone', '']] },
  { name: 'origem-payload-errada', kind: 'contact', changes: [['source', 'outro']] },
  { name: 'submitted-at-ausente', kind: 'quote', changes: [['submittedAt', REMOVE]] },
  { name: 'submitted-at-futuro', kind: 'quote', changes: [['submittedAt', '2026-09-09T12:00:00.000Z']] },
  { name: 'client-request-id-curto', kind: 'quote', changes: [['clientRequestId', 'abc']] },
  { name: 'page-url-hostil', kind: 'quote', changes: [['pageUrl', 'https://evil.test/']] },
  { name: 'page-url-javascript', kind: 'contact', changes: [['pageUrl', 'javascript:alert(1)']] },
  { name: 'consentimento-recusado', kind: 'quote', changes: [['consent.accepted', false]] },
  { name: 'consentimento-versao', kind: 'contact', changes: [['consent.noticeVersion', '2020-01-01']] },
  { name: 'envio-fora-da-janela', kind: 'quote', changes: [['submittedAt', '2026-08-20T12:00:00.000Z']] },
  { name: 'consentimento-ausente', kind: 'contact', changes: [['consent', REMOVE]] },
  { name: 'itens-vazios', kind: 'quote', changes: [['items', []]] },
  { name: 'itens-acima-do-teto', kind: 'quote', changes: [['items', Array.from({ length: 51 }, () => ({}))]] },
  { name: 'quantidade-zero', kind: 'quote', changes: [['items[0].quantity', 0]] },
  { name: 'quantidade-texto', kind: 'quote', changes: [['items[0].quantity', '100']] },
  { name: 'quantidade-abaixo-do-minimo', kind: 'quote', changes: [['items[0].quantity', 10]] },
  { name: 'imagem-http', kind: 'quote', changes: [['items[0].imageUrl', 'http://cdn.example.test/a.webp']] },
  { name: 'prazo-passado', kind: 'quote', changes: [['contact.deadline', '2026-01-01']] },
  { name: 'prazo-invalido', kind: 'quote', changes: [['contact.deadline', '2026-02-30']] },
  { name: 'campanha-vazia', kind: 'quote', changes: [['campaign', { source: 'finder' }]] },
  { name: 'briefing-sem-escopo', kind: 'quote', changes: [['briefing.budgetScope', REMOVE]] },
  { name: 'preferencias-sem-email', kind: 'quote', changes: [['notificationPreferences.emailCopy', false]] },
  { name: 'tres-campos-errados', kind: 'quote', changes: [['contact.name', ''], ['contact.email', 'x'], ['items[0].quantity', 0]] },
  { name: 'idempotencia-divergente', kind: 'quote', headers: { 'idempotency-key': 'outra-chave-123' } },
];

export function buildCaseRequest(testCase: LeadErrorCase): ApiRequest {
  if (testCase.body !== undefined) return leadRequest(testCase.body, testCase.headers);
  const payload = testCase.kind === 'quote' ? quotePayload() : contactPayload();
  for (const [path, value] of testCase.changes ?? []) mutate(payload, path, value);
  return leadRequest(payload, testCase.headers);
}
