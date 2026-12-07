import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CatalogError } from './CatalogFeedback';

vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));

describe('nova tentativa com estado próprio (N-093)', () => {
  it('mostra que está tentando e não aceita novo clique', () => {
    const onRetry = vi.fn();
    render(<CatalogError message="Sem conexão." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/ }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    const tentando = screen.getByRole('button', { name: /Tentando novamente/ });
    expect(tentando).toBeDisabled();
    expect(tentando).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Tentando novamente…');
  });

  it('sem nova tentativa (produto inexistente) não mostra o botão', () => {
    render(<CatalogError message="Não encontramos." />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
