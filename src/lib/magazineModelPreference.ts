import { MAGAZINE_MODEL_SPECS } from './pg4/magazine/models';
import { STORAGE_KEYS } from './storageKeys';

/** Os quatro modelos da revista, na ordem em que a previa os mostra. */
export const MAGAZINE_MODEL_IDS: string[] = Object.values(MAGAZINE_MODEL_SPECS).map((spec) => spec.id);

/** Modelo escolhido na previa; qualquer valor fora dos quatro cai no editorial. */
export function readMagazineModel(): string {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.magazineModel.name);
    return stored && MAGAZINE_MODEL_IDS.includes(stored) ? stored : 'editorial';
  } catch {
    return 'editorial';
  }
}

export function rememberMagazineModel(id: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.magazineModel.name, id);
  } catch {
    /* sem armazenamento: a previa continua funcionando */
  }
}