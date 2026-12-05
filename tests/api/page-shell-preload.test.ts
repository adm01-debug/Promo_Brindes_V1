import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/product-page.js';
import { renderPageShell } from '../../api/_lib/pageShell.js';

// Bloco 5 do plano de 190 etapas: E-111, E-112, E-116 e E-119.
const root = process.cwd();
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
const metadata = { title: 'Catálogo', description: 'd', canonicalUrl: 'https://www.promobrindes.com.br/catalogo', imageUrl: 'https://www.promobrindes.com.br/x.webp' };
const heroPreload = /<link\s+rel="preload"\s+as="image"\s+href="\/images\/hero-gen-z-v2-828\.webp"/;

function responseDouble() {
  const result = { statusCode: 0, body: '' };
  const response = {
    setHeader() {},
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

describe('documento inicial (index.html)', () => {
  it('E-111: pré-carrega a imagem da home sem script síncrono', () => {
    expect(indexHtml).toMatch(heroPreload);
    expect(indexHtml).toContain('fetchpriority="high"');
    expect(indexHtml).not.toContain('hero-preload.js');
    expect(existsSync(join(root, 'public', 'hero-preload.js'))).toBe(false);
  });

  it('E-112: pré-carrega os pesos 500 e 700 dos títulos com o mesmo endereço do @font-face', () => {
    const css = readFileSync(join(root, 'src', 'styles.css'), 'utf8');
    for (const weight of ['500', '700']) {
      const href = `/fonts/space-grotesk-latin-${weight}-normal.woff2`;
      expect(indexHtml).toContain(`<link rel="preload" as="font" type="font/woff2" href="${href}" crossorigin />`);
      expect(css).toContain(`url('${href}')`);
      expect(existsSync(join(root, 'public', href))).toBe(true);
    }
    expect(css).not.toContain("url('@fontsource/space-grotesk");
  });

  it('E-119: abre conexão antecipada com o host do catálogo liberado na CSP', () => {
    const vercel = readFileSync(join(root, 'vercel.json'), 'utf8');
    expect(indexHtml).toContain('<link rel="preconnect" href="https://doufsxqlfjyuvxuezpln.supabase.co" crossorigin />');
    expect(vercel).toContain('connect-src \'self\' https://doufsxqlfjyuvxuezpln.supabase.co');
  });
});

describe('shell das rotas internas', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('E-111: rota que não é a home não herda o pré-carregamento da imagem da home', () => {
    const html = renderPageShell(indexHtml, metadata);
    expect(html).not.toMatch(heroPreload);
    expect(html).not.toContain('as="image"');
    expect(html).toContain('as="font"');
    expect(html).toContain('rel="preconnect"');
  });

  it('E-116: pré-carrega só imagem https, escapada e sem referenciador', () => {
    const html = renderPageShell(indexHtml, { ...metadata, preloadImageUrl: 'https://cdn.example/a.webp?x=1&y="2"' });
    expect(html).toContain('<link rel="preload" as="image" href="https://cdn.example/a.webp?x=1&amp;y=&quot;2&quot;" fetchpriority="high" referrerpolicy="no-referrer" />');
    expect(renderPageShell(indexHtml, { ...metadata, preloadImageUrl: 'javascript:alert(1)' })).not.toContain('as="image"');
  });

  it('E-116: a ficha pré-carrega a mesma foto que a galeria abre primeiro, não a de compartilhamento', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', `sb_publishable_${'x'.repeat(40)}`);
    vi.stubEnv('VITE_PRODUCT_CATALOG_RESOURCE', 'v_site_products_public');
    vi.stubEnv('VERCEL_URL', '');
    vi.stubEnv('SITE_TEST_APP_SHELL', '1');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify([{
      id: '11111111-1111-4111-8111-111111111111', name: 'Squeeze', sku: 'SQ-42', slug: 'squeeze',
      og_image_url: 'https://cdn.example/social.webp', primary_image_url: 'https://cdn.example/galeria.webp', images: [],
    }]), { status: 200 })));
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { identifier: 'squeeze' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('<link rel="preload" as="image" href="https://cdn.example/galeria.webp" fetchpriority="high" referrerpolicy="no-referrer" />');
    expect(result.body).not.toContain('href="https://cdn.example/social.webp"');
  });
});
