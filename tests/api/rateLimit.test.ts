/**
 * Z-029 · Testes do rateLimit
 */

import { describe, it, expect } from 'vitest';
import { createRateLimiter } from '../../api/_lib/rateLimit.js';

describe('createRateLimiter — in-memory (db=null)', () => {
  it('permite requisições dentro do limite', async () => {
    const limiter = createRateLimiter(null, 'test-allow', 60, 3);
    const r1 = await limiter.check('ip1');
    const r2 = await limiter.check('ip1');
    const r3 = await limiter.check('ip1');
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(true);
  });

  it('bloqueia quando ultrapassa o limite', async () => {
    const limiter = createRateLimiter(null, 'test-block', 60, 2);
    await limiter.check('ip2');
    await limiter.check('ip2');
    const r3 = await limiter.check('ip2');
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });

  it('keys diferentes não interferem entre si', async () => {
    const limiter = createRateLimiter(null, 'test-isolate', 60, 1);
    const r1 = await limiter.check('ipA');
    const r2 = await limiter.check('ipB');
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
  });
});

describe('createRateLimiter — com db simulado', () => {
  it('usa o valor da RPC quando disponível', async () => {
    const db = {
      rpc: async () => ({ data: true, error: null }),
    };
    const limiter = createRateLimiter(db as never, 'test-db', 60, 10);
    const result = await limiter.check('ipX');
    expect(result.allowed).toBe(true);
  });

  it('cai para in-memory quando RPC falha', async () => {
    const db = {
      rpc: async () => ({ data: null, error: new Error('connection refused') }),
    };
    const limiter = createRateLimiter(db as never, 'test-fallback', 60, 5);
    const result = await limiter.check('ipY');
    expect(result.allowed).toBe(true); // primeiro hit é permitido mesmo in-memory
  });

  it('bloqueia quando RPC retorna false', async () => {
    const db = {
      rpc: async () => ({ data: false, error: null }),
    };
    const limiter = createRateLimiter(db as never, 'test-db-block', 60, 5);
    const result = await limiter.check('ipZ');
    expect(result.allowed).toBe(false);
  });
});