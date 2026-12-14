/**
 * Z-122: a selecao fala de uso, nao de destino — "vive na rotina" e "precisa de
 * contexto" (D09). Nunca "vai pra gaveta" na frente de quem aprova: a frase
 * descreve o brinde, nao a pessoa que recebe, e so conta itens que declaram
 * indice (numero sem prova nao entra na conta).
 */
import type { UsageIndex } from './usageIndex';

/** A partir daqui o brinde continua em uso depois da primeira semana. */
export const INDICE_VIVE_NA_ROTINA = 4;

export interface UsoDaSelecao {
  /** Itens com indice 4-5: continuam em uso depois da primeira semana. */
  vivos: number;
  /** Itens com indice 1-3: dependem do contexto da campanha para nao pararem. */
  contexto: number;
  /** Itens que declaram indice; os demais ficam fora da conta. */
  total: number;
  frase: string;
}

function itens(n: number): string {
  return n === 1 ? 'item' : 'itens';
}

/**
 * Resumo da selecao, ou `null` quando nenhum item declara indice — sem dado, o
 * bloco nao aparece (melhor nada do que uma media inventada).
 */
export function resumirUsoDaSelecao(indices: ReadonlyArray<UsageIndex | null | undefined>): UsoDaSelecao | null {
  const declarados = indices.filter((indice): indice is UsageIndex => Boolean(indice));
  if (!declarados.length) return null;
  const vivos = declarados.filter((indice) => indice.valor >= INDICE_VIVE_NA_ROTINA).length;
  const contexto = declarados.length - vivos;
  const total = declarados.length;
  const frase = vivos === 0
    ? `${total} ${itens(total)} ${total === 1 ? 'precisa' : 'precisam'} de contexto para seguir em uso`
    : contexto === 0
      ? `${vivos} de ${total} ${itens(total)} ${vivos === 1 ? 'vive' : 'vivem'} na rotina`
      : `${vivos} de ${total} ${itens(total)} ${vivos === 1 ? 'vive' : 'vivem'} na rotina; `
        + `${contexto} ${contexto === 1 ? 'precisa' : 'precisam'} de contexto`;
  return { vivos, contexto, total, frase };
}
