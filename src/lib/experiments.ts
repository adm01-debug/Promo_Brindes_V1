// N-199: experimentos sem servidor. A faixa sai do identificador local do
// visitante por hash (FNV-1a), então a mesma pessoa vê sempre a mesma
// variante e o resultado não depende de sorteio por requisição. Desligado por
// padrão: sem VITE_EXPERIMENTS_ENABLED=true nenhum evento ganha a propriedade.
import { STORAGE_KEYS } from './storageKeys';

export type ExperimentCohort = 'a' | 'b';

const VISITOR_KEY = STORAGE_KEYS.experimentVisitor.name;

export function experimentsEnabled(): boolean {
  return import.meta.env?.VITE_EXPERIMENTS_ENABLED === 'true';
}

/** FNV-1a de 32 bits: barato, estável e sem guardar histórico. */
export function cohortFor(visitorId: string): ExperimentCohort {
  let hash = 0x811c9dc5;
  for (let index = 0; index < visitorId.length; index += 1) {
    hash ^= visitorId.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % 2 === 0 ? 'a' : 'b';
}

function readVisitorId(): string | null {
  // Armazenamento bloqueado lança na leitura do global, não só na escrita.
  try {
    const stored = localStorage.getItem(VISITOR_KEY);
    if (stored) return stored;
    const created = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `v-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    return null;
  }
}

export function experimentCohort(): ExperimentCohort | null {
  if (!experimentsEnabled()) return null;
  const visitorId = readVisitorId();
  return visitorId ? cohortFor(visitorId) : null;
}

/** Propriedade anexada a todo evento de funil enquanto houver experimento ligado. */
export function experimentProperties(): { experiment_cohort?: ExperimentCohort } {
  const cohort = experimentCohort();
  return cohort ? { experiment_cohort: cohort } : {};
}
