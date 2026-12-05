import { afterEach, describe, expect, it, vi } from 'vitest';
import { reconcileQuoteItems } from '../api/_lib/catalogValidation';
import { fetchPublicProduct } from '../api/_lib/publicProductPage';
import { EXPECTED_CATALOG_COLUMNS, EXPECTED_CATEGORY_COLUMNS } from '../scripts/check-catalog-public-contract.mjs';
import { buildCatalogParams, fetchAllCategories, fetchCategories, PRODUCT_FIELDS } from '../src/lib/catalog';

/**
 * Trava do incidente de 29/11–01/12/2026: a consulta do catálogo pediu colunas que
 * a view do site não expõe, e o PostgREST respondeu 400 para TODA listagem. Os testes
 * de ponta a ponta simulam o catálogo e não viram nada. Aqui a lista de colunas pedidas
 * é comparada com EXPECTED_CATALOG_COLUMNS, a lista oficial que o verificador de
 * contrato (scripts/check-catalog-public-contract.mjs, workflow catalog-contract) confere
 * coluna a coluna contra a view real. Cadeia fechada: consulta do site ⊆ lista oficial = view.
 */
const view = { columns: [...EXPECTED_CATALOG_COLUMNS] as string[] };

describe('consulta do catálogo × colunas reais de v_site_products_public', () => {
  it('só pede colunas que existem na view do site', () => {
    const missing = PRODUCT_FIELDS.split(',').filter((column) => !view.columns.includes(column));
    expect(missing).toEqual([]);
  });

  it('os filtros da listagem só usam colunas da view', () => {
    const params = buildCatalogParams({ search: 'mochila', categoryId: '12', materials: ['Algodão'], colors: ['Azul'], profile: 'kits', page: 2 });
    const filterColumns = [...params.keys()].filter((key) => !['select', 'limit', 'offset', 'order', 'or', 'and'].includes(key));
    expect(filterColumns.filter((column) => !view.columns.includes(column))).toEqual([]);
  });
});

/** Captura as URLs que cada consumidor pede ao canônico, sem rede. */
function captureRequests(body: unknown = []) {
  const urls: URL[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL) => {
    urls.push(new URL(String(input)));
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-range': '0-0/1' } });
  }));
  return urls;
}

function selectedColumns(url: URL | undefined): string[] {
  return (url?.searchParams.get('select') ?? '').split(',');
}

describe('as outras listas de colunas do canônico × contrato oficial', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('a ficha renderizada no servidor só pede colunas da view do site', async () => {
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    const urls = captureRequests();
    await fetchPublicProduct('mochila');
    expect(urls[0]?.pathname).toBe('/rest/v1/v_site_products_public');
    expect(selectedColumns(urls[0]).filter((column) => !view.columns.includes(column))).toEqual([]);
  });

  it('a conferência do orçamento no servidor só pede colunas da view do site', async () => {
    vi.stubEnv('CATALOG_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    const urls = captureRequests();
    const payload = { items: [{ productId: '11111111-1111-4111-8111-111111111111' }] } as unknown as Parameters<typeof reconcileQuoteItems>[0];
    await reconcileQuoteItems(payload).catch(() => undefined);
    expect(urls[0]?.pathname).toBe('/rest/v1/v_site_products_public');
    expect(selectedColumns(urls[0]).filter((column) => !view.columns.includes(column))).toEqual([]);
  });

  it('o menu de categorias só pede e filtra colunas que a sonda confere em categories', async () => {
    const urls = captureRequests();
    await fetchCategories();
    await fetchAllCategories();
    expect(urls).toHaveLength(2);
    for (const url of urls) {
      expect(url.pathname).toBe('/rest/v1/categories');
      expect(selectedColumns(url)).toEqual([...EXPECTED_CATEGORY_COLUMNS]);
      const filters = [...url.searchParams.keys()].filter((key) => !['select', 'limit', 'order'].includes(key));
      // is_active é o filtro que a sonda repete; o resto precisa estar entre as colunas conferidas.
      expect(filters.filter((key) => key !== 'is_active' && !EXPECTED_CATEGORY_COLUMNS.includes(key))).toEqual([]);
      expect(url.searchParams.get('order')).toBe('name.asc');
    }
  });
});
