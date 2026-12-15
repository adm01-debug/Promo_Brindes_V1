import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { routeSkeletonKind } from '../lib/routeSkeletonKind';
import { RouteSkeleton } from './RouteSkeleton';

describe('esqueleto por rota (N-077)', () => {
  it('reconhece a forma de cada destino', () => {
    expect(routeSkeletonKind('/catalogo')).toBe('grid');
    expect(routeSkeletonKind('/produto/abc')).toBe('detail');
    expect(routeSkeletonKind('/orcamento')).toBe('form');
    expect(routeSkeletonKind('/quem-somos')).toBe('list');
  });

  it('anuncia com texto real e mantém os quadros decorativos', () => {
    const { container } = render(<RouteSkeleton pathname="/catalogo" />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando resultados');
    expect(container.querySelectorAll('.route-skeleton__card')).toHaveLength(8);
  });

  it('a ficha reserva foto e painel', () => {
    const { container } = render(<RouteSkeleton pathname="/produto/x" />);
    expect(container.querySelector('.route-skeleton__photo')).not.toBeNull();
    expect(container.querySelector('.route-skeleton__panel')).not.toBeNull();
  });
});
