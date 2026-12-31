import { describe, expect, it } from 'vitest';
import { kitShareGroups } from './kitShare';

const item = (over: Partial<{ kitGroupId: string | undefined; kitName: string; kitMessage: string; name: string; quantity: number }>) => ({
  kitGroupId: 'k1', kitName: 'Kit boas-vindas', name: 'Mochila', quantity: 50, ...over,
});

describe('kitShareGroups (Z-176)', () => {
  it('link sem kit nao abre caixa', () => {
    expect(kitShareGroups([item({ kitGroupId: undefined })])).toEqual([]);
  });

  it('nomeia o kit e lista os itens que saem da caixa', () => {
    const [share] = kitShareGroups([item({}), item({ name: 'Caneca', quantity: 50 })]);
    expect(share?.name).toBe('Kit boas-vindas');
    expect(share?.items).toEqual([
      { name: 'Mochila', quantity: 50 },
      { name: 'Caneca', quantity: 50 },
    ]);
  });

  it('sem nome gravado usa um texto neutro em vez de undefined', () => {
    expect(kitShareGroups([item({ kitName: '  ' })])[0]?.name).toBe('Sua composição');
  });

  it('leva o recado da tampa para a caixa que abre no link (Z-174)', () => {
    const [share] = kitShareGroups([item({ kitMessage: '  Bom trabalho!  ' }), item({ name: 'Caneca', kitMessage: '' })]);
    expect(share?.message).toBe('Bom trabalho!');
  });

  it('sem recado nao inventa mensagem na caixa', () => {
    expect(kitShareGroups([item({ kitMessage: '   ' })])[0]?.message).toBeUndefined();
  });

  it('dois kits no mesmo link viram duas caixas, cada uma com nome, itens e recado', () => {
    expect(kitShareGroups([
      item({ kitMessage: 'Bem-vindo!' }),
      item({ kitGroupId: 'k2', kitName: 'Kit evento', name: 'Garrafa', quantity: 30, kitMessage: 'Bom evento!' }),
      item({ name: 'Caneca' }),
      item({ kitGroupId: 'k2', kitName: 'Kit evento', name: 'Caderno', quantity: 30 }),
      item({ kitGroupId: undefined, name: 'Avulso' }),
    ])).toEqual([
      { id: 'k1', name: 'Kit boas-vindas', message: 'Bem-vindo!', items: [{ name: 'Mochila', quantity: 50 }, { name: 'Caneca', quantity: 50 }] },
      { id: 'k2', name: 'Kit evento', message: 'Bom evento!', items: [{ name: 'Garrafa', quantity: 30 }, { name: 'Caderno', quantity: 30 }] },
    ]);
  });
});
