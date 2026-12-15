import { render, screen } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrandKitProvider } from './BrandKitContext';
import { useBrandKit } from './brandKit';
import { CustomerAuthContext, type CustomerAuthValue } from './customerAuth';
import type { SavedBrandKit } from '../lib/brandKits';
import { listMyBrandKits } from '../lib/brandKits';
import { removeLocal, setLocal } from '../lib/localStore';

vi.mock('../lib/brandKits', async (importOriginal) => {
  const real = await importOriginal<typeof import('../lib/brandKits')>();
  return { ...real, listMyBrandKits: vi.fn() };
});

const usuario = { id: 'u-1', email: 'cliente@exemplo.com' } as User;

function authValue(user: User | null): CustomerAuthValue {
  return {
    configured: true,
    loading: false,
    initializationFailed: false,
    user,
    identityEpoch: 0,
    retryInitialization: () => undefined,
    claimHistory: async () => 0,
    signOut: async () => undefined,
  };
}

function kit(id: string, nome: string, principal: string): SavedBrandKit {
  return {
    id,
    nome,
    cores: { paleta: [principal, '#abcdef'], principal, secundaria: null },
    logoAssetId: null,
    consentAt: '2026-12-01T00:00:00.000Z',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
}

function Sonda() {
  const { active, kits } = useBrandKit();
  return (
    <output data-testid="sonda">
      {active ? `${active.nome}|${active.acento ?? 'sem-cor'}` : 'sem-marca'}|kits:{kits.length}
    </output>
  );
}

function renderCom(user: User | null) {
  return render(
    <CustomerAuthContext.Provider value={authValue(user)}>
      <BrandKitProvider>
        <Sonda />
      </BrandKitProvider>
    </CustomerAuthContext.Provider>,
  );
}

beforeEach(() => {
  vi.mocked(listMyBrandKits).mockReset().mockResolvedValue([]);
  removeLocal('brand-kit-active');
  removeLocal('brand-kit-draft');
});

describe('BrandKitProvider', () => {
  it('sem conta usa o rascunho local e nao consulta a conta', async () => {
    setLocal('brand-kit-draft', JSON.stringify({
      name: 'Aurora',
      logoDataUrl: 'data:image/png;base64,AAA',
      palette: [{ hex: '#123456', contrast: 'claro' }],
      primary: { hex: '#123456', contrast: 'claro' },
      rightsDeclared: true,
    }));
    renderCom(null);
    expect(await screen.findByText('Aurora|#123456|kits:0')).toBeInTheDocument();
    expect(listMyBrandKits).not.toHaveBeenCalled();
  });

  it('com conta usa o primeiro kit quando ninguem escolheu', async () => {
    vi.mocked(listMyBrandKits).mockResolvedValue([kit('k1', 'Aurora', '#123456')]);
    renderCom(usuario);
    expect(await screen.findByText('Aurora|#123456|kits:1')).toBeInTheDocument();
  });

  it('a marca escolhida vale para a proxima visita', async () => {
    vi.mocked(listMyBrandKits).mockResolvedValue([kit('k1', 'Aurora', '#123456'), kit('k2', 'Sertao', '#0a7a3d')]);
    const { unmount } = renderCom(usuario);
    expect(await screen.findByText('Aurora|#123456|kits:2')).toBeInTheDocument();
    unmount();
    setLocal('brand-kit-active', 'k2');
    renderCom(usuario);
    expect(await screen.findByText('Sertao|#0a7a3d|kits:2')).toBeInTheDocument();
  });

  it('a falha da conta nao derruba a tela', async () => {
    vi.mocked(listMyBrandKits).mockRejectedValue(new Error('fora do ar'));
    renderCom(usuario);
    expect(await screen.findByText('sem-marca|kits:0')).toBeInTheDocument();
  });
});
