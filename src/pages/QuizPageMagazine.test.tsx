import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEYS } from '../lib/storageKeys';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({ items: [], setCampaign: vi.fn(), addKit: vi.fn(), setDrawerOpen: vi.fn() }),
}));
vi.mock('../lib/hooks', () => ({
  useCatalog: () => ({
    data: {
      products: [{
        id: '3f2b7c1e-9a4d-4e6f-8b21-1c0d2e3f4a51', slug: 'mochila-aurora', name: 'Mochila Aurora', sku: 'MO-42',
        imageUrl: '/mochila.svg', minQuantity: 10, colors: [], mainCategoryId: null, categoryId: 'cat-1',
      }],
      total: 1, page: 1, pageSize: 6,
    },
    loading: false, error: null, stale: false,
  }),
}));
const createPersistent = vi.hoisted(() => vi.fn(async (_items: unknown[] = []) => ({ token: 'tok-quiz' })));
vi.mock('../lib/sharedSelection', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/sharedSelection')>()),
  createPersistentSharedSelection: createPersistent,
}));
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: vi.fn(),
}));

const ANSWERS_KEY = STORAGE_KEYS.quizAnswers.name;

function seedResult() {
  window.localStorage.setItem(ANSWERS_KEY, JSON.stringify({
    selection: { moment: 'evento', audience: 'clientes', scale: 'pequeno', mood: 'sofisticado' },
    deadline: '',
    campaignName: 'Campanha Aurora',
    step: 5,
    done: true,
  }));
}

async function renderResult() {
  const { default: QuizPage } = await import('./QuizPage');
  return render(
    <MemoryRouter initialEntries={['/quiz']}>
      <Routes>
        <Route path="/quiz" element={<QuizPage />} />
        <Route path="/revista/:token" element={<p>revista aberta</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('quiz — Ver como revista (Z-195)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    createPersistent.mockClear();
    vi.stubEnv('VITE_PERSISTENT_SHARED_SELECTIONS_ENABLED', 'true');
    seedResult();
  });

  it('abre a revista com os produtos sugeridos, sem alterar a seleção', async () => {
    await renderResult();
    const button = await screen.findByRole('button', { name: /Ver como revista/ });
    await userEvent.click(button);
    await waitFor(() => expect(screen.getByText('revista aberta')).toBeInTheDocument());
    expect(createPersistent).toHaveBeenCalledTimes(1);
    const items = createPersistent.mock.calls[0]?.[0] as unknown as Array<{ productId: string; quantity: number }>;
    expect(items.map((item) => item.productId)).toEqual(['3f2b7c1e-9a4d-4e6f-8b21-1c0d2e3f4a51']);
    expect(items[0]?.quantity).toBe(100);
  });
});
