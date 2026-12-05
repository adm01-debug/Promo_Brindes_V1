import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOverlayHistory } from '../../src/lib/useOverlayHistory';

function Painel({ fecharPorFora }: { fecharPorFora?: () => void }) {
  const [open, setOpen] = useState(false);
  useOverlayHistory(open, () => setOpen(false));
  fecharPorFora?.();
  return (
    <button type="button" onClick={() => setOpen(true)} aria-expanded={open}>
      {open ? 'aberto' : 'fechado'}
    </button>
  );
}

/**
 * N-029: no celular o gesto de voltar é o controle mais usado para fechar um
 * painel. Sem entrada no histórico ele sai da página e a pessoa perde o
 * contexto. O contrato é: abrir empilha, voltar fecha, fechar pelo botão não
 * deixa entrada pendurada.
 */
describe('histórico de sobreposição (N-029)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
  });

  it('empilha uma entrada ao abrir a sobreposição', () => {
    const push = vi.spyOn(window.history, 'pushState');
    render(<Painel />);
    act(() => screen.getByRole('button').click());
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    expect(push).toHaveBeenCalledTimes(1);
    expect((window.history.state as { promoOverlay?: string }).promoOverlay).toMatch(/^overlay-/);
  });

  it('fecha a sobreposição quando o visitante volta no histórico', () => {
    render(<Painel />);
    act(() => screen.getByRole('button').click());
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('não empilha nada enquanto a sobreposição está fechada', () => {
    const push = vi.spyOn(window.history, 'pushState');
    render(<Painel />);
    expect(push).not.toHaveBeenCalled();
  });
});
