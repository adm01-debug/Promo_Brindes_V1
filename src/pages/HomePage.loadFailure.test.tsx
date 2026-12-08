import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from './HomePage';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../components/ConversationForm', () => ({ ConversationForm: () => null }));
vi.mock('../components/CampaignFinder', () => ({ CampaignFinder: () => null }));
vi.mock('../components/SearchAutocomplete', () => ({ SearchAutocomplete: () => null }));

// Supabase fora do ar: destaques e categorias falham juntos na home.
vi.mock('../lib/hooks', () => ({
  useCategories: () => ({ data: [], loading: false, error: 'categorias fora do ar' }),
  useAllCategories: () => ({ data: [], loading: false, error: 'categorias fora do ar' }),
  useCatalog: () => ({ data: { products: [], total: 0, page: 1, pageSize: 8 }, loading: false, error: 'catálogo fora do ar' }),
}));

afterEach(cleanup);

describe('falha de carregamento na home (N-096/N-196)', () => {
  it('distingue destaques de categorias em vez de rotular as duas falhas como catálogo', () => {
    window.history.replaceState({}, '', '/');
    const seen: Array<{ name: string; properties: Record<string, unknown> }> = [];
    const listener = (event: Event) => seen.push((event as CustomEvent).detail);
    window.addEventListener('promo:analytics', listener);
    render(<MemoryRouter initialEntries={['/']}><HomePage /></MemoryRouter>);
    window.removeEventListener('promo:analytics', listener);
    const failures = seen.filter((event) => event.name === 'load_failed').map((event) => event.properties);
    expect(failures).toHaveLength(2);
    expect(failures).toEqual(expect.arrayContaining([
      { surface: 'featured', route: '/' },
      { surface: 'categories', route: '/' },
    ]));
  });
});
