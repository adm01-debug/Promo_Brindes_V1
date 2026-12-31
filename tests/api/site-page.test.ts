import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import handler from '../../api/site-page.js';
import { CATALOGS_INDEX_DESCRIPTION, CATALOGS_INDEX_TITLE } from '../../shared/catalogMeta.js';
import { ideaLandingIds, ideaLandingMeta, IDEA_INDEX_PATH } from '../../shared/ideaLandingPages.js';
import { approvalSocialImage, campaignSocialImage, campaignStoriesSocialImage, catalogSocialImages, kitBoxSocialImage, magazineSocialImage, occasionSocialImage } from '../../shared/socialImages.js';
import { occasionPreviews } from '../../api/_lib/curatedPagePreviews.js';
import { SITE_NAME } from '../../shared/siteName.js';
import { publicPageMeta } from '../../shared/pageMeta.js';
import { SITE_MAP_PATH } from '../../shared/siteMap.js';
import { currentCampaignYear } from '../../shared/campaignYears.js';
import { signApprovalToken } from '../../shared/approvalToken.js';
import { campaignShareSecret } from '../../api/_lib/campaignShareSecret.js';

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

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

describe('HTML inicial das páginas estáticas', () => {
  // A rota serverless lê o mesmo app shell que é empacotado no deploy. O
  // fixture existe só para que estes testes não dependam de um build prévio.
  beforeEach(() => {
    vi.stubEnv('SITE_TEST_APP_SHELL', '1');
    // O segredo derivado depende do ambiente: assinar e verificar precisam dele fixo.
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('CAMPAIGN_SHARE_SECRET', 'segredo-de-teste-da-campanha');
  });
  // Z-093: o token vale 30 dias e um caso abaixo adianta o relogio 12 horas;
  // sem restaurar a hora real aqui, qualquer caso seguinte assina no passado e
  // a assinatura cai por idade, nao por adulteracao (o teste falhava sozinho
  // em uma execucao a cada duas, conforme a hora do runner).
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('Z-022: a home serve os itens do feed no HTML e publica ItemList', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    const rows = [
      { name: 'Squeeze de alumínio', slug: 'squeeze-de-aluminio', short_description: 'Squeeze 500 ml com tampa.' },
      { name: 'Copo térmico', slug: 'copo-termico', short_description: null },
    ];
    const fetchMock = vi.fn(async (_url: RequestInfo | URL) => new Response(JSON.stringify(rows), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const home = responseDouble();
    await handler({ method: 'GET', query: { page: 'home' } }, home.response);

    expect(home.result.statusCode).toBe(200);
    expect(home.result.body).toContain('<div id="root"><section id="server-content"');
    expect(home.result.body).toContain('<h1>Brindes corporativos personalizados</h1>');
    expect(home.result.body).toContain('<a href="https://promo-brindes-v1.vercel.app/produto/squeeze-de-aluminio">Squeeze de alumínio</a>');
    expect(home.result.body).toContain('Copo térmico');
    expect(home.result.body).toContain('"@type":"ItemList"');
    expect(home.result.body).toContain('"position":2');
    // A lista vem do mesmo recurso público do app, ordenado pela curadoria.
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('is_featured=eq.true');
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/v_site_products_public?');
    expect(home.result.body).not.toContain('<noscript>');
  });

  it('Z-022: curadoria serve título, texto e checkpoints e continua 200 sem catálogo', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_teste');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('indisponível', { status: 500 })));

    const idea = responseDouble();
    await handler({ method: 'GET', query: { page: 'ideia', topic: 'eventos' } }, idea.response);

    expect(idea.result.statusCode).toBe(200);
    expect(idea.result.body).toContain('<h1>Eventos que continuam depois da credencial.</h1>');
    expect(idea.result.body).toContain('O brinde não resolve sozinho a experiência');
    expect(idea.result.body).toContain('<h2>Contexto de uso</h2>');
    expect(idea.result.body).toContain('href="/catalogo?momento=evento&amp;publico=publico-evento"');
    // Sem catálogo a rota não publica ItemList nem inventa item.
    expect(idea.result.body).not.toContain('"@type":"ItemList"');
    expect(idea.result.body).not.toContain('<ul>');
  });

  it('entrega metadados específicos para catálogo e não indexa o detalhe privado', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    // Cada chamada de fetch produz uma Response nova. O corpo de uma Response é
    // consumível uma única vez, como no runtime HTTP real.
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));

    const catalog = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogo', perfil: 'novos', q: 'ecobag' } }, catalog.response);
    expect(catalog.result.statusCode).toBe(200);
    expect(catalog.result.body).toContain('<title>Produtos | Promo Brindes</title>');
    // N-177: recorte de busca + perfil não disputa indexação e não publica canonical.
    expect(catalog.result.body).not.toContain('perfil=novos');
    expect(catalog.result.body).not.toContain('rel="canonical"');
    expect(catalog.result.body).toContain('noindex,nofollow');
    expect(catalog.result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(catalog.result.headers.get('Cache-Control')).toBe('no-store');

    const moment = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogo', momento: 'evento' } }, moment.response);
    expect(moment.result.statusCode).toBe(200);
    expect(moment.result.body).toContain('https://promo-brindes-v1.vercel.app/catalogo?momento=evento');
    expect(moment.result.body).toContain('index,follow');
    expect(moment.result.headers.get('Cache-Control')).toBe('public, s-maxage=300, stale-while-revalidate=3600');

    const privatePage = responseDouble();
    await handler({ method: 'GET', query: { page: 'detalheOrcamento' } }, privatePage.response);
    expect(privatePage.result.statusCode).toBe(200);
    expect(privatePage.result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(privatePage.result.headers.get('Cache-Control')).toBe('no-store');
    expect(privatePage.result.body).toContain('noindex,nofollow');
  });

  it('serve o back-office comercial como rota privada e nao indexavel', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'backoffice' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(result.body).toContain('noindex,nofollow');
    // E-141: rota não indexável não publica canonical nem og:url para si mesma.
    expect(result.body).not.toContain('https://promo-brindes-v1.vercel.app/admin/orcamentos');
  });

  it('preserva 404 real para uma landing editorial desconhecida', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'ideia', topic: 'nao-existe' } }, response);
    expect(result.statusCode).toBe(404);
    expect(result.body).toContain('Página não encontrada | Promo Brindes');
    expect(result.body).toContain('noindex,nofollow');
  });

  it.each([
    ['page=constructor', { page: 'constructor' }],
    ['page=toString', { page: 'toString' }],
    ['page=__proto__', { page: '__proto__' }],
    ['topic=__proto__', { page: 'ideia', topic: '__proto__' }],
    ['topic=constructor', { page: 'ideia', topic: 'constructor' }],
    ['page com 5.000 caracteres', { page: 'x'.repeat(5000) }],

  ])('responde 404 sem índice para %s em vez de página herdada de Object (E-013)', async (_label, query) => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query }, response);
    expect(result.statusCode).toBe(404);
    expect(result.body).toContain('noindex,nofollow');
    expect(result.body).not.toContain('undefined');
  });

  it('página inexistente responde 404 com noindex e sem cache (E-046)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'nao-existe' } }, response);
    expect(result.statusCode).toBe(404);
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    expect(result.headers.get('Cache-Control')).toBe('no-store');
  });

  it('data herdada de Object cai na agenda geral, igual a qualquer data desconhecida (E-013)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const hostile = responseDouble();
    await handler({ method: 'GET', query: { page: 'datas', ano: '2026', data: 'constructor' } }, hostile.response);
    const unknown = responseDouble();
    await handler({ method: 'GET', query: { page: 'datas', ano: '2026', data: 'nao-existe' } }, unknown.response);
    expect(hostile.result.statusCode).toBe(unknown.result.statusCode);
    expect(hostile.result.body).toBe(unknown.result.body);
  });

  it('ano fora do formato publicado cai no ano corrente, como qualquer ano não suportado (E-013)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const invalido = responseDouble();
    await handler({ method: 'GET', query: { page: 'datas', ano: '99999', data: 'carnaval' } }, invalido.response);
    const corrente = responseDouble();
    await handler({ method: 'GET', query: { page: 'datas', ano: '', data: 'carnaval' } }, corrente.response);
    expect(invalido.result.statusCode).toBe(200);
    expect(invalido.result.body).toBe(corrente.result.body);
    expect(invalido.result.body).not.toContain('99999');
  });

  it('serve para cada landing o mesmo título que o React grava depois da hidratação', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    expect(ideaLandingIds).toHaveLength(4);
    for (const id of ideaLandingIds) {
      const { result, response } = responseDouble();
      await handler({ method: 'GET', query: { page: 'ideia', topic: id } }, response);
      expect(result.statusCode).toBe(200);
      // Mesma composição de src/components/Seo.tsx:36, pela mesma constante: um
      // literal repetido aqui não conseguiria detectar divergência de sufixo.
      expect(result.body).toContain(`<title>${escapeHtml(`${ideaLandingMeta[id].title} | ${SITE_NAME}`)}</title>`);
      expect(result.body).toContain(`content="${escapeHtml(ideaLandingMeta[id].description)}"`);
      expect(result.body).toContain(`https://promo-brindes-v1.vercel.app/ideias/${id}`);
    }
  });

  /**
   * `/duelo` e `/feed` tinham tela no `App.tsx` e nenhum rewrite, então o
   * apanha-tudo do `vercel.json` as mandava para `/api/not-found`: 404 com o
   * título "Página não encontrada". A entrada `publicPageMeta.duelo` existia
   * desde o Z-128 sem ninguém que a lesse. Aqui o shell serve as duas com o
   * mesmo par que `src/components/Seo.tsx` grava depois da hidratação.
   */
  it('serve /duelo e /feed com o mesmo par do React, em 200 e sem indexar', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    for (const [page, rota, meta] of [
      ['duelo', '/duelo', publicPageMeta.duelo],
      ['feed', '/feed', publicPageMeta.feed],
    ] as const) {
      const { result, response } = responseDouble();
      await handler({ method: 'GET', query: { page } }, response);
      expect(result.statusCode).toBe(200);
      // Mesma composição de src/components/Seo.tsx:45, pela mesma constante.
      expect(result.body).toContain(`<title>${escapeHtml(`${meta.title} | ${SITE_NAME}`)}</title>`);
      expect(result.body).toContain(`content="${escapeHtml(meta.description)}"`);
      // O par continua fora do buscador, como a própria tela já pedia (noIndex),
      // e com isso o E-141 tira canonical e og:url, que não apontam para si.
      expect(result.body).toContain('content="noindex,nofollow"');
      expect(result.body).not.toContain('rel="canonical"');
      expect(result.body).not.toContain('og:url');
      expect(rota.startsWith('/')).toBe(true);
      // E nada do 404 que o apanha-tudo servia antes do rewrite.
      expect(result.body).not.toContain('Página não encontrada');
    }
  });

  it('publica o índice de ideias com rewrite, título próprio e trilha de três níveis (N-065)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    const posicao = (source: string) => config.rewrites?.findIndex((rewrite) => rewrite.source === source) ?? -1;
    expect(config.rewrites).toContainEqual({ source: IDEA_INDEX_PATH, destination: '/api/site-page?page=ideias' });
    // Ordem importa: `/ideias` antes de `/ideias/:topic`, senão o tópico
    // receberia o HTML do índice.
    expect(posicao(IDEA_INDEX_PATH)).toBeGreaterThanOrEqual(0);
    expect(posicao(IDEA_INDEX_PATH)).toBeLessThan(posicao('/ideias/:topic'));

    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'ideias' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('X-Robots-Tag')).toBeUndefined();
    expect(result.body).toContain(`<title>${escapeHtml(`${ideaLandingMeta.ideias.title} | ${SITE_NAME}`)}</title>`);
    expect(result.body).toContain(`content="${escapeHtml(ideaLandingMeta.ideias.description)}"`);
    expect(result.body).toContain(`https://promo-brindes-v1.vercel.app${IDEA_INDEX_PATH}`);
  });

  // Z-270: `page` aceita `[a-z][a-zA-Z]*`, então `ideia-ia` era recusado pelo
  // contrato e a tela respondia 404 em produção. O teste fixa o valor que
  // sobrevive ao schema, para o rewrite não voltar a usar hífen.
  it('publica a tela "Me dá uma ideia" com rewrite e título próprio (Z-270)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    expect(config.rewrites).toContainEqual({ source: '/ideia', destination: '/api/site-page?page=ideiaIa' });

    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'ideiaIa' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.body).toContain(`<title>${escapeHtml(`${publicPageMeta.ideia.title} | ${SITE_NAME}`)}</title>`);
    expect(result.body).toContain(`https://promo-brindes-v1.vercel.app/ideia`);
  });

  it('publica o mapa do site com rewrite, título próprio e trilha de dois níveis (N-068)', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    expect(config.rewrites).toContainEqual({ source: SITE_MAP_PATH, destination: '/api/site-page?page=mapaSite' });
    // O catch-all (`/(.*)`) precisa ficar por último para não engolir o mapa.
    // O catch-all para `/api/not-found` é a última regra: o mapa precisa vir antes.
    const posicao = (source: string) => config.rewrites?.findIndex((rewrite) => rewrite.source === source) ?? -1;
    const destino = (target: string) => config.rewrites?.findIndex((rewrite) => rewrite.destination === target) ?? -1;
    expect(posicao(SITE_MAP_PATH)).toBeGreaterThanOrEqual(0);
    expect(posicao(SITE_MAP_PATH)).toBeLessThan(destino('/api/not-found'));

    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'mapaSite' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('X-Robots-Tag')).toBeUndefined();
    expect(result.body).toContain(`<title>${escapeHtml(`${publicPageMeta.mapasite.title} | ${SITE_NAME}`)}</title>`);
    expect(result.body).toContain(`content="${escapeHtml(publicPageMeta.mapasite.description)}"`);
    expect(result.body).toContain(`https://promo-brindes-v1.vercel.app${SITE_MAP_PATH}`);
    expect(result.body).toContain('BreadcrumbList');
  });

  it('publica o montador de kits com rewrite e metadados indexáveis próprios', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    expect(config.rewrites).toContainEqual({ source: '/montar-kit', destination: '/api/site-page?page=montarKit' });
    expect(config.rewrites?.some((rewrite) => rewrite.source?.includes('_vercel/'))).toBe(true);

    const { result, response } = responseDouble();
    await handler({ method: 'GET', query: { page: 'montarKit' } }, response);
    expect(result.statusCode).toBe(200);
    expect(result.headers.get('X-Robots-Tag')).toBeUndefined();
    expect(result.body).toContain('<title>Montar kit | Promo Brindes</title>');
    expect(result.body).toContain('https://promo-brindes-v1.vercel.app/montar-kit');
  });

  it('gera previews específicos para coleção e data compartilhadas', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));

    const collection = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogos', colecao: 'onboarding-com-cultura' } }, collection.response);
    expect(collection.result.statusCode).toBe(200);
    expect(collection.result.body).toContain('<title>Onboarding com cultura | Catálogos | Promo Brindes</title>');
    expect(collection.result.body).toContain('/catalogos?colecao=onboarding-com-cultura');

    const renamedCollection = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogos', colecao: 'novos-drops' } }, renamedCollection.response);
    expect(renamedCollection.result.statusCode).toBe(200);
    expect(renamedCollection.result.body).toContain('<title>Novidades | Catálogos | Promo Brindes</title>');
    expect(renamedCollection.result.body).toContain('/catalogos?colecao=novas-tendencias');

    const occasion = responseDouble();
    await handler({ method: 'GET', query: { page: 'datas', ano: '2027', data: 'dia-do-cliente' } }, occasion.response);
    expect(occasion.result.statusCode).toBe(200);
    expect(occasion.result.body).toContain('<title>Dia do Cliente 2027 | Promo Brindes</title>');
    // E-138: o canonical consolida no ano corrente.
    expect(occasion.result.body).toContain(`/datas-comemorativas?ano=${currentCampaignYear()}&amp;data=dia-do-cliente`);
    expect(occasion.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/og/data-dia-do-cliente.png"');
    expect(occasion.result.body).not.toContain('hero-gen-z-v2.webp');
  });

  it('dá à página de aprovação uma capa social própria, sem nome de pessoa', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));

    const cover = await signApprovalToken({ n: 'Kit Café da Manhã', s: 'Ideia da Ana', a: 'Ana Souza', t: Math.floor(Date.now() / 1000) }, campaignShareSecret());
    const approval = responseDouble();
    await handler({ method: 'GET', query: { page: 'aprovar', c: cover ?? '' } }, approval.response);
    expect(approval.result.statusCode).toBe(200);
    // Z-212: com capa assinada, o card e desenhado com o nome e os itens; nunca o autor.
    expect(approval.result.body).toContain('content="https://promo-brindes-v1.vercel.app/api/og-card?tipo=aprovacao&amp;token=');
    expect(approval.result.body).not.toContain('name="author"');
    expect(approval.result.body).not.toContain('Ana Souza');
    expect(approval.result.body).toContain('<title>Kit Café da Manhã | Aprovação | Promo Brindes</title>');
  });

  it('a prévia de aprovação sem capa válida usa só os textos do site', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const body = Buffer.from(JSON.stringify({ n: 'Texto alheio', s: 'Recado alheio', t: Math.floor(Date.now() / 1000) }), 'utf-8').toString('base64url');
    const kit = Buffer.from(JSON.stringify({ v: 2, i: [{ id: 'p1', q: 10, k: 'g1', kn: 'Texto alheio', kq: 1, km: 'Recado alheio' }] }), 'utf-8').toString('base64url');

    for (const query of [{ c: `${body}.assinatura` }, { s: kit }, { s: kit, c: `${body}.assinatura` }]) {
      const page = responseDouble();
      await handler({ method: 'GET', query: { page: 'aprovar', ...query } }, page.response);
      expect(page.result.statusCode).toBe(200);
      expect(page.result.body).toContain('<title>Aprovação de campanha | Promo Brindes</title>');
      expect(page.result.body).not.toContain('alheio');
    }
  });

  it('troca a capa social genérica pelo card da coleção compartilhada', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));

    const collection = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogos', colecao: 'relacionamento-que-fica' } }, collection.response);
    expect(collection.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/og/colecao-relacionamento-que-fica.png"');
    expect(collection.result.body).not.toContain('hero-gen-z-v2.webp');

    // O link antigo continua abrindo a coleção canônica e precisa do card dela.
    const renamed = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogos', colecao: 'novos-drops' } }, renamed.response);
    expect(renamed.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/og/colecao-novas-tendencias.png"');

    const index = responseDouble();
    await handler({ method: 'GET', query: { page: 'catalogos' } }, index.response);
    expect(index.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/hero-gen-z-v2.webp"');
    // Sem colecao o indice cai na capa generica, mas titulo e descricao tem de
    // bater com o que o Seo grava: shared/catalogMeta.ts e a fonte unica.
    expect(index.result.body).toContain(`<title>${CATALOGS_INDEX_TITLE} | Promo Brindes</title>`);
    expect(index.result.body).toContain(CATALOGS_INDEX_DESCRIPTION);
  });

  it('serve a capa da revista compartilhada no shell de /revista/:token', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));

    const magazine = responseDouble();
    await handler({ method: 'GET', query: { page: 'revista' } }, magazine.response);
    expect(magazine.result.statusCode).toBe(200);
    expect(magazine.result.body).toContain('<title>Revista | Promo Brindes</title>');
    expect(magazine.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/og/revista-capa.png"');
    expect(magazine.result.body).not.toContain('hero-gen-z-v2.webp');
    // O crawler recebe a mesma descrição que o Seo grava; o nome da campanha só
    // aparece depois, quando o SPA monta a edição a partir do token.
    expect(magazine.result.body).toContain('Revista de brindes montada a partir de uma seleção compartilhada.');
  });

  it('Z-176: o shell do link com kit usa o card da caixa e os textos do site', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const token = Buffer.from(JSON.stringify({
      v: 2,
      i: [{ id: 'p1', q: 10, k: 'g1', kn: 'Boas-vindas', kq: 1, km: 'Bom trabalho!' }, { id: 'p2', q: 10, k: 'g1', kn: 'Boas-vindas', kq: 2 }],
    }), 'utf-8').toString('base64url');

    const kit = responseDouble();
    await handler({ method: 'GET', query: { page: 'compartilhada', s: token } }, kit.response);
    expect(kit.result.statusCode).toBe(200);
    expect(kit.result.body).toContain('<title>Seleção compartilhada | Promo Brindes</title>');
    expect(kit.result.body).not.toContain('Boas-vindas');
    expect(kit.result.body).not.toContain('Bom trabalho!');
    expect(kit.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/og/kit-caixa.png"');
    expect(kit.result.body).not.toContain('hero-gen-z-v2.webp');
    // O link e pessoal: nem o shell nem o SPA liberam indexacao.
    expect(kit.result.headers.get('X-Robots-Tag')).toContain('noindex');
  });

  it('Z-176: link de selecao sem kit mantem titulo e capa padrao', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const token = Buffer.from(JSON.stringify({ v: 2, i: [{ id: 'p1', q: 10 }] }), 'utf-8').toString('base64url');

    const plain = responseDouble();
    await handler({ method: 'GET', query: { page: 'compartilhada', s: token } }, plain.response);
    expect(plain.result.statusCode).toBe(200);
    expect(plain.result.body).toContain('<title>Seleção compartilhada | Promo Brindes</title>');
    expect(plain.result.body).toContain('content="https://promo-brindes-v1.vercel.app/images/hero-gen-z-v2.webp"');
    expect(plain.result.body).not.toContain('kit-caixa.png');
  });

  it('mantém em public/ um card 1200x630 para cada card do mapa social', () => {
    expect(Object.keys(catalogSocialImages)).toHaveLength(10);
    expect(Object.keys(occasionPreviews)).toHaveLength(33);
    const entries = [
      ...Object.entries(catalogSocialImages),
      ...Object.keys(occasionPreviews).map((id) => [id, occasionSocialImage(id)!] as const),
      // Z-191: a capa da revista compartilhada também é card social de verdade.
      ['revista', magazineSocialImage] as const,
      // Z-092: a capa do resultado da campanha também é card social de verdade,
      // e a versão vertical de stories sai do mesmo gerador.
      ['campanha', campaignSocialImage] as const,
      ['campanha-stories', campaignStoriesSocialImage] as const,
      // Z-176: a caixa fechada do link com kit também é card social de verdade.
      ['kit', kitBoxSocialImage] as const,
      // Z-212: a página de aprovação também é card social de verdade.
      ['aprovacao', approvalSocialImage] as const,
    ];
    // Z-092: stories é o único card vertical; os demais seguem em 1200x630.
    const verticais = new Set(['campanha-stories']);
    for (const [id, path] of entries) {
      const bytes = readFileSync(join(process.cwd(), 'public', path));
      expect(bytes.subarray(1, 4).toString('ascii'), id).toBe('PNG');
      expect(bytes.readUInt32BE(16), `${id}: largura`).toBe(verticais.has(id) ? 1080 : 1200);
      expect(bytes.readUInt32BE(20), `${id}: altura`).toBe(verticais.has(id) ? 1920 : 630);
    }
  });

  it('normaliza no HTML inicial um ano que a agenda da interface não suporta', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-22T12:00:00-03:00'));
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(appShell, { status: 200 })));
    const occasion = responseDouble();

    await handler({ method: 'GET', query: { page: 'datas', ano: '2030', data: 'pascoa' } }, occasion.response);

    expect(occasion.result.statusCode).toBe(200);
    expect(occasion.result.body).toContain('<title>Páscoa 2026 | Promo Brindes</title>');
    expect(occasion.result.body).toContain('/datas-comemorativas?ano=2026&amp;data=pascoa');
    expect(occasion.result.body).not.toContain('ano=2030');
  });

  it('não consulta HTML de autenticação de terceiro para compor uma página estática', async () => {
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('VERCEL_URL', 'deployment-protegido.vercel.app');
    vi.stubGlobal('fetch', vi.fn());
    const { result, response } = responseDouble();

    await handler({ method: 'GET', query: { page: 'catalogo' } }, response);

    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('Produtos | Promo Brindes');
    expect(result.body).not.toContain('Log in to Vercel');
  });
});

describe('Z-093: HTML da campanha compartilhada', () => {
  beforeEach(() => {
    vi.stubEnv('SITE_TEST_APP_SHELL', '1');
    // O segredo derivado depende do ambiente: assinar e verificar precisam dele fixo.
    vi.stubEnv('VITE_PUBLIC_URL', 'https://promo-brindes-v1.vercel.app');
    vi.stubEnv('CAMPAIGN_SHARE_SECRET', 'segredo-de-teste-da-campanha');
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  async function call(query: Record<string, string>) {
    const { result, response } = responseDouble();
    await handler({ method: 'GET', query }, response as never);
    return result;
  }

  it('assinatura válida publica o nome da campanha com noindex', async () => {
    const { signCampaignToken } = await import('../../shared/campaignToken.js');
    const { campaignShareSecret } = await import('../../api/_lib/campaignShareSecret.js');
    const token = (await signCampaignToken({
      n: 'Boas-vindas de janeiro',
      r: ['Momento: onboarding', 'Público: time interno'],
      s: 'Peças que duram e falam da cultura.',
      k: ['SKU-1'],
    }, campaignShareSecret()))!;
    const result = await call({ page: 'campanha', token });
    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('Boas-vindas de janeiro');
    // Z-243: o cartao da campanha passa a ser desenhado em /api/og-card.
    expect(result.body).toContain(`content="https://promo-brindes-v1.vercel.app/api/og-card?token=${token}"`);
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
    // Z-092: um dia por token na CDN; o navegador nao guarda e o noindex vale.
    expect(result.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=86400');
    expect(result.body).toContain('noindex');
  });

  it('os convites do shell só apontam para /escolher com o Modo escolha ligado', async () => {
    const { signCampaignToken } = await import('../../shared/campaignToken.js');
    const { campaignShareSecret } = await import('../../api/_lib/campaignShareSecret.js');
    const token = (await signCampaignToken({ n: 'Campanha real' }, campaignShareSecret()))!;
    const cover = (await signApprovalToken({ n: 'Kit Café da Manhã', t: Math.floor(Date.now() / 1000) }, campaignShareSecret()))!;
    const pedidos: Record<string, string>[] = [{ page: 'campanha', token }, { page: 'aprovar', c: cover }];

    for (const [flag, destino, ausente] of [['', '/montar-kit', '/escolher'], ['on', '/escolher', '/montar-kit']] as const) {
      vi.stubEnv('VITE_SWIPE', flag);
      for (const query of pedidos) {
        const result = await call(query);
        expect(result.body).toContain(`href="${destino}"`);
        expect(result.body).not.toContain(`href="${ausente}"`);
      }
    }
  });

  it('serve /estudio no acesso direto, fora do buscador', async () => {
    const config = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      rewrites?: Array<{ source?: string; destination?: string }>;
    };
    expect(config.rewrites).toContainEqual({ source: '/estudio', destination: '/api/site-page?page=estudio' });
    const result = await call({ page: 'estudio' });
    expect(result.statusCode).toBe(200);
    expect(result.body).toContain('<title>Estúdio da marca | Promo Brindes</title>');
    expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
  });

  // Z-218: quem recebe o link precisa poder decidir, nao so ver o catalogo.
  it('link com a selecao oferece a pagina de aprovacao', async () => {
    const { signCampaignToken } = await import('../../shared/campaignToken.js');
    const { campaignShareSecret } = await import('../../api/_lib/campaignShareSecret.js');
    const selecao = '11111111-1111-4111-8111-111111111111';
    const token = (await signCampaignToken({ n: 'Kit onboarding', p: selecao }, campaignShareSecret()))!;
    const result = await call({ page: 'campanha', token });
    expect(result.statusCode).toBe(200);
    expect(result.body).toContain(`/aprovar/${selecao}?c=${encodeURIComponent(token)}`);
  });

  it('link sem selecao nao inventa pagina de aprovacao', async () => {
    const { signCampaignToken } = await import('../../shared/campaignToken.js');
    const { campaignShareSecret } = await import('../../api/_lib/campaignShareSecret.js');
    const token = (await signCampaignToken({ n: 'Kit onboarding' }, campaignShareSecret()))!;
    const result = await call({ page: 'campanha', token });
    expect(result.body).not.toContain('/aprovar/');
  });

  it('token adulterado ou ausente cai no 404 com noindex', async () => {
    const { signCampaignToken } = await import('../../shared/campaignToken.js');
    const { campaignShareSecret } = await import('../../api/_lib/campaignShareSecret.js');
    const token = (await signCampaignToken({ n: 'Campanha real' }, campaignShareSecret()))!;
    // Troca o primeiro caractere da assinatura: no fim sobram 2 bits que nao contam, e 1 em cada
    // ~1000 trocas ali daria a mesma assinatura (a main falhou assim em 27/12).
    const inicio = token.indexOf('.') + 1;
    const adulterado = `${token.slice(0, inicio)}${token[inicio] === 'A' ? 'B' : 'A'}${token.slice(inicio + 1)}`;
    const queries: Record<string, string>[] = [{ page: 'campanha' }, { page: 'campanha', token: adulterado }];
    for (const query of queries) {
      const result = await call(query);
      expect(result.statusCode).toBe(404);
      expect(result.headers.get('X-Robots-Tag')).toContain('noindex');
      expect(result.body).not.toContain('Campanha real');
    }
    // A assinatura e a unica prova: nenhuma variacao de texto do token vale.
    const body = token.split('.')[0] ?? '';
    const forged = `${body}.${'A'.repeat(token.split('.')[1]?.length ?? 43)}`;
    expect((await call({ page: 'campanha', token: forged })).statusCode).toBe(404);
    expect((await call({ page: 'campanha', token: body })).statusCode).toBe(404);
  });
});
