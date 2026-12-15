export interface ScrollRestorationAdapter {
  currentY(): number;
  maxY(): number;
  scrollTo(top: number): void;
  requestFrame(callback: FrameRequestCallback): number;
  cancelFrame(id: number): void;
  now(): number;
}

const DEFAULT_MAX_WAIT_MS = 1_500;
const POSITION_TOLERANCE_PX = 2;

/**
 * Restaura uma posição salva mesmo quando uma rota lazy ainda está aumentando a
 * altura do documento. O primeiro scroll usa o máximo disponível e os frames
 * seguintes completam a restauração assim que o conteúdo chega. Qualquer gesto
 * explícito da pessoa cancela o processo no componente chamador.
 */
export function restoreScrollPosition(
  target: number,
  adapter: ScrollRestorationAdapter,
  maxWaitMs = DEFAULT_MAX_WAIT_MS,
): () => void {
  const safeTarget = Math.max(0, Math.round(target));
  const startedAt = adapter.now();
  let frame: number | undefined;
  let cancelled = false;

  const restore = () => {
    if (cancelled) return;
    const reachable = Math.min(safeTarget, Math.max(0, adapter.maxY()));
    adapter.scrollTo(reachable);
    const targetReached = Math.abs(adapter.currentY() - safeTarget) <= POSITION_TOLERANCE_PX;
    if (!targetReached && adapter.now() - startedAt < maxWaitMs) {
      frame = adapter.requestFrame(restore);
    }
  };

  restore();
  return () => {
    cancelled = true;
    if (frame !== undefined) adapter.cancelFrame(frame);
  };
}

export function browserScrollRestorationAdapter(): ScrollRestorationAdapter {
  return {
    currentY: () => window.scrollY,
    maxY: () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    scrollTo: (top) => window.scrollTo({ top, behavior: 'auto' }),
    requestFrame: (callback) => window.requestAnimationFrame(callback),
    cancelFrame: (id) => window.cancelAnimationFrame(id),
    now: () => performance.now(),
  };
}

const SESSION_KEY = 'promo:scroll-positions';
const SESSION_LIMIT = 40;

function sessionStorageOrNull(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * N-019 — memória de rolagem que sobrevive a recarregar a página e a uma volta
 * de fora do site. O mapa em memória de `ScrollManager` some no recarregamento;
 * esta cópia por chave de localização mora no armazenamento da sessão e é
 * apagada quando a aba é fechada.
 */
export function loadScrollPositions(): Map<string, number> {
  const positions = new Map<string, number>();
  const storage = sessionStorageOrNull();
  if (!storage) return positions;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return positions;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return positions;
    Object.entries(parsed as Record<string, unknown>).forEach(([key, value]) => {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) positions.set(key, value);
    });
  } catch {
    // Conteúdo corrompido ou armazenamento bloqueado: começa vazio.
  }
  return positions;
}

export function saveScrollPositions(positions: Map<string, number>): void {
  const storage = sessionStorageOrNull();
  if (!storage) return;
  try {
    const trimmed = [...positions.entries()].slice(-SESSION_LIMIT);
    storage.setItem(SESSION_KEY, JSON.stringify(Object.fromEntries(trimmed)));
  } catch {
    // Modo privado com cota cheia: perder a memória é aceitável.
  }
}
