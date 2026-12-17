/**
 * Z-289 · "Empresas do seu setor pedem..."
 *
 * Lê `v_site_demand_by_sector` (Z-288) — contagem de pedidos por setor e
 * produto nos últimos 90 dias, com piso de 5 pedidos por linha (migration
 * 20261217120000). A view expõe só contagem: nem cliente, nem valor.
 *
 * Regras da frágua:
 *  1. só responde com o setor que a própria pessoa informou — nunca deduz;
 *  2. sem linha do setor, a resposta é lista vazia e a tela não mostra nada;
 *     nunca número inventado nem "sem dados ainda" no lugar de prova social;
 *  3. a frase sai com "pedidos da Promo" como fonte, porque é isso que a view
 *     conta — e o guard de afirmações (claims:check) confere o texto.
 */

import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { ApiError, sendApiError } from './_lib/apiError.js';
import { errorClass, logServerWarning } from './_lib/observability.js';
import { allowedSiteOrigins } from './_lib/siteOrigin.js';
import { getSiteDatabaseConfig, SiteDatabaseError } from './_lib/siteDatabase.js';

function header(request: ApiRequest, name: string): string {
  const value = request.headers[name] ?? request.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] || '' : value || '';
}

/** Teto de linhas por resposta; a tela mostra as três primeiras. */
export const SECTOR_DEMAND_LIMIT = 10;
/** Janela da view; repetida aqui para o texto não divergir do banco. */
export const SECTOR_DEMAND_WINDOW_DAYS = 90;

export interface SectorDemandRow {
  sector: string;
  category: string;
  orders: number;
  windowDays: number;
}

interface SectorDemandRequest extends ApiRequest {
  query?: Record<string, string | string[] | undefined>;
}

export interface SectorDemandDeps {
  rows?: (sector: string) => Promise<SectorDemandRow[]>;
}

/** Normaliza como a view: minúsculas, sem acento, espaços colapsados. */
export function normalizeSector(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadRows(sector: string): Promise<SectorDemandRow[]> {
  const config = getSiteDatabaseConfig();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const query = new URLSearchParams({
      select: 'sector,category,orders,window_days',
      sector: `eq.${normalizeSector(sector)}`,
      order: 'orders.desc',
      limit: String(SECTOR_DEMAND_LIMIT),
    });
    const response = await fetch(`${config.url}/rest/v1/v_site_demand_by_sector?${query.toString()}`, {
      headers: {
        apikey: config.serviceCredential,
        Authorization: `Bearer ${config.serviceCredential}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!response.ok) throw new SiteDatabaseError('sector_demand_unavailable', 'database_unavailable', 502);
    const body = await response.json() as unknown;
    if (!Array.isArray(body)) throw new SiteDatabaseError('sector_demand_shape', 'database_unavailable', 502);
    return body.flatMap((raw) => {
      const row = raw as Record<string, unknown>;
      const orders = Number(row.orders);
      if (typeof row.sector !== 'string' || typeof row.category !== 'string' || !Number.isFinite(orders)) return [];
      return [{
        sector: row.sector,
        category: row.category,
        orders,
        windowDays: Number(row.window_days) || SECTOR_DEMAND_WINDOW_DAYS,
      }];
    });
  } finally {
    clearTimeout(timeout);
  }
}

/** Endpoint público de leitura; a pessoa informa o setor, o servidor só conta. */
export function createSectorDemandHandler(deps: SectorDemandDeps = {}) {
  return async function sectorDemandHandler(request: ApiRequest, response: ApiResponse): Promise<void> {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    if (request.method !== 'GET') {
      response.setHeader('Allow', 'GET');
      response.status(405).json({ error: 'method_not_allowed', message: 'Método não permitido.' });
      return;
    }
    try {
      const allowedOrigins = allowedSiteOrigins();
      if (!allowedOrigins.size || !allowedOrigins.has(header(request, 'origin'))) {
        response.status(403).json({ error: 'origin_not_allowed', message: 'Origem não autorizada.' });
        return;
      }
      const rawSector = (request as SectorDemandRequest).query?.sector;
      const sector = normalizeSector(Array.isArray(rawSector) ? rawSector[0] ?? '' : rawSector ?? '');
      if (sector.length < 2 || sector.length > 120) {
        response.status(200).json({ sector, windowDays: SECTOR_DEMAND_WINDOW_DAYS, rows: [] });
        return;
      }
      const rows = await (deps.rows ?? loadRows)(sector);
      response.status(200).json({ sector, windowDays: SECTOR_DEMAND_WINDOW_DAYS, rows });
    } catch (error) {
      logServerWarning('sector_demand_failed', { errorClass: errorClass(error) });
      sendApiError(response, new ApiError('Não deu para contar os pedidos agora.', 503, 'sector_demand_unavailable'), 'v2');
    }
  };
}

export default createSectorDemandHandler();
