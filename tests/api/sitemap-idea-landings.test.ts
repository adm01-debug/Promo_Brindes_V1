import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/sitemap.js';
import { ideaLandingIds } from '../../shared/ideaLandingPages.js';

// E-136: a lista de landings do sitemap vem de shared/ideaLandingPages.ts.
// Uma landing fictícia acrescentada só lá precisa aparecer no sitemap.
vi.mock('../../shared/ideaLandingPages.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../shared/ideaLandingPages.js')>();
  return { ...original, ideaLandingIds: [...original.ideaLandingIds, 'landing-ficticia'] };
});

function responseDouble() {
  const result = { statusCode: 0, body: '' };
  return {
    result,
    response: {
      setHeader() {},
      status(code: number) { result.statusCode = code; return this; },
      send(body: string) { result.body = body; },
    },
  };
}

describe('sitemap das landings de ideias (E-136)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('publica toda landing exportada, inclusive uma nova, sem edição no sitemap', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(ideaLandingIds).toContain('landing-ficticia');
    for (const id of ideaLandingIds) {
      expect(result.body).toContain(`<loc>https://promo-brindes-v1.vercel.app/ideias/${id}</loc>`);
    }
    expect(result.body.match(/\/ideias\//g)).toHaveLength(ideaLandingIds.length);
  });
});
