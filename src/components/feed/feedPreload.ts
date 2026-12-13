import type { FeedItem } from './feedItems';

/**
 * Z-070: chegada sem salto. O item seguinte tem o poster e o primeiro video
 * pedidos antes de o visitante rolar, e a memoria fica presa a dois videos.
 */
export const MAX_PRELOADED_VIDEOS = 2;

const posters = new Map<string, HTMLImageElement>();
const videos = new Map<string, HTMLVideoElement>();

export function feedMediaOf(item: FeedItem): { poster?: string; video?: string } {
  if (item.kind === 'bastidores') return { poster: item.posterUrl, video: item.videoUrl };
  if (item.kind === 'produto') return { poster: item.product.imageUrl || item.product.images[0] };
  if (item.kind === 'ideia') return { poster: item.products?.[0]?.imageUrl };
  return {};
}

function loadPoster(url: string) {
  if (typeof Image === 'undefined' || posters.has(url)) return;
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  posters.set(url, image);
}

function loadVideo(url: string) {
  if (typeof document === 'undefined' || videos.has(url)) return;
  const element = document.createElement('video');
  element.muted = true;
  element.playsInline = true;
  element.preload = 'metadata';
  element.src = url;
  if (typeof element.load === 'function') element.load();
  videos.set(url, element);
}

/**
 * Mantem so o item atual e o seguinte. Sair da janela solta o que estava
 * carregado: com 200 itens na lista a memoria nao cresce com a rolagem.
 */
export function preloadFeedWindow(items: FeedItem[], activeIndex: number): { posters: string[]; videos: string[] } {
  const targets = [activeIndex, activeIndex + 1]
    .map((index) => items[index])
    .filter((item): item is FeedItem => Boolean(item))
    .map(feedMediaOf);
  const keepPosters = new Set(targets.map((target) => target.poster).filter((url): url is string => Boolean(url)));
  const keepVideos = [...new Set(targets.map((target) => target.video).filter((url): url is string => Boolean(url)))]
    .slice(0, MAX_PRELOADED_VIDEOS);

  for (const url of [...posters.keys()]) if (!keepPosters.has(url)) posters.delete(url);
  for (const url of [...videos.keys()]) if (!keepVideos.includes(url)) videos.delete(url);

  keepPosters.forEach(loadPoster);
  keepVideos.forEach(loadVideo);

  return preloadedFeedMedia();
}

export function preloadedFeedMedia(): { posters: string[]; videos: string[] } {
  return { posters: [...posters.keys()], videos: [...videos.keys()] };
}

export function resetFeedPreload(): void {
  posters.clear();
  videos.clear();
}
