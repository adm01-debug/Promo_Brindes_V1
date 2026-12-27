import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/hooks')>()),
  useCategories: () => ({ data: [], loading: false, error: null }),
}));
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));

import { QuoteCartProvider } from '../context/QuoteCartContext';
import { Layout } from './Layout';

function abrir(rota: string) {
  render(<MemoryRouter initialEntries={[rota]}><QuoteCartProvider><Layout><p>conteúdo</p></Layout></QuoteCartProvider></MemoryRouter>);
  return screen.queryByRole('navigation', { name: 'Progresso da seleção' });
}

describe('Layout — barra de progresso e a página do presente (Z-290)', () => {
  it('quem abre o QR do presente não vê a barra de compra', () => {
    expect(abrir('/presente/tok-123')).toBeNull();
  });

  it('as demais páginas continuam com a barra', () => {
    expect(abrir('/catalogo')).not.toBeNull();
  });
});
