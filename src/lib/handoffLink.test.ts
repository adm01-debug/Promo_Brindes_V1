import { describe, expect, it } from 'vitest';
import type { QuoteItem } from '../types';
import { HANDOFF_MAX_ITEM_LINES, handoffMessage, mergeSelectionItems, whatsappHandoffUrl } from './handoffLink';

const garrafa: QuoteItem = {
  key: '11111111-1111-4111-8111-111111111111::azul',
  productId: '11111111-1111-4111-8111-111111111111',
  slug: 'garrafa', name: 'Garrafa', sku: 'PB-1',
  imageUrl: '/images/product-placeholder.svg', minQuantity: 10, quantity: 25,
  variantId: 'azul', colorName: 'Azul', colorHex: '#0033aa',
};

const caneca: QuoteItem = {
  ...garrafa,
  key: '22222222-2222-4222-8222-222222222222',
  productId: '22222222-2222-4222-8222-222222222222',
  slug: 'caneca', name: 'Caneca', sku: 'PB-2', quantity: 30,
  variantId: undefined, colorName: undefined, colorHex: undefined,
};

describe('handoffLink', () => {
  it('leva o link de retorno e um item por linha', () => {
    const message = handoffMessage({ url: 'https://site/selecoes/compartilhada?s=abc', siteUrl: 'https://site/', items: [garrafa, caneca] });
    const linhas = message.split('\n');
    expect(linhas[0]).toContain('Promo Brindes');
    expect(linhas[1]).toBe('https://site/selecoes/compartilhada?s=abc');
    expect(message).toContain('- Garrafa (PB-1): https://site/produto/garrafa');
    expect(message).toContain('- Caneca (PB-2): https://site/produto/caneca');
  });

  it('resume o excedente em vez de colar a lista inteira', () => {
    const itens = Array.from({ length: HANDOFF_MAX_ITEM_LINES + 3 }, (_, i) => ({
      ...caneca, key: `k-${i}`, productId: `1111111${i}-1111-4111-8111-111111111111`, slug: `item-${i}`, name: `Item ${i}`,
    })) as QuoteItem[];
    const message = handoffMessage({ url: 'https://site/s?s=abc', siteUrl: 'https://site', items: itens });
    expect(message).toContain('- e mais 3 itens no link acima');
    expect(message.split('\n').filter((l) => l.startsWith('- Item')).length).toBe(HANDOFF_MAX_ITEM_LINES);
  });

  it('codifica a mensagem no wa.me sem numero', () => {
    expect(whatsappHandoffUrl('a b\nc')).toBe('https://wa.me/?text=a%20b%0Ac');
  });

  it('junta sem duplicar SKU e soma a quantidade do mesmo item', () => {
    const atual = [{ ...garrafa, quantity: 10 }];
    const link = [{ ...garrafa, quantity: 25 }, caneca];
    const { items, somados, descartados } = mergeSelectionItems(atual, link);
    expect(items).toHaveLength(2);
    expect(somados).toBe(1);
    expect(descartados).toBe(0);
    expect(items.find((item) => item.productId === garrafa.productId)?.quantity).toBe(35);
  });

  it('respeita o limite de itens distintos ao juntar', () => {
    const { items, descartados } = mergeSelectionItems([garrafa], [caneca, { ...caneca, key: 'terceiro', productId: '33333333-3333-4333-8333-333333333333', slug: 'terceiro' }], 2);
    expect(items).toHaveLength(2);
    expect(descartados).toBe(1);
  });
});

// Z-218: quem recebe o link ve o briefing e o link de aprovacao.
describe('mensagem com briefing e aprovacao (Z-218)', () => {
  const itens = [{ ...garrafa, quantity: 10 }];

  it('poe a linha do briefing logo depois do link e o convite no fim', () => {
    const message = handoffMessage({
      url: 'https://site/s?s=abc', siteUrl: 'https://site', items: itens,
      briefingLine: 'Verba de R$ 26 a R$ 50 por pessoa',
      approvalUrl: 'https://site/aprovar/abc?c=xyz',
    });
    const linhas = message.split('\n');
    const posLink = linhas.indexOf('https://site/s?s=abc');
    expect(posLink).toBeGreaterThan(-1);
    expect(linhas[posLink + 1]).toBe('Verba de R$ 26 a R$ 50 por pessoa');
    expect(linhas[linhas.length - 1]).toBe('Aprovar: https://site/aprovar/abc?c=xyz');
  });

  it('o convite fecha a mensagem mesmo quando a lista passa do limite', () => {
    const muitos = Array.from({ length: 23 }, (_, index) => ({ ...garrafa, key: String(index), quantity: 10 }));
    const linhas = handoffMessage({ url: 'https://site/s?s=abc', siteUrl: 'https://site', items: muitos, approvalUrl: 'https://site/aprovar/abc' }).split('\n');
    expect(linhas.at(-1)).toBe('Aprovar: https://site/aprovar/abc');
    expect(linhas.at(-3)).toMatch(/e mais 3 itens/);
  });

  it('sem briefing e sem aprovacao a mensagem nao muda', () => {
    const message = handoffMessage({ url: 'https://site/s?s=abc', siteUrl: 'https://site', items: itens });
    expect(message).not.toContain('Aprovar:');
    expect(message.split('\n')[1]).toBe('https://site/s?s=abc');
  });
});
