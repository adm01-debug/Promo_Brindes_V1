// Portado de Promo_Gifts_V4/src/lib/pg4/pricing/priceBands.test.ts @ 4d1c7c6 em 2026-12-24; alterações: cobre estimativa por quantidade, faixa fora do cadastro e leitura da view.
import { describe, expect, it, vi } from 'vitest';
import {
  PRICE_BAND_NOTICE,
  estimateForQuantity,
  fetchPriceBands,
  formatarMoeda,
  parsePriceBand,
  sortPriceBands,
  type PriceBand,
} from './priceBands';

const faixas: PriceBand[] = [
  { quantidade: 100, moeda: 'BRL', aPartirDe: 12.9, validoAte: '2026-12-31' },
  { quantidade: 300, moeda: 'BRL', aPartirDe: 10.4, validoAte: null },
  { quantidade: 500, moeda: 'BRL', aPartirDe: 8.7, validoAte: null },
];

describe('priceBands (Z-154)', () => {
  it('linha sem valor ou sem quantidade fica de fora', () => {
    expect(parsePriceBand({ quantity: 100, from_unit_price: null })).toBeNull();
    expect(parsePriceBand({ quantity: null, from_unit_price: 9.9 })).toBeNull();
    expect(parsePriceBand({ quantity: 0, from_unit_price: 9.9 })).toBeNull();
  });

  it('linha completa vira faixa com moeda padrao e data sem hora', () => {
    expect(parsePriceBand({ quantity: '300', from_unit_price: '10.40', valid_until: '2026-12-31T00:00:00Z' }))
      .toEqual({ quantidade: 300, moeda: 'BRL', aPartirDe: 10.4, validoAte: '2026-12-31' });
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

  it('a busca filtra pelo SKU e ordena a resposta', async () => {
    const fetcher = vi.fn().mockResolvedValue({
      data: [
        { quantity: 500, currency: 'BRL', from_unit_price: 8.7, valid_until: null },
        { quantity: 100, currency: 'BRL', from_unit_price: 12.9, valid_until: null },
      ],
      total: 2,
    });
    const lista = await fetchPriceBands('03006', { fetcher });
    expect(lista.map((f) => f.quantidade)).toEqual([100, 500]);
    expect(fetcher.mock.calls[0]![0]).toBe('v_site_price_bands');
    expect(fetcher.mock.calls[0]![1].get('sku')).toBe('eq.03006');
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
