import { afterEach, describe, expect, it } from 'vitest';
import { isReturnableListPath, lastListLocation, listReturnLabel, productLinkState, rememberListLocation, resolveListReturn } from './catalogReturn';

describe('retorno à lista de origem (N-001/N-002/N-006)', () => {
  afterEach(() => window.sessionStorage.clear());

  it('aceita só listas internas conhecidas', () => {
    expect(isReturnableListPath('/catalogo?q=mochila&categoria=12&pagina=2')).toBe(true);
    expect(isReturnableListPath('/ideias/onboarding')).toBe(true);
    expect(isReturnableListPath('/datas-comemorativas?ano=2026&data=natal')).toBe(true);
    expect(isReturnableListPath('/')).toBe(true);
    expect(isReturnableListPath('//evil.test/catalogo')).toBe(false);
    expect(isReturnableListPath('https://evil.test/catalogo')).toBe(false);
    expect(isReturnableListPath('/minha-conta')).toBe(false);
    expect(isReturnableListPath('/admin/orcamentos')).toBe(false);
    expect(isReturnableListPath(42)).toBe(false);
  });

  it('o link carrega a origem e a ficha prefere a origem explícita à memória', () => {
    rememberListLocation('/catalogo?q=caneca');
    expect(productLinkState('/catalogo', '?q=mochila')).toEqual({ from: '/catalogo?q=mochila' });
    expect(resolveListReturn({ from: '/catalogo?q=mochila' })).toBe('/catalogo?q=mochila');
    expect(resolveListReturn(null)).toBe('/catalogo?q=caneca');
    expect(resolveListReturn({ from: 'https://evil.test' })).toBe('/catalogo?q=caneca');
  });

  it('não grava rota privada e cai em nada sem memória', () => {
    rememberListLocation('/minha-conta');
    expect(lastListLocation()).toBeNull();
    expect(resolveListReturn(undefined)).toBeNull();
    expect(productLinkState('/orcamento', '')).toBeUndefined();
  });

  it('nomeia o destino do retorno (N-024)', () => {
    expect(listReturnLabel('/catalogo?q=x')).toBe('Voltar aos resultados');
    expect(listReturnLabel('/catalogo')).toBe('Voltar ao catálogo');
    expect(listReturnLabel('/datas-comemorativas?data=natal')).toBe('Voltar às datas');
    expect(listReturnLabel('/montar-kit')).toBe('Voltar ao kit');
    expect(listReturnLabel('/')).toBe('Voltar ao início');
    expect(listReturnLabel('/?utm_source=google')).toBe('Voltar ao início');
  });
});
