import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import { writeBrandKitDraft } from '../../lib/brandKit';
import type { SavedBrandKit } from '../../lib/brandKits';
import { listMyBrandKits, revokeMyBrandKitConsent } from '../../lib/brandKits';
import { BrandKitCard } from './BrandKitCard';

vi.mock('../../lib/brandKits', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/brandKits')>();
  return { ...real, listMyBrandKits: vi.fn(), revokeMyBrandKitConsent: vi.fn() };
});

vi.mock('../../lib/brandKit', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/brandKit')>();
  return { ...real, readBrandKitDraft: vi.fn(() => null), writeBrandKitDraft: vi.fn(() => true) };
});

const kit: SavedBrandKit = {
  id: 'kit-1',
  nome: 'Aurora',
  cores: { paleta: ['#123456'], principal: '#123456', secundaria: null },
  logoAssetId: 'asset-1',
  consentAt: '2026-12-14T00:00:00.000Z',
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

const kitSemConsentimento: SavedBrandKit = { ...kit, id: 'kit-2', nome: 'Sem consentimento', consentAt: null };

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

const usuario = { id: 'u-1', email: 'cliente@exemplo.com' } as User;

function renderCard(user: User | null = usuario) {
  return render(
    <MemoryRouter>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <BrandKitCard />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.mocked(listMyBrandKits).mockReset().mockResolvedValue([kit]);
  vi.mocked(revokeMyBrandKitConsent)
    .mockReset()
    .mockResolvedValue({ brandKitsDeleted: 1, mockupsDeleted: 2, storagePathsQueued: 3 });
  vi.mocked(writeBrandKitDraft).mockClear();
});

describe('BrandKitCard', () => {
  it('sem login nao oferece retirada de consentimento', async () => {
    renderCard(null);
    expect(screen.getByText(/nenhum logo guardado ainda/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retirar consentimento/i })).not.toBeInTheDocument();
    expect(listMyBrandKits).not.toHaveBeenCalled();
  });

  it('marca sem consentimento registrado nao mostra a retirada', async () => {
    vi.mocked(listMyBrandKits).mockResolvedValue([kitSemConsentimento]);
    renderCard();
    expect(await screen.findByText('Sem consentimento')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retirar consentimento/i })).not.toBeInTheDocument();
  });

  it('retirada em dois passos apaga a marca, limpa o rascunho e explica o que saiu', async () => {
    renderCard();
    expect(await screen.findByText('Aurora')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retirar consentimento do estúdio/i }));
    expect(screen.getByText(/tira de uso 1 marca guardada/i)).toBeInTheDocument();
    expect(screen.getByText(/Não dá para desfazer/i)).toBeInTheDocument();
    expect(revokeMyBrandKitConsent).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirmar retirada/i }));
    await waitFor(() => expect(revokeMyBrandKitConsent).toHaveBeenCalledTimes(1));
    expect(writeBrandKitDraft).toHaveBeenCalledWith(null);
    expect(await screen.findByRole('status')).toHaveTextContent(/consentimento retirado: 1 marca e 2 mockups/i);
    expect(screen.queryByText('Aurora')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retirar consentimento/i })).not.toBeInTheDocument();
  });

  it('cancelar volta atras sem chamar o servidor', async () => {
    renderCard();
    expect(await screen.findByText('Aurora')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retirar consentimento do estúdio/i }));
    fireEvent.click(screen.getByRole('button', { name: /^cancelar$/i }));

    expect(screen.queryByText(/Não dá para desfazer/i)).not.toBeInTheDocument();
    expect(revokeMyBrandKitConsent).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /retirar consentimento do estúdio/i })).toBeInTheDocument();
  });

  it('falha mantem a confirmacao aberta e mostra o motivo', async () => {
    vi.mocked(revokeMyBrandKitConsent).mockRejectedValue(new Error('Sua sessãao expirou. Entre novamente.'));
    renderCard();
    expect(await screen.findByText('Aurora')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /retirar consentimento do estúdio/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar retirada/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(/sua sessãao expirou/i);
    expect(screen.getByRole('button', { name: /confirmar retirada/i })).toBeEnabled();
    expect(writeBrandKitDraft).not.toHaveBeenCalled();
  });
});
