import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { CatalogEmpty } from './CatalogFeedback';

describe('estado vazio do catalogo (NOVO-CA-22)', () => {
  it('oferece revisar o briefing quando a busca nao devolveu nada', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath="/orcamento" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: /revise o seu briefing/i })).toHaveAttribute('href', '/orcamento');
  });

  it('nao oferece revisar o briefing sem busca ativa', () => {
    render(<MemoryRouter><CatalogEmpty briefingPath={null} /></MemoryRouter>);
    expect(screen.queryByRole('link', { name: /briefing/i })).toBeNull();
  });
});
