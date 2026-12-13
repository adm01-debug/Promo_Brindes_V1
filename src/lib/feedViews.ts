import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-075: o item só conta visualização depois de ficar um segundo na tela. Rolar
 * rápido pelo feed não infla o funil e o número bate com o que o visitante viu.
 */
export const FEED_VIEW_DWELL_MS = 1000;

/** Teto do que a sessão lembra: o feed raramente passa disso e o storage não cresce sem fim. */
const FEED_VIEW_MEMORY_LIMIT = 200;

let memory: Set<string> | null = null;

function sessionStorageSafe(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function seen(): Set<string> {
  if (memory) return memory;
  const found = new Set<string>();
  try {
    const raw = sessionStorageSafe()?.getItem(STORAGE_KEYS.feedViewed.name);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) for (const id of parsed) if (typeof id === 'string') found.add(id);
    }
  } catch {
    // Sessão sem storage (modo privado antigo) segue com a memória desta aba.
  }
  memory = found;
  return found;
}

/** Se o item já contou visualização nesta sessão (memória + sessionStorage). */
export function hasSeenFeedItem(id: string): boolean {
  return seen().has(id);
}

/** Marca o item como visto antes de emitir o evento, para StrictMode não dobrar. */
export function markFeedItemSeen(id: string): void {
  const current = seen();
  if (current.has(id)) return;
  current.add(id);
  try {
    const kept = [...current].slice(-FEED_VIEW_MEMORY_LIMIT);
    sessionStorageSafe()?.setItem(STORAGE_KEYS.feedViewed.name, JSON.stringify(kept));
  } catch {
    // Sem storage a memória da aba continua valendo.
  }
}

/** Z-013: a limpeza de dados do titular esquece o que já foi medido. */
export function clearFeedViews(): void {
  memory = null;
  try {
    sessionStorageSafe()?.removeItem(STORAGE_KEYS.feedViewed.name);
  } catch {
    // Sem storage não há o que apagar.
  }
}

/** Teste: descarta só a memória do módulo, sem tocar no storage. */
export function resetFeedViewsForTests(): void {
  memory = null;
}