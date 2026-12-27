import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CampaignBrief } from '../../types';
import { rankCatalogProducts } from '../../lib/catalogRanking';
import { CURADOS_SKUS } from '../../lib/feedCurados';

const mocks = vi.hoisted(() => ({
  campaign: undefined as CampaignBrief | undefined,
  itemCount: 0,
  products: [] as Array<{ id: string; imageUrl?: string; mainCategoryId?: string; materials?: string[]; name?: string; sku?: string }>,
  curated: [] as Array<{ id: string; imageUrl?: string; mainCategoryId?: string; materials?: string[]; name?: string; sku?: string }>,
}));

vi.mock('../../context/customerAuth', () => ({ useCustomerAuth: () => ({ user: null, loading: false }) }));
vi.mock('../../context/quoteCart', () => ({ useQuoteCart: () => ({ campaign: mocks.campaign, itemCount: mocks.itemCount }) }));
vi.mock('../../lib/hooks', () => ({
  useAllCategories: () => ({ data: [{ id: 'papelaria', name: 'Papelaria' }], loading: false, error: null }),
  useCatalog: (query?: { skus?: string[] }) => ({
    data: { products: query?.skus ? mocks.curated : mocks.products },
    loading: false,
    error: null,
  }),
}));

const { useFeedSource } = await import('./useFeedSource');

const products = [
  { id: 'caneca', imageUrl: '/caneca.png', mainCategoryId: 'papelaria', materials: [], name: 'Caneca' },
  { id: 'caderno', imageUrl: '/caderno.png', mainCategoryId: 'papelaria', materials: [], name: 'Caneca' },
  { id: 'sem-imagem', materials: [] },
];

const catalogoLongo = Array.from({ length: 18 }, (_, index) => ({
  id: `p${index}`,
  imageUrl: `/p${index}.png`,
  mainCategoryId: 'papelaria',
  materials: [],
  name: `Peca ${index}`,
}));

describe('useFeedSource (Z-052/Z-058)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('abre com a pergunta de campanha antes dos produtos', () => {
    mocks.campaign = undefined;
    mocks.products = products;
    const { result } = renderHook(() => useFeedSource());
    expect(result.current.items[0]).toMatchObject({ kind: 'pergunta', id: 'pergunta-campanha' });
    expect(result.current.items.filter((item) => item.kind === 'produto')).toHaveLength(2);
  });

  it('a pergunta só leva ao quiz quando a rota existe', () => {
    mocks.campaign = undefined;
    mocks.products = products;
    const quizHref = () => {
      const pergunta = renderHook(() => useFeedSource()).result.current.items[0];
      return pergunta?.kind === 'pergunta' ? pergunta.quizHref : 'sem pergunta';
    };
    vi.stubEnv('VITE_QUIZ_V2', '');
    expect(quizHref()).toBeUndefined();
    vi.stubEnv('VITE_QUIZ_V2', 'on');
    expect(quizHref()).toBe('/quiz');
  });

  it('Z-066: produto curado abre o feed mesmo fora dos destaques', () => {
    mocks.campaign = undefined;
    mocks.products = products;
    mocks.curated = [{ id: 'curado', imageUrl: '/curado.png', mainCategoryId: 'papelaria', materials: [], name: 'Squeeze', sku: CURADOS_SKUS[0] }];
    const { result } = renderHook(() => useFeedSource());
    const feedProducts = result.current.items.filter((item) => item.kind === 'produto').map((item) => item.id);
    expect(feedProducts[0]).toBe('produto-curado');
    expect(feedProducts).toContain('produto-caneca');
    // curado repetido na página de destaques não vira item dobrado
    mocks.curated = [{ id: 'caneca', imageUrl: '/caneca.png', mainCategoryId: 'papelaria', materials: [], name: 'Caneca', sku: CURADOS_SKUS[0] }];
    const repetido = renderHook(() => useFeedSource()).result.current.items.filter((item) => item.kind === 'produto');
    expect(repetido.map((item) => item.id)).toEqual(['produto-caneca', 'produto-caderno']);
    mocks.curated = [];
  });

  it('depois da resposta a pergunta some e o feed segue reordenado pelo ranking', () => {
    mocks.campaign = { source: 'feed', audience: 'colaboradores' };
    mocks.products = products;
    const { result } = renderHook(() => useFeedSource());
    expect(result.current.items.every((item) => item.kind !== 'pergunta')).toBe(true);
    const ranked = rankCatalogProducts(
      products.filter((product) => product.imageUrl) as never,
      { campaign: { audience: 'colaboradores' } },
    );
    const feedProducts = result.current.items.filter((item) => item.kind === 'produto').map((item) => item.id);
    expect(feedProducts).toEqual(ranked.map((product) => `produto-${product.id}`));
  });

  it('Z-283: cartao de tendencia ativo vira item do feed e leva a /tendencias', () => {
    vi.stubEnv('VITE_TRENDS_FEED', 'on');
    mocks.campaign = undefined;
    mocks.curated = [];
    mocks.products = Array.from({ length: 12 }, (_, index) => ({
      id: `brinde-${index}`,
      imageUrl: `/brinde-${index}.png`,
      mainCategoryId: 'papelaria',
      materials: [],
      name: `Brinde ${index}`,
    }));
    const { result } = renderHook(() => useFeedSource());
    const trends = result.current.items.filter((item) => item.kind === 'tendencia');
    expect(trends).toHaveLength(1);
    expect(trends[0]).toMatchObject({ href: '/tendencias' });
    expect(trends[0]?.kind === 'tendencia' && trends[0].title.length).toBeGreaterThan(0);
    mocks.products = products;
  });

  // Z-292: a flag e o unico liga/desliga do item de tendencia no feed.
  it('Z-292: sem VITE_TRENDS_FEED o feed nao tem item de tendencia', () => {
    mocks.campaign = undefined;
    mocks.curated = [];
    mocks.products = Array.from({ length: 12 }, (_, index) => ({
      id: `brinde-${index}`,
      imageUrl: `/brinde-${index}.png`,
      mainCategoryId: 'papelaria',
      materials: [],
      name: `Brinde ${index}`,
    }));
    const { result } = renderHook(() => useFeedSource());
    expect(result.current.items.some((item) => item.kind === 'tendencia')).toBe(false);
    mocks.products = products;
  });

  it('produto sem imagem nao entra no feed', () => {
    mocks.campaign = undefined;
    mocks.products = products;
    const { result } = renderHook(() => useFeedSource());
    expect(result.current.items.some((item) => item.id === 'produto-sem-imagem')).toBe(false);
  });

  it('Z-065: no fim do feed a selecao guardada vira saida para fechar', () => {
    mocks.campaign = undefined;
    mocks.products = products;
    mocks.itemCount = 0;
    const semSelecao = renderHook(() => useFeedSource()).result.current.items.at(-1);
    expect(semSelecao?.kind).toBe('fecho');
    expect(semSelecao?.kind === 'fecho' && semSelecao.links.map((link) => link.href)).not.toContain('/orcamento');

    mocks.itemCount = 2;
    const comSelecao = renderHook(() => useFeedSource()).result.current.items.at(-1);
    expect(comSelecao?.kind === 'fecho' && comSelecao.links[0]).toMatchObject({ href: '/orcamento', icon: 'selecao' });
    expect(comSelecao?.kind === 'fecho' && comSelecao.links.map((link) => link.label)).toContain('Quero ajuda para fechar');
  });

  // Z-180: o item de kit do feed acompanha o briefing da campanha em vez de ser
  // sempre o mesmo modelo editorial.
  it('Z-180: o briefing escolhe o modelo de kit do feed', () => {
    // o item de kit entra depois de 13 itens ? o feed do teste precisa passar disso.
    mocks.products = catalogoLongo;
    mocks.campaign = { source: 'feed', audience: 'colaboradores', moment: 'reconhecimento' };
    const doReconhecimento = renderHook(() => useFeedSource()).result.current.items.find((item) => item.kind === 'kit');
    expect(doReconhecimento?.kind === 'kit' && doReconhecimento.id).toBe('kit-completo');

    mocks.campaign = { source: 'feed', audience: 'colaboradores', moment: 'relacionamento' };
    const doRelacionamento = renderHook(() => useFeedSource()).result.current.items.find((item) => item.kind === 'kit');
    expect(doRelacionamento?.kind === 'kit' && doRelacionamento.id).toBe('kit-essencial');
  });

  it('Z-180: sem briefing o feed continua com o modelo editorial', () => {
    mocks.campaign = undefined;
    mocks.products = catalogoLongo;
    const { result } = renderHook(() => useFeedSource());
    const kit = result.current.items.find((item) => item.kind === 'kit');
    expect(kit?.kind === 'kit' && kit.id).toBe('kit-experiencia');
  });
});
