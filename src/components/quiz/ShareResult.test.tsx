import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShareResult } from './ShareResult';

const mocks = vi.hoisted(() => ({ track: vi.fn() }));
const brandMocks = vi.hoisted(() => ({
  active: null as null | { id: string | null; nome: string; acento: string | null; logoAssetId: string | null; logoDataUrl: string | null; paleta: string[] },
  logoSource: vi.fn(),
}));
vi.mock('../../context/brandKit', () => ({ useBrandKit: () => ({ active: brandMocks.active }) }));
vi.mock('../../lib/brandKit', () => ({ brandLogoSource: brandMocks.logoSource }));

vi.mock('../../lib/analytics', () => ({ trackFunnelEvent: mocks.track }));
vi.mock('../../lib/siteOrigin', () => ({ publicSiteOrigin: () => 'https://promo.test' }));

const baseProps = {
  name: '',
  suggestedName: 'Boas-vindas de janeiro',
  labels: ['Onboarding', 'Time interno', '40 pessoas'],
  skus: ['MO-42', 'CA-10'],
  mechanics: ['Caixa que abre devagar', 'Cartao com o nome', 'Surpresa no fundo'],
  deadline: '2027-03-10',
  onNameChange: vi.fn(),
};

function renderShare(overrides: Partial<typeof baseProps> = {}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const props = { ...baseProps, ...overrides } as any;
  return render(<ShareResult {...props} />);
}

beforeEach(() => {
  mocks.track.mockClear();
  brandMocks.active = null;
  brandMocks.logoSource.mockReset();
  brandMocks.logoSource.mockResolvedValue(null);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ token: 'tok-123' }),
  }));
});

afterEach(() => {
  brandMocks.active = null;
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'share');
});

describe('Z-094: compartilhar o resultado do quiz', () => {
  it('pede o token ao servidor com nome, rotulos e ate tres SKUs', async () => {
    renderShare({ name: 'Kickoff 2027', skus: ['MO-42', 'CA-10', 'PB-1', 'ZZ-9'] });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copiar link/ }));
    });
    const [url, init] = (fetch as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0]!;
    expect(url).toBe('/api/campaign-token');
    const body = JSON.parse(String(init.body));
    expect(body.n).toBe('Kickoff 2027');
    expect(body.r).toEqual(baseProps.labels);
    // So tres SKUs vao no link, como no Modo escolha.
    expect(body.k).toEqual(['MO-42', 'CA-10', 'PB-1']);
    expect(body.d).toBe('2027-03-10');
  });

  it('copia o link do resultado com a origem do quiz e conta quiz_share', async () => {
    renderShare();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copiar link/ }));
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('https://promo.test/campanha/tok-123?o=quiz');
    expect(mocks.track).toHaveBeenCalledWith('quiz_share', { mode: 'copy' });
    expect(screen.getByRole('link', { name: /Abrir o link/ })).toHaveAttribute('href', 'https://promo.test/campanha/tok-123?o=quiz');
  });

  it('com Web Share o menu do sistema e usado e o evento sai como native', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
    renderShare({ name: 'Kickoff 2027' });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Mandar para o time/ }));
    });
    expect(share).toHaveBeenCalledWith({
      title: 'Kickoff 2027',
      text: expect.stringContaining('Kickoff 2027'),
      url: 'https://promo.test/campanha/tok-123',
    });
    expect(mocks.track).toHaveBeenCalledWith('quiz_share', { mode: 'native' });
  });

  it('trocar o nome invalida o link anterior', async () => {
    renderShare({ name: 'Kickoff 2027' });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copiar link/ }));
    });
    expect(screen.getByRole('link', { name: /Abrir o link/ })).toBeInTheDocument();
    await act(async () => {
      fireEvent.change(screen.getByLabelText(/Nome da campanha/), { target: { value: 'Kickoff 2028' } });
    });
    expect(baseProps.onNameChange).toHaveBeenCalledWith('Kickoff 2028');
    expect(screen.queryByRole('link', { name: /Abrir o link/ })).not.toBeInTheDocument();
  });

  it('sem canvas o cartao abre a capa publicada em vez de ficar sem nada', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    renderShare();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Baixar cartão/ }));
    });
    expect(open).toHaveBeenCalledWith('/images/og/campanha-stories.png', '_blank', 'noopener');
    expect(screen.getByRole('status')).toHaveTextContent(/Abrindo a capa/);
    open.mockRestore();
  });

  it('falha do servidor mostra recado sem esconder o resultado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
    renderShare();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Copiar link/ }));
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/O link não saiu agora/);
    expect(mocks.track).not.toHaveBeenCalled();
  });
});
describe('Z-243: marca ativa no cartao baixado', () => {
  it('passa nome, cor e logo resolvido do kit para o cartao do story', async () => {
    brandMocks.active = { id: null, nome: 'Grupo Aurora', acento: '#112233', logoAssetId: null, logoDataUrl: null, paleta: [] };
    const fillText = vi.fn();
    const ctx = { fillRect: vi.fn(), fillText, drawImage: vi.fn(), measureText: (text: string) => ({ width: text.length * 20 }), fillStyle: '', font: '' };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(new Blob(['png'], { type: 'image/png' })));
    class FakeURL extends URL {}
    vi.stubGlobal('URL', Object.assign(FakeURL, { createObjectURL: vi.fn(() => 'blob:card'), revokeObjectURL: vi.fn() }));
    renderShare();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Baixar cart.o/ }));
    });
    await vi.waitFor(() => expect(fillText.mock.calls.some((call) => call[0] === 'Grupo Aurora')).toBe(true));
    expect(brandMocks.logoSource).toHaveBeenCalledWith(expect.objectContaining({ nome: 'Grupo Aurora' }));
  });
});

describe('cartao baixado', () => {
  it('imprime as mecanicas do resultado, nao so o titulo da secao', async () => {
    const fillText = vi.fn();
    const ctx = { fillRect: vi.fn(), fillText, drawImage: vi.fn(), measureText: (text: string) => ({ width: text.length * 20 }), fillStyle: '', font: '' };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(new Blob(['png'], { type: 'image/png' })));
    class FakeURL extends URL {}
    vi.stubGlobal('URL', Object.assign(FakeURL, { createObjectURL: vi.fn(() => 'blob:card'), revokeObjectURL: vi.fn() }));
    renderShare();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Baixar cart.o/ }));
    });
    const textos = fillText.mock.calls.map((call) => String(call[0]));
    for (const mecanica of baseProps.mechanics) expect(textos).toContain(mecanica);
  });
});
