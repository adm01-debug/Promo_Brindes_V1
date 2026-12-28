import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SiteMapPage from './SiteMapPage';
import { ideaLandingIds } from '../../shared/ideaLandingPages';
import { siteMapFixedLinks } from '../../shared/siteMap';
import { FLAG_ROUTES } from '../../shared/flagRoutes';

function grupo(nome: string) {
  return screen.getByRole('heading', { level: 3, name: nome }).closest('.site-map__group') as HTMLElement;
}

function hrefsNavegar() {
  return Array.from(within(grupo('Navegar')).getAllByRole('link')).map((link) => link.getAttribute('href'));
}

describe('mapa do site (N-068)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('lista as rotas fixas na ordem do site e leva a cada uma', () => {
    for (const nome of Object.values(FLAG_ROUTES)) vi.stubEnv(nome, 'on');
    render(<MemoryRouter initialEntries={['/mapa-do-site']}><SiteMapPage /></MemoryRouter>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tudo o que existe');
    expect(hrefsNavegar()).toEqual(siteMapFixedLinks.map((link) => link.path));
  });

  it('com as flags desligadas não lista página que não existe', () => {
    for (const nome of Object.values(FLAG_ROUTES)) vi.stubEnv(nome, '');
    render(<MemoryRouter initialEntries={['/mapa-do-site']}><SiteMapPage /></MemoryRouter>);
    expect(hrefsNavegar()).toEqual(siteMapFixedLinks.map((link) => link.path)
      .filter((path) => !['/quiz', '/escolher', '/ideia'].includes(path)));
  });

  it('reúne as landings de ideias, coleções e datas da mesma fonte do sitemap', () => {
    render(<MemoryRouter initialEntries={['/mapa-do-site']}><SiteMapPage /></MemoryRouter>);
    expect(Array.from(within(grupo('Ideias por contexto')).getAllByRole('link')).map((link) => link.getAttribute('href')))
      .toEqual(ideaLandingIds.map((id) => `/ideias/${id}`));
    expect(within(grupo('Coleções prontas')).getAllByRole('link').length).toBeGreaterThan(0);
    expect(within(grupo('Datas comemorativas')).getAllByRole('link').length).toBeGreaterThan(0);
  });
});
