import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Breadcrumbs } from './Breadcrumbs';

/**
 * N-051: a trilha precisa de lista ordenada (leitor de tela anuncia a posição),
 * separadores fora da árvore de acessibilidade e o nível atual marcado como
 * página corrente, sem link para si mesmo.
 */
describe('trilha de navegação pública (N-051)', () => {
  it('usa lista ordenada com Início no primeiro nível', () => {
    render(<MemoryRouter><Breadcrumbs items={[{ label: 'Catálogo', to: '/catalogo' }, { label: 'Caneca' }]} /></MemoryRouter>);
    const nav = screen.getByRole('navigation', { name: 'Navegação estrutural' });
    const list = nav.querySelector('ol');
    expect(list).toBeTruthy();
    expect(list?.querySelectorAll('li')).toHaveLength(3);
    expect(list?.querySelectorAll('li')[0]?.textContent).toBe('Início');
  });

  it('marca o último nível como página corrente e sem link', () => {
    render(<MemoryRouter><Breadcrumbs items={[{ label: 'Catálogo', to: '/catalogo' }, { label: 'Caneca' }]} /></MemoryRouter>);
    const current = screen.getByRole('navigation').querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe('Caneca');
    expect(current?.tagName).toBe('SPAN');
    expect(screen.queryByRole('link', { name: 'Caneca' })).toBeNull();
  });

  it('separadores ficam escondidos do leitor de tela', () => {
    render(<MemoryRouter><Breadcrumbs items={[{ label: 'Catálogo', to: '/catalogo' }, { label: 'Caneca' }]} /></MemoryRouter>);
    const nav = screen.getByRole('navigation');
    const separators = [...nav.querySelectorAll('svg')];
    expect(separators.length).toBe(2);
    separators.forEach((svg) => expect(svg.getAttribute('aria-hidden')).toBe('true'));
  });

  it('mostra o retorno preferido antes dos níveis, quando há', () => {
    render(<MemoryRouter><Breadcrumbs returnLink={{ to: '/ideias/eventos', label: 'Voltar para a ideia' }} items={[{ label: 'Catálogo' }]} /></MemoryRouter>);
    const links = screen.getAllByRole('link');
    expect(links[0]?.getAttribute('href')).toBe('/ideias/eventos');
  });

  it('sem retorno preferido começa em Início', () => {
    render(<MemoryRouter><Breadcrumbs items={[{ label: 'Catálogo' }]} /></MemoryRouter>);
    expect(screen.getAllByRole('link')[0]?.getAttribute('href')).toBe('/');
    fireEvent.click(screen.getAllByRole('link')[0] as HTMLElement);
  });

  it('ficha de produto termina no nome do produto, sem link para si mesma (N-018)', () => {
    render(<MemoryRouter><Breadcrumbs items={[{ label: 'Catálogo', to: '/catalogo' }, { label: 'Caneca' }]} /></MemoryRouter>);
    const nav = screen.getByRole('navigation');
    const levels = [...nav.querySelectorAll('li')];
    expect(levels).toHaveLength(3);
    expect(levels[2]?.textContent).toBe('Caneca');
    expect(levels[2]?.querySelector('a')).toBeNull();
    expect(levels[2]?.querySelector('[aria-current="page"]')?.tagName).toBe('SPAN');
  });
});
