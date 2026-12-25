import { readdirSync, readFileSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guarda de cobertura de validação dos endpoints HTTP.
 *
 * O pedido era "nenhum endpoint fica sem validação". Uma lista escrita à mão
 * envelhece no primeiro endpoint novo, então este arquivo lê `api/*.ts` do disco,
 * descobre quem aceita corpo e exige que cada um esteja declarado abaixo com o
 * módulo de schema que valida esse corpo — e que o handler realmente importe esse
 * módulo. Endpoint novo que aceite corpo quebra aqui até ser declarado.
 *
 * O que este arquivo NÃO faz: julgar se o schema cobre todos os campos. Isso é
 * papel das matrizes por endpoint (`validation-matrix`, `signed-tokens`,
 * `ai-endpoints`, `webhook-version`).
 */

const API_DIR = join(process.cwd(), 'api');

/** Endpoint que aceita corpo → módulo que valida esse corpo, relativo a `api/`. */
const BODY_ENDPOINT_SCHEMAS: Readonly<Record<string, string>> = {
  'approval-token.ts': '_lib/schemas/approvalToken.ts',
  'briefing-assets.ts': '_lib/schemas/briefingAsset.ts',
  'campaign-token.ts': '_lib/schemas/campaignToken.ts',
  // O schema do CNPJ é declarado no próprio handler (`cnpjRequestSchema`).
  'cnpj.ts': 'cnpj.ts',
  'customer-proposals.ts': '_lib/schemas/customerProposal.ts',
  // `ideaRequestSchema` e `kitAiRequestSchema` também moram no handler.
  'ideas.ts': 'ideas.ts',
  'kit-ai.ts': 'kit-ai.ts',
  'notification-events-resend.ts': '_lib/schemas/resendEvent.ts',
  'notification-events-whatsapp.ts': '_lib/schemas/whatsappEvent.ts',
  'search-intent.ts': '_lib/schemas/searchIntentRequest.ts',
  // Os dois endpoints de lead compartilham o schema do payload de lead.
  'contact-requests.ts': '_lib/schemas/lead.ts',
  'quote-requests.ts': '_lib/schemas/lead.ts',
};

/**
 * Endpoint que aceita corpo e **ainda valida à mão**, sem schema Zod. Fica
 * declarado aqui, com o motivo, em vez de passar despercebido: a lista existe
 * para encolher, e um endpoint novo não entra nela sem decisão explícita.
 *
 * `shared-selections` valida de forma estrita, só que espalhada em `typeof`:
 * referências em `api/_lib/sharedSelections.ts:92-141` (tipo, teto de 50,
 * duplicata, cor), marca em `:44-66` e payload do presente em
 * `shared/presentToken.ts`. O que falta é o schema único — e a conversão do
 * envelope de erro (`invalid_shared_selection`, sem `fields[]`) para o formato
 * de `api/_lib/apiError.ts`.
 */
const VALIDACAO_MANUAL: Readonly<Record<string, string>> = {
  'shared-selections.ts': 'api/_lib/sharedSelections.ts valida por typeof; falta schema único e fields[]',
};

/**
 * Endpoints que não leem corpo (GET/HEAD, ou POST cujo corpo vem de outro lugar).
 * Declarados para que a conta feche: todo arquivo de `api/` está numa das listas.
 */
const BODYLESS_ENDPOINTS: readonly string[] = [
  'commercial-alerts.ts', 'cron-watchdog.ts', 'health.ts', 'llms-full.ts', 'not-found.ts',
  'notifications.ts', 'og-card.ts', 'present-page.ts', 'product-page.ts', 'retention.ts',
  'robots.ts', 'sector-demand.ts', 'site-page.ts', 'sitemap.ts',
];

function apiEndpointFiles(): string[] {
  return readdirSync(API_DIR)
    .filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))
    .sort();
}

function source(file: string): string {
  return readFileSync(join(API_DIR, file), 'utf8');
}

/**
 * Um endpoint "aceita corpo" quando o handler lê `request.body` (estilo Node da
 * Vercel) ou o corpo bruto da requisição (estilo Web API, usado pelos webhooks).
 */
function readsRequestBody(code: string): boolean {
  return /request\.body|req\.body|readRawBodyWithLimit|request\.text\(\)|request\.json\(\)/.test(code);
}

describe('cobertura de validação dos endpoints de api/ (E-009)', () => {
  const files = apiEndpointFiles();

  it('toda função de api/ está declarada: com corpo (e schema) ou sem corpo', () => {
    const declared = new Set([...Object.keys(BODY_ENDPOINT_SCHEMAS), ...Object.keys(VALIDACAO_MANUAL), ...BODYLESS_ENDPOINTS]);
    const naoDeclarados = files.filter((file) => !declared.has(file));
    expect(naoDeclarados).toEqual([]);
    // E o inverso: declaração que não corresponde a arquivo nenhum é lixo.
    const existentes = new Set(files);
    expect([...declared].filter((name) => !existentes.has(name))).toEqual([]);
  });

  it('nenhum endpoint que aceita corpo ficou fora da lista de schemas', () => {
    const comCorpo = files.filter((file) => readsRequestBody(source(file)));
    const semSchema = comCorpo.filter((file) => !(file in BODY_ENDPOINT_SCHEMAS) && !(file in VALIDACAO_MANUAL));
    expect(semSchema).toEqual([]);
  });

  it('nenhum endpoint declarado como sem corpo lê o corpo da requisição', () => {
    const mentem = BODYLESS_ENDPOINTS.filter((file) => readsRequestBody(source(file)));
    expect(mentem).toEqual([]);
  });

  it('a lista de validação manual não cresceu', () => {
    // Só encolhe. Quem acrescentar um endpoint aqui está declarando dívida de
    // propósito, e o número abaixo tem de mudar na mesma PR.
    expect(Object.keys(VALIDACAO_MANUAL)).toEqual(['shared-selections.ts']);
  });

  it.each(Object.entries(BODY_ENDPOINT_SCHEMAS))('%s valida o corpo por %s', (file, schemaPath) => {
    expect(existsSync(join(API_DIR, schemaPath))).toBe(true);
    const schemaCode = readFileSync(join(API_DIR, schemaPath), 'utf8');
    // O módulo de schema declara um schema de verdade...
    expect(/z\.(looseObject|object|discriminatedUnion|union|array)\(/.test(schemaCode)).toBe(true);
    // ...e o handler o alcança: ou o schema está no próprio arquivo, ou é importado.
    if (schemaPath === file) return;
    const moduleName = schemaPath.replace(/^_lib\//, '').replace(/\.ts$/, '');
    const handlerCode = source(file);
    const alcanca = handlerCode.includes(`${moduleName}.js`)
      // `quote-requests`/`contact-requests` delegam ao handler de lead, que importa o schema.
      || handlerCode.includes('leadHandler.js')
      || handlerCode.includes(`${moduleName.split('/').pop()}.js`);
    expect(alcanca, `${file} não alcança ${schemaPath}`).toBe(true);
  });
});
