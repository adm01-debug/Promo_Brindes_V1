import { cleanup, render, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../../api/site-page.js';
import { productMetadata, type PublicProductRow } from '../../api/_lib/publicProductPage.js';
import { occasionPreviews } from '../../api/_lib/curatedPagePreviews.js';
import { currentCampaignYear } from '../../shared/campaignYears';
import { catalogIndexDecision } from '../../shared/catalogIndexing';
import { publicPageMeta } from '../../shared/pageMeta';
import {
  META_DESCRIPTION_MAX_LENGTH,
  PRODUCT_DESCRIPTION_FALLBACK,
  breadcrumbJsonLd,
  catalogCollectionBreadcrumbs,
  jsonLdGraph,
  metaDescription,
  productMetaDescription,
} from '../../shared/structuredData';
import { Seo } from '../../src/components/Seo';
import { mapProductRow } from '../../src/lib/catalog';
import { commemorativeOccasions } from '../../src/lib/commemorativeDates';
import { productSeo } from '../../src/lib/productSeo';
import IdeaLandingPage from '../../src/pages/IdeaLandingPage';

vi.mock('../../src/lib/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/lib/catalog')>()),
  fetchCatalog: () => Promise.resolve({ products: [], total: 0, page: 1, pageSize: 1 }),
}));
vi.mock('../../src/lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../../src/components/ContextualFaq', () => ({ ContextualFaq: () => null }));

const ORIGIN = 'https://promo-brindes-v1.vercel.app';

function responseDouble() {
  const result = { headers: new Map<string, string>(), statusCode: 0, body: '' };
  const response = {
    setHeader(name: string, value: string) { result.headers.set(name, value); },
    status(code: number) { result.statusCode = code; return response; },
    send(body: string) { result.body = body; },
  };
  return { result, response };
}

async function shellHead(query: Record<string, string>): Promise<HTMLHeadElement> {
  const { result, response } = responseDouble();
  await handler({ method: 'GET', query }, response);
  expect(result.statusCode).toBe(200);
  return new DOMParser().parseFromString(result.body, 'text/html').head;
}

const description = (head: ParentNode) => head.querySelector<HTMLMetaElement>('meta[name="description"]')?.content;
const canonical = (head: ParentNode) => head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
const jsonLdOf = (head: ParentNode) => JSON.parse(head.querySelector('#page-json-ld')?.textContent || 'null') as unknown;

beforeEach(() => {
  vi.stubEnv('SITE_TEST_APP_SHELL', '1');
  vi.stubEnv('VITE_PUBLIC_URL', ORIGIN);
});
afterEach(() => {
  cleanup();
  document.head.innerHTML = '';
  vi.unstubAllEnvs();
});

describe('E-128: título e descrição das rotas fixas iguais no shell e na hidratação', () => {
  const routes = [
    { page: 'catalogo', key: 'catalogo', path: '/catalogo', file: 'CatalogPage' },
    { page: 'montarKit', key: 'montarKit', path: '/montar-kit', file: 'KitBuilderPage' },
    { page: 'datas', key: 'datas', path: '/datas-comemorativas', file: 'CommemorativeDatesPage' },
    { page: 'sobre', key: 'sobre', path: '/sobre', file: 'AboutPage' },
    { page: 'contato', key: 'contato', path: '/contato', file: 'ContactPage' },
    { page: 'privacidade', key: 'privacidade', path: '/privacidade', file: 'PrivacyPage' },
  ] as const;

  it.each(routes)('$path', async ({ page, key, path, file }) => {
    const head = await shellHead({ page });
    render(<Seo title={publicPageMeta[key].title} description={publicPageMeta[key].description} path={path} />);
    expect(head.querySelector('title')?.textContent).toBe(document.title);
    expect(description(head)).toBe(description(document.head));
    expect(canonical(head)).toBe(canonical(document.head));
    // A página consome a mesma fonte, sem literal próprio.
    const source = readFileSync(join(process.cwd(), 'src/pages', `${file}.tsx`), 'utf8');
    expect(source).toContain(`publicPageMeta.${key}.title`);
    expect(source).toContain(`publicPageMeta.${key}.description`);
  });
});

describe('E-130: datas comemorativas com o mesmo título e descrição nos dois lados', () => {
  it('compara título e descrição por identificador, para todas as datas publicadas', () => {
    expect(Object.keys(occasionPreviews).sort()).toEqual(commemorativeOccasions.map((item) => item.id).sort());
    for (const occasion of commemorativeOccasions) {
      expect(occasionPreviews[occasion.id], occasion.id).toEqual({ title: occasion.name, description: occasion.description });
    }
  });
});

describe('E-138: canonical da data consolida no ano corrente', () => {
  it.each([String(currentCampaignYear()), String(currentCampaignYear() + 1), '1999'])('ano=%s', async (ano) => {
    const head = await shellHead({ page: 'datas', ano, data: 'natal' });
    expect(canonical(head)).toBe(`${ORIGIN}/datas-comemorativas?ano=${currentCampaignYear()}&data=natal`);
    const source = readFileSync(join(process.cwd(), 'src/pages/CommemorativeDatesPage.tsx'), 'utf8');
    expect(source).toContain('`/datas-comemorativas?ano=${currentYear}&data=${encodeURIComponent(selected.id)}`');
  });
});

describe('E-132: descrição cortada pela mesma regra nos dois lados', () => {
  it('mantém texto curto e normaliza espaços múltiplos', () => {
    expect(metaDescription('  Squeeze   de\n alumínio\t500 ml ')).toBe('Squeeze de alumínio 500 ml');
  });

  it('corta texto longo na última palavra inteira dentro do limite', () => {
    const long = `${'palavra '.repeat(40)}fim`;
    const result = metaDescription(long);
    expect(result.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX_LENGTH);
    expect(result.endsWith('palavra')).toBe(true);
    expect(long.startsWith(result)).toBe(true);
  });

  it('corta no limite uma palavra única maior que ele', () => {
    expect(metaDescription('x'.repeat(400))).toHaveLength(META_DESCRIPTION_MAX_LENGTH);
  });

  it('usa o primeiro texto não vazio e, sem nenhum, o mesmo fallback da ficha', () => {
    expect(productMetaDescription(['   ', null, 'Resumo'])).toBe('Resumo');
    expect(productMetaDescription([null, '  '])).toBe(PRODUCT_DESCRIPTION_FALLBACK);
  });
});

describe('E-131/E-133: dado estruturado do produto igual no servidor e no cliente', () => {
  const baseRow = {
    id: '7f9d2d9e-1111-4a4a-8b8b-123456789abc',
    name: 'Squeeze Aurora',
    sku: 'SQ-01',
    slug: 'squeeze-aurora',
    short_description: null,
    description: `Garrafa   térmica ${'com parede dupla '.repeat(20)}`,
    ai_summary: null,
    ai_description: null,
    primary_image_url: 'https://cdn.example.test/aurora.webp',
    primary_image_fallback_url: null,
    set_image_url: null,
    og_image_url: null,
    images: null,
  } satisfies PublicProductRow;

  it.each([
    ['descrição longa', baseRow],
    ['resumo curto', { ...baseRow, ai_summary: 'Resumo curto do squeeze.' }],
    ['sem texto nenhum', { ...baseRow, description: null }],
  ])('%s', (_label, row) => {
    const server = productMetadata(row);
    const product = mapProductRow(row as Parameters<typeof mapProductRow>[0]);
    if (!product) throw new Error('linha inválida');
    const client = productSeo(product);

    expect(client.description).toBe(server.description);
    expect(server.description.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX_LENGTH);
    const [serverProduct, serverTrail] = (server.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    const [clientProduct, clientTrail] = (client.jsonLd as { '@graph': Array<Record<string, unknown>> })['@graph'];
    for (const field of ['@type', 'name', 'sku', 'description', 'url', 'brand', 'image']) {
      expect(clientProduct?.[field], field).toEqual(serverProduct?.[field]);
    }
    expect(serverProduct?.url).toBe(`${ORIGIN}/produto/squeeze-aurora`);
    expect(clientTrail).toEqual(serverTrail);
    expect(serverTrail).toEqual(breadcrumbJsonLd(ORIGIN, [
      { name: 'Início', path: '/' },
      { name: 'Catálogo', path: '/catalogo' },
      { name: 'Squeeze Aurora', path: '/produto/squeeze-aurora' },
    ]));
  });
});

describe('E-133: trilha publicada nas landings de ideias e nas coleções', () => {
  it('landing de ideia: o shell e a página hidratada publicam a mesma trilha, na ordem', async () => {
    const head = await shellHead({ page: 'ideia', topic: 'eventos' });
    const serverLd = jsonLdOf(head) as { '@graph': Array<{ '@type': string; itemListElement: Array<{ position: number; item: string }> }> };
    const trail = serverLd['@graph'].find((node) => node['@type'] === 'BreadcrumbList');
    // N-065: o índice `/ideias` passou a existir e é o nível do meio da trilha.
    expect(trail?.itemListElement.map((item) => [item.position, item.item])).toEqual([[1, `${ORIGIN}/`], [2, `${ORIGIN}/ideias`], [3, `${ORIGIN}/ideias/eventos`]]);

    render(<MemoryRouter initialEntries={['/ideias/eventos']}><Routes><Route path="/ideias/:topic" element={<IdeaLandingPage />} /></Routes></MemoryRouter>);
    await waitFor(() => expect(document.getElementById('page-json-ld')).not.toBeNull());
    expect(jsonLdOf(document.head)).toEqual(serverLd);
  });

  it('coleção compartilhada: trilha Início › Catálogos › coleção', async () => {
    const head = await shellHead({ page: 'catalogos', colecao: 'onboarding-com-cultura' });
    expect(jsonLdOf(head)).toEqual(jsonLdGraph(breadcrumbJsonLd(ORIGIN, catalogCollectionBreadcrumbs('onboarding-com-cultura', 'Onboarding com cultura'))));
    const source = readFileSync(join(process.cwd(), 'src/pages/CatalogsPage.tsx'), 'utf8');
    expect(source).toContain('catalogCollectionBreadcrumbs(sharedCollection.id, sharedCollection.title)');
  });
});

describe('E-143: política do catálogo com parâmetros (N-177)', () => {
  it.each([
    ['busca', { q: 'ecobag' }],
    ['SKU', { sku: 'SQ-01' }],
    ['perfil', { perfil: 'novos' }],
    ['categoria', { categoria: '7f9d2d9e-1111-4a4a-8b8b-123456789abc', nome: 'Garrafas' }],
    ['paginação', { pageNumber: '2' }],
    ['momento com público e clima', { momento: 'reconhecimento', publico: 'colaboradores', clima: 'premium' }],
    ['momento fora da lista validada', { momento: 'liquidacao' }],
  ])('%s consolida no catálogo e sai da indexação, nos dois lados', async (_label, params) => {
    const decision = catalogIndexDecision(new URLSearchParams(params).toString());
    expect(decision).toEqual({ canonicalPath: '/catalogo', noIndex: true });

    const head = await shellHead({ page: 'catalogo', ...params });
    expect(canonical(head)).toBeUndefined();
    expect(head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toContain('noindex');

    render(<Seo title={publicPageMeta.catalogo.title} description={publicPageMeta.catalogo.description} path={decision.canonicalPath} noIndex={decision.noIndex} />);
    expect(canonical(document.head)).toBeUndefined();
    expect(document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toContain('noindex');
  });

  it('um único momento da lista validada ganha canonical próprio e continua indexável', async () => {
    const decision = catalogIndexDecision('momento=evento');
    expect(decision).toEqual({ canonicalPath: '/catalogo?momento=evento', noIndex: false });

    const head = await shellHead({ page: 'catalogo', momento: 'evento' });
    expect(canonical(head)).toBe(`${ORIGIN}/catalogo?momento=evento`);
    expect(head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toContain('index,follow');

    render(<Seo title={publicPageMeta.catalogo.title} description={publicPageMeta.catalogo.description} path={decision.canonicalPath} noIndex={decision.noIndex} />);
    expect(canonical(document.head)).toBe(canonical(head));
  });
});
