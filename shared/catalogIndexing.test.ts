import { describe, expect, it } from 'vitest';
import { catalogIndexDecision } from './catalogIndexing';

describe('catalogIndexDecision (N-177)', () => {
  it('mantém o catálogo puro indexável em /catalogo', () => {
    expect(catalogIndexDecision('')).toEqual({ canonicalPath: '/catalogo', noIndex: false });
    expect(catalogIndexDecision('?')).toEqual({ canonicalPath: '/catalogo', noIndex: false });
  });

  it('dá canonical próprio a um único momento validado', () => {
    expect(catalogIndexDecision('?momento=onboarding')).toEqual({ canonicalPath: '/catalogo?momento=onboarding', noIndex: false });
    expect(catalogIndexDecision('?momento=Onboarding')).toEqual({ canonicalPath: '/catalogo?momento=onboarding', noIndex: false });
  });

  it('consolida e desindexa busca, outro filtro ou combinação', () => {
    expect(catalogIndexDecision('?q=camiseta')).toEqual({ canonicalPath: '/catalogo', noIndex: true });
    expect(catalogIndexDecision('?momento=onboarding&publico=colaboradores')).toEqual({ canonicalPath: '/catalogo', noIndex: true });
    expect(catalogIndexDecision('?pagina=2')).toEqual({ canonicalPath: '/catalogo', noIndex: true });
    expect(catalogIndexDecision('?momento=inventado')).toEqual({ canonicalPath: '/catalogo', noIndex: true });
    expect(catalogIndexDecision('?momento=onboarding&momento=evento')).toEqual({ canonicalPath: '/catalogo', noIndex: true });
  });
});
