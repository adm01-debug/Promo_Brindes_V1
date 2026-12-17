/**
 * Z-210: a aprovacao mostra, por peca, o motivo que a curadoria declara e o indice
 * de uso com a fonte. Elogio automatico nao entra: sem conteudo, a linha nao aparece.
 */
import type { UsageIndex } from './usageIndex';
import { rotuloDoValor } from './usageIndex';

export interface ApprovalUsageLine {
  motivo: string;
  /** "5 de 5 — vive na rotina" quando o conteudo declara indice; vazio sem indice. */
  rotulo: string;
  /** De onde vem o numero, ao lado dele e nunca escondido; vazio sem indice. */
  fonte: string;
  /** Indice 1..5, para o resumo; `null` quando nao ha indice. */
  valor: number | null;
}

/** De onde vem o indice — mostrado ao lado do numero. */
export function fonteDoIndice(fonte: UsageIndex['fonte']): string {
  switch (fonte) {
    case 'asi': return 'estudo de uso ASI';
    case 'cliente': return 'dado do próprio cliente';
    case 'propria': return 'dado de uso da Promo';
    default: return 'tempo de uso declarado pela curadoria';
  }
}

/**
 * Bloco do item: motivo da curadoria + indice com a fonte. `null` quando o
 * conteudo nao declara nada — nada de elogio automatico.
 */
export function approvalUsageLine(
  indice: UsageIndex | null | undefined,
  motivo: string | null | undefined,
): ApprovalUsageLine | null {
  const texto = (motivo ?? '').trim();
  if (!indice && !texto) return null;
  return {
    motivo: texto,
    rotulo: indice ? `${indice.valor} de 5 — ${rotuloDoValor(indice.valor)}` : '',
    fonte: indice ? fonteDoIndice(indice.fonte) : '',
    valor: indice ? indice.valor : null,
  };
}

/** Indice 4-5: o brinde continua em uso depois da primeira semana (Z-122, D09). */
const VIVE_NA_ROTINA = 4;

/**
 * "2 de 3 itens vivem na rotina; 1 precisa de contexto", com o link para a regra.
 * Mesmo vocabulario da selecao (Z-122): fala do brinde, nunca de quem recebe.
 * `null` quando nenhum item declara indice.
 */
export function approvalUsageSummary(valores: ReadonlyArray<number | null | undefined>): string | null {
  const declarados = valores.filter((valor): valor is number => typeof valor === 'number' && Number.isFinite(valor));
  if (!declarados.length) return null;
  const total = declarados.length;
  const words = total === 1 ? 'item' : 'itens';
  const vivos = declarados.filter((valor) => valor >= VIVE_NA_ROTINA).length;
  const contexto = total - vivos;
  if (!vivos) return `${total} ${words} ${total === 1 ? 'precisa' : 'precisam'} de contexto para seguir em uso`;
  if (!contexto) return `${vivos} de ${total} ${words} ${vivos === 1 ? 'vive' : 'vivem'} na rotina`;
  return `${vivos} de ${total} ${words} ${vivos === 1 ? 'vive' : 'vivem'} na rotina; `
    + `${contexto} ${contexto === 1 ? 'precisa' : 'precisam'} de contexto`;
}
