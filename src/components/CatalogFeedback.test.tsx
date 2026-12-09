import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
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

describe('estado vazio do catálogo (NOVO-CA-22)', () => {
  it('oferece revisar o briefing quando a busca não devolveu nada', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath="/orcamento" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /revise o seu briefing/i })).toHaveAttribute('href', '/orcamento');
  });

  it('não oferece revisar o briefing sem busca ativa', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath={null} /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: /briefing/i })).toBeNull();
  });
});
