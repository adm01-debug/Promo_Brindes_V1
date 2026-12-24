// Z-146/Z-147: as camadas de midia da ficha (tamanho na mao e textura em
// close). O Anexo A ja declara os dois campos no schema desde a Z-138, mas
// nenhuma tela os lia: o JSON podia trazer a foto e ela morria no arquivo.
// A regra e a mesma das outras camadas: sem dado valido, o componente devolve
// `null` — nada de quadro vazio nem de imagem quebrada.
import type { ProductContent, ProductContentMedia } from '../../shared/productContentTypes';

export type MidiaCamada = NonNullable<ProductContent['tamanhoNaMao']>;

export interface TexturaCamada {
  foto: string;
  origem: 'promo' | 'cliente-autorizado';
  alt: string;
  blurhash?: string;
}

function temFoto(midia: ProductContentMedia | undefined): midia is MidiaCamada & { foto: string } {
  return typeof midia?.foto === 'string' && midia.foto.trim().length > 0;
}

/** Foto "ao lado de um celular e uma folha A4" (Z-146). Sem foto, `null`. */
export function tamanhoNaMao(content: ProductContent | null | undefined): { foto: string; blurhash?: string } | null {
  const midia = content?.tamanhoNaMao;
  if (!temFoto(midia)) return null;
  return { foto: midia.foto, blurhash: midia.blurhash };
}

/**
 * Closes de textura (Z-147). O schema exige `alt` com no minimo 3 caracteres
 * porque o close sozinho nao diz nada para quem usa leitor de tela; item sem
 * descricao util fica de fora em vez de entrar como imagem decorativa.
 */
export function texturas(content: ProductContent | null | undefined): TexturaCamada[] {
  const lista = content?.texturas;
  if (!Array.isArray(lista)) return [];
  return lista.filter(
    (item): item is TexturaCamada =>
      typeof item?.foto === 'string' &&
      item.foto.trim().length > 0 &&
      typeof item.alt === 'string' &&
      item.alt.trim().length >= 3,
  );
}
