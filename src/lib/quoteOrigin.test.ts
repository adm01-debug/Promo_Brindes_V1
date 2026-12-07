import { describe, expect, it } from 'vitest';
import { quoteLinkState, readQuoteOrigin } from './quoteOrigin';

/**
 * N-007: o retorno do briefing volta para a tela de onde o visitante veio, mas
 * só para uma origem da lista conhecida — nunca para um caminho arbitrário
 * injetado no histórico do navegador.
 */
describe('origem do retorno do briefing (N-007)', () => {
  it('devolve caminho e rótulo para a origem conhecida', () => {
    expect(readQuoteOrigin({ quoteOrigin: { path: '/montar-kit', label: 'qualquer coisa' } }))
      .toEqual({ path: '/montar-kit', label: 'Voltar ao kit' });
  });

  it('ignora caminho fora da allowlist, inclusive o de outra página do site', () => {
    expect(readQuoteOrigin({ quoteOrigin: { path: '/minha-conta' } })).toBeNull();
    expect(readQuoteOrigin({ quoteOrigin: { path: 'https://exemplo.invalido/x' } })).toBeNull();
  });

  it('sem estado ou sem objeto de origem não há retorno preferido', () => {
    expect(readQuoteOrigin(undefined)).toBeNull();
    expect(readQuoteOrigin({})).toBeNull();
    expect(readQuoteOrigin({ quoteOrigin: 'montar-kit' })).toBeNull();
  });

  // N-015: a ficha do produto também é origem conhecida — sair do briefing e
  // voltar devolve o visitante ao item que ele acabou de escolher.
  it('a ficha de produto é origem conhecida e leva o rótulo do produto (N-015)', () => {
    expect(readQuoteOrigin({ quoteOrigin: { path: '/produto/mochila-executiva' } }))
      .toEqual({ path: '/produto/mochila-executiva', label: 'Voltar ao produto' });
    expect(readQuoteOrigin({ quoteOrigin: { path: '/produto/../../admin' } })).toBeNull();
  });

  it('o link para o briefing carrega a origem da tela atual (N-015)', () => {
    expect(quoteLinkState({ pathname: '/produto/mochila', search: '?cor=azul' }))
      .toEqual({ quoteOrigin: { path: '/produto/mochila?cor=azul' } });
    expect(quoteLinkState('/ideias/eventos')).toEqual({ quoteOrigin: { path: '/ideias/eventos' } });
    expect(quoteLinkState('/orcamento')).toBeUndefined();
    expect(quoteLinkState('https://exemplo.invalido/x')).toBeUndefined();
  });
});
