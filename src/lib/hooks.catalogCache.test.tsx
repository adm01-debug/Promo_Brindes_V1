import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CatalogResult } from './catalog';

const fetchCatalog = vi.fn<(query: unknown, signal?: AbortSignal) => Promise<CatalogResult>>();
vi.mock('./catalog', () => ({
  fetchCatalog: (query: unknown, signal?: AbortSignal) => fetchCatalog(query, signal),
  fetchCategories: vi.fn(),
  fetchAllCategories: vi.fn(),
  fetchProduct: vi.fn(),
}));

const { clearCatalogCache, useCatalog } = await import('./hooks');
const { useNearViewport } = await import('./useNearViewport');

function result(name: string): CatalogResult {
  return { products: [{ id: name, name } as CatalogResult['products'][number]], total: 1, page: 1, pageSize: 24 };
}

describe('E-126: useCatalog guarda o último resultado por consulta', () => {
  afterEach(() => { clearCatalogCache(); fetchCatalog.mockReset(); });

  it('ao voltar para a mesma consulta mostra a lista guardada e revalida em segundo plano', async () => {
    fetchCatalog.mockResolvedValueOnce(result('primeira'));
    const first = renderHook(() => useCatalog({ search: 'caneca' }));
    expect(first.result.current.loading).toBe(true);
    await waitFor(() => expect(first.result.current.data.products[0]?.name).toBe('primeira'));
    first.unmount();

    let release: (value: CatalogResult) => void = () => {};
    fetchCatalog.mockImplementationOnce(() => new Promise((resolve) => { release = resolve; }));
    const back = renderHook(() => useCatalog({ search: 'caneca' }));
    expect(back.result.current.loading).toBe(false);
    expect(back.result.current.stale).toBe(false);
    expect(back.result.current.data.products[0]?.name).toBe('primeira');
    expect(fetchCatalog).toHaveBeenCalledTimes(2);

    await act(async () => { release(result('atualizada')); });
    expect(back.result.current.data.products[0]?.name).toBe('atualizada');
  });

  it('falha na revalidação não troca a lista exibida por erro', async () => {
    fetchCatalog.mockResolvedValueOnce(result('guardada'));
    const first = renderHook(() => useCatalog({ search: 'mochila' }));
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    first.unmount();

    fetchCatalog.mockRejectedValueOnce(new Error('rede caiu'));
    const back = renderHook(() => useCatalog({ search: 'mochila' }));
    await waitFor(() => expect(fetchCatalog).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(back.result.current.error).toBeNull();
    expect(back.result.current.data.products[0]?.name).toBe('guardada');
  });

  it('consulta nova continua passando pelo carregamento', async () => {
    fetchCatalog.mockResolvedValueOnce(result('a'));
    const hook = renderHook(({ search }) => useCatalog({ search }), { initialProps: { search: 'a' } });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    fetchCatalog.mockImplementationOnce(() => new Promise(() => {}));
    hook.rerender({ search: 'b' });
    await waitFor(() => expect(hook.result.current.loading).toBe(true));
  });
});

describe('useNearViewport', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('só fica visível quando o observador avisa a interseção', () => {
    let notify: (entries: Array<{ isIntersecting: boolean }>) => void = () => {};
    const disconnect = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: (entries: Array<{ isIntersecting: boolean }>) => void) { notify = callback; }
      observe() {}
      disconnect = disconnect;
    });
    const hook = renderHook(() => useNearViewport<HTMLDivElement>());
    act(() => { hook.result.current[0](document.createElement('div')); });
    expect(hook.result.current[1]).toBe(false);
    act(() => { notify([{ isIntersecting: false }]); });
    expect(hook.result.current[1]).toBe(false);
    act(() => { notify([{ isIntersecting: true }]); });
    expect(hook.result.current[1]).toBe(true);
    expect(disconnect).toHaveBeenCalled();
  });

  it('não agenda atualização quando o elemento desmonta', () => {
    let renders = 0;
    const hook = renderHook(() => { renders += 1; return useNearViewport<HTMLDivElement>(); });
    act(() => { hook.result.current[0](document.createElement('div')); });
    const before = renders;
    act(() => { hook.result.current[0](null); });
    expect(renders).toBe(before);
  });
});
