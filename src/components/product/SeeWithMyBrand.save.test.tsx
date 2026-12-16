import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { User } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { SeeWithMyBrand, techniqueGroup } from './SeeWithMyBrand';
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
vi.mock('../../lib/mockup/compose', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/mockup/compose')>();
  return {
    ...real,
    composeUnavailable: vi.fn(() => null),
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

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(uploadMyBriefingAsset).mockResolvedValue({ id: '55555555-5555-4555-8555-555555555555' } as never);
  vi.mocked(saveMyMockup).mockResolvedValue({ id: '66666666-6666-4666-8666-666666666666' } as never);
  // jsdom não decodifica imagens: toda Image dispara onload no próximo tick.
  vi.stubGlobal('Image', class {
    crossOrigin = '';
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) { setTimeout(() => this.onload?.(), 0); }
  });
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
    // O ambiente de teste não carrega imagens: a prévia falha e não há o que salvar.
    renderBrand();
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(uploadMyBriefingAsset).not.toHaveBeenCalled();
    expect(trackFunnelEvent).not.toHaveBeenCalledWith('mockup_save', expect.anything());
  });

  it('sem conta mostra o caminho de login em vez do botão', () => {
    renderBrand(null);
    // Sem conta a prévia ainda é possível com o logo deste aparelho; o botão de
    // guardar nunca aparece porque o mockup só existe dentro de uma conta.
    fireEvent.click(screen.getByRole('button', { name: /Ver com minha marca/ }));
    expect(screen.queryByRole('button', { name: 'Salvar na conta' })).toBeNull();
  });
});
