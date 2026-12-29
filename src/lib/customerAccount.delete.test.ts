import { describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('./siteSupabase', () => ({ siteSupabase: { rpc } }));

import { deleteMyData } from './customerAccount';

describe('exclusão de conta (E-083)', () => {
  it('aceita o próprio e-mail digitado com maiúsculas e espaços', async () => {
    rpc.mockReturnValueOnce({ abortSignal: vi.fn().mockResolvedValue({ data: { authUsersDeleted: 1, protocol: 'BL261227-0A1B2C3D', blockedAt: '2026-12-27T17:00:00Z' }, error: null }) });
    await expect(deleteMyData('  ANA@Empresa.test ', 'ana@empresa.test')).resolves.toEqual({ protocol: 'BL261227-0A1B2C3D', blockedAt: '2026-12-27T17:00:00Z' });
    expect(rpc).toHaveBeenCalledWith('delete_my_data');
  });

  it('recusa e-mail de outra conta sem chamar a RPC', async () => {
    rpc.mockClear();
    await expect(deleteMyData('outra@empresa.test', 'ana@empresa.test')).rejects.toThrow('invalid_email_confirmation');
    expect(rpc).not.toHaveBeenCalled();
  });
});
