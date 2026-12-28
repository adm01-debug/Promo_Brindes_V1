import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/sitemap.js';
import { currentCampaignYear } from '../../shared/campaignYears.js';
import { FLAG_ROUTES } from '../../shared/flagRoutes.js';

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  return {
    result,
    response: {
      setHeader(name: string, value: string) { result.headers.set(name, value); },
      status(code: number) { result.statusCode = code; return this; },
      send(body: string) { result.body = body; },
    },
  };
}

describe('sitemap público', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('nunca ultrapassa 50 mil URLs incluindo páginas estáticas', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', '');
    // Todas as páginas com flag ligadas: é o conjunto estático máximo.
    for (const nome of Object.values(FLAG_ROUTES)) vi.stubEnv(nome, 'on');
    const fetchMock = vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      const limit = Number(url.searchParams.get('limit'));
      const offset = Number(url.searchParams.get('offset'));
      return new Response(JSON.stringify(Array.from({ length: limit }, (_, index) => ({
        id: `id-${offset + index}`,
        slug: `produto-${offset + index}`,
        created_at: '2026-09-08T00:00:00Z',
      }))), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect((result.body.match(/<url>/g) || [])).toHaveLength(50_000);
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/catalogos</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/montar-kit</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/ideias</loc>');
    // N-068: o mapa do site entra no sitemap como rota fixa publicada.
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/mapa-do-site</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/ideias/onboarding</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/catalogos?colecao=onboarding-com-cultura</loc>');
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/catalogos?colecao=novas-tendencias</loc>');
    expect(result.body).not.toContain('colecao=novos-drops');
    expect(result.body).toContain(`/datas-comemorativas?ano=${currentCampaignYear()}&amp;data=dia-do-cliente`);
    expect(result.body).not.toContain('www.promobrindes.com.br');
    expect(result.headers.get('Cache-Control')).toBe('public, s-maxage=3600, stale-while-revalidate=86400');
    expect(fetchMock).toHaveBeenCalledTimes(50);
    const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    const lastUrl = new URL(String(lastCall?.[0]));
    // 940 = 50.000 menos as 60 rotas fixas (STATIC_PAGES + prévias de coleção e
    // ocasião) e menos as 49 páginas de mil produtos já cheias; a Z-283 somou
    // /tendencias, a Z-089/Z-090 somou /quiz, a Z-111 somou /escolher e a Z-270 somou /ideia.
    expect(lastUrl.searchParams.get('limit')).toBe('939');
    expect(lastUrl.searchParams.get('order')).toBe('created_at.desc.nullslast,id.asc');
  });

  it.each([
    ['', false],
    ['on', true],
  ])('página atrás de flag só entra com a flag ligada (%j)', async (valor, publicada) => {
    vi.stubEnv('VITE_PUBLIC_URL', '');
    for (const nome of Object.values(FLAG_ROUTES)) vi.stubEnv(nome, valor);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    for (const rota of ['/quiz', '/escolher', '/ideia']) {
      expect(result.body.includes(`<loc>https://promo-brindes-v1.vercel.app${rota}</loc>`), rota).toBe(publicada);
    }
    // /ideias não depende de flag, e /estudio nunca foi do sitemap.
    expect(result.body).toContain('<loc>https://promo-brindes-v1.vercel.app/ideias</loc>');
    expect(result.body).not.toContain('/estudio</loc>');
  });

  it('mantém o ano das datas no fuso editorial durante a virada UTC', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T23:30:00-03:00'));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('/datas-comemorativas?ano=2026&amp;data=dia-do-cliente');
    expect(result.body).not.toContain('/datas-comemorativas?ano=2027&amp;data=dia-do-cliente');
  });

  it('prioriza o host público configurado e remove a barra final', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://campanhas.promobrindes.com.br/');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('<loc>https://campanhas.promobrindes.com.br/</loc>');
    expect(result.body).toContain('<loc>https://campanhas.promobrindes.com.br/catalogo</loc>');
    expect(result.body).not.toContain('promobrindes.com.br//catalogo');
  });

  it('usa só a origem validada: caminho ou http na variável não vazam para as URLs (E-063)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://campanhas.promobrindes.com.br/qualquer/caminho');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('[]', { status: 200 })));
    const { response, result } = responseDouble();
    await handler({ method: 'GET' }, response);
    expect(result.body).toContain('<loc>https://campanhas.promobrindes.com.br/catalogo</loc>');
    expect(result.body).not.toContain('qualquer/caminho');
  });

  it('responde 503 sem publicar sitemap parcial quando o catálogo falha', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 403 })));
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(503);
    expect(result.headers.get('Retry-After')).toBe('300');
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toContain('temporariamente indisponível');
  });

  it('usa a view legada somente quando o contrato novo ainda não existe', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response('{}', { status: 404 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'id-seguro', slug: 'produto-seguro', created_at: null }]), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { response, result } = responseDouble();

    await handler({ method: 'GET' }, response);

    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('/produto/produto-seguro');
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/v_products_public?');
  });

  it('responde HEAD sem consultar todo o catálogo', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { response, result } = responseDouble();
    await handler({ method: 'HEAD' }, response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toBe('');
    expect(result.headers.get('Cache-Control')).toBe('public, s-maxage=3600, stale-while-revalidate=86400');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ignora um nome de recurso não autorizado', async () => {
    vi.stubEnv('VITE_PRODUCT_CATALOG_RESOURCE', 'supplier_products_raw');
    const fetchMock = vi.fn().mockResolvedValue(new Response('[]', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const { response } = responseDouble();
    await handler({ method: 'GET' }, response);
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/v_site_products_public?');
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain('supplier_products_raw');
  });
});

// D16(b): o sitemap fica SEM <lastmod> nos produtos até o canônico publicar
// `updated_at`. `created_at` não é data de modificação, então nunca vira lastmod.
// A view canônica do site expõe só `created_at` (36 colunas, conferido no banco);
// só a de reserva expõe `updated_at`.
describe('data de modificação das entradas de produto (D16)', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  function comProdutos(linhas: Array<Record<string, unknown>>) {
    const pedidos: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = new URL(String(input));
      pedidos.push(url.searchParams.get('select') || '');
      const offset = Number(url.searchParams.get('offset'));
      return new Response(JSON.stringify(offset === 0 ? linhas : []), { status: 200 });
    }));
    return pedidos;
  }

  it('sem updated_at na fonte, produto sai sem lastmod (created_at não é modificação)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    comProdutos([
      { id: 'a', slug: 'mochila', created_at: '2026-09-08T10:00:00Z' },
      { id: 'b', slug: 'caneca', created_at: '2026-10-01T10:00:00Z' },
    ]);
    const { response, result } = responseDouble();
    await handler({ method: 'GET' }, response);

    const entradasDeProduto = result.body.split('<url>').filter((bloco) => bloco.includes('/produto/'));
    expect(entradasDeProduto).toHaveLength(2);
    for (const entrada of entradasDeProduto) expect(entrada).not.toContain('<lastmod>');
    expect(result.body).not.toContain('<lastmod>2026-09-08</lastmod>');
    expect(result.body).not.toContain('<lastmod>2026-10-01</lastmod>');
  });

  it('prefere updated_at quando a fonte oferece as duas datas', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('VITE_PRODUCT_CATALOG_RESOURCE', 'v_products_public');
    const pedidos = comProdutos([
      { id: 'a', slug: 'mochila', created_at: '2026-09-08T10:00:00Z', updated_at: '2026-11-20T10:00:00Z' },
    ]);
    const { response, result } = responseDouble();
    await handler({ method: 'GET' }, response);

    expect(pedidos[0]).toBe('id,slug,created_at,updated_at');
    expect(result.body).toContain('<lastmod>2026-11-20</lastmod>');
    expect(result.body).not.toContain('<lastmod>2026-09-08</lastmod>');
  });

  it('não pede updated_at da view canônica, que não tem essa coluna', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    const pedidos = comProdutos([{ id: 'a', slug: 'mochila', created_at: '2026-09-08T10:00:00Z' }]);
    const { response } = responseDouble();
    await handler({ method: 'GET' }, response);

    expect(pedidos[0]).toBe('id,slug,created_at');
    expect(pedidos[0]).not.toContain('updated_at');
  });

  it('produto sem data nenhuma continua no sitemap, só sem lastmod', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    comProdutos([{ id: 'a', slug: 'mochila' }]);
    const { response, result } = responseDouble();
    await handler({ method: 'GET' }, response);

    const entrada = result.body.split('<url>').find((bloco) => bloco.includes('/produto/mochila'));
    expect(entrada).toBeDefined();
    expect(entrada).not.toContain('<lastmod>');
  });
});
