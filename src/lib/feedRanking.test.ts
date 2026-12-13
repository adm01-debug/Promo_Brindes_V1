// Z-074: o ranking da visita precisa provar tres coisas: historico vazio nao
// mexe na ordem, afinidade sobe item parecido, e o teto de 40% segura a bolha.
import { beforeEach, describe, expect, it } from 'vitest';
import type { FeedItem } from '../components/feed/feedItems';
import type { CatalogProduct } from '../types';
import {
  clearFeedAffinityProfile,
  emptyFeedAffinityProfile,
  feedAffinityAttributes,
  feedAffinityScore,
  rankFeedTail,
  readFeedAffinityProfile,
  recordFeedAffinity,
  writeFeedAffinityProfile,
  FEED_DWELL_MS,
  FEED_RANK_WINDOW,
  FEED_SIMILAR_CEILING,
} from './feedRanking';

function product(id: string, options: { category?: string; material?: string; color?: string } = {}): CatalogProduct {
  return {
    id,
    name: `Produto ${id}`,
    slug: id,
    categoryId: options.category ?? 'categoria',
    colors: [{ name: options.color ?? 'azul', hex: '#0033a0' }],
    materials: [options.material ?? 'metal'],
  } as CatalogProduct;
}

function feedItem(id: string, options: { category?: string; material?: string; color?: string } = {}): FeedItem {
  return { kind: 'produto', id, product: product(id, options), categoryName: options.category ?? 'categoria' };
}

function idea(id: string): FeedItem {
  return { kind: 'ideia', id, title: `Ideia ${id}`, summary: 'resumo', href: `/ideia/${id}` };
}

describe('ranking local da visita (Z-074)', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('mantem a ordem inicial quando o historico esta vazio', () => {
    const tail = [feedItem('a'), feedItem('b'), feedItem('c'), idea('d')];
    expect(rankFeedTail(tail, emptyFeedAffinityProfile())).toEqual(tail);
    expect(FEED_DWELL_MS).toBe(3000);
  });

  it('sobe para a frente o item parecido com o que foi visto', () => {
    const seen = feedItem('visto', { category: 'canecas', material: 'ceramica', color: 'branco' });
    const profile = recordFeedAffinity(emptyFeedAffinityProfile(), seen);
    const tail = [feedItem('longe', { category: 'tecnologia' }), feedItem('perto', { category: 'canecas' })];
    const ranked = rankFeedTail(tail, profile);
    expect(ranked[0]?.id).toBe('perto');
    expect(ranked).toHaveLength(2);
  });

  it('nao deixa mais de 40% de itens parecidos na janela da frente', () => {
    const profile = recordFeedAffinity(emptyFeedAffinityProfile(), feedItem('visto', { category: 'canecas' }), 4);
    const tail = Array.from({ length: FEED_RANK_WINDOW }, (_, index) => feedItem(`p${index}`, { category: 'canecas' }));
    for (let index = 0; index < FEED_RANK_WINDOW; index += 1) {
      tail.push(feedItem(`n${index}`, { category: 'tecnologia', material: 'vidro', color: 'verde' }));
    }
    const ranked = rankFeedTail(tail, profile);
    const windowSize = Math.min(tail.length, FEED_RANK_WINDOW);
    const similar = ranked.slice(0, windowSize).filter((item) => feedAffinityScore(profile, item) > 0);
    expect(similar.length).toBeLessThanOrEqual(Math.max(1, Math.floor(windowSize * FEED_SIMILAR_CEILING)));
    expect(ranked.map((item) => item.id).sort()).toEqual(tail.map((item) => item.id).sort());
  });

  it('nao inventa afinidade para item sem atributos', () => {
    const profile = recordFeedAffinity(emptyFeedAffinityProfile(), idea('qualquer'));
    expect(feedAffinityScore(profile, idea('outra'))).toBe(0);
    expect(feedAffinityAttributes(idea('outra'))).toEqual({});
  });

  it('guarda o perfil na aba e sabe apagar', () => {
    const profile = recordFeedAffinity(emptyFeedAffinityProfile(), feedItem('visto', { category: 'Canecas' }), 2);
    writeFeedAffinityProfile(profile);
    expect(readFeedAffinityProfile().categoria['canecas'] ?? 0).toBe(2);
    clearFeedAffinityProfile();
    expect(readFeedAffinityProfile()).toEqual(emptyFeedAffinityProfile());
  });
});
