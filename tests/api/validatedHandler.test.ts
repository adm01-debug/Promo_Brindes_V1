/**
 * Z-029 · Testes do validatedHandler
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { z } from 'zod';
import { validatedHandler, API_TIMEOUT_MS } from '../../api/_lib/validatedHandler.js';

type MockRes = {
  _status: number;
  _json: unknown;
  _headers: Record<string, string>;
  setHeader: (n: string, v: string) => void;
  status: (c: number) => MockRes;
  json: (body: unknown) => void;
};

function makeRes(): MockRes {
  const res: MockRes = {
    _status: 0,
    _json: null,
    _headers: {},
    setHeader(n, v) { res._headers[n] = v; },
    status(c) { res._status = c; return res; },
    json(body) { res._json = body; },
  };
  return res;
}

function makeReq(overrides: Record<string, unknown> = {}) {
  return {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: { name: 'Test' },
    socket: { remoteAddress: '127.0.0.1' },
    ...overrides,
  };
}

const schema = z.object({ name: z.string().min(1) });

afterEach(() => { vi.useRealTimers(); });

describe('validatedHandler', () => {
  it('chama fn com body válido', async () => {
    const fn = vi.fn().mockResolvedValue(undefined);
    const handler = validatedHandler(schema, 'v1', async ({ body, res }) => {
      fn(body);
      res.status(200).json({ ok: true });
    });
    const res = makeRes();
    await handler(makeReq() as never, res as never);
    expect(fn).toHaveBeenCalledWith({ name: 'Test' });
    expect(res._status).toBe(200);
  });

  it('retorna 422 quando body inválido', async () => {
    const handler = validatedHandler(schema, 'v1', async () => {});
    const res = makeRes();
    await handler(makeReq({ body: { name: '' } }) as never, res as never);
    expect(res._status).toBe(422);
    expect((res._json as Record<string, string>).error).toBe('validation_failed');
  });

  it('retorna 422 com fields quando campo ausente', async () => {
    const handler = validatedHandler(schema, 'v1', async () => {});
    const res = makeRes();
    await handler(makeReq({ body: {} }) as never, res as never);
    expect(res._status).toBe(422);
    const body = res._json as { fields: Array<{ field: string }> };
    expect(body.fields.length).toBeGreaterThan(0);
    expect(body.fields[0]!.field).toBe('name');
  });

  it('retorna 503 quando fn lança AbortError', async () => {
    // Testa o branch de AbortError diretamente sem depender de fake timers
    const handler = validatedHandler(schema, 'v1', async () => {
      const e = new Error('AbortError');
      e.name = 'AbortError';
      throw e;
    });
    const res = makeRes();
    await handler(makeReq() as never, res as never);
    expect(res._status).toBe(503);
    expect((res._json as Record<string, string>).error).toBe('timeout');
  });

  it('timeout é definido como 20 000 ms', () => {
    expect(API_TIMEOUT_MS).toBe(20_000);
  });

  it('responde 204 a OPTIONS (pré-vôo CORS)', async () => {
    const endFn = vi.fn();
    const res = {
      ...makeRes(),
      status: vi.fn().mockReturnValue({ end: endFn }),
      setHeader: vi.fn(),
    };
    const handler = validatedHandler(schema, 'v1', async () => {});
    await handler(makeReq({ method: 'OPTIONS' }) as never, res as never);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(endFn).toHaveBeenCalled();
    expect(res.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
  });
});