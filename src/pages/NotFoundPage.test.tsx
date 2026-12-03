import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import NotFoundPage from './NotFoundPage';

function Destino() {
  const location = useLocation();
  return <p>destino {location.pathname}{location.search}</p>;
}

describe('página 404 (E-160)', () => {
  it('oferece busca e três saídas: catálogo, início e contato', () => {
    render(<MemoryRouter initialEntries={['/nao-existe']}><Routes><Route path="*" element={<NotFoundPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole('searchbox', { name: 'Buscar no catálogo' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Caminhos a partir daqui' });
    const hrefs = Array.from(nav.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(['/catalogo', '/', '/contato']);
  });

  it('leva a busca para o catálogo com o termo digitado', () => {
    render(<MemoryRouter initialEntries={['/nao-existe']}><Routes><Route path="/catalogo" element={<Destino />} /><Route path="*" element={<NotFoundPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar no catálogo' }), { target: { value: ' squeeze térmico ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText('destino /catalogo?q=squeeze%20t%C3%A9rmico')).toBeInTheDocument();
  });
});
