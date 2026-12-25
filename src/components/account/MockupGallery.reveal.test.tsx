import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MockupGallery } from './MockupGallery';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import type { SavedMockup } from '../../lib/customerMockups';
import { deleteMyMockup, listMyMockups, mockupImageUrl } from '../../lib/customerMockups';
import { fetchProductsBySkus } from '../../lib/catalog';
import { startParticleReveal } from '../../lib/mockup/particleReveal';

vi.mock('../../lib/customerMockups', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/customerMockups')>();
  return { ...real, listMyMockups: vi.fn(), deleteMyMockup: vi.fn(), mockupImageUrl: vi.fn() };
});
vi.mock('../../lib/catalog', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/catalog')>();
  return { ...real, fetchProductsBySkus: vi.fn() };
});
vi.mock('../../lib/mockup/particleReveal', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/mockup/particleReveal')>();
  return { ...real, startParticleReveal: vi.fn() };
});

const auth: CustomerAuthValue = {
  configured: true,
  loading: false,
  initializationFailed: false,
  user: { id: 'u-1', email: 'cliente@exemplo.com' } as User,
  identityEpoch: 0,
  retryInitialization: () => undefined,
  claimHistory: async () => 0,
  signOut: async () => undefined,
};

function mockup(numero: number): SavedMockup {
  return {
    id: `2222222${numero}-2222-4222-8222-222222222222`,
    sku: `CAN-00${numero}`,
    area: { x: 10, y: 20, w: 30, h: 40 },
    logoAssetId: null,
    imageAssetId: '33333333-3333-4333-8333-333333333333',
    imagePath: `u-1/reference/${numero}.png`,
    imageAvailable: true,
    createdAt: '2026-12-16T12:00:00.000Z',
  };
}

function movimento(reduzido: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduzido })));
}

async function abrir(itens: SavedMockup[]) {
  vi.mocked(listMyMockups).mockResolvedValue(itens);
  render(
    <MemoryRouter initialEntries={['/minha-conta']}>
      <CustomerAuthContext.Provider value={auth}>
        <MockupGallery />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
  return waitFor(() => {
    const fotos = screen.getAllByAltText(/^Prévia do mockup de/);
    expect(fotos).toHaveLength(itens.length);
    return fotos as HTMLImageElement[];
  });
}

const pontos = () => document.querySelectorAll('canvas.mockup-gallery__reveal');

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(mockupImageUrl).mockImplementation(async (item) => `https://exemplo.test/${item.imagePath}?assinatura=1`);
  vi.mocked(fetchProductsBySkus).mockResolvedValue([]);
  vi.mocked(deleteMyMockup).mockResolvedValue(true);
  vi.mocked(startParticleReveal).mockReturnValue(() => undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('MockupGallery: miniaturas em pontos', () => {
  it('cada miniatura toca uma vez, em fila, com o ritmo curto aprovado', async () => {
    movimento(false);
    const fotos = await abrir([mockup(1), mockup(2)]);
    expect(pontos()).toHaveLength(2);
    expect(pontos()[0]).toHaveAttribute('aria-hidden', 'true');
    expect(fotos[0]).toHaveAttribute('crossorigin', 'anonymous');
    // Enquanto a foto não chega, a miniatura fica tampada e nada toca.
    expect(startParticleReveal).not.toHaveBeenCalled();

    vi.useFakeTimers();
    fotos.forEach((foto) => fireEvent.load(foto));
    act(() => { vi.advanceTimersByTime(1); });
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
    act(() => { vi.advanceTimersByTime(149); });
    expect(startParticleReveal).toHaveBeenCalledTimes(2);
    const [overlay, origem, , opcoes] = vi.mocked(startParticleReveal).mock.calls[0] ?? [];
    expect(overlay).toBe(pontos()[0]);
    expect(origem).toBe(fotos[0]);
    expect(opcoes).toEqual({ seconds: 1.6, share: 0.45, tileColor: '#fffef8' });
    expect(pontos()[0]).toHaveAttribute('data-playing', 'true');

    // Fim da animação: o quadro de pontos sai e sobra só a imagem.
    act(() => { vi.mocked(startParticleReveal).mock.calls.forEach((chamada) => chamada[2]()); });
    expect(pontos()).toHaveLength(0);
    expect(fotos[0]).toBeVisible();
  });

  it('com "menos movimento" a imagem aparece direto, pedida do jeito de sempre', async () => {
    movimento(true);
    const fotos = await abrir([mockup(1)]);
    fireEvent.load(fotos[0] as HTMLImageElement);
    expect(pontos()).toHaveLength(0);
    expect(fotos[0]).not.toHaveAttribute('crossorigin');
    expect(startParticleReveal).not.toHaveBeenCalled();
  });

  it('servidor que recusa CORS: pede a imagem de novo sem CORS e não anima', async () => {
    movimento(false);
    const fotos = await abrir([mockup(1)]);
    fireEvent.error(fotos[0] as HTMLImageElement);
    expect(pontos()).toHaveLength(0);
    expect(screen.getByAltText(/^Prévia do mockup de/)).not.toHaveAttribute('crossorigin');
    fireEvent.load(screen.getByAltText(/^Prévia do mockup de/));
    expect(startParticleReveal).not.toHaveBeenCalled();
  });

  it('quando o efeito desiste (foto sem figura, canvas bloqueado), a tampa sai', async () => {
    movimento(false);
    vi.mocked(startParticleReveal).mockReturnValue(null);
    const fotos = await abrir([mockup(1)]);
    vi.useFakeTimers();
    fireEvent.load(fotos[0] as HTMLImageElement);
    act(() => { vi.advanceTimersByTime(1); });
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
    expect(pontos()).toHaveLength(0);
  });

  it('só toca quando a miniatura entra na tela', async () => {
    movimento(false);
    let avisar: ((entradas: { isIntersecting: boolean }[]) => void) | undefined;
    const desligar = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: (entradas: { isIntersecting: boolean }[]) => void) { avisar = callback; }
      observe() { return undefined; }
      disconnect() { desligar(); }
    });
    const fotos = await abrir([mockup(1)]);
    vi.useFakeTimers();
    fireEvent.load(fotos[0] as HTMLImageElement);
    act(() => { vi.advanceTimersByTime(500); });
    expect(startParticleReveal).not.toHaveBeenCalled();
    act(() => { avisar?.([{ isIntersecting: false }]); });
    act(() => { vi.advanceTimersByTime(500); });
    expect(startParticleReveal).not.toHaveBeenCalled();
    act(() => { avisar?.([{ isIntersecting: true }]); });
    act(() => { vi.advanceTimersByTime(1); });
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
    expect(desligar).toHaveBeenCalled();
  });

  it('apagar um mockup não faz as outras miniaturas tocarem de novo', async () => {
    movimento(false);
    const fotos = await abrir([mockup(1), mockup(2)]);
    fotos.forEach((foto) => fireEvent.load(foto));
    await waitFor(() => expect(startParticleReveal).toHaveBeenCalledTimes(2));
    act(() => { vi.mocked(startParticleReveal).mock.calls.forEach((chamada) => chamada[2]()); });

    vi.mocked(listMyMockups).mockResolvedValue([mockup(2)]);
    fireEvent.click(screen.getAllByRole('button', { name: /Apagar/ })[0] as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir agora' }));
    await waitFor(() => expect(screen.getAllByAltText(/^Prévia do mockup de/)).toHaveLength(1));
    fireEvent.load(screen.getByAltText(/^Prévia do mockup de/));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 200)); });
    expect(startParticleReveal).toHaveBeenCalledTimes(2);
    expect(pontos()).toHaveLength(0);
  });

  it('sair da página no meio cancela a animação', async () => {
    movimento(false);
    const cancelar = vi.fn();
    vi.mocked(startParticleReveal).mockReturnValue(cancelar);
    vi.mocked(listMyMockups).mockResolvedValue([mockup(1)]);
    const { unmount } = render(
      <MemoryRouter initialEntries={['/minha-conta']}>
        <CustomerAuthContext.Provider value={auth}>
          <MockupGallery />
        </CustomerAuthContext.Provider>
      </MemoryRouter>,
    );
    const foto = await screen.findByAltText(/^Prévia do mockup de/);
    fireEvent.load(foto);
    await waitFor(() => expect(startParticleReveal).toHaveBeenCalledTimes(1));
    unmount();
    expect(cancelar).toHaveBeenCalled();
  });
});
