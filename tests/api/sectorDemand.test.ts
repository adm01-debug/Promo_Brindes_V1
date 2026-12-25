import { describe, expect, it } from 'vitest';
import { createSectorDemandHandler, normalizeSector, SECTOR_DEMAND_WINDOW_DAYS } from '../../api/sector-demand';
import type { ApiRequest, ApiResponse } from '../../api/_lib/apiTypes';

const ORIGIN = 'https://promobrindes.com.br';

function makeResponse() {
  const result = { status: 200, body: undefined as unknown, headers: {} as Record<string, string> };
  const response = {
    status(code: number) { result.status = code; return response; },
    json(body: unknown) { result.body = body; return response; },
    setHeader(name: string, value: string) { result.headers[name.toLowerCase()] = value; return response; },
    end() { return response; },
  } as unknown as ApiResponse;
  return { response, result };
}

function request(sector?: string, origin = ORIGIN, method = 'GET'): ApiRequest {
  return {
    method,
    headers: { origin },
    body: undefined,
    query: sector === undefined ? {} : { sector },
  } as unknown as ApiRequest;
}

async function call(deps: Parameters<typeof createSectorDemandHandler>[0], sector?: string, origin?: string, method?: string) {
  process.env.SITE_PUBLIC_ORIGIN = ORIGIN;
  const { response, result } = makeResponse();
  await createSectorDemandHandler(deps)(request(sector, origin, method), response);
  return result;
}

describe('normalizeSector', () => {
  it('tira acento, baixa a caixa e colapsa espaço', () => {
    expect(normalizeSector('  Fabricação   de Cosméticos ')).toBe('fabricacao de cosmeticos');
  });
});

describe('GET /api/sector-demand', () => {
  it('recusa origem fora da lista', async () => {
    const result = await call({ rows: async () => [] }, 'cosmeticos', 'https://invasor.example');
    expect(result.status).toBe(403);
  });

  it('setor vazio responde lista vazia sem consultar o banco', async () => {
    let called = false;
    const result = await call({ rows: async () => { called = true; return []; } }, 'a');
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ sector: 'a', windowDays: SECTOR_DEMAND_WINDOW_DAYS, rows: [] });
    expect(called).toBe(false);
  });

  it('devolve as linhas da view com a janela', async () => {
    const rows = [{ sector: 'cosmeticos', category: 'caneca', orders: 9, windowDays: 90 }];
    const result = await call({ rows: async () => rows }, 'Cosméticos');
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ sector: 'cosmeticos', rows });
  });

  it('consulta o setor já normalizado', async () => {
    let received = '';
    await call({ rows: async (sector) => { received = sector; return []; } }, 'Fabricação de Cosméticos');
    expect(received).toBe('fabricacao de cosmeticos');
  });

  it('falha do banco vira 503, nunca 500 com detalhe', async () => {
    const result = await call({ rows: async () => { throw new Error('boom 42'); } }, 'cosmeticos');
    expect(result.status).toBe(503);
  });

  it('recusa método diferente de GET', async () => {
    const result = await call({ rows: async () => [] }, 'cosmeticos', ORIGIN, 'POST');
    expect(result.status).toBe(405);
  });
});
