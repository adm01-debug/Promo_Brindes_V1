import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CatalogEmpty, CatalogError } from './CatalogFeedback';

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

describe('estado vazio com remoção filtro a filtro (N-169)', () => {
  it('oferece remover cada filtro sem perder os demais', () => {
    const removerCor = vi.fn();
    const removerMaterial = vi.fn();
    const limpar = vi.fn();
    render(<CatalogEmpty onClear={limpar} filters={[{ key: 'cor-1', label: 'Cor: Azul', remove: removerCor }, { key: 'material-1', label: 'Material: Metal', remove: removerMaterial }]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Remover filtro Cor: Azul' }));
    expect(removerCor).toHaveBeenCalledTimes(1);
    expect(removerMaterial).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(limpar).toHaveBeenCalledTimes(1);
  });
});
