import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import NotFoundPage from './NotFoundPage';

function Destino() {
  const location = useLocation();
  return <p>destino {location.pathname}{location.search}</p>;
}

describe('página 404 (E-160)', () => {
  it('oferece busca e as seções de maior tráfego na página 404', () => {
    render(<MemoryRouter initialEntries={['/nao-existe']}><Routes><Route path="*" element={<NotFoundPage />} /></Routes></MemoryRouter>);
    expect(screen.getByRole('searchbox', { name: 'Buscar no catálogo' })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Atalhos' });
    const hrefs = Array.from(nav.querySelectorAll('a')).map((link) => link.getAttribute('href'));
    // N-067: a lista virou os destinos de maior tráfego em vez de só início e contato.
    expect(hrefs).toEqual(['/', '/datas-comemorativas', '/ideias', '/montar-kit', '/contato']);
    // N-009: a saída fixa vive no componente de retorno, fora da lista de atalhos.
    const returns = screen.getByRole('navigation', { name: 'Caminhos a partir daqui' });
    expect(Array.from(returns.querySelectorAll('a')).map((link) => link.getAttribute('href'))).toEqual(['/catalogo']);
  });

  // N-009: "voltar uma posição" só quando existe entrada anterior no site.
  // Quem chega por link externo (primeira entrada) não pode ser mandado para fora.
  it('não oferece voltar quando a entrada é a primeira do site', () => {
    render(<MemoryRouter initialEntries={['/nao-existe']}><Routes><Route path="*" element={<NotFoundPage />} /></Routes></MemoryRouter>);
    expect(screen.queryByRole('button', { name: /Voltar/ })).not.toBeInTheDocument();
  });

  it('oferece voltar quando houve uma tela anterior no site', () => {
    render(
      <MemoryRouter initialEntries={['/catalogo', '/nao-existe']} initialIndex={1}>
        <Routes><Route path="*" element={<NotFoundPage />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /Voltar/ })).toBeInTheDocument();
  });

  // N-024: o retorno nomeia o destino quando ele e conhecido; "Voltar" puro
  // fica reservado ao caso em que a origem nao pode ser nomeada.
  it('nomeia o destino do retorno em vez de so "Voltar"', () => {
    render(
      <MemoryRouter initialEntries={['/catalogo', '/nao-existe']} initialIndex={1}>
        <Routes><Route path="*" element={<NotFoundPage />} /></Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('button', { name: /Voltar à página anterior/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Voltar' })).not.toBeInTheDocument();
  });

  it('leva a busca para o catálogo com o termo digitado', () => {
    render(<MemoryRouter initialEntries={['/nao-existe']}><Routes><Route path="/catalogo" element={<Destino />} /><Route path="*" element={<NotFoundPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar no catálogo' }), { target: { value: ' squeeze térmico ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByText('destino /catalogo?q=squeeze%20t%C3%A9rmico')).toBeInTheDocument();
  });
});
