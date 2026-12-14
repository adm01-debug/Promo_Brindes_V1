/**
 * Z-281 / Z-283: os cartoes de tendencia vivem em
 * \`content/tendencias/<data>-<slug>.json\` (esquema em
 * \`content/schema/tendencia.schema.json\`, conferido pelo \`content:check\`).
 * Este modulo so le, descarta o que ja venceu e resolve a proxima data dos
 * cartoes recorrentes — a pagina \`/tendencias\` nao guarda regra propria.
 */
import { saoPauloToday } from './commemorativeDates';

const TREND_FILES = import.meta.glob<string>('../../content/tendencias/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export interface TrendSource {
  url: string;
  nome: string;
  data: string;
}

export interface TrendRecurrence {
  mes: number;
  dia: number;
}

export interface TrendCard {
  id: string;
  titulo: string;
  oQueEstaAcontecendo?: string;
  porQueImportaParaUmaCampanha?: string;
  fonte: TrendSource;
  skus?: string[];
  categoria?: string;
  /** G09: bastidor usa o mesmo esquema do cartao de tendencia. */
  tipo?: 'tendencia' | 'bastidores';
  recorrente?: TrendRecurrence;
  publicadoEm: string;
  expiraEm?: string;
}

export interface ActiveTrend {
  card: TrendCard;
  /** Data do proximo acontecimento (recorrente) ou a validade do cartao. */
  data: Date;
  recorrente: boolean;
}

/** Data AAAA-MM-DD em UTC, como o resto do site trata datas de calendario. */
export function parseTrendDate(value: string | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value ?? '').trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return null;
  // 31/02 vira 03/03 em Date.UTC; o cartao precisa da data que foi escrita.
  if (date.getUTCMonth() !== Number(match[2]) - 1 || date.getUTCDate() !== Number(match[3])) return null;
  return date;
}

/** Proxima edicao de um cartao que volta todo ano; null se o dia nao existe. */
export function nextOccurrence(recurrence: TrendRecurrence, today = saoPauloToday()): Date | null {
  if (!Number.isInteger(recurrence.mes) || !Number.isInteger(recurrence.dia)) return null;
  const key = (year: number) =>
    `${year}-${String(recurrence.mes).padStart(2, '0')}-${String(recurrence.dia).padStart(2, '0')}`;
  const thisYear = parseTrendDate(key(today.getUTCFullYear()));
  if (!thisYear) return null;
  return thisYear.getTime() >= today.getTime() ? thisYear : parseTrendDate(key(today.getUTCFullYear() + 1));
}

function idFromPath(path: string): string {
  return path.split('/').pop()?.replace(/\.json$/, '') ?? path;
}

/** Lê os arquivos do diretório; JSON inválido ou sem campo obrigatório é ignorado. */
export function parseTrendCards(files: Record<string, string>): TrendCard[] {
  const cards: TrendCard[] = [];
  for (const [path, raw] of Object.entries(files)) {
    let parsed: Partial<TrendCard>;
    try {
      parsed = JSON.parse(raw) as Partial<TrendCard>;
    } catch {
      continue;
    }
    if (typeof parsed.titulo !== 'string' || !parsed.titulo.trim()) continue;
    if (!parsed.fonte || typeof parsed.fonte.url !== 'string') continue;
    if (typeof parsed.publicadoEm !== 'string') continue;
    cards.push({
      ...parsed,
      id: parsed.id && parsed.id.trim() ? parsed.id : idFromPath(path),
      titulo: parsed.titulo.trim(),
      publicadoEm: parsed.publicadoEm.trim(),
      tipo: parsed.tipo === 'bastidores' ? 'bastidores' : 'tendencia',
    } as TrendCard);
  }
  return cards.sort((left, right) => left.titulo.localeCompare(right.titulo, 'pt-BR'));
}

export const TREND_CARDS = parseTrendCards(TREND_FILES);

/**
 * Cartoes que podem aparecer hoje: o publicadoEm no futuro so entra na data
 * (U13), o vencido sai, e o recorrente reaparece na proxima edicao.
 */
export function activeTrends(cards: readonly TrendCard[], today = saoPauloToday()): ActiveTrend[] {
  const active: ActiveTrend[] = [];
  for (const card of cards) {
    const published = parseTrendDate(card.publicadoEm);
    if (!published || published.getTime() > today.getTime()) continue;
    if (card.recorrente) {
      const date = nextOccurrence(card.recorrente, today);
      if (date) active.push({ card, data: date, recorrente: true });
      continue;
    }
    const expires = parseTrendDate(card.expiraEm);
    if (!expires || expires.getTime() < today.getTime()) continue;
    active.push({ card, data: expires, recorrente: false });
  }
  return active.sort((left, right) => {
    const delta = left.data.getTime() - right.data.getTime();
    return delta !== 0 ? delta : left.card.titulo.localeCompare(right.card.titulo, 'pt-BR');
  });
}

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });

/** "Todo ano em 15/09" ou "Vale até 20/12/2026" — a data que o cartão mostra. */
export function trendDateLabel(trend: ActiveTrend): string {
  const day = String(trend.data.getUTCDate()).padStart(2, '0');
  const month = String(trend.data.getUTCMonth() + 1).padStart(2, '0');
  if (trend.recorrente) return `Todo ano em ${day}/${month}`;
  return `Vale até ${dateFormat.format(trend.data)}`;
}

/**
 * O SKU citado no cartao vira a busca exata do catalogo (NOVO-CA-22); sem SKU,
 * a categoria vira a busca; sem nada, o catalogo aberto.
 */
export function trendCatalogHref(card: TrendCard): string {
  const sku = card.skus?.find((value) => typeof value === 'string' && value.trim())?.trim();
  if (sku) return `/catalogo?sku=${encodeURIComponent(sku)}`;
  const term = card.categoria?.trim();
  return term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo';
}
