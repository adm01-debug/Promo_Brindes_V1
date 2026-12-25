import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { SeeWithMyBrand } from './SeeWithMyBrand';
import { startParticleReveal } from '../../lib/mockup/particleReveal';
import { CustomerAuthContext, type CustomerAuthValue } from '../../context/customerAuth';
import { trackFunnelEvent } from '../../lib/analytics';
import { uploadMyBriefingAsset } from '../../lib/briefingAssets';
import { saveMyMockup } from '../../lib/customerMockups';

const canvas = document.createElement('canvas');
canvas.width = 10;
canvas.height = 10;

vi.mock('../../context/brandKit', () => ({
  useBrandKit: () => ({
    kits: [],
    active: { id: 'k1', nome: 'Marca', acento: null, logoAssetId: '44444444-4444-4444-8444-444444444444', logoDataUrl: 'data:image/png;base64,AA==', paleta: [] },
    loading: false,
    setActiveKit: () => undefined,
    reload: () => undefined,
  }),
}));
vi.mock('../../lib/siteSupabase', () => ({ siteSupabase: {} }));
vi.mock('../../lib/brandKit', () => ({ brandLogoSource: vi.fn().mockResolvedValue('data:image/png;base64,AA==') }));
// jsdom não decodifica imagens: foto e logo entram como bitmap simulado.
vi.mock('../../lib/mockup/compose', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/mockup/compose')>();
  return {
    ...real,
    composeUnavailable: vi.fn(() => null),
  fitBitmap: vi.fn(async () => ({ close: () => undefined })),
    composeMockup: vi.fn(() => canvas),
    downloadMockup: vi.fn(),
  };
});
vi.mock('../../lib/mockup/particleReveal', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/mockup/particleReveal')>();
  return { ...real, startParticleReveal: vi.fn() };
});
vi.mock('../../lib/briefingAssets', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/briefingAssets')>();
  return { ...real, uploadMyBriefingAsset: vi.fn() };
});
vi.mock('../../lib/customerMockups', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/customerMockups')>();
  return { ...real, saveMyMockup: vi.fn() };
});
vi.mock('../../lib/analytics', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/analytics')>();
  return { ...real, trackFunnelEvent: vi.fn() };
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

function renderBrand(user: User | null = usuario) {
  return render(
    <MemoryRouter initialEntries={['/produto/caneca']}>
      <CustomerAuthContext.Provider value={authValue(user)}>
        <SeeWithMyBrand
          photoUrl="data:image/png;base64,BB=="
          area={{ x: 10, y: 10, w: 30, h: 30 }}
          sku="CAN-001"
          productName="Caneca"
          techniqueId="silk"
        />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

const originalImageBitmap = Object.getOwnPropertyDescriptor(globalThis, 'createImageBitmap');

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(uploadMyBriefingAsset).mockResolvedValue({ id: '55555555-5555-4555-8555-555555555555' } as never);
  vi.mocked(saveMyMockup).mockResolvedValue({ id: '66666666-6666-4666-8666-666666666666' } as never);
  // jsdom não decodifica imagens: toda Image dispara onload no próximo tick.
  vi.stubGlobal('Image', class {
    crossOrigin = '';
    width = 10;
    height = 10;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) {
      setTimeout(() => {
        try { this.onload?.(); } catch { this.onerror?.(); }
      }, 0);
    }
  });
  // `carregarImagem` chama createImageBitmap direto do global; sem decoder no
  // jsdom, devolve um bitmap simulado para a composição continuar.
  Object.defineProperty(globalThis, 'createImageBitmap', {
    configurable: true,
    writable: true,
    value: async () => ({ close: () => undefined, width: 10, height: 10 }),
  });
  // O jsdom não implementa toDataURL/toBlob: a prévia vira uma data URL fixa
  // e o PNG que sobe é um conteúdo qualquer (o upload é mockado).
  Object.defineProperty(window.HTMLCanvasElement.prototype, 'toDataURL', {
    configurable: true,
    value: () => 'data:image/png;base64,CC==',
  });
  Object.defineProperty(window.HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value: (callback: (blob: Blob) => void) => callback(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })),
  });
});

afterAll(() => {
  if (!originalImageBitmap) delete (globalThis as { createImageBitmap?: unknown }).createImageBitmap;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SeeWithMyBrand — revelação em pontos', () => {
  const overlay = () => document.querySelector('canvas.see-brand__reveal');

  it('a prévia recém-criada toca a revelação por cima da imagem e some ao terminar', async () => {
    const cancelar = vi.fn();
    vi.mocked(startParticleReveal).mockReturnValue(cancelar);
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(await screen.findByAltText('Caneca com a sua marca')).toBeTruthy();
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
    const [alvo, composto, aoTerminar] = vi.mocked(startParticleReveal).mock.calls[0] ?? [];
    expect(alvo).toBe(overlay());
    expect(alvo?.getAttribute('aria-hidden')).toBe('true');
    expect(composto).toBe(canvas);
    act(() => { aoTerminar?.(); });
    expect(overlay()).toBeNull();
    expect(cancelar).toHaveBeenCalled();
    expect(screen.getByAltText('Caneca com a sua marca')).toBeTruthy();
  });

  it('quando não dá para animar (movimento reduzido, CORS), a imagem aparece direto', async () => {
    vi.mocked(startParticleReveal).mockReturnValue(null);
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(await screen.findByAltText('Caneca com a sua marca')).toBeTruthy();
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
    expect(overlay()).toBeNull();
  });

  it('ajustar a posição interrompe a revelação e não toca outra', async () => {
    const cancelar = vi.fn();
    vi.mocked(startParticleReveal).mockReturnValue(cancelar);
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    await screen.findByAltText('Caneca com a sua marca');
    fireEvent.click(screen.getByRole('button', { name: 'Logo maior' }));
    await waitFor(() => expect(overlay()).toBeNull());
    expect(cancelar).toHaveBeenCalledTimes(1);
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
  });

  it('fechar a janela no meio cancela; reabrir mostra a prévia pronta, sem repetir', async () => {
    const cancelar = vi.fn();
    vi.mocked(startParticleReveal).mockReturnValue(cancelar);
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    await screen.findByAltText('Caneca com a sua marca');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar prévia' }));
    expect(cancelar).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(screen.getByAltText('Caneca com a sua marca')).toBeTruthy();
    expect(overlay()).toBeNull();
    expect(startParticleReveal).toHaveBeenCalledTimes(1);
  });

  it('salvar durante a revelação envia a imagem composta, não o quadro animado', async () => {
    vi.mocked(startParticleReveal).mockReturnValue(vi.fn());
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Salvar na conta' }));
    await waitFor(() => expect(saveMyMockup).toHaveBeenCalledTimes(1));
    expect(overlay()).not.toBeNull();
    expect(trackFunnelEvent).toHaveBeenCalledWith('mockup_create', { superficie: 'produto' });
  });
});

describe('SeeWithMyBrand — foto que não carrega', () => {
  const FOTO = 'data:image/png;base64,BB==';

  /** Simula o servidor da foto: `comCors` vale para o pedido da composição, `semCors` para a foto comum. */
  function servidorDaFoto({ comCors, semCors }: { comCors: boolean; semCors: boolean }) {
    vi.stubGlobal('Image', class {
      crossOrigin = '';
      width = 10;
      height = 10;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(value: string) {
        const abre = value !== FOTO || (this.crossOrigin ? comCors : semCors);
        setTimeout(() => (abre ? this.onload?.() : this.onerror?.()), 0);
      }
    });
  }

  it('servidor sem CORS: avisa que o produto não tem prévia, sem mandar tentar de novo', async () => {
    servidorDaFoto({ comCors: false, semCors: true });
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(await screen.findByText('Este produto ainda não tem prévia com marca.')).toBeTruthy();
    expect(screen.queryByText(/Tente de novo/)).toBeNull();
    expect(startParticleReveal).not.toHaveBeenCalled();
  });

  it('foto fora do ar: continua pedindo para tentar de novo', async () => {
    servidorDaFoto({ comCors: false, semCors: false });
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(await screen.findByText('Não conseguimos carregar a foto agora. Tente de novo em instantes.')).toBeTruthy();
    expect(screen.queryByText('Este produto ainda não tem prévia com marca.')).toBeNull();
  });
});
