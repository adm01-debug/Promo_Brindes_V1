import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShortVideo } from './ShortVideo';
import { forgetSoundOptIn, hasSoundOptIn } from '../../lib/soundSession';

const { trackFunnelEvent } = vi.hoisted(() => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../../lib/analytics', () => ({ trackFunnelEvent }));

beforeEach(() => forgetSoundOptIn());

type ObserverCallback = (entries: Array<{ intersectionRatio: number }>) => void;
const observers: Array<{ callback: ObserverCallback; observed: Element[] }> = [];

class MockIntersectionObserver {
  private entry: { callback: ObserverCallback; observed: Element[] };
  constructor(callback: ObserverCallback) {
    this.entry = { callback, observed: [] };
    observers.push(this.entry);
  }
  observe(target: Element) { this.entry.observed.push(target); }
  disconnect() { this.entry.observed = []; }
  unobserve() {}
  takeRecords() { return []; }
}

const VIDEO = { mp4: '/videos/02469.mp4', poster: '/images/02469.jpg', legenda: 'Caneca em uso no escritório.' };

function stubMatchMedia(reduce: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: reduce && query.includes('reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })),
  });
}

function lastObserver() {
  const entry = observers[observers.length - 1];
  if (!entry) throw new Error('nenhum IntersectionObserver criado');
  return entry;
}

function renderVideo() {
  return render(<ShortVideo video={VIDEO} productId="prod-1" productName="Caneca Térmica" />);
}

describe('ShortVideo (Z-067)', () => {
  beforeEach(() => {
    observers.length = 0;
    trackFunnelEvent.mockClear();
    stubMatchMedia(false);
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, writable: true, value: vi.fn().mockResolvedValue(undefined) });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', { configurable: true, writable: true, value: vi.fn() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('não renderiza nada quando o conteúdo não tem vídeo', () => {
    const { container } = render(<ShortVideo video={{ poster: '/images/02469.jpg' }} productId="prod-1" productName="Caneca" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('carrega sob demanda, sem som e com a legenda em texto', () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    expect(video.getAttribute('preload')).toBe('none');
    expect(video.getAttribute('poster')).toBe('/images/02469.jpg');
    expect(video.muted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.getAttribute('playsinline')).not.toBeNull();
    expect(screen.getByText('Caneca em uso no escritório.')).toBeInTheDocument();
  });

  it('toca ao entrar 60% na tela e registra o play uma única vez', async () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    await act(async () => { lastObserver().callback([{ intersectionRatio: 0.7 }]); });
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
    fireEvent.play(video);
    fireEvent.play(video);
    expect(trackFunnelEvent).toHaveBeenCalledTimes(1);
    expect(trackFunnelEvent).toHaveBeenCalledWith('product_video_play', { product_id: 'prod-1' });
  });

  it('a faixa de duracao assistida fecha quando o video pausa (Z-145)', async () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    Object.defineProperty(video, 'duration', { configurable: true, get: () => 20 });
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 0 });
    Object.defineProperty(video, 'paused', { configurable: true, get: () => true });
    fireEvent.play(video);
    video.currentTime = 11;
    fireEvent.pause(video);
    expect(trackFunnelEvent).toHaveBeenLastCalledWith('product_video_play', { product_id: 'prod-1', faixa: '50-75' });
  });

  it('quem ve o video inteiro cai na faixa 75+ e conta uma vez', async () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    Object.defineProperty(video, 'duration', { configurable: true, get: () => 10 });
    Object.defineProperty(video, 'currentTime', { configurable: true, writable: true, value: 0 });
    Object.defineProperty(video, 'paused', { configurable: true, get: () => true });
    fireEvent.play(video);
    video.currentTime = 9.5;
    fireEvent.ended(video);
    fireEvent.pause(video);
    const chamadas = trackFunnelEvent.mock.calls.filter(([nome]) => nome === 'product_video_play');
    expect(chamadas.at(-1)).toEqual(['product_video_play', { product_id: 'prod-1', faixa: '75+' }]);
    expect(chamadas.some(([, dados]) => dados.faixa === '75+')).toBe(true);
  });

  it('pausa ao sair da tela', async () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    Object.defineProperty(video, 'paused', { configurable: true, get: () => false });
    await act(async () => { lastObserver().callback([{ intersectionRatio: 0.2 }]); });
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
  });

  it('com menos animação, fica no poster até o visitante pedir play', async () => {
    stubMatchMedia(true);
    renderVideo();
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reproduzir' }));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });

  it('com play recusado pelo navegador, deixa o botão de reproduzir', async () => {
    Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, writable: true, value: vi.fn().mockRejectedValue(new Error('NotAllowedError')) });
    renderVideo();
    await act(async () => { lastObserver().callback([{ intersectionRatio: 0.8 }]); });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reproduzir' })).toBeInTheDocument());
  });

  it('se o arquivo falha, fica o poster com aviso e sem controles', () => {
    renderVideo();
    fireEvent.error(screen.getByLabelText('Vídeo de uso: Caneca Térmica'));
    expect(screen.getByRole('status')).toHaveTextContent('Vídeo indisponível agora.');
    expect(screen.queryByRole('button', { name: /som do vídeo/ })).not.toBeInTheDocument();
  });

  it('o botão de som liga e desliga o áudio com rótulo acessível', () => {
    renderVideo();
    const video = screen.getByLabelText('Vídeo de uso: Caneca Térmica') as HTMLVideoElement;
    const sound = screen.getByRole('button', { name: 'Ativar som do vídeo' });
    expect(sound).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(sound);
    expect(video.muted).toBe(false);
    expect(screen.getByRole('button', { name: 'Desativar som do vídeo' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('ShortVideo (Z-071)', () => {
  beforeEach(() => {
    observers.length = 0;
    stubMatchMedia(false);
    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, writable: true, value: vi.fn().mockResolvedValue(undefined) });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', { configurable: true, writable: true, value: vi.fn() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('ligar o som num item nao liga nos demais e cada botao responde pelo seu video', () => {
    render(
      <>
        <ShortVideo video={VIDEO} productId="prod-1" productName="Caneca" />
        <ShortVideo video={VIDEO} productId="prod-2" productName="Garrafa" />
      </>,
    );
    const [caneca, garrafa] = Array.from(document.querySelectorAll('video')) as HTMLVideoElement[];
    const [somCaneca, somGarrafa] = screen.getAllByRole('button', { name: /Ativar som/ });
    if (!caneca || !garrafa || !somCaneca || !somGarrafa) throw new Error('esperava dois videos e dois botoes de som');
    expect(somCaneca).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(somCaneca);
    expect(caneca.muted).toBe(false);
    expect(garrafa.muted).toBe(true);
    expect(somGarrafa).toHaveAttribute('aria-pressed', 'false');
    expect(hasSoundOptIn()).toBe(true);
  });

  it('quem ja pediu som ve "Reproduzir com som" e o toque liga so aquele video', async () => {
    const first = renderVideo();
    fireEvent.click(screen.getByRole('button', { name: /Ativar som/ }));
    first.unmount();
    stubMatchMedia(true);
    render(<ShortVideo video={VIDEO} productId="prod-3" productName="Caneca T?rmica" />);
    const video = screen.getByLabelText(/V?deo de uso:/) as HTMLVideoElement;
    expect(video.muted).toBe(true);
    const playWithSound = screen.getByRole('button', { name: 'Reproduzir com som' });
    fireEvent.click(playWithSound);
    await waitFor(() => expect(video.muted).toBe(false));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  // Z-145 (E03): o video foi gravado numa cor; quem tem mais cores precisa saber
  // que o video nao mostra todas, senao compra achando que a cor e unica.
  it('diz qual cor aparece no video quando o produto tem outras cores', () => {
    stubMatchMedia(false);
    render(<ShortVideo video={VIDEO} productId="prod-4" productName="Caneca" corMostrada="azul" temOutrasCores />);
    expect(screen.getByText('Cor mostrada: azul; outras cores na ficha.')).toBeTruthy();
  });

  it('nao fala de cor quando o produto tem uma cor so', () => {
    stubMatchMedia(false);
    render(<ShortVideo video={VIDEO} productId="prod-5" productName="Caneca" corMostrada="azul" temOutrasCores={false} />);
    expect(screen.queryByText(/Cor mostrada/)).toBeNull();
  });
});
