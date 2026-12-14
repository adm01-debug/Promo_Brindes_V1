/**
 * Z-121: indice de uso do brinde — o "teste da gaveta" como atributo do produto.
 *
 * A regra nao inventa numero: quando o conteudo do SKU traz `indiceDeUso`
 * (dado proprio ou de cliente), ele manda. Sem dado proprio, o indice sai do
 * tempo de vida que a curadoria ja declara em `vidaDoBrinde` — a unica medida
 * de uso que existe no repositorio hoje. Sem nenhuma das duas coisas, nao ha
 * indice (`null`), porque um numero sem prova e promessa sem lastro (PF-55).
 *
 * Fonte que sustenta a tese: a pesquisa ASI 2026 registrada em
 * `docs/plano-z/00-index.md` (78% guardam o brinde util; 85% lembram do
 * anunciante). A tabela de retencao por categoria que a Z-121 pedia nao esta no
 * repositorio — por isso este modulo NAO escala categoria x indice; ele le o que
 * o proprio produto declara. A revisao anual das fontes fica marcada aqui e no
 * runbook (Z-299, Q19).
 */
import type { ProductContent } from '../../shared/productContentTypes';

export const USAGE_INDEX_SOURCE = {
  id: 'asi-2026',
  nome: 'ASI 2026 (Advertising Specialty Institute)',
  /** Ano de publicacao da pesquisa que sustenta a tese de uso. */
  publicadoEm: '2026',
  /** Q19: pesquisa envelhece; a revisao anual das fontes cai no runbook. */
  revisarEm: '2027-12-01',
  ondeEsta: 'docs/plano-z/00-index.md',
  afirmacoes: [
    '78% dos recebedores guardam o brinde util',
    '85% lembram do anunciante',
  ],
  /** O que o repositorio tem de medicao de uso hoje, e o limite dela. */
  aRegra:
    'indice 1-5 = ha quanto tempo o brinde continua em uso, como o conteudo do SKU declara (vidaDoBrinde); '
    + 'indiceDeUso do SKU, quando existe, tem prioridade e traz a propria fonte',
} as const;

export type UsageIndexFonte = 'asi' | 'cliente' | 'interno' | 'propria';

export interface UsageIndex {
  /** 1 a 5: quanto mais alto, mais o brinde vive na rotina de quem recebe. */
  valor: number;
  fonte: UsageIndexFonte;
  /** Frase curta com o vocabulario da selecao (D09), nunca "vai pra gaveta". */
  rotulo: string;
  /** Por que o indice e esse, com a prova que existe no conteudo. */
  porque: string;
}

/** Escada do tempo de vida declarado para o indice. Nenhum degrau inventado. */
const VIDA_ESCADA: ReadonlyArray<{ chave: 'umMes' | 'umaSemana' | 'umDia'; valor: number; rotulo: string }> = [
  { chave: 'umMes', valor: 5, rotulo: 'vive na rotina' },
  { chave: 'umaSemana', valor: 4, rotulo: 'volta a aparecer na semana' },
  { chave: 'umDia', valor: 3, rotulo: 'fica no primeiro dia' },
];

const SO_RESUMO: Pick<UsageIndex, 'valor' | 'rotulo'> = { valor: 2, rotulo: 'precisa de contexto' };

function frase(texto: string | undefined): string {
  return (texto ?? '').trim();
}

/**
 * Indice de uso do SKU, ou `null` quando o conteudo nao declara nada. Aceita so
 * o pedaco do conteudo que a conta tem em maos, entao serve para a ficha, a
 * selecao e a carta sem carregar o JSON inteiro.
 */
export function usageIndex(
  content: Pick<ProductContent, 'indiceDeUso' | 'vidaDoBrinde'> | null | undefined,
): UsageIndex | null {
  const publicado = content?.indiceDeUso;
  if (publicado && Number.isInteger(publicado.valor) && publicado.valor >= 1 && publicado.valor <= 5) {
    const porque = frase(content?.vidaDoBrinde?.resumo) || USAGE_INDEX_SOURCE.aRegra;
    return {
      valor: publicado.valor,
      fonte: publicado.fonte,
      rotulo: rotuloDoValor(publicado.valor),
      porque,
    };
  }
  const vida = content?.vidaDoBrinde;
  if (!vida) return null;
  for (const degrau of VIDA_ESCADA) {
    const texto = frase(vida[degrau.chave]);
    if (texto) return { valor: degrau.valor, fonte: 'interno', rotulo: degrau.rotulo, porque: texto };
  }
  const resumo = frase(vida.resumo);
  if (!resumo) return null;
  return { ...SO_RESUMO, fonte: 'interno', porque: resumo };
}

/** Mesmo vocabulario do resultado do modo escolha: sobre o uso, nunca sobre a pessoa. */
export function rotuloDoValor(valor: number): string {
  const degrau = VIDA_ESCADA.find((item) => item.valor === valor);
  if (degrau) return degrau.rotulo;
  if (valor >= 4) return 'vive na rotina';
  return valor === 3 ? 'fica no primeiro dia' : 'precisa de contexto';
}

/** Uma linha para a ficha do produto: indice, rotulo e a fonte que sustenta. */
export function usageIndexLinha(indice: UsageIndex): string {
  const de = indice.fonte === 'asi'
    ? USAGE_INDEX_SOURCE.nome
    : indice.fonte === 'cliente' ? 'dado do proprio cliente'
      : indice.fonte === 'propria' ? 'dado de uso da Promo'
        : 'tempo de uso declarado pela curadoria';
  return `${indice.valor} de 5 — ${indice.rotulo} (${de})`;
}
