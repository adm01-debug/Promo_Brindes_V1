import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterChips } from './FilterChips';

describe('FilterChips (Z-062)', () => {
  const filters = [
    { key: 'cor-verde', label: 'Cor: Verde', origin: 'Cor', remove: vi.fn() },
    { key: 'categoria-1', label: 'Canecas', origin: 'Categoria', remove: vi.fn() },
  ];

  it('mostra o painel completo pelo "mais filtros" com a contagem aplicada', async () => {
    const user = userEvent.setup();
    const onOpenFilters = vi.fn();
    render(<FilterChips filters={filters} count={2} onOpenFilters={onOpenFilters} />);
    const mais = screen.getByRole('button', { name: 'Mais filtros (2)' });
    expect(mais).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(mais);
    expect(onOpenFilters).toHaveBeenCalledTimes(1);
  });

  it('sem filtro aplicado a faixa continua com a entrada do painel', () => {
    render(<FilterChips filters={[]} onOpenFilters={() => {}} />);
    expect(screen.getByRole('button', { name: 'Mais filtros' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Remover filtro/ })).not.toBeInTheDocument();
  });

  it('remove um filtro em um toque, sem mexer nos outros', async () => {
    const user = userEvent.setup();
    const removeCor = vi.fn();
    const removeCategoria = vi.fn();
    render(
      <FilterChips
        filters={[{ ...filters[0]!, remove: removeCor }, { ...filters[1]!, remove: removeCategoria }]}
        onOpenFilters={() => {}}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Remover filtro Cor: Verde' }));
    expect(removeCor).toHaveBeenCalledTimes(1);
    expect(removeCategoria).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Remover filtro Canecas' })).toBeVisible();
  });

  it('limpa todos os filtros pelo botao da faixa', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(<FilterChips filters={filters} onOpenFilters={() => {}} onClear={onClear} />);
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
