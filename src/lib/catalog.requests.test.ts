import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAllCategories, fetchCatalog, fetchCategories, fetchProduct, fetchProductsByIds, PREVIEW_PRODUCT_FIELDS, PRODUCT_FIELDS, resetCategoryCache } from './catalog';

const productRow = {
  id: 'a74ae6e5-b462-4c9e-8108-663f7fd11e70',
  name: 'Squeeze',
  sku: 'PB-100',
  slug: 'squeeze',
  primary_image_url: 'https://cdn.example.com/main.webp',
  primary_image_fallback_url: null,
  images: [],
};
const rootId = '11111111-1111-4111-8111-111111111111';
const childId = '22222222-2222-4222-8222-222222222222';
const categoryRows = [
  { id: rootId, name: 'Tecnologia', parent_id: null },
  { id: childId, name: 'Áudio', parent_id: rootId },
  { id: '33333333-3333-4333-8333-333333333333', name: 'Outros', parent_id: null },
];

function jsonResponse(body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status: 200, headers });
}

function preferHeader(call: unknown[] | undefined): string | undefined {
  const init = call?.[1] as RequestInit | undefined;
  return (init?.headers as Record<string, string> | undefined)?.Prefer;
}

describe('E-115: contagem exata só na listagem paginada', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('pede a contagem na listagem e usa o total do Content-Range', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([productRow], { 'content-range': '0-0/57' }));
    vi.stubGlobal('fetch', fetchMock);
    const result = await fetchCatalog({ pageSize: 24 });
    expect(preferHeader(fetchMock.mock.calls[0])).toBe('count=exact');
    expect(result.total).toBe(57);
  });

  it('não pede contagem na ficha, na busca por IDs nem na prévia de foto', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse([productRow], { 'content-range': '0-0/*' })));
    vi.stubGlobal('fetch', fetchMock);
    await fetchProduct('squeeze');
    await fetchProductsByIds([productRow.id]);
    const preview = await fetchCatalog({ pageSize: 1, preview: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const call of fetchMock.mock.calls) expect(preferHeader(call)).toBeUndefined();
    expect(preview.products[0]?.imageUrl).toBe(productRow.primary_image_url);
  });
});

describe('E-110: prévia de foto pede colunas mínimas', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('usa só um subconjunto das colunas do contrato e nenhum offset', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([productRow]));
    vi.stubGlobal('fetch', fetchMock);
    await fetchCatalog({ pageSize: 1, sort: 'curated', preview: true });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    const contract = PRODUCT_FIELDS.split(',');
    const selected = url.searchParams.get('select')!.split(',');
    expect(selected).toEqual(PREVIEW_PRODUCT_FIELDS.split(','));
    expect(selected.length).toBeLessThan(contract.length);
    expect(selected.every((column) => contract.includes(column))).toBe(true);
    expect(url.searchParams.has('offset')).toBe(false);
    expect(url.searchParams.get('limit')).toBe('1');
  });
});

describe('E-114: categorias consultadas uma vez por sessão', () => {
  beforeEach(() => { resetCategoryCache(); });
  afterEach(() => { vi.unstubAllGlobals(); resetCategoryCache(); });

  it('deriva os pais da lista completa já pedida, sem segunda consulta', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse(categoryRows)));
    vi.stubGlobal('fetch', fetchMock);
    const [all, roots, rootsAgain] = await Promise.all([fetchAllCategories(), fetchCategories(), fetchCategories()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(all.map((category) => category.id)).toEqual([rootId, childId]);
    expect(roots).toEqual([{ id: rootId, name: 'Tecnologia', parentId: null }]);
    expect(rootsAgain).toEqual(roots);
    await fetchAllCategories();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('compartilha a consulta de pais entre cabeçalho e página sem baixar a lista completa', async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse([categoryRows[0]])));
    vi.stubGlobal('fetch', fetchMock);
    await Promise.all([fetchCategories(), fetchCategories()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL(String(fetchMock.mock.calls[0]?.[0])).searchParams.get('parent_id')).toBe('is.null');
  });

  it('não guarda falha: a nova tentativa consulta de novo', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'sem acesso' }), { status: 401 }))
      .mockResolvedValueOnce(jsonResponse(categoryRows));
    vi.stubGlobal('fetch', fetchMock);
    // E-185: a mensagem do banco fica só na causa; a tela recebe o texto neutro.
    await expect(fetchAllCategories()).rejects.toThrow('Não foi possível carregar o catálogo (401).');
    await expect(fetchAllCategories()).resolves.toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('um componente que desmonta não cancela a consulta dos demais', async () => {
    let release: (response: Response) => void = () => {};
    const fetchMock = vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { release = resolve; }));
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    const unmounted = fetchAllCategories(controller.signal);
    const mounted = fetchAllCategories();
    controller.abort(new DOMException('desmontou', 'AbortError'));
    await expect(unmounted).rejects.toThrow('desmontou');
    release(jsonResponse(categoryRows));
    await expect(mounted).resolves.toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
