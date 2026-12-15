import { describe, expect, it } from 'vitest';
import { kitShareItems } from './kitShare';

const item = (over: Partial<{ kitGroupId: string | undefined; kitName: string; name: string; quantity: number }>) => ({
  kitGroupId: 'k1', kitName: 'Kit boas-vindas', name: 'Mochila', quantity: 50, ...over,
});

describe('kitShareItems (Z-176)', () => {
  it('link sem kit nao abre caixa', () => {
    expect(kitShareItems([item({ kitGroupId: undefined })])).toBeNull();
  });

  it('nomeia o kit e lista os itens que saem da caixa', () => {
    const share = kitShareItems([item({}), item({ name: 'Caneca', quantity: 50 })]);
    expect(share?.name).toBe('Kit boas-vindas');
    expect(share?.items).toEqual([
      { name: 'Mochila', quantity: 50 },
      { name: 'Caneca', quantity: 50 },
    ]);
  });

  it('sem nome gravado usa um texto neutro em vez de undefined', () => {
    expect(kitShareItems([item({ kitName: '  ' })])?.name).toBe('Sua composição');
  });
});
