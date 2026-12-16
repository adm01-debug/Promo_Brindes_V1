import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/present-page.js';
import { encryptPresentPayload } from '../../shared/presentToken.js';

const SECRET = 'segredo-de-teste-com-mais-de-32-caracteres';

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    json(body: unknown) { result.body = JSON.stringify(body); return response; },
    send(body: string) { result.body = body; return response; },
  };
  return { result, response };
}

async function call(query: Record<string, string>) {
  const { result, response } = responseDouble();
  await handler({ method: 'GET', query } as never, response as never);
  return result;
}

async function tokenFor(payload: unknown) {
  const token = await encryptPresentPayload(payload, SECRET);
  if (!token) throw new Error('token de teste nao gerado');
  return token;
}

describe('Z-290: rota do presente', () => {
  beforeEach(() => {
    process.env.PRESENT_TOKEN_SECRET = SECRET;
    vi.stubEnv('SITE_TEST_APP_SHELL', '1');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete process.env.PRESENT_TOKEN_SECRET;
  });

  it('devolve o envelope so pelo JSON, com noindex e sem cache', async () => {
    const token = await tokenFor({ c: 'Time Aurora', m: 'Obrigado!' , i: [{ n: 'Caneca' }] });
    const result = await call({ token, format: 'json' });
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    const body = JSON.parse(result.body);
    expect(body.present.c).toBe('Time Aurora');
    expect(body.present.i).toHaveLength(1);
    // K03: nada de verba, motivo ou identificador de quem comprou.
    expect(Object.keys(body.present).sort()).toEqual(['c', 'i', 'm', 't']);
  });

  it('explica o 404 em JSON quando o token nao abre', async () => {
    const result = await call({ token: 'v1.aaaa.bbbb', format: 'json' });
    expect(result.statusCode).toBe(404);
    expect(JSON.parse(result.body)).toEqual({ error: 'present_not_found' });
    expect(result.headers.get('Cache-Control')).toBe('no-store');
  });

  it('recusa metodo que nao seja GET ou HEAD', async () => {
    const { result, response } = responseDouble();
    await handler({ method: 'POST', query: {} } as never, response as never);
    expect(result.statusCode).toBe(405);
    expect(result.headers.get('Allow')).toBe('GET, HEAD');
  });

  it('responde 404 com shell completo quando o QR nao existe mais', async () => {
    const result = await call({ token: 'v1.aaaa.bbbb' });
    expect(result.statusCode).toBe(404);
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toContain('noindex');
  });

  it('serve o HTML do presente com cache de CDN curto e noindex', async () => {
    const token = await tokenFor({ c: 'Time Aurora', i: [{ n: 'Caneca' }] });
    const result = await call({ token });
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Cache-Control')).toBe('public, s-maxage=300, stale-while-revalidate=600');
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(result.body).toContain('Time Aurora');
  });

  it('cai no HTML de reserva quando o shell do site falha', async () => {
    // Fora do '1' o handler le o app-shell.generated.html criado pelo build; o teste
    // aponta para um arquivo inexistente para nao depender do artefato de build.
    vi.stubEnv('SITE_TEST_APP_SHELL', '0');
    vi.spyOn(process, 'cwd').mockReturnValue('/nao-existe-present-page');
    const token = await tokenFor({ c: 'Time Aurora', i: [{ n: 'Caneca' }] });
    const result = await call({ token });
    expect(result.statusCode).toBe(503);
    expect(result.headers.get('Retry-After')).toBe('60');
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
  });
});
