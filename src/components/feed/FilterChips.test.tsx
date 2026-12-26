import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FilterChips } from './FilterChips';

describe('FilterChips (Z-062)', () => {
  const filters = [
    { key: 'cor-verde', label: 'Cor: Verde', origin: 'Cor', remove: vi.fn() },
    { key: 'categoria-1', label: 'Canecas', origin: 'Categoria', remove: vi.fn() },
  ];

  it('mostra o painel completo pelo "mais filtros" com a contagem aplicada', () => {
    const onOpenFilters = vi.fn();
    render(<FilterChips filters={filters} count={2} onOpenFilters={onOpenFilters} />);
    const mais = screen.getByRole('button', { name: 'Mais filtros (2)' });
    expect(mais).toHaveAttribute('aria-haspopup', 'dialog');
    fireEvent.click(mais);
    expect(onOpenFilters).toHaveBeenCalledTimes(1);
  });

  it('sem filtro aplicado a faixa continua com a entrada do painel', () => {
    render(<FilterChips filters={[]} onOpenFilters={() => {}} />);
    expect(screen.getByRole('button', { name: 'Mais filtros' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Remover filtro/ })).not.toBeInTheDocument();
  });

  it('remove um filtro em um toque, sem mexer nos outros', () => {
    const removeCor = vi.fn();
    const removeCategoria = vi.fn();
    render(
      <FilterChips
        filters={[{ ...filters[0]!, remove: removeCor }, { ...filters[1]!, remove: removeCategoria }]}
        onOpenFilters={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remover filtro Cor: Verde' }));
    expect(removeCor).toHaveBeenCalledTimes(1);
    expect(removeCategoria).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remover filtro Canecas' })).toBeVisible();
  });

  it('limpa todos os filtros pelo botao da faixa', () => {
    const onClear = vi.fn();
    render(<FilterChips filters={filters} onOpenFilters={() => {}} onClear={onClear} />);
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  // Z-051 (X12): imita a traducao automatica do Chrome, que troca cada no de
  // texto por um <font> com texto novo, e confere que a tela ainda atualiza.
  it('atualiza contagem e rotulo mesmo com a pagina traduzida pelo navegador', () => {
    const view = render(<FilterChips filters={[filters[0]!]} count={1} onOpenFilters={() => {}} />);
    traduzir(view.container);
    view.rerender(<FilterChips filters={[{ ...filters[0]!, label: 'Cor: Azul' }]} count={3} onOpenFilters={() => {}} />);
    expect(screen.getByRole('button', { name: /Mais filtros/ })).toHaveTextContent(/^Mais filtros \(3\)$/);
    expect(screen.getByRole('button', { name: 'Remover filtro Cor: Azul' })).toHaveTextContent(/^Cor: Azul$/);
  });
});

function traduzir(root: Node) {
  for (const node of Array.from(root.childNodes)) {
    if (node.nodeType !== Node.TEXT_NODE) {
      traduzir(node);
      continue;
    }
    const font = document.createElement('font');
    font.textContent = node.textContent;
    root.replaceChild(font, node);
  }
}
