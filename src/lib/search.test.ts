import { describe, expect, it } from 'vitest';
import { buildCatalogSearchGroups, buildSearchSuggestions, isSkuQuery, normalizeSearchText } from './search';

describe('busca assistida', () => {
  it('normaliza acentos, caixa e espaços sem transportar operadores', () => {
    expect(normalizeSearchText('  NÉCESSAIRE, Tech!  ')).toBe('necessaire tech');
  });

  it('expande sinônimos como alternativas da mesma dimensão', () => {
    expect(buildCatalogSearchGroups('power bank')).toEqual([expect.arrayContaining(['powerbank', 'power bank', 'carregador portatil'])]);
    expect(buildCatalogSearchGroups('sacochila')).toEqual([expect.arrayContaining(['sacochila', 'mochila saco'])]);
  });

  it('descarta linguagem de preço e contexto quando há um objeto pesquisável', () => {
    expect(buildCatalogSearchGroups('copo barato para evento')).toEqual([['copo']]);
  });

  it('entende briefing em linguagem natural sem transformar onboarding em qualquer kit', () => {
    const groups = buildCatalogSearchGroups('kit de onboarding para 100 colaboradores');
    expect(groups).toHaveLength(1);
    expect(groups[0]).toEqual(expect.arrayContaining(['onboarding', 'boas vindas']));
    expect(groups[0]).not.toEqual(expect.arrayContaining(['kit', 'kits']));
  });

  it('preserva expressões compostas dentro de uma frase e elimina dimensões repetidas', () => {
    expect(buildCatalogSearchGroups('power bank para evento')).toEqual([
      expect.arrayContaining(['powerbank', 'power bank', 'carregador portatil']),
    ]);
    expect(buildCatalogSearchGroups('kit onboarding')).toHaveLength(1);
  });

  it('mantém pesquisa puramente numérica para códigos de produto', () => {
    expect(buildCatalogSearchGroups('02040')).toEqual([['02040']]);
  });

  it('ainda encontra uma intenção quando ela é o único termo informado', () => {
    expect(buildCatalogSearchGroups('onboarding')[0]).toEqual(expect.arrayContaining(['onboarding', 'boas vindas']));
  });

  it('combina ideias editoriais e categorias reais sem sugerir com uma letra', () => {
    const categories = [{ id: 'cat-1', name: 'Tecnologia | Áudio', parentId: null }];
    expect(buildSearchSuggestions('t', categories)).toEqual([]);
    const suggestions = buildSearchSuggestions('tec', categories);
    expect(suggestions.some((item) => item.kind === 'idea' && item.label === 'Tech útil')).toBe(true);
    expect(suggestions.some((item) => item.kind === 'category' && item.label === 'Tecnologia & Áudio')).toBe(true);
  });

  it('abre a lista com a busca literal pelo termo digitado (N-171)', () => {
    const first = buildSearchSuggestions('xyzabc', [])[0];
    expect(first).toMatchObject({ kind: 'query', value: 'xyzabc' });
    expect(buildSearchSuggestions('tec', [])[0]?.kind).toBe('query');
  });

  it('sugere correção apenas para termos inequívocos, sem mexer em códigos', async () => {
    const { suggestSearchCorrection } = await import('./search');
    expect(suggestSearchCorrection('squese')).toBe('squeeze');
    expect(suggestSearchCorrection('02040')).toBeNull();
    expect(suggestSearchCorrection('kit squese')).toBeNull();
  });

  it('reconhece códigos de produto para o fallback de SKU exato', () => {
    expect(isSkuQuery('PB-100')).toBe(true);
    expect(isSkuQuery('MO42')).toBe(true);
    expect(isSkuQuery('02040')).toBe(true);
    expect(isSkuQuery('cn-1234')).toBe(true);
    // SKU pontuado do fornecedor, preservado pelo `eq` no fallback.
    expect(isSkuQuery('P@02040')).toBe(true);
    expect(isSkuQuery('P$BRINQ230')).toBe(true);
  });

  it('não trata termos de busca comuns como código de produto', () => {
    expect(isSkuQuery('caneca')).toBe(false);
    expect(isSkuQuery('mochila para evento')).toBe(false);
    expect(isSkuQuery('power bank')).toBe(false);
    expect(isSkuQuery('')).toBe(false);
  });
});
