import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createSelection: vi.fn(async () => ({
    token: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    expiresAt: '2027-01-15T00:00:00.000Z',
    url: 'https://promo.test/revista/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
  })),
  cart: { items: [] as Array<Record<string, unknown>>, itemCount: 0 },
}));

vi.mock('../../context/quoteCart', () => ({ useQuoteCart: () => mocks.cart }));
vi.mock('../../lib/siteFeatureFlags', () => ({ persistentSharedSelectionsEnabled: true }));
vi.mock('../../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../lib/sharedSelection')>()),
  createPersistentSharedSelection: mocks.createSelection,
}));

import { ClosingFeedItem } from './renderers/ClosingFeedItem';
import type { FeedItem } from './feedItems';

const closingItem: FeedItem = {
  kind: 'fecho',
  id: 'fecho-feed',
  title: 'Você chegou ao fim do feed',
  summary: 'Quer ajuda para fechar?',
  links: [{ label: 'Ver minha seleção (2)', href: '/orcamento', icon: 'selecao' }],
};

function PathProbe() {
  const location = useLocation();
  return <output data-testid="url">{`${location.pathname}${location.search}`}</output>;
}

function renderClosing() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <ClosingFeedItem item={closingItem} context={{ index: 9, count: 10 }} />
      <PathProbe />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.createSelection.mockClear();
  mocks.cart.items = [];
  mocks.cart.itemCount = 0;
  window.localStorage.clear();
});

describe('ClosingFeedItem — revista no fim do feed (Z-195)', () => {
  it('abre a revista com a seleção montada, no modelo lembrado', async () => {
    mocks.cart.items = [{ key: 'a', productId: 'p1' }, { key: 'b', productId: 'p2' }];
    mocks.cart.itemCount = 2;
    window.localStorage.setItem('promo-brindes:magazine-model:v1', 'grade');
    renderClosing();

    fireEvent.click(screen.getByRole('button', { name: 'Ver como revista' }));

    await waitFor(() => expect(screen.getByTestId('url').textContent).toContain('/revista/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'));
    expect(screen.getByTestId('url').textContent).toContain('modelo=grade');
    expect(mocks.createSelection).toHaveBeenCalledWith(mocks.cart.items);
  });

  it('não oferece revista quando a seleção está vazia', () => {
    renderClosing();
    expect(screen.queryByRole('button', { name: 'Ver como revista' })).toBeNull();
    expect(screen.getByRole('link', { name: /Ver minha seleção/ })).toBeTruthy();
  });
});
