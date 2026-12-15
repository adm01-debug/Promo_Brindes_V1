import { STORAGE_KEYS } from './storageKeys';
/**
 * N-001/N-002/N-006 do plano de navegação: a ficha de produto sabe de onde a
 * pessoa veio (busca, filtros e página) para devolvê-la à mesma lista.
 *
 * - O link para o produto leva `state.from` com o caminho de origem.
 * - A última lista vista fica em sessionStorage para quem chega à ficha sem
 *   estado (recarregou a página, abriu em nova aba a partir da lista, etc.).
 * - Só caminhos internos de listas conhecidas são aceitos: nada de URL externa
 *   nem de rotas privadas.
 */
const STORAGE_KEY = STORAGE_KEYS.lastList.name;
const LIST_PATH = /^\/(catalogo|catalogos|datas-comemorativas|montar-kit|ideias\/[a-z0-9-]+)?(?:\?[^#]*)?$/i;

export interface ProductLinkState {
  from: string;
}

export function isReturnableListPath(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 600 && value.startsWith('/') && !value.startsWith('//') && LIST_PATH.test(value);
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function rememberListLocation(path: string): void {
  if (!isReturnableListPath(path)) return;
  try { storage()?.setItem(STORAGE_KEY, path); } catch { /* armazenamento indisponível não bloqueia a navegação */ }
}

export function lastListLocation(): string | null {
  try {
    const value = storage()?.getItem(STORAGE_KEY);
    return isReturnableListPath(value) ? value : null;
  } catch {
    return null;
  }
}

/** Estado anexado aos links de produto a partir de uma lista. */
export function productLinkState(pathname: string, search: string): ProductLinkState | undefined {
  const from = `${pathname}${search}`;
  return isReturnableListPath(from) ? { from } : undefined;
}

/** Destino do retorno na ficha: origem explícita, depois a última lista, depois nada. */
export function resolveListReturn(state: unknown): string | null {
  const from = state && typeof state === 'object' ? (state as Partial<ProductLinkState>).from : undefined;
  if (isReturnableListPath(from)) return from;
  return lastListLocation();
}

/** Rótulo que nomeia o destino (N-024): "Voltar aos resultados" só quando há busca/filtro. */
export function listReturnLabel(path: string): string {
  if (path.startsWith('/catalogo?')) return 'Voltar aos resultados';
  if (path.startsWith('/catalogos')) return 'Voltar aos catálogos';
  if (path.startsWith('/datas-comemorativas')) return 'Voltar às datas';
  if (path.startsWith('/montar-kit')) return 'Voltar ao kit';
  if (path === '/ideias') return 'Voltar às ideias';
  if (path.startsWith('/ideias/')) return 'Voltar à ideia';
  if (path === '/' || path.startsWith('/?')) return 'Voltar ao início';
  return 'Voltar ao catálogo';
}
