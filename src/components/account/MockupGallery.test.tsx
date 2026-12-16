import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MockupGallery } from './MockupGallery';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import type { SavedMockup } from '../../lib/customerMockups';
import { deleteMyMockup, listMyMockups, mockupImageUrl } from '../../lib/customerMockups';
import { fetchProductsBySkus } from '../../lib/catalog';

vi.mock('../../lib/customerMockups', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/customerMockups')>();
  return {
    ...real,
    listMyMockups: vi.fn(),
    deleteMyMockup: vi.fn(),
    mockupImageUrl: vi.fn(),
  };
});
vi.mock('../../lib/catalog', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/catalog')>();
  return { ...real, fetchProductsBySkus: vi.fn() };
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

function renderGallery(user: User | null = usuario) {
  return render(
    <MemoryRouter initialEntries={['/minha-conta']}>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <MockupGallery />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

const mockup: SavedMockup = {
  id: '22222222-2222-4222-8222-222222222222',
  sku: 'CAN-001',
  area: { x: 10, y: 20, w: 30, h: 40 },
  logoAssetId: null,
  imageAssetId: '33333333-3333-4333-8333-333333333333',
  imagePath: 'u-1/reference/abc.png',
  imageAvailable: true,
  createdAt: '2026-12-16T12:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listMyMockups).mockResolvedValue([mockup]);
  vi.mocked(mockupImageUrl).mockResolvedValue('https://exemplo.test/abc.png');
  vi.mocked(fetchProductsBySkus).mockResolvedValue([]);
  vi.mocked(deleteMyMockup).mockResolvedValue(true);
});

describe('MockupGallery', () => {
  it('mostra o produto pelo nome do catálogo e a contagem de 50', async () => {
    vi.mocked(fetchProductsBySkus).mockResolvedValue([{ sku: 'CAN-001', name: 'Caneca térmica' } as never]);
    renderGallery();
    expect(await screen.findByText('Caneca térmica')).toBeTruthy();
    expect(screen.getByText('1 de 50 mockups')).toBeTruthy();
    expect(await screen.findByAltText('Prévia do mockup de Caneca térmica')).toBeTruthy();
  });

  it('mantém a prévia quando o produto saiu do catálogo (I11)', async () => {
    renderGallery();
    expect(await screen.findByText('Produto indisponível')).toBeTruthy();
    expect(screen.getByText('CAN-001')).toBeTruthy();
    expect(await screen.findByAltText('Prévia do mockup de CAN-001')).toBeTruthy();
    expect(fetchProductsBySkus).toHaveBeenCalledWith(['CAN-001']);
  });

  it('avisa quando a imagem expirou na retenção', async () => {
    vi.mocked(listMyMockups).mockResolvedValue([{ ...mockup, imageAvailable: false }]);
    vi.mocked(mockupImageUrl).mockResolvedValue(null);
    renderGallery();
    expect(await screen.findByText('Imagem expirou')).toBeTruthy();
    expect(mockupImageUrl).toHaveBeenCalledWith(expect.objectContaining({ imageAvailable: false }));
  });

  it('apaga só depois da confirmação', async () => {
    renderGallery();
    fireEvent.click(await screen.findByRole('button', { name: /Apagar/ }));
    expect(deleteMyMockup).not.toHaveBeenCalled();
    vi.mocked(listMyMockups).mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir agora' }));
    await waitFor(() => expect(deleteMyMockup).toHaveBeenCalledWith(mockup.id));
    expect(await screen.findByText('Mockup excluído da conta.')).toBeTruthy();
    expect(await screen.findByText(/Nenhuma prévia salva ainda/)).toBeTruthy();
  });

  it('mostra o erro devolvido pelo banco', async () => {
    vi.mocked(deleteMyMockup).mockRejectedValue(new Error('Este mockup não foi encontrado. Recarregue a página.'));
    renderGallery();
    fireEvent.click(await screen.findByRole('button', { name: /Apagar/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir agora' }));
    expect((await screen.findByRole('alert')).textContent).toContain('não foi encontrado');
  });

  it('pede login quando ninguém está logado', async () => {
    renderGallery(null);
    expect(await screen.findByText('Entre na sua conta para guardar mockups.')).toBeTruthy();
    expect(listMyMockups).not.toHaveBeenCalled();
  });
});
