import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MyMagazines } from './MyMagazines';
import { magazineOpenDay } from '../../lib/magazineOpenDays';
import { BrandKitProvider } from '../../context/BrandKitContext';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import type { SavedBrandKit } from '../../lib/brandKits';
import { listMyBrandKits } from '../../lib/brandKits';
import type { SavedSelection } from '../../lib/customerSelections';
import { listMySelections } from '../../lib/customerSelections';
import type { SavedMagazine } from '../../lib/magazines';
import { deleteMyMagazine, duplicateMyMagazine, listMyMagazines, saveMyMagazine, setMyMagazineArchived } from '../../lib/magazines';
import { createPersistentSharedSelectionFromReferences } from '../../lib/sharedSelection';

vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../../lib/brandKits', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/brandKits')>();
  return { ...real, listMyBrandKits: vi.fn() };
});
vi.mock('../../lib/customerSelections', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/customerSelections')>();
  return { ...real, listMySelections: vi.fn() };
});
vi.mock('../../lib/magazines', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/magazines')>();
  return {
    ...real,
    listMyMagazines: vi.fn(),
    saveMyMagazine: vi.fn(),
    duplicateMyMagazine: vi.fn(),
    setMyMagazineArchived: vi.fn(),
    deleteMyMagazine: vi.fn(),
  };
});
vi.mock('../../lib/sharedSelection', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/sharedSelection')>();
  return { ...real, createPersistentSharedSelectionFromReferences: vi.fn() };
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

function renderList(user: User | null = usuario) {
  return render(
    <MemoryRouter initialEntries={['/minha-conta']}>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <BrandKitProvider>
          <MyMagazines />
        </BrandKitProvider>
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

const kit: SavedBrandKit = {
  id: 'kit-1',
  nome: 'Aurora',
  cores: { paleta: ['#123456'], principal: '#123456', secundaria: null },
  logoAssetId: 'asset-1',
  consentAt: '2026-12-14T00:00:00.000Z',
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

const referencia = (n: number) => ({ id: `00000000-0000-4000-8000-00000000000${n}`, q: 1 });

function selection(references = [referencia(1), referencia(2)]): SavedSelection {
  return {
    id: 'sel-1',
    title: 'Onboarding',
    references,
    version: 1,
    archivedAt: null,
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
  };
}

const revista: SavedMagazine = {
  id: 'mag-1',
  nome: 'Campanha de fim de ano',
  modelo: 'editorial',
  openCount: 3,
  lastOpenAt: '2026-12-15T12:00:00.000Z',
  openDays: { '2026-12-15': 3 },
  itemCount: 2,
  hasLink: true,
  linkToken: '11111111-1111-4111-8111-111111111111',
  branding: { marca: 'Aurora', paleta: ['#123456'], principal: '#123456', secundaria: null },
  archived: false,
  createdAt: '2026-12-14T00:00:00.000Z',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

beforeEach(() => {
  vi.mocked(listMyMagazines).mockReset().mockResolvedValue([]);
  vi.mocked(listMySelections).mockReset().mockResolvedValue([selection()]);
  vi.mocked(listMyBrandKits).mockReset().mockResolvedValue([kit]);
  vi.mocked(saveMyMagazine).mockReset().mockResolvedValue(revista);
  vi.mocked(duplicateMyMagazine).mockReset().mockResolvedValue(revista);
  vi.mocked(setMyMagazineArchived).mockReset().mockResolvedValue(true);
  vi.mocked(deleteMyMagazine).mockReset().mockResolvedValue(true);
  vi.mocked(createPersistentSharedSelectionFromReferences).mockReset().mockResolvedValue({
    token: '22222222-2222-4222-8222-222222222222',
    expiresAt: '2027-01-14T00:00:00.000Z',
    url: 'https://promo.test/selecoes/compartilhada?s=22222222-2222-4222-8222-222222222222',
  });
  vi.mocked(trackFunnelEvent).mockClear();
});

describe('MyMagazines', () => {
  it('sem login convida a entrar e nao consulta a conta', () => {
    renderList(null);
    expect(screen.getByText(/entre na sua conta para guardar revistas/i)).toBeInTheDocument();
    expect(listMyMagazines).not.toHaveBeenCalled();
  });

  it('lista vazia explica o estado e mostra a marca aplicada', async () => {
    renderList();
    expect(await screen.findByText(/nenhuma revista ainda/i)).toBeInTheDocument();
    expect(screen.getByText(/marca aplicada: Aurora/i)).toBeInTheDocument();
    // Z-255: a seção vazia sugere o proximo passo com um link, sem tour.
    expect(screen.getByRole('link', { name: /explorar catálogo para salvar uma seleção/i })).toHaveAttribute('href', '/catalogo');
  });

  it('mostra modelo, aberturas e o link publico de cada revista', async () => {
    vi.mocked(listMyMagazines).mockResolvedValue([revista]);
    renderList();
    expect(await screen.findByText('Campanha de fim de ano')).toBeInTheDocument();
    expect(screen.getByText(/Editorial .* 3 abertura/i)).toBeInTheDocument();
    // Z-249: a data da abertura mais recente separa uso real do link de updated_at.
    expect(screen.getByText(/última abertura em/i)).toBeInTheDocument();
  });

  it('diz quantas aberturas o link teve nos últimos 7 dias', async () => {
    vi.mocked(listMyMagazines).mockResolvedValue([
      { ...revista, openDays: { [magazineOpenDay()]: 4 } },
    ]);
    renderList();
    expect(await screen.findByText(/4 aberturas nos últimos 7 dias/)).toBeInTheDocument();
    expect(screen.getByText(/com link p.blico/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /copiar link/i })).toBeInTheDocument();
  });

  it('abre a revista da conta no leitor publico, com o modelo escolhido', async () => {
    vi.mocked(listMyMagazines).mockResolvedValue([revista]);
    renderList();
    const abrir = await screen.findByRole('link', { name: /abrir a revista campanha de fim de ano/i });
    expect(abrir).toHaveAttribute('href', expect.stringContaining('/revista/11111111-1111-4111-8111-111111111111?modelo=editorial'));
    expect(abrir).toHaveAttribute('target', '_blank');
  });

  it('guarda a revista com link quando a selecao cabe no limite publico', async () => {
    renderList();
    await screen.findByText(/nenhuma revista ainda/i);
    fireEvent.change(screen.getByLabelText(/sele..o salva/i), { target: { value: 'sel-1' } });
    expect(screen.getByLabelText(/nome da revista/i)).toHaveValue('Onboarding');
    fireEvent.click(screen.getByRole('button', { name: /guardar revista/i }));
    await waitFor(() => expect(saveMyMagazine).toHaveBeenCalledTimes(1));
    expect(createPersistentSharedSelectionFromReferences).toHaveBeenCalledTimes(1);
    expect(saveMyMagazine).toHaveBeenCalledWith(expect.objectContaining({
      nome: 'Onboarding',
      modelo: 'editorial',
      selectionToken: '22222222-2222-4222-8222-222222222222',
      branding: expect.objectContaining({ marca: 'Aurora' }),
    }));
    expect(trackFunnelEvent).toHaveBeenCalledWith('magazine_save', { template: 0 });
  });

  it('guarda a revista na ordem escolhida e sem os produtos ocultos', async () => {
    vi.mocked(listMySelections).mockResolvedValue([selection([referencia(1), referencia(2), referencia(3)])]);
    renderList();
    await screen.findByText(/nenhuma revista ainda/i);
    fireEvent.change(screen.getByLabelText(/sele..o salva/i), { target: { value: 'sel-1' } });
    fireEvent.click(screen.getByRole('button', { name: `Mover ${referencia(1).id} para baixo na revista` }));
    fireEvent.click(screen.getByRole('button', { name: `Ocultar ${referencia(3).id} na revista` }));
    fireEvent.click(screen.getByRole('button', { name: /guardar revista/i }));
    await waitFor(() => expect(saveMyMagazine).toHaveBeenCalledTimes(1));
    expect(saveMyMagazine).toHaveBeenCalledWith(expect.objectContaining({
      items: [{ id: referencia(2).id, q: 1 }, { id: referencia(1).id, q: 1 }],
    }));
    expect(vi.mocked(createPersistentSharedSelectionFromReferences).mock.calls[0]?.[0]).toEqual([
      { id: referencia(2).id, q: 1 },
      { id: referencia(1).id, q: 1 },
    ]);
  });

  it('acima de oito produtos guarda a revista sem link publico', async () => {
    vi.mocked(listMySelections).mockResolvedValue([selection(Array.from({ length: 9 }, (_, i) => referencia(i + 1)))]);
    renderList();
    await screen.findByText(/nenhuma revista ainda/i);
    fireEvent.change(screen.getByLabelText(/sele..o salva/i), { target: { value: 'sel-1' } });
    expect(screen.getByText(/acima de 8 produtos ela fica sem link/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /guardar revista/i }));
    await waitFor(() => expect(saveMyMagazine).toHaveBeenCalledTimes(1));
    expect(createPersistentSharedSelectionFromReferences).not.toHaveBeenCalled();
    expect(saveMyMagazine).toHaveBeenCalledWith(expect.objectContaining({ selectionToken: null }));
  });

  it('arquiva e so exclui depois da confirmacao em dois passos', async () => {
    vi.mocked(listMyMagazines).mockResolvedValue([revista]);
    renderList();
    await screen.findByText('Campanha de fim de ano');
    fireEvent.click(screen.getByRole('button', { name: /arquivar/i }));
    await waitFor(() => expect(setMyMagazineArchived).toHaveBeenCalledWith('mag-1', true));
    fireEvent.click(screen.getByRole('button', { name: /^excluir$/i }));
    expect(deleteMyMagazine).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /confirmar exclus/i }));
    await waitFor(() => expect(deleteMyMagazine).toHaveBeenCalledWith('mag-1'));
  });

  it('erro do servidor aparece no aviso e mantem a lista', async () => {
    vi.mocked(listMyMagazines).mockResolvedValue([revista]);
    vi.mocked(duplicateMyMagazine).mockRejectedValue(new Error('Sua conta guarda até 20 revistas ativas.'));
    renderList();
    await screen.findByText('Campanha de fim de ano');
    fireEvent.click(screen.getByRole('button', { name: /duplicar/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/20 revistas ativas/i);
    expect(screen.getByText('Campanha de fim de ano')).toBeInTheDocument();
  });
});
