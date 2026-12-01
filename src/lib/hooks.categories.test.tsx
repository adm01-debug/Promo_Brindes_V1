import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const fetchCategories = vi.hoisted(() => vi.fn());
vi.mock('./catalog', async (importOriginal) => ({ ...(await importOriginal<typeof import('./catalog')>()), fetchCategories, fetchAllCategories: fetchCategories }));

import { useAllCategories, useCategories } from './hooks';

describe('nova tentativa de categorias (E-078)', () => {
  it('volta a mostrar carregamento em vez de manter o erro anterior', async () => {
    fetchCategories.mockRejectedValueOnce(new Error('falhou'));
    const { result, rerender } = renderHook(({ key }) => useCategories(key), { initialProps: { key: 0 } });
    await waitFor(() => expect(result.current.error).toBeTruthy());
    let release: (value: unknown) => void = () => undefined;
    fetchCategories.mockReturnValueOnce(new Promise((resolve) => { release = resolve; }));
    rerender({ key: 1 });
    expect(result.current).toEqual({ data: [], loading: true, error: null });
    await act(async () => { release([{ id: '1', name: 'Bolsas', parentId: null }]); });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toHaveLength(1);
  });

  it('mantém as categorias já carregadas quando a busca de produtos é repetida', async () => {
    const categorias = [{ id: '1', name: 'Bolsas', parentId: null }, { id: '2', name: 'Mochilas', parentId: '1' }];
    fetchCategories.mockResolvedValueOnce(categorias);
    const { result, rerender } = renderHook(({ key }) => useAllCategories(key), { initialProps: { key: 0 } });
    await waitFor(() => expect(result.current.loading).toBe(false));
    fetchCategories.mockReturnValueOnce(new Promise(() => undefined));
    rerender({ key: 1 });
    expect(result.current).toEqual({ data: categorias, loading: false, error: null });
  });
});
