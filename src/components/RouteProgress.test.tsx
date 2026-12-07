import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTE_PROGRESS_DELAY_MS, RouteProgress } from './RouteProgress';

let irPara = (_: string) => {};

function Destinos() {
  const navigate = useNavigate();
  irPara = (rota) => { void navigate(rota); };
  return <span>conteúdo</span>;
}

describe('RouteProgress (N-075)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const montar = () => render(<MemoryRouter initialEntries={['/a']}><RouteProgress /><Destinos /></MemoryRouter>);
  const barra = (container: HTMLElement) => container.querySelector('.route-progress');

  it('não aparece numa troca rápida', () => {
    const { container } = montar();
    act(() => { vi.advanceTimersByTime(ROUTE_PROGRESS_DELAY_MS - 20); });
    expect(barra(container)).toBeNull();
  });

  it('aparece com papel de progresso depois do atraso e some ao trocar de rota', () => {
    const { container } = montar();
    act(() => { vi.advanceTimersByTime(ROUTE_PROGRESS_DELAY_MS + 10); });
    expect(barra(container)?.getAttribute('role')).toBe('progressbar');
    act(() => { irPara('/b'); });
    expect(barra(container)).toBeNull();
  });
});
