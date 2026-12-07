import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { RouteTransition } from './RouteTransition';

describe('RouteTransition (N-078)', () => {
  it('marca a espera como ocupada e mantém o conteúdo no lugar', () => {
    const { container } = render(<MemoryRouter initialEntries={['/catalogo']}><RouteTransition><p>silhueta</p></RouteTransition></MemoryRouter>);
    const caixa = container.querySelector('.route-transition');
    expect(caixa?.getAttribute('aria-busy')).toBe('true');
    expect(caixa?.getAttribute('data-route')).toBe('/catalogo');
    expect(caixa).toHaveTextContent('silhueta');
  });
});
