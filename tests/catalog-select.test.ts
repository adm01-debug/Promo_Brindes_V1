import { describe, expect, it } from 'vitest';
import { EXPECTED_CATALOG_COLUMNS } from '../scripts/check-catalog-public-contract.mjs';
import { buildCatalogParams, PRODUCT_FIELDS } from '../src/lib/catalog';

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
