import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: [], addKit: vi.fn(), setDrawerOpen: vi.fn(), setSelectionTitle: vi.fn(), replaceItems: vi.fn(),
  }),
}));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));
// Z-248: o resumo oferece "Guardar na conta"; sem sessao o botao vira link de login.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));
vi.mock('../lib/hooks', () => ({
  useCatalog: () => ({
    data: {
      products: [{
        id: '3f2b7c1e-9a4d-4e6f-8b21-1c0d2e3f4a51', slug: 'mochila', name: 'Mochila Aurora', sku: 'MO-42', imageUrl: '/x.svg', minQuantity: 10,
        category: 'mochila', priceFrom: null, tags: [], colors: [], personalizable: false,
      }, {
        id: '7d1e5f3a-2b6c-4d8e-9f01-2a3b4c5d6e71', slug: 'caneca', name: 'Caneca Lume', sku: 'CA-11', imageUrl: '/y.svg', minQuantity: 10,
        category: 'caneca', priceFrom: null, tags: [], colors: [], personalizable: false,
      }],
      total: 2, page: 1, pageSize: 12,
    },
    loading: false, error: null, stale: false,
  }),
}));
const createPersistent = vi.hoisted(() => vi.fn(async (_items: unknown[] = []) => ({ token: 'tok-kit' })));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  createPersistentSharedSelection: createPersistent,
}));

import { clearKitDraft } from '../lib/kitDraft';

async function clique(acao: () => void) {
  await act(async () => { acao(); await new Promise((resolve) => setTimeout(resolve, 0)); });
}

const produto = (nome: RegExp) => screen.getAllByRole('button', { name: nome })
  .find((botao) => botao.closest('.kit-product-grid'))!;
const slotDoIndice = (indice: number) => document.querySelectorAll<HTMLButtonElement>('.kit-slots > article > button')[indice]!;
const botao = (nome: RegExp | string) => screen.getByRole('button', { name: nome });

describe('kit — Ver a composição como revista (Z-195)', () => {
  afterEach(() => cleanup());

  it('abre a revista da composição completa com os componentes escolhidos', async () => {
    vi.stubEnv('VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED', 'true');
    createPersistent.mockClear();
    clearKitDraft();
    const { default: KitBuilderPage } = await import('./KitBuilderPage');
    render(
      <MemoryRouter initialEntries={['/montar-kit']}>
        <Routes>
          <Route path="/montar-kit" element={<KitBuilderPage />} />
          <Route path="/revista/:token" element={<p>revista aberta</p>} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());

    await clique(() => fireEvent.click(botao(/Dupla essencial/)));
    await clique(() => fireEvent.click(slotDoIndice(0)));
    await clique(() => fireEvent.click(produto(/Mochila Aurora/)));
    await clique(() => fireEvent.click(slotDoIndice(1)));
    await clique(() => fireEvent.click(produto(/Caneca Lume/)));

    await clique(() => fireEvent.click(botao(/Ver a composição como revista/)));
    await waitFor(() => expect(screen.getByText('revista aberta')).toBeInTheDocument());
    const items = createPersistent.mock.calls[0]?.[0] as unknown as Array<{ productId: string; kitName?: string }>;
    expect(items.map((item) => item.productId)).toEqual(['3f2b7c1e-9a4d-4e6f-8b21-1c0d2e3f4a51', '7d1e5f3a-2b6c-4d8e-9f01-2a3b4c5d6e71']);
    expect(items[0]?.kitName).toBe('Minha composição');
  });
});
