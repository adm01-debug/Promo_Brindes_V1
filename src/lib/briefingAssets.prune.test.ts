import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ siteSupabase: { rpc: vi.fn() } }));
vi.mock('./siteSupabase', () => ({ siteSupabase: mocks.siteSupabase }));

import { pruneMyBriefingAssetIds } from './briefingAssets';

describe('poda dos anexos do rascunho (N-152)', () => {
  it('mantém só os anexos que ainda existem na conta', async () => {
    mocks.siteSupabase.rpc.mockReturnValue({ abortSignal: () => Promise.resolve({ data: [{ id: 'a1', path: 'u/a1.png', name: 'logo.png' }], error: null }) });
    await expect(pruneMyBriefingAssetIds(['a1', 'apagado'])).resolves.toEqual(['a1']);
  });

  it('não consulta a conta quando o rascunho não tem anexo', async () => {
    mocks.siteSupabase.rpc.mockClear();
    await expect(pruneMyBriefingAssetIds([])).resolves.toEqual([]);
    expect(mocks.siteSupabase.rpc).not.toHaveBeenCalled();
  });
});
