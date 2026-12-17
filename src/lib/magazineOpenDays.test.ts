import { describe, expect, it, vi } from 'vitest';
import { listMyMagazines } from './magazines';
import { magazineOpenDay, magazineOpensInDays, magazineRecentOpensLabel } from './magazineOpenDays';

describe('magazineOpenDays (Z-203)', () => {
  const hoje = '2026-12-17';

  it('soma só a janela pedida, incluindo hoje', () => {
    const dias = { '2026-12-10': 4, '2026-12-11': 1, '2026-12-16': 2, '2026-12-17': 3 };
    expect(magazineOpensInDays(dias, 7, hoje)).toBe(6);
    expect(magazineOpensInDays(dias, 1, hoje)).toBe(3);
    expect(magazineOpensInDays(dias, 30, hoje)).toBe(10);
  });

  it('ignora dia futuro e valor inválido', () => {
    expect(magazineOpensInDays({ '2026-12-18': 9, '2026-12-17': 1 }, 7, hoje)).toBe(1);
    expect(magazineOpensInDays({ '2026-12-17': Number.NaN }, 7, hoje)).toBe(0);
    expect(magazineOpensInDays(null, 7, hoje)).toBe(0);
  });

  it('frase só aparece quando houve abertura', () => {
    expect(magazineRecentOpensLabel({}, 7, hoje)).toBe('');
    expect(magazineRecentOpensLabel({ '2026-12-16': 1 }, 7, hoje)).toBe('1 abertura nos últimos 7 dias');
    expect(magazineRecentOpensLabel({ '2026-12-16': 5 }, 7, hoje)).toBe('5 aberturas nos últimos 7 dias');
  });

  it('usa o dia comercial de São Paulo', () => {
    // 2026-12-18T02:00Z ainda é 17/12 em São Paulo.
    expect(magazineOpenDay(new Date('2026-12-18T02:00:00.000Z'))).toBe('2026-12-17');
  });
});

describe('listMyMagazines (Z-203)', () => {
  it('traz openDays e descarta dia ou valor inválido', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [{
        id: 'mag-1', nome: 'Campanha', modelo: 'editorial', openCount: 2, lastOpenAt: null,
        openDays: { '2026-12-16': '1', '2026-12-17': 1.9, 'ontem': 5, '2026-12-15': -1 },
        itemCount: 1, hasLink: false, branding: null, archived: false,
        createdAt: '2026-12-14T00:00:00.000Z', updatedAt: '2026-12-14T00:00:00.000Z',
      }],
      error: null,
    });
    vi.doMock('./siteSupabase', () => ({ siteSupabase: { rpc: (...args: unknown[]) => { const p = rpc(...args) as Promise<unknown>; return Object.assign(p, { abortSignal: () => p }); } } }));
    vi.resetModules();
    const { listMyMagazines: lista } = await import('./magazines');
    const [revista] = await lista();
    expect(revista?.openDays).toEqual({ '2026-12-16': 1, '2026-12-17': 1 });
  });
});
