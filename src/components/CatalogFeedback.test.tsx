import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LoadingSurface, ProductGridSkeleton } from './CatalogFeedback';

describe('esqueletos anunciados (N-086, N-087)', () => {
  it('a grade de produtos anuncia o carregamento com texto real e quadros decorativos', () => {
    const { container } = render(<MemoryRouter><ProductGridSkeleton count={3} /></MemoryRouter>);
    const regiao = screen.getByRole('status', { name: 'Carregando produtos' });
    expect(regiao).toHaveAttribute('aria-busy', 'true');
    expect(regiao).toHaveTextContent('Carregando produtos…');
    expect(container.querySelectorAll('[aria-hidden="true"] .product-skeleton')).toHaveLength(3);
  });

  it('a superfície de carregamento aceita rótulo próprio e classes do consumidor', () => {
    const { container } = render(<LoadingSurface label="Carregando a coleção" className="minha-grade"><span /></LoadingSurface>);
    const regiao = screen.getByRole('status', { name: 'Carregando a coleção' });
    expect(regiao).toHaveClass('minha-grade');
    expect(container.querySelector('[aria-hidden="true"]')?.childElementCount).toBe(1);
  });
});
