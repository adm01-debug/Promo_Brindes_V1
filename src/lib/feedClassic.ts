import { STORAGE_KEYS } from './storageKeys';

/**
 * Z-080: quem pede a versao classica no celular continua nela por 7 dias. Sem a
 * memoria, o feed volta a cada recarga e a pessoa nao reencontra o site de
 * sempre. `?classico=1` liga a escolha e `?classico=0` desliga ? a saida existe
 * para ninguem ficar preso na versao classica sem saber como voltar.
 */
export const CLASSIC_PREFERENCE_DAYS = 7;
export const CLASSIC_PREFERENCE_MS = CLASSIC_PREFERENCE_DAYS * 24 * 60 * 60 * 1000;

interface ClassicPreference {
  until: number;
}

function classicStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** `1`/`true` liga, `0`/`false` desliga; ausencia (ou valor estranho) nao decide. */
export function classicFromQuery(search: string): boolean | null {
  const value = new URLSearchParams(search).get('classico');
  if (value === '1' || value === 'true') return true;
  if (value === '0' || value === 'false') return false;
  return null;
}

export function readClassicPreference(now: number = Date.now()): boolean {
  const storage = classicStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(STORAGE_KEYS.feedClassic.name);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as ClassicPreference;
    if (typeof parsed?.until !== 'number' || parsed.until <= now) {
      storage.removeItem(STORAGE_KEYS.feedClassic.name);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function setClassicPreference(now: number = Date.now()): void {
  const storage = classicStorage();
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEYS.feedClassic.name, JSON.stringify({ until: now + CLASSIC_PREFERENCE_MS }));
  } catch {
    // Sem armazenamento (modo privado ou quota cheia) a escolha vale so nesta visita.
  }
}

export function clearClassicPreference(): void {
  const storage = classicStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEYS.feedClassic.name);
  } catch {
    // idem `setClassicPreference`.
  }
}

/**
 * Decide entre a home classica e o feed e grava a escolha quando ela veio da URL.
 * Roda na montagem do gate: com `?classico=1` a home classica aparece nesta
 * visita e nas seguintes ate a janela de 7 dias vencer.
 */
export function resolveClassicMode(search: string, now: number = Date.now()): boolean {
  const fromQuery = classicFromQuery(search);
  if (fromQuery === true) setClassicPreference(now);
  if (fromQuery === false) clearClassicPreference();
  if (fromQuery !== null) return fromQuery;
  return readClassicPreference(now);
}
