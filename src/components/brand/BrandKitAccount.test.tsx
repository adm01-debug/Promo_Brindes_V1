import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BrandKitAccount } from './BrandKitAccount';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import type { BrandKitDraft } from '../../lib/brandKit';
import type { SavedBrandKit } from '../../lib/brandKits';
import { deleteMyBrandKit, listMyBrandKits, saveMyBrandKit } from '../../lib/brandKits';

vi.mock('../../lib/brandKits', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/brandKits')>();
  return { ...real, listMyBrandKits: vi.fn(), saveMyBrandKit: vi.fn(), deleteMyBrandKit: vi.fn() };
});

const draft: BrandKitDraft = {
  name: 'Aurora',
  logoDataUrl: 'data:image/png;base64,AAAA',
  logoWidth: 320,
  logoHeight: 120,
  backgroundRemoved: true,
  palette: [{ hex: '#123456', r: 18, g: 52, b: 86, contrast: 'aa-branco' }],
  primary: { hex: '#123456', contrast: 'aa-branco' },
  secondary: null,
  rightsDeclared: true,
  savedAt: '2026-12-14T00:00:00.000Z',
};

const kit: SavedBrandKit = {
  id: 'kit-1',
  nome: 'Aurora',
  cores: { paleta: ['#123456'], principal: '#123456', secundaria: null },
  logoAssetId: 'asset-1',
  consentAt: '2026-12-14T00:00:00.000Z',
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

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

function renderCard(user: User | null, value: BrandKitDraft | null = draft) {
  return render(
    <MemoryRouter>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <BrandKitAccount draft={value} />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

const usuario = { id: 'u-1', email: 'cliente@exemplo.com' } as User;

beforeEach(() => {
  vi.mocked(listMyBrandKits).mockReset().mockResolvedValue([]);
  vi.mocked(saveMyBrandKit).mockReset().mockResolvedValue(kit);
  vi.mocked(deleteMyBrandKit).mockReset().mockResolvedValue(true);
});

describe('BrandKitAccount', () => {
  it('sem login convida a entrar e nao consulta a conta', () => {
    renderCard(null);
    expect(screen.getByText(/guarde a marca na sua conta/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /entrar na conta/i })).toHaveAttribute('href', '/entrar');
    expect(listMyBrandKits).not.toHaveBeenCalled();
  });

  it('lista vazia mostra o estado vazio e explica o limite da conta', async () => {
    renderCard(usuario);
    expect(await screen.findByText(/nenhuma marca guardada na conta ainda/i)).toBeInTheDocument();
    expect(screen.getByText(/guardadas: 0 de 5/i)).toBeInTheDocument();
  });

  it('so guarda depois do consentimento explicito', async () => {
    renderCard(usuario);
    const salvar = screen.getByRole('button', { name: /guardar marca na conta/i });
    expect(salvar).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/autorizo guardar este logo/i));
    expect(salvar).toBeEnabled();
    fireEvent.click(salvar);

    await waitFor(() => expect(saveMyBrandKit).toHaveBeenCalledWith({ nome: 'Aurora', draft }));
    expect(await screen.findByText(/marca "aurora" guardada na sua conta/i)).toBeInTheDocument();
    expect(screen.getByText(/guardadas: 1 de 5/i)).toBeInTheDocument();
  });

  it('nao guarda quando o logo falta no estudio', async () => {
    renderCard(usuario, null);
    expect(await screen.findByText(/guardadas: 0 de 5/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /envie o logo primeiro/i })).toBeDisabled();
  });

  it('mostra a recusa do servidor quando o limite de marcas estoura', async () => {
    vi.mocked(saveMyBrandKit).mockRejectedValue(new Error('Sua conta guarda até 5 marcas. Apague uma para salvar outra.'));
    renderCard(usuario);
    fireEvent.click(screen.getByLabelText(/autorizo guardar este logo/i));
    fireEvent.click(screen.getByRole('button', { name: /guardar marca na conta/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/guarda até 5 marcas/i);
  });

  it('apaga uma marca da conta e tira da lista', async () => {
    vi.mocked(listMyBrandKits).mockResolvedValue([kit]);
    renderCard(usuario);
    expect(await screen.findByText('Aurora')).toBeInTheDocument();
    expect(screen.getByText(/consentimento registrado/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /apagar/i }));

    await waitFor(() => expect(deleteMyBrandKit).toHaveBeenCalledWith('kit-1'));
    expect(await screen.findByText(/marca "aurora" excluída da conta/i)).toBeInTheDocument();
    expect(screen.getByText(/nenhuma marca guardada na conta ainda/i)).toBeInTheDocument();
  });
});
