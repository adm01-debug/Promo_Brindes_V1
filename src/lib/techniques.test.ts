import { describe, expect, it } from 'vitest';
import { techniqueCards } from './techniques';

describe('techniqueCards (Z-149)', () => {
  it('sem conteudo nao inventa cartao', () => {
    expect(techniqueCards(null)).toEqual([]);
    expect(techniqueCards({ sku: '00001', atualizadoEm: '2026-12-01' })).toEqual([]);
  });

  it('nome amigavel do conteudo vence o id', () => {
    const cards = techniqueCards({ sku: '00001', atualizadoEm: '2026-12-01', tecnicas: [{ id: 'marca-laser', nomeAmigavel: 'Marcação a laser' }] });
    expect(cards[0]?.nome).toBe('Marcação a laser');
  });

  it('sem nome amigavel o id vira nome legivel', () => {
    const cards = techniqueCards({ sku: '00001', atualizadoEm: '2026-12-01', tecnicas: [{ id: 'hot_stamping' }] });
    expect(cards[0]?.nome).toBe('Hot stamping');
  });

  it('prazo, jargao e serve para so aparecem quando o conteudo traz', () => {
    const cards = techniqueCards({
      sku: '00001',
      atualizadoEm: '2026-12-01',
      tecnicas: [
        { id: 'silk', prazoDias: 1, servePara: 'Áreas chapadas', jargao: 'Tinta peneirada sobre o tecido.', serveParaLogoPequeno: true },
        { id: 'uv', prazoDias: 0 },
      ],
    });
    expect(cards[0]).toMatchObject({ prazo: '1 dia útil', servePara: 'Áreas chapadas', logoPequeno: true });
    expect(cards[1]).toMatchObject({ id: 'uv', prazo: undefined, servePara: undefined, jargao: undefined, logoPequeno: false });
  });

  it('prazo em dias vira dias uteis', () => {
    const cards = techniqueCards({ sku: '00001', atualizadoEm: '2026-12-01', tecnicas: [{ id: 'bordado', prazoDias: 5 }] });
    expect(cards[0]?.prazo).toBe('5 dias úteis');
  });
});
