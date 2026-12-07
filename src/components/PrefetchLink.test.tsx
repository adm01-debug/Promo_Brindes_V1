import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const prefetchRoute = vi.hoisted(() => vi.fn());
vi.mock('../lib/routePrefetch', () => ({ prefetchRoute }));

import { PrefetchLink } from './PrefetchLink';

// N-083: intenção (ponteiro ou foco) adianta o download uma vez só.
describe('PrefetchLink (N-083)', () => {
  it('pede o pre-carregamento ao passar o ponteiro ou focar, uma vez por link', () => {
    render(<MemoryRouter><PrefetchLink to="/catalogo">Catálogo</PrefetchLink></MemoryRouter>);
    const link = screen.getByRole('link', { name: 'Catálogo' });
    expect(link).toHaveAttribute('href', '/catalogo');

    fireEvent.pointerEnter(link);
    link.focus();
    fireEvent.pointerEnter(link);

    expect(prefetchRoute).toHaveBeenCalledTimes(1);
    expect(prefetchRoute).toHaveBeenCalledWith('/catalogo');
  });
});
