import { beforeEach, describe, expect, it, vi } from 'vitest';

const rpc = vi.fn();

vi.mock('./siteSupabase', () => ({ siteSupabase: { rpc: (...args: unknown[]) => rpc(...args) } }));
vi.mock('./siteRpc', () => ({ runSiteRpc: (query: unknown) => query }));

const { hashSiteEmail, lookupSiteNotificationSuppression } = await import('./commercialBackoffice');

// sha256("abc") e sha256("") são vetores de teste publicados (FIPS 180-2).
const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const SHA256_EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

describe('consulta de supressão (cliente)', () => {
  beforeEach(() => { rpc.mockReset(); });

  it('calcula o sha256 hex do e-mail normalizado como o banco (trim + lower)', async () => {
    expect(await hashSiteEmail('abc')).toBe(SHA256_ABC);
    expect(await hashSiteEmail('  AbC ')).toBe(SHA256_ABC);
    expect(await hashSiteEmail('   ')).toBe(SHA256_EMPTY);
  });

  it('envia só o hash à RPC e devolve o resultado validado', async () => {
    rpc.mockResolvedValue({
      data: {
        emailHash: SHA256_ABC, suppressed: true, bouncedAt: '2026-12-02T14:08:00+00:00',
        complainedAt: null, lastBounceReason: 'MailboxFull', channels: ['email'], matchedDeliveries: 1,
      },
      error: null,
    });

    const result = await lookupSiteNotificationSuppression(' ABC ');

    expect(rpc).toHaveBeenCalledWith('lookup_site_notification_suppression', { p_email_hash: SHA256_ABC });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain('abc"');
    expect(result).toMatchObject({ suppressed: true, lastBounceReason: 'MailboxFull', channels: ['email'], matchedDeliveries: 1 });
  });

  it('propaga o erro da RPC para o chamador tratar (42501 etc.)', async () => {
    const failure = { code: '42501', message: 'not_a_site_operator' };
    rpc.mockResolvedValue({ data: null, error: failure });
    await expect(lookupSiteNotificationSuppression('abc')).rejects.toBe(failure);
  });

  it('recusa resposta que não é do endereço consultado', async () => {
    rpc.mockResolvedValue({
      data: { emailHash: SHA256_EMPTY, suppressed: false, channels: [], matchedDeliveries: 0 },
      error: null,
    });
    await expect(lookupSiteNotificationSuppression('abc')).rejects.toThrow('commercial_backoffice_invalid_suppression');
  });
});
