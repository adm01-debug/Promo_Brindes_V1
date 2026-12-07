import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import SiteMapPage from './SiteMapPage';
import { ideaLandingIds } from '../../shared/ideaLandingPages';
import { siteMapFixedLinks } from '../../shared/siteMap';

function grupo(nome: string) {
  return screen.getByRole('heading', { level: 3, name: nome }).closest('.site-map__group') as HTMLElement;
}

describe('mapa do site (N-068)', () => {
  it('lista as rotas fixas na ordem do site e leva a cada uma', () => {
    render(<MemoryRouter initialEntries={['/mapa-do-site']}><SiteMapPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tudo o que existe');
    expect(Array.from(within(grupo('Navegar')).getAllByRole('link')).map((link) => link.getAttribute('href')))
      .toEqual(siteMapFixedLinks.map((link) => link.path));
  });

  it('reúne as landings de ideias, coleções e datas da mesma fonte do sitemap', () => {
    render(<MemoryRouter initialEntries={['/mapa-do-site']}><SiteMapPage /></MemoryRouter>);
    expect(Array.from(within(grupo('Ideias por contexto')).getAllByRole('link')).map((link) => link.getAttribute('href')))
      .toEqual(ideaLandingIds.map((id) => `/ideias/${id}`));
    expect(within(grupo('Coleções prontas')).getAllByRole('link').length).toBeGreaterThan(0);
    expect(within(grupo('Datas comemorativas')).getAllByRole('link').length).toBeGreaterThan(0);
  });
});
