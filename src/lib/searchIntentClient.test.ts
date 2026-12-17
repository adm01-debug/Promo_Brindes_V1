import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSearchIntentCache, completeSearchIntent } from './searchIntentClient';

const fetchMock = vi.fn();
beforeEach(() => {
  clearSearchIntentCache();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => { vi.unstubAllGlobals(); });

function ok(body: unknown) {
  return Promise.resolve({ ok: true, json: () => Promise.resolve(body) } as Response);
}

describe('Z-291: completeSearchIntent', () => {
  it('frase que o dicionário entende sem sobra não chama a IA', async () => {
    const result = await completeSearchIntent('copo termico de brinde');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.source).toBe('dictionary');
    expect(result.groups.length).toBeGreaterThan(0);
  });

  it('frase fora do vocabulário recebe o termo que a IA devolveu', async () => {
    fetchMock.mockImplementationOnce(() => ok({ groups: [['caneca']], inScope: true, source: 'assisted', rejected: [] }));
    const result = await completeSearchIntent('aquele que carrega o celular na viagem');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.groups).toEqual([['caneca']]);
    expect(result.source).toBe('assisted');
  });

  it('mesma frase não pede a IA duas vezes', async () => {
    fetchMock.mockImplementationOnce(() => ok({ groups: [['caneca']], inScope: true, source: 'assisted', rejected: [] }));
    await completeSearchIntent('aquele que carrega o celular na viagem');
    await completeSearchIntent('aquele que carrega o celular na viagem');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falha da API devolve o dicionário, sem erro para a tela', async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error('sem rede')));
    const result = await completeSearchIntent('aquele que carrega o celular na viagem');
    expect(result.source).toBe('dictionary');
  });

  it('resposta fora do tema não sugere nada', async () => {
    fetchMock.mockImplementationOnce(() => ok({ groups: [], inScope: false, source: 'assisted', rejected: [] }));
    const result = await completeSearchIntent('qual é o preço do frete para o acre');
    expect(result.groups.every((group) => group.length === 0)).toBe(true);
  });
});
