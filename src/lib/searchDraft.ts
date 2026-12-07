import { STORAGE_KEYS } from './storageKeys';

// N-176: o termo digitado e não enviado vivia só em memória — recarregar ou duplicar
// a aba apagava o que a pessoa tinha escrito. O rascunho fica na sessão (não é dado
// pessoal registrado, e some ao fechar a aba), gravado com atraso curto.
const STORAGE_KEY = STORAGE_KEYS.searchDraft.name;
const MAX_LENGTH = 120;
const DELAY_MS = 400;

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function readSearchDraft(): string {
  try {
    const value = storage()?.getItem(STORAGE_KEY) || '';
    return value.length <= MAX_LENGTH ? value : '';
  } catch {
    return '';
  }
}

export function writeSearchDraft(value: string): void {
  try {
    const store = storage();
    if (!store) return;
    if (value.trim()) store.setItem(STORAGE_KEY, value.slice(0, MAX_LENGTH));
    else store.removeItem(STORAGE_KEY);
  } catch {
    // Armazenamento bloqueado: o rascunho só não persiste.
  }
}

/** Grava com atraso curto; devolver a função cancela a gravação pendente. */
export function scheduleSearchDraft(value: string): () => void {
  const handle = setTimeout(() => writeSearchDraft(value), DELAY_MS);
  return () => clearTimeout(handle);
}
