// Z-060: o catalogo do celular rola sem paginacao numerada. A URL continua
// sendo a fonte da verdade (`?pagina=N`), entao este hook so empilha as paginas
// ja abertas para a grade nao perder o que a pessoa ja viu ao avancar.
//
// A chave sem `pagina` separa "recorte" de "posicao": trocar filtro, busca ou
// ordenacao comeca uma lista nova; avancar de pagina continua a mesma.
import { useEffect, useMemo, useState } from 'react';
import type { CatalogProduct } from '../types';

interface PageSnapshot {
  page: number;
  products: CatalogProduct[];
}

interface ContinuityState {
  queryKey: string;
  pages: PageSnapshot[];
}

export interface CatalogContinuity {
  /** Paginas visitadas deste recorte, em ordem, sem produto repetido. */
  products: CatalogProduct[];
  /** Quantas paginas ja entraram na lista (para o estado vazio nao mentir). */
  pageCount: number;
}

export function useCatalogContinuity({ queryKey, page, products, loading }: {
  queryKey: string;
  page: number;
  /** Produtos da pagina atual; pode estar vazio enquanto carrega. */
  products: CatalogProduct[];
  /** Enquanto carrega, a pagina atual ainda descreve a anterior. */
  loading: boolean;
}): CatalogContinuity {
  const [state, setState] = useState<ContinuityState>({ queryKey, pages: [] });

  useEffect(() => {
    // Pagina em transicao nao entra: empilhar o conteudo anterior duplicaria
    // itens e faria a lista "voltar" ao chegar a proxima pagina.
    if (loading) return;
    setState((current) => {
      const base = current.queryKey === queryKey ? current.pages : [];
      const existing = base.find((item) => item.page === page);
      // Mesma pagina, mesmos itens: o chamador pode entregar um container novo
      // a cada render. Reagendar aqui sem mudanca real criava um ciclo de
      // render (setState > render > efeito > setState) que nunca convergia.
      if (existing && existing.products.length === products.length
        && existing.products.every((product, index) => product === products[index])) {
        return current;
      }
      const pages = [...base.filter((item) => item.page !== page), { page, products }]
        .sort((a, b) => a.page - b.page);
      return { queryKey, pages };
    });
  }, [loading, page, products, queryKey]);

  return useMemo(() => {
    // Recorte novo: devolve so a pagina atual, sem herdar a lista anterior.
    if (state.queryKey !== queryKey) return { products, pageCount: products.length ? 1 : 0 };
    const seen = new Set<string>();
    const merged: CatalogProduct[] = [];
    for (const snapshot of state.pages) {
      for (const product of snapshot.products) {
        if (seen.has(product.id)) continue;
        seen.add(product.id);
        merged.push(product);
      }
    }
    return { products: merged, pageCount: state.pages.length };
  }, [products, queryKey, state]);
}
