import { describe, expect, it } from 'vitest';
import { NOVELTY_FEED_LIMIT, noveltyFeedItem, recentNovelties, WEEK_NOVELTY_DAYS } from './novelties';
import type { CatalogProduct } from '../types';

const NOW = Date.parse('2026-12-17T12:00:00.000Z');
const DAY = 86_400_000;

function product(id: string, createdAt: string | undefined, extra: Partial<CatalogProduct> = {}): CatalogProduct {
  return { id, name: id, imageUrl: `/${id}.png`, createdAt, ...extra } as unknown as CatalogProduct;
}

function daysAgo(days: number): string {
  return new Date(NOW - days * DAY).toISOString();
}

describe('recentNovelties (Z-287)', () => {
  it('a janela e a da semana, nao a dos 30 dias da badge', () => {
    expect(WEEK_NOVELTY_DAYS).toBe(7);
    const fresh = recentNovelties([product('novo', daysAgo(2)), product('antigo', daysAgo(20))], NOW);
    expect(fresh.map((item) => item.id)).toEqual(['novo']);
  });
  it('pega o limite exato da janela e recusa o instante seguinte', () => {
    const dentro = recentNovelties([product('dentro', daysAgo(WEEK_NOVELTY_DAYS))], NOW);
    const fora = recentNovelties([product('fora', daysAgo(WEEK_NOVELTY_DAYS + 0.01))], NOW);
    expect(dentro.map((item) => item.id)).toEqual(['dentro']);
    expect(fora).toEqual([]);
  });
  it('ordena da mais nova para a mais antiga e para em seis', () => {
    const pecas = Array.from({ length: NOVELTY_FEED_LIMIT + 3 }, (_, index) => product(`p${index}`, daysAgo(index + 1)));
    const fresh = recentNovelties(pecas, NOW);
    expect(fresh).toHaveLength(NOVELTY_FEED_LIMIT);
    expect(fresh.map((item) => item.id)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5']);
  });
  it('ignora peca sem foto, sem data e com data invalida', () => {
    const fresh = recentNovelties([
      product('sem-foto', daysAgo(1), { imageUrl: '' }),
      product('sem-data', undefined),
      product('invalida', 'ontem'),
      product('boa', daysAgo(1)),
    ], NOW);
    expect(fresh.map((item) => item.id)).toEqual(['boa']);
  });
});

describe('noveltyFeedItem (Z-287/K07)', () => {
  it('sem novidade na semana o bloco nao existe', () => {
    expect(noveltyFeedItem([product('antigo', daysAgo(30))], NOW)).toBeNull();
    expect(noveltyFeedItem([], NOW)).toBeNull();
  });
  it('sai com o contrato do feed e uma frase para uma peca so', () => {
    const item = noveltyFeedItem([product('unica', daysAgo(1))], NOW);
    expect(item).toMatchObject({
      kind: 'novidade',
      id: 'novidade-semana',
      title: 'Chegou esta semana',
      href: '/catalogo?perfil=novos&origem=novidades',
    });
    expect(item?.summary).toContain('Uma peca nova');
    expect(item?.products.map((peca) => peca.id)).toEqual(['unica']);
  });
  it('a frase conta as pecas quando a semana trouxe mais de uma', () => {
    const item = noveltyFeedItem([product('a', daysAgo(1)), product('b', daysAgo(3))], NOW);
    expect(item?.summary).toContain('2 pecas novas');
    expect(item?.products.map((peca) => peca.id)).toEqual(['a', 'b']);
  });
});
