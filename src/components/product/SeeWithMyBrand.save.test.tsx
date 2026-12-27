import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { SeeWithMyBrand } from './SeeWithMyBrand';
import { techniqueGroup } from '../../lib/mockup/techniqueGroup';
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

describe('SeeWithMyBrand — salvar na conta (Z-247)', () => {
  it('classifica o grupo da técnica sem expor a técnica exata', () => {
    expect(techniqueGroup('silk')).toBe('impressao');
    expect(techniqueGroup('laser_engraving')).toBe('gravacao');
    expect(techniqueGroup('embroidery')).toBe('bordado');
    expect(techniqueGroup(null)).toBe('outra');
  });

  it('envia a prévia como anexo, salva o mockup e emite mockup_save', async () => {
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Salvar na conta' }));
    await waitFor(() => expect(saveMyMockup).toHaveBeenCalledTimes(1));
    const anexo = vi.mocked(uploadMyBriefingAsset).mock.calls[0] ?? [];
    expect(anexo[1]).toBe('reference');
    expect(anexo[0]).toBeInstanceOf(File);
    expect(vi.mocked(saveMyMockup).mock.calls[0]?.[0]).toMatchObject({
      sku: 'CAN-001',
      imageAssetId: '55555555-5555-4555-8555-555555555555',
      logoAssetId: '44444444-4444-4444-8444-444444444444',
      area: { x: 10, y: 10, w: 30, h: 30 },
    });
    expect(trackFunnelEvent).toHaveBeenCalledWith('mockup_save', { tecnica_grupo: 'impressao' });
    expect(await screen.findByText(/Prévia salva em “Meus mockups”/)).toBeTruthy();
  });

  it('mostra o erro do banco sem fingir que salvou', async () => {
    vi.mocked(saveMyMockup).mockRejectedValue(new Error('Você chegou a 50 mockups. Apague um para guardar outro.'));
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Salvar na conta' }));
    expect(await screen.findByText(/chegou a 50 mockups/)).toBeTruthy();
    expect(trackFunnelEvent).not.toHaveBeenCalledWith('mockup_save', expect.anything());
  });

  it('a instrução de ajuste serve a quem não tem teclado', async () => {
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    // No celular as setas da tela são o caminho; o teclado é só uma alternativa.
    expect(await screen.findByText(/^Cada seta acima move o logo 1%/)).toHaveTextContent('Use as setas do teclado se preferir');
  });

  it('sem conta mostra o caminho de login em vez do botão', async () => {
    renderBrand(null);
    // Sem conta a prévia ainda é possível com o logo deste aparelho; o botão de
    // guardar nunca aparece porque o mockup só existe dentro de uma conta.
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(screen.queryByRole('button', { name: 'Salvar na conta' })).toBeNull();
    // `/entrar` é a rota de login do App.tsx; `/conta` nunca existiu.
    expect(await screen.findByRole('link', { name: 'Entre na sua conta' })).toHaveAttribute('href', '/entrar');
  });
});
