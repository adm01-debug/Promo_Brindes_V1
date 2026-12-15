import type { ProductColor } from '../types';
import type { FeedItem } from '../components/feed/feedItems';
import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-074: o feed aprende dentro da visita, sem servidor. Cada item visto por 3 s,
 * guardado ou aberto deixa um ponto por categoria, material e cor; os itens
 * seguintes sao reordenados por afinidade, com teto de itens parecidos para nao
 * virar bolha. Nada sai do navegador: a memoria vive em `sessionStorage` da aba.
 */

/** Tempo de leitura que conta como "vi este item". */
export const FEED_DWELL_MS = 3000;
/** Quantas posicoes da frente sao reordenadas de cada vez. */
export const FEED_RANK_WINDOW = 10;
/** Teto de itens parecidos na janela reordenada (diversidade). */
export const FEED_SIMILAR_CEILING = 0.4;
/** Peso de cada sinal no perfil; categoria vale mais que cor. */
const SIGNAL_WEIGHT = { categoria: 3, material: 2, cor: 1 } as const;
const MAX_SIGNAL_COUNT = 20;

export type FeedAffinitySignal = keyof typeof SIGNAL_WEIGHT;

export interface FeedAffinityAttributes {
  categoria?: string;
  material?: string;
  cor?: string;
}

export type FeedAffinityProfile = Record<FeedAffinitySignal, Record<string, number>>;

export function emptyFeedAffinityProfile(): FeedAffinityProfile {
  return { categoria: {}, material: {}, cor: {} };
}

function normalizeLabel(value: string | null | undefined): string | undefined {
  if (typeof value !== 'string') return undefined;
  const clean = value.trim().replace(/\s+/g, ' ').toLowerCase();
  return clean ? clean.slice(0, 60) : undefined;
}

/** Atributos que o feed compara. Item de ideia, kit ou pergunta nao tem perfil. */
export function feedAffinityAttributes(item: FeedItem): FeedAffinityAttributes {
  if (item.kind !== 'produto') return {};
  const product = item.product;
  const color: ProductColor | undefined = product.colors?.[0];
  return {
    categoria: normalizeLabel(item.categoryName) ?? normalizeLabel(product.categoryId),
    material: normalizeLabel(product.materials?.[0]),
    cor: normalizeLabel(color?.name),
  };
}

export function feedAffinityIsEmpty(profile: FeedAffinityProfile): boolean {
  return (Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[])
    .every((signal) => Object.keys(profile[signal] ?? {}).length === 0);
}

/** Devolve um perfil novo: nao mutar mantem o estado do React previsivel. */
export function recordFeedAffinity(profile: FeedAffinityProfile, item: FeedItem, weight = 1): FeedAffinityProfile {
  if (weight <= 0) return profile;
  const attributes = feedAffinityAttributes(item);
  const next: FeedAffinityProfile = {
    categoria: { ...profile.categoria },
    material: { ...profile.material },
    cor: { ...profile.cor },
  };
  for (const signal of Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) {
    const value = attributes[signal];
    if (!value) continue;
    next[signal][value] = Math.min(MAX_SIGNAL_COUNT, (next[signal][value] ?? 0) + weight);
  }
  return next;
}

/** Afinidade do item com o que ja foi visto; zero significa "nada parecido". */
export function feedAffinityScore(profile: FeedAffinityProfile, item: FeedItem): number {
  const attributes = feedAffinityAttributes(item);
  let score = 0;
  for (const signal of Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) {
    const value = attributes[signal];
    if (!value) continue;
    score += (profile[signal]?.[value] ?? 0) * SIGNAL_WEIGHT[signal];
  }
  return score;
}

/**
 * Reordena somente a cauda (o que ainda nao foi visto). A janela da frente
 * aceita no maximo 40% de itens parecidos; o resto entra na ordem original, e a
 * cauda depois da janela fica intacta. Historico vazio = ordem original.
 */
export function rankFeedTail<T extends FeedItem>(tail: readonly T[], profile: FeedAffinityProfile): T[] {
  const all = tail.slice();
  if (all.length < 2 || feedAffinityIsEmpty(profile)) return all;
  const windowSize = Math.min(all.length, FEED_RANK_WINDOW);
  const maxSimilar = Math.max(1, Math.floor(windowSize * FEED_SIMILAR_CEILING));
  const scored = all.map((item, index) => ({ index, score: feedAffinityScore(profile, item) }));
  const similar = scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  const neutral = scored.filter((entry) => entry.score === 0);
  const picked = [...similar.slice(0, maxSimilar), ...neutral].slice(0, windowSize).map((entry) => entry.index);
  const head = picked.map((index) => all[index] as T);
  const rest = all.filter((_, index) => !picked.includes(index));
  return [...head, ...rest];
}

function parseProfile(raw: string | null): FeedAffinityProfile {
  if (!raw) return emptyFeedAffinityProfile();
  try {
    const parsed = JSON.parse(raw) as Partial<FeedAffinityProfile>;
    const profile = emptyFeedAffinityProfile();
    for (const signal of Object.keys(SIGNAL_WEIGHT) as FeedAffinitySignal[]) {
      const source = parsed?.[signal];
      if (!source || typeof source !== 'object') continue;
      for (const [label, count] of Object.entries(source)) {
        if (typeof count !== 'number' || !Number.isFinite(count) || count <= 0) continue;
        profile[signal][label] = Math.min(MAX_SIGNAL_COUNT, Math.floor(count));
      }
    }
    return profile;
  } catch {
    return emptyFeedAffinityProfile();
  }
}

export function readFeedAffinityProfile(): FeedAffinityProfile {
  if (typeof window === 'undefined') return emptyFeedAffinityProfile();
  try {
    return parseProfile(window.sessionStorage.getItem(STORAGE_KEYS.feedAffinity.name));
  } catch {
    return emptyFeedAffinityProfile();
  }
}

export function writeFeedAffinityProfile(profile: FeedAffinityProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEYS.feedAffinity.name, JSON.stringify(profile));
  } catch {
    // Sem armazenamento (modo privado) o ranking vale so para esta montagem.
  }
}

/** Botao "apagar meus dados locais" (personalDataReset). */
export function clearFeedAffinityProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEYS.feedAffinity.name);
  } catch {
    // nada a fazer
  }
}
