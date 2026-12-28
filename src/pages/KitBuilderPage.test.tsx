import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../components/Seo', () => ({ Seo: () => null }));
// Z-091: o briefing do quiz decide a estrutura inicial; o mock precisa da alça.
const cartMock = vi.hoisted(() => ({ campaign: undefined as import('../types').CampaignBrief | undefined }));
vi.mock('../context/quoteCart', () => ({
  useQuoteCart: () => ({
    items: [], addKit: vi.fn(), setDrawerOpen: vi.fn(), setSelectionTitle: vi.fn(), replaceItems: vi.fn(),
    campaign: cartMock.campaign,
  }),
}));
// Z-248: o resumo oferece "Guardar na conta"; sem sessao o botao vira link de login.
vi.mock('../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null }) }));
// N-160: o disparo do início da composição é asserido, então o mock precisa de
// alça. `draftAgeBand` e o resto vêm do módulo real.
const trackMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/analytics')>()),
  trackFunnelEvent: trackMock,
}));
vi.mock('../lib/hooks', () => ({
  useCatalog: () => ({
    data: {
      products: [{
        id: 'p1', slug: 'mochila', name: 'Mochila Aurora', sku: 'MO-42', imageUrl: '/x.svg', minQuantity: 10,
        category: 'mochila', priceFrom: null, tags: [], colors: [], personalizable: false,
      }, {
        id: 'p2', slug: 'caneca', name: 'Caneca Lume', sku: 'CA-11', imageUrl: '/y.svg', minQuantity: 10,
        category: 'caneca', priceFrom: null, tags: [], colors: [], personalizable: false,
      }],
      total: 2, page: 1, pageSize: 12,
    },
    loading: false, error: null, stale: false,
  }),
}));

import KitBuilderPage from './KitBuilderPage';
import { clearKitDraft } from '../lib/kitDraft';
import { removeLocal, setLocal } from '../lib/localStore';
import { componentesEmConflito, componentesRepetidos } from '../lib/quoteItems';
import type { KitComponent } from '../lib/kitBuilder';
import type { CatalogProduct, QuoteItem } from '../types';


const renderPage = () => render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);

describe('aviso ao trocar a estrutura do kit (N-146)', () => {
  afterEach(() => cleanup());

  // Cada clique so vale no commit seguinte: `act` garante que o proximo passo leia o estado novo.
  async function clique(acao: () => void) {
    await act(async () => { acao(); await new Promise((resolve) => setTimeout(resolve, 0)); });
  }

  const produto = (nome: RegExp) => screen.getAllByRole('button', { name: nome }).find((botao) => botao.closest('.kit-product-grid'))!;
  const slotDoIndice = (indice: number) => document.querySelectorAll<HTMLButtonElement>('.kit-slots > article > button')[indice]!;
  const botao = (nome: RegExp | string) => screen.getByRole('button', { name: nome });

  async function montarTrioComSurpresa() {
    cleanup();
    // N-142: a composição sobrevive na aba; um teste não pode herdar o rascunho do anterior.
    clearKitDraft();
    renderPage();
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
    await clique(() => fireEvent.click(produto(/Mochila Aurora/)));
    await clique(() => fireEvent.click(slotDoIndice(2)));
    await clique(() => fireEvent.click(produto(/Caneca Lume/)));
    expect(document.querySelectorAll('.kit-slots article[class*="is-filled"]').length).toBe(2);
  }

  it('avisa quais componentes saem antes de aplicar a nova estrutura', async () => {
    await montarTrioComSurpresa();
    expect(produto(/Mochila Aurora/)).toBeDisabled();

    // A flexivel mantem surpresa: nada sai, entao troca direto e sem aviso.
    await clique(() => fireEvent.click(botao(/Composi\u00e7\u00e3o flex\u00edvel/)));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(botao(/Composi\u00e7\u00e3o flex\u00edvel/)).toHaveAttribute('aria-pressed', 'true');

    // A dupla nao tem surpresa: o aviso nomeia o que sai antes de trocar.
    await clique(() => fireEvent.click(botao(/Dupla essencial/)));
    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('Caneca Lume');
    // O aviso aparece, mas a estrutura nao troca ate a decisao.
    expect(document.querySelectorAll('.kit-slots article').length).toBe(4);

    // Manter nao descarta o que a pessoa escolheu.
    await clique(() => fireEvent.click(botao('Manter a estrutura atual')));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(slotDoIndice(3).textContent).toContain('Caneca Lume');
    expect(botao(/Composi\u00e7\u00e3o flex\u00edvel/)).toHaveAttribute('aria-pressed', 'true');
  });

  it('aplica a troca depois da confirmacao', async () => {
    await montarTrioComSurpresa();
    await clique(() => fireEvent.click(botao(/Dupla essencial/)));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeNull());
    await clique(() => fireEvent.click(botao('Trocar e remover')));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(botao(/Dupla essencial/)).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(document.querySelector('.kit-slots')!.textContent).not.toContain('Caneca Lume'));
  });
});

describe('quantidade de kits aceita digitação livre (E-065)', () => {
  afterEach(() => cleanup());

  it('digitar 150 não vira o mínimo no primeiro dígito e o limite só vale ao sair do campo', () => {
    renderPage();
    const input = screen.getByLabelText('Quantidade de kits') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1' } });
    expect(input.value).toBe('1');
    fireEvent.change(input, { target: { value: '150' } });
    fireEvent.blur(input);
    expect(input.value).toBe('150');
    fireEvent.change(input, { target: { value: '' } });
    expect(input.value).toBe('');
    fireEvent.blur(input);
    expect(Number(input.value)).toBeGreaterThanOrEqual(1);
  });
});

// N-160: a composição de kit só aparecia no funil quando era CONCLUÍDA. Sem o
// início, não havia como saber quantas pessoas começam a montar e desistem.
describe('início da composição no funil (N-160)', () => {
  const chamadas = () => trackMock.mock.calls.filter(([evento]) => evento === 'kit_composition_started');

  afterEach(() => { cleanup(); trackMock.mockClear(); });

  async function abrir() {
    trackMock.mockClear();
    renderPage();
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
  }

  const escolher = (nome: RegExp) => screen.getAllByRole('button', { name: nome }).find((b) => b.closest('.kit-product-grid'))!;
  const comAct = async (acao: () => void) => { await act(async () => { acao(); await new Promise((r) => setTimeout(r, 0)); }); };

  it('abrir a tela sem escolher nada não anuncia início', async () => {
    await abrir();
    expect(chamadas()).toEqual([]);
  });

  it('o primeiro componente escolhido anuncia o tamanho da estrutura', async () => {
    await abrir();
    await comAct(() => fireEvent.click(escolher(/Mochila Aurora/)));
    expect(chamadas()).toHaveLength(1);
    const [, propriedades] = chamadas()[0]!;
    expect((propriedades as { component_count: number }).component_count).toBeGreaterThan(0);
  });

  it('o segundo componente não anuncia de novo: é a mesma composição', async () => {
    await abrir();
    await comAct(() => fireEvent.click(escolher(/Mochila Aurora/)));
    const slots = document.querySelectorAll<HTMLButtonElement>('.kit-slots > article > button');
    await comAct(() => fireEvent.click(slots[1] ?? slots[0]!));
    await comAct(() => fireEvent.click(escolher(/Caneca Lume/)));
    expect(chamadas()).toHaveLength(1);
  });
});

// N-156: os rótulos numerados também informam o que já foi preenchido.
describe('etapas do montar kit mostram progresso (N-156)', () => {
  afterEach(() => { cleanup(); clearKitDraft(); });

  it('conta os espaços preenchidos depois da primeira escolha', async () => {
    renderPage();
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
    expect(screen.getByText(/0 de \d+ espaços preenchidos/)).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /Mochila Aurora/ }).find((botao) => botao.closest('.kit-product-grid'))!);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByText(/1 de \d+ espaços preenchidos/)).toBeInTheDocument();
  });
});

// N-155: remover um componente da composição tem volta pelo resumo.
it('devolve o componente removido pelo desfazer (N-155)', async () => {
  renderPage();
  await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
  const comAct = async (acao: () => void) => { await act(async () => { acao(); await new Promise((resolve) => setTimeout(resolve, 0)); }); };
  const escolher = (nome: RegExp) => screen.getAllByRole('button', { name: nome }).find((b) => b.closest('.kit-product-grid'))!;
  await comAct(() => fireEvent.click(escolher(/Mochila Aurora/)));
  await comAct(() => fireEvent.click(screen.getByRole('button', { name: 'Remover Mochila Aurora' })));
  expect(document.querySelector('.kit-builder-summary__undo')?.textContent).toContain('Mochila Aurora saiu da composição');
  await comAct(() => fireEvent.click(screen.getByRole('button', { name: 'Desfazer' })));
  expect(document.querySelector('.kit-builder-summary__undo')).toBeNull();
  expect(document.querySelector('.kit-builder-summary')?.textContent).toContain('1 componente ·');
});

// N-157: as três causas do erro de saída têm frase própria — o produto repetido
// na composição, o produto que já está avulso na seleção e o limite de itens.
describe('causas do erro ao levar o kit para a seleção (N-157)', () => {
  const produto = (id: string, name: string) => ({ product: { id, name }, quantity: 1 }) as unknown as KitComponent;
  const item = (key: string, name: string, extra: Partial<QuoteItem> = {}) => ({ key, name, ...extra }) as QuoteItem;

  it('nomeia o produto que ocupa mais de um espaço', () => {
    expect(componentesRepetidos([produto('p1', 'Mochila Aurora'), produto('p1', 'Mochila Aurora')])).toBe('Mochila Aurora');
    expect(componentesRepetidos([produto('p1', 'Mochila Aurora'), produto('p2', 'Caneca Lume')])).toBe('');
  });

  it('nomeia o produto do kit que já está avulso na seleção', () => {
    const doKit = [item('p2', 'Caneca Lume', { kitGroupId: 'k1' })];
    expect(componentesEmConflito([item('p1', 'Mochila Aurora')], doKit)).toBe('');
    expect(componentesEmConflito([item('p1', 'Mochila Aurora'), item('p2', 'Caneca Lume')], doKit)).toBe('Caneca Lume');
  });
});

// Z-059: o item "kit" do feed abre o modelo que a pessoa viu, em vez do padrão.
describe('modelo escolhido pela URL (Z-059)', () => {
  afterEach(() => { cleanup(); clearKitDraft(); });

  it('abre a estrutura pedida em ?modelo=', () => {
    clearKitDraft();
    render(<MemoryRouter initialEntries={['/kit?modelo=completo']}><KitBuilderPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: /Composição flexível/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('modelo desconhecido cai no padrao da tela', () => {
    clearKitDraft();
    render(<MemoryRouter initialEntries={['/kit?modelo=inexistente']}><KitBuilderPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: /Trio de experiência/ }).getAttribute('aria-pressed')).toBe('true');
  });
});
// Z-091: o momento respondido no quiz abre o kit no modelo que combina.
describe('estrutura sugerida pelo briefing (Z-091)', () => {
  afterEach(() => { cleanup(); clearKitDraft(); cartMock.campaign = undefined; });

  it('momento de boas-vindas abre o trio de experiência', () => {
    clearKitDraft();
    cartMock.campaign = { source: 'finder', moment: 'onboarding' };
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: /Trio de experiência/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('sem briefing, continua no modelo padrão da tela', () => {
    clearKitDraft();
    render(<MemoryRouter initialEntries={['/kit']}><KitBuilderPage /></MemoryRouter>);
    expect(screen.getByRole('button', { name: /Trio de experiência/ }).getAttribute('aria-pressed')).toBe('true');
  });
});
// Z-181: os eventos do kit estavam tipados em analytics.ts e ninguem os emitia.
describe('estrutura escolhida no funil (Z-181)', () => {
  const chamadas = () => trackMock.mock.calls.filter(([evento]) => evento === 'kit_template_pick');

  afterEach(() => { cleanup(); trackMock.mockClear(); clearKitDraft(); });

  it('trocar a estrutura anuncia a posicao da nova na tela', async () => {
    trackMock.mockClear();
    renderPage();
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
    // 1 = Dupla essencial, 2 = Trio de experiencia, 3 = Composicao flexivel.
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Dupla essencial/ }));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(chamadas()).toHaveLength(1);
    expect(chamadas()[0]![1]).toEqual({ posicao_faixa: '1-5' });
  });

  it('abrir a tela nao anuncia escolha: a estrutura ja veio como padrao', async () => {
    trackMock.mockClear();
    renderPage();
    await waitFor(() => expect(document.querySelector('.kit-product-grid button')).not.toBeNull());
    expect(chamadas()).toEqual([]);
  });
});

// Z-160: a curadoria "combina com" chega ao kit por `?itens=SKU,SKU`.
const fetchProductMock = vi.hoisted(() => vi.fn());
vi.mock('../lib/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/catalog')>()),
  fetchProduct: fetchProductMock,
}));

describe('pré-composição vinda de "combina com" (Z-160)', () => {
  afterEach(() => { cleanup(); clearKitDraft(); fetchProductMock.mockReset(); });

  const montar = (sku: string, name: string): CatalogProduct => ({
    id: `id-${sku}`, name, sku, slug: `slug-${sku}`, description: '', shortDescription: '',
    imageUrl: `/img-${sku}.svg`, images: [], categoryId: null, mainCategoryId: null, brand: null,
    minQuantity: 10, isNew: false, isFeatured: false, isBestseller: false, isKit: false, allowsPersonalization: false,
    hasCommercialPackaging: false, engravingType: null, engravingDescription: null, packagingInfo: null, leadTimeDays: 10,
    colors: [], materials: [], dimensions: {},
  });

  it('as referências do link entram nos espaços vazios, sem trocar o que já estava escolhido', async () => {
    clearKitDraft();
    fetchProductMock.mockImplementation(async (sku: string) => (sku === 'MO-42' ? montar('MO-42', 'Mochila Aurora') : montar('CA-11', 'Caneca Lume')));
    render(<MemoryRouter initialEntries={['/kit?itens=MO-42,CA-11']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText(/2 componentes/)).toBeInTheDocument());
    const slots = within(document.querySelector<HTMLElement>('.kit-slots')!);
    expect(slots.getByText(/Mochila Aurora/)).toBeInTheDocument();
    expect(slots.getByText(/Caneca Lume/)).toBeInTheDocument();
  });

  it('SKU morto não entra e o kit continua vazio', async () => {
    clearKitDraft();
    fetchProductMock.mockResolvedValue(null);
    render(<MemoryRouter initialEntries={['/kit?itens=MORTO-9']}><KitBuilderPage /></MemoryRouter>);
    await waitFor(() => expect(fetchProductMock).toHaveBeenCalled());
    expect(screen.getByText(/0 componentes/)).toBeInTheDocument();
  });
});

describe('nome de quem monta o kit (Z-095)', () => {
  afterEach(() => {
    removeLocal('feed:jornada-nome');
  });

  it('chama pelo primeiro nome quando o aparelho já sabe quem está aqui', async () => {
    setLocal('feed:jornada-nome', 'Ana Beatriz');
    renderPage();
    expect(await screen.findByText(/Sua vez, Ana:/)).toBeInTheDocument();
    // Z-095: o nome não entra no título da página.
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toMatch(/Ana/);
  });

  it('sem nome guardado, o kit segue sem saudação', () => {
    renderPage();
    expect(screen.queryByText(/Sua vez/)).not.toBeInTheDocument();
  });
});

/**
 * Z-174/Z-181 · guardas que vieram da PR #671 (`copilot/feat-z174-recado-link`,
 * fechada sem merge em 15/12/2026). A auditoria byte a byte da pilha #666–#674
 * mostrou que todo o comportamento daquela pilha chegou à main por outro
 * caminho, menos três destes testes: o comportamento está em
 * `KitBuilderPage.tsx:526,531,534` e ninguém o guardava.
 */
describe('caixa e recado do kit (Z-174)', () => {
  afterEach(() => { cleanup(); trackMock.mockClear(); });

  const comAct = async (acao: () => void) => { await act(async () => { acao(); await new Promise((r) => setTimeout(r, 0)); }); };

  it('escolher a caixa anuncia a escolha no funil', async () => {
    trackMock.mockClear();
    renderPage();
    const select = screen.getByLabelText('Caixa') as HTMLSelectElement;
    expect(select.value).toBe('auto');
    const escolhida = select.options[1]!.value;
    await comAct(() => fireEvent.change(select, { target: { value: escolhida } }));
    expect(select.value).toBe(escolhida);
    const evento = trackMock.mock.calls.find(([nome]) => nome === 'kit_box_pick');
    expect(evento).toBeDefined();
    expect(evento![1]).toEqual({ quantity: expect.any(Number) });
  });

  it('o recado conta os 140 caracteres e para no limite', async () => {
    renderPage();
    const campo = screen.getByPlaceholderText(/Um recado curto para quem recebe/) as HTMLTextAreaElement;
    expect(campo.getAttribute('maxlength')).toBe('140');
    await comAct(() => fireEvent.change(campo, { target: { value: 'Bem-vindo ao time!' } }));
    expect(document.querySelector('.kit-builder__message')?.textContent).toContain('18/140');
    expect(campo.value).toBe('Bem-vindo ao time!');
  });

  it('a embalagem personalizada fica marcada para o pedido', () => {
    renderPage();
    const caixa = screen.getByRole('checkbox', { name: /Quero embalagem personalizada/ }) as HTMLInputElement;
    expect(caixa.checked).toBe(false);
    fireEvent.click(caixa);
    expect(caixa.checked).toBe(true);
  });
});
