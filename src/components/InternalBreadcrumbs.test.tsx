import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { InternalBreadcrumbs } from './InternalBreadcrumbs';

describe('trilha nomeada das paginas internas (NOVO-UX-02)', () => {
  it('liga as etapas anteriores e deixa a pagina atual como texto', () => {
    render(
      <MemoryRouter>
        <InternalBreadcrumbs steps={[{ label: 'Catalogo', to: '/catalogo' }, { label: 'Montar kit' }]} />
      </MemoryRouter>,
    );
    const nav = screen.getByRole('navigation', { name: /Navega/i });
    expect(nav).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Catalogo' })[0]?.getAttribute('href')).toBe('/catalogo');
    const current = nav.querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe('Montar kit');
    expect(current?.tagName).toBe('SPAN');
  });

  it('nao oferece link para a propria pagina, mesmo com destino declarado', () => {
    render(
      <MemoryRouter>
        <InternalBreadcrumbs steps={[{ label: 'Privacidade', to: '/privacidade' }]} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Privacidade' })).toBeNull();
    expect(screen.getByText('Privacidade').getAttribute('aria-current')).toBe('page');
  });
});
