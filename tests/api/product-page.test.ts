import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/product-page.js';
import notFoundHandler from '../../api/not-found.js';
import { renderPageShell } from '../../api/_lib/pageShell.js';

const appShell = `<!doctype html><html><head>
  <meta name="description" content="genérica" />
  <meta name="robots" content="index,follow" />
  <meta property="og:title" content="genérico" />
  <meta property="og:description" content="genérica" />
  <meta property="og:url" content="https://example.test/" />
  <meta property="og:image" content="https://example.test/default.webp" />
  <link rel="canonical" href="https://example.test/" />
  <title>Genérico</title>
</head><body><div id="root"></div><script type="module" src="/assets/app-test.js"></script></body></html>`;

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

function configure() {
  vi.stubEnv('VITE_PUBLIC_URL', 'https://www.promobrindes.com.br');
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', `sb_publishable_${'x'.repeat(40)}`);
  vi.stubEnv('VITE_PRODUCT_CATALOG_RESOURCE', 'v_site_products_public');
  vi.stubEnv('VERCEL_URL', '');
  vi.stubEnv('SITE_TEST_APP_SHELL', '1');
}

describe('HTML inicial de fichas de produto', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('escapa conteúdo de catálogo no head e no JSON-LD', () => {
    const html = renderPageShell(appShell, {
      title: 'Squeeze <especial>', description: 'Descrição com "aspas" e <tag>',
      canonicalUrl: 'https://www.promobrindes.com.br/produto/squeeze', imageUrl: 'https://cdn.example/squeeze.webp',
      jsonLd: { '@type': 'Product', name: '</script><script>alert(1)</script>' },
    });
    expect(html).toContain('<title>Squeeze &lt;especial&gt;</title>');
    expect(html).toContain('Descrição com &quot;aspas&quot; e &lt;tag&gt;');
    expect(html).toContain('\\u003c/script\\u003e');
    expect(html).not.toContain('</script><script>alert(1)</script>');
  });

  it('Z-021: entrega o conteúdo da rota dentro de #root, sem depender de JavaScript', () => {
    const html = renderPageShell(appShell, {
      title: 'Squeeze <especial>', description: 'Descrição da ficha',
      canonicalUrl: 'https://www.promobrindes.com.br/produto/squeeze', imageUrl: 'https://cdn.example/squeeze.webp',
      serverContent: {
        heading: 'Squeeze <especial>',
        summary: 'Descrição com "aspas" e <tag>',
        facts: [{ label: 'Código', value: 'SQ-42' }],
        sections: [{ heading: 'Gravação', text: 'Técnica a confirmar com quem atende você.' }],
        links: [{ label: 'Pedir preço', href: 'https://www.promobrindes.com.br/orcamento' }],
      },
    });
    expect(html).toContain('<div id="root"><section id="server-content"');
    expect(html).toContain('<h1>Squeeze &lt;especial&gt;</h1>');
    expect(html).toContain('<dd>SQ-42</dd>');
    expect(html).toContain('<h2>Gravação</h2>');
    expect(html).toContain('href="https://www.promobrindes.com.br/orcamento"');
    // O bloco substitui o <noscript> genérico: o texto não aparece duas vezes.
    expect(html).not.toContain('<noscript>');
    expect(html).not.toContain('<tag>');
    expect(html.match(/<h1>/g)).toHaveLength(1);
  });

  it('entrega produto com metadados específicos e schema sem virar checkout', async () => {
    configure();
    const fetchMock = vi.fn(async (_input: string | URL) => new Response(JSON.stringify([{
        id: '11111111-1111-4111-8111-111111111111', name: 'Squeeze corporativo', sku: 'SQ-42', slug: 'squeeze-corporativo',
        ai_summary: 'Uma escolha funcional para eventos.', primary_image_url: 'https://cdn.example/squeeze.webp', images: [],
      }]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await handler({ method: 'GET', query: { identifier: 'squeeze-corporativo' } }, response);

    expect(result.statusCode).toBe(200);
    expect(result.headers.get('Cache-Control')).toContain('s-maxage=300');
    expect(result.body).toContain('<title>Squeeze corporativo | Promo Brindes</title>');
    expect(result.body).toContain('https://www.promobrindes.com.br/produto/squeeze-corporativo');
    expect(result.body).toContain('application/ld+json');
    expect(result.body).toContain('"@type":"Product"');
    // Z-021: a ficha chega legível para quem não executa JavaScript.
    expect(result.body).toContain('<section id="server-content"');
    expect(result.body).toContain('<dd>SQ-42</dd>');
    expect(result.body).toContain('https://www.promobrindes.com.br/orcamento');
    expect(String(fetchMock.mock.calls.find(([url]) => String(url).includes('/rest/v1/'))?.[0])).toContain('/v_site_products_public?');
  });

  it('responde 404 e noindex para um identificador inválido sem consultar o catálogo', async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await handler({ method: 'GET', query: { identifier: '../segredo' } }, response);

    expect(result.statusCode).toBe(404);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toContain('noindex,nofollow');
    // E-062: o identificador inválido não é refletido na página. E-141: página
    // não indexável não publica canonical nem og:url para si mesma.
    expect(result.body).not.toContain('rel="canonical"');
    expect(result.body).not.toContain('property="og:url"');
    expect(result.body).not.toContain('segredo');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('E-013: identificador de 5.000 caracteres responde 404 e noindex sem refletir o valor', async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();
    const gigante = `squeeze-${'a'.repeat(4_990)}`;

    await handler({ method: 'GET', query: { identifier: gigante } }, response);

    expect(result.statusCode).toBe(404);
    expect(result.body).toContain('noindex,nofollow');
    expect(result.body).not.toContain(gigante);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('preserva 404 real quando o item ativo não existe', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('[]', { status: 200 })));
    const { result, response } = responseDouble();

    await handler({ method: 'GET', query: { identifier: 'produto-removido' } }, response);

    expect(result.statusCode).toBe(404);
    expect(result.body).toContain('Produto não encontrado');
    expect(result.body).toContain('noindex,nofollow');
  });

  it('entrega 404 real também para uma rota de interface inexistente', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn());
    const { result, response } = responseDouble();

    await notFoundHandler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(404);
    expect(result.body).toContain('<title>Página não encontrada | Promo Brindes</title>');
    expect(result.body).toContain('noindex,nofollow');
  });

  it('usa o shell incluso no mesmo deployment e nunca consulta a origem pública', async () => {
    configure();
    vi.stubEnv('VERCEL_URL', 'deployment-protegido.vercel.app');
    const fetchMock = vi.fn(async () => new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { result, response } = responseDouble();

    await handler({ method: 'GET', query: { identifier: 'produto-removido' } }, response);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.statusCode).toBe(404);
    expect(result.body).not.toContain('Log in to Vercel');
  });
});
