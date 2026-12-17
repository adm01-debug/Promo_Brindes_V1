/**
 * Z-289 · "Empresas do seu setor pedem..."
 *
 * A pessoa informa o setor; o servidor devolve o que a view agregada conta
 * (`api/sector-demand.ts`, piso de 5 pedidos). Sem setor, a função nem chama a
 * rede — e sem linha, a tela não mostra nada: nunca "sem dados ainda" no lugar
 * de prova social, que soaria como número inventado.
 */

export interface SectorDemandRow {
  sector: string;
  category: string;
  orders: number;
  windowDays: number;
}

export interface SectorDemand {
  sector: string;
  windowDays: number;
  rows: SectorDemandRow[];
  /** Frase pronta com a fonte, para a tela não reinventar o texto. */
  sentence: string | null;
}

export const SECTOR_DEMAND_ENDPOINT = '/api/sector-demand';
export const SECTOR_DEMAND_MIN_ORDERS = 5;

/** Nome legível da categoria: o slug do produto vira frase curta. */
export function categoryLabel(slug: string): string {
  return slug.replace(/-/g, ' ').replace(/^./, (letter) => letter.toUpperCase());
}

/** Frase aprovada da Z-289, com a fonte explícita. */
export function demandSentence(sector: string, rows: readonly SectorDemandRow[]): string | null {
  const top = rows[0];
  if (!top || top.orders < SECTOR_DEMAND_MIN_ORDERS) return null;
  const setor = sector.trim() || top.sector;
  return `Empresas de ${setor} pediram mais ${categoryLabel(top.category)} nos últimos 90 dias (fonte: pedidos da Promo).`;
}

export async function loadSectorDemand(sector: string, signal?: AbortSignal): Promise<SectorDemand | null> {
  const normalized = sector.trim();
  if (normalized.length < 2) return null;
  try {
    const query = new URLSearchParams({ sector: normalized });
    const response = await fetch(`${SECTOR_DEMAND_ENDPOINT}?${query.toString()}`, { signal, headers: { Accept: 'application/json' } });
    if (!response.ok) return null;
    const body = await response.json() as unknown;
    if (!body || typeof body !== 'object') return null;
    const raw = body as { sector?: unknown; windowDays?: unknown; rows?: unknown };
    const rows = Array.isArray(raw.rows) ? raw.rows.flatMap((item): SectorDemandRow[] => {
      const row = item as Record<string, unknown>;
      if (typeof row.category !== 'string' || typeof row.orders !== 'number') return [];
      return [{ sector: String(row.sector ?? normalized), category: row.category, orders: row.orders, windowDays: Number(row.windowDays) || 90 }];
    }) : [];
    const usable = rows.filter((row) => row.orders >= SECTOR_DEMAND_MIN_ORDERS);
    if (!usable.length) return null;
    return {
      sector: typeof raw.sector === 'string' ? raw.sector : normalized,
      windowDays: Number(raw.windowDays) || 90,
      rows: usable,
      sentence: demandSentence(normalized, usable),
    };
  } catch {
    return null;
  }
}
