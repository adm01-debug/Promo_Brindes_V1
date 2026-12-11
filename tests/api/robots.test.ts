import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { robotsBody } from '../../api/robots.js';

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

describe('robots.txt servido pela função', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('Z-024: publica o sitemap na mesma origem configurada da página', () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
    const { result, response } = responseDouble();

    handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Content-Type')).toContain('text/plain');
    expect(result.body).toContain('Sitemap: https://www.promobrindes.com.br/sitemap.xml');
    // Z-023: os dois arquivos de resumo para agentes são citados.
    expect(result.body).toContain('https://www.promobrindes.com.br/llms.txt');
    expect(result.body).toContain('https://www.promobrindes.com.br/llms-full.txt');
    expect(result.body).toContain('Disallow: /api/');
  });

  it('não aceita método de escrita e responde HEAD sem corpo', () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
    const post = responseDouble();
    handler({ method: 'POST' }, post.response);
    expect(post.result.statusCode).toBe(405);

    const head = responseDouble();
    handler({ method: 'HEAD' }, head.response);
    expect(head.result.statusCode).toBe(200);
    expect(head.result.body).toBe('');
  });

  it('mantém a linha do sitemap sempre absoluta', () => {
    expect(robotsBody('https://exemplo.test')).toMatch(/^Sitemap: https:\/\/exemplo\.test\/sitemap\.xml$/m);
  });
});
