import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UUID_PATTERN } from '../../api/_lib/identifiers.js';
import { callSiteRpc, requestSiteRpc } from '../../api/_lib/siteDatabase.js';

const API_DIR = join(process.cwd(), 'api');

function apiFiles(directory = API_DIR): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return apiFiles(path);
    return name.endsWith('.ts') ? [path] : [];
  });
}

function source(relativePath: string): string {
  return readFileSync(join(process.cwd(), relativePath), 'utf8');
}

const config = { url: 'https://xlzmclcjdncjfdrjxclt.supabase.co', serviceCredential: `sb_secret_${'x'.repeat(40)}` };

/** fetch falso que só termina quando o sinal recebido é cancelado. */
function hangingFetch() {
  return vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    const signal = init?.signal;
    if (signal?.aborted) reject(new DOMException('Aborted', 'AbortError'));
    signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
  }));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('E-162: tipos HTTP fora do tratador de lead', () => {
  it('o cron de notificações não importa o tratador de lead, então não há ciclo entre os dois', () => {
    expect(source('api/notifications.ts')).not.toMatch(/from '\.\/_lib\/leadHandler\.js'/);
    expect(source('api/_lib/leadHandler.ts')).toMatch(/from '\.\.\/notifications\.js'/);
  });

  it('nenhum handler importa ApiRequest/ApiResponse do tratador de lead', () => {
    const offenders = apiFiles().filter((file) => /type ApiRequest[^;]*from '\.\/_lib\/leadHandler\.js'/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('E-163/E-164: uma única chamada de RPC ao banco isolado', () => {
  it('os quatro módulos delegam para requestSiteRpc em vez de montar o fetch de RPC', () => {
    for (const file of ['api/_lib/sharedSelections.ts', 'api/_lib/commercialTeamAlerts.ts', 'api/notifications.ts', 'api/retention.ts']) {
      const text = source(file);
      expect(text, file).toContain('requestSiteRpc(');
      expect(text, file).not.toContain('/rest/v1/rpc/');
    }
  });

  it('respeita o cancelamento externo', async () => {
    const fetchMock = hangingFetch();
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    const pending = requestSiteRpc('site_notification_queue_health', {}, async (response) => response.json(), { signal: controller.signal, config });
    controller.abort();
    await expect(pending).rejects.toThrow(/Abort/);
    expect(fetchMock).toHaveBeenCalledWith(`${config.url}/rest/v1/rpc/site_notification_queue_health`, expect.objectContaining({ method: 'POST' }));
  });

  it('respeita o cancelamento externo mesmo com tempo limite próprio', async () => {
    vi.stubGlobal('fetch', hangingFetch());
    const controller = new AbortController();
    const pending = requestSiteRpc('site_notification_queue_health', {}, async (response) => response.json(), { signal: controller.signal, timeoutMs: 60_000, config });
    controller.abort();
    await expect(pending).rejects.toThrow(/Abort/);
  });

  it('cancela sozinho quando o tempo limite vence', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', hangingFetch());
    const pending = requestSiteRpc('site_notification_queue_health', {}, async (response) => response.json(), { timeoutMs: 1_000, config });
    const assertion = expect(pending).rejects.toThrow(/Abort/);
    await vi.advanceTimersByTimeAsync(1_000);
    await assertion;
  });

  it('callSiteRpc mantém o erro tipado do banco do site', async () => {
    vi.stubEnv('SITE_SUPABASE_URL', config.url);
    vi.stubEnv('SITE_SUPABASE_SECRET_KEY', config.serviceCredential);
    vi.stubEnv('SITE_REQUEST_HASH_SALT', 'sal-de-teste-com-tamanho-suficiente');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 500 })));
    await expect(callSiteRpc('site_notification_queue_health', {}, new AbortController().signal)).rejects.toMatchObject({ code: 'database_unavailable' });
  });

  it('nome de RPC inexistente não compila', () => {
    // A garantia real é do `npm run typecheck`: se o contrato deixar de barrar
    // o nome abaixo, a diretiva @ts-expect-error passa a ser um erro de tipo.
    const call = () => requestSiteRpc(
      // @ts-expect-error nome fora do contrato gerado do banco
      'rpc_que_nao_existe',
      {},
      async () => null,
      { config },
    );
    expect(typeof call).toBe('function');
  });
});

describe('E-165: um único padrão de identificador', () => {
  it('aceita UUID v1 a v5 e recusa versões fora da faixa e formatos inválidos', () => {
    for (const valid of [
      '11111111-1111-1111-8111-111111111111',
      '33333333-3333-4333-8333-333333333333',
      'ABCDEFAB-CDEF-4ABC-9DEF-ABCDEFABCDEF',
      '55555555-5555-5555-a555-555555555555',
    ]) expect(UUID_PATTERN.test(valid), valid).toBe(true);
    for (const invalid of [
      '',
      '00000000-0000-0000-0000-000000000000',
      '66666666-6666-6666-8666-666666666666',
      '018f0000-0000-7000-8000-000000000000',
      '33333333-3333-4333-c333-333333333333',
      '33333333-3333-4333-8333-33333333333',
      '33333333333343338333333333333333',
      ' 33333333-3333-4333-8333-333333333333',
    ]) expect(UUID_PATTERN.test(invalid), invalid).toBe(false);
  });

  it('nenhum módulo de api/ redefine o padrão', () => {
    const offenders = apiFiles().filter((file) => !file.endsWith('identifiers.ts') && /const UUID_PATTERN\s*=/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('E-174: registro só pelo módulo de observabilidade', () => {
  it('nenhum arquivo de api/ chama o console diretamente', () => {
    const offenders = apiFiles()
      .filter((file) => !file.endsWith(join('_lib', 'observability.ts')))
      .filter((file) => /\bconsole\.(log|info|warn|error|debug)\s*\(/.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
