import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { MobileHomeGate } from './MobileHomeGate';
import { MOBILE_VIEWPORT_QUERY } from '../lib/useIsMobileViewport';

/**
 * Z-055: a porta decide entre a home clássica e o feed. As duas páginas são
 * substituídas por marcadores porque o que se testa é a decisão, não o conteúdo
 * — o snapshot da home e os testes do feed cobrem o resto.
 */
vi.mock('../pages/FeedPage', () => {
  const FeedPage = ({ asHome }: { asHome?: boolean }) => (
    <div data-testid="feed">{asHome ? 'feed-raiz' : 'feed-rota'}</div>
  );
  return { FeedPage, default: FeedPage };
});

function stubMatchMedia(initial: boolean) {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const list = {
    matches: initial,
    media: MOBILE_VIEWPORT_QUERY,
    addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => listeners.delete(listener),
  };
  window.matchMedia = vi.fn().mockReturnValue(list) as unknown as typeof window.matchMedia;
  return {
    change(matches: boolean) {
      list.matches = matches;
      listeners.forEach((listener) => listener({ matches }));
    },
  };
}

function renderGate() {
  render(<MemoryRouter><MobileHomeGate><div data-testid="home">home</div></MobileHomeGate></MemoryRouter>);
}

describe('porta da home mobile (Z-055)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('flag desligada mantém a home mesmo no celular', () => {
    vi.stubEnv('VITE_FEED_MOBILE', undefined as unknown as string);
    stubMatchMedia(true);
    renderGate();
    expect(screen.getByTestId('home')).toBeInTheDocument();
    expect(screen.queryByTestId('feed')).not.toBeInTheDocument();
  });

  it('flag ligada no celular abre o feed como raiz indexável', async () => {
    vi.stubEnv('VITE_FEED_MOBILE', 'on');
    stubMatchMedia(true);
    renderGate();
    expect(await screen.findByTestId('feed')).toHaveTextContent('feed-raiz');
    expect(screen.queryByTestId('home')).not.toBeInTheDocument();
  });

  it('flag ligada em tela larga continua na home', () => {
    vi.stubEnv('VITE_FEED_MOBILE', 'on');
    stubMatchMedia(false);
    renderGate();
    expect(screen.getByTestId('home')).toBeInTheDocument();
  });

  it('girar o celular sem flag não troca a home', () => {
    vi.stubEnv('VITE_FEED_MOBILE', 'off');
    const media = stubMatchMedia(true);
    renderGate();
    act(() => media.change(false));
    act(() => media.change(true));
    expect(screen.getByTestId('home')).toBeInTheDocument();
  });

  it('girar para paisagem com flag troca para a home e volta ao feed', async () => {
    vi.stubEnv('VITE_FEED_MOBILE', 'on');
    const media = stubMatchMedia(true);
    renderGate();
    expect(await screen.findByTestId('feed')).toBeInTheDocument();
    act(() => media.change(false));
    expect(screen.getByTestId('home')).toBeInTheDocument();
    act(() => media.change(true));
    expect(await screen.findByTestId('feed')).toBeInTheDocument();
  });
});