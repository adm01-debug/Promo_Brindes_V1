import { STORAGE_KEYS } from './storageKeys';

// N-170: o termo buscado some quando a pessoa sai da página, então quem volta ao
// site refaz a mesma pesquisa. Guarda os últimos termos no navegador (não é dado
// pessoal: é o termo do catálogo), com teto para não crescer sem limite.
const STORAGE_KEY = STORAGE_KEYS.recentSearches.name;
export const MAX_RECENT_SEARCHES = 5;
const MAX_LENGTH = 60;

function store(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readRecentSearches(): string[] {
  const storage = store();
  if (!storage) return [];
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => {
        const key = item.toLocaleLowerCase('pt-BR');
        if (!item || item.length > MAX_LENGTH || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

function writeRecentSearches(terms: string[]): string[] {
  const storage = store();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(terms));
    } catch {
      // Armazenamento cheio ou bloqueado: a lista só não persiste.
    }
  }
  return terms;
}

export function saveRecentSearch(term: string): string[] {
  const clean = term.trim().slice(0, MAX_LENGTH);
  const current = readRecentSearches();
  if (!clean) return current;
  const key = clean.toLocaleLowerCase('pt-BR');
  return writeRecentSearches([clean, ...current.filter((item) => item.toLocaleLowerCase('pt-BR') !== key)].slice(0, MAX_RECENT_SEARCHES));
}

export function clearRecentSearches(): void {
  writeRecentSearches([]);
}
