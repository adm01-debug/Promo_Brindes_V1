// Portado de Promo_Gifts_V4/src/lib/pg4/pricing/priceBands.test.ts @ 4d1c7c6 em 2026-12-24; alterações: cobre estimativa por quantidade, faixa fora do cadastro e leitura da view.
import { describe, expect, it, vi } from 'vitest';
import {
  PRICE_BAND_NOTICE,
  estimateForQuantity,
  fetchPriceBands,
  formatarMoeda,
  parsePriceBandRow,
  sortPriceBands,
  type PriceBand,
} from './priceBands';

const faixas: PriceBand[] = [
  { quantidade: 100, moeda: 'BRL', aPartirDe: 12.9, validoAte: '2026-12-31' },
  { quantidade: 300, moeda: 'BRL', aPartirDe: 10.4, validoAte: null },
  { quantidade: 500, moeda: 'BRL', aPartirDe: 8.7, validoAte: null },
];

describe('priceBands (Z-154)', () => {
  it('volume sem valor fica de fora', () => {
    expect(parsePriceBandRow({ a_partir_de_100: null, a_partir_de_300: 0, a_partir_de_500: '' })).toEqual([]);
    expect(parsePriceBandRow({ a_partir_de_300: 9.9 }).map((f) => f.quantidade)).toEqual([300]);
  });

  it('uma linha da view vira uma faixa por volume, com moeda padrao e data sem hora', () => {
    expect(parsePriceBandRow({
      a_partir_de_100: 20,
      a_partir_de_300: '10.40',
      a_partir_de_500: 8.7,
      valid_until: '2026-12-31T00:00:00Z',
    })).toEqual([
      { quantidade: 100, moeda: 'BRL', aPartirDe: 20, validoAte: '2026-12-31' },
      { quantidade: 300, moeda: 'BRL', aPartirDe: 10.4, validoAte: '2026-12-31' },
      { quantidade: 500, moeda: 'BRL', aPartirDe: 8.7, validoAte: '2026-12-31' },
    ]);
  });

  it('ordena por quantidade e descarta faixa repetida', () => {
    const lista = sortPriceBands([faixas[2]!, faixas[0]!, { ...faixas[0]!, aPartirDe: 99 }, faixas[1]!]);
    expect(lista.map((f) => f.quantidade)).toEqual([100, 300, 500]);
    expect(lista[0]!.aPartirDe).toBe(12.9);
  });

  it('usa a maior faixa cabivel, como a regra do V4', () => {
    expect(estimateForQuantity(faixas, 400)?.quantidade).toBe(300);
    expect(estimateForQuantity(faixas, 300)?.quantidade).toBe(300);
    expect(estimateForQuantity(faixas, 499)?.quantidade).toBe(300);
    expect(estimateForQuantity(faixas, 50)).toBeNull();
  });

  it('sem view publicada a busca devolve lista vazia, nunca erro', async () => {
    const fetcher = vi.fn().mockRejectedValue(Object.assign(new Error('404'), { status: 404 }));
    await expect(fetchPriceBands('03006', { fetcher })).resolves.toEqual([]);
  });

  it('a busca so pede colunas que a view tem', async () => {
    // Colunas de public.v_site_price_bands no BD Gold (conferidas em 26/12/2026).
    // Como o PostgREST, o dublê recusa coluna desconhecida.
    const colunas = ['sku', 'a_partir_de_100', 'a_partir_de_300', 'a_partir_de_500', 'moeda', 'valid_until'];
    const fetcher = vi.fn(async (_recurso: string, params: URLSearchParams) => {
      const pedidas = [...params.get('select')!.split(','), ...(params.get('order')?.split(',') ?? [])];
      const estranha = pedidas.find((coluna) => !colunas.includes(coluna.split('.')[0]!));
      if (estranha) throw Object.assign(new Error(`column ${estranha} does not exist`), { status: 400 });
      return {
        data: [{ a_partir_de_100: 60, a_partir_de_300: 50, a_partir_de_500: 40, moeda: 'BRL', valid_until: null }],
        total: 1,
      };
    });
    const lista = await fetchPriceBands('01988', { fetcher: fetcher as never });
    expect(lista.map((f) => [f.quantidade, f.aPartirDe])).toEqual([[100, 60], [300, 50], [500, 40]]);
    expect(fetcher.mock.calls[0]![0]).toBe('v_site_price_bands');
    expect(fetcher.mock.calls[0]![1].get('sku')).toBe('eq.01988');
  });

  it('SKU fora da view nao mostra faixa', async () => {
    const fetcher = vi.fn().mockResolvedValue({ data: [], total: 0 });
    await expect(fetchPriceBands('03006', { fetcher })).resolves.toEqual([]);
  });

  it('SKU vazio nao consulta o banco', async () => {
    const fetcher = vi.fn();
    await expect(fetchPriceBands('   ', { fetcher })).resolves.toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('formata em real e mantem o aviso aprovado', () => {
    expect(formatarMoeda(12.9)).toMatch(/12,90/);
    expect(PRICE_BAND_NOTICE).toMatch(/4 h úteis/);
  });
});
