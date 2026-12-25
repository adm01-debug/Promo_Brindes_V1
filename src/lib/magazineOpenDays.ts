/**
 * Z-203: abertura da revista por link, por dia. `openCount` é o total desde a
 * criação e não responde "está sendo usada esta semana?"; `openDays` responde.
 */

/** Data comercial de São Paulo (YYYY-MM-DD), igual à usada por increment_magazine_open. */
export function magazineOpenDay(value: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value);
  const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

/** Soma as aberturas dos últimos `dias` dias (inclui hoje), sem contar dias futuros. */
export function magazineOpensInDays(
  openDays: Record<string, number> | null | undefined,
  dias = 7,
  today = magazineOpenDay(),
): number {
  if (!openDays) return 0;
  const limite = new Date(`${today}T00:00:00.000Z`);
  limite.setUTCDate(limite.getUTCDate() - Math.max(1, Math.trunc(dias)) + 1);
  const desde = limite.toISOString().slice(0, 10);
  let total = 0;
  for (const [dia, quantidade] of Object.entries(openDays)) {
    if (dia < desde || dia > today) continue;
    if (Number.isFinite(quantidade) && quantidade > 0) total += Math.trunc(quantidade);
  }
  return total;
}

/** Frase curta para a lista: "2 aberturas nos últimos 7 dias"; vazia sem aberturas. */
export function magazineRecentOpensLabel(
  openDays: Record<string, number> | null | undefined,
  dias = 7,
  today = magazineOpenDay(),
): string {
  const total = magazineOpensInDays(openDays, dias, today);
  if (!total) return '';
  return total === 1 ? `1 abertura nos últimos ${dias} dias` : `${total} aberturas nos últimos ${dias} dias`;
}
