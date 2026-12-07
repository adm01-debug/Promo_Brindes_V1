import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ fetchQuote: vi.fn() }));

vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: { id: 'u1', email: 'ana@empresa.test' }, loading: false, configured: true, identityEpoch: 0 }) }));
vi.mock('../components/CustomerRoute', () => ({ CustomerRoute: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../components/Seo', () => ({ Seo: () => null }));
vi.mock('../context/quoteCart', () => ({ useQuoteCart: () => ({ items: [] }) }));
vi.mock('../lib/siteFeatureFlags', () => ({ customerAdjustmentsEnabled: false, quoteDecisionGroupsEnabled: false }));
vi.mock('../lib/siteSupabase', () => ({ siteSupabase: null }));
vi.mock('../lib/analytics', () => ({ trackFunnelEvent: vi.fn() }));
vi.mock('../lib/customerAccount', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/customerAccount')>()),
  fetchMyQuoteRequest: mocks.fetchQuote,
}));

import CustomerQuotePage from './CustomerQuotePage';

const pedido = {
  id: '11111111-1111-4111-8111-111111111111', protocol: 'PB-2026-0001', status: 'new', createdAt: '2026-11-20T12:00:00.000Z',
  submittedAt: '2026-11-20T12:00:00.000Z', company: 'Empresa Exemplo', contactName: 'Ana', email: 'ana@empresa.test', phone: '(11) 99999-9999',
  city: null, desiredDeadline: null, notes: null, campaign: null, briefing: null, items: [], events: [], proposals: [],
};

/**
 * N-008: o detalhe volta para a lista na mesma busca (termo, filtro, página) de
 * onde o visitante saiu — sem aceitar no estado da navegação nada além disso.
 */
function renderWithListSearch(listSearch: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: `/minha-conta/orcamentos/${pedido.id}`, state: { listSearch } }]}>
      <Routes><Route path="/minha-conta/orcamentos/:id" element={<CustomerQuotePage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('retorno à lista de orçamentos (N-008)', () => {
  beforeEach(() => {
    mocks.fetchQuote.mockReset().mockResolvedValue(pedido);
  });

  it('volta para a lista com o termo, o filtro e a página de origem', async () => {
    renderWithListSearch('q=mochila&status=novo&page=2');
    // N-011: a trilha situa a página e oferece a lista como atalho antes do retorno.
    const back = await screen.findByRole('link', { name: /Voltar à lista/ });
    const trilha = screen.getByRole('navigation', { name: 'Navegação estrutural' });
    expect(trilha).toHaveTextContent('Minha conta');
    expect(within(trilha).getByRole('link', { name: 'Resultados' }))
      .toHaveAttribute('href', '/minha-conta?q=mochila&status=novo&page=2');
    expect(back).toHaveAttribute('href', '/minha-conta?q=mochila&status=novo&page=2');
  });

  it('mostra a conta ativa com saída no detalhe do orçamento (N-069)', async () => {
    renderWithListSearch('');
    const sessao = await screen.findByRole('group', { name: 'Sessão ativa' });
    expect(sessao).toHaveTextContent('Conectado como ana@empresa.test');
    expect(within(sessao).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });

  it('descarta parâmetro desconhecido em vez de repassá-lo', async () => {
    renderWithListSearch('q=mochila&next=https%3A%2F%2Fexemplo.invalido');
    const back = await screen.findByRole('link', { name: /Voltar à lista/ });
    expect(back).toHaveAttribute('href', '/minha-conta?q=mochila');
  });

  it('sem busca válida o retorno cai no destino fixo da conta', async () => {
    renderWithListSearch(undefined);
    const back = await screen.findByRole('link', { name: /Meus orçamentos/ });
    expect(back.getAttribute('href')).not.toContain('?');
  });
});
