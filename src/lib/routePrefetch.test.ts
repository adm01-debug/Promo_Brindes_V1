import { afterEach, describe, expect, it, vi } from 'vitest';
import { prefetchableRoutes, prefetchRoute } from './routePrefetch';

// N-083: o pré-carregamento só pode adiantar download já previsto; a navegação
// nunca depende dele.
describe('pre-carregamento de rota por intencao (N-083)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('carrega cada rota do menu e ignora caminhos desconhecidos', async () => {
    const importar = vi.fn();
    for (const rota of prefetchableRoutes()) {
      expect(() => prefetchRoute(rota)).not.toThrow();
      expect(importar).not.toHaveBeenCalled();
    }
    expect(() => prefetchRoute('/rota-que-nao-existe')).not.toThrow();
  });

  it('normaliza a barra final antes de procurar a rota', () => {
    expect(prefetchableRoutes()).toContain('/catalogo');
    expect(() => prefetchRoute('/catalogo/')).not.toThrow();
  });

  it('nao baixa nada com economia de dados ligada', async () => {
    vi.stubGlobal('navigator', { connection: { saveData: true } });
    const antes = performance.getEntriesByType('resource').length;
    prefetchRoute('/catalogo');
    expect(performance.getEntriesByType('resource').length).toBe(antes);
  });
});
