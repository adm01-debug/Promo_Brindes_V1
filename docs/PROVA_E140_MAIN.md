# Prova E140 sobre a main 1b3f572f92eee76093940d1d0c4fc70a504ab8a5

Teste autonomo (vitest) executado no commit da main citado acima, em worktree descartavel, com stub apenas de fetch/relogio/leitura de heartbeats (sem rede, sem tocar producao).

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchCalls: { url: string; method: string; body: string }[] = [];
const resp = (body: string, status = 200) =>
  new Response(body, { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  fetchCalls.length = 0;
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-01T16:00:00.000Z'));
  vi.resetModules();
  process.env.SITE_SUPABASE_URL = 'https://xlzmclcjdncjfdrjxclt.supabase.co';
  const hdr = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  process.env.SITE_SUPABASE_SERVICE_JWT = `${hdr}.eA.eA`;
  process.env.SITE_REQUEST_HASH_SALT = 's'.repeat(40);
  process.env.CRON_SECRET = 'x'.repeat(40);
  process.env.OPERATIONS_ALERT_WEBHOOK_URL = 'https://alertas.example.test/hook';
  process.env.OPERATIONS_ALERT_WEBHOOK_TOKEN = 'tok';
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    fetchCalls.push({ url: String(url), method: init?.method ?? 'GET', body: init?.body ?? '' });
    const u = String(url);
    if (u.endsWith('/rpc/record_site_client_errors')) return resp('1');
    if (u.endsWith('/rpc/client_errors_since')) {
      return resp(JSON.stringify([{ error_class: 'TypeError', route: '/orcamento', total: 30, last_at: '2027-01-01T15:58:00Z' }]));
    }
    return resp('', 202);
  }));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

function mkRes() {
  const out: { status?: number; body?: string } = {};
  const res: any = {
    status(c: number) { out.status = c; return res; },
    json(b: unknown) { out.body = JSON.stringify(b); return res; },
    send(b: unknown) { out.body = typeof b === 'string' ? b : JSON.stringify(b); return res; },
    end() { return res; },
    setHeader() { return res; },
    setHeader() { return res; },
  };
  return { res, out };
}

describe('prova E140 sobre a main', () => {
  it('erro de teste pelo coletor real gera aviso client_errors_high', async () => {
    const mod = await import('../../../api/client-errors.js');
    const { res, out } = mkRes();
    await mod.default({ method: 'POST', headers: { origin: 'https://promobrindes.com.br' }, body: { events: [{ occurrence: '11111111-1111-4111-8111-111111111111', route: '/orcamento', errorClass: 'TypeError', occurredAt: '2027-01-01T15:58:12.345Z', userAgentKind: 'desktop' }] } }, res);
    console.log('COLETOR', JSON.stringify(out));
    const alertas = await import('../../../api/_lib/clientErrorAlerts.js');
    const rows = await alertas.readClientErrors(new AbortController().signal);
    const r = await alertas.alertarErrosDoCliente(rows);
    console.log('ALERTA', JSON.stringify(r));
    for (const c of fetchCalls) console.log('CHAMADA', c.method, c.url, c.body.slice(0, 400));
    expect(out.status).toBe(204);
    expect(fetchCalls.some((c) => c.url === 'https://alertas.example.test/hook' && c.body.includes('client_errors_high'))).toBe(true);
  });

  it('rotina parada detectada pelo vigia real gera aviso cron_watchdog_unhealthy', async () => {
    vi.doMock('../../../api/_lib/cronHeartbeats.js', () => ({ readCronHeartbeats: vi.fn(async () => [{ name: 'notifications', status: 'late', isLate: true, expectedIntervalSeconds: 900, secondsSinceActivity: 14_400, consecutiveFailures: 0 }]) }));
    const { default: handler } = await import('../../../api/cron-watchdog.js');
    const { res, out } = mkRes();
    await handler({ method: 'GET', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } }, res);
    console.log('VIGIA', JSON.stringify(out));
    for (const c of fetchCalls) console.log('AVISO', c.method, c.url, c.body.slice(0, 500));
    expect(out.status).toBe(503);
    expect(fetchCalls.some((c) => c.body.includes('cron_watchdog_unhealthy'))).toBe(true);
  });
});
```
