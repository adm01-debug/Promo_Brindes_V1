import { describe, expect, it } from 'vitest';
import { errorMessage } from './hooks';

/**
 * D29: o visitante nunca vê mensagem técnica. O que `errorMessage` devolve é o
 * único texto que chega à tela quando uma leitura do catálogo falha — a home, o
 * catálogo, a landing de ideias, o montar-kit e a ficha imprimem esse valor em
 * `CatalogError` sem traduzir nada. Antes disto a tela mostrava "Failed to
 * fetch" ao visitante.
 */
describe('mensagem de falha de leitura do catálogo (D29)', () => {
  it('troca a falha de rede por recado que diz o que fazer', () => {
    for (const bruto of ['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed', 'Network request failed']) {
      expect(errorMessage(new TypeError(bruto))).toBe('A conexão caiu no meio do caminho. Confira sua internet e tente de novo.');
    }
  });

  it('troca qualquer outra falha por recado em linguagem comum', () => {
    expect(errorMessage(new Error('relation "v_site_products_public" does not exist'))).toBe('Não conseguimos carregar o catálogo agora. Tente de novo em instantes.');
    expect(errorMessage(new Error('PGRST301'))).toBe('Não conseguimos carregar o catálogo agora. Tente de novo em instantes.');
    expect(errorMessage({ status: 500 })).toBe('Não conseguimos carregar o catálogo agora. Tente de novo em instantes.');
    expect(errorMessage(undefined)).toBe('Não conseguimos carregar o catálogo agora. Tente de novo em instantes.');
  });

  it('nunca deixa passar termo técnico, nome de tabela nem código de banco', () => {
    const tecnicos = ['Failed to fetch', 'TypeError: cannot read properties of undefined', 'PGRST116', 'relation "products" does not exist', '500 Internal Server Error', 'AbortError'];
    for (const bruto of tecnicos) {
      const visivel = errorMessage(new Error(bruto)).toLowerCase();
      for (const termo of ['fetch', 'typeerror', 'pgrst', 'relation', 'undefined', 'error', '500', 'abort']) {
        expect(visivel).not.toContain(termo);
      }
    }
  });
});
