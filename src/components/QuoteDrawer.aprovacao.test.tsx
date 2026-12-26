import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const TOKEN = '33333333-3333-4333-8333-333333333333';
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));
vi.mock('../lib/siteFeatureFlags', () => ({ persistentSharedSelectionsEnabled: true, quoteDecisionGroupsEnabled: true }));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  createPersistentSharedSelection: async () => ({ token: TOKEN, expiresAt: '2027-01-25T00:00:00.000Z', url: `${window.location.origin}/selecoes/compartilhada?s=${TOKEN}` }),
}));

import { QuoteDrawer } from './QuoteDrawer';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';
import { persistentTokenFromUrl } from '../lib/sharedSelection';

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';

function DrawerHarness() {
  const cart = useQuoteCart();
  useEffect(() => { cart.setDrawerOpen(true); }, [cart]);
  return <QuoteDrawer />;
}

describe('convite de aprovação sai no link e na mensagem (Z-218)', () => {
  beforeEach(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ selectionTitle: 'Boas-vindas', items: [{
      key: '11111111-1111-4111-8111-111111111111::sem-cor',
      productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
      imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
    }] }));
  });
  afterEach(() => { window.localStorage.removeItem(STORAGE_KEY); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('a capa assinada recebe o código da seleção e o WhatsApp fecha com o convite', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ token: 'capa.assinada' })));
    vi.stubGlobal('fetch', fetchMock);
    const open = vi.spyOn(window, 'open').mockReturnValue(window);
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: /Me manda no WhatsApp/ }));

    await waitFor(() => expect(open).toHaveBeenCalled());
    const capa = fetchMock.mock.calls.find(([url]) => url === '/api/campaign-token');
    const corpo = JSON.parse(String(capa?.[1]?.body)) as Record<string, unknown>;
    expect(corpo.p).toBe(TOKEN);
    expect(corpo).not.toHaveProperty('b');
    const mensagem = decodeURIComponent(String(open.mock.calls[0]?.[0]).split('text=')[1] ?? '');
    expect(mensagem.split('\n').at(-1)).toBe(`Aprovar: ${window.location.origin}/aprovar/${TOKEN}?c=capa.assinada`);
  });

  it('link curto antigo não vira convite', () => {
    expect(persistentTokenFromUrl(`https://site/selecoes/compartilhada?s=${TOKEN}`)).toBe(TOKEN);
    expect(persistentTokenFromUrl('https://site/selecoes/compartilhada?s=eyJpdGVucyI6W119')).toBe('');
    expect(persistentTokenFromUrl('nao e link')).toBe('');
  });
});
