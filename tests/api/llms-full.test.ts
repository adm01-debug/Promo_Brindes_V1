import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { llmsFullBody } from '../../api/llms-full.js';
import { ideaLandingContent, ideaLandingIds, ideaLandingMeta } from '../../shared/ideaLandingPages.js';

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

describe('llms-full.txt', () => {
  afterEach(() => { vi.unstubAllEnvs(); });

  it('Z-023: reúne as curadorias com o texto que as páginas publicam', () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
    const { result, response } = responseDouble();

    handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Content-Type')).toContain('text/plain');
    for (const id of ideaLandingIds) {
      expect(result.body).toContain(ideaLandingMeta[id].title);
      expect(result.body).toContain(ideaLandingContent[id].detail);
      expect(result.body).toContain(`https://www.promobrindes.com.br/ideias/${id}`);
    }
    expect(result.body).toContain('## Coleções editoriais');
    expect(result.body).toContain('https://www.promobrindes.com.br/llms.txt');
  });

  it('não publica preço nem promessa de prazo', () => {
    const body = llmsFullBody('https://exemplo.test');
    expect(body).not.toContain('R$');
    expect(body).not.toMatch(/\b(preço|valor) (de|a partir)/i);
    expect(body).toContain('Preço, prazo e disponibilidade não são publicados');
  });
});
