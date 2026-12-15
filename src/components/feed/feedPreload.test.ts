import { afterEach, describe, expect, it } from 'vitest';
import {
  MAX_PRELOADED_VIDEOS,
  feedMediaOf,
  preloadFeedWindow,
  preloadedFeedMedia,
  resetFeedPreload,
} from './feedPreload';
import type { FeedItem } from './feedItems';

function behindTheScenes(index: number): FeedItem {
  return {
    kind: 'bastidores',
    id: `bts-${index}`,
    title: `Bastidores ${index}`,
    line: 'Como fazemos',
    videoUrl: `https://cdn.test/video-${index}.mp4`,
    posterUrl: `https://cdn.test/poster-${index}.jpg`,
  };
}

function product(index: number): FeedItem {
  return {
    kind: 'produto',
    id: `produto-${index}`,
    product: { id: `p-${index}`, imageUrl: `https://cdn.test/foto-${index}.jpg`, images: [] },
  } as unknown as FeedItem;
}

afterEach(() => resetFeedPreload());

describe('preloadFeedWindow (Z-070)', () => {
  it('pede poster e video do item atual e do seguinte', () => {
    const items = [behindTheScenes(0), behindTheScenes(1), behindTheScenes(2)];
    const kept = preloadFeedWindow(items, 0);
    expect(kept.posters).toEqual(['https://cdn.test/poster-0.jpg', 'https://cdn.test/poster-1.jpg']);
    expect(kept.videos).toEqual(['https://cdn.test/video-0.mp4', 'https://cdn.test/video-1.mp4']);
  });

  it('nao passa de dois videos em memoria ao rolar 200 itens', () => {
    const items = Array.from({ length: 200 }, (_, index) => behindTheScenes(index));
    for (let index = 0; index < items.length; index += 1) {
      const kept = preloadFeedWindow(items, index);
      expect(kept.videos.length).toBeLessThanOrEqual(MAX_PRELOADED_VIDEOS);
      expect(kept.posters.length).toBeLessThanOrEqual(MAX_PRELOADED_VIDEOS);
      const allowed = [index, index + 1]
        .filter((next) => next < items.length)
        .flatMap((next) => [`https://cdn.test/video-${next}.mp4`, `https://cdn.test/poster-${next}.jpg`]);
      for (const url of [...kept.videos, ...kept.posters]) expect(allowed).toContain(url);
    }
  });

  it('mantem so a janela corrente, soltando o que ficou para tras', () => {
    const items = Array.from({ length: 200 }, (_, index) => behindTheScenes(index));
    preloadFeedWindow(items, 10);
    const kept = preloadFeedWindow(items, 100);
    expect(kept.videos).toEqual(['https://cdn.test/video-100.mp4', 'https://cdn.test/video-101.mp4']);
    expect(kept.posters).toEqual(['https://cdn.test/poster-100.jpg', 'https://cdn.test/poster-101.jpg']);
  });

  it('no fim da lista nao inventa item seguinte', () => {
    const items = [behindTheScenes(0), behindTheScenes(1)];
    const kept = preloadFeedWindow(items, 1);
    expect(kept.videos).toEqual(['https://cdn.test/video-1.mp4']);
  });

  it('pede a foto do produto e da ideia e ignora item sem midia', () => {
    expect(feedMediaOf(product(0))).toEqual({ poster: 'https://cdn.test/foto-0.jpg', video: undefined });
    expect(feedMediaOf({ kind: 'pergunta', id: 'q', question: '', options: [], skipHref: '/' } as FeedItem)).toEqual({});
    const items = [behindTheScenes(0), product(1)];
    const kept = preloadFeedWindow(items, 1);
    expect(kept.posters).toEqual(['https://cdn.test/foto-1.jpg']);
    expect(kept.videos).toEqual([]);
  });

  it('esvazia a memoria no reinicio', () => {
    preloadFeedWindow([behindTheScenes(0)], 0);
    resetFeedPreload();
    expect(preloadedFeedMedia()).toEqual({ posters: [], videos: [] });
  });
});
