import { describe, expect, it } from 'vitest';
import { ideaCatalogUrl, ideaLandings } from './ideaLandings';
import { catalogOrigin } from './useCatalogPageState';
import { buildCatalogSearchGroups } from './search';

describe('curadoria das landings de ideias', () => {
  it('dá a cada tema uma consulta própria, senão a landing vira o catálogo inteiro', () => {
    // Sem termo de busca o fetchCatalog não recebe nenhum grupo de filtro e
    // devolve a primeira página do catálogo público ordenado — a página promete
    // curadoria e entrega lista genérica. Era o estado do tema onboarding.
    const semBusca = ideaLandings.filter((landing) => !landing.catalogQuery.search?.trim());
    expect(semBusca.map((landing) => landing.id)).toEqual([]);
  });

  it('resolve o termo de onboarding pelo grupo de sinônimos da intenção, sem exigir kit', () => {
    const onboarding = ideaLandings.find((landing) => landing.id === 'onboarding');
    expect(onboarding).toBeDefined();
    const grupos = buildCatalogSearchGroups(onboarding?.catalogQuery.search ?? '');
    // Um único grupo: o termo não pode arrastar o grupo de `kit`, que
    // transformaria a ocasião em exigência de conjunto montado.
    expect(grupos).toHaveLength(1);
    expect(grupos[0]).toEqual(expect.arrayContaining(['onboarding', 'boas vindas', 'boas-vindas']));
    expect(onboarding?.catalogQuery.profile).toBeUndefined();
  });

});

// N-056: o catálogo não afirma "curadoria iniciada pelo briefing" sem briefing;
// a origem chega como parâmetro validado e sabe voltar para a página certa.
describe('contexto de origem no catálogo (N-056)', () => {
  it('N-056: leva ao catálogo a ideia de origem, para o retorno ter nome e destino', () => {
    const onboarding = ideaLandings.find((landing) => landing.id === 'onboarding');
    expect(onboarding).toBeDefined();
    const url = new URL(ideaCatalogUrl(onboarding!), 'https://promobrindes.com.br');
    expect(url.pathname).toBe('/catalogo');
    expect(url.searchParams.get('origem')).toBe('ideia:onboarding');
    // A consulta própria da ideia continua na URL: só o contexto é acrescentado.
    expect(url.searchParams.get('momento')).toBe('onboarding');
    expect(ideaLandings.every((landing) => ideaCatalogUrl(landing).includes('origem=ideia%3A'))).toBe(true);
  });

  it('nomeia a ideia de origem e devolve para ela', () => {
    const origin = catalogOrigin('ideia:eventos');
    expect(origin?.to).toBe('/ideias/eventos');
    expect(origin?.label).toContain('Voltar à ideia');
  });

  it('devolve à coleção aberta em catálogos e ao kit', () => {
    expect(catalogOrigin('colecao:eventos-que-continuam')?.to).toBe('/catalogos?colecao=eventos-que-continuam');
    expect(catalogOrigin('kit')?.to).toBe('/montar-kit');
    expect(catalogOrigin('home')?.to).toBe('/');
  });

  it('ignora origem desconhecida ou ideia inexistente sem destino arbitrário', () => {
    expect(catalogOrigin('/fora')).toBeNull();
    expect(catalogOrigin('../fora')).toBeNull();
    expect(catalogOrigin(null)).toBeNull();
    expect(catalogOrigin('ideia:nao-existe')?.to).toBe('/ideias');
  });
});
