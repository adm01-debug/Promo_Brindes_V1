import { afterEach, describe, expect, it, vi } from 'vitest';
import { matchesDeclaredFileSignature } from '../../api/_lib/fileSignatures.js';
import { readCronHeartbeats } from '../../api/_lib/cronHeartbeats.js';
import { readSharedSelection } from '../../api/_lib/sharedSelections.js';
import { SiteDatabaseError } from '../../api/_lib/siteDatabase.js';

function configure() {
  vi.stubEnv('SITE_SUPABASE_URL', 'https://xlzmclcjdncjfdrjxclt.supabase.co');
  vi.stubEnv('SITE_SUPABASE_SECRET_KEY', `sb_secret_${'x'.repeat(40)}`);
  vi.stubEnv('SITE_REQUEST_HASH_SALT', 'salt-de-testes-com-mais-de-32-caracteres');
}

describe('endurecimento das funções serverless (bloco 2)', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('tipo de arquivo herdado de Object não vira assinatura válida (E-047)', () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const mime of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(matchesDeclaredFileSignature(mime, bytes)).toBe(false);
    }
    expect(matchesDeclaredFileSignature('image/png', bytes)).toBe(true);
  });

  it('referência corrompida vinda do banco vira 503, não erro do visitante (E-058)', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [{ id: 'nao-e-uuid', q: 1 }], expiresAt: '2026-12-30T00:00:00.000Z' }), { status: 200 })));
    const failure = await readSharedSelection('11111111-1111-4111-8111-111111111111', { ip: '203.0.113.10', userAgent: 'Vitest', origin: 'https://promo-brindes-v1.vercel.app' }).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(SiteDatabaseError);
    expect((failure as SiteDatabaseError).status).toBe(503);
  });

  it('status de batimento fora do contrato não passa como saudável (E-059)', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([{ name: 'retention', status: 'quebrado', is_late: false }]), { status: 200 })));
    await expect(readCronHeartbeats()).rejects.toThrow('invalid_cron_heartbeat_status');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify([{ name: 'retention', status: 'ok', is_late: false }]), { status: 200 })));
    await expect(readCronHeartbeats()).resolves.toEqual([expect.objectContaining({ name: 'retention', status: 'ok' })]);
  });
});
