import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCatalogParams, PRODUCT_FIELDS } from '../src/lib/catalog';

/**
 * Trava do incidente de 29/11–01/12/2026: a consulta do catálogo pediu colunas que
 * a view do site não expõe, e o PostgREST respondeu 400 para TODA listagem. Os testes
 * de ponta a ponta simulam o catálogo e não viram nada. Aqui a lista de colunas pedidas
 * é comparada com o esquema real da view, gravado em fixture a partir do banco canônico.
 */
const view = JSON.parse(readFileSync(resolve(process.cwd(), 'tests/fixtures/catalog/v_site_products_public.columns.json'), 'utf8')) as { columns: string[] };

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
