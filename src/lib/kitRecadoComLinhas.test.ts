import { describe, expect, it } from 'vitest';
import { sharedSelectionDescription, sharedSelectionPreview } from '../../shared/sharedSelectionPreview';
import { buildKitQuoteItems, type KitComponent } from './kitBuilder';
import { referencesFromCart } from './customerSelections';
import { normalizeQuoteItemsForTransmission } from './quoteItems';
import { decodeSharedSelection, encodeSharedSelection, hydrateSharedSelectionDetails } from './sharedSelection';
import type { CatalogProduct } from '../types';

/**
 * O campo do recado aceita Enter. O texto tem de chegar inteiro, com as linhas, a cada
 * lugar por onde o pedido passa; antes a quebra de linha fazia o recado sumir sem aviso.
 */
const RECADO = 'Bem-vindo ao time!\nConte com a gente.\n\nEquipe Promo';
const product = (id: string, slug: string) => ({ id, slug, name: slug, sku: slug.toUpperCase(), imageUrl: '/x.svg', minQuantity: 10, colors: [], materials: [] } as unknown as CatalogProduct);
const produtos = [product('11111111-1111-4111-8111-111111111111', 'garrafa'), product('22222222-2222-4222-8222-222222222222', 'caderno')];
const components = produtos.map((item) => ({ product: item, unitsPerKit: 1 })) as unknown as KitComponent[];
const kit = (message: string) => buildKitQuoteItems({ id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Kit', quantity: 60, components, message });

describe('recado da caixa com quebra de linha', () => {
  it('vai do montador ao pedido com todas as linhas', () => {
    expect(kit(RECADO).map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
    expect(normalizeQuoteItemsForTransmission(kit(RECADO)).map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
  });

  it('texto colado perde só o caractere invisível, nunca o recado', () => {
    expect(kit('Linha 1\r\nLinha\t2\u200b\u202e')[0]?.kitMessage).toBe('Linha 1\nLinha 2');
    expect(kit(' \n\u200b\n ')[0]).not.toHaveProperty('kitMessage');
  });

  it('atravessa o link compartilhado, que o servidor só aceita em uma linha', () => {
    const encoded = encodeSharedSelection(kit(RECADO));
    const references = decodeSharedSelection(encoded);
    expect(references).toHaveLength(2);
    expect(references[0]?.km).not.toMatch(/\n/);
    expect(hydrateSharedSelectionDetails(references, produtos).items.map((item) => item.kitMessage)).toEqual([RECADO, RECADO]);
    expect(sharedSelectionPreview(encoded)).toEqual({ itemCount: 2, hasKit: true });
    expect(sharedSelectionDescription(RECADO)).toBe('Bem-vindo ao time! Conte com a gente. Equipe Promo');
  });

  it('acompanha a seleção salva na conta', () => {
    const references = referencesFromCart(kit(RECADO));
    expect(references[0]?.km).toBeDefined();
    expect(hydrateSharedSelectionDetails(references, produtos).items[0]?.kitMessage).toBe(RECADO);
  });
});
