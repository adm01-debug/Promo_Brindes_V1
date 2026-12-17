/**
 * Z-248: duplicar para outra campanha não pode perder nenhum item.
 *
 * O kit guarda só a referência (id público, quantidade, cor); preço e estoque
 * nunca entram. Quando uma referência não volta do catálogo, o produto está
 * fora de linha: continua no kit original e a cópia avisa, em vez de sumir
 * calada. O substituto sai dos 40 da curadoria da mesma categoria
 * (`content/curados.json`), nunca do catálogo inteiro.
 */
import type { CatalogProduct } from '../types';
import { CURADOS_SKUS } from './feedCurados';

export interface KitCopyCheck {
  /** Referências que voltaram do catálogo e seguem na cópia. */
  disponiveis: string[];
  /** Referências fora de linha — o id não volta mais do catálogo. */
  foraDeLinha: string[];
}

export function checkKitCopy(ids: readonly string[], found: readonly CatalogProduct[]): KitCopyCheck {
  const vistos = new Set(found.map((product) => product.id));
  const disponiveis: string[] = [];
  const foraDeLinha: string[] = [];
  for (const id of ids) {
    if (vistos.has(id)) disponiveis.push(id);
    else foraDeLinha.push(id);
  }
  return { disponiveis, foraDeLinha };
}

/**
 * Substituto da mesma categoria entre os curados que não estão no kit. A
 * categoria vem dos produtos do próprio kit (os que ainda existem); sem
 * categoria em comum devolve null — melhor 'não achei' do que empurrar um
 * produto qualquer para dentro da composição do cliente.
 */
export function kitSubstitute(
  curados: readonly CatalogProduct[],
  categorias: readonly string[],
  jaNoKit: readonly string[],
): CatalogProduct | null {
  const doKit = new Set(jaNoKit.map((id) => id.toLowerCase()));
  const curado = new Set(CURADOS_SKUS.map((sku) => sku.toLowerCase()));
  const grupo = new Set(categorias.filter(Boolean));
  if (!grupo.size) return null;
  const candidato = curados.find((product) => {
    if (doKit.has(product.id.toLowerCase())) return false;
    if (!curado.has(product.sku.toLowerCase())) return false;
    return grupo.has(product.mainCategoryId ?? '') || grupo.has(product.categoryId ?? '');
  });
  return candidato ?? null;
}
