import type { ProductContent } from '../../shared/productContentTypes';
import { techniqueLabel } from './productLimits';

export type ProductTechnique = NonNullable<ProductContent['tecnicas']>[number];

export interface TechniqueCard {
  id: string;
  nome: string;
  /** O que a tecnica resolve, em uma linha. Vazio quando o conteudo nao trouxe. */
  servePara?: string;
  /** Prazo da tecnica quando o conteudo declara; a view de precos e prazos (Z-158) ainda nao existe. */
  prazo?: string;
  /** Jargao explicado para quem nao e do ramo (ex.: "hot stamping e a folha metalica prensada a quente"). */
  jargao?: string;
  amostra?: string;
  logoPequeno: boolean;
}

function formatPrazo(dias: number): string {
  return dias === 1 ? '1 dia útil' : `${dias} dias úteis`;
}

/**
 * Z-149: cada tecnica vira um cartao lado a lado. O nome amigavel do conteudo
 * vence o id; `servePara`, `prazoDias` e `jargao` aparecem so quando existem,
 * porque inventar promessa de prazo ou de acabamento seria pior que omitir.
 */
export function techniqueCards(content: ProductContent | null): TechniqueCard[] {
  const lista = content?.tecnicas ?? [];
  return lista
    .filter((tecnica) => Boolean(tecnica?.id))
    .map((tecnica) => ({
      id: tecnica.id,
      nome: tecnica.nomeAmigavel?.trim() || techniqueLabel(tecnica.id),
      servePara: tecnica.servePara?.trim() || undefined,
      prazo: typeof tecnica.prazoDias === 'number' && tecnica.prazoDias > 0 ? formatPrazo(tecnica.prazoDias) : undefined,
      jargao: tecnica.jargao?.trim() || undefined,
      amostra: tecnica.amostra?.trim() || undefined,
      logoPequeno: tecnica.serveParaLogoPequeno === true,
    }));
}