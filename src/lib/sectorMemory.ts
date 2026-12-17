/**
 * Z-289 · O setor que a própria pessoa já informou
 *
 * Guardado só no aparelho, com escopo de origem (mesmo padrão de `localStore`).
 * Serve para a página do produto mostrar "empresas do seu setor pedem..." sem
 * perguntar de novo; quem nunca informou não vê nada.
 */

import { getLocal, removeLocal, setLocal } from './localStore';

export const SECTOR_MEMORY_KEY = 'sector:v1';
const MAX_LENGTH = 120;

export function rememberSector(value: string | undefined | null): void {
  const sector = (value ?? '').trim().slice(0, MAX_LENGTH);
  if (sector.length < 2) return;
  setLocal(SECTOR_MEMORY_KEY, sector);
}

export function rememberedSector(): string {
  const value = getLocal(SECTOR_MEMORY_KEY);
  return (value ?? '').trim().slice(0, MAX_LENGTH);
}

export function forgetSector(): void {
  removeLocal(SECTOR_MEMORY_KEY);
}
