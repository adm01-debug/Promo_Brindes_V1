import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudioPage } from './StudioPage';
import { writeBrandKitDraft, type BrandKitDraft } from '../lib/brandKit';
import { CustomerAuthContext, type CustomerAuthValue } from '../context/customerAuth';

vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));

const kit: BrandKitDraft = {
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

const authAnonimo: CustomerAuthValue = {
  configured: true,
  loading: false,
  initializationFailed: false,
  user: null,
  identityEpoch: 0,
  retryInitialization: () => undefined,
  claimHistory: async () => 0,
  signOut: async () => undefined,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <CustomerAuthContext.Provider value={authAnonimo}>
        <StudioPage />
      </CustomerAuthContext.Provider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  writeBrandKitDraft(null);
});

describe('StudioPage', () => {
  it('abre com o convite de envio quando não há marca guardada', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: /envie o logo para o estúdio começar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /enviar o logo/i })).toBeInTheDocument();
  });

  it('mostra a marca guardada com a cor primária', () => {
    writeBrandKitDraft(kit);
    renderPage();
    expect(screen.getByRole('img', { name: /logo de aurora/i })).toBeInTheDocument();
    expect(screen.getAllByText('#123456').length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /escolher brindes com esta marca/i })).toBeInTheDocument();
  });

  it('diz onde a marca fica e como apagar', () => {
    renderPage();
    expect(screen.getByText(/ficam só neste navegador, até você apagar/i)).toBeInTheDocument();
  });
});
