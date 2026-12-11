/**
 * Z-029 · Limite de uso por IP e por chave global
 *
 * Em produção, usa a RPC check_site_rate_limit(chave, janela_s, limite) do
 * banco do site (criada pela migration Z-239). Antes de Z-239 chegar à main,
 * ou se a RPC falhar, recai em um contador in-memory de melhor esforço — avisado
 * no log, não sigiloso para o chamador.
 *
 * Uso:
 *   const limiter = createRateLimiter(db, 'ideas', 86400, 10);
 *   const { allowed, remaining } = await limiter.check(ip);
 *   if (!allowed) throw new ApiError('Limite diário atingido.', 429, 'rate_limited');
 */

import { logServerWarning } from './observability.js';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
}

/** Interface mínima do cliente do banco para chamar a RPC. */
export interface RateLimitDb {
  rpc(name: 'check_site_rate_limit', args: { p_key: string; p_window_seconds: number; p_limit: number }): Promise<{ data: boolean | null; error: Error | null }>;
}

/** Contador in-memory por chave — melhor esforço quando o banco não está disponível. */
class MemoryStore {
  private readonly counters = new Map<string, { count: number; resetAt: number }>();

  check(key: string, windowSeconds: number, limit: number): RateLimitResult {
    const now = Date.now();
    const entry = this.counters.get(key);
    if (!entry || now > entry.resetAt) {
      this.counters.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
      return { allowed: true, remaining: limit - 1 };
    }
    entry.count++;
    const remaining = Math.max(0, limit - entry.count);
    return { allowed: entry.count <= limit, remaining };
  }
}

const memory = new MemoryStore();

export interface RateLimiter {
  check(key: string): Promise<RateLimitResult>;
}

/**
 * Cria um limitador para uma dada ação.
 *
 * @param db             Instância do cliente Supabase com acesso à RPC.
 * @param action         Rótulo da ação (ex.: 'ideas', 'cnpj').
 * @param windowSeconds  Janela em segundos (ex.: 86400 para 1 dia).
 * @param limit          Número máximo de requisições na janela.
 */
export function createRateLimiter(
  db: RateLimitDb | null,
  action: string,
  windowSeconds: number,
  limit: number,
): RateLimiter {
  return {
    async check(key: string): Promise<RateLimitResult> {
      const compositeKey = `${action}:${key}`;

      if (db) {
        try {
          const { data, error } = await db.rpc('check_site_rate_limit', {
            p_key: compositeKey,
            p_window_seconds: windowSeconds,
            p_limit: limit,
          });
          if (!error && data !== null) {
            // A RPC retorna true quando a requisição é permitida.
            return { allowed: Boolean(data), remaining: data ? limit - 1 : 0 };
          }
          logServerWarning('rate_limit_rpc_unavailable', { action, errorMessage: error?.message ?? null });
        } catch (e) {
          logServerWarning('rate_limit_rpc_error', { action, errorClass: e instanceof Error ? e.name : 'UnknownError' });
        }
      }

      return memory.check(compositeKey, windowSeconds, limit);
    },
  };
}