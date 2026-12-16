import type { TechniqueGroup } from '../analytics';

/**
 * Z-247: o grupo da técnica é decidido pelo catálogo; a técnica exata nunca vai
 * no evento de analytics.
 */
export function techniqueGroup(techniqueId: string | null | undefined): TechniqueGroup {
  const id = (techniqueId ?? '').toLowerCase();
  if (/bordad|embroider/.test(id)) return 'bordado';
  if (/laser|grav/.test(id)) return 'gravacao';
  if (/silk|serigraf|tampograf|pad-|sublima|digital|transfer|uv|hot|stamp|doming|offset|flexo|print/.test(id)) return 'impressao';
  return 'outra';
}
