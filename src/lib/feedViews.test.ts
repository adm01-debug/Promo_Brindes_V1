import { beforeEach, describe, expect, it } from 'vitest';
import {
  FEED_VIEW_DWELL_MS,
  clearFeedViews,
  hasSeenFeedItem,
  markFeedItemSeen,
  resetFeedViewsForTests,
} from './feedViews';
import { STORAGE_KEYS } from './storageKeys';

describe('memoria de visualizacao do feed (Z-075)', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetFeedViewsForTests();
  });

  it('conta uma vez por item, mesmo chamando de novo', () => {
    expect(hasSeenFeedItem('a')).toBe(false);
    markFeedItemSeen('a');
    markFeedItemSeen('a');
    expect(hasSeenFeedItem('a')).toBe(true);
    expect(hasSeenFeedItem('b')).toBe(false);
  });

  it('sobrevive ao remonte da mesma sessao, lendo o sessionStorage', () => {
    markFeedItemSeen('a');
    resetFeedViewsForTests();
    expect(hasSeenFeedItem('a')).toBe(true);
  });

  it('guarda no maximo 200 itens e mantem os mais recentes', () => {
    for (let index = 0; index < 205; index += 1) markFeedItemSeen(`item-${index}`);
    const raw = JSON.parse(window.sessionStorage.getItem(STORAGE_KEYS.feedViewed.name) ?? '[]') as string[];
    expect(raw).toHaveLength(200);
    expect(raw).toContain('item-204');
    expect(raw).not.toContain('item-0');
  });

  it('a limpeza de dados do titular apaga a memoria', () => {
    markFeedItemSeen('a');
    clearFeedViews();
    expect(hasSeenFeedItem('a')).toBe(false);
    expect(window.sessionStorage.getItem(STORAGE_KEYS.feedViewed.name)).toBeNull();
  });

  it('espera um segundo antes de contar', () => {
    expect(FEED_VIEW_DWELL_MS).toBe(1000);
  });
});