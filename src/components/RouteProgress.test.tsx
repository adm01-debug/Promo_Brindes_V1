import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackRouteLoad } from '../lib/routeLoad';
import { ROUTE_PROGRESS_DELAY_MS, RouteProgress } from './RouteProgress';

function paginaBaixando() {
  let concluir = () => {};
  const carga = trackRouteLoad(new Promise<void>((resolve) => { concluir = resolve; }));
  return async () => { await act(async () => { concluir(); await carga; }); };
}

describe('RouteProgress (N-075)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const barra = (container: HTMLElement) => container.querySelector('.route-progress');
  const passar = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

  it('não fica presa no topo com a página pronta', () => {
    const { container } = render(<RouteProgress />);
    passar(ROUTE_PROGRESS_DELAY_MS * 10);
    expect(barra(container)).toBeNull();
  });

  it('não aparece numa troca rápida', async () => {
    const { container } = render(<RouteProgress />);
    let terminar = async () => {};
    act(() => { terminar = paginaBaixando(); });
    passar(ROUTE_PROGRESS_DELAY_MS - 20);
    await terminar();
    passar(ROUTE_PROGRESS_DELAY_MS);
    expect(barra(container)).toBeNull();
  });

  it('aparece com papel de progresso depois do atraso e some quando a página carrega', async () => {
    const { container } = render(<RouteProgress />);
    let terminar = async () => {};
    act(() => { terminar = paginaBaixando(); });
    passar(ROUTE_PROGRESS_DELAY_MS + 10);
    expect(barra(container)?.getAttribute('role')).toBe('progressbar');
    await terminar();
    expect(barra(container)).toBeNull();
  });

  it('cobre a página que já estava baixando quando a barra foi montada', async () => {
    const terminar = paginaBaixando();
    const { container } = render(<RouteProgress />);
    passar(ROUTE_PROGRESS_DELAY_MS + 10);
    expect(barra(container)).not.toBeNull();
    await terminar();
    expect(barra(container)).toBeNull();
  });
});
