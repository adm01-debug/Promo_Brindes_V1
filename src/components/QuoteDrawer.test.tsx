import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';

const trackMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: trackMock,
}));
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));
vi.mock('../lib/siteFeatureFlags', () => ({
  persistentSharedSelectionsEnabled: false,
  quoteDecisionGroupsEnabled: true,
}));
import { Link, MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { QuoteDrawer } from './QuoteDrawer';
import { QuoteCartProvider } from '../context/QuoteCartContext';
import { useQuoteCart } from '../context/quoteCart';

const STORAGE_KEY = 'promo-brindes:quote-selection:v1';

function DrawerHarness() {
  const cart = useQuoteCart();
  useEffect(() => { cart.setDrawerOpen(true); }, [cart]);
  return <QuoteDrawer />;
}

function DrawerWithOutsideField() {
  const cart = useQuoteCart();
  return (
    <>
      <button type="button" onClick={() => cart.setDrawerOpen(true)}>Abrir seleção</button>
      <input aria-label="Campo fora do painel" />
      <QuoteDrawer />
    </>
  );
}

function UrlProbe() {
  const location = useLocation();
  return <output data-testid="url">{`${location.pathname}${location.search}`}</output>;
}

function DrawerWithUrl() {
  const navigate = useNavigate();
  const location = useLocation();
  // Mesmo contrato de quem abre o painel hoje: navega com o parâmetro (N-046).
  function openFromUrl() {
    const next = new URLSearchParams(location.search);
    next.set('selecao', '1');
    void navigate({ pathname: location.pathname, search: next.toString() }, { replace: true });
  }
  return (
    <>
      <button type="button" onClick={openFromUrl}>Abrir seleção</button>
      <Link to="/produto/mochila">Ir para o produto</Link>
      <UrlProbe />
      <QuoteDrawer />
    </>
  );
}

describe('QuoteDrawer', () => {
  beforeEach(() => {
    trackMock.mockClear();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [{
      key: '11111111-1111-4111-8111-111111111111::sem-cor',
      productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
      imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
    }] }));
  });

  afterEach(() => window.localStorage.removeItem(STORAGE_KEY));

  it('registra a remoção de um item com a contagem restante', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Remover Mochila' }));
    expect(trackMock).toHaveBeenCalledWith('selection_item_removed', { item_count: 0, via: 'item' });
  });

  it('registra a limpeza da seleção somente depois da confirmação', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(trackMock).not.toHaveBeenCalledWith('selection_item_removed', expect.anything());
    fireEvent.click(screen.getByRole('button', { name: 'Limpar produtos' }));
    expect(trackMock).toHaveBeenCalledWith('selection_item_removed', { item_count: 0, via: 'clear' });
  });

  it('usa o mesmo rótulo de decisão do orçamento e grava a escolha (UX54)', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    // O orçamento chama esse campo de "Como considerar"; o drawer não pode
    // chamar de outra coisa.
    expect(screen.queryByText('Prioridade')).not.toBeInTheDocument();
    const seletor = screen.getByRole('combobox', { name: 'Como considerar Mochila' });
    expect(seletor).toBeVisible();
    expect(seletor).toHaveValue('primary');
    expect(screen.getByRole('option', { name: 'Referência principal' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Alternativa para comparar' })).toBeInTheDocument();

    fireEvent.change(seletor, { target: { value: 'alternative' } });

    expect(seletor).toHaveValue('alternative');
    const salvos = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as { items?: Array<{ decisionGroup?: string }> };
    expect(salvos.items?.[0]?.decisionGroup).toBe('alternative');
  });

  it('grava e remove o motivo do item na gaveta (Z-073/D11)', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    fireEvent.click(screen.getByRole('button', { name: 'Dizer por que Mochila está na seleção' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cabe na verba' }));

    expect(screen.getByText('Por que: Cabe na verba')).toBeVisible();
    const salvo = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as { items?: Array<{ motivo?: string }> };
    expect(salvo.items?.[0]?.motivo).toBe('Cabe na verba');

    fireEvent.click(screen.getByRole('button', { name: 'Ajustar por que Mochila está na seleção' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remover motivo' }));

    expect(screen.queryByText('Por que: Cabe na verba')).not.toBeInTheDocument();
    const limpo = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as { items?: Array<{ motivo?: string }> };
    expect(limpo.items?.[0]?.motivo).toBeUndefined();
  });

  it('mostra o briefing da campanha junto da selecao', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      items: [{
        key: '11111111-1111-4111-8111-111111111111::sem-cor',
        productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
        imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
      }],
      campaign: { moment: 'onboarding', audience: 'colaboradores', scale: '51-200', mood: 'util', source: 'finder' },
    }));

    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    const contexto = screen.getByRole('group', { name: 'Briefing da campanha' });
    expect(contexto).toBeVisible();
    expect(contexto).toHaveTextContent('Onboarding');
    expect(contexto).toHaveTextContent('Colaboradores');
    expect(contexto).toHaveTextContent('51\u2013200 pessoas');
    expect(Array.from(contexto.querySelectorAll('li')).map((item) => item.textContent)).toHaveLength(4);
    expect(screen.getByRole('link', { name: 'descobridor de campanhas' })).toHaveAttribute('href', '/#ache-pelo-briefing');
  });

  it('abre o WhatsApp com campanha, briefing, itens e link da selecao (Z-219)', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      items: [{
        key: '11111111-1111-4111-8111-111111111111::sem-cor',
        productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
        imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
      }],
      campaign: { moment: 'onboarding', audience: 'colaboradores', source: 'finder' },
      selectionTitle: 'Boas-vindas do time',
    }));

    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    const link = screen.getByRole('link', { name: /Abrir WhatsApp com este contexto/ });
    const mensagem = decodeURIComponent((link.getAttribute('href') || '').split('text=')[1] || '');
    expect(mensagem).toContain('Campanha: Boas-vindas do time');
    expect(mensagem).toContain('Briefing: Onboarding · Colaboradores');
    expect(mensagem).toContain('100× Mochila (MO-42)');
    expect(mensagem).toContain('/selecoes/compartilhada?s=');
    expect(mensagem).not.toContain('amostra');

    fireEvent.click(screen.getByLabelText('Quero avaliar uma amostra'));
    const comAmostra = decodeURIComponent((screen.getByRole('link', { name: /Abrir WhatsApp com este contexto/ }).getAttribute('href') || '').split('text=')[1] || '');
    expect(comAmostra).toContain('Quero avaliar uma amostra');

    // Z-229: o clique na conversa com contexto é medido pelo nome do anexo C.
    trackMock.mockClear();
    fireEvent.click(screen.getByRole('link', { name: /Abrir WhatsApp com este contexto/ }));
    expect(trackMock).toHaveBeenCalledWith('contact_whatsapp_prefilled', { origem: 'catalogo' });
  });

  it('nao mostra briefing quando a selecao nao veio de uma campanha', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    expect(screen.queryByRole('group', { name: 'Briefing da campanha' })).not.toBeInTheDocument();
  });

  it('deixa substituir a quantidade inteira antes de aplicar o mínimo no blur', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    const input = screen.getByRole('spinbutton', { name: 'Quantidade desejada de Mochila' });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '250' } });
    expect(input).toHaveValue(250);
    fireEvent.blur(input);
    expect(input).toHaveValue(250);

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(50);
  });

  it.each([
    ['Esc', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['clique fora', () => {
      const backdrop = document.querySelector('.drawer-backdrop');
      if (!backdrop) return;
      fireEvent.mouseDown(backdrop);
      fireEvent.mouseUp(backdrop);
      fireEvent.click(backdrop);
    }],
    ['botão fechar', () => fireEvent.click(screen.getByRole('button', { name: 'Fechar seleção' }))],
  ])('fechar por %s grava a quantidade digitada sem blur (N-030)', (_label, close) => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Quantidade desejada de Mochila'), { target: { value: '240' } });
    close();
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as { items?: Array<{ quantity: number }> };
    expect(saved.items?.[0]?.quantity).toBe(240);
  });

  it('mostra o mínimo e avisa quando a quantidade digitada sobe para ele (E-150)', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);
    expect(screen.getByText('Mín. 50 un.')).toBeInTheDocument();
    const input = screen.getByLabelText('Quantidade desejada de Mochila');
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.blur(input);
    expect(input).toHaveValue(50);
    expect(screen.getByText('Ajustamos para o mínimo de 50 un.')).toHaveAttribute('role', 'status');
    fireEvent.change(input, { target: { value: '120' } });
    fireEvent.blur(input);
    expect(screen.queryByText(/Ajustamos para o mínimo/)).not.toBeInTheDocument();
  });

  it('ao fechar, devolve o foco ao gatilho quando ele ainda está no painel', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerWithOutsideField /></QuoteCartProvider></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Abrir seleção' });
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole('button', { name: 'Fechar seleção' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('ao fechar, não tira o foco de um campo em que a pessoa já entrou fora do painel', () => {
    render(<MemoryRouter><QuoteCartProvider><DrawerWithOutsideField /></QuoteCartProvider></MemoryRouter>);
    const trigger = screen.getByRole('button', { name: 'Abrir seleção' });
    trigger.focus();
    fireEvent.click(trigger);
    const field = screen.getByRole('textbox', { name: 'Campo fora do painel' });
    field.focus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(field).toHaveFocus();
  });

  // N-046: o painel vive na URL, como o detalhe de datas.
  it('abrir pela URL mostra a seleção sem depender do estado do carrinho', () => {
    render(<MemoryRouter initialEntries={['/catalogo?selecao=1']}><QuoteCartProvider><DrawerWithUrl /></QuoteCartProvider></MemoryRouter>);
    expect(screen.getByRole('dialog', { name: 'Minha seleção' })).toBeInTheDocument();
  });

  it('abrir e fechar o painel mantém a URL em sincronia', async () => {
    render(<MemoryRouter initialEntries={['/catalogo?q=mochila']}><QuoteCartProvider><DrawerWithUrl /></QuoteCartProvider></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir seleção' }));
    expect(screen.getByRole('dialog', { name: 'Minha seleção' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/catalogo?q=mochila&selecao=1'));
    fireEvent.click(screen.getByRole('button', { name: 'Fechar seleção' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/catalogo?q=mochila'));

    fireEvent.keyDown(window, { key: 'Escape' });
  });

  it('fechar pelo Esc também tira o parâmetro da URL', async () => {
    render(<MemoryRouter initialEntries={['/catalogo?selecao=1']}><QuoteCartProvider><DrawerWithUrl /></QuoteCartProvider></MemoryRouter>);
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/catalogo'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('reordena a seleção com os botões de mover (Z-193)', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: [
      {
        key: '11111111-1111-4111-8111-111111111111::sem-cor',
        productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
        imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
      },
      {
        key: '22222222-2222-4222-8222-222222222222::sem-cor',
        productId: '22222222-2222-4222-8222-222222222222', slug: 'caneca', name: 'Caneca', sku: 'CA-7',
        imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
      },
    ] }));
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    const nomes = () => Array.from(document.querySelectorAll('.drawer-item__name')).map((el) => el.textContent);

    expect(screen.getByRole('button', { name: 'Mover Mochila para cima' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Mover Caneca para baixo' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Mover Mochila para baixo' }));
    expect(nomes()).toEqual(['Caneca', 'Mochila']);
    expect(screen.getByRole('button', { name: 'Mover Caneca para cima' })).toBeDisabled();
  });
  it('Z-207: grava a ideia da campanha e leva nome e ideia na capa do link compartilhado', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body || '{}'))).toMatchObject({ n: 'Boas-vindas', s: 'Algo util no primeiro dia' });
      return { ok: true, json: async () => ({ token: `tok-${'capa'}` }) } as Response;
    });
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('fetch', fetchMock);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      items: [{
        key: '11111111-1111-4111-8111-111111111111::sem-cor',
        productId: '11111111-1111-4111-8111-111111111111', slug: 'mochila', name: 'Mochila', sku: 'MO-42',
        imageUrl: '/images/product-placeholder.svg', minQuantity: 50, quantity: 100,
      }],
      selectionTitle: 'Boas-vindas',
    }));
    render(<MemoryRouter><QuoteCartProvider><DrawerHarness /></QuoteCartProvider></MemoryRouter>);

    const ideaInput = screen.getByPlaceholderText(/Algo .til no primeiro dia/);
    fireEvent.change(ideaInput, { target: { value: 'Algo util no primeiro dia' } });
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}').selectionIdea).toBe('Algo util no primeiro dia');

    fireEvent.click(screen.getByRole('button', { name: /^Compartilhar$/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    const copied = String((writeText.mock.calls[0] as unknown[] | undefined)?.[0] ?? '');
    expect(copied).toContain('c=');
    expect(fetchMock).toHaveBeenCalledWith('/api/campaign-token', expect.objectContaining({ method: 'POST' }));
    vi.unstubAllGlobals();
  });

});
